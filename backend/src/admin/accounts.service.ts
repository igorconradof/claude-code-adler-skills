import {
  Injectable,
  BadRequestException,
} from "@nestjs/common";
import { parse } from "csv-parse";
import { PrismaService } from "../prisma/prisma.service";
import type { AccountsQueryDto, ImportAccountsResultDto, ImportErrorDto } from "./dto/account.dto";

const VALID_ACCOUNT_TYPES = [
  "ATIVO",
  "PASSIVO",
  "RECEITA",
  "CUSTO",
  "DESPESA",
  "INVESTIMENTO",
  "OUTROS",
];

interface CsvRow {
  codigo: string;
  nome: string;
  tipo: string;
  grupo: string;
  subgrupo: string;
}

/** Raw record as parsed from CSV — keys vary by format. */
type RawCsvRecord = Record<string, string>;

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAccounts(organizationId: string, query: AccountsQueryDto) {
    const where: Record<string, unknown> = { organizationId };

    if (query.type) {
      where["type"] = query.type;
    }
    if (query.grupo) {
      where["grupo"] = query.grupo;
    }
    if (query.search) {
      where["name"] = { contains: query.search, mode: "insensitive" };
    }

    return this.prisma.account.findMany({
      where,
      orderBy: [{ grupo: "asc" }, { subgrupo: { sort: "asc", nulls: "first" } }, { code: "asc" }],
    });
  }

  async getAccount(id: string, organizationId: string) {
    const account = await this.prisma.account.findFirst({
      where: { id, organizationId },
      include: { other_Account: true, Account: true },
    });
    if (!account) throw new BadRequestException("Conta nao encontrada");
    return account;
  }

  async importAccounts(
    organizationId: string,
    buffer: Buffer
  ): Promise<ImportAccountsResultDto> {
    const rawRecords = await this.parseCsv(buffer);

    // Detect format and transform if needed
    let rows: CsvRow[];
    if (this.isBalanceteFormat(rawRecords)) {
      rows = await this.transformBalanceteRows(rawRecords, organizationId);
    } else {
      rows = this.mapStandardRows(rawRecords);
    }

    const errors: ImportErrorDto[] = [];
    let created = 0;
    let updated = 0;

    // Upsert accounts
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // header is row 1

      const validationError = this.validateRow(row, rowNum);
      if (validationError) {
        errors.push(validationError);
        continue;
      }

      try {
        const existing = await this.prisma.account.findFirst({
          where: { organizationId, code: row.codigo },
        });

        if (existing) {
          await this.prisma.account.update({
            where: { id: existing.id },
            data: {
              name: row.nome,
              type: row.tipo as any,
              grupo: row.grupo || null,
              subgrupo: row.subgrupo || null,
              isActive: true,
            },
          });
          updated++;
        } else {
          await this.prisma.account.create({
            data: {
              organizationId,
              code: row.codigo,
              name: row.nome,
              type: row.tipo as any,
              grupo: row.grupo || null,
              subgrupo: row.subgrupo || null,
            },
          });
          created++;
        }
      } catch (err) {
        errors.push({
          row: rowNum,
          codigo: row.codigo,
          message: `Erro ao salvar: ${(err as Error).message}`,
        });
      }
    }

    // Second pass: resolve parent relationships
    await this.resolveParents(organizationId);

    return {
      totalRows: rows.length,
      created,
      updated,
      errors,
    };
  }

  getTemplateCsv(): string {
    const header = "codigo,nome,tipo,grupo,subgrupo";
    const examples = [
      "1,ATIVO,ATIVO,BALANCO PATRIMONIAL,",
      "1.1,ATIVO CIRCULANTE,ATIVO,BALANCO PATRIMONIAL,ATIVO CIRCULANTE",
      "1.1.1,DISPONIBILIDADES,ATIVO,BALANCO PATRIMONIAL,ATIVO CIRCULANTE",
      "1.1.1.01,CAIXA GERAL,ATIVO,BALANCO PATRIMONIAL,ATIVO CIRCULANTE",
      "2,PASSIVO,PASSIVO,BALANCO PATRIMONIAL,",
      "2.1,PASSIVO CIRCULANTE,PASSIVO,BALANCO PATRIMONIAL,PASSIVO CIRCULANTE",
      "2.1.1,FORNECEDORES,PASSIVO,BALANCO PATRIMONIAL,PASSIVO CIRCULANTE",
      "3,RECEITA BRUTA,RECEITA,RESULTADO,RECEITAS",
      "3.1,RECEITA DE VENDAS,RECEITA,RESULTADO,RECEITAS",
      "4,CUSTO DOS SERVICOS,CUSTO,RESULTADO,CUSTOS",
      "4.1,MAO DE OBRA DIRETA,CUSTO,RESULTADO,CUSTOS",
      "5,DESPESAS OPERACIONAIS,DESPESA,RESULTADO,DESPESAS",
      "5.1,DESPESAS ADMINISTRATIVAS,DESPESA,RESULTADO,DESPESAS",
    ];
    return [header, ...examples].join("\n");
  }

  // ---------------------------------------------------------------------------
  // CSV parsing
  // ---------------------------------------------------------------------------

  private parseCsv(buffer: Buffer): Promise<RawCsvRecord[]> {
    return new Promise((resolve, reject) => {
      let content = buffer.toString("utf-8");
      // Detect Latin-1: if UTF-8 produced replacement characters, re-decode
      if (content.includes("�")) {
        content = buffer.toString("latin1");
      }

      // Balancete files have a period header line before the real column headers.
      // e.g. "Período: ;01/05/2026 - 31/05/2026;" then "Conta;Reduzida;Descrição;..."
      const firstLine = content.split(/\r?\n/)[0] || "";
      const hasPeriodHeader = /^Per[ií]odo\s*[:;]/.test(firstLine);
      const fromLine = hasPeriodHeader ? 2 : 1;

      parse(
        content,
        {
          columns: true,
          skip_empty_lines: true,
          delimiter: [",", ";"],
          trim: true,
          relax_column_count: true,
          from_line: fromLine,
        },
        (err, records: RawCsvRecord[]) => {
          if (err) {
            reject(
              new BadRequestException(
                `Erro ao processar CSV: ${err.message}`
              )
            );
            return;
          }
          resolve(records);
        }
      );
    });
  }

  // ---------------------------------------------------------------------------
  // Format detection
  // ---------------------------------------------------------------------------

  /** Checks whether the parsed CSV uses the balancete column layout. */
  private isBalanceteFormat(records: RawCsvRecord[]): boolean {
    if (records.length === 0) return false;
    const first = records[0];
    return "Conta" in first && "Descrição" in first;
  }

  // ---------------------------------------------------------------------------
  // Standard-format mapping
  // ---------------------------------------------------------------------------

  private mapStandardRows(records: RawCsvRecord[]): CsvRow[] {
    return records.map((r) => ({
      codigo: (r.codigo || "").trim(),
      nome: (r.nome || "").trim(),
      tipo: (r.tipo || "").trim().toUpperCase(),
      grupo: (r.grupo || "").trim(),
      subgrupo: (r.subgrupo || "").trim(),
    }));
  }

  // ---------------------------------------------------------------------------
  // Balancete → standard transformation
  // ---------------------------------------------------------------------------

  /**
   * Transforms raw balancete CSV records into standard CsvRow format.
   *
   * Steps:
   * 1. Filter out header/footer rows (non-numeric codes).
   * 2. Simplify all codes (1.1.01.01.000001 → 1.1.1.1.000001).
   * 3. Build a lookup map from the CSV itself for structural account names.
   * 4. Load existing accounts from DB so we skip what already exists.
   * 5. Derive tipo/grupo/subgrupo for new accounts.
   */
  private async transformBalanceteRows(
    records: RawCsvRecord[],
    organizationId: string
  ): Promise<CsvRow[]> {
    // Build a map from simplified code → name using the CSV data
    const csvNameMap = new Map<string, string>();
    const dataRows: { originalCode: string; reduced: string; name: string }[] = [];

    for (const row of records) {
      const originalCode = (row["Conta"] || "").trim();
      if (!originalCode || !this.isDataCode(originalCode)) continue;

      const simplified = this.simplifyCode(originalCode);
      const name = (row["Descrição"] || "").trim();
      if (!name) continue;

      const reduced = (row["Reduzida"] || "").trim();
      csvNameMap.set(simplified, name);
      dataRows.push({ originalCode, reduced, name });
    }

    // Load existing accounts from DB
    const existingAccounts = await this.prisma.account.findMany({
      where: { organizationId },
      select: { code: true, name: true, grupo: true, subgrupo: true },
    });
    const dbCodeSet = new Set(existingAccounts.map((a) => a.code));
    const dbCodeMap = new Map(existingAccounts.map((a) => [a.code, a]));

    const result: CsvRow[] = [];

    for (const row of dataRows) {
      const simplified = this.simplifyCode(row.originalCode);

      // Skip accounts that already exist in the database
      if (dbCodeSet.has(simplified)) continue;

      const tipo = this.deriveTipo(simplified);
      const { grupo, subgrupo } = this.deriveGrupoSubgrupo(
        simplified,
        csvNameMap,
        dbCodeMap
      );

      result.push({
        codigo: simplified,
        nome: row.name,
        tipo,
        grupo: grupo || "",
        subgrupo: subgrupo || "",
      });
    }

    return result;
  }

  // ---------------------------------------------------------------------------
  // Code helpers
  // ---------------------------------------------------------------------------

  /**
   * Simplifies a Motocar balancete code by removing leading zeros from the
   * first four segments and dropping the .000000 structural suffix.
   *
   *   1.1.01.01.000001  →  1.1.1.1.000001   (leaf account)
   *   1.0.00.00.000000  →  1.0.0.0           (structural, drop .000000)
   *   1.1.01.01.000000  →  1.1.1.1           (structural, drop .000000)
   */
  private simplifyCode(code: string): string {
    const parts = code.split(".");

    // Simplify only the first 4 segments: strip leading zeros
    const simplified = parts.map((part, i) => {
      if (i < 4) {
        return String(parseInt(part, 10));
      }
      return part; // Keep 5th segment (leaf code) as-is
    });

    // Drop the .000000 suffix for structural accounts
    if (simplified.length > 4 && /^0+$/.test(simplified[4])) {
      return simplified.slice(0, 4).join(".");
    }

    return simplified.join(".");
  }

  /** Returns true when the code starts with a digit (data row, not header/footer). */
  private isDataCode(code: string): boolean {
    return /^\d/.test(code);
  }

  // ---------------------------------------------------------------------------
  // Tipo / Grupo / Subgrupo derivation
  // ---------------------------------------------------------------------------

  /**
   * Derives the account type from the first segment of the code.
   *
   * Brazilian chart of accounts convention:
   *   1 → ATIVO
   *   2 → PASSIVO
   *   3.x  (second segment = "1") → CUSTO
   *   3.x  (second segment ≠ "1") → DESPESA
   *   4 → RECEITA
   */
  private deriveTipo(code: string): string {
    const firstDigit = code.charAt(0);
    if (firstDigit === "1") return "ATIVO";
    if (firstDigit === "2") return "PASSIVO";
    if (firstDigit === "3") {
      const parts = code.split(".");
      if (parts.length >= 2 && parts[1] === "1") return "CUSTO";
      return "DESPESA";
    }
    if (firstDigit === "4") return "RECEITA";
    return "OUTROS";
  }

  /**
   * Derives grupo and subgrupo names by looking up their parent structural
   * accounts in the database first, then falling back to the CSV data.
   *
   *   grupo    = level-2 ancestor: X.Y.0.0
   *   subgrupo = level-3 ancestor: X.Y.Z.0
   */
  private deriveGrupoSubgrupo(
    code: string,
    csvMap: Map<string, string>,
    dbMap: Map<string, { name: string; grupo?: string | null; subgrupo?: string | null }>
  ): { grupo: string; subgrupo: string } {
    const parts = code.split(".");
    let grupo = "";
    let subgrupo = "";

    // Level-2 ancestor (grupo): X.Y.0.0
    if (parts.length >= 2) {
      const grupoCode = `${parts[0]}.${parts[1]}.0.0`;
      const dbAccount = dbMap.get(grupoCode);
      if (dbAccount) {
        grupo = dbAccount.grupo || dbAccount.name;
      } else {
        grupo = csvMap.get(grupoCode) || "";
      }
    }

    // Level-3 ancestor (subgrupo): X.Y.Z.0
    if (parts.length >= 3) {
      const subgrupoCode = `${parts[0]}.${parts[1]}.${parts[2]}.0`;
      const dbAccount = dbMap.get(subgrupoCode);
      if (dbAccount) {
        subgrupo = dbAccount.subgrupo || dbAccount.name;
      } else {
        subgrupo = csvMap.get(subgrupoCode) || "";
      }
    }

    return { grupo, subgrupo };
  }

  // ---------------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------------

  private validateRow(row: CsvRow, rowNum: number): ImportErrorDto | null {
    const codigo = (row.codigo || "").trim();
    const nome = (row.nome || "").trim();
    const tipo = ((row.tipo || "") as string).trim().toUpperCase();

    if (!codigo) {
      return { row: rowNum, codigo: "", message: "Codigo da conta e obrigatorio" };
    }
    if (!nome) {
      return { row: rowNum, codigo, message: "Nome da conta e obrigatorio" };
    }
    if (!tipo) {
      return { row: rowNum, codigo, message: "Tipo da conta e obrigatorio" };
    }
    if (!VALID_ACCOUNT_TYPES.includes(tipo)) {
      return {
        row: rowNum,
        codigo,
        message: `Tipo invalido: "${tipo}". Valores aceitos: ${VALID_ACCOUNT_TYPES.join(", ")}`,
      };
    }

    return null;
  }

  // ---------------------------------------------------------------------------
  // Parent hierarchy
  // ---------------------------------------------------------------------------

  private async resolveParents(organizationId: string): Promise<void> {
    const accounts = await this.prisma.account.findMany({
      where: { organizationId },
      select: { id: true, code: true },
    });
    const codeSet = new Set(accounts.map((a) => a.code));

    for (const account of accounts) {
      const parentCode = this.deriveParentCode(account.code, codeSet);
      if (!parentCode) continue;

      const parent = accounts.find((a) => a.code === parentCode);
      if (parent && parent.id !== account.id) {
        await this.prisma.account.update({
          where: { id: account.id },
          data: { parentId: parent.id },
        });
      }
    }
  }

  private deriveParentCode(code: string, codeSet: Set<string>): string | null {
    const parts = code.split(".");
    if (parts.length < 2) return null;

    // For codes with 5+ segments (leaf accounts like 1.1.1.1.000001),
    // parent is the first 4 segments: 1.1.1.1
    if (parts.length > 4) {
      return parts.slice(0, 4).join(".");
    }

    // For 2-4 segment structural codes (Motocar zero-placeholder format):
    // 1.1.3.0 -> 1.1.0.0, 1.1.0.0 -> 1.0.0.0, 1.1 -> 1.0
    const motocarParent = this.buildMotocarParent(parts);
    if (motocarParent && codeSet.has(motocarParent)) {
      return motocarParent;
    }

    // Fallback: simple dot-split for non-Motocar codes (e.g. 1.1 -> 1)
    return code.substring(0, code.lastIndexOf("."));
  }

  private buildMotocarParent(parts: string[]): string | null {
    const parent = [...parts];
    for (let i = parent.length - 1; i >= 0; i--) {
      if (parent[i] !== "0") {
        parent[i] = "0";
        return parent.join(".");
      }
    }
    return null;
  }
}

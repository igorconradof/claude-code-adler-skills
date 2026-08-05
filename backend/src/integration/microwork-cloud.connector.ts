import { Injectable, Logger } from "@nestjs/common";
import type {
  ConnectionTestResult,
  CostProfitParams,
  CostProfitItem,
  ErpConnector,
  ErpConfig,
  TrialBalanceParams,
  TrialBalanceItem,
} from "./connector.interface";
import type { LedgerEntryItem } from "../reconciliation/dto/import-ledger.dto";

interface MicroworkLedgerResponse {
  items?: Array<{
    id?: string;
    accountCode?: string;
    accountName?: string;
    costCenterCode?: string;
    period?: string;
    value?: number;
  }>;
}

/** Item real retornado pela API de balancete do Microwork Cloud (array direto, snake_case). */
interface MicroworkTrialBalanceItem {
  id_plano: string;
  reduzido: number;
  descricao_plano: string;
  saldo_anterior: number;
  naturezaanterior: string;
  debito: number;
  credito: number;
  saldo_atual: number;
  naturezaatual: string;
}

/** Item retornado pela API de custo/lucro do Microwork Cloud.
 *  Campos reais serao mapeados conforme descoberto no primeiro fetch.
 *  Inclui assinatura de indice para acesso a campos extras via rawJson. */
interface MicroworkCostProfitItem {
  [key: string]: unknown;
  data_venda?: string;
  modelo?: string;
  marca?: string;
  ano?: string;
  cilindrada?: string;
  tipo_veiculo?: string;
  chassi?: string;
  vendedor?: string;
  cliente?: string;
  valor_venda?: number;
  valor_custo?: number;
  lucro_bruto?: number;
  margem_percentual?: number;
  comissao_fi?: number;
  valor_acessorios?: number;
  valor_despesas?: number;
  lucro_liquido?: number;
}

@Injectable()
export class MicroworkCloudConnector implements ErpConnector {
  readonly erpType = "MICROWORK_CLOUD";
  private readonly logger = new Logger(MicroworkCloudConnector.name);

  async fetchLedgerEntries(
    config: ErpConfig,
    period: string
  ): Promise<LedgerEntryItem[]> {
    const url = `${this.normalizeBaseUrl(config.apiBaseUrl)}/api/ledger?period=${encodeURIComponent(period)}`;

    this.logger.log(`Fetching ledger entries from Microwork Cloud: ${url}`);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `Microwork Cloud API returned ${response.status}: ${response.statusText}`
      );
    }

    const body = (await response.json()) as MicroworkLedgerResponse;

    return this.mapToLedgerEntries(body, config.companyId, period);
  }

  async fetchTrialBalance(
    config: ErpConfig,
    params: TrialBalanceParams
  ): Promise<TrialBalanceItem[]> {
    const url = `${this.normalizeBaseUrl(config.apiBaseUrl)}/api/integracao/terceiro`;

    const companyIds = this.parseCompanyList(config.companyListJson, config.companyId);
    const filters = this.buildFilters(config.reportFilters, params);

    const body = {
      idrelatorioconfiguracao: config.reportConfigId ?? 402,
      idrelatorioconsulta: config.reportQueryId ?? 203,
      idrelatorioconfiguracaoleiaute: config.reportLayoutId ?? 910,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: companyIds,
      filtros: filters,
    };

    this.logger.log(
      `Fetching trial balance from Microwork Cloud: ${url} empresas=${JSON.stringify(companyIds)} periodo=${params.periodStart}..${params.periodEnd}`
    );

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Microwork Cloud trial balance API returned ${response.status}: ${response.statusText}${errorText ? ` — ${errorText}` : ""}`
      );
    }

    const data = (await response.json()) as MicroworkTrialBalanceItem[];

    this.logger.log(
      `Microwork trial balance: ${data.length} items fetched`
    );

    return this.mapToTrialBalanceItems(data);
  }

  async fetchCostProfit(
    config: ErpConfig,
    params: CostProfitParams
  ): Promise<CostProfitItem[]> {
    const url = `${this.normalizeBaseUrl(config.apiBaseUrl)}/api/integracao/terceiro`;

    const companyIds = this.parseCompanyList(config.companyListJson, config.companyId);

    const reportConfigId = params.reportConfigId ?? 99;
    const reportQueryId = params.reportQueryId ?? 50;
    const reportLayoutId = params.reportLayoutId ?? 99;
    const reportUserLayoutId = params.reportUserLayoutId ?? 3070;

    // Use config reportFilters if provided; otherwise default to period-only filtering.
    const periodFilters = `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`;
    const baseFilters = config.reportFilters ?? "";
    const filters = baseFilters ? `${baseFilters};${periodFilters}` : periodFilters;
    this.logger.log(`Cost/profit filters: ${filters}`);

    const body = {
      idrelatorioconfiguracao: reportConfigId,
      idrelatorioconsulta: reportQueryId,
      idrelatorioconfiguracaoleiaute: reportLayoutId,
      idrelatoriousuarioleiaute: reportUserLayoutId,
      ididioma: 1,
      listaempresas: companyIds,
      filtros: filters,
    };

    this.logger.log(
      `Fetching cost/profit from Microwork Cloud: ${url} empresas=${JSON.stringify(companyIds)} periodo=${params.periodStart}..${params.periodEnd}`
    );

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Microwork Cloud cost/profit API returned ${response.status}: ${response.statusText}${errorText ? ` — ${errorText}` : ""}`
      );
    }

    const rawBody = (await response.json()) as unknown;

    let data: MicroworkCostProfitItem[];

    if (Array.isArray(rawBody)) {
      data = rawBody as MicroworkCostProfitItem[];
    } else if (
      rawBody &&
      typeof rawBody === "object" &&
      "items" in (rawBody as Record<string, unknown>)
    ) {
      // Wrapped response: { items: [...], total: N } — extract items array
      const wrapped = rawBody as { items: MicroworkCostProfitItem[] };
      data = wrapped.items;
      this.logger.log(
        `Cost/profit unwrapped: ${data.length} items from wrapped response (keys: ${JSON.stringify(Object.keys(rawBody as Record<string, unknown>))})`
      );
    } else {
      // Unknown format — log and treat as empty
      this.logger.error(
        `Cost/profit unexpected response format: ${JSON.stringify(rawBody).substring(0, 500)}`
      );
      data = [];
    }

    this.logger.log(
      `Microwork cost/profit: ${data.length} items fetched for empresas=${JSON.stringify(companyIds)} periodo=${params.periodStart}..${params.periodEnd}`
    );

    return this.mapToCostProfitItems(data);
  }

  /**
   * DIAGNOSTIC: Test alternative API parameter combinations to find which
   * returns ALL 121 fichas instead of just 6 with cost data.
   *
   * This runs inside the NestJS process (which has working API access) and
   * logs results to the console. Remove after root cause is found.
   */
  private async runDiagnosticTests(
    config: ErpConfig,
    params: CostProfitParams,
    _url: string
  ): Promise<void> {
    const baseUrl = this.normalizeBaseUrl(config.apiBaseUrl);
    const apiUrl = `${baseUrl}/api/integracao/terceiro`;

    interface DiagResult {
      label: string;
      itemCount: number;
      firstKeys: string[];
      sampleFichas: unknown[];
      error?: string;
    }

    const results: DiagResult[] = [];

    // Helper to run a single test call
    const testCall = async (
      label: string,
      body: Record<string, unknown>
    ): Promise<DiagResult> => {
      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          return { label, itemCount: 0, firstKeys: [], sampleFichas: [], error: `HTTP ${res.status}: ${errText.substring(0, 200)}` };
        }

        const raw = (await res.json()) as unknown;
        let items: Record<string, unknown>[];

        if (Array.isArray(raw)) {
          items = raw as Record<string, unknown>[];
        } else if (raw && typeof raw === "object" && "items" in (raw as Record<string, unknown>)) {
          items = (raw as { items: Record<string, unknown>[] }).items;
        } else {
          return { label, itemCount: 0, firstKeys: [], sampleFichas: [], error: `Unexpected format: ${JSON.stringify(raw).substring(0, 200)}` };
        }

        const firstKeys = items.length > 0 ? Object.keys(items[0]!) : [];
        const sampleFichas = items.slice(0, 5).map((i) => ({
          ficha: i["ficha"],
          modelo: i["modelo"],
          vendaliquida: i["vendaliquida"],
          custocontabil: i["custocontabil"],
          pessoa: i["pessoa"],
        }));

        return { label, itemCount: items.length, firstKeys, sampleFichas };
      } catch (err) {
        return { label, itemCount: 0, firstKeys: [], sampleFichas: [], error: String(err) };
      }
    };

    // ---- DIAGNOSTIC TEST SUITE ----
    // Hypothesis 1: Period filter is too restrictive
    results.push(await testCall("DIAG1: Sem filtro de periodo", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: "",
    }));

    // Hypothesis 2: Company [5] (Producao) has more data
    results.push(await testCall("DIAG2: Empresa [5] apenas", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [5],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 3: All 3 companies together
    results.push(await testCall("DIAG3: Empresas [5, 27, 28] juntas", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [5, 27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 4: User layout 3070 is filtering
    results.push(await testCall("DIAG4: Sem user layout (null)", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 5: Different report config (98)
    results.push(await testCall("DIAG5: Report config 98", {
      idrelatorioconfiguracao: 98,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 98,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 6: Different report config (100)
    results.push(await testCall("DIAG6: Report config 100", {
      idrelatorioconfiguracao: 100,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 100,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 7: No layout config at all
    results.push(await testCall("DIAG7: Layout config null + user layout null", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: null,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 8: Maybe it's a different query (not 50)
    results.push(await testCall("DIAG8: Query 51 (alternativa)", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 51,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 9: Date format dd/mm/yyyy
    results.push(await testCall("DIAG9: Data formato dd/mm/yyyy", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: "periodoinicial=01/07/2026;periodofinal=31/07/2026",
    }));

    // Hypothesis 10: Report config 402 (trial balance config) with cost fields
    results.push(await testCall("DIAG10: Report config 402 (balancete)", {
      idrelatorioconfiguracao: 402,
      idrelatorioconsulta: 203,
      idrelatorioconfiguracaoleiaute: 910,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // === ROUND 2: Try different report configs to find ALL sales (not just cost/profit) ===

    // Hypothesis 11: Try report config 2 (vendas/sales report — might return all transactions)
    results.push(await testCall("DIAG11: Report config 2 (vendas?)", {
      idrelatorioconfiguracao: 2,
      idrelatorioconsulta: 2,
      idrelatorioconfiguracaoleiaute: 2,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [5, 27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 12: Try report config 1 (basic/first report)
    results.push(await testCall("DIAG12: Report config 1 (basico?)", {
      idrelatorioconfiguracao: 1,
      idrelatorioconsulta: 1,
      idrelatorioconfiguracaoleiaute: 1,
      idrelatoriousuarioleiaute: null,
      ididioma: 1,
      listaempresas: [5, 27, 28],
      filtros: `periodoinicial=${params.periodStart};periodofinal=${params.periodEnd}`,
    }));

    // Hypothesis 13: Try without filters entirely but with all companies
    results.push(await testCall("DIAG13: Sem filtros + todas empresas", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 50,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [5, 27, 28],
      filtros: "",
    }));

    // Hypothesis 14: Try query 0 (default/uncustomized)
    results.push(await testCall("DIAG14: Query 0 + all empresas + no filter", {
      idrelatorioconfiguracao: 99,
      idrelatorioconsulta: 0,
      idrelatorioconfiguracaoleiaute: 99,
      idrelatoriousuarioleiaute: 3070,
      ididioma: 1,
      listaempresas: [5, 27, 28],
      filtros: "",
    }));

    // Print summary
    this.logger.log("========== DIAGNOSTIC SUMMARY ==========");
    for (const r of results) {
      if (r.error) {
        this.logger.log(`  ${r.label}: ERROR - ${r.error}`);
      } else {
        this.logger.log(`  ${r.label}: ${r.itemCount} items, keys=[${r.firstKeys.slice(0, 8).join(", ")}], sample=${JSON.stringify(r.sampleFichas)}`);
      }
    }
    this.logger.log("========== END DIAGNOSTIC ==========");
  }

  async testConnection(config: ErpConfig): Promise<ConnectionTestResult> {
    try {
      // Monta a URL normalizada: remove o path /api/integracao/terceiro
      // caso o usuario ja tenha incluido no apiBaseUrl (erro comum de configuracao).
      const baseUrl = this.normalizeBaseUrl(config.apiBaseUrl);
      const url = `${baseUrl}/api/integracao/terceiro`;
      const companyIds = this.parseCompanyList(config.companyListJson, config.companyId);

      // Debug: log seguro — apenas comprimento da chave, nunca o valor.
      const keyLen = config.apiKey?.length ?? 0;
      this.logger.log(
        `Testando conexao Microwork Cloud: url=${url} empresas=${JSON.stringify(companyIds)} keyLen=${keyLen}`
      );

      const body = {
        idrelatorioconfiguracao: config.reportConfigId ?? 402,
        idrelatorioconsulta: config.reportQueryId ?? 203,
        idrelatorioconfiguracaoleiaute: config.reportLayoutId ?? 910,
        idrelatoriousuarioleiaute: null,
        ididioma: 1,
        listaempresas: companyIds,
        filtros:
          "balanceteresultado=False;contasemmovimento=False;periodoinicial=2026-01-01;contacontabil=null;periodofinal=2026-01-31;numerograu=0",
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        const message = `${response.status}: ${response.statusText}${errorText ? ` — ${errorText}` : ""}`;
        this.logger.warn(`Microwork Cloud test connection returned ${message}`);
        return { success: false, statusCode: response.status, error: message };
      }

      this.logger.log(`Microwork Cloud test connection OK — status ${response.status}`);
      return { success: true, statusCode: response.status };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Microwork Cloud test connection failed: ${message}`);
      return { success: false, error: message };
    }
  }

  /**
   * Normaliza o tipo de veiculo para feminino (padrao do sistema).
   * MicroworkCloud retorna genero masculino ("NOVO", "USADO");
   * o schema e queries do BI usam feminino ("NOVA", "USADA").
   */
  private normalizeVehicleType(raw: string): string {
    const upper = raw.trim().toUpperCase();
    if (upper === "NOVO" || upper === "NOVA") return "NOVA";
    if (upper === "USADO" || upper === "USADA") return "USADA";
    return raw.trim();
  }

  /**
   * Extrai a marca. Se a API nao fornecer, assume "Honda" como padrao
   * (concessionaria Honda). Modelos Honda conhecidos tambem forcam o brand.
   */
  private extractBrand(apiBrand: string, _model: string): string {
    if (apiBrand.trim()) return apiBrand.trim().substring(0, 100);
    return "Honda";
  }

  /**
   * Extrai o ano do veiculo. Se a API nao fornecer, tenta extrair do
   * chassi (VIN posicao 10 = ano modelo).
   *
   * Tabela VIN ano (posicao 10, 1 char):
   *   R=2024, S=2025, T=2026, U=2027, V=2028, W=2029, X=2030, Y=2031
   *   A=2010, B=2011, ..., L=2020, M=2021, N=2022, P=2023
   */
  private extractYear(apiYear: string, chassis: string): string {
    if (apiYear.trim()) return apiYear.trim();

    if (chassis.length < 10) return "";

    const vinYearMap: Record<string, string> = {
      // 2010-2023 (A-P, skip O/Q/I)
      A: "2010", B: "2011", C: "2012", D: "2013", E: "2014",
      F: "2015", G: "2016", H: "2017", J: "2018", K: "2019",
      L: "2020", M: "2021", N: "2022", P: "2023",
      // 2024-2031 (R-Y)
      R: "2024", S: "2025", T: "2026", U: "2027", V: "2028",
      W: "2029", X: "2030", Y: "2031",
    };

    const yearChar = chassis.charAt(9).toUpperCase();
    return vinYearMap[yearChar] ?? yearChar;
  }

  /**
   * Remove segmentos de path conhecidos do final da baseUrl para evitar
   * duplicacao quando o usuario inclui /api/integracao/terceiro no campo
   * apiBaseUrl da configuracao.
   */
  private normalizeBaseUrl(rawUrl: string): string {
    return rawUrl.replace(/\/api\/integracao\/terceiro\/?$/, "").replace(/\/+$/, "");
  }

  /**
   * Converte companyListJson (string JSON de array de numeros) ou companyId
   * em um array de numeros para o campo listaempresas.
   */
  private parseCompanyList(
    companyListJson: string | null | undefined,
    companyId: string
  ): number[] {
    if (companyListJson) {
      try {
        const parsed = JSON.parse(companyListJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(Number);
        }
      } catch {
        this.logger.warn(`companyListJson invalido: ${companyListJson}`);
      }
    }
    // Fallback: usa o companyId como numero (assume que o ID do sistema
    // de gestao eh numerico e corresponde ao companyId)
    const numeric = Number(companyId);
    if (!Number.isNaN(numeric)) {
      return [numeric];
    }
    return [5]; // fallback absoluto
  }

  /**
   * Monta a string de filtros substituindo os placeholders de periodo.
   * O template padrao cobre os parametros mais comuns do Microwork Cloud.
   */
  private buildFilters(
    template: string | null | undefined,
    params: TrialBalanceParams
  ): string {
    const defaults =
      `balanceteresultado=False;contasemmovimento=False;periodoinicial=${params.periodStart};contacontabil=null;periodofinal=${params.periodEnd};numerograu=0`;

    if (!template) return defaults;

    return template
      .replace(/\{periodStart\}/g, params.periodStart)
      .replace(/\{periodEnd\}/g, params.periodEnd);
  }

  /**
   * Mapeia a resposta da API de balancete (array direto, campos snake_case) para TrialBalanceItem[].
   */
  private mapToTrialBalanceItems(
    data: MicroworkTrialBalanceItem[]
  ): TrialBalanceItem[] {
    return data.map((item) => ({
      accountCode: (item.id_plano ?? "").trim(),
      accountName: (item.descricao_plano ?? "Sem descricao").trim(),
      previousBalance: item.saldo_anterior ?? 0,
      debit: item.debito ?? 0,
      credit: item.credito ?? 0,
      currentBalance: item.saldo_atual ?? 0,
    }));
  }

  /**
   * Mapeia a resposta da API de custo/lucro para CostProfitItem[].
   * Os nomes dos campos serao refinados apos o primeiro teste real da API.
   */
  private mapToCostProfitItems(
    data: MicroworkCostProfitItem[]
  ): CostProfitItem[] {
    return data.map((item) => {
      // MicroworkCloud actual field names (snake_case, Portuguese):
      // valordocfiscal = gross sale value per document
      // vendaliquida = net sale value after deductions
      // custocontabil = accounting cost
      // margem = gross margin (lucro bruto)
      // percmargem = margin percentage
      // despesas = expenses
      // datahoramovimentacao = sale datetime
      // pessoa = customer name
      // estadoveiculo = vehicle state (NOVA/USADA)
      const saleVal = Number(
        item.vendaliquida ?? item.valordocfiscal ??
        item.valor_venda ?? item.venda_valor ?? item.vlr_venda ?? 0
      );
      const costVal = Number(
        item.custocontabil ??
        item.valor_custo ?? item.custo_valor ?? item.vlr_custo ?? 0
      );
      const grossProf = Number(
        item.margem ??
        item.lucro_bruto ?? item.lucro ?? item.margem_bruta ?? 0
      );
      const marginPct = Number(
        item.percmargem ??
        item.margem_percentual ?? item.margem ?? item.percentual_margem ?? 0
      );
      const expenses = Number(
        item.despesas ??
        item.valor_despesas ?? item.despesas_valor ?? item.vlr_despesas ?? 0
      );

      // Truncate date to YYYY-MM-DD (10 chars) — datahoramovimentacao is a full ISO datetime
      const rawDate = String(item.datahoramovimentacao ?? item.data_venda ?? item.sale_date ?? item.data ?? "");
      const saleDate = rawDate.length > 10 ? rawDate.substring(0, 10) : rawDate;

      const rawModel = String(item.modelo ?? item.veiculo_modelo ?? item.modelo_veiculo ?? "");
      const rawBrand = String(item.marca ?? item.veiculo_marca ?? item.marca_veiculo ?? "");
      const rawYear = String(item.ano ?? item.ano_fabricacao ?? item.ano_modelo ?? "");
      const rawCylinder = String(item.cilindrada ?? item.cilindradas ?? item.cc ?? "");
      const rawChassis = item.chassi != null ? String(item.chassi) : "";
      const rawType = String(item.estadoveiculo ?? item.tipo_veiculo ?? item.tipo ?? "NOVA");

      // Extract a unique record identifier from Microwork.
      // The API uses "ficha" as the primary record ID (e.g., 19245, 19247).
      // Also check: idficha (alternative naming), idmovimento, id_movimento, codigo.
      const externalId =
        item.ficha != null ? String(item.ficha) :
        item.id != null ? String(item.id) :
        item.idficha != null ? String(item.idficha) :
        item.idmovimento != null ? String(item.idmovimento) :
        item.id_movimento != null ? String(item.id_movimento) :
        item.codigo != null ? String(item.codigo) :
        undefined;

      return {
        saleDate,
        vehicleModel: rawModel,
        vehicleBrand: this.extractBrand(rawBrand, rawModel),
        vehicleYear: this.extractYear(rawYear, rawChassis).substring(0, 10),
        vehicleCylinder: rawCylinder.substring(0, 20),
        vehicleType: this.normalizeVehicleType(rawType).substring(0, 20),
        vehicleChassis: rawChassis || undefined,
        salespersonName: String(item.vendedor ?? item.vendedor_nome ?? item.nome_vendedor ?? ""),
        customerName: item.pessoa != null ? String(item.pessoa) : (item.cliente != null ? String(item.cliente) : undefined),
        saleValue: saleVal,
        costValue: costVal,
        grossProfit: grossProf,
        marginPercent: marginPct,
        fiCommission: Number(item.comissao_fi ?? item.fi_comissao ?? item.comissao ?? 0),
        accessoriesValue: Number(item.valor_acessorios ?? item.acessorios_valor ?? item.vlr_acessorios ?? 0),
        expenseValue: expenses,
        netProfit: saleVal - costVal - expenses,
        externalId,
        rawJson: item as Record<string, unknown>,
      };
    });
  }

  /**
   * Mapeia a resposta da API Microwork Cloud para LedgerEntryItem[].
   * Isolado para facilitar ajustes quando a especificacao real da API
   * for obtida.
   */
  private mapToLedgerEntries(
    body: MicroworkLedgerResponse,
    companyId: string,
    period: string
  ): LedgerEntryItem[] {
    return (body.items ?? []).map((item) => {
      // Microwork Cloud costCenterCode: "XXXX" — usa o proprio code
      // como costCenterId placeholder. Ajustar mapeamento quando a
      // especificacao real da API for conhecida.
      const costCenterId =
        item.costCenterCode && item.costCenterCode.length > 0
          ? item.costCenterCode
          : "00000000-0000-0000-0000-000000000000";

      return {
        companyId,
        costCenterId,
        accountCode: item.accountCode ?? "0",
        accountName: item.accountName ?? "Sem descricao",
        period: item.period ?? period,
        value: item.value ?? 0,
        sourceSystem: "MICROWORK_CLOUD",
        sourcePriority: 10,
        externalId: item.id ?? undefined,
      };
    });
  }
}

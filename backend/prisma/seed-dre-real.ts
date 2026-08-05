/**
 * Seed script: Creates the real DRE structure ("DRE TOP Moto - Estrutura Real")
 * with all lines and account links, based on the user's actual business model.
 *
 * Uses PrismaClient directly — no HTTP API calls needed.
 * All entities are resolved by name, not hardcoded UUIDs.
 *
 * Usage: npx ts-node prisma/seed-dre-real.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MODEL_NAME = "DRE TOP Moto - Estrutura Real";
const COMPANY_NAME = "Matriz";

interface DreLineDef {
  sortOrder: number;
  label: string;
  type: "HEADER" | "FINANCIAL" | "SUBTOTAL" | "CALCULATED";
  isBold: boolean;
  indentLevel: number;
}

interface AccountLinkDef {
  lineLabel: string;
  accountCode: string;
  signal: number;
}

async function main(): Promise<void> {
  console.log("=== Seed DRE Real Structure ===\n");

  // ---- Resolve company ----
  const company = await prisma.company.findFirst({
    where: { name: COMPANY_NAME },
  });
  if (!company) {
    console.error(
      `Company "${COMPANY_NAME}" not found. Run the main seed (prisma/seed.ts) first.`
    );
    process.exit(1);
  }
  console.log(`Company: ${company.name} (${company.id})\n`);

  // ---- Delete existing model (if any) ----
  const existingModel = await prisma.dreModel.findFirst({
    where: { name: MODEL_NAME, companyId: company.id },
  });

  if (existingModel) {
    console.log(`Deleting existing model "${MODEL_NAME}" (${existingModel.id})...`);
    // Delete in dependency order: links → lines → model
    await prisma.dreAccountLink.deleteMany({
      where: { dreModelId: existingModel.id },
    });
    await prisma.dreModelLine.deleteMany({
      where: { dreModelId: existingModel.id },
    });
    await prisma.dreModel.delete({
      where: { id: existingModel.id },
    });
    console.log("  Existing model deleted.\n");
  } else {
    console.log("No existing model found, creating fresh.\n");
  }

  // ---- Create new DRE model ----
  const dreModel = await prisma.dreModel.create({
    data: {
      companyId: company.id,
      name: MODEL_NAME,
      isDefault: false,
    },
  });
  console.log(`Created model: ${dreModel.name} (${dreModel.id})\n`);

  // ---- Define DRE lines ----
  const lineDefs: DreLineDef[] = [
    // === FATURAMENTO ===
    { sortOrder: 0, label: "FATURAMENTO", type: "HEADER", isBold: true, indentLevel: 0 },
    { sortOrder: 1, label: "FATURAMENTO MOTOS NOVAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 2, label: "(-) DEVOLUÇÕES MOTOS NOVAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 3, label: "(-) BONIFICAÇÕES SOBRE VENDAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 4, label: "VENDA DE MOTOS NOVAS", type: "SUBTOTAL", isBold: true, indentLevel: 1 },
    { sortOrder: 5, label: "FATURAMENTO MOTOS USADAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 6, label: "(-) DEVOLUÇÕES MOTOS USADAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 7, label: "VENDA DE MOTOS USADAS", type: "SUBTOTAL", isBold: true, indentLevel: 1 },
    { sortOrder: 8, label: "FATURAMENTO PEÇAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 9, label: "(-) DEVOLUÇÕES", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 10, label: "VENDA DE PEÇAS", type: "SUBTOTAL", isBold: true, indentLevel: 1 },
    { sortOrder: 11, label: "OFICINA (Mão de Obra)", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 12, label: "FATURAMENTO PÓS VENDA", type: "SUBTOTAL", isBold: true, indentLevel: 1 },
    { sortOrder: 13, label: "CNH ($)", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 14, label: "RETORNO FINANCEIRO", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 15, label: "DESCONTOS CONCEDIDOS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 16, label: "RECEITAS F&I", type: "FINANCIAL", isBold: false, indentLevel: 1 },

    // === CUSTOS ===
    { sortOrder: 17, label: "CUSTOS TOTAIS", type: "HEADER", isBold: true, indentLevel: 0 },
    { sortOrder: 18, label: "CUSTOS MOTOS NOVAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 19, label: "CUSTOS MOTOS USADAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 20, label: "CUSTO DE SERVIÇOS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 21, label: "CUSTOS PEÇAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },

    // === LUCRO BRUTO ===
    { sortOrder: 22, label: "LUCRO BRUTO", type: "CALCULATED", isBold: true, indentLevel: 0 },

    // === DESPESAS ===
    { sortOrder: 23, label: "DESPESAS TOTAIS", type: "HEADER", isBold: true, indentLevel: 0 },
    { sortOrder: 24, label: "DESPESAS OPERACIONAIS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 25, label: "DESPESAS PESSOAL", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 26, label: "DESPESAS ADMINISTRATIVAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 27, label: "DESPESA COMERCIAL", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 28, label: "OUTRAS RECEITAS/DESPESAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },

    // === RESULTADO OPERACIONAL ===
    { sortOrder: 29, label: "RESULTADO OPERACIONAL", type: "CALCULATED", isBold: true, indentLevel: 0 },

    // === FINANCEIRO ===
    { sortOrder: 30, label: "RESULTADO FINANCEIRO", type: "HEADER", isBold: true, indentLevel: 0 },
    { sortOrder: 31, label: "DESPESAS FINANCEIRAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 32, label: "RECEITAS FINANCEIRAS", type: "FINANCIAL", isBold: false, indentLevel: 1 },

    // === IMPOSTOS ===
    { sortOrder: 33, label: "IMPOSTOS S/ LUCRO", type: "HEADER", isBold: true, indentLevel: 0 },
    { sortOrder: 34, label: "(-) IRPJ/CSLL PAGO", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 35, label: "(-) IRPJ/CSLL DEVIDO", type: "FINANCIAL", isBold: false, indentLevel: 1 },
    { sortOrder: 36, label: "RESULTADO FISCAL", type: "CALCULATED", isBold: true, indentLevel: 0 },

    // === INVESTIMENTOS ===
    { sortOrder: 37, label: "INVESTIMENTOS", type: "FINANCIAL", isBold: false, indentLevel: 0 },
    { sortOrder: 38, label: "RESULTADO PÓS INVESTIMENTOS", type: "CALCULATED", isBold: true, indentLevel: 0 },

    // === EBITDA ===
    { sortOrder: 39, label: "EBITIDA", type: "CALCULATED", isBold: true, indentLevel: 0 },
  ];

  console.log(`Creating ${lineDefs.length} DRE lines...`);
  const lineByLabel: Record<string, string> = {}; // label → id

  for (const def of lineDefs) {
    const line = await prisma.dreModelLine.create({
      data: {
        dreModelId: dreModel.id,
        label: def.label,
        type: def.type,
        sortOrder: def.sortOrder,
        isBold: def.isBold,
        indentLevel: def.indentLevel,
      },
    });
    lineByLabel[def.label] = line.id;
    console.log(
      `  [${String(def.sortOrder).padStart(2, " ")}] ${def.type.padEnd(12)} ${def.label} -> ${line.id}`
    );
  }

  // ---- Create DreAccountLinks ----
  // Revenue accounts: signal -1 (credit balance → positive display)
  // Contra-revenue (deductions): signal -1 (positive balance → negative contribution)
  // Cost/expense accounts: signal 1 (debit balance → positive display)
  const linkDefs: AccountLinkDef[] = [
    // === RECEITAS (4.x) ===
    { lineLabel: "FATURAMENTO MOTOS NOVAS", accountCode: "4.1.01.01.000000", signal: -1 },
    { lineLabel: "(-) DEVOLUÇÕES MOTOS NOVAS", accountCode: "4.1.02.01.000001", signal: -1 },

    { lineLabel: "FATURAMENTO PEÇAS", accountCode: "4.1.01.03.000000", signal: -1 },
    { lineLabel: "(-) DEVOLUÇÕES", accountCode: "4.1.02.01.000002", signal: -1 },

    { lineLabel: "OFICINA (Mão de Obra)", accountCode: "4.1.01.05.000000", signal: -1 },

    { lineLabel: "CNH ($)", accountCode: "4.1.01.06.000001", signal: -1 },

    { lineLabel: "RETORNO FINANCEIRO", accountCode: "4.1.05.01.000000", signal: -1 },

    // RECEITAS F&I (comissões de financiamento)
    { lineLabel: "RECEITAS F&I", accountCode: "4.1.01.06.000002", signal: -1 },
    { lineLabel: "RECEITAS F&I", accountCode: "4.1.01.06.000008", signal: -1 },
    { lineLabel: "RECEITAS F&I", accountCode: "4.1.01.06.000009", signal: -1 },

    // === CUSTOS (3.x) ===
    { lineLabel: "CUSTOS MOTOS NOVAS", accountCode: "3.1.01.01.000000", signal: 1 },
    { lineLabel: "CUSTOS PEÇAS", accountCode: "3.1.01.03.000000", signal: 1 },

    // === DESPESAS (3.2.x) ===
    { lineLabel: "DESPESAS OPERACIONAIS", accountCode: "3.2.01.02.000000", signal: 1 },
    { lineLabel: "DESPESAS OPERACIONAIS", accountCode: "3.2.01.05.000000", signal: 1 },

    { lineLabel: "DESPESAS PESSOAL", accountCode: "3.2.01.04.000000", signal: 1 },

    { lineLabel: "DESPESAS ADMINISTRATIVAS", accountCode: "3.2.01.01.000000", signal: 1 },

    { lineLabel: "DESPESA COMERCIAL", accountCode: "3.2.01.06.000000", signal: 1 },

    { lineLabel: "OUTRAS RECEITAS/DESPESAS", accountCode: "3.2.02.00.000000", signal: 1 },

    // === FINANCEIRO ===
    { lineLabel: "DESPESAS FINANCEIRAS", accountCode: "3.2.01.03.000000", signal: 1 },
    { lineLabel: "RECEITAS FINANCEIRAS", accountCode: "4.1.05.00.000000", signal: -1 },
  ];

  console.log(`\nCreating ${linkDefs.length} DreAccountLink records...`);
  let created = 0;
  let skipped = 0;

  for (const linkDef of linkDefs) {
    const lineId = lineByLabel[linkDef.lineLabel];
    if (!lineId) {
      console.log(`  SKIP: line "${linkDef.lineLabel}" not found`);
      skipped++;
      continue;
    }
    await prisma.dreAccountLink.create({
      data: {
        dreModelId: dreModel.id,
        dreLineId: lineId,
        accountCode: linkDef.accountCode,
        signal: linkDef.signal,
      },
    });
    created++;
    console.log(
      `  ${linkDef.lineLabel.padEnd(35)} <- ${linkDef.accountCode.padEnd(25)} signal=${String(linkDef.signal).padStart(2)}`
    );
  }

  console.log(`\n=== DRE Real Structure complete! ===`);
  console.log(`Model: ${dreModel.name} (${dreModel.id})`);
  console.log(`Lines: ${lineDefs.length}`);
  console.log(`Account links: ${created} created, ${skipped} skipped`);
  console.log(`\nNext step: Run seed-dre-formulas.ts to create metrics and formulas.`);
}

main()
  .catch((e) => {
    console.error("Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

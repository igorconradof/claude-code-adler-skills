/**
 * Seed script: Creates MetricDictionary entries for all DRE lines
 * and links them via metricId, including CALCULATED formulas.
 *
 * All UUIDs are resolved dynamically by looking up the DRE model
 * by name and lines by label — no hardcoded IDs.
 *
 * Usage: npx ts-node prisma/seed-dre-formulas.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MODEL_NAME = "DRE TOP Moto - Estrutura Real";

// Maps internal keys to the actual database labels created by seed-dre-real.ts
const LABEL_MAP: Record<string, string> = {
  FATURAMENTO_MOTOS_NOVAS: "FATURAMENTO MOTOS NOVAS",
  DEVOLUCOES_MOTOS_NOVAS: "(-) DEVOLUÇÕES MOTOS NOVAS",
  BONIFICACOES_SOBRE_VENDAS: "(-) BONIFICAÇÕES SOBRE VENDAS",
  FATURAMENTO_MOTOS_USADAS: "FATURAMENTO MOTOS USADAS",
  DEVOLUCOES_MOTOS_USADAS: "(-) DEVOLUÇÕES MOTOS USADAS",
  FATURAMENTO_PECAS: "FATURAMENTO PEÇAS",
  DEVOLUCOES: "(-) DEVOLUÇÕES",
  OFICINA: "OFICINA (Mão de Obra)",
  CNH: "CNH ($)",
  RETORNO_FINANCEIRO: "RETORNO FINANCEIRO",
  DESCONTOS_CONCEDIDOS: "DESCONTOS CONCEDIDOS",
  RECEITAS_FI: "RECEITAS F&I",
  CUSTOS_MOTOS_NOVAS: "CUSTOS MOTOS NOVAS",
  CUSTOS_MOTOS_USADAS: "CUSTOS MOTOS USADAS",
  CUSTO_DE_SERVICOS: "CUSTO DE SERVIÇOS",
  CUSTOS_PECAS: "CUSTOS PEÇAS",
  DESPESAS_OPERACIONAIS: "DESPESAS OPERACIONAIS",
  DESPESAS_PESSOAL: "DESPESAS PESSOAL",
  DESPESAS_ADMINISTRATIVAS: "DESPESAS ADMINISTRATIVAS",
  DESPESA_COMERCIAL: "DESPESA COMERCIAL",
  OUTRAS_RECEITAS_DESPESAS: "OUTRAS RECEITAS/DESPESAS",
  DESPESAS_FINANCEIRAS: "DESPESAS FINANCEIRAS",
  RECEITAS_FINANCEIRAS: "RECEITAS FINANCEIRAS",
  IRPJ_CSLL_PAGO: "(-) IRPJ/CSLL PAGO",
  IRPJ_CSLL_DEVIDO: "(-) IRPJ/CSLL DEVIDO",
  INVESTIMENTOS: "INVESTIMENTOS",
  LUCRO_BRUTO: "LUCRO BRUTO",
  RESULTADO_OPERACIONAL: "RESULTADO OPERACIONAL",
  RESULTADO_FISCAL: "RESULTADO FISCAL",
  RESULTADO_POS_INVESTIMENTOS: "RESULTADO PÓS INVESTIMENTOS",
  EBITIDA: "EBITIDA",
};

// AstNode helper types
interface AstNode {
  type: string;
  value?: number;
  ref?: string;
  left?: AstNode;
  right?: AstNode;
  children?: AstNode[];
}

function ref(id: string): AstNode {
  return { type: "ref", ref: id };
}

function sum(children: AstNode[]): AstNode {
  return { type: "sum", children };
}

function subtract(left: AstNode, right: AstNode): AstNode {
  return { type: "subtract", left, right };
}

function add(left: AstNode, right: AstNode): AstNode {
  return { type: "add", left, right };
}

async function main(): Promise<void> {
  console.log("=== Seed DRE Formulas ===\n");

  // ---- Resolve model dynamically ----
  const model = await prisma.dreModel.findFirst({
    where: { name: MODEL_NAME },
  });
  if (!model) {
    console.error(
      `Model "${MODEL_NAME}" not found. Run seed-dre-real.ts first.`
    );
    process.exit(1);
  }
  console.log(`Model: ${model.name} (${model.id})\n`);

  // ---- Resolve all lines in one query ----
  const allLines = await prisma.dreModelLine.findMany({
    where: { dreModelId: model.id },
  });
  const lineByLabel: Record<string, (typeof allLines)[number]> = {};
  for (const line of allLines) {
    lineByLabel[line.label] = line;
  }

  function getLineId(key: string): string | undefined {
    const label = LABEL_MAP[key];
    if (!label) {
      console.warn(`  WARN: No label mapping for key "${key}"`);
      return undefined;
    }
    const line = lineByLabel[label];
    if (!line) {
      console.warn(`  WARN: Line not found for label "${label}" (key: ${key})`);
      return undefined;
    }
    return line.id;
  }

  // ---- STEP 1: Create FINANCIAL MetricDictionary entries ----
  console.log("Step 1: Creating FINANCIAL metric entries...");

  const financialLines: Array<{
    key: string;
    code: string;
    name: string;
  }> = [
    // RECEITAS
    {
      key: "FATURAMENTO_MOTOS_NOVAS",
      code: "DRE_REC_MOTOS_NOVAS",
      name: "Faturamento Motos Novas",
    },
    {
      key: "DEVOLUCOES_MOTOS_NOVAS",
      code: "DRE_DEV_MOTOS_NOVAS",
      name: "(-) Devoluções Motos Novas",
    },
    {
      key: "BONIFICACOES_SOBRE_VENDAS",
      code: "DRE_BONIF_VENDAS",
      name: "(-) Bonificações sobre Vendas",
    },
    {
      key: "FATURAMENTO_MOTOS_USADAS",
      code: "DRE_REC_MOTOS_USADAS",
      name: "Faturamento Motos Usadas",
    },
    {
      key: "DEVOLUCOES_MOTOS_USADAS",
      code: "DRE_DEV_MOTOS_USADAS",
      name: "(-) Devoluções Motos Usadas",
    },
    {
      key: "FATURAMENTO_PECAS",
      code: "DRE_REC_PECAS",
      name: "Faturamento Peças",
    },
    {
      key: "DEVOLUCOES",
      code: "DRE_DEV_PECAS",
      name: "(-) Devoluções Peças",
    },
    {
      key: "OFICINA",
      code: "DRE_OFICINA",
      name: "Oficina (Mão de Obra)",
    },
    { key: "CNH", code: "DRE_CNH", name: "CNH ($)" },
    {
      key: "RETORNO_FINANCEIRO",
      code: "DRE_RET_FIN",
      name: "Retorno Financeiro",
    },
    {
      key: "DESCONTOS_CONCEDIDOS",
      code: "DRE_DESC_CONC",
      name: "Descontos Concedidos",
    },
    { key: "RECEITAS_FI", code: "DRE_REC_FI", name: "Receitas F&I" },
    // CUSTOS
    {
      key: "CUSTOS_MOTOS_NOVAS",
      code: "DRE_CUST_MOTOS_NOVAS",
      name: "Custos Motos Novas",
    },
    {
      key: "CUSTOS_MOTOS_USADAS",
      code: "DRE_CUST_MOTOS_USADAS",
      name: "Custos Motos Usadas",
    },
    {
      key: "CUSTO_DE_SERVICOS",
      code: "DRE_CUST_SERVICOS",
      name: "Custo de Serviços",
    },
    {
      key: "CUSTOS_PECAS",
      code: "DRE_CUST_PECAS",
      name: "Custos Peças",
    },
    // DESPESAS
    {
      key: "DESPESAS_OPERACIONAIS",
      code: "DRE_DESP_OP",
      name: "Despesas Operacionais",
    },
    {
      key: "DESPESAS_PESSOAL",
      code: "DRE_DESP_PESSOAL",
      name: "Despesas Pessoal",
    },
    {
      key: "DESPESAS_ADMINISTRATIVAS",
      code: "DRE_DESP_ADM",
      name: "Despesas Administrativas",
    },
    {
      key: "DESPESA_COMERCIAL",
      code: "DRE_DESP_COM",
      name: "Despesa Comercial",
    },
    {
      key: "OUTRAS_RECEITAS_DESPESAS",
      code: "DRE_OUTRAS",
      name: "Outras Receitas/Despesas",
    },
    // FINANCEIRO
    {
      key: "DESPESAS_FINANCEIRAS",
      code: "DRE_DESP_FIN",
      name: "Despesas Financeiras",
    },
    {
      key: "RECEITAS_FINANCEIRAS",
      code: "DRE_REC_FINANC",
      name: "Receitas Financeiras",
    },
    // IMPOSTOS
    {
      key: "IRPJ_CSLL_PAGO",
      code: "DRE_IRPJ_PAGO",
      name: "(-) IRPJ/CSLL Pago",
    },
    {
      key: "IRPJ_CSLL_DEVIDO",
      code: "DRE_IRPJ_DEVIDO",
      name: "(-) IRPJ/CSLL Devido",
    },
    // INVESTIMENTOS
    {
      key: "INVESTIMENTOS",
      code: "DRE_INVEST",
      name: "Investimentos",
    },
  ];

  const metricByKey: Record<string, string> = {};

  for (const fl of financialLines) {
    const metric = await prisma.metricDictionary.upsert({
      where: { code: fl.code },
      create: {
        code: fl.code,
        name: fl.name,
        type: "FINANCIAL",
        description: `Métrica financeira vinculada ao balancete - ${fl.name}`,
      },
      update: { name: fl.name, type: "FINANCIAL" },
    });
    metricByKey[fl.key] = metric.id;

    // Link metric to DreModelLine (resolved dynamically by label)
    const lineId = getLineId(fl.key);
    if (lineId) {
      await prisma.dreModelLine.update({
        where: { id: lineId },
        data: { metricId: metric.id },
      });
    }
    console.log(`  ${fl.code} -> ${metric.id}`);
  }

  // ---- STEP 2: Create CALCULATED MetricDictionary entries ----
  console.log("\nStep 2: Creating CALCULATED formulas...");

  // LUCRO BRUTO = (sum of all revenue items) - (sum of all cost items)
  const todasReceitas = sum([
    ref(metricByKey.FATURAMENTO_MOTOS_NOVAS),
    ref(metricByKey.DEVOLUCOES_MOTOS_NOVAS),
    ref(metricByKey.BONIFICACOES_SOBRE_VENDAS),
    ref(metricByKey.FATURAMENTO_MOTOS_USADAS),
    ref(metricByKey.DEVOLUCOES_MOTOS_USADAS),
    ref(metricByKey.FATURAMENTO_PECAS),
    ref(metricByKey.DEVOLUCOES),
    ref(metricByKey.OFICINA),
    ref(metricByKey.CNH),
    ref(metricByKey.RETORNO_FINANCEIRO),
    ref(metricByKey.DESCONTOS_CONCEDIDOS),
    ref(metricByKey.RECEITAS_FI),
  ]);

  const todosCustos = sum([
    ref(metricByKey.CUSTOS_MOTOS_NOVAS),
    ref(metricByKey.CUSTOS_MOTOS_USADAS),
    ref(metricByKey.CUSTO_DE_SERVICOS),
    ref(metricByKey.CUSTOS_PECAS),
  ]);

  const lucroBrutoExpr = subtract(todasReceitas, todosCustos);

  const lucroBrutoMetric = await prisma.metricDictionary.upsert({
    where: { code: "DRE_LUCRO_BRUTO" },
    create: {
      code: "DRE_LUCRO_BRUTO",
      name: "Lucro Bruto",
      type: "CALCULATED",
      description: "Total Receitas - Total Custos",
      expressionJson: lucroBrutoExpr as any,
    },
    update: {
      name: "Lucro Bruto",
      type: "CALCULATED",
      expressionJson: lucroBrutoExpr as any,
    },
  });
  metricByKey.LUCRO_BRUTO = lucroBrutoMetric.id;

  const lucroBrutoLineId = getLineId("LUCRO_BRUTO");
  if (lucroBrutoLineId) {
    await prisma.dreModelLine.update({
      where: { id: lucroBrutoLineId },
      data: { metricId: lucroBrutoMetric.id },
    });
  }
  console.log(`  DRE_LUCRO_BRUTO -> ${lucroBrutoMetric.id}`);

  // RESULTADO OPERACIONAL = LUCRO BRUTO - (DESPESAS OPERACIONAIS + PESSOAL + ADM + COMERCIAL + OUTRAS)
  const todasDespesas = sum([
    ref(metricByKey.DESPESAS_OPERACIONAIS),
    ref(metricByKey.DESPESAS_PESSOAL),
    ref(metricByKey.DESPESAS_ADMINISTRATIVAS),
    ref(metricByKey.DESPESA_COMERCIAL),
    ref(metricByKey.OUTRAS_RECEITAS_DESPESAS),
  ]);

  const resultadoOpExpr = subtract(ref(lucroBrutoMetric.id), todasDespesas);

  const resultadoOpMetric = await prisma.metricDictionary.upsert({
    where: { code: "DRE_RESULTADO_OPERACIONAL" },
    create: {
      code: "DRE_RESULTADO_OPERACIONAL",
      name: "Resultado Operacional",
      type: "CALCULATED",
      description: "Lucro Bruto - Despesas Totais",
      expressionJson: resultadoOpExpr as any,
    },
    update: {
      name: "Resultado Operacional",
      type: "CALCULATED",
      expressionJson: resultadoOpExpr as any,
    },
  });
  metricByKey.RESULTADO_OPERACIONAL = resultadoOpMetric.id;

  const resultadoOpLineId = getLineId("RESULTADO_OPERACIONAL");
  if (resultadoOpLineId) {
    await prisma.dreModelLine.update({
      where: { id: resultadoOpLineId },
      data: { metricId: resultadoOpMetric.id },
    });
  }
  console.log(`  DRE_RESULTADO_OPERACIONAL -> ${resultadoOpMetric.id}`);

  // RESULTADO FISCAL = RESULTADO OPERACIONAL + RECEITAS FINANCEIRAS - DESPESAS FINANCEIRAS - IRPJ/CSLL PAGO - IRPJ/CSLL DEVIDO
  const resultadoFiscalExpr = {
    type: "subtract" as const,
    left: {
      type: "subtract" as const,
      left: {
        type: "add" as const,
        left: ref(resultadoOpMetric.id),
        right: ref(metricByKey.RECEITAS_FINANCEIRAS),
      },
      right: ref(metricByKey.DESPESAS_FINANCEIRAS),
    },
    right: {
      type: "add" as const,
      left: ref(metricByKey.IRPJ_CSLL_PAGO),
      right: ref(metricByKey.IRPJ_CSLL_DEVIDO),
    },
  };

  const resultadoFiscalMetric = await prisma.metricDictionary.upsert({
    where: { code: "DRE_RESULTADO_FISCAL" },
    create: {
      code: "DRE_RESULTADO_FISCAL",
      name: "Resultado Fiscal",
      type: "CALCULATED",
      description:
        "Resultado Operacional + Rec. Fin. - Desp. Fin. - IRPJ/CSLL",
      expressionJson: resultadoFiscalExpr as any,
    },
    update: {
      name: "Resultado Fiscal",
      type: "CALCULATED",
      expressionJson: resultadoFiscalExpr as any,
    },
  });
  metricByKey.RESULTADO_FISCAL = resultadoFiscalMetric.id;

  const resultadoFiscalLineId = getLineId("RESULTADO_FISCAL");
  if (resultadoFiscalLineId) {
    await prisma.dreModelLine.update({
      where: { id: resultadoFiscalLineId },
      data: { metricId: resultadoFiscalMetric.id },
    });
  }
  console.log(`  DRE_RESULTADO_FISCAL -> ${resultadoFiscalMetric.id}`);

  // RESULTADO PÓS INVESTIMENTOS = RESULTADO FISCAL - INVESTIMENTOS
  const resultadoPosInvExpr = subtract(
    ref(resultadoFiscalMetric.id),
    ref(metricByKey.INVESTIMENTOS)
  );

  const resultadoPosInvMetric = await prisma.metricDictionary.upsert({
    where: { code: "DRE_RESULTADO_POS_INV" },
    create: {
      code: "DRE_RESULTADO_POS_INV",
      name: "Resultado Pós Investimentos",
      type: "CALCULATED",
      description: "Resultado Fiscal - Investimentos",
      expressionJson: resultadoPosInvExpr as any,
    },
    update: {
      name: "Resultado Pós Investimentos",
      type: "CALCULATED",
      expressionJson: resultadoPosInvExpr as any,
    },
  });
  metricByKey.RESULTADO_POS_INVESTIMENTOS = resultadoPosInvMetric.id;

  const resultadoPosInvLineId = getLineId("RESULTADO_POS_INVESTIMENTOS");
  if (resultadoPosInvLineId) {
    await prisma.dreModelLine.update({
      where: { id: resultadoPosInvLineId },
      data: { metricId: resultadoPosInvMetric.id },
    });
  }
  console.log(`  DRE_RESULTADO_POS_INV -> ${resultadoPosInvMetric.id}`);

  // EBITIDA = RESULTADO OPERACIONAL + DESPESAS FINANCEIRAS - RECEITAS FINANCEIRAS
  // (EBITDA removes financial result and tax effects from the operating result.
  //  Since financial result is: RECEITAS_FIN - DESPESAS_FIN, we add back the net
  //  financial expense to the operating result.)
  const ebitidaExpr = {
    type: "subtract" as const,
    left: {
      type: "add" as const,
      left: ref(resultadoOpMetric.id),
      right: ref(metricByKey.DESPESAS_FINANCEIRAS),
    },
    right: ref(metricByKey.RECEITAS_FINANCEIRAS),
  };

  const ebitidaMetric = await prisma.metricDictionary.upsert({
    where: { code: "DRE_EBITIDA" },
    create: {
      code: "DRE_EBITIDA",
      name: "EBITIDA",
      type: "CALCULATED",
      description:
        "Resultado Operacional + Desp. Fin. - Rec. Fin. (exclui efeitos financeiros e tributários)",
      expressionJson: ebitidaExpr as any,
    },
    update: {
      name: "EBITIDA",
      type: "CALCULATED",
      expressionJson: ebitidaExpr as any,
    },
  });
  metricByKey.EBITIDA = ebitidaMetric.id;

  const ebitidaLineId = getLineId("EBITIDA");
  if (ebitidaLineId) {
    await prisma.dreModelLine.update({
      where: { id: ebitidaLineId },
      data: { metricId: ebitidaMetric.id },
    });
  }
  console.log(`  DRE_EBITIDA -> ${ebitidaMetric.id}`);

  // ---- STEP 3: Create MetricDependencies ----
  console.log("\nStep 3: Creating metric dependencies...");

  const calcMetrics = [
    {
      metricId: lucroBrutoMetric.id,
      key: "DRE_LUCRO_BRUTO",
      deps: [
        ...[
          "FATURAMENTO_MOTOS_NOVAS",
          "DEVOLUCOES_MOTOS_NOVAS",
          "BONIFICACOES_SOBRE_VENDAS",
          "FATURAMENTO_MOTOS_USADAS",
          "DEVOLUCOES_MOTOS_USADAS",
          "FATURAMENTO_PECAS",
          "DEVOLUCOES",
          "OFICINA",
          "CNH",
          "RETORNO_FINANCEIRO",
          "DESCONTOS_CONCEDIDOS",
          "RECEITAS_FI",
          "CUSTOS_MOTOS_NOVAS",
          "CUSTOS_MOTOS_USADAS",
          "CUSTO_DE_SERVICOS",
          "CUSTOS_PECAS",
        ].map((k) => metricByKey[k]),
      ],
    },
    {
      metricId: resultadoOpMetric.id,
      key: "DRE_RESULTADO_OPERACIONAL",
      deps: [
        lucroBrutoMetric.id,
        ...[
          "DESPESAS_OPERACIONAIS",
          "DESPESAS_PESSOAL",
          "DESPESAS_ADMINISTRATIVAS",
          "DESPESA_COMERCIAL",
          "OUTRAS_RECEITAS_DESPESAS",
        ].map((k) => metricByKey[k]),
      ],
    },
    {
      metricId: resultadoFiscalMetric.id,
      key: "DRE_RESULTADO_FISCAL",
      deps: [
        resultadoOpMetric.id,
        metricByKey.RECEITAS_FINANCEIRAS,
        metricByKey.DESPESAS_FINANCEIRAS,
        metricByKey.IRPJ_CSLL_PAGO,
        metricByKey.IRPJ_CSLL_DEVIDO,
      ],
    },
    {
      metricId: resultadoPosInvMetric.id,
      key: "DRE_RESULTADO_POS_INV",
      deps: [resultadoFiscalMetric.id, metricByKey.INVESTIMENTOS],
    },
    {
      metricId: ebitidaMetric.id,
      key: "DRE_EBITIDA",
      deps: [
        resultadoOpMetric.id,
        metricByKey.DESPESAS_FINANCEIRAS,
        metricByKey.RECEITAS_FINANCEIRAS,
      ],
    },
  ];

  for (const cm of calcMetrics) {
    for (const depId of cm.deps) {
      await prisma.metricDependency.upsert({
        where: {
          sourceId_targetId: {
            sourceId: cm.metricId,
            targetId: depId,
          },
        },
        create: { sourceId: cm.metricId, targetId: depId },
        update: {},
      });
    }
    console.log(`  ${cm.key}: ${cm.deps.length} dependencies`);
  }

  console.log("\n=== DRE Formulas seeding complete! ===");
  console.log(`Model: ${model.name} (${model.id})`);
  console.log("Run: POST /dre/calculate with source=TRIAL_BALANCE to test");
}

main()
  .catch((e) => {
    console.error("Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

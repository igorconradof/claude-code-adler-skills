import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log("Iniciando seed...");

  // Clean existing data in dependency order (children first to respect FK constraints)
  await prisma.indicatorResult.deleteMany();
  await prisma.indicator.deleteMany();
  await prisma.actionPlan.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.dreAccountLink.deleteMany();
  await prisma.dreModelLine.deleteMany();
  await prisma.dreModel.deleteMany();
  await prisma.metricDependency.deleteMany();
  await prisma.metricDictionary.deleteMany();
  await prisma.budgetDeltaRule.deleteMany();
  await prisma.budgetScenario.deleteMany();
  await prisma.budgetLine.deleteMany();
  await prisma.budgetVersion.deleteMany();
  await prisma.budgetCycle.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.reconciliationLock.deleteMany();
  await prisma.costProfitEntry.deleteMany();
  await prisma.trialBalanceEntry.deleteMany();
  await prisma.integrationsConfig.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.account.deleteMany();
  await prisma.costCenter.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.company.deleteMany();
  await prisma.organization.deleteMany();
  console.log("Dados anteriores limpos");

  // 1. Organization
  const org = await prisma.organization.create({
    data: {
      name: "Empresa Demo SA",
      document: "00.000.000/0001-00",
    },
  });
  console.log(`Organization: ${org.id}`);

  // 2. Company
  const company = await prisma.company.create({
    data: {
      organizationId: org.id,
      name: "Matriz",
    },
  });
  console.log(`Company: ${company.id}`);

  // 3. Branch
  const branch = await prisma.branch.create({
    data: {
      companyId: company.id,
      name: "Filial Central",
    },
  });
  console.log(`Branch: ${branch.id}`);

  // 4. Cost Centers
  const ccAdmin = await prisma.costCenter.create({
    data: {
      branchId: branch.id,
      code: "CC001",
      name: "Administrativo",
    },
  });
  const ccSales = await prisma.costCenter.create({
    data: {
      branchId: branch.id,
      code: "CC002",
      name: "Comercial",
    },
  });
  const ccOps = await prisma.costCenter.create({
    data: {
      branchId: branch.id,
      code: "CC003",
      name: "Operacoes",
    },
  });
  console.log("Cost Centers criados");

  // 5. Admin user (senha deve ser alterada no primeiro login)
  const passwordHash = await bcrypt.hash(process.env["ADMIN_SEED_PASSWORD"] ?? "Admin@123", 12);
  const admin = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: "admin@empresa.com",
      passwordHash,
      name: "Administrador",
      role: "ADMIN",
    },
  });
  console.log(`User admin criado: ${admin.id}`);

  // 6. Budget Cycle
  const cycle = await prisma.budgetCycle.create({
    data: {
      companyId: company.id,
      name: "Orcamento 2025",
      year: 2025,
      status: "ACTIVE",
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-12-31"),
    },
  });
  console.log(`BudgetCycle: ${cycle.id}`);

  // 7. Budget Version (aprovada) com linhas
  const version = await prisma.budgetVersion.create({
    data: {
      cycleId: cycle.id,
      name: "Versao Original",
      description: "Versao base aprovada pela diretoria",
      status: "APPROVED",
      isLocked: true,
      version: 1,
    },
  });
  console.log(`BudgetVersion: ${version.id}`);

  // Budget lines
  const lines = [
    { costCenterId: ccSales.id, accountCode: "REC001", accountName: "Receita Bruta de Vendas", type: "REVENUE" as const, amount: 1000000.0, period: "2025-01" },
    { costCenterId: ccSales.id, accountCode: "REC002", accountName: "Receita de Servicos", type: "REVENUE" as const, amount: 500000.0, period: "2025-01" },
    { costCenterId: ccOps.id, accountCode: "CUST001", accountName: "Custo de Mao de Obra", type: "COST" as const, amount: 300000.0, period: "2025-01" },
    { costCenterId: ccOps.id, accountCode: "CUST002", accountName: "Custo de Materiais", type: "COST" as const, amount: 200000.0, period: "2025-01" },
    { costCenterId: ccAdmin.id, accountCode: "DESP001", accountName: "Despesas Administrativas", type: "EXPENSE" as const, amount: 150000.0, period: "2025-01" },
    { costCenterId: ccAdmin.id, accountCode: "DESP002", accountName: "Despesas com TI", type: "EXPENSE" as const, amount: 80000.0, period: "2025-01" },
  ];

  for (const line of lines) {
    await prisma.budgetLine.create({
      data: { ...line, versionId: version.id },
    });
  }
  console.log(`${lines.length} BudgetLines criadas`);

  // 8. Budget Scenario com delta rules
  const scenario = await prisma.budgetScenario.create({
    data: {
      versionId: version.id,
      name: "Cenario Otimista",
      description: "Crescimento de 10% nas receitas",
    },
  });

  await prisma.budgetDeltaRule.create({
    data: {
      scenarioId: scenario.id,
      targetAccountCode: "REC001",
      type: "PERCENTAGE",
      value: 10.0,
      description: "Aumento de 10% na receita",
    },
  });
  console.log("Scenario e DeltaRule criados");

  // 9. Accounts (Plano de Contas)
  const accounts = [
    // RECEITAS — grupo RESULTADO / subgrupo RECEITAS
    { code: "3", name: "RECEITA BRUTA", type: "RECEITA" as const, grupo: "RESULTADO", subgrupo: null },
    { code: "3.1", name: "RECEITA DE VENDAS", type: "RECEITA" as const, grupo: "RESULTADO", subgrupo: "RECEITAS" },
    { code: "3.1.1", name: "Receita Bruta de Vendas", type: "RECEITA" as const, grupo: "RESULTADO", subgrupo: "RECEITAS" },
    { code: "REC001", name: "Receita Bruta de Vendas", type: "RECEITA" as const, grupo: "RESULTADO", subgrupo: "RECEITAS" },
    { code: "REC002", name: "Receita de Servicos", type: "RECEITA" as const, grupo: "RESULTADO", subgrupo: "RECEITAS" },

    // CUSTOS — grupo RESULTADO / subgrupo CUSTOS
    { code: "4", name: "CUSTO DOS SERVICOS", type: "CUSTO" as const, grupo: "RESULTADO", subgrupo: null },
    { code: "4.1", name: "MAO DE OBRA DIRETA", type: "CUSTO" as const, grupo: "RESULTADO", subgrupo: "CUSTOS" },
    { code: "CUST001", name: "Custo de Mao de Obra", type: "CUSTO" as const, grupo: "RESULTADO", subgrupo: "CUSTOS" },
    { code: "CUST002", name: "Custo de Materiais", type: "CUSTO" as const, grupo: "RESULTADO", subgrupo: "CUSTOS" },

    // DESPESAS — grupo RESULTADO / subgrupo DESPESAS
    { code: "5", name: "DESPESAS OPERACIONAIS", type: "DESPESA" as const, grupo: "RESULTADO", subgrupo: null },
    { code: "5.1", name: "DESPESAS ADMINISTRATIVAS", type: "DESPESA" as const, grupo: "RESULTADO", subgrupo: "DESPESAS" },
    { code: "DESP001", name: "Despesas Administrativas", type: "DESPESA" as const, grupo: "RESULTADO", subgrupo: "DESPESAS" },
    { code: "DESP002", name: "Despesas com TI", type: "DESPESA" as const, grupo: "RESULTADO", subgrupo: "DESPESAS" },
  ];

  // First pass: create all accounts
  for (const acct of accounts) {
    await prisma.account.create({
      data: { organizationId: org.id, ...acct },
    });
  }

  // Second pass: resolve parent relationships via code hierarchy
  const allAccounts = await prisma.account.findMany({
    where: { organizationId: org.id },
    select: { id: true, code: true },
  });
  for (const acct of allAccounts) {
    const lastDot = acct.code.lastIndexOf(".");
    if (lastDot === -1) continue;
    const parentCode = acct.code.substring(0, lastDot);
    const parent = allAccounts.find((a) => a.code === parentCode);
    if (parent && parent.id !== acct.id) {
      await prisma.account.update({
        where: { id: acct.id },
        data: { parentId: parent.id },
      });
    }
  }
  console.log(`${accounts.length} Accounts criadas`);

  // 10. Metricas no dicionario
  const mReceita = await prisma.metricDictionary.create({
    data: {
      code: "RECEITA",
      name: "Receita Total",
      description: "Soma de todas as receitas (resolvida por reconciliacao/orcamento)",
      type: "FINANCIAL",
    },
  });

  const mCusto = await prisma.metricDictionary.create({
    data: {
      code: "CUSTO",
      name: "Custo Total",
      description: "Soma de todos os custos",
      type: "FINANCIAL",
    },
  });

  const mDespesa = await prisma.metricDictionary.create({
    data: {
      code: "DESPESA",
      name: "Despesas Totais",
      description: "Soma de todas as despesas",
      type: "FINANCIAL",
    },
  });

  const mEbitda = await prisma.metricDictionary.create({
    data: {
      code: "EBITDA",
      name: "EBITDA",
      description: "Receita - Custo - Despesa",
      type: "CALCULATED",
      expressionJson: {
        type: "subtract",
        left: {
          type: "subtract",
          left: { type: "ref", ref: mReceita.id },
          right: { type: "ref", ref: mCusto.id },
        },
        right: { type: "ref", ref: mDespesa.id },
      },
    },
  });
  console.log("Metricas criadas: RECEITA, CUSTO, DESPESA, EBITDA");

  // RECEITA e FINANCIAL — resolvida por reconciliacao/orcamento, nao CALCULATED

  // Dependencias do EBITDA
  await prisma.metricDependency.createMany({
    data: [
      { sourceId: mEbitda.id, targetId: mReceita.id },
      { sourceId: mEbitda.id, targetId: mCusto.id },
      { sourceId: mEbitda.id, targetId: mDespesa.id },
    ],
  });

  // 11. DRE Model
  const dreModel = await prisma.dreModel.create({
    data: {
      companyId: company.id,
      name: "DRE Gerencial Padrao",
      isDefault: true,
    },
  });

  // DRE Lines
  const dreLines = [
    { label: "RECEITA OPERACIONAL BRUTA", type: "HEADER" as const, sortOrder: 0, isBold: true, indentLevel: 0 },
    { label: "Receita de Vendas", type: "FINANCIAL" as const, sortOrder: 1, metricId: mReceita.id, indentLevel: 1 },
    { label: "Receita de Servicos", type: "FINANCIAL" as const, sortOrder: 2, indentLevel: 1 },
    { label: "RECEITA LIQUIDA", type: "SUBTOTAL" as const, sortOrder: 3, isBold: true, indentLevel: 0 },

    { label: "CUSTOS", type: "HEADER" as const, sortOrder: 4, isBold: true, indentLevel: 0 },
    { label: "Custo de Mao de Obra", type: "FINANCIAL" as const, sortOrder: 5, metricId: mCusto.id, indentLevel: 1 },
    { label: "Custo de Materiais", type: "FINANCIAL" as const, sortOrder: 6, indentLevel: 1 },
    { label: "CUSTO TOTAL", type: "SUBTOTAL" as const, sortOrder: 7, isBold: true, indentLevel: 0 },

    { label: "LUCRO BRUTO", type: "CALCULATED" as const, sortOrder: 8, isBold: true, indentLevel: 0 },

    { label: "DESPESAS OPERACIONAIS", type: "HEADER" as const, sortOrder: 9, isBold: true, indentLevel: 0 },
    { label: "Despesas Administrativas", type: "FINANCIAL" as const, sortOrder: 10, metricId: mDespesa.id, indentLevel: 1 },
    { label: "Despesas com TI", type: "FINANCIAL" as const, sortOrder: 11, indentLevel: 1 },
    { label: "DESPESAS TOTAIS", type: "SUBTOTAL" as const, sortOrder: 12, isBold: true, indentLevel: 0 },

    { label: "EBITDA", type: "CALCULATED" as const, sortOrder: 13, metricId: mEbitda.id, isBold: true, indentLevel: 0 },
  ];

  for (const line of dreLines) {
    await prisma.dreModelLine.create({
      data: { dreModelId: dreModel.id, ...line },
    });
  }
  console.log(`${dreLines.length} DRE Model Lines criadas`);

  // 12. Goal + Indicator
  const goal = await prisma.goal.create({
    data: {
      branchId: branch.id,
      ownerId: admin.id,
      title: "Aumentar margem EBITDA em 15%",
      description: "Objetivo estrategico para 2025",
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-12-31"),
      status: "ACTIVE",
    },
  });

  const indicator = await prisma.indicator.create({
    data: {
      goalId: goal.id,
      baseMetricId: mEbitda.id,
      name: "Margem EBITDA (%)",
      targetValue: 35.0,
      warningThreshold: 25.0,
      criticalThreshold: 15.0,
      period: "MONTHLY",
      unit: "%",
    },
  });

  await prisma.indicatorResult.create({
    data: {
      indicatorId: indicator.id,
      period: "2025-01",
      value: 32.5,
      source: "ACTUAL",
    },
  });
  console.log("Goal, Indicator e Result criados");

  // 13. Ledger entries de exemplo
  const ledgerEntries = [
    { companyId: company.id, costCenterId: ccSales.id, accountCode: "REC001", accountName: "Receita Bruta de Vendas", period: "2025-01", value: 950000.0, sourceSystem: "ERP", sourcePriority: 10, externalId: "ERP-001-2025-01" },
    { companyId: company.id, costCenterId: ccSales.id, accountCode: "REC002", accountName: "Receita de Servicos", period: "2025-01", value: 480000.0, sourceSystem: "ERP", sourcePriority: 10, externalId: "ERP-002-2025-01" },
    { companyId: company.id, costCenterId: ccOps.id, accountCode: "CUST001", accountName: "Custo de Mao de Obra", period: "2025-01", value: 310000.0, sourceSystem: "ERP", sourcePriority: 10, externalId: "ERP-003-2025-01" },
    { companyId: company.id, costCenterId: ccOps.id, accountCode: "CUST002", accountName: "Custo de Materiais", period: "2025-01", value: 195000.0, sourceSystem: "ERP", sourcePriority: 10, externalId: "ERP-004-2025-01" },
    { companyId: company.id, costCenterId: ccAdmin.id, accountCode: "DESP001", accountName: "Despesas Administrativas", period: "2025-01", value: 148000.0, sourceSystem: "ERP", sourcePriority: 10, externalId: "ERP-005-2025-01" },
    { companyId: company.id, costCenterId: ccAdmin.id, accountCode: "DESP002", accountName: "Despesas com TI", period: "2025-01", value: 82000.0, sourceSystem: "ERP", sourcePriority: 10, externalId: "ERP-006-2025-01" },
    // Entrada com menor prioridade (mesmo accountCode, sera ignorada pela RN11)
    { companyId: company.id, costCenterId: ccSales.id, accountCode: "REC001", accountName: "Receita Bruta de Vendas", period: "2025-01", value: 900000.0, sourceSystem: "FOLHA", sourcePriority: 50, externalId: "FOLHA-001-2025-01" },
  ];

  for (const entry of ledgerEntries) {
    await prisma.ledgerEntry.create({ data: entry });
  }
  console.log(`${ledgerEntries.length} LedgerEntries criadas (RN11: prioridade 10 > 50)`);

  // 14. IntegrationsConfig para ERP
  const integrationsConfig = await prisma.integrationsConfig.create({
    data: {
      companyId: company.id,
      erpType: "MICROWORK_CLOUD",
      name: "MicroworkCloud - Matriz",
      apiBaseUrl: "https://microworkcloud.com.br",
      apiKey: "PLACEHOLDER_API_KEY",
      isActive: true,
      reportConfigId: 99,
      reportQueryId: 50,
      reportLayoutId: 99,
      companyListJson: JSON.stringify([27, 28]),
      reportFilters: "Devolvido=False;SemExpedicao=True;TipoVeiculo=null;Consorcio=null;ComExpedicao=True",
    },
  });
  console.log("IntegrationsConfig criada para a Matriz (MicroworkCloud)");

  console.log("\nSeed concluido com sucesso!");
  console.log("Usuario admin criado: admin@empresa.com (defina ADMIN_SEED_PASSWORD no .env para customizar a senha)");
}

main()
  .catch((e) => {
    console.error("Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AstEvaluatorService } from "./ast-evaluator.service";
import type { EvaluationContext } from "./ast-evaluator.service";
import type { AstNode } from "./formula-validator.service";
import { ReconciliationService } from "../reconciliation/reconciliation.service";
import { BudgetCalculationService } from "../budget/budget-calculation.service";
import type { CreateDreModelDto, UpdateDreModelDto } from "./dto/dre-model.dto";
import type { CreateDreLineDto, UpdateDreLineDto } from "./dto/dre-line.dto";
import type { BatchCreateDreAccountLinkDto } from "./dto/dre-link.dto";

export interface DreLineResult {
  lineId: string;
  label: string;
  type: string;
  value: number | null;
  isBold: boolean;
  indentLevel: number;
  sortOrder: number;
  warnings: string[];
}

export interface DreCalculateParams {
  modelId: string;
  period: string;
  companyId: string;
  branchId: string;
  versionId?: string;
  scenarioId?: string;
  source: "BUDGET" | "ACTUAL" | "FORECAST" | "TRIAL_BALANCE";
}

/** Validate that a company belongs to the user's organization. */
async function requireCompanyOwnership(
  prisma: PrismaService,
  companyId: string,
  organizationId: string,
) {
  const company = await prisma.company.findUnique({
    where: { id: companyId, organizationId },
  });
  if (!company) {
    throw new NotFoundException("Empresa nao encontrada");
  }
  return company;
}

@Injectable()
export class DreCalculationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly evaluator: AstEvaluatorService,
    private readonly reconciliationService: ReconciliationService,
    private readonly budgetCalculationService: BudgetCalculationService
  ) {}

  /**
   * Lista todos os modelos de DRE disponiveis para a organizacao.
   */
  async getDreModels(organizationId: string) {
    return this.prisma.dreModel.findMany({
      where: { Company: { organizationId } },
      select: { id: true, name: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Calcula uma DRE completa.
   * Carrega o modelo, percorre as linhas, avalia metricas CALCULATED ou FINANCIAL.
   */
  async calculateDre(params: DreCalculateParams): Promise<DreLineResult[]> {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: params.modelId },
      include: {
        DreModelLine: {
          include: { MetricDictionary: true },
          orderBy: { sortOrder: "asc" },
        },
        DreAccountLink: true,
      },
    });
    if (!model) {
      throw new NotFoundException("Modelo de DRE nao encontrado");
    }

    // Derive organizationId from companyId for downstream service calls.
    // calculateDre is a public endpoint (no auth), so we resolve the org
    // from the company to maintain multi-tenant isolation in downstream calls.
    const company = await this.prisma.company.findUnique({
      where: { id: params.companyId },
      select: { organizationId: true },
    });
    if (!company) {
      throw new NotFoundException("Empresa nao encontrada");
    }
    const organizationId = company.organizationId;

    // Pre-carrega entradas de balancete e linkage para TRIAL_BALANCE
    let trialBalanceMap: Map<string, number> | null = null;
    const lineLinksMap = new Map<string, Array<{ accountCode: string; signal: number }>>();

    if (params.source === "TRIAL_BALANCE") {
      const periodEnd = `${params.period}-31`;
      const periodStart = `${params.period}-01`;
      const entries = await this.prisma.trialBalanceEntry.findMany({
        where: {
          companyId: params.companyId,
          periodStart,
          periodEnd,
        },
        select: { accountCode: true, currentBalance: true },
      });
      trialBalanceMap = new Map<string, number>();
      for (const e of entries) {
        // Contas patrimoniais (Ativo=1, Passivo=2) nao pertencem a DRE.
        if (!this.isDreApplicableAccount(e.accountCode)) continue;
        const existing = trialBalanceMap.get(e.accountCode) ?? 0;
        trialBalanceMap.set(e.accountCode, existing + Number(e.currentBalance));
      }

      // Indexa linkages por dreLineId
      for (const link of model.DreAccountLink) {
        const list = lineLinksMap.get(link.dreLineId) ?? [];
        list.push({ accountCode: link.accountCode, signal: link.signal });
        lineLinksMap.set(link.dreLineId, list);
      }
    }

    // Cache de valores para evitar recalculo dentro da mesma arvore
    const metricValueCache = new Map<string, number>();

    // Mapa metricId → lineId para resolucao de TRIAL_BALANCE no contexto
    const metricToLineId = new Map<string, string>();
    for (const line of model.DreModelLine) {
      if (line.metricId) {
        metricToLineId.set(line.metricId, line.id);
      }
    }

    const context: EvaluationContext = {
      getMetricValue: async (refId: string): Promise<number> => {
        if (metricValueCache.has(refId)) {
          return metricValueCache.get(refId)!;
        }

        const metric = await this.prisma.metricDictionary.findUnique({
          where: { id: refId },
        });
        if (!metric) return 0;

        let value: number;

        if (metric.type === "CALCULATED" && metric.expressionJson) {
          const ast = metric.expressionJson as unknown as AstNode;
          value = await this.evaluator.evaluate(ast, context);
        } else if (params.source === "TRIAL_BALANCE" && trialBalanceMap) {
          // TRIAL_BALANCE: resolve via DreAccountLink para a linha associada a esta metrica
          const lineId = metricToLineId.get(refId);
          if (lineId) {
            value = this.aggregateTrialBalanceForLine(
              lineId,
              lineLinksMap,
              trialBalanceMap
            );
          } else {
            value = 0;
          }
        } else {
          // FINANCIAL: resolve via ReconciliationService (Actual) ou BudgetCalculationService (Budget)
          if (params.source === "ACTUAL") {
            const result = await this.reconciliationService.getReconciledActual(
              metric.code,
              params.branchId, // costCenterId simplificado - na pratica, percorreria todos os CCs
              params.period,
              params.companyId,
              organizationId,
            );
            value = result.value ? Number(result.value) : 0;
          } else if (
            params.source === "BUDGET" &&
            params.versionId &&
            params.scenarioId
          ) {
            const lines =
              await this.budgetCalculationService.getBudgetWithScenario(
                params.versionId,
                params.scenarioId,
                organizationId,
              );
            const matchingLines = lines.filter(
              (l) => l.accountCode === metric.code
            );
            value = matchingLines.reduce(
              (sum, l) => sum + Number(l.adjustedAmount),
              0
            );
          } else {
            value = 0;
          }
        }

        metricValueCache.set(refId, value);
        return value;
      },
    };

    const results: DreLineResult[] = [];
    let currentSubtotal = 0;

    for (const line of model.DreModelLine) {
      const warnings: string[] = [];

      if (line.MetricDictionary && line.MetricDictionary.status === "DEPRECATED") {
        warnings.push(
          `Metrica ${line.MetricDictionary.code} esta DEPRECATED - valores podem estar desatualizados`
        );
      }

      let value: number | null = null;

      if (line.type === "CALCULATED" && line.MetricDictionary?.expressionJson) {
        const ast = line.MetricDictionary.expressionJson as unknown as AstNode;
        value = await this.evaluator.evaluate(ast, context);
      } else if (line.type === "FINANCIAL" && line.MetricDictionary) {
        value = await context.getMetricValue(line.MetricDictionary.id);
      } else if (
        line.type === "FINANCIAL" &&
        params.source === "TRIAL_BALANCE" &&
        trialBalanceMap
      ) {
        // TRIAL_BALANCE: aggregate linked accounts directly
        // even when the line has no metric assigned
        value = this.aggregateTrialBalanceForLine(
          line.id,
          lineLinksMap,
          trialBalanceMap
        );
      } else if (line.type === "SUBTOTAL") {
        value = currentSubtotal;
        currentSubtotal = 0;
      } else if (line.type === "HEADER") {
        value = null;
      }

      if (value !== null && line.type !== "SUBTOTAL" && line.type !== "HEADER") {
        currentSubtotal += value;
      }

      results.push({
        lineId: line.id,
        label: line.label,
        type: line.type,
        value,
        isBold: line.isBold,
        indentLevel: line.indentLevel,
        sortOrder: line.sortOrder,
        warnings,
      });
    }

    return results;
  }

  // ---- DRE Model CRUD ----

  async createDreModel(dto: CreateDreModelDto, organizationId: string) {
    await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);

    return this.prisma.dreModel.create({
      data: { ...dto },
    });
  }

  async updateDreModel(modelId: string, dto: UpdateDreModelDto, organizationId: string) {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
    });
    if (!model) throw new NotFoundException("Modelo DRE nao encontrado");

    // If companyId is being changed, validate the new company belongs to the org
    if (dto.companyId) {
      await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);
    }

    return this.prisma.dreModel.update({
      where: { id: modelId },
      data: dto,
    });
  }

  async deleteDreModel(modelId: string, organizationId: string) {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
    });
    if (!model) throw new NotFoundException("Modelo DRE nao encontrado");

    // Validate the company on the existing model belongs to the org
    await requireCompanyOwnership(this.prisma, model.companyId, organizationId);

    await this.prisma.dreModel.delete({ where: { id: modelId } });
    return { deleted: true };
  }

  // ---- DRE Line CRUD ----

  async getDreModelDetail(modelId: string, organizationId: string) {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
      include: {
        DreModelLine: {
          include: { MetricDictionary: { select: { id: true, code: true, name: true } } },
          orderBy: { sortOrder: "asc" },
        },
      },
    });
    if (!model) throw new NotFoundException("Modelo DRE nao encontrado");

    // Validate the model's company belongs to the org (DreModel has companyId)
    await requireCompanyOwnership(this.prisma, model.companyId, organizationId);

    return model;
  }

  async createDreLine(modelId: string, dto: CreateDreLineDto, organizationId: string) {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
    });
    if (!model) throw new NotFoundException("Modelo DRE nao encontrado");

    await requireCompanyOwnership(this.prisma, model.companyId, organizationId);

    return this.prisma.dreModelLine.create({
      data: {
        dreModelId: modelId,
        metricId: dto.metricId,
        parentId: dto.parentId,
        label: dto.label,
        type: dto.type as "FINANCIAL" | "CALCULATED" | "SUBTOTAL" | "HEADER",
        sortOrder: dto.sortOrder,
        isBold: dto.isBold ?? false,
        indentLevel: dto.indentLevel ?? 0,
      },
    });
  }

  async updateDreLine(lineId: string, dto: UpdateDreLineDto, organizationId: string) {
    const line = await this.prisma.dreModelLine.findUnique({
      where: { id: lineId },
      include: { DreModel: true },
    });
    if (!line) throw new NotFoundException("Linha DRE nao encontrada");

    await requireCompanyOwnership(this.prisma, line.DreModel.companyId, organizationId);

    return this.prisma.dreModelLine.update({
      where: { id: lineId },
      data: {
        ...dto,
        type: dto.type as "FINANCIAL" | "CALCULATED" | "SUBTOTAL" | "HEADER" | undefined,
      },
    });
  }

  async deleteDreLine(lineId: string, organizationId: string) {
    const line = await this.prisma.dreModelLine.findUnique({
      where: { id: lineId },
      include: { DreModel: true },
    });
    if (!line) throw new NotFoundException("Linha DRE nao encontrada");

    await requireCompanyOwnership(this.prisma, line.DreModel.companyId, organizationId);

    // Remove children by reparenting them to this node's parent or null
    await this.prisma.dreModelLine.updateMany({
      where: { parentId: lineId },
      data: { parentId: line.parentId },
    });

    await this.prisma.dreModelLine.delete({ where: { id: lineId } });
    return { deleted: true };
  }

  // ---- DreAccountLink CRUD ----

  /**
   * Lista os vinculos de contas contabeis de um modelo DRE.
   */
  async getAccountLinks(modelId: string, organizationId: string) {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
      select: { id: true, companyId: true },
    });
    if (!model) throw new NotFoundException("Modelo DRE nao encontrado");

    await requireCompanyOwnership(this.prisma, model.companyId, organizationId);

    return this.prisma.dreAccountLink.findMany({
      where: { dreModelId: modelId },
      include: {
        DreModelLine: {
          select: { id: true, label: true, type: true },
        },
      },
      orderBy: [{ dreLineId: "asc" }, { accountCode: "asc" }],
    });
  }

  /**
   * Cria vinculos de contas contabeis para linhas da DRE em lote.
   */
  async createAccountLinks(dto: BatchCreateDreAccountLinkDto, organizationId: string) {
    const model = await this.prisma.dreModel.findUnique({
      where: { id: dto.dreModelId },
    });
    if (!model) throw new NotFoundException("Modelo DRE nao encontrado");

    await requireCompanyOwnership(this.prisma, model.companyId, organizationId);

    const results: Array<{ dreLineId: string; accountCode: string; signal: number }> = [];

    for (const link of dto.links) {
      const created = await this.prisma.dreAccountLink.upsert({
        where: {
          dreLineId_accountCode: {
            dreLineId: link.dreLineId,
            accountCode: link.accountCode,
          },
        },
        create: {
          dreModelId: dto.dreModelId,
          dreLineId: link.dreLineId,
          accountCode: link.accountCode,
          signal: link.signal ?? 1,
        },
        update: {
          signal: link.signal ?? 1,
        },
      });
      results.push({
        dreLineId: created.dreLineId,
        accountCode: created.accountCode,
        signal: created.signal,
      });
    }

    return { created: results.length, links: results };
  }

  /**
   * Remove um vinculo de conta contabil.
   */
  async deleteAccountLink(linkId: string, organizationId: string) {
    const link = await this.prisma.dreAccountLink.findUnique({
      where: { id: linkId },
      include: { DreModel: { select: { companyId: true } } },
    });
    if (!link) throw new NotFoundException("Vinculo nao encontrado");

    await requireCompanyOwnership(this.prisma, link.DreModel.companyId, organizationId);

    await this.prisma.dreAccountLink.delete({ where: { id: linkId } });
    return { deleted: true };
  }

  /**
   * Sugestoes de codigos contabeis a partir do balancete (TrialBalanceEntry).
   */
  async getAccountSuggestions(
    modelId: string,
    companyId: string,
    search: string | undefined,
    organizationId: string,
  ): Promise<Array<{ accountCode: string; accountName: string }>> {
    // Verify the model exists
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
      select: { id: true },
    });
    if (!model) throw new NotFoundException("Modelo de DRE nao encontrado");

    // Validate company belongs to org
    await requireCompanyOwnership(this.prisma, companyId, organizationId);

    const where: Record<string, unknown> = { companyId };
    if (search && search.trim()) {
      const trimmed = search.trim();
      where.OR = [
        { accountCode: { contains: trimmed, mode: "insensitive" as const } },
        { accountName: { contains: trimmed, mode: "insensitive" as const } },
      ];
    }

    const entries = await this.prisma.trialBalanceEntry.findMany({
      where,
      select: { accountCode: true, accountName: true },
      distinct: ["accountCode"],
      orderBy: { accountCode: "asc" as const },
      take: 100, // Fetch extra to compensate for post-filter
    });

    return entries
      .filter((e) => this.isDreApplicableAccount(e.accountCode))
      .slice(0, 50);
  }

  /**
   * Status de mapeamento: compara as contas do balancete com os vinculos
   * DreAccountLink do modelo, indicando quais estao mapeadas e quais nao.
   */
  async getMappingStatus(
    modelId: string,
    companyId: string,
    organizationId: string,
  ): Promise<{
    totalTrialBalanceAccounts: number;
    mappedAccounts: number;
    unmappedAccounts: number;
    notApplicableAccounts: number;
    linesStatus: Array<{ dreLineId: string; dreLineLabel: string; linkedAccountsCount: number }>;
    unmappedTrialBalanceAccounts: Array<{ accountCode: string; accountName: string }>;
  }> {
    // Verify the model exists
    const model = await this.prisma.dreModel.findUnique({
      where: { id: modelId },
      select: { id: true, name: true },
    });
    if (!model) throw new NotFoundException("Modelo de DRE nao encontrado");

    // Validate company belongs to org
    await requireCompanyOwnership(this.prisma, companyId, organizationId);

    // Distinct account codes from TrialBalance
    const tbAccounts = await this.prisma.trialBalanceEntry.findMany({
      where: { companyId },
      select: { accountCode: true, accountName: true },
      distinct: ["accountCode"],
      orderBy: { accountCode: "asc" as const },
    });

    // All account links for this model
    const links = await this.prisma.dreAccountLink.findMany({
      where: { dreModelId: modelId },
      select: { accountCode: true, dreLineId: true },
    });

    const linkedCodes = new Set(links.map((l) => l.accountCode));

    // Contas patrimoniais (Ativo=1, Passivo=2) nao fazem parte da DRE.
    const notApplicable = tbAccounts.filter(
      (a) => !this.isDreApplicableAccount(a.accountCode)
    );
    const dreRelevant = tbAccounts.filter((a) =>
      this.isDreApplicableAccount(a.accountCode)
    );

    const unmapped = dreRelevant.filter((a) => !linkedCodes.has(a.accountCode));
    const mapped = dreRelevant.filter((a) => linkedCodes.has(a.accountCode));

    // Lines status: count links per line
    const lines = await this.prisma.dreModelLine.findMany({
      where: { dreModelId: modelId },
      select: { id: true, label: true },
      orderBy: { sortOrder: "asc" as const },
    });

    const linkCountByLine = new Map<string, number>();
    for (const link of links) {
      linkCountByLine.set(
        link.dreLineId,
        (linkCountByLine.get(link.dreLineId) ?? 0) + 1
      );
    }

    const linesStatus = lines.map((line) => ({
      dreLineId: line.id,
      dreLineLabel: line.label,
      linkedAccountsCount: linkCountByLine.get(line.id) ?? 0,
    }));

    return {
      totalTrialBalanceAccounts: tbAccounts.length,
      mappedAccounts: mapped.length,
      unmappedAccounts: unmapped.length,
      notApplicableAccounts: notApplicable.length,
      linesStatus,
      unmappedTrialBalanceAccounts: unmapped,
    };
  }

  /**
   * Verifica se uma conta contabil e aplicavel ao DRE.
   */
  private isDreApplicableAccount(accountCode: string): boolean {
    return !accountCode.startsWith("1") && !accountCode.startsWith("2");
  }

  /**
   * Agrega os saldos do balancete para uma linha da DRE com base
   * nos vinculos DreAccountLink configurados.
   */
  private aggregateTrialBalanceForLine(
    lineId: string,
    lineLinksMap: Map<string, Array<{ accountCode: string; signal: number }>>,
    trialBalanceMap: Map<string, number>
  ): number {
    const links = lineLinksMap.get(lineId);
    if (!links || links.length === 0) return 0;

    let total = 0;
    for (const link of links) {
      const balance = trialBalanceMap.get(link.accountCode) ?? 0;
      total += balance * link.signal;
    }
    return total;
  }
}

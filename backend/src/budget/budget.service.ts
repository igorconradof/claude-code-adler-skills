import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ReconciliationService } from "../reconciliation/reconciliation.service";
import { BudgetCalculationService } from "./budget-calculation.service";
import type { CreateDerivedVersionDto } from "./dto/create-derived-version.dto";
import type {
  CreateBudgetLineDto,
  UpdateBudgetLineDto,
} from "./dto/create-budget-line.dto";
import type {
  CreateScenarioDto,
  UpdateScenarioDto,
} from "./dto/create-scenario.dto";
import type {
  CreateDeltaRuleDto,
  UpdateDeltaRuleDto,
} from "./dto/create-delta-rule.dto";
import { Prisma } from "@prisma/client";

export interface ComparisonRow {
  account: string;
  budgeted: number;
  actual: number;
  deviationPct: number;
  forecast: number;
  source: string;
}

/** Validate a cycle belongs to the user's organization. */
async function requireCycleOwnership(
  prisma: PrismaService,
  cycleId: string,
  organizationId: string,
) {
  const cycle = await prisma.budgetCycle.findUnique({
    where: { id: cycleId, Company: { organizationId } },
  });
  if (!cycle) {
    throw new NotFoundException("Ciclo orcamentario nao encontrado");
  }
  return cycle;
}

/** Validate a version belongs to the user's organization (via version → cycle → company). */
async function requireVersionOwnership(
  prisma: PrismaService,
  versionId: string,
  organizationId: string,
) {
  const version = await prisma.budgetVersion.findUnique({
    where: {
      id: versionId,
      BudgetCycle: { Company: { organizationId } },
    },
  });
  if (!version) {
    throw new NotFoundException("Versao nao encontrada");
  }
  return version;
}

/** Validate a scenario belongs to the user's organization (via scenario → version → cycle → company). */
async function requireScenarioOwnership(
  prisma: PrismaService,
  scenarioId: string,
  organizationId: string,
) {
  const scenario = await prisma.budgetScenario.findUnique({
    where: {
      id: scenarioId,
      BudgetVersion: { BudgetCycle: { Company: { organizationId } } },
    },
    include: { BudgetVersion: true },
  });
  if (!scenario) {
    throw new NotFoundException("Cenario nao encontrado");
  }
  return scenario;
}

/** Validate a delta rule belongs to the user's organization. */
async function requireDeltaRuleOwnership(
  prisma: PrismaService,
  ruleId: string,
  organizationId: string,
) {
  const rule = await prisma.budgetDeltaRule.findUnique({
    where: {
      id: ruleId,
      BudgetScenario: { BudgetVersion: { BudgetCycle: { Company: { organizationId } } } },
    },
    include: { BudgetScenario: { include: { BudgetVersion: true } } },
  });
  if (!rule) {
    throw new NotFoundException("Regra delta nao encontrada");
  }
  return rule;
}

/** Validate a budget line belongs to the user's organization. */
async function requireBudgetLineOwnership(
  prisma: PrismaService,
  lineId: string,
  organizationId: string,
) {
  const line = await prisma.budgetLine.findUnique({
    where: {
      id: lineId,
      BudgetVersion: { BudgetCycle: { Company: { organizationId } } },
    },
    include: { BudgetVersion: true },
  });
  if (!line) {
    throw new NotFoundException("Linha de orcamento nao encontrada");
  }
  return line;
}

/** Validate a branch belongs to the user's organization. */
async function requireBranchOwnership(
  prisma: PrismaService,
  branchId: string,
  organizationId: string,
) {
  const branch = await prisma.branch.findUnique({
    where: { id: branchId, Company: { organizationId } },
  });
  if (!branch) {
    throw new NotFoundException("Filial nao encontrada");
  }
  return branch;
}

@Injectable()
export class BudgetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reconciliationService: ReconciliationService,
    private readonly calculationService: BudgetCalculationService
  ) {}

  /**
   * Cria uma versao derivada a partir de uma versao pai.
   * Clona as BudgetLines da versao pai para a nova versao.
   * Cria os BudgetScenarios e BudgetDeltaRules vinculados.
   */
  async createDerivedVersion(
    cycleId: string,
    dto: CreateDerivedVersionDto,
    organizationId: string,
  ) {
    await requireCycleOwnership(this.prisma, cycleId, organizationId);

    const parentVersion = await this.prisma.budgetVersion.findUnique({
      where: {
        id: dto.parentVersionId,
        BudgetCycle: { Company: { organizationId } },
      },
      include: { BudgetLine: true, BudgetScenario: { include: { BudgetDeltaRule: true } } },
    });
    if (!parentVersion) {
      throw new NotFoundException("Versao pai nao encontrada");
    }

    // Atomic version increment via transaction to prevent race conditions
    const newVersion = await this.prisma.$transaction(async (tx) => {
      const maxVersion = await tx.budgetVersion.findFirst({
        where: { cycleId, parentVersionId: dto.parentVersionId },
        orderBy: { version: "desc" },
      });
      const nextVersion = (maxVersion?.version ?? 0) + 1;

      return tx.budgetVersion.create({
        data: {
          cycleId,
          parentVersionId: dto.parentVersionId,
          name: dto.name,
          description: dto.description,
          status: "DRAFT",
          version: nextVersion,
        BudgetLine: {
          create: parentVersion.BudgetLine.map((line) => ({
            costCenterId: line.costCenterId,
            accountCode: line.accountCode,
            accountName: line.accountName,
            type: line.type,
            amount: line.amount,
            period: line.period,
            notes: line.notes,
          })),
        },
        BudgetScenario: {
          create: parentVersion.BudgetScenario.map((scenario) => ({
            name: scenario.name,
            description: scenario.description,
            BudgetDeltaRule: {
              create: scenario.BudgetDeltaRule.map((rule) => ({
                targetAccountCode: rule.targetAccountCode,
                type: rule.type,
                value: rule.value,
                description: rule.description,
              })),
            },
          })),
        },
      },
      include: {
        BudgetLine: true,
        BudgetScenario: { include: { BudgetDeltaRule: true } },
      },
    });
  });

    return newVersion;
  }

  /**
   * Lista empresas da organizacao do usuario autenticado.
   */
  async getCompanies(organizationId: string) {
    return this.prisma.company.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  }

  /**
   * Lista filiais de uma empresa, com escopo de organizacao.
   */
  async getBranches(companyId: string, organizationId: string) {
    return this.prisma.branch.findMany({
      where: {
        Company: { id: companyId, organizationId },
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  }

  /**
   * Lista ciclos orcamentarios de uma empresa, com escopo de organizacao.
   */
  async getCycles(companyId: string, organizationId: string) {
    return this.prisma.budgetCycle.findMany({
      where: {
        Company: { id: companyId, organizationId },
      },
      select: { id: true, name: true, year: true, status: true },
      orderBy: { year: "desc" },
    });
  }

  /**
   * Lista versoes de um ciclo. Aceita filtro opcional por status.
   */
  async getVersions(cycleId: string, status: string | undefined, organizationId: string) {
    await requireCycleOwnership(this.prisma, cycleId, organizationId);

    const where: Prisma.BudgetVersionWhereInput = { cycleId };
    if (status) {
      where.status = status as Prisma.BudgetVersionWhereInput["status"];
    }
    return this.prisma.budgetVersion.findMany({
      where,
      select: {
        id: true,
        name: true,
        version: true,
        status: true,
        isLocked: true,
      },
      orderBy: { version: "desc" },
    });
  }

  /**
   * Lista cenarios de uma versao.
   */
  async getScenarios(versionId: string, organizationId: string) {
    await requireVersionOwnership(this.prisma, versionId, organizationId);

    return this.prisma.budgetScenario.findMany({
      where: { versionId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  }

  // ---- Scenario CRUD ----

  async createScenario(versionId: string, dto: CreateScenarioDto, organizationId: string) {
    const version = await requireVersionOwnership(this.prisma, versionId, organizationId);

    if (version.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    return this.prisma.budgetScenario.create({
      data: {
        versionId,
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async updateScenario(scenarioId: string, dto: UpdateScenarioDto, organizationId: string) {
    const scenario = await requireScenarioOwnership(this.prisma, scenarioId, organizationId);

    if (scenario.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    try {
      return await this.prisma.budgetScenario.update({
        where: { id: scenarioId, BudgetVersion: { isLocked: false } },
        data: {
          lockVersion: { increment: 1 },
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.description !== undefined && { description: dto.description }),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada durante a edicao. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  async deleteScenario(scenarioId: string, organizationId: string) {
    const scenario = await requireScenarioOwnership(this.prisma, scenarioId, organizationId);

    if (scenario.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    try {
      return await this.prisma.budgetScenario.delete({
        where: { id: scenarioId, BudgetVersion: { isLocked: false } },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada durante a edicao. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  // ---- DeltaRule CRUD ----

  async createDeltaRule(scenarioId: string, dto: CreateDeltaRuleDto, organizationId: string) {
    const scenario = await requireScenarioOwnership(this.prisma, scenarioId, organizationId);

    if (scenario.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    return this.prisma.budgetDeltaRule.create({
      data: {
        scenarioId,
        targetAccountCode: dto.targetAccountCode,
        type: dto.type,
        value: dto.value,
        description: dto.description,
      },
    });
  }

  async updateDeltaRule(ruleId: string, dto: UpdateDeltaRuleDto, organizationId: string) {
    const rule = await requireDeltaRuleOwnership(this.prisma, ruleId, organizationId);

    if (rule.BudgetScenario.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    try {
      return await this.prisma.budgetDeltaRule.update({
        where: { id: ruleId, BudgetScenario: { BudgetVersion: { isLocked: false } } },
        data: {
          lockVersion: { increment: 1 },
          ...(dto.targetAccountCode !== undefined && { targetAccountCode: dto.targetAccountCode }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.value !== undefined && { value: dto.value }),
          ...(dto.description !== undefined && { description: dto.description }),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada durante a edicao. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  async deleteDeltaRule(ruleId: string, organizationId: string) {
    const rule = await requireDeltaRuleOwnership(this.prisma, ruleId, organizationId);

    if (rule.BudgetScenario.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    try {
      return await this.prisma.budgetDeltaRule.delete({
        where: { id: ruleId, BudgetScenario: { BudgetVersion: { isLocked: false } } },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada durante a edicao. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  /**
   * Aprova uma versao, alterando o status para APPROVED e travando a edicao.
   * Usa where condicional para prevenir TOCTOU em que uma versao e aprovada
   * concorrentemente.
   */
  async approveVersion(versionId: string, organizationId: string) {
    const version = await requireVersionOwnership(this.prisma, versionId, organizationId);

    if (version.isLocked) {
      throw new ConflictException("Versao ja esta travada");
    }
    if (version.status === "APPROVED") {
      throw new ConflictException("Versao ja foi aprovada");
    }

    try {
      return await this.prisma.budgetVersion.update({
        where: {
          id: versionId,
          isLocked: false,
          status: { not: "APPROVED" },
        },
        data: { status: "APPROVED", isLocked: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada ou aprovada concorrentemente. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  async getVersion(versionId: string, organizationId: string) {
    const version = await this.prisma.budgetVersion.findUnique({
      where: {
        id: versionId,
        BudgetCycle: { Company: { organizationId } },
      },
      include: {
        BudgetLine: true,
        BudgetScenario: { include: { BudgetDeltaRule: true } },
      },
    });
    if (!version) {
      throw new NotFoundException("Versao nao encontrada");
    }
    return version;
  }

  // ---- BudgetLine CRUD ----

  async createBudgetLine(versionId: string, dto: CreateBudgetLineDto, organizationId: string) {
    const version = await requireVersionOwnership(this.prisma, versionId, organizationId);

    if (version.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    return this.prisma.budgetLine.create({
      data: {
        versionId,
        costCenterId: dto.costCenterId,
        accountCode: dto.accountCode,
        accountName: dto.accountName,
        type: dto.type,
        amount: dto.amount,
        period: dto.period,
        notes: dto.notes,
      },
    });
  }

  async updateBudgetLine(lineId: string, dto: UpdateBudgetLineDto, organizationId: string) {
    const line = await requireBudgetLineOwnership(this.prisma, lineId, organizationId);

    if (line.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    // Atomic conditional update: isLocked check embedded in where clause
    // prevents TOCTOU where version is locked between read and write.
    try {
      return await this.prisma.budgetLine.update({
        where: { id: lineId, BudgetVersion: { isLocked: false } },
        data: {
          lockVersion: { increment: 1 },
          ...(dto.costCenterId !== undefined && { costCenterId: dto.costCenterId }),
          ...(dto.accountCode !== undefined && { accountCode: dto.accountCode }),
          ...(dto.accountName !== undefined && { accountName: dto.accountName }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.amount !== undefined && { amount: dto.amount }),
          ...(dto.period !== undefined && { period: dto.period }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada durante a edicao. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  async deleteBudgetLine(lineId: string, organizationId: string) {
    const line = await requireBudgetLineOwnership(this.prisma, lineId, organizationId);

    if (line.BudgetVersion.isLocked) {
      throw new ConflictException("Versao esta travada e nao pode ser editada");
    }

    try {
      return await this.prisma.budgetLine.delete({
        where: { id: lineId, BudgetVersion: { isLocked: false } },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2025"
      ) {
        throw new ConflictException(
          "Versao foi travada durante a edicao. Recarregue e tente novamente.",
        );
      }
      throw error;
    }
  }

  // ---- Cost Centers ----

  async getCostCenters(branchId: string, organizationId: string) {
    await requireBranchOwnership(this.prisma, branchId, organizationId);

    return this.prisma.costCenter.findMany({
      where: { branchId },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  }

  /**
   * Comparacao entre orcado (com cenario opcional) e realizado (RN11).
   * Para cada linha do orcamento, busca o valor reconciliado e calcula o desvio.
   */
  async getComparison(
    companyId: string,
    period: string,
    branchId: string,
    versionId: string | undefined,
    scenarioId: string | undefined,
    organizationId: string,
  ): Promise<ComparisonRow[]> {
    // Verifica se a company pertence a organization do usuario
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, organizationId },
    });
    if (!company) {
      throw new NotFoundException("Empresa nao encontrada");
    }

    const costCenterFilter = branchId ? { branchId } : {};

    // Carrega cost centers visiveis
    const costCenters = await this.prisma.costCenter.findMany({
      where: { Branch: { companyId }, ...costCenterFilter },
    });
    const costCenterIds = costCenters.map((cc) => cc.id);

    if (costCenterIds.length === 0) {
      return [];
    }

    // Obtem linhas do orcamento (ajustadas por cenario ou brutas)
    let budgetedLines: {
      accountCode: string;
      accountName: string;
      costCenterId: string;
      adjustedAmount: Prisma.Decimal;
    }[];

    if (versionId && scenarioId) {
      const adjusted = await this.calculationService.getBudgetWithScenario(
        versionId,
        scenarioId,
        organizationId,
      );
      budgetedLines = adjusted
        .filter((line) => costCenterIds.includes(line.costCenterId))
        .filter((line) => line.period === period)
        .map((line) => ({
          accountCode: line.accountCode,
          accountName: line.accountName,
          costCenterId: line.costCenterId,
          adjustedAmount: line.adjustedAmount,
        }));
    } else {
      // Busca a ultima versao aprovada ou a mais recente
      const version = await this.prisma.budgetVersion.findFirst({
        where: { BudgetCycle: { companyId, Company: { organizationId } }, status: "APPROVED" },
        orderBy: { version: "desc" },
        include: {
          BudgetLine: {
            where: {
              costCenterId: { in: costCenterIds },
              period,
            },
          },
        },
      });

      if (!version) {
        return [];
      }

      budgetedLines = version.BudgetLine.map((line) => ({
        accountCode: line.accountCode,
        accountName: line.accountName,
        costCenterId: line.costCenterId,
        adjustedAmount: line.amount,
      }));
    }

    // Para cada linha, busca o valor reconciliado
    const rows: ComparisonRow[] = [];

    for (const line of budgetedLines) {
      const { value: actualValue } =
        await this.reconciliationService.getReconciledActual(
          line.accountCode,
          line.costCenterId,
          period,
          companyId,
          organizationId,
        );

      const budgetedNum = line.adjustedAmount.toNumber();
      const actualNum = actualValue?.toNumber() ?? 0;

      let deviationPct = 0;
      if (budgetedNum !== 0) {
        deviationPct = ((actualNum - budgetedNum) / Math.abs(budgetedNum)) * 100;
      }

      rows.push({
        account: line.accountName,
        budgeted: Number(budgetedNum.toFixed(2)),
        actual: Number(actualNum.toFixed(2)),
        deviationPct: Number(deviationPct.toFixed(2)),
        forecast: Number(budgetedNum.toFixed(2)),
        source: actualValue ? "reconciliado" : "orcado",
      });
    }

    return rows;
  }
}

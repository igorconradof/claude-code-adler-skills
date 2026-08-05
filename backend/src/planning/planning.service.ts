import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateGoalDto } from "./dto/create-goal.dto";
import type { CreateIndicatorDto } from "./dto/create-indicator.dto";
import type { CreateIndicatorResultDto } from "./dto/create-indicator-result.dto";

export type IndicatorStatusValue = "OK" | "WARNING" | "CRITICAL";

/**
 * Validate that a goal belongs to the user's organization
 * via goal → branch → company → organizationId.
 */
async function requireGoalOwnership(
  prisma: PrismaService,
  goalId: string,
  organizationId: string,
) {
  const goal = await prisma.goal.findFirst({
    where: {
      id: goalId,
      Branch: { Company: { organizationId } },
    },
  });
  if (!goal) throw new NotFoundException("Objetivo nao encontrado");
  return goal;
}

/**
 * Validate that an indicator belongs to the user's organization
 * via indicator → goal → branch → company → organizationId.
 */
async function requireIndicatorOwnership(
  prisma: PrismaService,
  indicatorId: string,
  organizationId: string,
) {
  const indicator = await prisma.indicator.findFirst({
    where: {
      id: indicatorId,
      Goal: { Branch: { Company: { organizationId } } },
    },
  });
  if (!indicator) throw new NotFoundException("Indicador nao encontrado");
  return indicator;
}

@Injectable()
export class PlanningService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- GOALS ----

  /**
   * Lista objetivos (goals) da organizacao do usuario.
   * Filtra por organizationId via branch → company → organization.
   */
  async getGoals(organizationId: string) {
    return this.prisma.goal.findMany({
      where: {
        Branch: { Company: { organizationId } },
      },
      select: {
        id: true,
        branchId: true,
        ownerId: true,
        title: true,
        description: true,
        startDate: true,
        endDate: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createGoal(dto: CreateGoalDto, organizationId: string) {
    // Validate the branch belongs to the user's organization
    const branch = await this.prisma.branch.findFirst({
      where: { id: dto.branchId, Company: { organizationId } },
    });
    if (!branch) {
      throw new NotFoundException("Filial nao encontrada");
    }

    return this.prisma.goal.create({ data: dto });
  }

  async getGoal(goalId: string, organizationId: string) {
    const goal = await this.prisma.goal.findFirst({
      where: {
        id: goalId,
        Branch: { Company: { organizationId } },
      },
      include: { Indicator: { include: { IndicatorResult: true } } },
    });
    if (!goal) throw new NotFoundException("Objetivo nao encontrado");
    return goal;
  }

  // ---- INDICATORS ----

  /**
   * Lista indicadores da organizacao do usuario.
   * Filtra por organizationId via indicator → goal → branch → company → organization.
   */
  async getIndicators(organizationId: string) {
    return this.prisma.indicator.findMany({
      where: {
        Goal: { Branch: { Company: { organizationId } } },
      },
      select: { id: true, name: true, unit: true, goalId: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createIndicator(goalId: string, dto: CreateIndicatorDto, organizationId: string) {
    await requireGoalOwnership(this.prisma, goalId, organizationId);

    return this.prisma.indicator.create({
      data: { ...dto, goalId },
    });
  }

  async getIndicator(indicatorId: string, organizationId: string) {
    await requireIndicatorOwnership(this.prisma, indicatorId, organizationId);

    const indicator = await this.prisma.indicator.findUnique({
      where: { id: indicatorId },
      include: { IndicatorResult: true },
    });
    if (!indicator) throw new NotFoundException("Indicador nao encontrado");
    return indicator;
  }

  // ---- INDICATOR RESULTS ----

  async createIndicatorResult(
    indicatorId: string,
    dto: CreateIndicatorResultDto,
    organizationId: string,
  ) {
    await requireIndicatorOwnership(this.prisma, indicatorId, organizationId);

    return this.prisma.indicatorResult.create({
      data: { ...dto, indicatorId },
    });
  }

  /**
   * Avalia o status de um indicador baseado no ultimo resultado.
   * Compara com warningThreshold e criticalThreshold.
   * Retorna: OK, WARNING, ou CRITICAL.
   */
  async evaluateIndicatorStatus(
    indicatorId: string,
    organizationId: string,
  ): Promise<{ status: IndicatorStatusValue; lastValue: number | null }> {
    await requireIndicatorOwnership(this.prisma, indicatorId, organizationId);

    const indicator = await this.prisma.indicator.findUnique({
      where: { id: indicatorId },
    });
    if (!indicator) throw new NotFoundException("Indicador nao encontrado");

    const lastResult = await this.prisma.indicatorResult.findFirst({
      where: { indicatorId },
      orderBy: { recordedAt: "desc" },
    });

    if (!lastResult) {
      return { status: "OK", lastValue: null };
    }

    const value = Number(lastResult.value);
    const critical = Number(indicator.criticalThreshold);
    const warning = Number(indicator.warningThreshold);

    // Quanto maior o valor, pior (ex: desvio > threshold = ruim)
    if (value >= critical) {
      return { status: "CRITICAL", lastValue: value };
    }
    if (value >= warning) {
      return { status: "WARNING", lastValue: value };
    }
    return { status: "OK", lastValue: value };
  }

  /**
   * Se o status for CRITICAL, cria um ActionPlan automaticamente
   * atrelado ao responsavel da meta.
   */
  async autoCreateActionPlanIfCritical(indicatorId: string, organizationId: string) {
    const { status } = await this.evaluateIndicatorStatus(indicatorId, organizationId);
    if (status !== "CRITICAL") {
      return { actionPlanCreated: false, reason: "Status nao e CRITICAL" };
    }

    const indicator = await this.prisma.indicator.findFirst({
      where: {
        id: indicatorId,
        Goal: { Branch: { Company: { organizationId } } },
      },
      include: { Goal: { include: { User: true } } },
    });
    if (!indicator) throw new NotFoundException("Indicador nao encontrado");

    const actionPlan = await this.prisma.actionPlan.create({
      data: {
        indicatorId,
        responsibleId: indicator.Goal.ownerId,
        title: `Plano de acao automatico: ${indicator.name} CRITICO`,
        description: `Indicador ${indicator.name} atingiu status CRITICO. Acao automatica gerada para o responsavel ${indicator.Goal.User.name}.`,
        status: "OPEN",
      },
    });

    return { actionPlanCreated: true, actionPlan };
  }
}

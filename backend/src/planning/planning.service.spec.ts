import { PlanningService } from "./planning.service";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import type { PrismaService } from "../prisma/prisma.service";

describe("PlanningService", () => {
  let service: PlanningService;
  let prismaMock: DeepMockProxy<PrismaService>;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaService>();
    service = new PlanningService(prismaMock);
  });

  // ---- GOALS ----

  describe("getGoals", () => {
    it("returns all goals ordered by createdAt desc", async () => {
      const goals = [
        { id: "g-1", branchId: "b-1", ownerId: "u-1", title: "Goal 1", description: "Desc 1", startDate: "2025-01-01", endDate: "2025-12-31", status: "ACTIVE", createdAt: new Date() },
        { id: "g-2", branchId: "b-1", ownerId: "u-2", title: "Goal 2", description: "Desc 2", startDate: "2025-02-01", endDate: "2025-06-30", status: "ACTIVE", createdAt: new Date() },
      ];

      prismaMock.goal.findMany.mockResolvedValue(goals as never);

      const result = await service.getGoals("org-1");

      expect(prismaMock.goal.findMany).toHaveBeenCalledWith({
        where: {
          Branch: { Company: { organizationId: "org-1" } },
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
      expect(result).toEqual(goals);
    });

    it("returns empty array when no goals exist", async () => {
      prismaMock.goal.findMany.mockResolvedValue([]);

      const result = await service.getGoals("org-1");

      expect(result).toEqual([]);
    });
  });

  describe("createGoal", () => {
    it("creates a goal with the provided dto", async () => {
      const dto = {
        branchId: "b-1",
        ownerId: "u-1",
        title: "New Goal",
        description: "A new goal",
        startDate: "2025-01-01",
        endDate: "2025-12-31",
      };

      const created = { id: "g-1", ...dto, status: "ACTIVE", createdAt: new Date() };

      prismaMock.branch.findFirst.mockResolvedValue({ id: "b-1", name: "Matrix", companyId: "comp-1" } as never);
      prismaMock.goal.create.mockResolvedValue(created as never);

      const result = await service.createGoal(dto, "org-1");

      expect(prismaMock.goal.create).toHaveBeenCalledWith({ data: dto });
      expect(result).toEqual(created);
    });
  });

  describe("getGoal", () => {
    it("returns a single goal with indicators and results", async () => {
      const goal = {
        id: "g-1",
        branchId: "b-1",
        ownerId: "u-1",
        title: "Goal 1",
        Indicator: [
          {
            id: "i-1",
            name: "Indicator 1",
            IndicatorResult: [{ id: "r-1", value: 100 }],
          },
        ],
      };

      prismaMock.goal.findFirst.mockResolvedValue(goal as never);

      const result = await service.getGoal("g-1", "org-1");

      expect(prismaMock.goal.findFirst).toHaveBeenCalledWith({
        where: { id: "g-1", Branch: { Company: { organizationId: "org-1" } } },
        include: { Indicator: { include: { IndicatorResult: true } } },
      });
      expect(result).toEqual(goal);
    });

    it("throws NotFoundException when goal does not exist", async () => {
      prismaMock.goal.findFirst.mockResolvedValue(null);

      await expect(service.getGoal("g-nonexistent", "org-1")).rejects.toThrow(
        "Objetivo nao encontrado"
      );
    });
  });

  // ---- INDICATORS ----

  describe("getIndicators", () => {
    it("returns all indicators ordered by createdAt desc", async () => {
      const indicators = [
        { id: "i-1", name: "Revenue Growth", unit: "%", goalId: "g-1", createdAt: new Date() },
        { id: "i-2", name: "Cost Ratio", unit: "BRL", goalId: "g-2", createdAt: new Date() },
      ];

      prismaMock.indicator.findMany.mockResolvedValue(indicators as never);

      const result = await service.getIndicators("org-1");

      expect(prismaMock.indicator.findMany).toHaveBeenCalledWith({
        where: {
          Goal: { Branch: { Company: { organizationId: "org-1" } } },
        },
        select: { id: true, name: true, unit: true, goalId: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      });
      expect(result).toEqual(indicators);
    });

    it("returns empty array when no indicators exist", async () => {
      prismaMock.indicator.findMany.mockResolvedValue([]);

      const result = await service.getIndicators("org-1");

      expect(result).toEqual([]);
    });
  });

  describe("createIndicator", () => {
    const goalId = "g-1";
    const dto = {
      baseMetricId: "m-1",
      name: "Revenue Growth",
      targetValue: 20,
      warningThreshold: 10,
      criticalThreshold: 15,
      period: "MONTHLY" as const,
      unit: "%",
    };

    it("creates an indicator for a valid goal", async () => {
      prismaMock.goal.findFirst.mockResolvedValue({ id: goalId } as never);

      const created = { id: "i-1", ...dto, goalId };
      prismaMock.indicator.create.mockResolvedValue(created as never);

      const result = await service.createIndicator(goalId, dto, "org-1");

      expect(prismaMock.goal.findFirst).toHaveBeenCalledWith({ where: { id: goalId, Branch: { Company: { organizationId: "org-1" } } } });
      expect(prismaMock.indicator.create).toHaveBeenCalledWith({
        data: { ...dto, goalId },
      });
      expect(result).toEqual(created);
    });

    it("throws NotFoundException when goal does not exist", async () => {
      prismaMock.goal.findFirst.mockResolvedValue(null);

      await expect(
        service.createIndicator("g-nonexistent", dto, "org-1")
      ).rejects.toThrow("Objetivo nao encontrado");
    });
  });

  describe("getIndicator", () => {
    it("returns a single indicator with results", async () => {
      const indicator = {
        id: "i-1",
        name: "Revenue Growth",
        IndicatorResult: [{ id: "r-1", value: 100 }],
      };

      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup
      prismaMock.indicator.findUnique.mockResolvedValue(indicator as never);

      const result = await service.getIndicator("i-1", "org-1");

      expect(prismaMock.indicator.findUnique).toHaveBeenCalledWith({
        where: { id: "i-1" },
        include: { IndicatorResult: true },
      });
      expect(result).toEqual(indicator);
    });

    it("throws NotFoundException when indicator does not exist", async () => {
      prismaMock.indicator.findFirst.mockResolvedValue(null);

      await expect(service.getIndicator("i-nonexistent", "org-1")).rejects.toThrow(
        "Indicador nao encontrado"
      );
    });
  });

  // ---- INDICATOR RESULTS ----

  describe("createIndicatorResult", () => {
    const indicatorId = "i-1";
    const dto = {
      period: "2025-01",
      value: 42,
      source: "ACTUAL" as const,
    };

    it("creates a result for a valid indicator", async () => {
      prismaMock.indicator.findFirst.mockResolvedValue({ id: indicatorId } as never);

      const created = { id: "r-1", ...dto, indicatorId, recordedAt: new Date() };
      prismaMock.indicatorResult.create.mockResolvedValue(created as never);

      const result = await service.createIndicatorResult(indicatorId, dto, "org-1");

      expect(prismaMock.indicator.findFirst).toHaveBeenCalledWith({
        where: { id: indicatorId, Goal: { Branch: { Company: { organizationId: "org-1" } } } },
      });
      expect(prismaMock.indicatorResult.create).toHaveBeenCalledWith({
        data: { ...dto, indicatorId },
      });
      expect(result).toEqual(created);
    });

    it("throws NotFoundException when indicator does not exist", async () => {
      prismaMock.indicator.findFirst.mockResolvedValue(null);

      await expect(
        service.createIndicatorResult("i-nonexistent", dto, "org-1")
      ).rejects.toThrow("Indicador nao encontrado");
    });
  });

  // ---- EVALUATE INDICATOR STATUS ----

  describe("evaluateIndicatorStatus", () => {
    it("throws NotFoundException when indicator does not exist", async () => {
      prismaMock.indicator.findFirst.mockResolvedValue(null);

      await expect(
        service.evaluateIndicatorStatus("i-nonexistent", "org-1")
      ).rejects.toThrow("Indicador nao encontrado");
    });

    it("returns OK with null lastValue when there are no results", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue(null);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(result).toEqual({ status: "OK", lastValue: null });
      expect(prismaMock.indicatorResult.findFirst).toHaveBeenCalledWith({
        where: { indicatorId: "i-1" },
        orderBy: { recordedAt: "desc" },
      });
    });

    it("returns CRITICAL when value >= criticalThreshold", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 25,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId: "i-1",
        recordedAt: new Date(),
      } as never);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(result).toEqual({ status: "CRITICAL", lastValue: 25 });
    });

    it("returns CRITICAL when value equals criticalThreshold exactly", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 20,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId: "i-1",
        recordedAt: new Date(),
      } as never);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(result).toEqual({ status: "CRITICAL", lastValue: 20 });
    });

    it("returns WARNING when value >= warningThreshold but < criticalThreshold", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 15,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId: "i-1",
        recordedAt: new Date(),
      } as never);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(result).toEqual({ status: "WARNING", lastValue: 15 });
    });

    it("returns WARNING when value equals warningThreshold exactly", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 10,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId: "i-1",
        recordedAt: new Date(),
      } as never);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(result).toEqual({ status: "WARNING", lastValue: 10 });
    });

    it("returns OK when value < warningThreshold", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 5,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId: "i-1",
        recordedAt: new Date(),
      } as never);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(result).toEqual({ status: "OK", lastValue: 5 });
    });

    it("uses the most recent result ordered by recordedAt desc", async () => {
      // Ownership check (requireIndicatorOwnership)
      prismaMock.indicator.findFirst.mockResolvedValue({ id: "i-1" } as never);
      // Actual indicator lookup in evaluateIndicatorStatus
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: "i-1",
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-latest",
        value: 30,
        period: "2025-02",
        source: "ACTUAL",
        indicatorId: "i-1",
        recordedAt: new Date(),
      } as never);

      const result = await service.evaluateIndicatorStatus("i-1", "org-1");

      expect(prismaMock.indicatorResult.findFirst).toHaveBeenCalledWith({
        where: { indicatorId: "i-1" },
        orderBy: { recordedAt: "desc" },
      });
      expect(result).toEqual({ status: "CRITICAL", lastValue: 30 });
    });
  });

  // ---- AUTO CREATE ACTION PLAN IF CRITICAL ----

  describe("autoCreateActionPlanIfCritical", () => {
    const indicatorId = "i-1";

    it("creates an ActionPlan when indicator status is CRITICAL", async () => {
      // Call flow:
      // 1. requireIndicatorOwnership → findFirst({ where: { id, Goal: { Branch: { Company: { organizationId } } } } })
      // 2. evaluateIndicatorStatus → findUnique({ where: { id } })
      // 3. autoCreateActionPlanIfCritical → findFirst({ where: { id, Goal: { Branch: { Company: { organizationId } } } }, include: { Goal: { include: { User: true } } } })
      (prismaMock.indicator.findFirst as any).mockImplementation(async (args: any) => {
        const a = args as { where: { id: string }; include?: unknown };
        if (a.include) {
          // Call 3: return indicator with Goal.User
          return {
            id: indicatorId,
            name: "Revenue Growth",
            Goal: {
              ownerId: "u-1",
              User: { id: "u-1", name: "Joao" },
            },
          } as never;
        }
        // Call 1: ownership check
        return { id: indicatorId } as never;
      });

      // Call 2: evaluateIndicatorStatus indicator lookup
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: indicatorId,
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 30,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId,
        recordedAt: new Date(),
      } as never);

      const actionPlan = {
        id: "ap-1",
        indicatorId,
        responsibleId: "u-1",
        title: "Plano de acao automatico: Revenue Growth CRITICO",
        description: "Indicador Revenue Growth atingiu status CRITICO. Acao automatica gerada para o responsavel Joao.",
        status: "OPEN",
        createdAt: new Date(),
      };

      prismaMock.actionPlan.create.mockResolvedValue(actionPlan as never);

      const result = await service.autoCreateActionPlanIfCritical(indicatorId, "org-1");

      expect(result).toEqual({ actionPlanCreated: true, actionPlan });
    });

    it("does NOT create an ActionPlan when status is OK", async () => {
      // Ownership check
      prismaMock.indicator.findFirst.mockResolvedValue({ id: indicatorId } as never);
      // evaluateIndicatorStatus indicator lookup
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: indicatorId,
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 5,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId,
        recordedAt: new Date(),
      } as never);

      const result = await service.autoCreateActionPlanIfCritical(indicatorId, "org-1");

      expect(result).toEqual({
        actionPlanCreated: false,
        reason: "Status nao e CRITICAL",
      });
      expect(prismaMock.actionPlan.create).not.toHaveBeenCalled();
    });

    it("does NOT create an ActionPlan when status is WARNING", async () => {
      // Ownership check
      prismaMock.indicator.findFirst.mockResolvedValue({ id: indicatorId } as never);
      // evaluateIndicatorStatus indicator lookup
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: indicatorId,
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue({
        id: "r-1",
        value: 15,
        period: "2025-01",
        source: "ACTUAL",
        indicatorId,
        recordedAt: new Date(),
      } as never);

      const result = await service.autoCreateActionPlanIfCritical(indicatorId, "org-1");

      expect(result).toEqual({
        actionPlanCreated: false,
        reason: "Status nao e CRITICAL",
      });
      expect(prismaMock.actionPlan.create).not.toHaveBeenCalled();
    });

    it("does NOT create an ActionPlan when there are no results (status OK)", async () => {
      // Ownership check
      prismaMock.indicator.findFirst.mockResolvedValue({ id: indicatorId } as never);
      // evaluateIndicatorStatus indicator lookup
      prismaMock.indicator.findUnique.mockResolvedValue({
        id: indicatorId,
        warningThreshold: 10,
        criticalThreshold: 20,
      } as never);

      prismaMock.indicatorResult.findFirst.mockResolvedValue(null);

      const result = await service.autoCreateActionPlanIfCritical(indicatorId, "org-1");

      expect(result).toEqual({
        actionPlanCreated: false,
        reason: "Status nao e CRITICAL",
      });
      expect(prismaMock.actionPlan.create).not.toHaveBeenCalled();
    });
  });
});

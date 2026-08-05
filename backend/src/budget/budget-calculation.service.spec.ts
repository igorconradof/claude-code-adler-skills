import { BudgetCalculationService } from "./budget-calculation.service";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import type { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

describe("BudgetCalculationService", () => {
  let service: BudgetCalculationService;
  let prismaMock: DeepMockProxy<PrismaService>;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaService>();
    service = new BudgetCalculationService(prismaMock);
  });

  // ---- Not found errors ----

  it("throws NotFoundException when version does not exist", async () => {
    prismaMock.budgetVersion.findFirst.mockResolvedValue(null);

    await expect(
      service.getBudgetWithScenario("v-nonexistent", "s-1", "org-1")
    ).rejects.toThrow("Versao nao encontrada");
  });

  it("throws NotFoundException when scenario does not exist in version", async () => {
    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      BudgetScenario: [],
    } as never);

    await expect(
      service.getBudgetWithScenario("v-1", "s-missing", "org-1")
    ).rejects.toThrow("Cenario nao encontrado nesta versao");
  });

  // ---- No delta rules: adjustedAmount === originalAmount ----

  it("returns lines with adjustedAmount equal to originalAmount when scenario has no rules", async () => {
    const baseLine = {
      accountCode: "4.1.1",
      accountName: "Receita Bruta",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "REVENUE",
      amount: new Prisma.Decimal(1000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].originalAmount.toString()).toBe("1000");
    expect(result[0].adjustedAmount.toString()).toBe("1000");
    expect(result[0].appliedRules).toHaveLength(0);
  });

  // ---- PERCENTAGE rule ----

  it("applies a PERCENTAGE +10% delta rule", async () => {
    const baseLine = {
      accountCode: "4.1.1",
      accountName: "Receita Bruta",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "REVENUE",
      amount: new Prisma.Decimal(1000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "4.1.1",
              type: "PERCENTAGE",
              value: new Prisma.Decimal(10),
              description: "Aumento de receita",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].originalAmount.toString()).toBe("1000");
    expect(result[0].adjustedAmount.toString()).toBe("1100");
    expect(result[0].appliedRules).toHaveLength(1);
    expect(result[0].appliedRules[0]).toContain("PERCENTAGE");
  });

  it("applies a PERCENTAGE -5% delta rule", async () => {
    const baseLine = {
      accountCode: "4.1.1",
      accountName: "Receita Bruta",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "REVENUE",
      amount: new Prisma.Decimal(1000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "4.1.1",
              type: "PERCENTAGE",
              value: new Prisma.Decimal(-5),
              description: "Reducao de receita",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].adjustedAmount.toString()).toBe("950");
  });

  // ---- ABSOLUTE rule ----

  it("applies an ABSOLUTE +500 delta rule", async () => {
    const baseLine = {
      accountCode: "5.1.1",
      accountName: "Despesa Operacional",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "EXPENSE",
      amount: new Prisma.Decimal(2000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "5.1.1",
              type: "ABSOLUTE",
              value: new Prisma.Decimal(500),
              description: "Aumento fixo",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    expect(result[0].adjustedAmount.toString()).toBe("2500");
    expect(result[0].appliedRules[0]).toContain("ABSOLUTE");
  });

  it("applies an ABSOLUTE -200 delta rule", async () => {
    const baseLine = {
      accountCode: "5.1.1",
      accountName: "Despesa Operacional",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "EXPENSE",
      amount: new Prisma.Decimal(2000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "5.1.1",
              type: "ABSOLUTE",
              value: new Prisma.Decimal(-200),
              description: "Corte de custos",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");
    expect(result[0].adjustedAmount.toString()).toBe("1800");
  });

  // ---- Multiple rules on same accountCode ----

  it("applies multiple delta rules stacking on the same accountCode", async () => {
    const baseLine = {
      accountCode: "4.1.1",
      accountName: "Receita Bruta",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "REVENUE",
      amount: new Prisma.Decimal(1000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "4.1.1",
              type: "PERCENTAGE",
              value: new Prisma.Decimal(10),
              description: "Crescimento",
            },
            {
              targetAccountCode: "4.1.1",
              type: "ABSOLUTE",
              value: new Prisma.Decimal(200),
              description: "Bonus",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    // 1000 + 10% = 1100, + 200 = 1300
    expect(result[0].adjustedAmount.toString()).toBe("1300");
    expect(result[0].appliedRules).toHaveLength(2);
  });

  // ---- Rules only apply to matching accountCode ----

  it("does not apply rules to non-matching account codes", async () => {
    const lineA = {
      accountCode: "4.1.1",
      accountName: "Receita",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "REVENUE",
      amount: new Prisma.Decimal(1000),
    };
    const lineB = {
      accountCode: "5.1.1",
      accountName: "Despesa",
      costCenterId: "cc-2",
      period: "2025-01",
      type: "EXPENSE",
      amount: new Prisma.Decimal(500),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "4.1.1",
              type: "PERCENTAGE",
              value: new Prisma.Decimal(20),
              description: "",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([lineA, lineB] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    expect(result).toHaveLength(2);
    expect(result[0].adjustedAmount.toString()).toBe("1200"); // lineA: +20%
    expect(result[1].adjustedAmount.toString()).toBe("500"); // lineB: unchanged
    expect(result[0].appliedRules).toHaveLength(1);
    expect(result[1].appliedRules).toHaveLength(0);
  });

  // ---- Parent version fallback ----

  it("loads lines from parent version when parentVersionId is set", async () => {
    const parentLine = {
      accountCode: "4.1.1",
      accountName: "Receita Parent",
      costCenterId: "cc-1",
      period: "2025-01",
      type: "REVENUE",
      amount: new Prisma.Decimal(5000),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-2",
      parentVersionId: "v-1",
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [
            {
              targetAccountCode: "4.1.1",
              type: "PERCENTAGE",
              value: new Prisma.Decimal(20),
              description: "",
            },
          ],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([parentLine] as never);

    const result = await service.getBudgetWithScenario("v-2", "s-1", "org-1");

    expect(prismaMock.budgetLine.findMany).toHaveBeenCalledWith({
      where: { versionId: "v-1" },
    });
    expect(result[0].originalAmount.toString()).toBe("5000");
    expect(result[0].adjustedAmount.toString()).toBe("6000"); // 5000 + 20%
  });

  // ---- Result shape ----

  it("returns correct result shape for each line", async () => {
    const baseLine = {
      accountCode: "4.1.1",
      accountName: "Receita Bruta",
      costCenterId: "cc-1",
      period: "2025-03",
      type: "REVENUE",
      amount: new Prisma.Decimal(1500),
    };

    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      id: "v-1",
      parentVersionId: null,
      BudgetScenario: [
        {
          id: "s-1",
          BudgetDeltaRule: [],
        },
      ],
    } as never);

    prismaMock.budgetLine.findMany.mockResolvedValue([baseLine] as never);

    const result = await service.getBudgetWithScenario("v-1", "s-1", "org-1");

    expect(result[0]).toEqual({
      accountCode: "4.1.1",
      accountName: "Receita Bruta",
      costCenterId: "cc-1",
      period: "2025-03",
      type: "REVENUE",
      originalAmount: expect.any(Prisma.Decimal),
      adjustedAmount: expect.any(Prisma.Decimal),
      appliedRules: [],
    });
  });
});

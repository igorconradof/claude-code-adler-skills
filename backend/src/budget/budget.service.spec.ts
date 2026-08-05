import { BudgetService } from "./budget.service";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import type { PrismaService } from "../prisma/prisma.service";
import type { ReconciliationService } from "../reconciliation/reconciliation.service";
import type { BudgetCalculationService } from "./budget-calculation.service";
import { Prisma } from "@prisma/client";
import { NotFoundException, ConflictException } from "@nestjs/common";

describe("BudgetService", () => {
  let service: BudgetService;
  let prismaMock: DeepMockProxy<PrismaService>;
  let reconciliationMock: DeepMockProxy<ReconciliationService>;
  let calculationMock: DeepMockProxy<BudgetCalculationService>;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaService>();
    reconciliationMock = mockDeep<ReconciliationService>();
    calculationMock = mockDeep<BudgetCalculationService>();
    service = new BudgetService(prismaMock, reconciliationMock, calculationMock);
  });

  // ========================================================================
  // createDerivedVersion
  // ========================================================================

  it("createDerivedVersion clones parent lines, scenarios and delta rules", async () => {
    const cycle = { id: "cycle-1" };
    const parentVersion = {
      id: "v-parent",
      BudgetLine: [
        {
          costCenterId: "cc-1",
          accountCode: "4.1.1",
          accountName: "Receita",
          type: "REVENUE",
          amount: new Prisma.Decimal(1000),
          period: "2025-01",
          notes: null,
        },
      ],
      BudgetScenario: [
        {
          name: "Cenario Otimista",
          description: "Crescimento esperado",
          BudgetDeltaRule: [
            {
              targetAccountCode: "4.1.1",
              type: "PERCENTAGE",
              value: new Prisma.Decimal(10),
              description: "Aumento de 10%",
            },
          ],
        },
      ],
    };

    prismaMock.budgetCycle.findUnique.mockResolvedValue(cycle as never);
    prismaMock.budgetVersion.findUnique.mockResolvedValue(parentVersion as never);
    prismaMock.budgetVersion.findFirst.mockResolvedValue(null);
    prismaMock.budgetVersion.create.mockResolvedValue({
      id: "v-derived",
      version: 1,
      BudgetLine: [],
      BudgetScenario: [],
    } as never);
    prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock as never) as never);

    await service.createDerivedVersion("cycle-1", {
      parentVersionId: "v-parent",
      name: "Derivada",
      description: "Nova versao",
    }, "org-1");

    expect(prismaMock.budgetVersion.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          cycleId: "cycle-1",
          parentVersionId: "v-parent",
          name: "Derivada",
          description: "Nova versao",
          status: "DRAFT",
          version: 1,
          BudgetLine: {
            create: [
              {
                costCenterId: "cc-1",
                accountCode: "4.1.1",
                accountName: "Receita",
                type: "REVENUE",
                amount: parentVersion.BudgetLine[0].amount,
                period: "2025-01",
                notes: null,
              },
            ],
          },
          BudgetScenario: {
            create: [
              {
                name: "Cenario Otimista",
                description: "Crescimento esperado",
                BudgetDeltaRule: {
                  create: [
                    {
                      targetAccountCode: "4.1.1",
                      type: "PERCENTAGE",
                      value: new Prisma.Decimal(10),
                      description: "Aumento de 10%",
                    },
                  ],
                },
              },
            ],
          },
        }),
      })
    );
  });

  it("createDerivedVersion increments version number from existing max", async () => {
    prismaMock.budgetCycle.findUnique.mockResolvedValue({ id: "cycle-1" } as never);
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-parent",
      BudgetLine: [],
      BudgetScenario: [],
    } as never);
    prismaMock.budgetVersion.findFirst.mockResolvedValue({
      version: 3,
    } as never);
    prismaMock.budgetVersion.create.mockResolvedValue({
      id: "v-derived",
      version: 4,
      BudgetLine: [],
      BudgetScenario: [],
    } as never);
    prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock as never) as never);

    const result = await service.createDerivedVersion("cycle-1", {
      parentVersionId: "v-parent",
      name: "v4",
    }, "org-1");

    expect(result.version).toBe(4);
    expect(prismaMock.budgetVersion.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ version: 4 }),
      })
    );
  });

  it("createDerivedVersion defaults to version 1 when no previous derived versions exist", async () => {
    prismaMock.budgetCycle.findUnique.mockResolvedValue({ id: "cycle-1" } as never);
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-parent",
      BudgetLine: [],
      BudgetScenario: [],
    } as never);
    prismaMock.budgetVersion.findFirst.mockResolvedValue(null);
    prismaMock.budgetVersion.create.mockResolvedValue({
      id: "v-derived",
      version: 1,
      BudgetLine: [],
      BudgetScenario: [],
    } as never);
    prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock as never) as never);

    const result = await service.createDerivedVersion("cycle-1", {
      parentVersionId: "v-parent",
      name: "v1",
    }, "org-1");

    expect(result.version).toBe(1);
  });

  it("createDerivedVersion throws NotFoundException for invalid cycle", async () => {
    prismaMock.budgetCycle.findUnique.mockResolvedValue(null);

    await expect(
      service.createDerivedVersion("invalid-cycle", {
        parentVersionId: "v-parent",
        name: "Teste",
      }, "org-1")
    ).rejects.toThrow("Ciclo orcamentario nao encontrado");
  });

  it("createDerivedVersion throws NotFoundException for invalid parent version", async () => {
    prismaMock.budgetCycle.findUnique.mockResolvedValue({ id: "cycle-1" } as never);
    prismaMock.budgetVersion.findUnique.mockResolvedValue(null);

    await expect(
      service.createDerivedVersion("cycle-1", {
        parentVersionId: "v-invalid",
        name: "Teste",
      }, "org-1")
    ).rejects.toThrow("Versao pai nao encontrada");
  });

  // ========================================================================
  // getCompanies / getBranches / getCycles
  // ========================================================================

  it("getCompanies filters by organizationId", async () => {
    const companies = [{ id: "c-1", name: "ACME" }];
    prismaMock.company.findMany.mockResolvedValue(companies as never);

    const result = await service.getCompanies("org-1");

    expect(result).toEqual(companies);
    expect(prismaMock.company.findMany).toHaveBeenCalledWith({
      where: { organizationId: "org-1" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  });

  it("getBranches filters by companyId and organizationId", async () => {
    const branches = [{ id: "b-1", name: "Matriz" }];
    prismaMock.branch.findMany.mockResolvedValue(branches as never);

    const result = await service.getBranches("company-1", "org-1");

    expect(result).toEqual(branches);
    expect(prismaMock.branch.findMany).toHaveBeenCalledWith({
      where: {
        Company: { id: "company-1", organizationId: "org-1" },
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  });

  it("getCycles filters by companyId and organizationId", async () => {
    const cycles = [{ id: "cy-1", name: "Orcamento 2025", year: 2025, status: "DRAFT" }];
    prismaMock.budgetCycle.findMany.mockResolvedValue(cycles as never);

    const result = await service.getCycles("company-1", "org-1");

    expect(result).toEqual(cycles);
    expect(prismaMock.budgetCycle.findMany).toHaveBeenCalledWith({
      where: {
        Company: { id: "company-1", organizationId: "org-1" },
      },
      select: { id: true, name: true, year: true, status: true },
      orderBy: { year: "desc" },
    });
  });

  // ========================================================================
  // getVersions
  // ========================================================================

  it("getVersions returns all versions without status filter", async () => {
    const versions = [
      { id: "v-2", name: "v2", version: 2, status: "APPROVED", isLocked: true },
      { id: "v-1", name: "v1", version: 1, status: "DRAFT", isLocked: false },
    ];
    prismaMock.budgetCycle.findUnique.mockResolvedValue({ id: "cycle-1" } as never);
    prismaMock.budgetVersion.findMany.mockResolvedValue(versions as never);

    const result = await service.getVersions("cycle-1", undefined, "org-1");

    expect(result).toEqual(versions);
    expect(prismaMock.budgetVersion.findMany).toHaveBeenCalledWith({
      where: { cycleId: "cycle-1" },
      select: {
        id: true,
        name: true,
        version: true,
        status: true,
        isLocked: true,
      },
      orderBy: { version: "desc" },
    });
  });

  it("getVersions filters by optional status", async () => {
    const versions = [
      { id: "v-1", name: "v1", version: 1, status: "DRAFT", isLocked: false },
    ];
    prismaMock.budgetCycle.findUnique.mockResolvedValue({ id: "cycle-1" } as never);
    prismaMock.budgetVersion.findMany.mockResolvedValue(versions as never);

    const result = await service.getVersions("cycle-1", "DRAFT", "org-1");

    expect(result).toEqual(versions);
    expect(prismaMock.budgetVersion.findMany).toHaveBeenCalledWith({
      where: { cycleId: "cycle-1", status: "DRAFT" },
      select: {
        id: true,
        name: true,
        version: true,
        status: true,
        isLocked: true,
      },
      orderBy: { version: "desc" },
    });
  });

  // ========================================================================
  // getScenarios
  // ========================================================================

  it("getScenarios lists scenarios for a version", async () => {
    const scenarios = [
      { id: "s-1", name: "Cenario A" },
      { id: "s-2", name: "Cenario B" },
    ];
    prismaMock.budgetVersion.findUnique.mockResolvedValue({ id: "v-1" } as never);
    prismaMock.budgetScenario.findMany.mockResolvedValue(scenarios as never);

    const result = await service.getScenarios("v-1", "org-1");

    expect(result).toEqual(scenarios);
    expect(prismaMock.budgetScenario.findMany).toHaveBeenCalledWith({
      where: { versionId: "v-1" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  });

  // ========================================================================
  // Scenario CRUD
  // ========================================================================

  it("createScenario creates a scenario", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: false,
    } as never);
    prismaMock.budgetScenario.create.mockResolvedValue({
      id: "s-1",
      name: "Novo Cenario",
      description: "Desc",
    } as never);

    const result = await service.createScenario("v-1", {
      name: "Novo Cenario",
      description: "Desc",
    }, "org-1");

    expect(result.id).toBe("s-1");
    expect(prismaMock.budgetScenario.create).toHaveBeenCalledWith({
      data: {
        versionId: "v-1",
        name: "Novo Cenario",
        description: "Desc",
      },
    });
  });

  it("createScenario throws NotFoundException for invalid version", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue(null);

    await expect(
      service.createScenario("v-invalid", { name: "X", description: "" }, "org-1")
    ).rejects.toThrow("Versao nao encontrada");
  });

  it("createScenario throws ConflictException when version is locked", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: true,
    } as never);

    await expect(
      service.createScenario("v-1", { name: "X", description: "" }, "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  it("updateScenario updates a scenario", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue({
      id: "s-1",
      BudgetVersion: { id: "v-1", isLocked: false },
    } as never);
    prismaMock.budgetScenario.update.mockResolvedValue({
      id: "s-1",
      name: "Atualizado",
      description: "Nova desc",
    } as never);

    const result = await service.updateScenario("s-1", {
      name: "Atualizado",
      description: "Nova desc",
    }, "org-1");

    expect(result.name).toBe("Atualizado");
    expect(prismaMock.budgetScenario.update).toHaveBeenCalledWith({
      where: { id: "s-1", BudgetVersion: { isLocked: false } },
      data: { lockVersion: { increment: 1 }, name: "Atualizado", description: "Nova desc" },
    });
  });

  it("updateScenario throws NotFoundException for invalid scenario", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue(null);

    await expect(
      service.updateScenario("s-invalid", { name: "X" }, "org-1")
    ).rejects.toThrow("Cenario nao encontrado");
  });

  it("updateScenario throws ConflictException when version is locked", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue({
      id: "s-1",
      BudgetVersion: { id: "v-1", isLocked: true },
    } as never);

    await expect(
      service.updateScenario("s-1", { name: "X" }, "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  it("deleteScenario deletes a scenario", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue({
      id: "s-1",
      BudgetVersion: { id: "v-1", isLocked: false },
    } as never);
    prismaMock.budgetScenario.delete.mockResolvedValue({ id: "s-1" } as never);

    const result = await service.deleteScenario("s-1", "org-1");

    expect(result.id).toBe("s-1");
    expect(prismaMock.budgetScenario.delete).toHaveBeenCalledWith({
      where: { id: "s-1", BudgetVersion: { isLocked: false } },
    });
  });

  it("deleteScenario throws NotFoundException for invalid scenario", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue(null);

    await expect(
      service.deleteScenario("s-invalid", "org-1")
    ).rejects.toThrow("Cenario nao encontrado");
  });

  it("deleteScenario throws ConflictException when version is locked", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue({
      id: "s-1",
      BudgetVersion: { id: "v-1", isLocked: true },
    } as never);

    await expect(
      service.deleteScenario("s-1", "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  // ========================================================================
  // DeltaRule CRUD
  // ========================================================================

  it("createDeltaRule creates a delta rule", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue({
      id: "s-1",
      BudgetVersion: { id: "v-1", isLocked: false },
    } as never);
    prismaMock.budgetDeltaRule.create.mockResolvedValue({
      id: "dr-1",
      targetAccountCode: "5.1.1",
      type: "PERCENTAGE",
      value: new Prisma.Decimal(10),
    } as never);

    const result = await service.createDeltaRule("s-1", {
      targetAccountCode: "5.1.1",
      type: "PERCENTAGE",
      value: 10,
      description: "Aumento",
    }, "org-1");

    expect(result.id).toBe("dr-1");
    expect(prismaMock.budgetDeltaRule.create).toHaveBeenCalledWith({
      data: {
        scenarioId: "s-1",
        targetAccountCode: "5.1.1",
        type: "PERCENTAGE",
        value: 10,
        description: "Aumento",
      },
    });
  });

  it("createDeltaRule throws ConflictException when version is locked", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue({
      id: "s-1",
      BudgetVersion: { id: "v-1", isLocked: true },
    } as never);

    await expect(
      service.createDeltaRule("s-1", {
        targetAccountCode: "5.1.1",
        type: "PERCENTAGE",
        value: 10,
      }, "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  it("updateDeltaRule updates a delta rule", async () => {
    prismaMock.budgetDeltaRule.findUnique.mockResolvedValue({
      id: "dr-1",
      BudgetScenario: { BudgetVersion: { id: "v-1", isLocked: false } },
    } as never);
    prismaMock.budgetDeltaRule.update.mockResolvedValue({
      id: "dr-1",
      value: new Prisma.Decimal(20),
    } as never);

    const result = await service.updateDeltaRule("dr-1", { value: 20 }, "org-1");

    expect(result.id).toBe("dr-1");
    expect(prismaMock.budgetDeltaRule.update).toHaveBeenCalledWith({
      where: { id: "dr-1", BudgetScenario: { BudgetVersion: { isLocked: false } } },
      data: { lockVersion: { increment: 1 }, value: 20 },
    });
  });

  it("updateDeltaRule throws ConflictException when version is locked", async () => {
    prismaMock.budgetDeltaRule.findUnique.mockResolvedValue({
      id: "dr-1",
      BudgetScenario: { BudgetVersion: { id: "v-1", isLocked: true } },
    } as never);

    await expect(
      service.updateDeltaRule("dr-1", { value: 10 }, "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  it("deleteDeltaRule deletes a delta rule", async () => {
    prismaMock.budgetDeltaRule.findUnique.mockResolvedValue({
      id: "dr-1",
      BudgetScenario: { BudgetVersion: { id: "v-1", isLocked: false } },
    } as never);
    prismaMock.budgetDeltaRule.delete.mockResolvedValue({ id: "dr-1" } as never);

    const result = await service.deleteDeltaRule("dr-1", "org-1");

    expect(result.id).toBe("dr-1");
    expect(prismaMock.budgetDeltaRule.delete).toHaveBeenCalledWith({
      where: { id: "dr-1", BudgetScenario: { BudgetVersion: { isLocked: false } } },
    });
  });

  it("deleteDeltaRule throws ConflictException when version is locked", async () => {
    prismaMock.budgetDeltaRule.findUnique.mockResolvedValue({
      id: "dr-1",
      BudgetScenario: { BudgetVersion: { id: "v-1", isLocked: true } },
    } as never);

    await expect(
      service.deleteDeltaRule("dr-1", "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  // ========================================================================
  // approveVersion
  // ========================================================================

  it("approveVersion sets status=APPROVED and isLocked=true", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: false,
      status: "DRAFT",
    } as never);
    prismaMock.budgetVersion.update.mockResolvedValue({
      id: "v-1",
      status: "APPROVED",
      isLocked: true,
    } as never);

    const result = await service.approveVersion("v-1", "org-1");

    expect(result.status).toBe("APPROVED");
    expect(result.isLocked).toBe(true);
    expect(prismaMock.budgetVersion.update).toHaveBeenCalledWith({
      where: { id: "v-1", isLocked: false, status: { not: "APPROVED" } },
      data: { status: "APPROVED", isLocked: true },
    });
  });

  it("approveVersion throws ConflictException if already approved", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: false,
      status: "APPROVED",
    } as never);

    await expect(
      service.approveVersion("v-1", "org-1")
    ).rejects.toThrow("Versao ja foi aprovada");
  });

  it("approveVersion throws ConflictException if already locked", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: true,
      status: "DRAFT",
    } as never);

    await expect(
      service.approveVersion("v-1", "org-1")
    ).rejects.toThrow("Versao ja esta travada");
  });

  it("approveVersion throws NotFoundException if version does not exist", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue(null);

    await expect(
      service.approveVersion("v-nonexistent", "org-1")
    ).rejects.toThrow("Versao nao encontrada");
  });

  // ========================================================================
  // getVersion
  // ========================================================================

  it("getVersion returns full version with includes", async () => {
    const version = {
      id: "v-1",
      name: "Versao 1",
      BudgetLine: [{ id: "l-1", accountCode: "4.1.1" }],
      BudgetScenario: [{ id: "s-1", BudgetDeltaRule: [{ id: "dr-1" }] }],
    };
    prismaMock.budgetVersion.findUnique.mockResolvedValue(version as never);

    const result = await service.getVersion("v-1", "org-1");

    expect(result).toEqual(version);
    expect(prismaMock.budgetVersion.findUnique).toHaveBeenCalledWith({
      where: { id: "v-1", BudgetCycle: { Company: { organizationId: "org-1" } } },
      include: {
        BudgetLine: true,
        BudgetScenario: { include: { BudgetDeltaRule: true } },
      },
    });
  });

  it("getVersion throws NotFoundException if version does not exist", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue(null);

    await expect(
      service.getVersion("v-nonexistent", "org-1")
    ).rejects.toThrow("Versao nao encontrada");
  });

  // ========================================================================
  // BudgetLine CRUD
  // ========================================================================

  it("createBudgetLine creates a line", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: false,
    } as never);
    prismaMock.budgetLine.create.mockResolvedValue({
      id: "l-1",
      accountCode: "4.1.1",
      amount: new Prisma.Decimal(500),
    } as never);

    const result = await service.createBudgetLine("v-1", {
      costCenterId: "cc-1",
      accountCode: "4.1.1",
      accountName: "Receita",
      type: "REVENUE",
      amount: 500,
      period: "2025-01",
    }, "org-1");

    expect(result.id).toBe("l-1");
    expect(prismaMock.budgetLine.create).toHaveBeenCalledWith({
      data: {
        versionId: "v-1",
        costCenterId: "cc-1",
        accountCode: "4.1.1",
        accountName: "Receita",
        type: "REVENUE",
        amount: 500,
        period: "2025-01",
        notes: undefined,
      },
    });
  });

  it("createBudgetLine throws ConflictException when version is locked", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue({
      id: "v-1",
      isLocked: true,
    } as never);

    await expect(
      service.createBudgetLine("v-1", {
        costCenterId: "cc-1",
        accountCode: "4.1.1",
        accountName: "Receita",
        type: "REVENUE",
        amount: 500,
        period: "2025-01",
      }, "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  it("updateBudgetLine updates a line", async () => {
    prismaMock.budgetLine.findUnique.mockResolvedValue({
      id: "l-1",
      BudgetVersion: { id: "v-1", isLocked: false },
    } as never);
    prismaMock.budgetLine.update.mockResolvedValue({
      id: "l-1",
      amount: new Prisma.Decimal(999),
    } as never);

    const result = await service.updateBudgetLine("l-1", { amount: 999 }, "org-1");

    expect(result.id).toBe("l-1");
    expect(prismaMock.budgetLine.update).toHaveBeenCalledWith({
      where: { id: "l-1", BudgetVersion: { isLocked: false } },
      data: { lockVersion: { increment: 1 }, amount: 999 },
    });
  });

  it("updateBudgetLine throws ConflictException when version is locked", async () => {
    prismaMock.budgetLine.findUnique.mockResolvedValue({
      id: "l-1",
      BudgetVersion: { id: "v-1", isLocked: true },
    } as never);

    await expect(
      service.updateBudgetLine("l-1", { amount: 999 }, "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  it("deleteBudgetLine deletes a line", async () => {
    prismaMock.budgetLine.findUnique.mockResolvedValue({
      id: "l-1",
      BudgetVersion: { id: "v-1", isLocked: false },
    } as never);
    prismaMock.budgetLine.delete.mockResolvedValue({ id: "l-1" } as never);

    const result = await service.deleteBudgetLine("l-1", "org-1");

    expect(result.id).toBe("l-1");
    expect(prismaMock.budgetLine.delete).toHaveBeenCalledWith({
      where: { id: "l-1", BudgetVersion: { isLocked: false } },
    });
  });

  it("deleteBudgetLine throws ConflictException when version is locked", async () => {
    prismaMock.budgetLine.findUnique.mockResolvedValue({
      id: "l-1",
      BudgetVersion: { id: "v-1", isLocked: true },
    } as never);

    await expect(
      service.deleteBudgetLine("l-1", "org-1")
    ).rejects.toThrow("Versao esta travada e nao pode ser editada");
  });

  // ========================================================================
  // getCostCenters
  // ========================================================================

  it("getCostCenters lists cost centers for a branch", async () => {
    const costCenters = [
      { id: "cc-1", code: "001", name: "Administrativo" },
      { id: "cc-2", code: "002", name: "Vendas" },
    ];
    prismaMock.branch.findUnique.mockResolvedValue({ id: "branch-1" } as never);
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    const result = await service.getCostCenters("branch-1", "org-1");

    expect(result).toEqual(costCenters);
    expect(prismaMock.costCenter.findMany).toHaveBeenCalledWith({
      where: { branchId: "branch-1" },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  });

  // ========================================================================
  // getComparison
  // ========================================================================

  it("getComparison returns empty array when no cost centers exist", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    prismaMock.costCenter.findMany.mockResolvedValue([]);

    const result = await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(result).toEqual([]);
  });

  it("getComparison returns empty array when no approved version and no versionId", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    prismaMock.costCenter.findMany.mockResolvedValue([
      { id: "cc-1", code: "001", name: "Admin" },
    ] as never);
    prismaMock.budgetVersion.findFirst.mockResolvedValue(null);

    const result = await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(result).toEqual([]);
  });

  it("getComparison computes deviationPct correctly (actual > budgeted)", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    const costCenters = [{ id: "cc-1", code: "001", name: "Admin" }];
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    const version = {
      id: "v-1",
      BudgetLine: [
        {
          accountCode: "4.1.1",
          accountName: "Receita",
          costCenterId: "cc-1",
          amount: new Prisma.Decimal(1000),
          period: "2025-01",
        },
      ],
    };
    prismaMock.budgetVersion.findFirst.mockResolvedValue(version as never);

    reconciliationMock.getReconciledActual.mockResolvedValue({
      value: new Prisma.Decimal(1200),
      frozen: false,
    });

    const result = await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].account).toBe("Receita");
    expect(result[0].budgeted).toBe(1000);
    expect(result[0].actual).toBe(1200);
    // deviationPct = ((1200 - 1000) / 1000) * 100 = 20
    expect(result[0].deviationPct).toBe(20);
    expect(result[0].forecast).toBe(1000);
    expect(result[0].source).toBe("reconciliado");
  });

  it("getComparison computes deviationPct correctly (actual < budgeted)", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    const costCenters = [{ id: "cc-1", code: "001", name: "Admin" }];
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    const version = {
      id: "v-1",
      BudgetLine: [
        {
          accountCode: "5.1.1",
          accountName: "Despesa",
          costCenterId: "cc-1",
          amount: new Prisma.Decimal(2000),
          period: "2025-03",
        },
      ],
    };
    prismaMock.budgetVersion.findFirst.mockResolvedValue(version as never);

    reconciliationMock.getReconciledActual.mockResolvedValue({
      value: new Prisma.Decimal(1500),
      frozen: false,
    });

    const result = await service.getComparison("company-1", "2025-03", "branch-1", undefined, undefined, "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].budgeted).toBe(2000);
    expect(result[0].actual).toBe(1500);
    // deviationPct = ((1500 - 2000) / 2000) * 100 = -25
    expect(result[0].deviationPct).toBe(-25);
  });

  it("getComparison handles budgetedNum = 0 (deviationPct stays 0)", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    const costCenters = [{ id: "cc-1", code: "001", name: "Admin" }];
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    const version = {
      id: "v-1",
      BudgetLine: [
        {
          accountCode: "5.1.1",
          accountName: "Despesa Zero",
          costCenterId: "cc-1",
          amount: new Prisma.Decimal(0),
          period: "2025-01",
        },
      ],
    };
    prismaMock.budgetVersion.findFirst.mockResolvedValue(version as never);

    reconciliationMock.getReconciledActual.mockResolvedValue({
      value: new Prisma.Decimal(500),
      frozen: false,
    });

    const result = await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].budgeted).toBe(0);
    expect(result[0].deviationPct).toBe(0);
  });

  it("getComparison defaults actual to 0 when reconciliation returns null", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    const costCenters = [{ id: "cc-1", code: "001", name: "Admin" }];
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    const version = {
      id: "v-1",
      BudgetLine: [
        {
          accountCode: "4.1.1",
          accountName: "Receita",
          costCenterId: "cc-1",
          amount: new Prisma.Decimal(1000),
          period: "2025-01",
        },
      ],
    };
    prismaMock.budgetVersion.findFirst.mockResolvedValue(version as never);

    reconciliationMock.getReconciledActual.mockResolvedValue({
      value: null,
      frozen: false,
    });

    const result = await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(result).toHaveLength(1);
    expect(result[0].actual).toBe(0);
    // deviationPct = ((0 - 1000) / 1000) * 100 = -100
    expect(result[0].deviationPct).toBe(-100);
    expect(result[0].source).toBe("orcado");
  });

  it("getComparison uses calculationService when versionId and scenarioId are provided", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    const costCenters = [{ id: "cc-1", code: "001", name: "Admin" }];
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    calculationMock.getBudgetWithScenario.mockResolvedValue([
      {
        accountCode: "4.1.1",
        accountName: "Receita Ajustada",
        costCenterId: "cc-1",
        period: "2025-01",
        adjustedAmount: new Prisma.Decimal(1500),
        originalAmount: new Prisma.Decimal(1000),
        appliedRules: [],
        type: "REVENUE",
      },
    ] as never);

    reconciliationMock.getReconciledActual.mockResolvedValue({
      value: new Prisma.Decimal(1500),
      frozen: false,
    });

    const result = await service.getComparison(
      "company-1",
      "2025-01",
      "branch-1",
      "v-1",
      "s-1",
      "org-1"
    );

    expect(calculationMock.getBudgetWithScenario).toHaveBeenCalledWith(
      "v-1",
      "s-1",
      "org-1"
    );
    expect(result).toHaveLength(1);
    expect(result[0].budgeted).toBe(1500);
  });

  it("getComparison filters by branchId when provided", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    prismaMock.costCenter.findMany.mockResolvedValue([
      { id: "cc-1", code: "001", name: "Filial A" },
    ] as never);

    const version = {
      id: "v-1",
      BudgetLine: [],
    };
    prismaMock.budgetVersion.findFirst.mockResolvedValue(version as never);

    await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(prismaMock.costCenter.findMany).toHaveBeenCalledWith({
      where: { Branch: { companyId: "company-1" }, branchId: "branch-1" },
    });
  });

  it("getComparison throws NotFoundException when organizationId provided but company not found", async () => {
    prismaMock.company.findFirst.mockResolvedValue(null);

    await expect(
      service.getComparison(
        "company-1",
        "2025-01",
        "branch-1",
        undefined,
        undefined,
        "org-1"
      )
    ).rejects.toThrow("Empresa nao encontrada");
  });

  it("getComparison validates company ownership via org-1", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    prismaMock.costCenter.findMany.mockResolvedValue([]);

    await service.getComparison("company-1", "2025-01", "branch-1", undefined, undefined, "org-1");

    expect(prismaMock.company.findFirst).toHaveBeenCalledWith({
      where: { id: "company-1", organizationId: "org-1" },
    });
  });

  it("getComparison applies costCenter filter correctly with scenario", async () => {
    prismaMock.company.findFirst.mockResolvedValue({ id: "company-1" } as never);
    const costCenters = [
      { id: "cc-1", code: "001", name: "Admin" },
      { id: "cc-2", code: "002", name: "Vendas" },
    ];
    prismaMock.costCenter.findMany.mockResolvedValue(costCenters as never);

    // Return lines for both cost centers but only cc-1 matches period
    calculationMock.getBudgetWithScenario.mockResolvedValue([
      {
        accountCode: "4.1.1",
        accountName: "Receita",
        costCenterId: "cc-3", // not in costCenterIds, should be filtered out
        period: "2025-01",
        adjustedAmount: new Prisma.Decimal(999),
        originalAmount: new Prisma.Decimal(999),
        appliedRules: [],
        type: "REVENUE",
      },
      {
        accountCode: "4.1.1",
        accountName: "Receita CC1",
        costCenterId: "cc-1",
        period: "2025-01",
        adjustedAmount: new Prisma.Decimal(500),
        originalAmount: new Prisma.Decimal(500),
        appliedRules: [],
        type: "REVENUE",
      },
      {
        accountCode: "4.1.1",
        accountName: "Receita CC2",
        costCenterId: "cc-2",
        period: "2025-02", // different period, should be filtered out
        adjustedAmount: new Prisma.Decimal(600),
        originalAmount: new Prisma.Decimal(600),
        appliedRules: [],
        type: "REVENUE",
      },
    ] as never);

    reconciliationMock.getReconciledActual.mockResolvedValue({
      value: new Prisma.Decimal(500),
      frozen: false,
    });

    const result = await service.getComparison(
      "company-1",
      "2025-01",
      "branch-1",
      "v-1",
      "s-1",
      "org-1"
    );

    // Only cc-1 line passes both costCenter and period filters
    expect(result).toHaveLength(1);
    expect(result[0].account).toBe("Receita CC1");
  });

  // ========================================================================
  // Edge cases not already covered
  // ========================================================================

  it("createDeltaRule throws NotFoundException when scenario does not exist", async () => {
    prismaMock.budgetScenario.findUnique.mockResolvedValue(null);

    await expect(
      service.createDeltaRule("s-invalid", {
        targetAccountCode: "5.1.1",
        type: "PERCENTAGE",
        value: 10,
      }, "org-1")
    ).rejects.toThrow("Cenario nao encontrado");
  });

  it("updateDeltaRule throws NotFoundException when rule does not exist", async () => {
    prismaMock.budgetDeltaRule.findUnique.mockResolvedValue(null);

    await expect(
      service.updateDeltaRule("dr-invalid", { value: 10 }, "org-1")
    ).rejects.toThrow("Regra delta nao encontrada");
  });

  it("deleteDeltaRule throws NotFoundException when rule does not exist", async () => {
    prismaMock.budgetDeltaRule.findUnique.mockResolvedValue(null);

    await expect(
      service.deleteDeltaRule("dr-invalid", "org-1")
    ).rejects.toThrow("Regra delta nao encontrada");
  });

  it("createBudgetLine throws NotFoundException when version does not exist", async () => {
    prismaMock.budgetVersion.findUnique.mockResolvedValue(null);

    await expect(
      service.createBudgetLine("v-invalid", {
        costCenterId: "cc-1",
        accountCode: "4.1.1",
        accountName: "Receita",
        type: "REVENUE",
        amount: 500,
        period: "2025-01",
      }, "org-1")
    ).rejects.toThrow("Versao nao encontrada");
  });

  it("updateBudgetLine throws NotFoundException when line does not exist", async () => {
    prismaMock.budgetLine.findUnique.mockResolvedValue(null);

    await expect(
      service.updateBudgetLine("l-invalid", { amount: 500 }, "org-1")
    ).rejects.toThrow("Linha de orcamento nao encontrada");
  });

  it("deleteBudgetLine throws NotFoundException when line does not exist", async () => {
    prismaMock.budgetLine.findUnique.mockResolvedValue(null);

    await expect(
      service.deleteBudgetLine("l-invalid", "org-1")
    ).rejects.toThrow("Linha de orcamento nao encontrada");
  });
});

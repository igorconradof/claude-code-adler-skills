import { ReconciliationService } from "./reconciliation.service";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import type { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";
import { ConflictException } from "@nestjs/common";

describe("ReconciliationService", () => {
  let service: ReconciliationService;
  let prismaMock: DeepMockProxy<PrismaService>;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaService>();
    service = new ReconciliationService(prismaMock);
    // Default org-ownership mocks for all tests
    prismaMock.company.findUnique.mockResolvedValue({ id: "c-1", organizationId: "org-1" } as never);
    prismaMock.company.findMany.mockResolvedValue([{ id: "c-1" }] as never);
  });

  // ========================================================================
  // getReconciledActual
  // ========================================================================

  it("getReconciledActual returns entry with lowest sourcePriority", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    prismaMock.ledgerEntry.findFirst.mockResolvedValue({
      id: "entry-1",
      value: new Prisma.Decimal(1500),
      frozen: false,
      sourcePriority: 1,
      companyId: "c-1",
      costCenterId: "cc-1",
      accountCode: "4.1.1",
      period: "2025-01",
    } as never);

    const result = await service.getReconciledActual(
      "4.1.1",
      "cc-1",
      "2025-01",
      "c-1",
      "org-1"
    );

    expect(result.value!.toString()).toBe("1500");
    expect(result.frozen).toBe(false);

    expect(prismaMock.ledgerEntry.findFirst).toHaveBeenCalledWith({
      where: { accountCode: "4.1.1", costCenterId: "cc-1", period: "2025-01", companyId: "c-1" },
      orderBy: { sourcePriority: "asc" },
    });
  });

  it("getReconciledActual returns frozen=true when ReconciliationLock exists", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue({
      id: "lock-1",
      companyId: "c-1",
      period: "2025-01",
      lockedBy: "user-1",
      lockedAt: new Date(),
    } as never);

    prismaMock.ledgerEntry.findFirst.mockResolvedValue({
      id: "entry-1",
      value: new Prisma.Decimal(1500),
      frozen: false,
      sourcePriority: 1,
    } as never);

    const result = await service.getReconciledActual(
      "4.1.1",
      "cc-1",
      "2025-01",
      "c-1",
      "org-1"
    );

    expect(result.frozen).toBe(true);
    expect(result.value!.toString()).toBe("1500");
  });

  it("getReconciledActual returns frozen=true when entry.frozen is true", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    prismaMock.ledgerEntry.findFirst.mockResolvedValue({
      id: "entry-1",
      value: new Prisma.Decimal(500),
      frozen: true,
      sourcePriority: 2,
    } as never);

    const result = await service.getReconciledActual(
      "5.1.1",
      "cc-2",
      "2025-02",
      "c-2",
      "org-1"
    );

    expect(result.frozen).toBe(true);
    expect(result.value!.toString()).toBe("500");
  });

  it("getReconciledActual returns frozen=true when both lock and entry.frozen are true", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue({
      id: "lock-2",
      companyId: "c-1",
      period: "2025-03",
      lockedBy: "user-1",
      lockedAt: new Date(),
    } as never);

    prismaMock.ledgerEntry.findFirst.mockResolvedValue({
      id: "entry-2",
      value: new Prisma.Decimal(200),
      frozen: true,
      sourcePriority: 3,
    } as never);

    const result = await service.getReconciledActual(
      "6.1.1",
      "cc-3",
      "2025-03",
      "c-1",
      "org-1"
    );

    expect(result.frozen).toBe(true);
  });

  it("getReconciledActual returns null value + frozen=false when no entries and no lock", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);
    prismaMock.ledgerEntry.findFirst.mockResolvedValue(null);

    const result = await service.getReconciledActual(
      "9.9.9",
      "cc-nonexistent",
      "2099-12",
      "c-nonexistent",
      "org-1"
    );

    expect(result.value).toBeNull();
    expect(result.frozen).toBe(false);
  });

  it("getReconciledActual returns null value + frozen=true when no entries but lock exists", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue({
      id: "lock-3",
      companyId: "c-1",
      period: "2025-06",
      lockedBy: "user-1",
      lockedAt: new Date(),
    } as never);

    prismaMock.ledgerEntry.findFirst.mockResolvedValue(null);

    const result = await service.getReconciledActual(
      "1.1.1",
      "cc-1",
      "2025-06",
      "c-1",
      "org-1"
    );

    expect(result.value).toBeNull();
    expect(result.frozen).toBe(true);
  });

  // ========================================================================
  // importLedgerEntries
  // ========================================================================

  it("importLedgerEntries creates new entries", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    const dto = {
      entries: [
        {
          companyId: "c-1",
          costCenterId: "cc-1",
          accountCode: "4.1.1",
          accountName: "Receita Bruta",
          period: "2025-01",
          value: 10000,
          sourceSystem: "erp",
          sourcePriority: 1,
          externalId: "ext-1",
        },
        {
          companyId: "c-1",
          costCenterId: "cc-2",
          accountCode: "5.1.1",
          accountName: "Despesa Operacional",
          period: "2025-01",
          value: 5000,
          sourceSystem: "erp",
          sourcePriority: 2,
          externalId: "ext-2",
        },
      ],
    };

    const result = await service.importLedgerEntries(dto, "org-1");

    expect(result).toEqual({ imported: 2, updated: 0, skipped: 0 });
    expect(prismaMock.ledgerEntry.upsert).toHaveBeenCalledTimes(2);
  });

  it("importLedgerEntries upserts existing entry regardless of value change", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    const dto = {
      entries: [
        {
          companyId: "c-1",
          costCenterId: "cc-1",
          accountCode: "4.1.1",
          accountName: "Receita Bruta",
          period: "2025-01",
          value: 12000,
          sourceSystem: "erp",
          sourcePriority: 1,
          externalId: "ext-1",
        },
      ],
    };

    const result = await service.importLedgerEntries(dto, "org-1");

    expect(result).toEqual({ imported: 1, updated: 0, skipped: 0 });
    expect(prismaMock.ledgerEntry.upsert).toHaveBeenCalledTimes(1);
    expect(prismaMock.ledgerEntry.create).not.toHaveBeenCalled();
    expect(prismaMock.ledgerEntry.update).not.toHaveBeenCalled();
  });

  it("importLedgerEntries upserts even when value is same", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    const dto = {
      entries: [
        {
          companyId: "c-1",
          costCenterId: "cc-1",
          accountCode: "4.1.1",
          accountName: "Receita Bruta",
          period: "2025-01",
          value: 10000,
          sourceSystem: "erp",
          sourcePriority: 1,
          externalId: "ext-1",
        },
      ],
    };

    const result = await service.importLedgerEntries(dto, "org-1");

    expect(result).toEqual({ imported: 1, updated: 0, skipped: 0 });
    expect(prismaMock.ledgerEntry.upsert).toHaveBeenCalledTimes(1);
    expect(prismaMock.ledgerEntry.create).not.toHaveBeenCalled();
    expect(prismaMock.ledgerEntry.update).not.toHaveBeenCalled();
  });

  it("importLedgerEntries skips if period is frozen (has ReconciliationLock)", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue({
      id: "lock-1",
      companyId: "c-1",
      period: "2025-01",
      lockedBy: "user-1",
      lockedAt: new Date(),
    } as never);

    const dto = {
      entries: [
        {
          companyId: "c-1",
          costCenterId: "cc-1",
          accountCode: "4.1.1",
          accountName: "Receita Bruta",
          period: "2025-01",
          value: 10000,
          sourceSystem: "erp",
          sourcePriority: 1,
          externalId: "ext-1",
        },
      ],
    };

    const result = await service.importLedgerEntries(dto, "org-1");

    expect(result).toEqual({ imported: 0, updated: 0, skipped: 1 });
    expect(prismaMock.ledgerEntry.upsert).not.toHaveBeenCalled();
    expect(prismaMock.ledgerEntry.create).not.toHaveBeenCalled();
    expect(prismaMock.ledgerEntry.update).not.toHaveBeenCalled();
  });

  it("importLedgerEntries returns correct counts with mixed operations (imported, skipped)", async () => {
    // Entry 1: new entry (imported via upsert)
    // Entry 2: existing entry (imported via upsert — upsert doesn't distinguish)
    // Entry 3: existing entry (imported via upsert)
    // Entry 4: frozen period (skipped)

    const frozenLock = { id: "lock-1", companyId: "c-1", period: "2025-01", lockedBy: "user-1", lockedAt: new Date() };

    prismaMock.reconciliationLock.findUnique
      .mockResolvedValueOnce(null)       // entry 1: no lock
      .mockResolvedValueOnce(null)       // entry 2: no lock
      .mockResolvedValueOnce(null)       // entry 3: no lock
      .mockResolvedValueOnce(frozenLock as never); // entry 4: frozen

    const dto = {
      entries: [
        {
          companyId: "c-1", costCenterId: "cc-1", accountCode: "4.1.1",
          accountName: "Receita", period: "2025-01", value: 1000,
          sourceSystem: "erp", sourcePriority: 1, externalId: "ext-new",
        },
        {
          companyId: "c-1", costCenterId: "cc-2", accountCode: "5.1.1",
          accountName: "Despesa", period: "2025-01", value: 8000,
          sourceSystem: "erp", sourcePriority: 2, externalId: "ext-update",
        },
        {
          companyId: "c-1", costCenterId: "cc-3", accountCode: "6.1.1",
          accountName: "Custo", period: "2025-01", value: 5000,
          sourceSystem: "erp", sourcePriority: 3, externalId: "ext-same",
        },
        {
          companyId: "c-1", costCenterId: "cc-4", accountCode: "7.1.1",
          accountName: "Frozen", period: "2025-01", value: 9999,
          sourceSystem: "erp", sourcePriority: 4, externalId: "ext-frozen",
        },
      ],
    };

    const result = await service.importLedgerEntries(dto, "org-1");

    expect(result).toEqual({ imported: 3, updated: 0, skipped: 1 });
    expect(prismaMock.ledgerEntry.upsert).toHaveBeenCalledTimes(3);
  });

  it("importLedgerEntries upserts entry with all fields from DTO", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    const dto = {
      entries: [
        {
          companyId: "c-1",
          costCenterId: "cc-1",
          accountCode: "4.1.1",
          accountName: "Receita Bruta",
          period: "2025-03",
          value: 7500,
          sourceSystem: "csv-import",
          sourcePriority: 5,
          externalId: "csv-row-42",
        },
      ],
    };

    await service.importLedgerEntries(dto, "org-1");

    expect(prismaMock.ledgerEntry.upsert).toHaveBeenCalledWith({
      where: {
        externalId_sourceSystem_period: {
          externalId: "csv-row-42",
          sourceSystem: "csv-import",
          period: "2025-03",
        },
      },
      update: {
        value: 7500,
        importedAt: expect.any(Date),
      },
      create: {
        companyId: "c-1",
        costCenterId: "cc-1",
        accountCode: "4.1.1",
        accountName: "Receita Bruta",
        period: "2025-03",
        value: 7500,
        sourceSystem: "csv-import",
        sourcePriority: 5,
        externalId: "csv-row-42",
      },
    });
  });

  // ========================================================================
  // freezePeriod
  // ========================================================================

  it("freezePeriod creates ReconciliationLock", async () => {
    prismaMock.reconciliationLock.findUnique.mockResolvedValue(null);

    prismaMock.reconciliationLock.create.mockResolvedValue({
      id: "lock-new",
      companyId: "c-1",
      period: "2025-01",
      lockedBy: "user-1",
      lockedAt: new Date(),
    } as never);

    const dto = {
      companyId: "c-1",
      period: "2025-01",
      userId: "user-1",
    };

    const result = await service.freezePeriod(dto, "org-1");

    expect(result).toBeDefined();
    expect(prismaMock.reconciliationLock.create).toHaveBeenCalledWith({
      data: {
        companyId: "c-1",
        period: "2025-01",
        lockedBy: "user-1",
      },
    });
  });

  it("freezePeriod throws ConflictException if already frozen", async () => {
    prismaMock.reconciliationLock.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "5.0.0",
      }),
    );

    const dto = {
      companyId: "c-1",
      period: "2025-01",
      userId: "user-1",
    };

    await expect(service.freezePeriod(dto, "org-1")).rejects.toThrow(ConflictException);
    await expect(service.freezePeriod(dto, "org-1")).rejects.toThrow("Periodo ja esta congelado");
  });
});

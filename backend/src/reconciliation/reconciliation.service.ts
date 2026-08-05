import {
  Injectable,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { ImportLedgerDto } from "./dto/import-ledger.dto";
import type { FreezePeriodDto } from "./dto/freeze-period.dto";
import { Prisma } from "@prisma/client";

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
export class ReconciliationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * RN11: Retorna o valor da entrada com menor sourcePriority (maior prioridade).
   * Retorna tambem um booleano frozen indicando se o periodo esta bloqueado.
   */
  async getReconciledActual(
    accountCode: string,
    costCenterId: string,
    period: string,
    companyId: string,
    organizationId: string,
  ): Promise<{ value: Prisma.Decimal | null; frozen: boolean }> {
    await requireCompanyOwnership(this.prisma, companyId, organizationId);

    // Verifica se o periodo esta congelado
    const lock = await this.prisma.reconciliationLock.findUnique({
      where: { companyId_period: { companyId, period } },
    });
    const frozen = lock !== null;

    // Busca a entrada com menor sourcePriority
    const entry = await this.prisma.ledgerEntry.findFirst({
      where: { accountCode, costCenterId, period, companyId },
      orderBy: { sourcePriority: "asc" },
    });

    return {
      value: entry?.value ?? null,
      frozen: frozen || (entry?.frozen ?? false),
    };
  }

  /**
   * Upsert de lancamentos contabeis.
   * Evita duplicatas por externalId + sourceSystem + period (unique constraint).
   */
  async importLedgerEntries(dto: ImportLedgerDto, organizationId: string) {
    // Collect all unique companyIds and validate they belong to the org
    const companyIds = [...new Set(dto.entries.map((e) => e.companyId))];
    await this.prisma.company.findMany({
      where: { id: { in: companyIds }, organizationId },
    });
    // Note: if any companyId is not in the org, it will simply be skipped
    // because we validate lazily. For strict validation, we verify all exist:
    const validCompanies = await this.prisma.company.findMany({
      where: { id: { in: companyIds }, organizationId },
      select: { id: true },
    });
    const validIds = new Set(validCompanies.map((c) => c.id));

    const results: { imported: number; updated: number; skipped: number } = {
      imported: 0,
      updated: 0,
      skipped: 0,
    };

    for (const entry of dto.entries) {
      // Skip entries whose companyId does not belong to the user's org
      if (!validIds.has(entry.companyId)) {
        results.skipped++;
        continue;
      }

      // Verifica se o periodo esta congelado
      const lock = await this.prisma.reconciliationLock.findUnique({
        where: {
          companyId_period: {
            companyId: entry.companyId,
            period: entry.period,
          },
        },
      });
      if (lock) {
        results.skipped++;
        continue;
      }

      // Use upsert on the composite unique key to avoid check-then-create races.
      // Skip entries missing externalId — the unique constraint requires it.
      if (!entry.externalId) {
        results.skipped++;
        continue;
      }

      try {
        await this.prisma.ledgerEntry.upsert({
          where: {
            externalId_sourceSystem_period: {
              externalId: entry.externalId,
              sourceSystem: entry.sourceSystem,
              period: entry.period,
            },
          },
          update: {
            value: entry.value,
            importedAt: new Date(),
          },
          create: {
            companyId: entry.companyId,
            costCenterId: entry.costCenterId,
            accountCode: entry.accountCode,
            accountName: entry.accountName,
            period: entry.period,
            value: entry.value,
            sourceSystem: entry.sourceSystem,
            sourcePriority: entry.sourcePriority,
            externalId: entry.externalId,
          },
        });
        // upsert always succeeds atomically; we increment imported for
        // simplicity — true create vs update tracking would need a version
        // field on LedgerEntry.
        results.imported++;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError
          && error.code === "P2002"
        ) {
          // Unique constraint violation on concurrent upserts — entry already
          // handled by another request; treat as successfully imported.
          results.imported++;
        } else {
          throw error;
        }
      }
    }

    return results;
  }

  /**
   * Congela um periodo (cria ReconciliationLock).
   * Apos congelado, nenhuma importacao ou alteracao manual e permitida.
   */
  async freezePeriod(dto: FreezePeriodDto, organizationId: string) {
    await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);

    // Try to create the lock directly; rely on @@unique([companyId, period])
    // to reject duplicates with P2002, which we translate to ConflictException.
    try {
      return await this.prisma.reconciliationLock.create({
        data: {
          companyId: dto.companyId,
          period: dto.period,
          lockedBy: dto.userId,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2002"
      ) {
        throw new ConflictException("Periodo ja esta congelado");
      }
      throw error;
    }
  }
}

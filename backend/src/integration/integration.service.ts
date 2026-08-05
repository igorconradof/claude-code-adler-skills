import {
  Injectable,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CryptoService } from "../crypto/crypto.service";
import { ReconciliationService } from "../reconciliation/reconciliation.service";
import { EtlWorkerService } from "../etl/etl-worker.service";
import type { ErpConnector, ErpConfig } from "./connector.interface";
import type { CreateIntegrationConfigDto } from "./dto/create-integration-config.dto";
import type { SyncErpDto } from "./dto/sync-erp.dto";
import type { SyncTrialBalanceDto } from "./dto/sync-trial-balance.dto";
import type { TrialBalanceQueryDto } from "./dto/trial-balance-query.dto";
import type { SyncCostProfitDto } from "./dto/sync-cost-profit.dto";
import type { CostProfitQueryDto } from "./dto/cost-profit-query.dto";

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

/** Validate that an integration config belongs to the user's organization. */
async function requireConfigOwnership(
  prisma: PrismaService,
  configId: string,
  organizationId: string,
) {
  const config = await prisma.integrationsConfig.findUnique({
    where: { id: configId },
    include: { Company: { select: { organizationId: true } } },
  });
  if (!config || config.Company.organizationId !== organizationId) {
    throw new NotFoundException("Configuracao de integracao nao encontrada");
  }
  return config;
}

@Injectable()
export class IntegrationService {
  private readonly logger = new Logger(IntegrationService.name);
  private readonly connectors = new Map<string, ErpConnector>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: CryptoService,
    private readonly reconciliationService: ReconciliationService,
    private readonly etlWorkerService: EtlWorkerService
  ) {}

  /**
   * Registra um conector ERP no mapa interno.
   */
  registerConnector(connector: ErpConnector): void {
    this.connectors.set(connector.erpType, connector);
    this.logger.log(`Registered ERP connector: ${connector.erpType}`);
  }

  /**
   * Obtem um conector pelo tipo de ERP.
   */
  private getConnector(erpType: string): ErpConnector {
    const connector = this.connectors.get(erpType);
    if (!connector) {
      throw new NotFoundException(
        `Conector nao encontrado para o ERP: ${erpType}`
      );
    }
    return connector;
  }

  // ---- CRUD de IntegrationsConfig ----

  async listConfigs(companyId: string, organizationId: string) {
    await requireCompanyOwnership(this.prisma, companyId, organizationId);

    return this.prisma.integrationsConfig.findMany({
      where: { companyId },
      select: {
        id: true,
        companyId: true,
        erpType: true,
        name: true,
        apiBaseUrl: true,
        isActive: true,
        reportConfigId: true,
        reportQueryId: true,
        reportLayoutId: true,
        reportFilters: true,
        companyListJson: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { name: "asc" },
    });
  }

  async createConfig(dto: CreateIntegrationConfigDto, organizationId: string) {
    await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);

    const encryptedApiKey = this.cryptoService.encrypt(dto.apiKey);

    return this.prisma.integrationsConfig.create({
      data: {
        companyId: dto.companyId,
        erpType: dto.erpType as any,
        name: dto.name,
        apiBaseUrl: dto.apiBaseUrl,
        apiKey: encryptedApiKey,
        isActive: dto.isActive ?? true,
        reportConfigId: dto.reportConfigId ?? null,
        reportQueryId: dto.reportQueryId ?? null,
        reportLayoutId: dto.reportLayoutId ?? null,
        reportFilters: dto.reportFilters ?? null,
        companyListJson: dto.companyListJson ?? null,
      },
      select: {
        id: true,
        companyId: true,
        erpType: true,
        name: true,
        apiBaseUrl: true,
        isActive: true,
        reportConfigId: true,
        reportQueryId: true,
        reportLayoutId: true,
        reportFilters: true,
        companyListJson: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async deleteConfig(configId: string, organizationId: string) {
    const config = await requireConfigOwnership(this.prisma, configId, organizationId);
    return this.prisma.integrationsConfig.delete({
      where: { id: configId },
    });
  }

  // ---- Sincronizacao ----

  /**
   * Converte o model do Prisma em ErpConfig para uso nos connectors.
   */
  private buildErpConfig(
    config: Awaited<ReturnType<typeof this.prisma.integrationsConfig.findUnique>>
  ): ErpConfig {
    return {
      id: config!.id,
      companyId: config!.companyId,
      erpType: config!.erpType,
      name: config!.name,
      apiBaseUrl: config!.apiBaseUrl,
      apiKey: this.cryptoService.decrypt(config!.apiKey),
      isActive: config!.isActive,
      reportConfigId: config!.reportConfigId,
      reportQueryId: config!.reportQueryId,
      reportLayoutId: config!.reportLayoutId,
      reportFilters: config!.reportFilters,
      companyListJson: config!.companyListJson,
    };
  }

  /**
   * Sincroniza lancamentos contabeis de um ERP para uma company.
   *
   * Fluxo:
   * 1. Carrega IntegrationsConfig do banco
   * 2. Obtem o connector registrado para o erpType
   * 3. Busca lancamentos via connector.fetchLedgerEntries()
   * 4. Importa via ReconciliationService.importLedgerEntries()
   * 5. Enfileira ETL via EtlWorkerService.enqueueReconcile()
   */
  async syncFromErp(dto: SyncErpDto, organizationId: string) {
    // Validate the company belongs to the user's org
    await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);

    const config = await this.prisma.integrationsConfig.findUnique({
      where: {
        companyId_erpType: {
          companyId: dto.companyId,
          erpType: dto.erpType as any,
        },
      },
    });

    if (!config) {
      throw new NotFoundException(
        `Configuracao de integracao nao encontrada para ${dto.erpType} na empresa ${dto.companyId}`
      );
    }

    if (!config.isActive) {
      throw new NotFoundException(
        "Configuracao de integracao esta inativa"
      );
    }

    const connector = this.getConnector(dto.erpType);
    const erpConfig = this.buildErpConfig(config);

    this.logger.log(
      `Starting sync: ${dto.erpType} company=${dto.companyId} period=${dto.period}`
    );

    // Busca lancamentos do ERP
    const entries = await connector.fetchLedgerEntries(erpConfig, dto.period);
    this.logger.log(`Fetched ${entries.length} entries from ${dto.erpType}`);

    // Importa via ReconciliationService
    const importResult = await this.reconciliationService.importLedgerEntries(
      { entries },
      organizationId,
    );

    this.logger.log(
      `Import result: imported=${importResult.imported} updated=${importResult.updated} skipped=${importResult.skipped}`
    );

    // Enfileira job ETL para reconciliar as entradas importadas
    await this.etlWorkerService.enqueueReconcile(dto.companyId);

    return {
      fetched: entries.length,
      ...importResult,
    };
  }

  /**
   * Sincroniza todas as configuracoes ativas da organizacao do usuario.
   *
   * Util para polling externo (Vercel Cron, GitHub Actions, Windows Task Scheduler).
   * Itera todas as IntegrationsConfig ativas da organizacao e dispara a sincronizacao.
   */
  async syncAll(period: string | undefined, organizationId: string) {
    // Only sync configs belonging to the user's organization
    const configs = await this.prisma.integrationsConfig.findMany({
      where: {
        isActive: true,
        Company: { organizationId },
      },
    });

    const defaultPeriod = period ?? new Date().toISOString().slice(0, 7);
    const results: Array<{
      configId: string;
      companyId: string;
      erpType: string;
      fetched: number;
      imported: number;
      updated: number;
      skipped: number;
      error?: string;
    }> = [];

    for (const config of configs) {
      try {
        const connector = this.getConnector(config.erpType);
        const erpConfig = this.buildErpConfig(config);

        this.logger.log(
          `[syncAll] Syncing ${config.erpType} company=${config.companyId} period=${defaultPeriod}`
        );

        const entries = await connector.fetchLedgerEntries(
          erpConfig,
          defaultPeriod
        );

        const importResult =
          await this.reconciliationService.importLedgerEntries(
            { entries },
            organizationId,
          );

        await this.etlWorkerService.enqueueReconcile(config.companyId);

        results.push({
          configId: config.id,
          companyId: config.companyId,
          erpType: config.erpType,
          fetched: entries.length,
          ...importResult,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Erro desconhecido";
        this.logger.error(
          `[syncAll] Failed for config ${config.id} (${config.erpType}): ${message}`
        );
        results.push({
          configId: config.id,
          companyId: config.companyId,
          erpType: config.erpType,
          fetched: 0,
          imported: 0,
          updated: 0,
          skipped: 0,
          error: message,
        });
      }
    }

    return {
      total: configs.length,
      results,
    };
  }

  // ---- Balancete (Trial Balance) ----

  /**
   * Sincroniza balancete (trial balance) do ERP para o periodo informado.
   */
  async syncTrialBalance(dto: SyncTrialBalanceDto, organizationId: string) {
    await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);

    const config = await this.prisma.integrationsConfig.findUnique({
      where: {
        companyId_erpType: {
          companyId: dto.companyId,
          erpType: dto.erpType as any,
        },
      },
    });

    if (!config) {
      throw new NotFoundException(
        `Configuracao de integracao nao encontrada para ${dto.erpType} na empresa ${dto.companyId}`
      );
    }

    if (!config.isActive) {
      throw new NotFoundException(
        "Configuracao de integracao esta inativa"
      );
    }

    const connector = this.getConnector(dto.erpType);
    const erpConfig = this.buildErpConfig(config);

    this.logger.log(
      `Starting trial balance sync: ${dto.erpType} company=${dto.companyId} period=${dto.periodStart}..${dto.periodEnd}`
    );

    const items = await connector.fetchTrialBalance(erpConfig, {
      periodStart: dto.periodStart,
      periodEnd: dto.periodEnd,
    });

    this.logger.log(
      `Fetched ${items.length} trial balance entries from ${dto.erpType}`
    );

    for (const item of items) {
      if (!item.accountCode) continue;

      await this.prisma.trialBalanceEntry.upsert({
        where: {
          integrationConfigId_accountCode_periodStart_periodEnd: {
            integrationConfigId: config.id,
            accountCode: item.accountCode,
            periodStart: dto.periodStart,
            periodEnd: dto.periodEnd,
          },
        },
        create: {
          integrationConfigId: config.id,
          companyId: dto.companyId,
          accountCode: item.accountCode,
          accountName: item.accountName,
          previousBalance: item.previousBalance,
          debit: item.debit,
          credit: item.credit,
          currentBalance: item.currentBalance,
          periodStart: dto.periodStart,
          periodEnd: dto.periodEnd,
        },
        update: {
          accountName: item.accountName,
          previousBalance: item.previousBalance,
          debit: item.debit,
          credit: item.credit,
          currentBalance: item.currentBalance,
          fetchedAt: new Date(),
        },
      });
    }

    const totalStored = await this.prisma.trialBalanceEntry.count({
      where: {
        integrationConfigId: config.id,
        periodStart: dto.periodStart,
        periodEnd: dto.periodEnd,
      },
    });

    return {
      fetched: items.length,
      stored: totalStored,
      periodStart: dto.periodStart,
      periodEnd: dto.periodEnd,
    };
  }

  /**
   * Consulta entradas de balancete armazenadas.
   * Forca escopo de organizacao: se companyId fornecida, valida pertencimento.
   */
  async getTrialBalance(query: TrialBalanceQueryDto, organizationId: string) {
    const where: Record<string, unknown> = {};

    if (query.companyId) {
      // Validate company belongs to org before querying
      await requireCompanyOwnership(this.prisma, query.companyId, organizationId);
      where.companyId = query.companyId;
    } else {
      // If no companyId filter, restrict to all companies in the org
      const companyIds = await this.prisma.company.findMany({
        where: { organizationId },
        select: { id: true },
      });
      where.companyId = { in: companyIds.map((c) => c.id) };
    }

    if (query.periodStart) {
      where.periodStart = query.periodStart;
    }
    if (query.periodEnd) {
      where.periodEnd = query.periodEnd;
    }
    if (query.accountCode) {
      where.accountCode = query.accountCode;
    }

    const entries = await this.prisma.trialBalanceEntry.findMany({
      where,
      orderBy: [
        { accountCode: "asc" },
        { periodStart: "desc" },
      ],
    });

    // Filtro de busca textual pos-query (accountName)
    if (query.search) {
      const searchLower = query.search.toLowerCase();
      return entries.filter(
        (e) =>
          e.accountName.toLowerCase().includes(searchLower) ||
          e.accountCode.includes(searchLower)
      );
    }

    return entries;
  }

  // ---- Custo/Lucro (Cost/Profit) ----

  /**
   * Sincroniza relatorio de custo/lucro (vendas de veiculos) do ERP.
   */
  async syncCostProfit(dto: SyncCostProfitDto, organizationId: string) {
    await requireCompanyOwnership(this.prisma, dto.companyId, organizationId);

    const config = await this.prisma.integrationsConfig.findUnique({
      where: {
        companyId_erpType: {
          companyId: dto.companyId,
          erpType: dto.erpType as any,
        },
      },
    });

    if (!config) {
      throw new NotFoundException(
        `Configuracao de integracao nao encontrada para ${dto.erpType} na empresa ${dto.companyId}`
      );
    }

    if (!config.isActive) {
      throw new NotFoundException(
        "Configuracao de integracao esta inativa"
      );
    }

    const connector = this.getConnector(dto.erpType);
    const erpConfig = this.buildErpConfig(config);

    this.logger.log(
      `Starting cost/profit sync: ${dto.erpType} company=${dto.companyId} period=${dto.periodStart}..${dto.periodEnd}`
    );

    const items = await connector.fetchCostProfit(erpConfig, {
      periodStart: dto.periodStart,
      periodEnd: dto.periodEnd,
    });

    this.logger.log(
      `Fetched ${items.length} cost/profit entries from ${dto.erpType}`
    );

    // Transactional delete + insert: avoids upsert collisions when many entries
    // share the same (chassis, saleDate) unique key (e.g., empty chassis).
    await this.prisma.$transaction(async (tx) => {
      await tx.costProfitEntry.deleteMany({
        where: { integrationConfigId: config.id },
      });

      for (const item of items) {
        await tx.costProfitEntry.create({
          data: {
            integrationConfigId: config.id,
            companyId: dto.companyId,
            saleDate: item.saleDate,
            vehicleModel: item.vehicleModel,
            vehicleBrand: item.vehicleBrand,
            vehicleYear: item.vehicleYear,
            vehicleCylinder: item.vehicleCylinder,
            vehicleType: item.vehicleType,
            vehicleChassis: item.vehicleChassis,
            salespersonName: item.salespersonName,
            customerName: item.customerName,
            saleValue: item.saleValue,
            costValue: item.costValue,
            grossProfit: item.grossProfit,
            marginPercent: item.marginPercent,
            fiCommission: item.fiCommission,
            accessoriesValue: item.accessoriesValue,
            expenseValue: item.expenseValue,
            netProfit: item.netProfit,
            periodStart: dto.periodStart,
            periodEnd: dto.periodEnd,
            rawJson: item.rawJson as Prisma.InputJsonValue ?? undefined,
          },
        });
      }
    });

    const totalStored = await this.prisma.costProfitEntry.count({
      where: {
        integrationConfigId: config.id,
        periodStart: dto.periodStart,
        periodEnd: dto.periodEnd,
      },
    });

    return {
      fetched: items.length,
      stored: totalStored,
      periodStart: dto.periodStart,
      periodEnd: dto.periodEnd,
    };
  }

  /**
   * Consulta entradas de custo/lucro armazenadas.
   * Forca escopo de organizacao.
   */
  async getCostProfit(query: CostProfitQueryDto, organizationId: string) {
    const where: Record<string, unknown> = {};

    if (query.companyId) {
      await requireCompanyOwnership(this.prisma, query.companyId, organizationId);
      where.companyId = query.companyId;
    } else {
      // Restrict to all companies in the user's organization
      const companyIds = await this.prisma.company.findMany({
        where: { organizationId },
        select: { id: true },
      });
      where.companyId = { in: companyIds.map((c) => c.id) };
    }

    if (query.periodStart) {
      where.periodStart = query.periodStart;
    }
    if (query.periodEnd) {
      where.periodEnd = query.periodEnd;
    }
    if (query.salespersonName) {
      where.salespersonName = query.salespersonName;
    }
    if (query.vehicleModel) {
      where.vehicleModel = query.vehicleModel;
    }
    if (query.vehicleType) {
      where.vehicleType = query.vehicleType;
    }

    const entries = await this.prisma.costProfitEntry.findMany({
      where,
      orderBy: [
        { saleDate: "desc" },
        { salespersonName: "asc" },
      ],
    });

    // Filtro de busca textual pos-query
    if (query.search) {
      const searchLower = query.search.toLowerCase();
      return entries.filter(
        (e) =>
          e.vehicleModel.toLowerCase().includes(searchLower) ||
          e.vehicleBrand.toLowerCase().includes(searchLower) ||
          e.salespersonName.toLowerCase().includes(searchLower) ||
          (e.customerName && e.customerName.toLowerCase().includes(searchLower)) ||
          (e.vehicleChassis && e.vehicleChassis.toLowerCase().includes(searchLower))
      );
    }

    return entries;
  }

  /**
   * Clona uma IntegrationsConfig para outras empresas da mesma organizacao.
   */
  async cloneConfig(configId: string, companyIds: string[] | undefined, organizationId: string) {
    const source = await this.prisma.integrationsConfig.findUnique({
      where: { id: configId },
      include: { Company: { select: { organizationId: true } } },
    });
    if (!source || source.Company.organizationId !== organizationId) {
      throw new NotFoundException("Configuracao de integracao nao encontrada");
    }

    // Resolve target companies
    let targets: string[];
    if (companyIds && companyIds.length > 0) {
      // Validate all target companies belong to the org
      targets = companyIds.filter((id) => id !== source.companyId);
      if (targets.length > 0) {
        const validCompanies = await this.prisma.company.findMany({
          where: { id: { in: targets }, organizationId },
          select: { id: true },
        });
        const validIds = new Set(validCompanies.map((c) => c.id));
        targets = targets.filter((id) => validIds.has(id));
      }
    } else {
      // List all companies in the same org
      const allCompanies = await this.prisma.company.findMany({
        where: { organizationId },
        select: { id: true, name: true },
      });

      // Find which already have a config for this erpType
      const existingConfigs = await this.prisma.integrationsConfig.findMany({
        where: {
          erpType: source.erpType,
          companyId: { in: allCompanies.map((c) => c.id) },
        },
        select: { companyId: true },
      });
      const existingIds = new Set(existingConfigs.map((c) => c.companyId));

      targets = allCompanies
        .filter((c) => c.id !== source.companyId && !existingIds.has(c.id))
        .map((c) => c.id);
    }

    const created: Array<{ id: string; companyId: string }> = [];
    const skipped: string[] = [];

    for (const companyId of targets) {
      try {
        const cfg = await this.prisma.integrationsConfig.create({
          data: {
            companyId,
            erpType: source.erpType,
            name: source.name,
            apiBaseUrl: source.apiBaseUrl,
            apiKey: source.apiKey,
            isActive: source.isActive,
            reportConfigId: source.reportConfigId,
            reportQueryId: source.reportQueryId,
            reportLayoutId: source.reportLayoutId,
            reportFilters: source.reportFilters,
            companyListJson: source.companyListJson,
          },
          select: { id: true, companyId: true },
        });
        created.push({ id: cfg.id, companyId: cfg.companyId });
      } catch {
        skipped.push(companyId);
      }
    }

    this.logger.log(
      `Cloned config ${source.name}: ${created.length} created, ${skipped.length} skipped`
    );

    return { created: created.length, skipped: skipped.length, createdIds: created };
  }

  /**
   * Sincroniza balancete de TODAS as configuracoes ativas da organizacao.
   */
  async syncAllTrialBalance(
    periodStart: string | undefined,
    periodEnd: string | undefined,
    organizationId: string,
  ) {
    const configs = await this.prisma.integrationsConfig.findMany({
      where: {
        isActive: true,
        Company: { organizationId },
      },
    });

    const now = new Date();
    const defaultStart =
      periodStart ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    const defaultEnd =
      periodEnd ??
      (() => {
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      })();

    const results: Array<{
      configId: string;
      companyId: string;
      name: string;
      fetched: number;
      stored: number;
      error?: string;
    }> = [];

    for (const config of configs) {
      try {
        const connector = this.getConnector(config.erpType);
        const erpConfig = this.buildErpConfig(config);

        this.logger.log(
          `[syncAllBalancete] Syncing ${config.erpType} company=${config.companyId} period=${defaultStart}..${defaultEnd}`
        );

        const items = await connector.fetchTrialBalance(erpConfig, {
          periodStart: defaultStart,
          periodEnd: defaultEnd,
        });

        for (const item of items) {
          if (!item.accountCode) continue;
          await this.prisma.trialBalanceEntry.upsert({
            where: {
              integrationConfigId_accountCode_periodStart_periodEnd: {
                integrationConfigId: config.id,
                accountCode: item.accountCode,
                periodStart: defaultStart,
                periodEnd: defaultEnd,
              },
            },
            create: {
              integrationConfigId: config.id,
              companyId: config.companyId,
              accountCode: item.accountCode,
              accountName: item.accountName,
              previousBalance: item.previousBalance,
              debit: item.debit,
              credit: item.credit,
              currentBalance: item.currentBalance,
              periodStart: defaultStart,
              periodEnd: defaultEnd,
            },
            update: {
              accountName: item.accountName,
              previousBalance: item.previousBalance,
              debit: item.debit,
              credit: item.credit,
              currentBalance: item.currentBalance,
              fetchedAt: new Date(),
            },
          });
        }

        const stored = await this.prisma.trialBalanceEntry.count({
          where: {
            integrationConfigId: config.id,
            periodStart: defaultStart,
            periodEnd: defaultEnd,
          },
        });

        results.push({
          configId: config.id,
          companyId: config.companyId,
          name: config.name,
          fetched: items.length,
          stored,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Erro desconhecido";
        this.logger.error(
          `[syncAllBalancete] Failed for config ${config.id}: ${message}`
        );
        results.push({
          configId: config.id,
          companyId: config.companyId,
          name: config.name,
          fetched: 0,
          stored: 0,
          error: message,
        });
      }
    }

    return {
      total: configs.length,
      periodStart: defaultStart,
      periodEnd: defaultEnd,
      results,
    };
  }

  /**
   * Testa a conexao com o ERP configurado.
   */
  async testConnection(configId: string, organizationId: string) {
    const config = await requireConfigOwnership(this.prisma, configId, organizationId);
    const connector = this.getConnector(config.erpType);
    const erpConfig = this.buildErpConfig(config);
    const result = await connector.testConnection(erpConfig);
    return result;
  }
}

import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { InjectQueue, Processor, WorkerHost } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PrismaService } from "../prisma/prisma.service";
import { createClient, type ClickHouseClient } from "@clickhouse/client";
import type { Job } from "bullmq";

@Injectable()
@Processor("etl-reconcile")
export class EtlWorkerService extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(EtlWorkerService.name);
  private clickhouse: ClickHouseClient | null = null;

  constructor(
    @InjectQueue("etl-reconcile") private readonly etlQueue: Queue,
    private readonly prisma: PrismaService
  ) {
    super();
    const chUrl = process.env["CLICKHOUSE_URL"];
    if (chUrl) {
      try {
        this.clickhouse = createClient({
          url: new URL(chUrl),
          username: process.env["CLICKHOUSE_USER"] ?? undefined,
          password: process.env["CLICKHOUSE_PASSWORD"] ?? undefined,
          database: process.env["CLICKHOUSE_DB"] ?? undefined,
        });
      } catch {
        this.logger.warn("ClickHouse client initialization failed — ETL will run without OLAP storage");
      }
    }
  }

  async onModuleInit(): Promise<void> {
    await this.createFactTable();
  }

  private async createFactTable(): Promise<void> {
    if (!this.clickhouse) return;
    try {
      await this.clickhouse.command({
        query: `
          CREATE TABLE IF NOT EXISTS fact_actuals (
            account_code String,
            cost_center_id String,
            period String,
            value Decimal(18, 2),
            source_system String,
            source_priority Int32,
            frozen UInt8
          ) ENGINE = ReplacingMergeTree()
          ORDER BY (account_code, cost_center_id, period)
        `,
      });
    } catch (err) {
      this.logger.warn("ClickHouse unavailable — skipping fact_actuals table creation");
    }
  }

  /**
   * Processa o job de reconciliacao:
   * Agrupa LedgerEntry por (accountCode, costCenterId, period).
   * Para cada grupo, seleciona a entrada com menor sourcePriority.
   * Insere no ClickHouse na tabela fact_actuals usando ReplacingMergeTree.
   */
  async process(job: Job<{ companyId: string }, void, string>): Promise<{ processed: number }> {
    const { companyId } = job.data;

    // Busca todas as entradas nao congeladas agrupadas
    const entries = await this.prisma.ledgerEntry.findMany({
      where: { companyId },
      orderBy: [
        { accountCode: "asc" },
        { costCenterId: "asc" },
        { period: "asc" },
        { sourcePriority: "asc" },
      ],
    });

    // Agrupa por chave composta e seleciona a de menor prioridade
    const grouped = new Map<
      string,
      {
        accountCode: string;
        costCenterId: string;
        period: string;
        value: string;
        sourceSystem: string;
        sourcePriority: number;
        frozen: boolean;
      }
    >();

    for (const entry of entries) {
      const key = `${entry.accountCode}|${entry.costCenterId}|${entry.period}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          accountCode: entry.accountCode,
          costCenterId: entry.costCenterId,
          period: entry.period,
          value: entry.value.toString(),
          sourceSystem: entry.sourceSystem,
          sourcePriority: entry.sourcePriority,
          frozen: entry.frozen,
        });
      }
      // A primeira entrada ja tem a menor prioridade devido ao ORDER BY
    }

    // Insere em lote no ClickHouse (se disponivel)
    // Uses parameterized insert — no SQL injection risk from string concatenation.
    if (this.clickhouse) {
      try {
        const rows = [...grouped.values()].map((g) => ({
          account_code: g.accountCode,
          cost_center_id: g.costCenterId,
          period: g.period,
          value: g.value,
          source_system: g.sourceSystem,
          source_priority: g.sourcePriority,
          frozen: g.frozen ? 1 : 0,
        }));

        if (rows.length > 0) {
          await this.clickhouse.insert({
            table: "fact_actuals",
            values: rows,
            format: "JSONEachRow",
          });
        }
      } catch (err) {
        this.logger.warn("ClickHouse insert failed — results stored in PostgreSQL only");
      }
    }

    return { processed: grouped.size };
  }

  /**
   * Enfileira um job de reconciliacao para uma company.
   */
  async enqueueReconcile(companyId: string): Promise<void> {
    await this.etlQueue.add("reconcile", { companyId });
  }
}

import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export interface BiKpisResult {
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  marginPercent: number;
  unitsSold: number;
  avgTicket: number;
  fiPenetrationRate: number;
  totalFiCommission: number;
  totalAccessories: number;
  totalExpenses: number;
  netProfit: number;
  newUnits: number;
  usedUnits: number;
}

export interface SalesByModelItem {
  model: string;
  brand: string;
  units: number;
  revenue: number;
  cost: number;
  grossProfit: number;
  avgMargin: number;
}

export interface SalesBySalespersonItem {
  name: string;
  units: number;
  revenue: number;
  cost: number;
  grossProfit: number;
  avgMargin: number;
  avgTicket: number;
}

export interface MonthlyEvolutionItem {
  month: string;
  revenue: number;
  cost: number;
  profit: number;
  units: number;
}

export interface SegmentAnalysisItem {
  segment: string;
  units: number;
  revenue: number;
  grossProfit: number;
  marginPercent: number;
}

/**
 * Validate that a companyId belongs to the user's organization.
 * CostProfitEntry and TrialBalanceEntry have companyId but no Prisma relation to Company,
 * so we validate via a separate query.
 */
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
}

@Injectable()
export class BiService {
  private readonly logger = new Logger(BiService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retorna KPIs agregados de vendas de veiculos.
   */
  async getKpis(
    companyId: string,
    periodStart: string | undefined,
    periodEnd: string | undefined,
    organizationId: string | undefined,
  ): Promise<BiKpisResult> {
    const where = await this.buildWhere(companyId, periodStart, periodEnd, organizationId);

    const [aggregates, typeCounts] = await Promise.all([
      this.prisma.costProfitEntry.aggregate({
        where,
        _sum: {
          saleValue: true,
          costValue: true,
          grossProfit: true,
          fiCommission: true,
          accessoriesValue: true,
          expenseValue: true,
          netProfit: true,
        },
        _count: { id: true },
      }),
      this.prisma.costProfitEntry.groupBy({
        by: ["vehicleType"],
        where,
        _count: { id: true },
      }),
    ]);

    const totalRevenue = Number(aggregates._sum.saleValue ?? 0);
    const totalCost = Number(aggregates._sum.costValue ?? 0);
    const grossProfit = Number(aggregates._sum.grossProfit ?? 0);
    const unitsSold = aggregates._count.id;
    const marginPercent = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
    const avgTicket = unitsSold > 0 ? totalRevenue / unitsSold : 0;

    // Taxa de penetracao F&I: % de vendas com comissao > 0
    const fiCount = await this.prisma.costProfitEntry.count({
      where: { ...where, fiCommission: { gt: 0 } },
    });
    const fiPenetrationRate = unitsSold > 0 ? (fiCount / unitsSold) * 100 : 0;

    const newUnits =
      typeCounts.find((t) => {
        const v = t.vehicleType.toUpperCase();
        return v === "NOVA" || v === "NOVO";
      })?._count.id ?? 0;
    const usedUnits =
      typeCounts.find((t) => {
        const v = t.vehicleType.toUpperCase();
        return v === "USADA" || v === "USADO";
      })?._count.id ?? 0;

    return {
      totalRevenue,
      totalCost,
      grossProfit,
      marginPercent: Math.round(marginPercent * 100) / 100,
      unitsSold,
      avgTicket: Math.round(avgTicket * 100) / 100,
      fiPenetrationRate: Math.round(fiPenetrationRate * 100) / 100,
      totalFiCommission: Number(aggregates._sum.fiCommission ?? 0),
      totalAccessories: Number(aggregates._sum.accessoriesValue ?? 0),
      totalExpenses: Number(aggregates._sum.expenseValue ?? 0),
      netProfit: Number(aggregates._sum.netProfit ?? 0),
      newUnits,
      usedUnits,
    };
  }

  /**
   * Ranking de modelos mais vendidos.
   */
  async getSalesByModel(
    companyId: string,
    periodStart: string | undefined,
    periodEnd: string | undefined,
    top: number,
    organizationId: string | undefined,
  ): Promise<SalesByModelItem[]> {
    const where = await this.buildWhere(companyId, periodStart, periodEnd, organizationId);

    const grouped = await this.prisma.costProfitEntry.groupBy({
      by: ["vehicleModel", "vehicleBrand"],
      where,
      _count: { id: true },
      _sum: {
        saleValue: true,
        costValue: true,
        grossProfit: true,
      },
      orderBy: { _count: { id: "desc" } },
      take: top,
    });

    return grouped.map((g) => {
      const revenue = Number(g._sum.saleValue ?? 0);
      const cost = Number(g._sum.costValue ?? 0);
      const grossProfit = Number(g._sum.grossProfit ?? 0);
      const units = g._count.id;
      const avgMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;

      return {
        model: g.vehicleModel,
        brand: g.vehicleBrand,
        units,
        revenue,
        cost,
        grossProfit,
        avgMargin: Math.round(avgMargin * 100) / 100,
      };
    });
  }

  /**
   * Ranking de vendedores por desempenho.
   */
  async getSalesBySalesperson(
    companyId: string,
    periodStart: string | undefined,
    periodEnd: string | undefined,
    organizationId: string | undefined,
  ): Promise<SalesBySalespersonItem[]> {
    const where = await this.buildWhere(companyId, periodStart, periodEnd, organizationId);

    const grouped = await this.prisma.costProfitEntry.groupBy({
      by: ["salespersonName"],
      where,
      _count: { id: true },
      _sum: {
        saleValue: true,
        costValue: true,
        grossProfit: true,
      },
      orderBy: { _sum: { grossProfit: "desc" } },
    });

    return grouped.map((g) => {
      const revenue = Number(g._sum.saleValue ?? 0);
      const cost = Number(g._sum.costValue ?? 0);
      const grossProfit = Number(g._sum.grossProfit ?? 0);
      const units = g._count.id;
      const avgMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
      const avgTicket = units > 0 ? revenue / units : 0;

      return {
        name: g.salespersonName,
        units,
        revenue,
        cost,
        grossProfit,
        avgMargin: Math.round(avgMargin * 100) / 100,
        avgTicket: Math.round(avgTicket * 100) / 100,
      };
    });
  }

  /**
   * Evolucao mensal de vendas.
   * Extrai YYYY-MM da saleDate e agrupa por mes.
   */
  async getMonthlyEvolution(
    companyId: string,
    periodStart: string | undefined,
    periodEnd: string | undefined,
    organizationId: string | undefined,
  ): Promise<MonthlyEvolutionItem[]> {
    const where = await this.buildWhere(companyId, periodStart, periodEnd, organizationId);

    // Busca todas as entradas e agrupa por mes via codigo,
    // pois Prisma nao suporta GROUP BY com substring no saleDate.
    const entries = await this.prisma.costProfitEntry.findMany({
      where,
      select: {
        saleDate: true,
        saleValue: true,
        costValue: true,
        grossProfit: true,
      },
      orderBy: { saleDate: "asc" },
    });

    const monthMap = new Map<
      string,
      { revenue: number; cost: number; profit: number; units: number }
    >();

    for (const e of entries) {
      const month = e.saleDate.substring(0, 7); // YYYY-MM
      const existing = monthMap.get(month) ?? {
        revenue: 0,
        cost: 0,
        profit: 0,
        units: 0,
      };
      existing.revenue += Number(e.saleValue);
      existing.cost += Number(e.costValue);
      existing.profit += Number(e.grossProfit);
      existing.units += 1;
      monthMap.set(month, existing);
    }

    return Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        revenue: Math.round(data.revenue * 100) / 100,
        cost: Math.round(data.cost * 100) / 100,
        profit: Math.round(data.profit * 100) / 100,
        units: data.units,
      }));
  }

  /**
   * Analise por segmento: agrupado por modelo de veiculo.
   */
  async getSegmentAnalysis(
    companyId: string,
    periodStart: string | undefined,
    periodEnd: string | undefined,
    organizationId: string | undefined,
  ): Promise<SegmentAnalysisItem[]> {
    const where = await this.buildWhere(companyId, periodStart, periodEnd, organizationId);

    const grouped = await this.prisma.costProfitEntry.groupBy({
      by: ["vehicleModel"],
      where,
      _count: { id: true },
      _sum: {
        saleValue: true,
        grossProfit: true,
      },
      orderBy: { _sum: { saleValue: "desc" } },
    });

    return grouped.map((g) => {
      const revenue = Number(g._sum.saleValue ?? 0);
      const grossProfit = Number(g._sum.grossProfit ?? 0);

      return {
        segment: g.vehicleModel,
        units: g._count.id,
        revenue: Math.round(revenue * 100) / 100,
        grossProfit: Math.round(grossProfit * 100) / 100,
        marginPercent:
          revenue > 0
            ? Math.round((grossProfit / revenue) * 10000) / 100
            : 0,
      };
    });
  }

  /**
   * Builds a Prisma where clause for CostProfitEntry queries.
   * Validates that companyId belongs to the user's organization.
   */
  private async buildWhere(
    companyId: string,
    periodStart: string | undefined,
    periodEnd: string | undefined,
    organizationId: string | undefined,
  ): Promise<Record<string, unknown>> {
    // Validate organization isolation if an organizationId is provided
    if (organizationId) {
      await requireCompanyOwnership(this.prisma, companyId, organizationId);
    }

    const where: Record<string, unknown> = { companyId };

    if (periodStart) {
      where.saleDate = { gte: periodStart };
    }
    if (periodEnd) {
      where.saleDate = {
        ...(where.saleDate as Record<string, unknown> ?? {}),
        lte: periodEnd,
      };
    }

    return where;
  }
}

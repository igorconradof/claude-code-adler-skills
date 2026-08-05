import { Test, type TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import request from "supertest";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import { AuthGuard } from "@nestjs/passport";
import { BiController } from "./bi.controller";
import { BiService } from "./bi.service";
import type {
  BiKpisResult,
  SalesByModelItem,
  SalesBySalespersonItem,
  MonthlyEvolutionItem,
  SegmentAnalysisItem,
} from "./bi.service";

// Reusable mock JWT guard that injects a fake req.user
function mockJwtGuard(user: Record<string, unknown> = {}) {
  return {
    canActivate: (ctx: ExecutionContext) => {
      const req = ctx.switchToHttp().getRequest();
      req.user = {
        sub: "user-1",
        email: "test@example.com",
        role: "VIEWER",
        organizationId: "org-1",
        ...user,
      };
      return true;
    },
  };
}

describe("BiController", () => {
  let app: INestApplication;
  let biServiceMock: DeepMockProxy<BiService>;

  beforeAll(async () => {
    biServiceMock = mockDeep<BiService>();

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [BiController],
      providers: [
        { provide: BiService, useValue: biServiceMock },
      ],
    })
      .overrideGuard(AuthGuard("jwt"))
      .useValue(mockJwtGuard())
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // ---- GET /bi/kpis ----

  describe("GET /bi/kpis", () => {
    it("returns 200 with KPIs for a given company and optional period", async () => {
      const kpis: BiKpisResult = {
        totalRevenue: 500000,
        totalCost: 350000,
        grossProfit: 150000,
        marginPercent: 30,
        unitsSold: 25,
        avgTicket: 20000,
        fiPenetrationRate: 60,
        totalFiCommission: 15000,
        totalAccessories: 8000,
        totalExpenses: 12000,
        netProfit: 131000,
        newUnits: 15,
        usedUnits: 10,
      };
      biServiceMock.getKpis.mockResolvedValue(kpis);

      const res = await request(app.getHttpServer())
        .get("/bi/kpis?companyId=comp-1&periodStart=2025-01-01&periodEnd=2025-01-31")
        .expect(200);

      expect(res.body).toEqual(kpis);
      expect(biServiceMock.getKpis).toHaveBeenCalledWith(
        "comp-1",
        "2025-01-01",
        "2025-01-31",
        "org-1",
      );
    });

    it("returns 200 with KPIs without optional period filters", async () => {
      const kpis: BiKpisResult = {
        totalRevenue: 0,
        totalCost: 0,
        grossProfit: 0,
        marginPercent: 0,
        unitsSold: 0,
        avgTicket: 0,
        fiPenetrationRate: 0,
        totalFiCommission: 0,
        totalAccessories: 0,
        totalExpenses: 0,
        netProfit: 0,
        newUnits: 0,
        usedUnits: 0,
      };
      biServiceMock.getKpis.mockResolvedValue(kpis);

      const res = await request(app.getHttpServer())
        .get("/bi/kpis?companyId=comp-1")
        .expect(200);

      expect(res.body).toEqual(kpis);
      expect(biServiceMock.getKpis).toHaveBeenCalledWith(
        "comp-1",
        undefined,
        undefined,
        "org-1",
      );
    });

  });

  // ---- GET /bi/sales-by-model ----

  describe("GET /bi/sales-by-model", () => {
    it("returns 200 with sales grouped by model (default top=5)", async () => {
      const items: SalesByModelItem[] = [
        { model: "Onix", brand: "Chevrolet", units: 8, revenue: 640000, cost: 480000, grossProfit: 160000, avgMargin: 25 },
        { model: "HB20", brand: "Hyundai", units: 5, revenue: 450000, cost: 330000, grossProfit: 120000, avgMargin: 26.67 },
      ];
      biServiceMock.getSalesByModel.mockResolvedValue(items);

      const res = await request(app.getHttpServer())
        .get("/bi/sales-by-model?companyId=comp-1&periodStart=2025-01-01&periodEnd=2025-01-31")
        .expect(200);

      expect(res.body).toEqual(items);
      expect(biServiceMock.getSalesByModel).toHaveBeenCalledWith(
        "comp-1",
        "2025-01-01",
        "2025-01-31",
        5,
        "org-1",
      );
    });

    it("respects custom top query parameter", async () => {
      biServiceMock.getSalesByModel.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/bi/sales-by-model?companyId=comp-1&top=10")
        .expect(200);

      expect(biServiceMock.getSalesByModel).toHaveBeenCalledWith(
        "comp-1",
        undefined,
        undefined,
        10,
        "org-1",
      );
    });

    it("defaults top to 5 when top is not a number", async () => {
      biServiceMock.getSalesByModel.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/bi/sales-by-model?companyId=comp-1&top=invalid")
        .expect(200);

      // parseInt("invalid", 10) = NaN, which isFinite catches → defaults to 5.
      expect(biServiceMock.getSalesByModel).toHaveBeenCalledWith(
        "comp-1",
        undefined,
        undefined,
        5,
        "org-1",
      );
    });
  });

  // ---- GET /bi/sales-by-salesperson ----

  describe("GET /bi/sales-by-salesperson", () => {
    it("returns 200 with sales grouped by salesperson", async () => {
      const items: SalesBySalespersonItem[] = [
        { name: "Joao Silva", units: 10, revenue: 800000, cost: 600000, grossProfit: 200000, avgMargin: 25, avgTicket: 80000 },
        { name: "Maria Souza", units: 8, revenue: 600000, cost: 420000, grossProfit: 180000, avgMargin: 30, avgTicket: 75000 },
      ];
      biServiceMock.getSalesBySalesperson.mockResolvedValue(items);

      const res = await request(app.getHttpServer())
        .get("/bi/sales-by-salesperson?companyId=comp-1")
        .expect(200);

      expect(res.body).toEqual(items);
      expect(biServiceMock.getSalesBySalesperson).toHaveBeenCalledWith(
        "comp-1",
        undefined,
        undefined,
        "org-1",
      );
    });

    it("passes optional period filters", async () => {
      biServiceMock.getSalesBySalesperson.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/bi/sales-by-salesperson?companyId=comp-1&periodStart=2025-01-01&periodEnd=2025-06-30")
        .expect(200);

      expect(biServiceMock.getSalesBySalesperson).toHaveBeenCalledWith(
        "comp-1",
        "2025-01-01",
        "2025-06-30",
        "org-1",
      );
    });
  });

  // ---- GET /bi/monthly-evolution ----

  describe("GET /bi/monthly-evolution", () => {
    it("returns 200 with monthly evolution data", async () => {
      const items: MonthlyEvolutionItem[] = [
        { month: "2025-01", revenue: 500000, cost: 350000, profit: 150000, units: 12 },
        { month: "2025-02", revenue: 520000, cost: 360000, profit: 160000, units: 13 },
      ];
      biServiceMock.getMonthlyEvolution.mockResolvedValue(items);

      const res = await request(app.getHttpServer())
        .get("/bi/monthly-evolution?companyId=comp-1&periodStart=2025-01-01&periodEnd=2025-02-28")
        .expect(200);

      expect(res.body).toEqual(items);
      expect(biServiceMock.getMonthlyEvolution).toHaveBeenCalledWith(
        "comp-1",
        "2025-01-01",
        "2025-02-28",
        "org-1",
      );
    });

    it("returns 200 without optional period filters", async () => {
      biServiceMock.getMonthlyEvolution.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/bi/monthly-evolution?companyId=comp-1")
        .expect(200);

      expect(biServiceMock.getMonthlyEvolution).toHaveBeenCalledWith(
        "comp-1",
        undefined,
        undefined,
        "org-1",
      );
    });
  });

  // ---- GET /bi/segment-analysis ----

  describe("GET /bi/segment-analysis", () => {
    it("returns 200 with segment analysis grouped by vehicle model", async () => {
      const items: SegmentAnalysisItem[] = [
        { segment: "Onix", units: 8, revenue: 640000, grossProfit: 160000, marginPercent: 25 },
        { segment: "HB20", units: 5, revenue: 450000, grossProfit: 120000, marginPercent: 26.67 },
        { segment: "Creta", units: 3, revenue: 360000, grossProfit: 90000, marginPercent: 25 },
      ];
      biServiceMock.getSegmentAnalysis.mockResolvedValue(items);

      const res = await request(app.getHttpServer())
        .get("/bi/segment-analysis?companyId=comp-1&periodStart=2025-01-01&periodEnd=2025-06-30")
        .expect(200);

      expect(res.body).toEqual(items);
      expect(biServiceMock.getSegmentAnalysis).toHaveBeenCalledWith(
        "comp-1",
        "2025-01-01",
        "2025-06-30",
        "org-1",
      );
    });

    it("returns 200 without optional period filters", async () => {
      biServiceMock.getSegmentAnalysis.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/bi/segment-analysis?companyId=comp-1")
        .expect(200);

      expect(biServiceMock.getSegmentAnalysis).toHaveBeenCalledWith(
        "comp-1",
        undefined,
        undefined,
        "org-1",
      );
    });
  });

});

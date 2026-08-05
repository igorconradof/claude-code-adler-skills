import { Test, type TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import { AuthGuard } from "@nestjs/passport";
import type { ExecutionContext } from "@nestjs/common";
import { type CallHandler } from "@nestjs/common";
import { BudgetController } from "./budget.controller";
import { BudgetService } from "./budget.service";
import { BudgetCalculationService } from "./budget-calculation.service";
import { IdempotencyInterceptor } from "../common/idempotency/idempotency.interceptor";

// Reusable mock JWT guard that injects a fake req.user
function mockJwtGuard(user: Record<string, unknown> = {}) {
  return {
    canActivate: (ctx: ExecutionContext) => {
      const req = ctx.switchToHttp().getRequest();
      req.user = {
        sub: "user-1",
        email: "test@example.com",
        role: "ADMIN",
        organizationId: "org-1",
        ...user,
      };
      return true;
    },
  };
}

// Mock IdempotencyInterceptor that acts as pass-through (no idempotency key in e2e tests)
const mockIdempotencyInterceptor = {
  intercept: (_context: ExecutionContext, next: CallHandler) => next.handle(),
};

describe("BudgetController", () => {
  let app: INestApplication;
  let budgetServiceMock: DeepMockProxy<BudgetService>;
  let calculationServiceMock: DeepMockProxy<BudgetCalculationService>;

  beforeAll(async () => {
    budgetServiceMock = mockDeep<BudgetService>();
    calculationServiceMock = mockDeep<BudgetCalculationService>();

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [BudgetController],
      providers: [
        { provide: BudgetService, useValue: budgetServiceMock },
        { provide: BudgetCalculationService, useValue: calculationServiceMock },
      ],
    })
      .overrideGuard(AuthGuard("jwt"))
      .useValue(mockJwtGuard())
      .overrideInterceptor(IdempotencyInterceptor)
      .useValue(mockIdempotencyInterceptor)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // ---- POST /budget/cycles/:cycleId/versions ----

  describe("POST /budget/cycles/:cycleId/versions", () => {
    it("returns 201 with created version", async () => {
      const version = { id: "v-2", name: "v2", cycleId: "c-1", parentVersionId: "v-1" };
      budgetServiceMock.createDerivedVersion.mockResolvedValue(version as never);

      const res = await request(app.getHttpServer())
        .post("/budget/cycles/c-1/versions")
        .send({ parentVersionId: "v-1", name: "v2" })
        .expect(201);

      expect(res.body).toEqual(version);
      expect(budgetServiceMock.createDerivedVersion).toHaveBeenCalledWith("c-1", {
        parentVersionId: "v-1",
        name: "v2",
      }, "org-1");
    });
  });

  // ---- POST /budget/versions/:versionId/approve ----

  describe("POST /budget/versions/:versionId/approve", () => {
    it("returns 201 with approved version", async () => {
      const version = { id: "v-1", status: "APPROVED" };
      budgetServiceMock.approveVersion.mockResolvedValue(version as never);

      const res = await request(app.getHttpServer())
        .post("/budget/versions/v-1/approve")
        .send()
        .expect(201);

      expect(res.body).toEqual(version);
    });
  });

  // ---- GET /budget/versions/:versionId ----

  describe("GET /budget/versions/:versionId", () => {
    it("returns 200 with version details", async () => {
      const version = { id: "v-1", name: "v1", cycleId: "c-1", status: "DRAFT" };
      budgetServiceMock.getVersion.mockResolvedValue(version as never);

      const res = await request(app.getHttpServer())
        .get("/budget/versions/v-1")
        .expect(200);

      expect(res.body).toEqual(version);
    });
  });

  // ---- GET /budget/versions/:versionId/scenarios/:scenarioId ----

  describe("GET /budget/versions/:versionId/scenarios/:scenarioId", () => {
    it("returns 200 with calculated budget lines", async () => {
      const lines = [
        { accountCode: "4.1.1", originalAmount: "1000", adjustedAmount: "1100", appliedRules: [] },
      ];
      calculationServiceMock.getBudgetWithScenario.mockResolvedValue(lines as never);

      const res = await request(app.getHttpServer())
        .get("/budget/versions/v-1/scenarios/s-1")
        .expect(200);

      expect(res.body).toEqual(lines);
      expect(calculationServiceMock.getBudgetWithScenario).toHaveBeenCalledWith("v-1", "s-1", "org-1");
    });
  });

  // ---- GET /budget/companies ----

  describe("GET /budget/companies", () => {
    it("returns 200 with companies for the user's organization", async () => {
      const companies = [{ id: "comp-1", name: "Acme Inc", organizationId: "org-1" }];
      budgetServiceMock.getCompanies.mockResolvedValue(companies as never);

      const res = await request(app.getHttpServer())
        .get("/budget/companies")
        .expect(200);

      expect(res.body).toEqual(companies);
      expect(budgetServiceMock.getCompanies).toHaveBeenCalledWith("org-1");
    });
  });

  // ---- GET /budget/companies/:companyId/branches ----

  describe("GET /budget/companies/:companyId/branches", () => {
    it("returns 200 with branches", async () => {
      const branches = [{ id: "b-1", name: "Matrix", companyId: "comp-1" }];
      budgetServiceMock.getBranches.mockResolvedValue(branches as never);

      const res = await request(app.getHttpServer())
        .get("/budget/companies/comp-1/branches")
        .expect(200);

      expect(res.body).toEqual(branches);
      expect(budgetServiceMock.getBranches).toHaveBeenCalledWith("comp-1", "org-1");
    });
  });

  // ---- GET /budget/companies/:companyId/cycles ----

  describe("GET /budget/companies/:companyId/cycles", () => {
    it("returns 200 with cycles", async () => {
      const cycles = [{ id: "cy-1", name: "2025", companyId: "comp-1" }];
      budgetServiceMock.getCycles.mockResolvedValue(cycles as never);

      const res = await request(app.getHttpServer())
        .get("/budget/companies/comp-1/cycles")
        .expect(200);

      expect(res.body).toEqual(cycles);
      expect(budgetServiceMock.getCycles).toHaveBeenCalledWith("comp-1", "org-1");
    });
  });

  // ---- GET /budget/cycles/:cycleId/versions ----

  describe("GET /budget/cycles/:cycleId/versions", () => {
    it("returns 200 with versions (no status filter)", async () => {
      const versions = [{ id: "v-1", name: "v1" }];
      budgetServiceMock.getVersions.mockResolvedValue(versions as never);

      const res = await request(app.getHttpServer())
        .get("/budget/cycles/c-1/versions")
        .expect(200);

      expect(res.body).toEqual(versions);
      expect(budgetServiceMock.getVersions).toHaveBeenCalledWith("c-1", undefined, "org-1");
    });

    it("passes status query parameter to service", async () => {
      budgetServiceMock.getVersions.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/budget/cycles/c-1/versions?status=APPROVED")
        .expect(200);

      expect(budgetServiceMock.getVersions).toHaveBeenCalledWith("c-1", "APPROVED", "org-1");
    });
  });

  // ---- GET /budget/versions/:versionId/scenarios ----

  describe("GET /budget/versions/:versionId/scenarios", () => {
    it("returns 200 with scenarios", async () => {
      const scenarios = [{ id: "s-1", name: "Otimista", versionId: "v-1" }];
      budgetServiceMock.getScenarios.mockResolvedValue(scenarios as never);

      const res = await request(app.getHttpServer())
        .get("/budget/versions/v-1/scenarios")
        .expect(200);

      expect(res.body).toEqual(scenarios);
    });
  });

  // ---- POST /budget/versions/:versionId/scenarios ----

  describe("POST /budget/versions/:versionId/scenarios", () => {
    it("returns 201 with created scenario", async () => {
      const scenario = { id: "s-2", name: "Pessimista", versionId: "v-1" };
      budgetServiceMock.createScenario.mockResolvedValue(scenario as never);

      const res = await request(app.getHttpServer())
        .post("/budget/versions/v-1/scenarios")
        .send({ name: "Pessimista" })
        .expect(201);

      expect(res.body).toEqual(scenario);
    });
  });

  // ---- PUT /budget/scenarios/:scenarioId ----

  describe("PUT /budget/scenarios/:scenarioId", () => {
    it("returns 200 with updated scenario", async () => {
      const scenario = { id: "s-1", name: "Updated" };
      budgetServiceMock.updateScenario.mockResolvedValue(scenario as never);

      const res = await request(app.getHttpServer())
        .put("/budget/scenarios/s-1")
        .send({ name: "Updated" })
        .expect(200);

      expect(res.body).toEqual(scenario);
    });
  });

  // ---- DELETE /budget/scenarios/:scenarioId ----

  describe("DELETE /budget/scenarios/:scenarioId", () => {
    it("returns 200 with deleted confirmation", async () => {
      budgetServiceMock.deleteScenario.mockResolvedValue({ id: "s-1" } as never);

      await request(app.getHttpServer())
        .delete("/budget/scenarios/s-1")
        .expect(200);
    });
  });

  // ---- POST /budget/scenarios/:scenarioId/rules ----

  describe("POST /budget/scenarios/:scenarioId/rules", () => {
    it("returns 201 with created delta rule", async () => {
      const rule = { id: "dr-1", scenarioId: "s-1", type: "PERCENTAGE", value: "10" };
      budgetServiceMock.createDeltaRule.mockResolvedValue(rule as never);

      const res = await request(app.getHttpServer())
        .post("/budget/scenarios/s-1/rules")
        .send({ targetAccountCode: "4.1.1", type: "PERCENTAGE", value: 10 })
        .expect(201);

      expect(res.body).toEqual(rule);
    });
  });

  // ---- PUT /budget/delta-rules/:ruleId ----

  describe("PUT /budget/delta-rules/:ruleId", () => {
    it("returns 200 with updated delta rule", async () => {
      const rule = { id: "dr-1", type: "ABSOLUTE", value: "500" };
      budgetServiceMock.updateDeltaRule.mockResolvedValue(rule as never);

      const res = await request(app.getHttpServer())
        .put("/budget/delta-rules/dr-1")
        .send({ type: "ABSOLUTE", value: 500 })
        .expect(200);

      expect(res.body).toEqual(rule);
    });
  });

  // ---- DELETE /budget/delta-rules/:ruleId ----

  describe("DELETE /budget/delta-rules/:ruleId", () => {
    it("returns 200 after deleting delta rule", async () => {
      budgetServiceMock.deleteDeltaRule.mockResolvedValue({ id: "dr-1" } as never);

      await request(app.getHttpServer())
        .delete("/budget/delta-rules/dr-1")
        .expect(200);
    });
  });

  // ---- POST /budget/versions/:versionId/lines ----

  describe("POST /budget/versions/:versionId/lines", () => {
    it("returns 201 with created budget line", async () => {
      // Prisma.Decimal serializes to string via HTTP JSON
      const line = { id: "bl-1", versionId: "v-1", accountCode: "4.1.1", amount: "1000" };
      budgetServiceMock.createBudgetLine.mockResolvedValue(line as never);

      const res = await request(app.getHttpServer())
        .post("/budget/versions/v-1/lines")
        .send({
          accountCode: "4.1.1",
          accountName: "Receita",
          costCenterId: "cc-1",
          period: "2025-01",
          type: "REVENUE",
          amount: 1000,
        })
        .expect(201);

      expect(res.body).toEqual(line);
    });
  });

  // ---- PUT /budget/lines/:lineId ----

  describe("PUT /budget/lines/:lineId", () => {
    it("returns 200 with updated budget line", async () => {
      // Prisma.Decimal serializes to string via HTTP JSON
      const line = { id: "bl-1", accountCode: "4.1.1", amount: "2000" };
      budgetServiceMock.updateBudgetLine.mockResolvedValue(line as never);

      const res = await request(app.getHttpServer())
        .put("/budget/lines/bl-1")
        .send({ amount: 2000 })
        .expect(200);

      expect(res.body).toEqual(line);
    });
  });

  // ---- DELETE /budget/lines/:lineId ----

  describe("DELETE /budget/lines/:lineId", () => {
    it("returns 200 after deleting budget line", async () => {
      budgetServiceMock.deleteBudgetLine.mockResolvedValue({ id: "bl-1" } as never);

      await request(app.getHttpServer())
        .delete("/budget/lines/bl-1")
        .expect(200);
    });
  });

  // ---- GET /budget/branches/:branchId/cost-centers ----

  describe("GET /budget/branches/:branchId/cost-centers", () => {
    it("returns 200 with cost centers", async () => {
      const ccs = [{ id: "cc-1", name: "Administrativo", branchId: "b-1" }];
      budgetServiceMock.getCostCenters.mockResolvedValue(ccs as never);

      const res = await request(app.getHttpServer())
        .get("/budget/branches/b-1/cost-centers")
        .expect(200);

      expect(res.body).toEqual(ccs);
    });
  });

  // ---- GET /budget/comparison ----

  describe("GET /budget/comparison", () => {
    it("returns 200 with comparison data", async () => {
      const comparison = [
        {
          accountCode: "4.1.1",
          accountName: "Receita",
          realized: "950",
          budgeted: "1000",
          deviationPct: -5,
        },
      ];
      budgetServiceMock.getComparison.mockResolvedValue(comparison as never);

      const res = await request(app.getHttpServer())
        .get("/budget/comparison?companyId=comp-1&period=2025-01&branchId=b-1")
        .expect(200);

      expect(res.body).toEqual(comparison);
      expect(budgetServiceMock.getComparison).toHaveBeenCalledWith(
        "comp-1",
        "2025-01",
        "b-1",
        undefined,
        undefined,
        "org-1"
      );
    });

    it("passes optional versionId and scenarioId", async () => {
      budgetServiceMock.getComparison.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get("/budget/comparison?companyId=comp-1&period=2025-01&branchId=b-1&versionId=v-2&scenarioId=s-1")
        .expect(200);

      expect(budgetServiceMock.getComparison).toHaveBeenCalledWith(
        "comp-1",
        "2025-01",
        "b-1",
        "v-2",
        "s-1",
        "org-1"
      );
    });
  });
});

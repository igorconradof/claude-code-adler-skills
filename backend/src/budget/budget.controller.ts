import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { RolesGuard, type JwtUser } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { BudgetService } from "./budget.service";
import { BudgetCalculationService } from "./budget-calculation.service";
import { CreateDerivedVersionDto } from "./dto/create-derived-version.dto";
import {
  CreateBudgetLineDto,
  UpdateBudgetLineDto,
} from "./dto/create-budget-line.dto";
import {
  CreateScenarioDto,
  UpdateScenarioDto,
} from "./dto/create-scenario.dto";
import {
  CreateDeltaRuleDto,
  UpdateDeltaRuleDto,
} from "./dto/create-delta-rule.dto";
import { IdempotencyInterceptor } from "../common/idempotency/idempotency.interceptor";

@Controller("budget")
@UseGuards(AuthGuard("jwt"), RolesGuard)
@UseInterceptors(IdempotencyInterceptor)
export class BudgetController {
  constructor(
    private readonly budgetService: BudgetService,
    private readonly calculationService: BudgetCalculationService
  ) {}

  // ---- Budget Versions ----

  @Post("cycles/:cycleId/versions")
  @Roles("ADMIN", "CONTROLLER")
  async createDerivedVersion(
    @Param("cycleId") cycleId: string,
    @Body() dto: CreateDerivedVersionDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.createDerivedVersion(cycleId, dto, user.organizationId);
  }

  @Post("versions/:versionId/approve")
  @Roles("ADMIN", "CONTROLLER")
  async approveVersion(
    @Param("versionId") versionId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.approveVersion(versionId, user.organizationId);
  }

  @Get("versions/:versionId")
  async getVersion(
    @Param("versionId") versionId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.getVersion(versionId, user.organizationId);
  }

  @Get("versions/:versionId/scenarios/:scenarioId")
  async getBudgetWithScenario(
    @Param("versionId") versionId: string,
    @Param("scenarioId") scenarioId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.calculationService.getBudgetWithScenario(versionId, scenarioId, user.organizationId);
  }

  @Get("companies")
  async getCompanies(@Req() req: Request) {
    const user = req.user as JwtUser;
    return this.budgetService.getCompanies(user.organizationId);
  }

  @Get("companies/:companyId/branches")
  async getBranches(
    @Param("companyId") companyId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.getBranches(companyId, user.organizationId);
  }

  @Get("companies/:companyId/cycles")
  async getCycles(
    @Param("companyId") companyId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.getCycles(companyId, user.organizationId);
  }

  @Get("cycles/:cycleId/versions")
  async getVersions(
    @Param("cycleId") cycleId: string,
    @Query("status") status?: string,
    @Req() req?: Request
  ) {
    const user = req!.user as JwtUser;
    return this.budgetService.getVersions(cycleId, status, user.organizationId);
  }

  @Get("versions/:versionId/scenarios")
  async getScenarios(
    @Param("versionId") versionId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.getScenarios(versionId, user.organizationId);
  }

  // ---- Scenario CRUD ----

  @Post("versions/:versionId/scenarios")
  @Roles("ADMIN", "CONTROLLER")
  async createScenario(
    @Param("versionId") versionId: string,
    @Body() dto: CreateScenarioDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.createScenario(versionId, dto, user.organizationId);
  }

  @Put("scenarios/:scenarioId")
  @Roles("ADMIN", "CONTROLLER")
  async updateScenario(
    @Param("scenarioId") scenarioId: string,
    @Body() dto: UpdateScenarioDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.updateScenario(scenarioId, dto, user.organizationId);
  }

  @Delete("scenarios/:scenarioId")
  @Roles("ADMIN", "CONTROLLER")
  async deleteScenario(
    @Param("scenarioId") scenarioId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.deleteScenario(scenarioId, user.organizationId);
  }

  // ---- DeltaRule CRUD ----

  @Post("scenarios/:scenarioId/rules")
  @Roles("ADMIN", "CONTROLLER")
  async createDeltaRule(
    @Param("scenarioId") scenarioId: string,
    @Body() dto: CreateDeltaRuleDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.createDeltaRule(scenarioId, dto, user.organizationId);
  }

  @Put("delta-rules/:ruleId")
  @Roles("ADMIN", "CONTROLLER")
  async updateDeltaRule(
    @Param("ruleId") ruleId: string,
    @Body() dto: UpdateDeltaRuleDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.updateDeltaRule(ruleId, dto, user.organizationId);
  }

  @Delete("delta-rules/:ruleId")
  @Roles("ADMIN", "CONTROLLER")
  async deleteDeltaRule(
    @Param("ruleId") ruleId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.deleteDeltaRule(ruleId, user.organizationId);
  }

  // ---- BudgetLine CRUD ----

  @Post("versions/:versionId/lines")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async createBudgetLine(
    @Param("versionId") versionId: string,
    @Body() dto: CreateBudgetLineDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.createBudgetLine(versionId, dto, user.organizationId);
  }

  @Put("lines/:lineId")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async updateBudgetLine(
    @Param("lineId") lineId: string,
    @Body() dto: UpdateBudgetLineDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.updateBudgetLine(lineId, dto, user.organizationId);
  }

  @Delete("lines/:lineId")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async deleteBudgetLine(
    @Param("lineId") lineId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.deleteBudgetLine(lineId, user.organizationId);
  }

  // ---- Cost Centers ----

  @Get("branches/:branchId/cost-centers")
  async getCostCenters(
    @Param("branchId") branchId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.budgetService.getCostCenters(branchId, user.organizationId);
  }

  // ---- Comparison ----

  @Get("comparison")
  async getComparison(
    @Query("companyId") companyId: string,
    @Query("period") period: string,
    @Query("branchId") branchId: string,
    @Query("versionId") versionId?: string,
    @Query("scenarioId") scenarioId?: string,
    @Req() req?: Request
  ) {
    const user = req!.user as JwtUser;
    return this.budgetService.getComparison(
      companyId,
      period,
      branchId,
      versionId,
      scenarioId,
      user.organizationId
    );
  }
}

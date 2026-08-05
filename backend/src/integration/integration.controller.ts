import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { RolesGuard, type JwtUser } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { IntegrationService } from "./integration.service";
import { CreateIntegrationConfigDto } from "./dto/create-integration-config.dto";
import { SyncErpDto } from "./dto/sync-erp.dto";
import { SyncTrialBalanceDto } from "./dto/sync-trial-balance.dto";
import { TrialBalanceQueryDto } from "./dto/trial-balance-query.dto";
import { SyncCostProfitDto } from "./dto/sync-cost-profit.dto";
import { CostProfitQueryDto } from "./dto/cost-profit-query.dto";
import { IdempotencyInterceptor } from "../common/idempotency/idempotency.interceptor";

@Controller("integration")
@UseGuards(AuthGuard("jwt"), RolesGuard)
@UseInterceptors(IdempotencyInterceptor)
@Roles("ADMIN")
export class IntegrationController {
  constructor(private readonly integrationService: IntegrationService) {}

  // ---- Configs ----

  @Get("configs")
  async listConfigs(@Query("companyId") companyId: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.listConfigs(companyId, user.organizationId);
  }

  @Post("configs")
  async createConfig(@Body() dto: CreateIntegrationConfigDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.createConfig(dto, user.organizationId);
  }

  @Delete("configs/:configId")
  async deleteConfig(@Param("configId") configId: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.deleteConfig(configId, user.organizationId);
  }

  // ---- Sync ----

  @Post("sync")
  async syncFromErp(@Body() dto: SyncErpDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.syncFromErp(dto, user.organizationId);
  }

  // ---- Balancete ----

  @Post("sync-balancete")
  async syncTrialBalance(@Body() dto: SyncTrialBalanceDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.syncTrialBalance(dto, user.organizationId);
  }

  @Get("trial-balance")
  async getTrialBalance(@Query() query: TrialBalanceQueryDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.getTrialBalance(query, user.organizationId);
  }

  // ---- Custo/Lucro ----

  @Post("sync-custo-lucro")
  async syncCostProfit(@Body() dto: SyncCostProfitDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.syncCostProfit(dto, user.organizationId);
  }

  @Get("custo-lucro")
  async getCostProfit(@Query() query: CostProfitQueryDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.getCostProfit(query, user.organizationId);
  }

  // ---- Test Connection ----

  @Post("test-connection/:configId")
  async testConnection(@Param("configId") configId: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.integrationService.testConnection(configId, user.organizationId);
  }

  // ---- Sync All (polling endpoint) ----

  @Post("sync-all")
  async syncAll(@Body("period") period?: string, @Req() req?: Request) {
    const user = req!.user as JwtUser;
    return this.integrationService.syncAll(period, user.organizationId);
  }

  // ---- Bulk / Clone ----

  @Post("configs/clone")
  async cloneConfig(
    @Body("configId") configId: string,
    @Body("companyIds") companyIds?: string[],
    @Req() req?: Request
  ) {
    const user = req!.user as JwtUser;
    return this.integrationService.cloneConfig(configId, companyIds, user.organizationId);
  }

  // ---- Sync All Balancete ----

  @Post("sync-all-balancete")
  async syncAllTrialBalance(
    @Body("periodStart") periodStart?: string,
    @Body("periodEnd") periodEnd?: string,
    @Req() req?: Request
  ) {
    const user = req!.user as JwtUser;
    return this.integrationService.syncAllTrialBalance(periodStart, periodEnd, user.organizationId);
  }
}

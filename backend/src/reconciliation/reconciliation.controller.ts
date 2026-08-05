import { Controller, Post, Get, Body, Query, UseGuards, UseInterceptors, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { RolesGuard, type JwtUser } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { ReconciliationService } from "./reconciliation.service";
import { ImportLedgerDto } from "./dto/import-ledger.dto";
import { FreezePeriodDto } from "./dto/freeze-period.dto";
import { IdempotencyInterceptor } from "../common/idempotency/idempotency.interceptor";

@Controller("reconciliation")
@UseGuards(AuthGuard("jwt"), RolesGuard)
@UseInterceptors(IdempotencyInterceptor)
export class ReconciliationController {
  constructor(private readonly reconciliationService: ReconciliationService) {}

  @Get("actual")
  async getReconciledActual(
    @Query("accountCode") accountCode: string,
    @Query("costCenterId") costCenterId: string,
    @Query("period") period: string,
    @Query("companyId") companyId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.reconciliationService.getReconciledActual(
      accountCode,
      costCenterId,
      period,
      companyId,
      user.organizationId
    );
  }

  @Post("ledger/import")
  @Roles("ADMIN", "CONTROLLER")
  async importLedger(@Body() dto: ImportLedgerDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.reconciliationService.importLedgerEntries(dto, user.organizationId);
  }

  @Post("freeze")
  @Roles("ADMIN", "CONTROLLER")
  async freezePeriod(@Body() dto: FreezePeriodDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.reconciliationService.freezePeriod(dto, user.organizationId);
  }
}

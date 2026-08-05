import { Controller, Get, Query, UseGuards, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { RolesGuard, type JwtUser } from "../auth/roles.guard";
import { BiService } from "./bi.service";

@Controller("bi")
@UseGuards(AuthGuard("jwt"), RolesGuard)
export class BiController {
  constructor(private readonly biService: BiService) {}

  @Get("kpis")
  async getKpis(
    @Query("companyId") companyId: string,
    @Query("periodStart") periodStart?: string,
    @Query("periodEnd") periodEnd?: string,
    @Req() req?: Request
  ) {
    const user = (req as Request)?.user as JwtUser | undefined;
    return this.biService.getKpis(companyId, periodStart, periodEnd, user?.organizationId);
  }

  @Get("sales-by-model")
  async getSalesByModel(
    @Query("companyId") companyId: string,
    @Query("periodStart") periodStart?: string,
    @Query("periodEnd") periodEnd?: string,
    @Query("top") top?: string,
    @Req() req?: Request
  ) {
    const user = (req as Request)?.user as JwtUser | undefined;
    const parsedTop = top ? parseInt(top, 10) : 5;
    return this.biService.getSalesByModel(
      companyId,
      periodStart,
      periodEnd,
      Number.isFinite(parsedTop) ? parsedTop : 5,
      user?.organizationId
    );
  }

  @Get("sales-by-salesperson")
  async getSalesBySalesperson(
    @Query("companyId") companyId: string,
    @Query("periodStart") periodStart?: string,
    @Query("periodEnd") periodEnd?: string,
    @Req() req?: Request
  ) {
    const user = (req as Request)?.user as JwtUser | undefined;
    return this.biService.getSalesBySalesperson(
      companyId,
      periodStart,
      periodEnd,
      user?.organizationId
    );
  }

  @Get("monthly-evolution")
  async getMonthlyEvolution(
    @Query("companyId") companyId: string,
    @Query("periodStart") periodStart?: string,
    @Query("periodEnd") periodEnd?: string,
    @Req() req?: Request
  ) {
    const user = (req as Request)?.user as JwtUser | undefined;
    return this.biService.getMonthlyEvolution(
      companyId,
      periodStart,
      periodEnd,
      user?.organizationId
    );
  }

  @Get("segment-analysis")
  async getSegmentAnalysis(
    @Query("companyId") companyId: string,
    @Query("periodStart") periodStart?: string,
    @Query("periodEnd") periodEnd?: string,
    @Req() req?: Request
  ) {
    const user = (req as Request)?.user as JwtUser | undefined;
    return this.biService.getSegmentAnalysis(
      companyId,
      periodStart,
      periodEnd,
      user?.organizationId
    );
  }
}

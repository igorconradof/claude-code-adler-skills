import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { RolesGuard, type JwtUser } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { PlanningService } from "./planning.service";
import { CreateGoalDto } from "./dto/create-goal.dto";
import { CreateIndicatorDto } from "./dto/create-indicator.dto";
import { CreateIndicatorResultDto } from "./dto/create-indicator-result.dto";

@Controller("planning")
@UseGuards(AuthGuard("jwt"), RolesGuard)
export class PlanningController {
  constructor(private readonly planningService: PlanningService) {}

  @Get("indicators")
  async getIndicators(@Req() req: Request) {
    const user = req.user as JwtUser;
    return this.planningService.getIndicators(user.organizationId);
  }

  @Get("goals")
  async getGoals(@Req() req: Request) {
    const user = req.user as JwtUser;
    return this.planningService.getGoals(user.organizationId);
  }

  @Post("goals")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async createGoal(@Body() dto: CreateGoalDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.planningService.createGoal(dto, user.organizationId);
  }

  @Get("goals/:goalId")
  async getGoal(@Param("goalId") goalId: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.planningService.getGoal(goalId, user.organizationId);
  }

  @Post("goals/:goalId/indicators")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async createIndicator(
    @Param("goalId") goalId: string,
    @Body() dto: CreateIndicatorDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.planningService.createIndicator(goalId, dto, user.organizationId);
  }

  @Get("indicators/:indicatorId")
  async getIndicator(
    @Param("indicatorId") indicatorId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.planningService.getIndicator(indicatorId, user.organizationId);
  }

  @Post("indicators/:indicatorId/results")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async createIndicatorResult(
    @Param("indicatorId") indicatorId: string,
    @Body() dto: CreateIndicatorResultDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.planningService.createIndicatorResult(indicatorId, dto, user.organizationId);
  }

  @Get("indicators/:indicatorId/status")
  async getIndicatorStatus(
    @Param("indicatorId") indicatorId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.planningService.evaluateIndicatorStatus(indicatorId, user.organizationId);
  }

  @Post("indicators/:indicatorId/auto-action-plan")
  @Roles("ADMIN", "CONTROLLER", "GERENTE")
  async autoCreateActionPlan(
    @Param("indicatorId") indicatorId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.planningService.autoCreateActionPlanIfCritical(indicatorId, user.organizationId);
  }
}

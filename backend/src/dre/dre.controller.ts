import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard, type JwtUser } from "../auth/roles.guard";
import { FormulaValidator } from "./formula-validator.service";
import { DreCalculationService } from "./dre-calculation.service";
import { ValidateFormulaDto } from "./dto/validate-formula.dto";
import { CalculateDreDto } from "./dto/calculate-dre.dto";
import { CreateDreModelDto, UpdateDreModelDto } from "./dto/dre-model.dto";
import { CreateDreLineDto, UpdateDreLineDto } from "./dto/dre-line.dto";
import { BatchCreateDreAccountLinkDto } from "./dto/dre-link.dto";
import type { AstNode } from "./formula-validator.service";
import type { DreCalculateParams } from "./dre-calculation.service";

@Controller("dre")
@UseGuards(AuthGuard("jwt"), RolesGuard)
export class DreController {
  constructor(
    private readonly formulaValidator: FormulaValidator,
    private readonly dreCalculationService: DreCalculationService
  ) {}

  // ---- Authenticated endpoints (require JWT for any role) ----

  @Get("models")
  async getModels(@Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.getDreModels(user.organizationId);
  }

  @Post("validate-formula")
  async validateFormula(@Body() dto: ValidateFormulaDto) {
    return this.formulaValidator.validateAndExtractDependencies(
      dto.ast as unknown as AstNode,
      dto.metricId,
    );
  }

  @Post("calculate")
  async calculateDre(@Body() dto: CalculateDreDto) {
    return this.dreCalculationService.calculateDre(
      dto as DreCalculateParams,
    );
  }

  // ---- Admin: DRE Model CRUD ----

  @Post("models")
  @Roles("ADMIN")
  async createModel(@Body() dto: CreateDreModelDto, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.createDreModel(dto, user.organizationId);
  }

  @Put("models/:id")
  @Roles("ADMIN")
  async updateModel(
    @Param("id") id: string,
    @Body() dto: UpdateDreModelDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.updateDreModel(id, dto, user.organizationId);
  }

  @Delete("models/:id")
  @Roles("ADMIN")
  async deleteModel(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.deleteDreModel(id, user.organizationId);
  }

  @Get("models/:id")
  @Roles("ADMIN")
  async getModelDetail(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.getDreModelDetail(id, user.organizationId);
  }

  // ---- Admin: DRE Line CRUD ----

  @Post("models/:modelId/nodes")
  @Roles("ADMIN")
  async createLine(
    @Param("modelId") modelId: string,
    @Body() dto: CreateDreLineDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.createDreLine(modelId, dto, user.organizationId);
  }

  @Put("nodes/:id")
  @Roles("ADMIN")
  async updateLine(
    @Param("id") id: string,
    @Body() dto: UpdateDreLineDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.updateDreLine(id, dto, user.organizationId);
  }

  @Delete("nodes/:id")
  @Roles("ADMIN")
  async deleteLine(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.deleteDreLine(id, user.organizationId);
  }

  // ---- Admin: DreAccountLink CRUD ----

  @Get("models/:modelId/links")
  @Roles("ADMIN")
  async getAccountLinks(@Param("modelId") modelId: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.getAccountLinks(modelId, user.organizationId);
  }

  @Post("models/:modelId/links")
  @Roles("ADMIN")
  async createAccountLinks(
    @Body() dto: BatchCreateDreAccountLinkDto,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.createAccountLinks(dto, user.organizationId);
  }

  @Delete("links/:linkId")
  @Roles("ADMIN")
  async deleteAccountLink(@Param("linkId") linkId: string, @Req() req: Request) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.deleteAccountLink(linkId, user.organizationId);
  }

  // ---- Admin: Account suggestions & mapping status ----

  @Get("models/:modelId/account-suggestions")
  @Roles("ADMIN")
  async getAccountSuggestions(
    @Param("modelId") modelId: string,
    @Query("companyId") companyId: string,
    @Query("search") search: string | undefined,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.getAccountSuggestions(
      modelId,
      companyId,
      search,
      user.organizationId,
    );
  }

  @Get("models/:modelId/mapping-status")
  @Roles("ADMIN")
  async getMappingStatus(
    @Param("modelId") modelId: string,
    @Query("companyId") companyId: string,
    @Req() req: Request
  ) {
    const user = req.user as JwtUser;
    return this.dreCalculationService.getMappingStatus(
      modelId,
      companyId,
      user.organizationId,
    );
  }
}

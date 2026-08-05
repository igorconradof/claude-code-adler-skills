import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { AdminService } from "./admin.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UpdateOrganizationDto } from "./dto/update-organization.dto";
import { CreateCompanyDto, UpdateCompanyDto } from "./dto/company.dto";
import { CreateBranchDto, UpdateBranchDto } from "./dto/branch.dto";
import { CreateCostCenterDto, UpdateCostCenterDto } from "./dto/cost-center.dto";
import { CreateCycleDto, UpdateCycleDto } from "./dto/cycle.dto";

@Controller("admin")
@UseGuards(AuthGuard("jwt"), RolesGuard)
@Roles("ADMIN")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ---- Organization ----

  @Get("organization")
  async getOrganization(@Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.getOrganization(user.organizationId);
  }

  @Put("organization")
  async updateOrganization(@Body() dto: UpdateOrganizationDto, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.updateOrganization(user.organizationId, dto);
  }

  // ---- Users ----

  @Get("users")
  async getUsers(@Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.getUsers(user.organizationId);
  }

  @Get("users/:id")
  async getUser(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.getUser(id, user.organizationId);
  }

  @Post("users")
  async createUser(@Body() dto: CreateUserDto, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.createUser(dto, user.organizationId);
  }

  @Put("users/:id")
  async updateUser(
    @Param("id") id: string,
    @Body() dto: UpdateUserDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.updateUser(id, dto, user.organizationId);
  }

  @Delete("users/:id")
  async deleteUser(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.deleteUser(id, user.organizationId);
  }

  // ---- Companies ----

  @Get("companies")
  async getCompanies(@Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.getCompanies(user.organizationId);
  }

  @Get("companies/:id")
  async getCompany(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.getCompany(id, user.organizationId);
  }

  @Post("companies")
  async createCompany(@Body() dto: CreateCompanyDto, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.createCompany(user.organizationId, dto);
  }

  @Put("companies/:id")
  async updateCompany(
    @Param("id") id: string,
    @Body() dto: UpdateCompanyDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.updateCompany(id, user.organizationId, dto);
  }

  @Delete("companies/:id")
  async deleteCompany(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.deleteCompany(id, user.organizationId);
  }

  // ---- Branches ----

  @Post("companies/:companyId/branches")
  async createBranch(
    @Param("companyId") companyId: string,
    @Body() dto: CreateBranchDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.createBranch(companyId, user.organizationId, dto);
  }

  @Put("branches/:id")
  async updateBranch(
    @Param("id") id: string,
    @Body() dto: UpdateBranchDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.updateBranch(id, user.organizationId, dto);
  }

  @Delete("branches/:id")
  async deleteBranch(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.deleteBranch(id, user.organizationId);
  }

  // ---- Cost Centers ----

  @Post("branches/:branchId/cost-centers")
  async createCostCenter(
    @Param("branchId") branchId: string,
    @Body() dto: CreateCostCenterDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.createCostCenter(branchId, user.organizationId, dto);
  }

  @Put("cost-centers/:id")
  async updateCostCenter(
    @Param("id") id: string,
    @Body() dto: UpdateCostCenterDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.updateCostCenter(id, user.organizationId, dto);
  }

  @Delete("cost-centers/:id")
  async deleteCostCenter(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.deleteCostCenter(id, user.organizationId);
  }

  // ---- Budget Cycles ----

  @Post("companies/:companyId/cycles")
  async createCycle(
    @Param("companyId") companyId: string,
    @Body() dto: CreateCycleDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.createCycle(companyId, user.organizationId, dto);
  }

  @Put("cycles/:id")
  async updateCycle(
    @Param("id") id: string,
    @Body() dto: UpdateCycleDto,
    @Req() req: Request
  ) {
    const user = req.user as { organizationId: string };
    return this.adminService.updateCycle(id, user.organizationId, dto);
  }

  @Delete("cycles/:id")
  async deleteCycle(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.adminService.deleteCycle(id, user.organizationId);
  }
}

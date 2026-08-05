import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateUserDto } from "./dto/create-user.dto";
import type { UpdateUserDto } from "./dto/update-user.dto";
import type { UpdateOrganizationDto } from "./dto/update-organization.dto";
import type { CreateCompanyDto, UpdateCompanyDto } from "./dto/company.dto";
import type { CreateBranchDto, UpdateBranchDto } from "./dto/branch.dto";
import type { CreateCostCenterDto, UpdateCostCenterDto } from "./dto/cost-center.dto";
import type { CreateCycleDto, UpdateCycleDto } from "./dto/cycle.dto";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- Users ----

  async getUsers(organizationId: string) {
    return this.prisma.user.findMany({
      where: { organizationId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getUser(userId: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, organizationId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) throw new NotFoundException("Usuario nao encontrado");
    return user;
  }

  async createUser(dto: CreateUserDto, organizationId: string) {
    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      return await this.prisma.user.create({
        data: {
          email: dto.email,
          passwordHash,
          name: dto.name,
          role: dto.role,
          organizationId,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2002"
      ) {
        throw new ConflictException("Email ja cadastrado");
      }
      throw error;
    }
  }

  async updateUser(
    userId: string,
    dto: UpdateUserDto,
    organizationId: string
  ) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, organizationId },
    });
    if (!user) throw new NotFoundException("Usuario nao encontrado");

    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data["name"] = dto.name;
    if (dto.email !== undefined) data["email"] = dto.email;
    if (dto.role !== undefined) data["role"] = dto.role;
    if (dto.password !== undefined) {
      data["passwordHash"] = await bcrypt.hash(dto.password, 12);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        updatedAt: true,
      },
    });
  }

  async deleteUser(userId: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, organizationId },
    });
    if (!user) throw new NotFoundException("Usuario nao encontrado");

    await this.prisma.user.delete({ where: { id: userId } });
    return { deleted: true };
  }

  // ---- Organization (Holding) ----

  async getOrganization(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) throw new NotFoundException("Organizacao nao encontrada");
    return org;
  }

  async updateOrganization(organizationId: string, dto: UpdateOrganizationDto) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) throw new NotFoundException("Organizacao nao encontrada");

    return this.prisma.organization.update({
      where: { id: organizationId },
      data: dto,
    });
  }

  // ---- Companies ----

  async getCompanies(organizationId: string) {
    return this.prisma.company.findMany({
      where: { organizationId },
      include: { Branch: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async getCompany(companyId: string, organizationId: string) {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, organizationId },
      include: {
        Branch: {
          include: { CostCenter: { select: { id: true, code: true, name: true } } },
        },
      },
    });
    if (!company) throw new NotFoundException("Empresa nao encontrada");
    return company;
  }

  async createCompany(organizationId: string, dto: CreateCompanyDto) {
    return this.prisma.company.create({
      data: { ...dto, organizationId },
    });
  }

  async updateCompany(
    companyId: string,
    organizationId: string,
    dto: UpdateCompanyDto
  ) {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, organizationId },
    });
    if (!company) throw new NotFoundException("Empresa nao encontrada");

    return this.prisma.company.update({
      where: { id: companyId },
      data: dto,
    });
  }

  async deleteCompany(companyId: string, organizationId: string) {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, organizationId },
    });
    if (!company) throw new NotFoundException("Empresa nao encontrada");

    await this.prisma.company.delete({ where: { id: companyId } });
    return { deleted: true };
  }

  // ---- Branches ----

  async createBranch(companyId: string, organizationId: string, dto: CreateBranchDto) {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, organizationId },
    });
    if (!company) throw new NotFoundException("Empresa nao encontrada");

    return this.prisma.branch.create({
      data: { ...dto, companyId },
    });
  }

  async updateBranch(branchId: string, organizationId: string, dto: UpdateBranchDto) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        Company: { organizationId },
      },
    });
    if (!branch) throw new NotFoundException("Filial nao encontrada");

    return this.prisma.branch.update({
      where: { id: branchId },
      data: dto,
    });
  }

  async deleteBranch(branchId: string, organizationId: string) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        Company: { organizationId },
      },
    });
    if (!branch) throw new NotFoundException("Filial nao encontrada");

    await this.prisma.branch.delete({ where: { id: branchId } });
    return { deleted: true };
  }

  // ---- Cost Centers ----

  async createCostCenter(
    branchId: string,
    organizationId: string,
    dto: CreateCostCenterDto
  ) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        Company: { organizationId },
      },
    });
    if (!branch) throw new NotFoundException("Filial nao encontrada");

    return this.prisma.costCenter.create({
      data: { ...dto, branchId },
    });
  }

  async updateCostCenter(
    costCenterId: string,
    organizationId: string,
    dto: UpdateCostCenterDto
  ) {
    const cc = await this.prisma.costCenter.findFirst({
      where: {
        id: costCenterId,
        Branch: { Company: { organizationId } },
      },
    });
    if (!cc) throw new NotFoundException("Centro de custo nao encontrado");

    return this.prisma.costCenter.update({
      where: { id: costCenterId },
      data: dto,
    });
  }

  async deleteCostCenter(costCenterId: string, organizationId: string) {
    const cc = await this.prisma.costCenter.findFirst({
      where: {
        id: costCenterId,
        Branch: { Company: { organizationId } },
      },
    });
    if (!cc) throw new NotFoundException("Centro de custo nao encontrado");

    await this.prisma.costCenter.delete({ where: { id: costCenterId } });
    return { deleted: true };
  }

  // ---- Budget Cycles ----

  async createCycle(companyId: string, organizationId: string, dto: CreateCycleDto) {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, organizationId },
    });
    if (!company) throw new NotFoundException("Empresa nao encontrada");

    return this.prisma.budgetCycle.create({
      data: {
        ...dto,
        companyId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
      },
    });
  }

  async updateCycle(cycleId: string, organizationId: string, dto: UpdateCycleDto) {
    const cycle = await this.prisma.budgetCycle.findFirst({
      where: {
        id: cycleId,
        Company: { organizationId },
      },
    });
    if (!cycle) throw new NotFoundException("Ciclo nao encontrado");

    const data: Record<string, unknown> = { ...dto };
    if (dto.startDate !== undefined) data["startDate"] = new Date(dto.startDate);
    if (dto.endDate !== undefined) data["endDate"] = new Date(dto.endDate);

    return this.prisma.budgetCycle.update({
      where: { id: cycleId },
      data,
    });
  }

  async deleteCycle(cycleId: string, organizationId: string) {
    const cycle = await this.prisma.budgetCycle.findFirst({
      where: {
        id: cycleId,
        Company: { organizationId },
      },
    });
    if (!cycle) throw new NotFoundException("Ciclo nao encontrado");

    await this.prisma.budgetCycle.delete({ where: { id: cycleId } });
    return { deleted: true };
  }
}

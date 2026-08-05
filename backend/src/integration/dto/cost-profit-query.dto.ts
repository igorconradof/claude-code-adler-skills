import { IsOptional, IsString } from "class-validator";

export class CostProfitQueryDto {
  @IsString()
  companyId!: string;

  @IsString()
  @IsOptional()
  periodStart?: string;

  @IsString()
  @IsOptional()
  periodEnd?: string;

  @IsString()
  @IsOptional()
  salespersonName?: string;

  @IsString()
  @IsOptional()
  vehicleModel?: string;

  @IsString()
  @IsOptional()
  vehicleType?: string;

  @IsString()
  @IsOptional()
  search?: string;
}

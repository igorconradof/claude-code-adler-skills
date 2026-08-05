import { IsOptional, IsString } from "class-validator";

export class TrialBalanceQueryDto {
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
  accountCode?: string;

  @IsString()
  @IsOptional()
  search?: string;
}

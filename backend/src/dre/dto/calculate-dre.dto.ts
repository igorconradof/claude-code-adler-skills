import { IsString, IsUUID, IsOptional, IsEnum, IsIn } from "class-validator";

export class CalculateDreDto {
  @IsUUID()
  modelId!: string;

  @IsString()
  period!: string;

  @IsUUID()
  companyId!: string;

  @IsUUID()
  branchId!: string;

  @IsUUID()
  @IsOptional()
  versionId?: string;

  @IsUUID()
  @IsOptional()
  scenarioId?: string;

  @IsIn(["BUDGET", "ACTUAL", "FORECAST", "TRIAL_BALANCE"])
  source!: "BUDGET" | "ACTUAL" | "FORECAST" | "TRIAL_BALANCE";
}

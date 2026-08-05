import { IsString, IsUUID, IsNumber, IsOptional, IsEnum } from "class-validator";

export class CreateIndicatorDto {
  @IsUUID()
  baseMetricId!: string;

  @IsString()
  name!: string;

  @IsNumber()
  targetValue!: number;

  @IsNumber()
  warningThreshold!: number;

  @IsNumber()
  criticalThreshold!: number;

  @IsEnum(["MONTHLY", "QUARTERLY", "YEARLY"])
  period!: "MONTHLY" | "QUARTERLY" | "YEARLY";

  @IsString()
  @IsOptional()
  unit?: string;
}

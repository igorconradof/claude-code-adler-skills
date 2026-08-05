import { IsObject, IsOptional, IsUUID } from "class-validator";

export class ValidateFormulaDto {
  @IsObject()
  ast!: Record<string, unknown>;

  @IsUUID()
  @IsOptional()
  metricId?: string;
}

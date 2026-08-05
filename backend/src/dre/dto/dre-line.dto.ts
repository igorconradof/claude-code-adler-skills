import {
  IsString,
  IsInt,
  IsBoolean,
  IsOptional,
  IsIn,
  IsUUID,
  MinLength,
} from "class-validator";

export class CreateDreLineDto {
  @IsOptional()
  @IsUUID()
  metricId?: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsString()
  @MinLength(1)
  label!: string;

  @IsString()
  @IsIn(["FINANCIAL", "CALCULATED", "SUBTOTAL", "HEADER"])
  type!: string;

  @IsInt()
  sortOrder!: number;

  @IsOptional()
  @IsBoolean()
  isBold?: boolean;

  @IsOptional()
  @IsInt()
  indentLevel?: number;
}

export class UpdateDreLineDto {
  @IsOptional()
  @IsUUID()
  metricId?: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  label?: string;

  @IsOptional()
  @IsString()
  @IsIn(["FINANCIAL", "CALCULATED", "SUBTOTAL", "HEADER"])
  type?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isBold?: boolean;

  @IsOptional()
  @IsInt()
  indentLevel?: number;
}

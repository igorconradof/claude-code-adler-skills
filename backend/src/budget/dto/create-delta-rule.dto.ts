import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  MaxLength,
} from "class-validator";
import { DeltaRuleType } from "@prisma/client";

export class CreateDeltaRuleDto {
  @IsString()
  @MaxLength(30)
  targetAccountCode!: string;

  @IsEnum(DeltaRuleType)
  type!: DeltaRuleType;

  @IsNumber({ maxDecimalPlaces: 4 })
  value!: number;

  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateDeltaRuleDto {
  @IsString()
  @MaxLength(30)
  @IsOptional()
  targetAccountCode?: string;

  @IsEnum(DeltaRuleType)
  @IsOptional()
  type?: DeltaRuleType;

  @IsNumber({ maxDecimalPlaces: 4 })
  @IsOptional()
  value?: number;

  @IsString()
  @IsOptional()
  description?: string;
}

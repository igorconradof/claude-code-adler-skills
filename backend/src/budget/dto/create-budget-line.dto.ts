import {
  IsString,
  IsUUID,
  IsOptional,
  IsEnum,
  IsNumber,
  Min,
  MaxLength,
  Matches,
} from "class-validator";
import { BudgetLineType } from "@prisma/client";

export class CreateBudgetLineDto {
  @IsUUID()
  costCenterId!: string;

  @IsString()
  @MaxLength(30)
  accountCode!: string;

  @IsString()
  accountName!: string;

  @IsEnum(BudgetLineType)
  type!: BudgetLineType;

  @IsNumber({ maxDecimalPlaces: 2 })
  amount!: number;

  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: "period must be in YYYY-MM format",
  })
  period!: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateBudgetLineDto {
  @IsUUID()
  @IsOptional()
  costCenterId?: string;

  @IsString()
  @MaxLength(30)
  @IsOptional()
  accountCode?: string;

  @IsString()
  @IsOptional()
  accountName?: string;

  @IsEnum(BudgetLineType)
  @IsOptional()
  type?: BudgetLineType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsOptional()
  @Min(0)
  amount?: number;

  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: "period must be in YYYY-MM format",
  })
  @IsOptional()
  period?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

import {
  IsArray,
  IsString,
  IsInt,
  IsUUID,
  IsOptional,
  ValidateNested,
  IsNumber,
} from "class-validator";
import { Type } from "class-transformer";

export class LedgerEntryItem {
  @IsUUID()
  companyId!: string;

  @IsUUID()
  costCenterId!: string;

  @IsString()
  accountCode!: string;

  @IsString()
  accountName!: string;

  @IsString()
  period!: string;

  @IsNumber()
  value!: number;

  @IsString()
  sourceSystem!: string;

  @IsInt()
  sourcePriority!: number;

  @IsString()
  @IsOptional()
  externalId?: string;
}

export class ImportLedgerDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LedgerEntryItem)
  entries!: LedgerEntryItem[];
}

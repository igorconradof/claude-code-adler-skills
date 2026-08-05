import { IsString, IsUUID, IsInt, IsOptional, IsArray, ValidateNested, Min, Max } from "class-validator";
import { Type } from "class-transformer";

export class CreateDreAccountLinkDto {
  @IsUUID()
  dreModelId!: string;

  @IsUUID()
  dreLineId!: string;

  @IsString()
  accountCode!: string;

  @IsInt()
  @Min(-1)
  @Max(1)
  @IsOptional()
  signal?: number;
}

export class CreateDreLinkItem {
  @IsUUID()
  dreLineId!: string;

  @IsString()
  accountCode!: string;

  @IsInt()
  @Min(-1)
  @Max(1)
  @IsOptional()
  signal?: number;
}

export class BatchCreateDreAccountLinkDto {
  @IsUUID()
  dreModelId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDreLinkItem)
  links!: CreateDreLinkItem[];
}

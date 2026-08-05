import {
  IsString,
  IsBoolean,
  IsOptional,
  IsUUID,
  IsIn,
  IsInt,
} from "class-validator";

export class CreateIntegrationConfigDto {
  @IsUUID()
  companyId!: string;

  @IsIn(["MICROWORK_CLOUD"])
  erpType!: string;

  @IsString()
  name!: string;

  @IsString()
  apiBaseUrl!: string;

  @IsString()
  apiKey!: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsInt()
  @IsOptional()
  reportConfigId?: number;

  @IsInt()
  @IsOptional()
  reportQueryId?: number;

  @IsInt()
  @IsOptional()
  reportLayoutId?: number;

  @IsString()
  @IsOptional()
  reportFilters?: string;

  @IsString()
  @IsOptional()
  companyListJson?: string;
}

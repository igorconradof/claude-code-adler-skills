import { IsString, IsOptional, IsBoolean, IsUUID, MinLength } from "class-validator";

export class CreateDreModelDto {
  @IsUUID()
  companyId!: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateDreModelDto {
  @IsOptional()
  @IsUUID()
  companyId?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

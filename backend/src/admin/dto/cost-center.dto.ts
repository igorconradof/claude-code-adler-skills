import { IsString, IsOptional, MinLength, MaxLength } from "class-validator";

export class CreateCostCenterDto {
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  code!: string;

  @IsString()
  @MinLength(2)
  name!: string;
}

export class UpdateCostCenterDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  code?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;
}

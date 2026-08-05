import { IsString, IsInt, IsOptional, MinLength } from "class-validator";

export class CreateCycleDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsInt()
  year!: number;

  @IsString()
  startDate!: string;

  @IsString()
  endDate!: string;
}

export class UpdateCycleDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsInt()
  year?: number;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

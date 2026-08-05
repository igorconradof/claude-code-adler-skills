import { IsString, IsUUID, IsOptional, MinLength } from "class-validator";

export class CreateDerivedVersionDto {
  @IsUUID()
  parentVersionId!: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;
}

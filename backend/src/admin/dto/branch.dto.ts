import { IsString, IsOptional, MinLength } from "class-validator";

export class CreateBranchDto {
  @IsString()
  @MinLength(2)
  name!: string;
}

export class UpdateBranchDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;
}

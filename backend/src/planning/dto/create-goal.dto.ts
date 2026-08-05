import { IsString, IsUUID, IsOptional, IsDateString } from "class-validator";

export class CreateGoalDto {
  @IsUUID()
  branchId!: string;

  @IsUUID()
  ownerId!: string;

  @IsString()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;
}

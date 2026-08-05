import { IsString, IsUUID } from "class-validator";

export class FreezePeriodDto {
  @IsUUID()
  companyId!: string;

  @IsString()
  period!: string;

  @IsUUID()
  userId!: string;
}

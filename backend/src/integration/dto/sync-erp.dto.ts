import { IsString, IsUUID, IsIn } from "class-validator";

export class SyncErpDto {
  @IsUUID()
  companyId!: string;

  @IsIn(["MICROWORK_CLOUD"])
  erpType!: string;

  @IsString()
  period!: string;
}

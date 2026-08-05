import { IsString, IsUUID, IsIn, Matches } from "class-validator";

export class SyncTrialBalanceDto {
  @IsUUID()
  companyId!: string;

  @IsIn(["MICROWORK_CLOUD"])
  erpType!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "periodStart must be in YYYY-MM-DD format",
  })
  periodStart!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "periodEnd must be in YYYY-MM-DD format",
  })
  periodEnd!: string;
}

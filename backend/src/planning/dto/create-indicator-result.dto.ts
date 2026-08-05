import { IsString, IsNumber, IsEnum } from "class-validator";

export class CreateIndicatorResultDto {
  @IsString()
  period!: string;

  @IsNumber()
  value!: number;

  @IsEnum(["BUDGET", "ACTUAL", "FORECAST"])
  source!: "BUDGET" | "ACTUAL" | "FORECAST";
}

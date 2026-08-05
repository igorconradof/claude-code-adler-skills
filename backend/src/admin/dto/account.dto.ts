import { IsOptional, IsString } from "class-validator";

export class AccountsQueryDto {
  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  grupo?: string;

  @IsOptional()
  @IsString()
  search?: string;
}

export interface ImportAccountsResultDto {
  totalRows: number;
  created: number;
  updated: number;
  errors: ImportErrorDto[];
}

export interface ImportErrorDto {
  row: number;
  codigo: string;
  message: string;
}

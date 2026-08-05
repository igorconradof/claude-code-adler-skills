import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsIn, Matches } from "class-validator";

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: "password must contain at least 1 uppercase letter, 1 lowercase letter, and 1 digit",
  })
  password!: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsString()
  @IsIn(["ADMIN", "EDITOR", "VIEWER"])
  role?: string;
}

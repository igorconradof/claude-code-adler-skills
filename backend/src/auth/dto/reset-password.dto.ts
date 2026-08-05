import { IsString, MinLength, MaxLength, Matches } from "class-validator";

export class ResetPasswordDto {
  @IsString()
  token!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: "password must contain at least 1 uppercase letter, 1 lowercase letter, and 1 digit",
  })
  newPassword!: string;
}

import { IsEmail, IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @MinLength(1)
  restaurantId: string;

  @IsEmail()
  email: string;

  /** One-time token issued by POST /auth/forgot/password. */
  @IsString()
  @MinLength(1)
  token: string;

  @IsString()
  @MinLength(6)
  newPassword: string;
}

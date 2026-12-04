import { IsString, MinLength } from 'class-validator';

export class ForgotEmailDto {
  @IsString()
  @MinLength(1)
  restaurantId: string;

  @IsString()
  @MinLength(1)
  firstName: string;

  @IsString()
  @MinLength(1)
  lastName: string;
}

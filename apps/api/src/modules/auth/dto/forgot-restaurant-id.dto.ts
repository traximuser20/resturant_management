import { IsEmail } from 'class-validator';

export class ForgotRestaurantIdDto {
  @IsEmail()
  email: string;
}

import { IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  /** Avatar image URL (file upload storage lands here; S3 storage not wired yet). */
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  /** Move the staff member to another restaurant (multi-tenant tenant change). */
  @IsOptional()
  @IsString()
  restaurantId?: string;
}

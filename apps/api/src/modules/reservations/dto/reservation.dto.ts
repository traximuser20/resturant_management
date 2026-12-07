import {
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'SEATED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

const WAITLIST_STATUSES = ['WAITING', 'SEATED', 'CANCELLED', 'NO_SHOW'];

export class CreateReservationDto {
  @IsString()
  customerName: string;

  @IsInt()
  @Min(1)
  partySize: number;

  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;

  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateReservationDto {
  @IsOptional()
  @IsIn(RESERVATION_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  startTime?: string;

  @IsOptional()
  @IsDateString()
  endTime?: string;
}

export class CreateWaitlistDto {
  @IsString()
  customerName: string;

  @IsInt()
  @Min(1)
  partySize: number;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  quotedWait?: number;
}

export class UpdateWaitlistDto {
  @IsIn(WAITLIST_STATUSES)
  status: string;
}

import { PartialType } from '@nestjs/mapped-types';
import {
  IsDateString,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateAppointmentDto {
  @IsString()
  @IsNotEmpty()
  clientName: string;

  @IsMongoId()
  serviceId: string;

  @IsDateString()
  date: string;

  @IsOptional()
  @IsIn(['pending', 'confirmed', 'cancelled'])
  status?: string;
}

export class UpdateAppointmentDto extends PartialType(CreateAppointmentDto, {
  skipNullProperties: false,
}) {}

export class SlotsDto {
  @IsMongoId()
  serviceId: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;

  @IsOptional()
  @IsMongoId()
  exclude?: string;
}

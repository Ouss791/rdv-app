import { PartialType } from '@nestjs/mapped-types';
import {
  IsDateString,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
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

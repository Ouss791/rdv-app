import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
} from './dto/appointment.dto';
import { AppointmentsService } from './appointments.service';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly service: AppointmentsService) {}

  @Post()
  create(@Body() dto: CreateAppointmentDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.service.findOne(String(id));
  }

  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @Body() dto: UpdateAppointmentDto,
  ) {
    return this.service.update(String(id), dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.service.remove(String(id));
  }
}

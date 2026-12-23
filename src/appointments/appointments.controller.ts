import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/decorators';
import { AppointmentsService } from './appointments.service';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  SlotsDto,
} from './dto/appointment.dto';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly service: AppointmentsService) {}

  @Post()
  create(@Body() dto: CreateAppointmentDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.service.findAll(user);
  }

  @Get('slots')
  slots(@Query() q: SlotsDto) {
    return this.service.slots(q.serviceId, q.date, q.exclude);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.findOne(String(id), user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @Body() dto: UpdateAppointmentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.update(String(id), dto, user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.remove(String(id), user);
  }
}

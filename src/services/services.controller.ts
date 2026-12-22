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
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';
import { ServicesService } from './services.service';

@Controller('services')
export class ServicesController {
  constructor(private readonly service: ServicesService) {}

  @Post()
  create(@Body() dto: CreateServiceDto) {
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
    @Body() dto: UpdateServiceDto,
  ) {
    return this.service.update(String(id), dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.service.remove(String(id));
  }
}

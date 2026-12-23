import { Public, Roles } from '../auth/decorators';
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

  @Roles('admin')
  @Post()
  create(@Body() dto: CreateServiceDto) {
    return this.service.create(dto);
  }

  @Public()
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.service.findOne(String(id));
  }

  @Roles('admin')
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.service.update(String(id), dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.service.remove(String(id));
  }
}

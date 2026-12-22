import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';
import { Service } from './service.schema';

@Injectable()
export class ServicesService {
  constructor(
    @InjectModel(Service.name) private readonly model: Model<Service>,
  ) {}

  create(dto: CreateServiceDto) {
    return this.model.create(dto);
  }

  findAll() {
    return this.model.find().exec();
  }

  async findOne(id: string) {
    const doc = await this.model.findById(id).exec();
    if (!doc) throw new NotFoundException('Service not found');
    return doc;
  }

  async update(id: string, dto: UpdateServiceDto) {
    const doc = await this.model
      .findByIdAndUpdate(id, dto, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();
    if (!doc) throw new NotFoundException('Service not found');
    return doc;
  }

  async remove(id: string) {
    const doc = await this.model.findByIdAndDelete(id).exec();
    if (!doc) throw new NotFoundException('Service not found');
    return doc;
  }
}

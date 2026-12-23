import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  InjectModel,
  MongooseModule,
  ParseObjectIdPipe,
  Prop,
  Schema,
  SchemaFactory,
} from '@nestjs/mongoose';
import { PartialType } from '@nestjs/mapped-types';
import { IsInt, Matches, Max, Min } from 'class-validator';
import { Model } from 'mongoose';
import { Public, Roles } from '../auth/decorators';

@Schema({ timestamps: true })
export class Availability {
  @Prop({ required: true }) dayOfWeek: number; // 0 = Sunday
  @Prop({ required: true }) startTime: string;
  @Prop({ required: true }) endTime: string;
}
export const AvailabilitySchema = SchemaFactory.createForClass(Availability);
const HOUR = /^([01]\d|2[0-3]):[0-5]\d$/;
export class AvailabilityDto {
  @IsInt() @Min(0) @Max(6) dayOfWeek: number;
  @Matches(HOUR) startTime: string;
  @Matches(HOUR) endTime: string;
}
export class UpdateAvailabilityDto extends PartialType(AvailabilityDto, {
  skipNullProperties: false,
}) {}

const found = <T>(doc: T | null) => {
  if (!doc) throw new NotFoundException('Availability not found');
  return doc;
};
const ordered = (start: string, end: string) => {
  if (start >= end)
    throw new BadRequestException('endTime must be after startTime');
};

@Controller('availabilities')
export class AvailabilitiesController {
  constructor(
    @InjectModel(Availability.name) private readonly model: Model<Availability>,
  ) {}

  @Public() @Get() findAll() {
    return this.model.find().sort({ dayOfWeek: 1, startTime: 1 }).exec();
  }
  @Public() @Get(':id') async findOne(
    @Param('id', ParseObjectIdPipe) id: unknown,
  ) {
    return found(await this.model.findById(String(id)).exec());
  }
  @Roles('admin') @Post() create(@Body() dto: AvailabilityDto) {
    ordered(dto.startTime, dto.endTime);
    return this.model.create(dto);
  }
  @Roles('admin') @Patch(':id') async update(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    const doc = found(await this.model.findById(String(id)).exec());
    doc.set(dto);
    ordered(doc.startTime, doc.endTime);
    return doc.save();
  }
  @Roles('admin') @Delete(':id') async remove(
    @Param('id', ParseObjectIdPipe) id: unknown,
  ) {
    return found(await this.model.findByIdAndDelete(String(id)).exec());
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Availability.name,
        schema: AvailabilitySchema,
      },
    ]),
  ],
  controllers: [AvailabilitiesController],
})
export class AvailabilitiesModule {}

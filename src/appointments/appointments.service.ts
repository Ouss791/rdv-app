import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../auth/decorators';
import { Service } from '../services/service.schema';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
} from './dto/appointment.dto';
import { Appointment } from './appointment.schema';

@Injectable()
export class AppointmentsService {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    @InjectModel(Appointment.name) private readonly model: Model<Appointment>,
    @InjectModel(Service.name) private readonly services: Model<Service>,
  ) {}

  // one booking at a time, so two simultaneous requests cannot take the same slot
  private lock<T>(job: () => Promise<T>): Promise<T> {
    const result = this.queue.then(job);
    this.queue = result.catch(() => undefined);
    return result;
  }
  private owned(user: AuthUser) {
    return user.role === 'admin' ? {} : { userId: user.id };
  }
  private checkStatus(user: AuthUser, status?: string) {
    if (user.role !== 'admin' && status && status !== 'cancelled')
      throw new ForbiddenException('Only an admin can set this status');
  }
  private async endOf(
    serviceId: string,
    date: Date,
    status: string,
    self?: string,
  ) {
    const service = await this.services.findById(serviceId).exec();
    if (!service) throw new BadRequestException('This service does not exist');
    const endDate = new Date(date.getTime() + service.durationMinutes * 60000);
    if (status !== 'cancelled') {
      const clash = await this.model.exists({
        ...(self && { _id: { $ne: self } }),
        status: { $ne: 'cancelled' },
        date: { $lt: endDate },
        endDate: { $gt: date },
      });
      if (clash)
        throw new ConflictException('This time slot is already booked');
    }
    return endDate;
  }
  create(dto: CreateAppointmentDto, user: AuthUser) {
    if (user.role !== 'admin' && dto.status)
      throw new ForbiddenException('Only an admin can set the status');
    return this.lock(async () => {
      const endDate = await this.endOf(
        dto.serviceId,
        new Date(dto.date),
        dto.status ?? 'pending',
      );
      return this.model.create({ ...dto, endDate, userId: user.id });
    });
  }
  findAll(user: AuthUser) {
    return this.model.find(this.owned(user)).exec();
  }
  async findOne(id: string, user: AuthUser) {
    const doc = await this.model
      .findOne({ _id: id, ...this.owned(user) })
      .exec();
    if (!doc) throw new NotFoundException('Appointment not found');
    return doc;
  }
  update(id: string, dto: UpdateAppointmentDto, user: AuthUser) {
    this.checkStatus(user, dto.status);
    return this.lock(async () => {
      const doc = await this.findOne(id, user);
      const moved = dto.date || dto.serviceId;
      const revived =
        doc.status === 'cancelled' && dto.status && dto.status !== 'cancelled';
      doc.set(dto);
      if (moved || revived)
        doc.endDate = await this.endOf(
          String(doc.serviceId),
          doc.date,
          doc.status,
          id,
        );
      return doc.save();
    });
  }
  async remove(id: string, user: AuthUser) {
    const doc = await this.findOne(id, user);
    await doc.deleteOne();
    return doc;
  }
}

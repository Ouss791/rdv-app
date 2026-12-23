import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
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
} from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Roles } from '../auth/decorators';
import {
  CreateUserDto,
  hashPassword,
  UpdateUserDto,
  User,
  UserSchema,
} from './user';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) readonly model: Model<User>) {}

  private async unique<T>(job: () => Promise<T>) {
    try {
      return await job();
    } catch (e) {
      if ((e as { code?: number }).code === 11000)
        throw new ConflictException('Email already used');
      throw e;
    }
  }
  private found<T>(doc: T | null) {
    if (!doc) throw new NotFoundException('User not found');
    return doc;
  }
  async create(dto: CreateUserDto) {
    const user = await this.unique(() =>
      this.model.create({ ...dto, password: hashPassword(dto.password) }),
    );
    const { password: _, ...safe } = user.toObject();
    return safe;
  }
  findAll() {
    return this.model.find().exec();
  }
  async findOne(id: string) {
    return this.found(await this.model.findById(id).exec());
  }
  async update(id: string, dto: UpdateUserDto) {
    const data = dto.password
      ? { ...dto, password: hashPassword(dto.password) }
      : dto;
    return this.found(
      await this.unique(() =>
        this.model
          .findByIdAndUpdate(id, data, {
            returnDocument: 'after',
            runValidators: true,
          })
          .exec(),
      ),
    );
  }
  async remove(id: string) {
    return this.found(await this.model.findByIdAndDelete(id).exec());
  }
}

@Roles('admin')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Post() create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }
  @Get() findAll() {
    return this.users.findAll();
  }
  @Get(':id') findOne(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.users.findOne(String(id));
  }
  @Patch(':id') update(
    @Param('id', ParseObjectIdPipe) id: unknown,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.update(String(id), dto);
  }
  @Delete(':id') remove(@Param('id', ParseObjectIdPipe) id: unknown) {
    return this.users.remove(String(id));
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}

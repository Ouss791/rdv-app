import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { IsEmail, IsString } from 'class-validator';
import { checkPassword, RegisterDto } from '../users/user';
import { UsersModule, UsersService } from '../users/users.module';
import { AuthUser, Public } from './decorators';

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.users.create(dto); // always a client: RegisterDto has no role
  }
  @Post('login')
  async login(@Body() dto: LoginDto) {
    const user = await this.users.model
      .findOne({ email: dto.email.toLowerCase() })
      .select('+password')
      .exec();
    if (!user || !checkPassword(dto.password, user.password))
      throw new UnauthorizedException('Wrong email or password');
    return {
      token: await this.jwt.signAsync({ sub: user.id }),
      id: user.id,
      name: user.name,
      role: user.role,
    };
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets))
      return true;
    const req = ctx
      .switchToHttp()
      .getRequest<{ headers: { authorization?: string }; user?: AuthUser }>();
    const token = req.headers.authorization?.replace('Bearer ', '') ?? '';
    const payload = await this.jwt
      .verifyAsync<{ sub: string }>(token)
      .catch(() => null);
    const user =
      payload && (await this.users.model.findById(payload.sub).exec());
    if (!user) throw new UnauthorizedException('Please log in');
    req.user = { id: user.id, role: user.role };
    const role = this.reflector.getAllAndOverride<string>('role', targets);
    if (role && role !== user.role) throw new ForbiddenException('Admins only');
    return true;
  }
}

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}

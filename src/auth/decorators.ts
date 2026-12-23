import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';

export type AuthUser = { id: string; role: string };
export const Public = () => SetMetadata('public', true);
export const Roles = (role: string) => SetMetadata('role', role);
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);

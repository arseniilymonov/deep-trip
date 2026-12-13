import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { AuthUser } from "@deep-trip/shared";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthUser }>();

    return request.user;
  },
);

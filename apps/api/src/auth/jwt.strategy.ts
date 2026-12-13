import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthUser } from "@deep-trip/shared";
import { PrismaService } from "../prisma/prisma.service";
import type { Request } from "express";

export interface JwtPayload {
  sub: string;
  email: string;
}

const ExtractJwtFromCookie = (req: Request): string | null => {
  const token = req?.cookies?.access_token;
  return typeof token === "string" && token.length > 0 ? token : null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET environment variable is not defined");
    }

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwtFromCookie,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        locale: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException("User no longer exists");
    }

    return user;
  }
}

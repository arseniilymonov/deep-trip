import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import {
  AuthResponse,
  AuthUser,
  LoginDto,
  RegisterDto,
} from "@deep-trip/shared";
import { PrismaService } from "../prisma/prisma.service";
import { JwtPayload } from "./jwt.strategy";

const BCRYPT_SALT_ROUNDS = 10;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  "timing-attack-mitigation-dummy",
  BCRYPT_SALT_ROUNDS,
);

export interface AuthTokensResult extends AuthResponse {
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly refreshSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {
    const refreshSecret = process.env.JWT_REFRESH_SECRET;

    if (!refreshSecret) {
      throw new Error("JWT_REFRESH_SECRET environment variable is not defined");
    }

    this.refreshSecret = refreshSecret;
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private async issueTokens(user: AuthUser): Promise<AuthTokensResult> {
    const payload: JwtPayload = { sub: user.id, email: user.email };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(
        { ...payload, jti: randomUUID() },
        { secret: this.refreshSecret, expiresIn: "7d" },
      ),
    ]);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: this.hashToken(refreshToken) },
    });

    return { accessToken, refreshToken, user };
  }

  async register(dto: RegisterDto): Promise<AuthTokensResult> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          passwordHash,
          name: dto.name,
          locale: dto.locale,
        },
        select: {
          id: true,
          email: true,
          name: true,
          locale: true,
        },
      });

      return this.issueTokens(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("User with this email already exists");
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthTokensResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        name: true,
        locale: true,
        passwordHash: true,
      },
    });

    const hashToCompare = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const isPasswordValid = await bcrypt.compare(dto.password, hashToCompare);

    if (!user || !isPasswordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    return this.issueTokens({
      id: user.id,
      email: user.email,
      name: user.name,
      locale: user.locale,
    });
  }

  async refresh(refreshToken: string): Promise<AuthTokensResult> {
    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        locale: true,
        refreshToken: true,
      },
    });

    if (!user || !user.refreshToken) {
      throw new UnauthorizedException("Session revoked");
    }

    const incomingHash = this.hashToken(refreshToken);

    const isMatch =
      incomingHash.length === user.refreshToken.length &&
      timingSafeEqual(
        Buffer.from(incomingHash, "hex"),
        Buffer.from(user.refreshToken, "hex"),
      );

    if (!isMatch) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: null },
      });

      throw new UnauthorizedException("Refresh token reuse detected");
    }

    return this.issueTokens({
      id: user.id,
      email: user.email,
      name: user.name,
      locale: user.locale,
    });
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
  }
}

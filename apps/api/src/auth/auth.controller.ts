import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import type { CookieOptions, Request, Response } from "express";
import {
  AuthResponse,
  AuthUser,
  LoginDto,
  LoginSchema,
  RegisterDto,
  RegisterSchema,
} from "@deep-trip/shared";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { AuthService, AuthTokensResult } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { JwtAuthGuard } from "./jwt-auth.guard";

const ACCEPT_TOKEN_COOKIE = "access_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";

const BASE_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    res.cookie(ACCEPT_TOKEN_COOKIE, accessToken, {
      ...BASE_COOKIE_OPTIONS,
      path: "/",
      maxAge: 15 * 60 * 1000,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...BASE_COOKIE_OPTIONS,
      path: "/api/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private clearAuthCookie(res: Response): void {
    res.clearCookie(ACCEPT_TOKEN_COOKIE, {
      ...BASE_COOKIE_OPTIONS,
      path: "/",
    });

    res.clearCookie(REFRESH_TOKEN_COOKIE, {
      ...BASE_COOKIE_OPTIONS,
      path: "/api/auth",
    });
  }

  private toAuthResponse({
    accessToken,
    user,
  }: AuthTokensResult): AuthResponse {
    return { accessToken, user };
  }

  @Post("register")
  @UsePipes(new ZodValidationPipe(RegisterSchema))
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const result = await this.authService.register(dto);

    this.setAuthCookies(res, result.accessToken, result.refreshToken);

    return this.toAuthResponse(result);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(LoginSchema))
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const auth = await this.authService.login(dto);

    this.setAuthCookies(res, auth.accessToken, auth.refreshToken);

    return this.toAuthResponse(auth);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

    if (typeof refreshToken !== "string" || refreshToken.length === 0) {
      throw new UnauthorizedException("Refresh token is missing");
    }

    const result = await this.authService.refresh(refreshToken);

    this.setAuthCookies(res, result.accessToken, result.refreshToken);

    return this.toAuthResponse(result);
  }

  @Post("logout")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.authService.logout(user.id);

    this.clearAuthCookie(res);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}

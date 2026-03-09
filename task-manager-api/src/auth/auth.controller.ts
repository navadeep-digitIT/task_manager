/**
 * @file auth/auth.controller.ts
 * @description Authentication controller handling signup, login, logout, and token refreshing.
 * Manages secure cookie delivery to the client.
 */

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
  Req,
  Res,
  Logger,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AtGuard } from './guards/at.guard';
import { RtGuard } from './guards/rt.guard';
import type { Request, Response } from 'express';
import { UserRole } from '@prisma/client';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private authService: AuthService) {}

  /**
   * Registers a new user and sets initial session cookies.
   * @param signupDto User registration data.
   * @param res Express response object.
   */
  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  async signup(
    @Body() signupDto: Record<string, any>,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.logger.log(`Signup attempt: ${signupDto.email}`);
    const tokens = await this.authService.signup(
      signupDto.email,
      signupDto.password,
      signupDto.name,
      signupDto.role as UserRole,
    );

    this.setCookies(res, tokens.access_token, tokens.refresh_token, {
      name: signupDto.name,
      email: signupDto.email,
      role: signupDto.role,
    });
    return { success: true };
  }

  /**
   * Authenticates a user and establishes a secure session.
   * @param loginDto Credentials.
   * @param res Express response object.
   */
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() loginDto: Record<string, any>,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.logger.log(`Login attempt: ${loginDto.email}`);
    try {
      const data = await this.authService.login(
        loginDto.email,
        loginDto.password,
      );
      this.logger.log(`Login successful: ${loginDto.email}`);
      this.setCookies(res, data.access_token, data.refresh_token, data.user);
      return {
        user: data.user,
      };
    } catch (err) {
      this.logger.error(`Login failed for ${loginDto.email}: ${err.message}`);
      throw err;
    }
  }

  /**
   * Terminates user session and clears cookies.
   * @param req Authenticated request.
   * @param res Express response object.
   */
  @UseGuards(AtGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const user = req.user as any;
    this.logger.log(`Logout: ${user.sub}`);
    await this.authService.logout(user.sub);
    res.clearCookie('access_token', { path: '/' });
    res.clearCookie('refresh_token', { path: '/' });
    res.clearCookie('user', { path: '/' });
    return { success: true };
  }

  /**
   * Issues new access/refresh tokens using a valid refresh token.
   * @param req Request containing refresh token.
   * @param res Express response object.
   */
  @UseGuards(RtGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshTokens(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = req.user as any;
    const tokens = await this.authService.refreshTokens(
      user.sub,
      user.refreshToken,
    );
    this.setCookies(res, tokens.access_token, tokens.refresh_token, user);
    return { success: true };
  }

  /**
   * Internal helper to standardize cookie security parameters.
   */
  private setCookies(res: Response, at: string, rt: string, user: any) {
    const isProd = process.env.NODE_ENV === 'production';
    this.logger.log(
      `Setting cookies for user: ${user.email} (Prod: ${isProd})`,
    );

    const cookieOptions = {
      httpOnly: true, // Protects against XSS
      secure: isProd, // Required for HTTPS
      sameSite: 'lax' as const,
      path: '/',
    };

    res.cookie('access_token', at, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000, // 15 Minutes
    });

    res.cookie('refresh_token', rt, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 Days
    });

    res.cookie('user', JSON.stringify(user), {
      ...cookieOptions,
      httpOnly: false, // Frontend needs to read this for UI state
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}

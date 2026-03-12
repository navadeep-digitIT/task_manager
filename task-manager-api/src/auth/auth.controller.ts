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
  Get,
  UseGuards,
  Req,
  Res,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AtGuard } from './guards/at.guard';
import { RtGuard } from './guards/rt.guard';
import type { Request, Response } from 'express';
import { UserRole } from '@prisma/client';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private authService: AuthService) {}

  /**
   * Registers a new user and sets initial session cookies.
   * Limits new registrations to 5 per minute to prevent mass account creation.
   * @param signupDto User registration data.
   * @param res Express response object.
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  async signup(
    @Body() signupDto: SignupDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.logger.log(`Signup attempt: ${signupDto.email}`);

    // Prevent admin signup from the public endpoint for security
    if (signupDto.role === UserRole.admin) {
      this.logger.warn(`Security alert: Attempted admin signup for ${signupDto.email}`);
      throw new BadRequestException('Administrator accounts cannot be created via the public signup endpoint.');
    }

    const tokens = await this.authService.signup(
      signupDto.email,
      signupDto.password,
      signupDto.name,
      signupDto.role,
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
   * Strictly limited to 5 attempts per minute per IP to defend against brute-force.
   * @param loginDto Credentials.
   * @param res Express response object.
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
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
   * Validates the current session's access token.
   * Useful for frontend route protection and initial page loads.
   */
  @UseGuards(AtGuard)
  @Get('verify')
  @HttpCode(HttpStatus.OK)
  async verify(@Req() req: Request) {
    const user = req.user as any;
    return {
      valid: true,
      user: {
        id: user.sub,
        email: user.email,
        role: user.role,
      },
    };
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

/**
 * @file auth/strategies/rt.strategy.ts
 * @description JWT Refresh Token Strategy.
 * Defines how to extract and validate the long-lived refresh token for session renewal.
 */

import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RtStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      // Extracts JWT from HttpOnly cookies or Authorization header
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          return req?.cookies?.refresh_token;
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: config.get<string>('JWT_REFRESH_SECRET') || 'rt-secret',
      passReqToCallback: true, // Required to access the raw token for database comparison
    });
  }

  /**
   * Validates the refresh token and ensures it exists.
   */
  validate(req: Request, payload: any) {
    const refreshToken = req?.cookies?.refresh_token || 
                         req?.get('authorization')?.replace('Bearer', '').trim();

    if (!refreshToken) throw new ForbiddenException('Refresh token malformed');

    return {
      ...payload,
      refreshToken,
    };
  }
}

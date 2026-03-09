/**
 * @file auth/strategies/at.strategy.ts
 * @description JWT Access Token Strategy.
 * Defines how to extract and validate the short-lived access token.
 */

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class AtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      // Extracts JWT from HttpOnly cookies or Authorization header
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          return req?.cookies?.access_token;
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET') || 'at-secret',
    });
  }

  /**
   * Returns the validated payload to be attached to the request.
   */
  validate(payload: any) {
    return payload;
  }
}

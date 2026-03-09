/**
 * @file auth/guards/at.guard.ts
 * @description Access Token Guard.
 * Protects routes by validating the 'jwt' (Access Token) from cookies or headers.
 */

import { AuthGuard } from '@nestjs/passport';

export class AtGuard extends AuthGuard('jwt') {
  constructor() {
    super();
  }
}

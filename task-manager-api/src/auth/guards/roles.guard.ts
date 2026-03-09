/**
 * @file auth/guards/roles.guard.ts
 * @description Authorization guard that compares user roles against metadata requirements.
 */

import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  /**
   * Validates if the authenticated user has the required role for the resource.
   */
  canActivate(context: ExecutionContext): boolean {
    // Retrieve roles from class or handler metadata
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    
    // If no roles are specified, allow access
    if (!requiredRoles) {
      return true;
    }
    
    const { user } = context.switchToHttp().getRequest();
    
    // Check if user role matches any of the required roles
    return requiredRoles.some((role) => user.role === role);
  }
}

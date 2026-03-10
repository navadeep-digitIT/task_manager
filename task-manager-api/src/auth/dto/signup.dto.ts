/**
 * @file auth/dto/signup.dto.ts
 * @description Data Transfer Object for user registration.
 * Defines validation rules for new user accounts.
 */

import { IsEmail, IsNotEmpty, IsString, MinLength, IsEnum, MaxLength } from 'class-validator';
import { UserRole } from '@prisma/client';

export class SignupDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  @MaxLength(255)
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(255)
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(100)
  name: string;

  @IsEnum(UserRole, { message: 'Invalid user role' })
  @IsNotEmpty({ message: 'Role is required' })
  // For security, we might want to manually check if role is 'admin' 
  // and reject it during signup if we don't want admins created this way.
  role: UserRole;
}

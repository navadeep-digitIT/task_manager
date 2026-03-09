/**
 * @file users/users.controller.ts
 * @description API endpoints for user management and teacher-student relationships.
 * Enforces role-based access control for administrative tasks.
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { AtGuard } from '../auth/guards/at.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';

@UseGuards(AtGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  /**
   * Retrieves a paginated list of users (Admin only).
   */
  @Get()
  @Roles(UserRole.admin)
  async findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('search') search: string = '',
    @Query('role') role?: UserRole,
  ) {
    const p = page ? parseInt(page) : 1;
    const l = limit ? parseInt(limit) : 10;
    return this.usersService.findAll(p, l, search, role);
  }

  /**
   * Allows students to search for teachers by name.
   */
  @Get('teachers/search')
  async searchTeachers(@Query('search') search: string = '') {
    return { data: await this.usersService.searchTeachers(search) };
  }

  /**
   * Establishes a link between a student and a teacher.
   */
  @Post('follow/:id')
  async followTeacher(
    @Req() req: Request,
    @Param('id', ParseIntPipe) teacherId: number,
  ) {
    const user = req.user as any;
    return this.usersService.followTeacher(user.sub, teacherId);
  }

  /**
   * Lists all teachers followed by the current student.
   */
  @Get('my-teachers')
  async getMyTeachers(@Req() req: Request) {
    const user = req.user as any;
    return { data: await this.usersService.getMyTeachers(user.sub) };
  }

  /**
   * Lists all students currently linked to the requesting teacher.
   */
  @Get('my-students')
  async getMyStudents(@Req() req: Request) {
    const user = req.user as any;
    return { data: await this.usersService.getMyStudents(user.sub) };
  }

  /**
   * Administrative endpoint to create any user type.
   */
  @Post()
  @Roles(UserRole.admin)
  async create(@Body() data: any) {
    return this.usersService.create({
      name: data.name,
      email: data.email,
      password_hash: data.password,
      role: data.role,
    });
  }

  /**
   * Administrative endpoint to delete a user.
   */
  @Delete(':id')
  @Roles(UserRole.admin)
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.delete(id);
  }
}

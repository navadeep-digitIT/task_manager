/**
 * @file tasks/tasks.controller.ts
 * @description API endpoints for task CRUD and assignment distribution.
 * Implements granular ownership checks via the TasksService.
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
import { TasksService } from './tasks.service';
import { AtGuard } from '../auth/guards/at.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@UseGuards(AtGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

  /**
   * Global task audit (Admin only).
   */
  @Get()
  @Roles(UserRole.admin)
  async findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('search') search: string = '',
  ) {
    const p = page ? parseInt(page) : 1;
    const l = limit ? parseInt(limit) : 10;
    return this.tasksService.findAll(p, l, search);
  }

  /**
   * Retrieves tasks relevant to the requesting user.
   * For Students: Personal tasks + Assigned by teachers.
   * For Teachers: Tasks created by them.
   */
  @Get('my')
  async findMyTasks(@Req() req: Request, @Query('limit') limit: string = '10') {
    const user = req.user as any;
    return this.tasksService.findMyTasks(user.sub, user.role, parseInt(limit));
  }

  /**
   * Creates a new task. Can include student assignments if created by a teacher.
   */
  @Post()
  async create(@Req() req: Request, @Body() createTaskDto: CreateTaskDto) {
    const user = req.user as any;
    return this.tasksService.create(user.sub, createTaskDto);
  }

  /**
   * Updates an existing task (Creator or Admin only).
   */
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    const user = req.user as any;
    return this.tasksService.update(id, user.sub, user.role, updateTaskDto);
  }

  /**
   * Updates the status of a task assignment (Student only).
   */
  @Post('assignment/:id/status')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Body('status') status: string,
  ) {
    const user = req.user as any;
    return this.tasksService.updateAssignmentStatus(id, user.sub, status);
  }

  /**
   * Permanently removes a task (Creator or Admin only).
   */
  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const user = req.user as any;
    return this.tasksService.delete(id, user.sub, user.role);
  }
}

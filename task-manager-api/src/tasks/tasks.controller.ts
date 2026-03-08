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

@UseGuards(AtGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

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

  @Get('my')
  async findMyTasks(@Req() req: Request, @Query('limit') limit: string = '10') {
    const user = req.user as any;
    return this.tasksService.findMyTasks(user.sub, user.role, parseInt(limit));
  }

  @Post()
  async create(@Req() req: Request, @Body() data: any) {
    const user = req.user as any;
    return this.tasksService.create(user.sub, data);
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Body() data: any,
  ) {
    const user = req.user as any;
    return this.tasksService.update(id, user.sub, user.role, data);
  }

  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const user = req.user as any;
    return this.tasksService.delete(id, user.sub, user.role);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tasksService.findOne(id);
  }
}

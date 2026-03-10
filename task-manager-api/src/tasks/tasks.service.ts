/**
 * @file tasks/tasks.service.ts
 * @description Logic for task lifecycle, assignments, and ownership enforcement.
 */

import { Injectable, NotFoundException, Logger, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * System-wide task search with pagination.
   */
  async findAll(page: number = 1, limit: number = 10, search: string = '') {
    const skip = (page - 1) * limit;
    const where: any = {
      OR: [
        { task_name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    };

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          creator: { select: { id: true, name: true, role: true } },
          assignments: { include: { student: { select: { id: true, name: true } } } },
        },
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks,
      meta: { total, page, lastPage: Math.ceil(total / limit) },
    };
  }

  /**
   * Retrieves a filtered list of tasks based on user role and context.
   */
  async findMyTasks(userId: number, role: UserRole, limit: number = 10) {
    if (role === UserRole.student) {
      return {
        data: await this.prisma.task.findMany({
          where: {
            OR: [
              { creator_id: userId }, // Personal tasks
              { assignments: { some: { student_id: userId } } }, // Assigned by teacher
            ],
          },
          take: limit,
          orderBy: { deadline: 'asc' },
          include: { 
            creator: { select: { name: true, role: true } },
            assignments: { 
              where: { student_id: userId },
              select: { id: true, status: true }
            }
          },
        }),
      };
    }

    // Teachers only see tasks they created
    return {
      data: await this.prisma.task.findMany({
        where: { creator_id: userId },
        take: limit,
        orderBy: { deadline: 'asc' },
        include: {
          assignments: { include: { student: { select: { id: true, name: true } } } },
        },
      }),
    };
  }

  /**
   * Persists a new task and establishes assignments if provided.
   */
  async create(userId: number, data: any) {
    const { student_ids, ...taskData } = data;
    const task = await this.prisma.task.create({
      data: {
        ...taskData,
        creator_id: userId,
        deadline: data.deadline ? new Date(data.deadline) : null,
        assignments: student_ids?.length
          ? {
              create: student_ids.map((id: number) => ({ student_id: id })),
            }
          : undefined,
      },
    });
    return task;
  }

  /**
   * Updates task data and regenerates assignments (Teachers/Admins).
   * Verifies ownership before execution.
   */
  async update(id: number, userId: number, role: UserRole, data: any) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    
    // Ownership Check: Only Admin or Creator can modify
    if (role !== UserRole.admin && task.creator_id !== userId) {
      throw new ForbiddenException('Only the creator can edit this task');
    }

    const { student_ids, ...updateData } = data;
    
    await this.prisma.task.update({
      where: { id },
      data: {
        ...updateData,
        deadline: data.deadline ? new Date(data.deadline) : null,
      },
    });

    // Assignments Sync: Drop and recreate linked student records
    if (student_ids !== undefined) {
      await this.prisma.taskAssignment.deleteMany({ where: { task_id: id } });
      if (student_ids.length > 0) {
        await this.prisma.taskAssignment.createMany({
          data: student_ids.map((sid: number) => ({
            task_id: id,
            student_id: sid,
          })),
        });
      }
    }

    return { success: true };
  }

  /**
   * Updates the status of a specific task assignment.
   */
  async updateAssignmentStatus(assignmentId: number, userId: number, status: string) {
    const assignment = await this.prisma.taskAssignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment) throw new NotFoundException('Assignment not found');
    
    // Security Check: Students can only update their own assignments
    if (assignment.student_id !== userId) {
      throw new ForbiddenException('You can only update your own assignments');
    }

    return this.prisma.taskAssignment.update({
      where: { id: assignmentId },
      data: { status },
    });
  }

  /**
   * Deletes a task. Verifies ownership before execution.
   */
  async delete(id: number, userId: number, role: UserRole) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    
    if (role !== UserRole.admin && task.creator_id !== userId) {
      throw new ForbiddenException('Only the creator can delete this task');
    }
    await this.prisma.task.delete({ where: { id } });
    return { success: true };
  }
}

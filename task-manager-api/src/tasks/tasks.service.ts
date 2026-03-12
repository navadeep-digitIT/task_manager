/**
 * @file tasks/tasks.service.ts
 * @description Logic for task lifecycle, assignments, and ownership enforcement.
 */

import {
  Injectable,
  NotFoundException,
  Logger,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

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
        select: {
          id: true,
          task_name: true,
          description: true,
          created_at: true,
          deadline: true,
          is_personal: true,
          creator: {
            select: { id: true, name: true, role: true },
          },
          assignments: {
            select: {
              id: true,
              status: true,
              student: { select: { id: true, name: true } },
            },
          },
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
   * Caches the result for 60 seconds to improve performance.
   */
  async findMyTasks(userId: number, role: UserRole, limit: number = 10) {
    const cacheKey = `tasks_my_${userId}_${role}_${limit}`;
    const cachedData = await this.cacheManager.get(cacheKey);
    if (cachedData) {
      this.logger.log(`Serving cached tasks for user: ${userId}`);
      return cachedData;
    }

    let result;
    if (role === UserRole.student) {
      result = {
        data: await this.prisma.task.findMany({
          where: {
            OR: [
              { creator_id: userId }, // Personal tasks
              { assignments: { some: { student_id: userId } } }, // Assigned by teacher
            ],
          },
          take: limit,
          orderBy: { deadline: 'asc' },
          select: {
            id: true,
            task_name: true,
            description: true,
            deadline: true,
            is_personal: true,
            creator: { select: { name: true, role: true } },
            assignments: {
              where: { student_id: userId },
              select: { id: true, status: true },
            },
          },
        }),
      };
    } else {
      // Teachers only see tasks they created
      result = {
        data: await this.prisma.task.findMany({
          where: { creator_id: userId },
          take: limit,
          orderBy: { deadline: 'asc' },
          select: {
            id: true,
            task_name: true,
            description: true,
            deadline: true,
            is_personal: true,
            assignments: {
              select: {
                id: true,
                status: true,
                student: { select: { id: true, name: true } },
              },
            },
          },
        }),
      };
    }

    // Cache the result for 1 minute
    await this.cacheManager.set(cacheKey, result, 60000);
    return result;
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

    // Invalidate cache for creator and all assigned students
    await this.clearTaskCache(userId);
    if (student_ids?.length) {
      await Promise.all(student_ids.map((id: number) => this.clearTaskCache(id)));
    }

    return task;
  }

  /**
   * Updates task data and regenerates assignments (Teachers/Admins).
   * Verifies ownership before execution.
   */
  async update(id: number, userId: number, role: UserRole, data: any) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: { assignments: true },
    });
    if (!task) throw new NotFoundException('Task not found');

    // Ownership Check: Only Admin or Creator can modify
    if (role !== UserRole.admin && task.creator_id !== userId) {
      throw new ForbiddenException('Only the creator can edit this task');
    }

    const { student_ids, ...updateData } = data;

    // Get list of students currently assigned + new students to invalidate their cache
    const existingStudentIds = task.assignments.map((a) => a.student_id);
    const studentsToInvalidate = new Set([
      ...existingStudentIds,
      ...(student_ids || []),
    ]);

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

    // Invalidate caches
    await this.clearTaskCache(task.creator_id);
    await Promise.all(
      Array.from(studentsToInvalidate).map((sid) => this.clearTaskCache(sid)),
    );

    return { success: true };
  }

  /**
   * Updates the status of a specific task assignment.
   */
  async updateAssignmentStatus(
    assignmentId: number,
    userId: number,
    status: string,
  ) {
    const assignment = await this.prisma.taskAssignment.findUnique({
      where: { id: assignmentId },
      include: { task: true },
    });

    if (!assignment) throw new NotFoundException('Assignment not found');

    // Security Check: Students can only update their own assignments
    if (assignment.student_id !== userId) {
      throw new ForbiddenException('You can only update your own assignments');
    }

    const updated = await this.prisma.taskAssignment.update({
      where: { id: assignmentId },
      data: { status },
    });

    // Invalidate cache for student and teacher (creator)
    await this.clearTaskCache(userId);
    await this.clearTaskCache(assignment.task.creator_id);

    return updated;
  }

  /**
   * Deletes a task. Verifies ownership before execution.
   */
  async delete(id: number, userId: number, role: UserRole) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: { assignments: true },
    });
    if (!task) throw new NotFoundException('Task not found');

    if (role !== UserRole.admin && task.creator_id !== userId) {
      throw new ForbiddenException('Only the creator can delete this task');
    }

    const studentIds = task.assignments.map((a) => a.student_id);

    await this.prisma.task.delete({ where: { id } });

    // Invalidate caches
    await this.clearTaskCache(task.creator_id);
    await Promise.all(studentIds.map((sid) => this.clearTaskCache(sid)));

    return { success: true };
  }

  /**
   * Internal helper to clear cached task lists for a user.
   */
  private async clearTaskCache(userId: number) {
    // We clear for both roles to be safe, as a user might have multiple roles or change them
    const roles = [UserRole.student, UserRole.teacher, UserRole.admin];
    const limits = [10, 50]; // Common limits used in the app

    for (const role of roles) {
      for (const limit of limits) {
        await this.cacheManager.del(`tasks_my_${userId}_${role}_${limit}`);
      }
    }
  }
}

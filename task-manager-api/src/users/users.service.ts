import { Injectable, ConflictException, NotFoundException, Logger, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private prisma: PrismaService) {}

  async findAll(page: number = 1, limit: number = 10, search: string = '', role?: UserRole) {
    try {
      const skip = (page - 1) * limit;
      const where: any = {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      };

      if (role) {
        where.role = role;
      }

      const [users, total] = await Promise.all([
        this.prisma.user.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            created_at: true,
          },
        }),
        this.prisma.user.count({ where }),
      ]);

      return {
        data: users,
        meta: {
          total,
          page,
          lastPage: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error(`Error finding users: ${error.message}`);
      throw error;
    }
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        created_at: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async create(data: { name: string; email: string; password_hash: string; role: UserRole }) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    const salt = await bcrypt.genSalt();
    const password_hash = await bcrypt.hash(data.password_hash, salt);

    return this.prisma.user.create({
      data: {
        ...data,
        password_hash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  }

  async update(id: number, data: any) {
    const updateData = { ...data };
    if (data.password) {
      const salt = await bcrypt.genSalt();
      updateData.password_hash = await bcrypt.hash(data.password, salt);
      delete updateData.password;
    }

    return this.prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  }

  async delete(id: number) {
    await this.prisma.user.delete({ where: { id } });
    return { success: true };
  }

  // --- Features ---

  async searchTeachers(search: string) {
    return this.prisma.user.findMany({
      where: {
        role: UserRole.teacher,
        name: { contains: search, mode: 'insensitive' },
      },
      select: { id: true, name: true, email: true },
      take: 10,
    });
  }

  async followTeacher(studentId: number, teacherId: number) {
    const teacher = await this.prisma.user.findUnique({ where: { id: teacherId } });
    if (!teacher || teacher.role !== UserRole.teacher) {
      throw new NotFoundException('Teacher not found');
    }

    try {
      return await this.prisma.studentTeacherLink.create({
        data: { student_id: studentId, teacher_id: teacherId },
      });
    } catch (e) {
      throw new ConflictException('Already following this teacher');
    }
  }

  async getMyTeachers(studentId: number) {
    const links = await this.prisma.studentTeacherLink.findMany({
      where: { student_id: studentId },
      include: { teacher: { select: { id: true, name: true, email: true } } },
    });
    return links.map((l) => l.teacher);
  }

  async getMyStudents(teacherId: number) {
    const links = await this.prisma.studentTeacherLink.findMany({
      where: { teacher_id: teacherId },
      include: { student: { select: { id: true, name: true, email: true } } },
    });
    return links.map((l) => l.student);
  }
}

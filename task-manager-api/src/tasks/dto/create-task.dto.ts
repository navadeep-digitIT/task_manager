/**
 * @file tasks/dto/create-task.dto.ts
 * @description Data Transfer Object for task creation.
 * Ensures all required task fields and assignments are correctly formatted.
 */

import { IsNotEmpty, IsString, IsOptional, IsBoolean, IsDateString, IsArray, IsInt, MaxLength } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty({ message: 'Task name is required' })
  @MaxLength(200)
  task_name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsDateString({}, { message: 'Invalid deadline date format' })
  @IsOptional()
  deadline?: string;

  @IsBoolean()
  @IsOptional()
  is_personal?: boolean;

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  student_ids?: number[];
}

/**
 * @file tasks/dto/update-task.dto.ts
 * @description Data Transfer Object for task updates.
 * Allows partial updates to existing tasks using mapped types.
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreateTaskDto } from './create-task.dto';

export class UpdateTaskDto extends PartialType(CreateTaskDto) {}

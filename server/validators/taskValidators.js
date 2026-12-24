import { patchSchema } from './common.js';
import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES } from '../models/Task.js';
import { isoDateSchema, optionalObjectIdSchema } from './common.js';

export const createTaskSchema = z.object({
  subjectId: optionalObjectIdSchema,
  topicId: optionalObjectIdSchema,
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(160, 'Task title cannot exceed 160 characters'),
  description: z.string().trim().max(600).optional().default(''),
  type: z.enum(TASK_TYPES).optional().default('chapter'),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  estimatedMinutes: z.coerce.number().int().min(15).max(1200).default(60),
  dueDate: isoDateSchema,
  status: z.enum(TASK_STATUSES).optional().default('pending'),
});

export const updateTaskSchema = patchSchema(createTaskSchema).extend({
  missedCount: z.coerce.number().int().min(0).max(20).optional(),
});

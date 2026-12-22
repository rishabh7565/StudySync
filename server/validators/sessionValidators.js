import { z } from 'zod';
import { SESSION_MODES } from '../models/StudySession.js';
import { isoDateSchema, optionalObjectIdSchema, objectIdSchema } from './common.js';

export const createSessionSchema = z.object({
  subjectId: optionalObjectIdSchema,
  taskId: optionalObjectIdSchema,
  mode: z.enum(SESSION_MODES).optional().default('pomodoro'),
  durationMinutes: z.coerce.number().int().min(1).max(600),
  startedAt: isoDateSchema.optional(),
  endedAt: isoDateSchema.optional(),
  notes: z.string().trim().max(400).optional().default(''),
  clientSessionId: z.string().trim().min(4).max(120).optional(),
});

export const listSessionsSchema = z.object({
  subjectId: z.union([objectIdSchema, z.literal('all')]).optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});

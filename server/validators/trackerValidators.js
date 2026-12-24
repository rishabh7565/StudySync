import { patchSchema } from './common.js';
import { z } from 'zod';
import { ASSIGNMENT_STATUSES } from '../models/Assignment.js';
import { EXAM_TYPES } from '../models/Exam.js';
import { isoDateSchema, optionalObjectIdSchema } from './common.js';

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine((val) => {
    if (!val) return true;
    if (!/^https?:\/\/[^/\s]/i.test(val) || /\s/.test(val)) return false;
    try {
      const url = new URL(val);
      return Boolean(url.hostname) && !url.username && !url.password;
    } catch {
      return false;
    }
  }, 'Enter a complete HTTP or HTTPS submission link without login details')
  .optional()
  .default('');

function optionalScore(max) {
  return z.preprocess(
    (value) => (value == null || (typeof value === 'string' && !value.trim()) ? null : value),
    z
      .union([z.number(), z.string().transform(Number)])
      .pipe(z.number().min(0).max(max))
      .nullable()
  );
}

export const createAssignmentSchema = z.object({
  subjectId: optionalObjectIdSchema,
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
  description: z.string().trim().max(800).optional().default(''),
  dueDate: isoDateSchema,
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  status: z.enum(ASSIGNMENT_STATUSES).optional().default('pending'),
  maxMarks: optionalScore(1000),
  weightage: optionalScore(100),
  submissionUrl: safeHttpUrlSchema,
});

export const updateAssignmentSchema = patchSchema(createAssignmentSchema);

export const createExamSchema = z.object({
  subjectId: optionalObjectIdSchema,
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
  examType: z.enum(EXAM_TYPES).optional().default('midsem'),
  examDate: isoDateSchema,
  startTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM format')
    .optional()
    .default('09:30'),
  durationMinutes: z.coerce.number().int().min(15).max(480).optional().default(120),
  venue: z.string().trim().max(120).optional().default(''),
  syllabusNotes: z.string().trim().max(800).optional().default(''),
});

export const updateExamSchema = patchSchema(createExamSchema);

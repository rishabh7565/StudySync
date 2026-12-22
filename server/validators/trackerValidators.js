import { z } from 'zod';
import { ASSIGNMENT_STATUSES } from '../models/Assignment.js';
import { EXAM_TYPES } from '../models/Exam.js';
import { isoDateSchema, optionalObjectIdSchema } from './common.js';

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => !val || /^https?:\/\//i.test(val),
    'Submission URL must start with http:// or https://'
  )
  .optional()
  .default('');

export const createAssignmentSchema = z.object({
  subjectId: optionalObjectIdSchema,
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
  description: z.string().trim().max(800).optional().default(''),
  dueDate: isoDateSchema,
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  status: z.enum(ASSIGNMENT_STATUSES).optional().default('pending'),
  maxMarks: z.union([z.coerce.number().min(0).max(1000), z.null(), z.literal('')]).optional().transform((v) => (v === '' || v === undefined ? null : v)),
  weightage: z.union([z.coerce.number().min(0).max(100), z.null(), z.literal('')]).optional().transform((v) => (v === '' || v === undefined ? null : v)),
  submissionUrl: safeHttpUrlSchema,
});

export const updateAssignmentSchema = createAssignmentSchema.partial();

export const createExamSchema = z.object({
  subjectId: optionalObjectIdSchema,
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
  examType: z.enum(EXAM_TYPES).optional().default('midsem'),
  examDate: isoDateSchema,
  startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM format').optional().default('09:30'),
  durationMinutes: z.coerce.number().int().min(15).max(480).optional().default(120),
  venue: z.string().trim().max(120).optional().default(''),
  syllabusNotes: z.string().trim().max(800).optional().default(''),
});

export const updateExamSchema = createExamSchema.partial();

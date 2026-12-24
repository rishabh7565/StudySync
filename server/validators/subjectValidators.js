import { patchSchema } from './common.js';
import { z } from 'zod';
import { hexColorSchema, optionalIsoDateSchema } from './common.js';

export const createSubjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Subject name must be at least 2 characters')
    .max(100, 'Subject name cannot exceed 100 characters'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Subject code must be at least 2 characters')
    .max(20, 'Subject code cannot exceed 20 characters'),
  description: z.string().trim().max(400).optional().default(''),
  difficulty: z.coerce.number().int().min(1).max(5).default(3),
  credits: z.coerce.number().min(0).max(12).default(4),
  color: hexColorSchema.optional().default('#4F46E5'),
  targetDate: optionalIsoDateSchema,
  modules: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        order: z.number().int().min(0).optional().default(0),
      })
    )
    .optional()
    .default([]),
});

export const updateSubjectSchema = patchSchema(createSubjectSchema);

export const addModuleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Module name is required')
    .max(100, 'Module name cannot exceed 100 characters'),
});

export const createTopicSchema = z.object({
  moduleName: z.string().trim().min(1).max(100).optional().default('General'),
  title: z
    .string()
    .trim()
    .min(2, 'Topic title must be at least 2 characters')
    .max(140, 'Topic title cannot exceed 140 characters'),
  estimatedMinutes: z.coerce.number().int().min(5).max(600).optional().default(45),
  order: z.coerce.number().int().min(0).optional().default(0),
});

export const updateTopicSchema = z.object({
  moduleName: z.string().trim().min(1).max(100).optional(),
  title: z.string().trim().min(2).max(140).optional(),
  estimatedMinutes: z.coerce.number().int().min(5).max(600).optional(),
  completed: z.boolean().optional(),
  order: z.coerce.number().int().min(0).optional(),
});

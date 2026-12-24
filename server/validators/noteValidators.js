import { patchSchema } from './common.js';
import { z } from 'zod';
import { optionalObjectIdSchema } from './common.js';

export const createNoteSchema = z.object({
  subjectId: optionalObjectIdSchema,
  title: z.string().trim().min(1, 'Title is required').max(160),
  content: z.string().max(50000).optional().default(''),
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(12)
    .optional()
    .default([]),
  pinned: z.boolean().optional().default(false),
});

export const updateNoteSchema = patchSchema(createNoteSchema);

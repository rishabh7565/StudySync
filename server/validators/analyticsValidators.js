import { z } from 'zod';
import { dateKeySchema } from './common.js';
import { diffDays, toDateKey } from '../utils/dates.js';

export const reportQuery = z
  .object({
    from: dateKeySchema.optional(),
    to: dateKeySchema.optional(),
  })
  .superRefine(({ from, to }, ctx) => {
    if (!from) return;
    const span = diffDays(from, to ?? toDateKey());
    if (span < 0 || span > 365)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'Choose a date range of 1 to 366 days.',
      });
  });

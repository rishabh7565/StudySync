import { z } from 'zod';
import { dateKeySchema } from './common.js';

export const generateScheduleSchema = z.object({
  weekStartDate: dateKeySchema.optional(),
  today: dateKeySchema.optional(),
  days: z.coerce.number().int().min(1).max(14).optional().default(7),
  dailyCapMinutes: z.coerce.number().int().min(30).max(960).optional(),
  preferredStartHour: z.coerce.number().int().min(0).max(23).optional(),
  preferredEndHour: z.coerce.number().int().min(1).max(24).optional(),
  maxSessionMinutes: z.coerce.number().int().min(25).max(180).optional(),
  breakMinutes: z.coerce.number().int().min(5).max(60).optional(),
});

export const updateSlotSchema = z
  .object({
    date: dateKeySchema.optional(),
    startMinutes: z.coerce.number().int().min(0).max(1435).optional(),
    endMinutes: z.coerce.number().int().min(5).max(1440).optional(),
    locked: z.boolean().optional(),
    status: z.enum(['scheduled', 'completed', 'missed']).optional(),
    logSession: z.boolean().optional().default(false),
  })
  .refine(
    (data) => {
      if (data.startMinutes !== undefined && data.endMinutes !== undefined) {
        return data.endMinutes > data.startMinutes;
      }
      return true;
    },
    { message: 'End time must be after start time', path: ['endMinutes'] }
  );

export const rescheduleSchema = z.object({
  weekStartDate: dateKeySchema.optional(),
  today: dateKeySchema.optional(),
});

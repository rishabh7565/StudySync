import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password cannot exceed 72 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 UTF-8 bytes')
    .regex(/[0-9]/, 'Password must include at least one number'),
  university: z.string().trim().max(120).optional().default(''),
  semester: z.string().trim().max(40).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters')
    .optional(),
  bio: z.string().trim().max(300, 'Bio cannot exceed 300 characters').optional(),
  university: z.string().trim().max(120, 'Institution cannot exceed 120 characters').optional(),
  semester: z.string().trim().max(40, 'Semester cannot exceed 40 characters').optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(72, 'New password cannot exceed 72 characters')
    .regex(/[A-Za-z]/, 'New password must include at least one letter')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 UTF-8 bytes')
    .regex(/[0-9]/, 'New password must include at least one number'),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to delete your account'),
  confirmation: z.literal('DELETE', {
    error: 'Type DELETE to confirm account deletion',
  }),
});

export const updatePreferencesSchema = z
  .object({
    dailyGoalMinutes: z.number().int().min(30).max(960).optional(),
    preferredStartHour: z.number().int().min(0).max(23).optional(),
    preferredEndHour: z.number().int().min(1).max(24).optional(),
    maxSessionMinutes: z.number().int().min(25).max(180).optional(),
    breakMinutes: z.number().int().min(5).max(60).optional(),
    theme: z.enum(['light', 'dark', 'system']).optional(),
    notifications: z
      .object({
        deadlines: z.boolean().optional(),
        dailySummary: z.boolean().optional(),
        sound: z.boolean().optional(),
      })
      .optional(),
    pomodoro: z
      .object({
        focusMinutes: z.number().int().min(5).max(120).optional(),
        shortBreakMinutes: z.number().int().min(1).max(30).optional(),
        longBreakMinutes: z.number().int().min(5).max(60).optional(),
      })
      .optional(),
  })
  .refine(
    (data) => {
      if (data.preferredStartHour !== undefined && data.preferredEndHour !== undefined) {
        return data.preferredEndHour > data.preferredStartHour;
      }
      return true;
    },
    { message: 'Preferred end hour must be after start hour', path: ['preferredEndHour'] }
  );

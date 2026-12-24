import { z } from 'zod';

export const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid ID format');

export const optionalObjectIdSchema = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => (!val ? null : val));

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
  .refine((value) => {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Use a real calendar date');

export const isoDateSchema = z.union([
  z.date(),
  dateKeySchema.transform((value) => new Date(value)),
  z
    .string()
    .datetime({ offset: true })
    .refine(
      (value) =>
        dateKeySchema.safeParse(value.slice(0, 10)).success && Number.isFinite(Date.parse(value)),
      'Use a real calendar date'
    )
    .transform((value) => new Date(value)),
]);

export const optionalIsoDateSchema = z
  .union([isoDateSchema, z.literal(''), z.null()])
  .optional()
  .transform((value) => value || null);

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid 6-digit hex code');

// PATCH must leave missing fields untouched, even if creation supplies defaults.
export function patchSchema(schema) {
  return z.object(Object.fromEntries(Object.entries(schema.shape).map(([name, field]) => [
    name, z.union([z.undefined(), field]).optional(),
  ])));
}

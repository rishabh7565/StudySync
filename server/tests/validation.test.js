import { expect, it } from 'vitest';
import { createExamSchema } from '../validators/trackerValidators.js';

it('accepts midnight and the last minute of the day but rejects impossible exam times', () => {
  const check = (startTime) =>
    createExamSchema.safeParse({ title: 'OS', examDate: '2028-02-29', startTime }).success;
  expect(['00:00', '23:59'].every(check)).toBe(true);
  expect(['24:00', '10:60', '09:3', '-1:30'].some(check)).toBe(false);
});

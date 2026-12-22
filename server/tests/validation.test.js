import { expect, it } from 'vitest';
import {
  createExamSchema,
  createAssignmentSchema,
  updateAssignmentSchema,
} from '../validators/trackerValidators.js';

it('accepts midnight and the last minute of the day but rejects impossible exam times', () => {
  const check = (startTime) =>
    createExamSchema.safeParse({ title: 'OS', examDate: '2028-02-29', startTime }).success;
  expect(['00:00', '23:59'].every(check)).toBe(true);
  expect(['24:00', '10:60', '09:3', '-1:30'].some(check)).toBe(false);
});

const assignment = { title: 'Lab', dueDate: '2027-02-01' };
it('keeps blank scores distinct from zero and does not clear omitted fields on edit', () => {
  for (const n of [null, undefined, '', ' ']) {
    expect(
      createAssignmentSchema.parse({ ...assignment, maxMarks: n, weightage: n })
    ).toMatchObject({ maxMarks: null, weightage: null });
  }
  expect(updateAssignmentSchema.parse({ maxMarks: '0' })).toEqual({ maxMarks: 0 });
  expect(updateAssignmentSchema.safeParse({ weightage: '101' }).success).toBe(false);
});

it('requires a usable web address for a submission link', () => {
  const valid = (submissionUrl) => updateAssignmentSchema.safeParse({ submissionUrl }).success;
  expect(['', 'https://example.org/report.pdf', 'http://localhost:8080'].every(valid)).toBe(true);
  expect(
    ['https://', 'https://bad host', 'https://name@example.org', 'file:///tmp'].some(valid)
  ).toBe(false);
});

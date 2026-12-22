import { describe, expect, it } from 'vitest';
import {
  formatClockFromMinutes,
  formatHHMM,
  formatMinutes,
  formatDateShort,
  formatDateInput,
  getDaysRemainingLabel,
  addDaysToKey,
} from '../utils/formatters.js';

describe('Client formatters', () => {
  it('formats durations cleanly into hours and minutes', () => {
    expect(formatMinutes(0)).toBe('0m');
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(135)).toBe('2h 15m');
  });

  it('formats minute offsets into 12-hour and 24-hour clock strings', () => {
    expect(formatClockFromMinutes(540)).toBe('9:00 AM');
    expect(formatClockFromMinutes(780)).toBe('1:00 PM');
    expect(formatClockFromMinutes(0)).toBe('12:00 AM');
    expect(formatClockFromMinutes(720)).toBe('12:00 PM');
    expect(formatClockFromMinutes(1440)).toBe('12:00 AM');
    expect(formatHHMM(1440)).toBe('24:00');
    expect(formatHHMM(555)).toBe('09:15');
  });

  it('labels countdown days and advances YYYY-MM-DD keys correctly', () => {
    expect(getDaysRemainingLabel(-2)).toBe('2d overdue');
    expect(getDaysRemainingLabel(0)).toBe('Today');
    expect(getDaysRemainingLabel(1)).toBe('Tomorrow');
    expect(getDaysRemainingLabel(5)).toBe('In 5d');
    expect(addDaysToKey('2026-12-30', 3)).toBe('2027-01-02');
  });
});

it('keeps academic date labels consistent with the date editor', () => {
  const stamp = '2028-02-29T00:00:00.000Z';
  expect(formatDateShort(stamp)).toContain('29 Feb');
  expect(formatDateInput(stamp)).toBe('2028-02-29');
  expect(formatDateInput('invalid')).toBe('');
});

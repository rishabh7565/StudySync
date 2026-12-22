import { it, expect } from 'vitest';
import { calculateStreaks } from '../services/analyticsService.js';

it('counts a streak through yesterday across a year boundary', () => {
  const active = new Set(['2026-12-31', '2027-01-01', '2026-12-30', '2026-12-19']);
  expect(calculateStreaks(active, '2027-01-02')).toEqual({
    currentStreak: 3,
    longestStreak: 3,
    activeDaysCount: 4,
  });
  expect(calculateStreaks(active, '2027-01-03').currentStreak).toBe(0);
});
it('counts a leap day only once and handles an empty calendar', () => {
  const active = new Set(['2028-02-28', '2028-02-29', '2028-02-29', '2028-03-01']);
  expect(calculateStreaks(active, '2028-03-01').currentStreak).toBe(3);
  expect(calculateStreaks(new Set()).longestStreak).toBe(0);
});

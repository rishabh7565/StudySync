import { it, expect } from 'vitest';
import { calculateStreaks, buildBacklogTrend } from '../services/analyticsService.js';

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

it('carries older work forward, removes completed work and ignores future tasks', () => {
  const days = ['2026-01-01', '2026-01-02', '2026-01-03'].map((date) => ({ date }));
  const tasks = [
    { createdAt: '2025-12-02', status: 'completed', completedAt: '2026-01-02' },
    { createdAt: '2025-12-01', status: 'completed', completedAt: '2025-12-03' },
    { createdAt: '2026-01-01', status: 'completed', completedAt: '2026-01-01' },
    { createdAt: '2026-01-03', status: 'pending' },
    { createdAt: '2026-01-04', status: 'pending' },
  ];
  const rows = buildBacklogTrend(tasks, days, new Map([['2026-01-01', 1]]));
  expect(rows.map((r) => r.openBacklogs)).toEqual([1, 0, 1]);
  expect(rows[0].completedToday).toBe(1);
});

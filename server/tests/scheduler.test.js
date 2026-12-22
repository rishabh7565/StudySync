import { describe, expect, it } from 'vitest';
import { PriorityQueue } from '../algorithms/priorityQueue.js';
import {
  computePriorityScore,
  generateStudySchedule,
  hasSlotConflict,
  intervalsOverlap,
  splitDurationIntoChunks,
} from '../algorithms/scheduler.js';

describe('PriorityQueue (Binary Max-Heap)', () => {
  it('pops elements in descending priority order', () => {
    const pq = new PriorityQueue();
    [15, 42, 7, 99, 23, 42, 1].forEach((p) => pq.push({ priority: p }));

    expect(pq.size()).toBe(7);
    expect(pq.peek().priority).toBe(99);

    const out = [];
    while (!pq.isEmpty()) out.push(pq.pop().priority);
    expect(out).toEqual([99, 42, 42, 23, 15, 7, 1]);
    expect(pq.pop()).toBeNull();
  });

  it('supports custom deterministic comparator', () => {
    const pq = new PriorityQueue((a, b) => a.score - b.score || b.id.localeCompare(a.id));
    pq.push({ score: 50, id: 'b' });
    pq.push({ score: 50, id: 'a' });
    pq.push({ score: 80, id: 'c' });

    expect(pq.pop().id).toBe('c');
    expect(pq.pop().id).toBe('a');
    expect(pq.pop().id).toBe('b');
  });
});

describe('Weighted Priority Scoring & Helpers', () => {
  it('gives overdue tasks with approaching exams and missed counts higher scores', () => {
    const ref = new Date('2026-10-10T00:00:00Z');
    const urgent = computePriorityScore({
      task: {
        title: 'DBMS Normalization',
        priority: 'critical',
        dueDate: new Date('2026-10-08T00:00:00Z'),
        missedCount: 2,
      },
      subject: { difficulty: 5 },
      remainingRatio: 0.8,
      nearestExamDate: new Date('2026-10-12T00:00:00Z'),
      referenceDate: ref,
    });

    const relaxed = computePriorityScore({
      task: {
        title: 'Optional Reading',
        priority: 'low',
        dueDate: new Date('2026-11-20T00:00:00Z'),
        missedCount: 0,
      },
      subject: { difficulty: 2 },
      remainingRatio: 0.1,
      nearestExamDate: null,
      referenceDate: ref,
    });

    expect(urgent.score).toBeGreaterThan(relaxed.score);
    expect(urgent.score).toBeLessThanOrEqual(100);
    expect(urgent.explanation.some((e) => e.includes('Overdue'))).toBe(true);
    expect(urgent.explanation.some((e) => e.includes('exam'))).toBe(true);
    expect(urgent.explanation.some((e) => e.includes('Missed 2'))).toBe(true);
  });

  it('splits large task durations into balanced manageable chunks', () => {
    expect(splitDurationIntoChunks(60, 90, 25)).toEqual([60]);
    const chunks = splitDurationIntoChunks(210, 90, 25);
    expect(chunks.length).toBe(3);
    chunks.forEach((c) => {
      expect(c).toBeGreaterThanOrEqual(25);
      expect(c).toBeLessThanOrEqual(95);
    });
    expect(chunks.reduce((a, b) => a + b, 0)).toBe(210);
  });

  it('detects overlapping intervals accurately', () => {
    expect(intervalsOverlap(540, 600, 570, 630)).toBe(true);
    expect(intervalsOverlap(540, 600, 600, 660)).toBe(false);
    expect(hasSlotConflict([{ slotId: 'a', startMinutes: 600, endMinutes: 690 }], 650, 710)).toBe(
      true
    );
    expect(
      hasSlotConflict([{ slotId: 'a', startMinutes: 600, endMinutes: 690 }], 650, 710, 'a')
    ).toBe(false);
  });
});

describe('Smart Study Scheduler', () => {
  const refDate = new Date('2026-10-12T00:00:00Z');
  const subjects = [
    { _id: 'sub1', name: 'Algorithms', difficulty: 5, color: '#4F46E5' },
    { _id: 'sub2', name: 'Operating Systems', difficulty: 4, color: '#14B8A6' },
  ];
  const topics = [
    { subjectId: 'sub1', completed: false },
    { subjectId: 'sub1', completed: false },
    { subjectId: 'sub1', completed: true },
    { subjectId: 'sub2', completed: true },
  ];

  it('schedules urgent tasks first, splits large tasks, and prevents overlaps', () => {
    const tasks = [
      {
        _id: 't1',
        subjectId: 'sub2',
        title: 'OS Notes Review',
        type: 'revision',
        priority: 'low',
        estimatedMinutes: 60,
        dueDate: new Date('2026-10-25T00:00:00Z'),
        status: 'pending',
        missedCount: 0,
      },
      {
        _id: 't2',
        subjectId: 'sub1',
        title: 'Dynamic Programming Backlog',
        type: 'chapter',
        priority: 'critical',
        estimatedMinutes: 180,
        dueDate: new Date('2026-10-13T00:00:00Z'),
        status: 'pending',
        missedCount: 1,
      },
      {
        _id: 't3',
        subjectId: 'sub1',
        title: 'Already Completed Task',
        type: 'lecture',
        priority: 'critical',
        estimatedMinutes: 90,
        dueDate: new Date('2026-10-12T00:00:00Z'),
        status: 'completed',
        missedCount: 0,
      },
    ];

    const result = generateStudySchedule({
      tasks,
      subjects,
      topics,
      exams: [{ subjectId: 'sub1', examDate: new Date('2026-10-14T00:00:00Z') }],
      startDate: refDate,
      days: 7,
      dailyCapMinutes: 240,
      preferredStartHour: 9,
      preferredEndHour: 18,
      maxSessionMinutes: 90,
      breakMinutes: 15,
      referenceDate: refDate,
    });

    // Completed task must be skipped
    expect(result.slots.some((s) => String(s.taskId) === 't3')).toBe(false);

    // Urgent split task appears first with 2 parts
    const dpSlots = result.slots.filter((s) => String(s.taskId) === 't2');
    expect(dpSlots.length).toBe(2);
    expect(dpSlots[0].date).toBe('2026-10-12');
    expect(dpSlots[0].startMinutes).toBe(540); // 09:00
    expect(dpSlots[0].totalParts).toBe(2);

    // Verify no overlapping slots on any day and daily cap respected
    const byDay = new Map();
    for (const slot of result.slots) {
      const list = byDay.get(slot.date) || [];
      list.push(slot);
      byDay.set(slot.date, list);
    }
    for (const list of byDay.values()) {
      const total = list.reduce((sum, s) => sum + s.durationMinutes, 0);
      expect(total).toBeLessThanOrEqual(240);
      for (let i = 1; i < list.length; i += 1) {
        expect(list[i].startMinutes).toBeGreaterThanOrEqual(list[i - 1].endMinutes);
      }
    }
  });

  it('preserves manually locked slots without overlapping them', () => {
    const locked = [
      {
        slotId: 'locked_1',
        date: '2026-10-12',
        startMinutes: 540, // 09:00
        endMinutes: 630, // 10:30
        durationMinutes: 90,
        taskId: null,
        title: 'Fixed Lab Prep',
        locked: true,
        status: 'scheduled',
      },
    ];

    const tasks = [
      {
        _id: 't1',
        subjectId: 'sub1',
        title: 'Greedy Proofs',
        priority: 'high',
        estimatedMinutes: 60,
        dueDate: new Date('2026-10-15T00:00:00Z'),
        status: 'pending',
      },
    ];

    const result = generateStudySchedule({
      tasks,
      subjects,
      topics,
      lockedSlots: locked,
      startDate: refDate,
      days: 3,
      dailyCapMinutes: 180,
      preferredStartHour: 9,
      preferredEndHour: 17,
      breakMinutes: 15,
      referenceDate: refDate,
    });

    const keptLock = result.slots.find((s) => s.slotId === 'locked_1');
    expect(keptLock).toBeDefined();
    expect(keptLock.locked).toBe(true);

    const newSlot = result.slots.find((s) => String(s.taskId) === 't1');
    expect(newSlot).toBeDefined();
    expect(newSlot.startMinutes).toBeGreaterThanOrEqual(645); // 10:30 + 15 min break
  });

  it('handles zero available study hours and reports overload warnings cleanly', () => {
    const result = generateStudySchedule({
      tasks: [
        {
          _id: 't1',
          subjectId: 'sub1',
          title: 'Big Backlog',
          priority: 'high',
          estimatedMinutes: 120,
          dueDate: new Date('2026-10-13T00:00:00Z'),
          status: 'pending',
        },
      ],
      subjects,
      topics,
      startDate: refDate,
      days: 3,
      dailyCapMinutes: 0,
      referenceDate: refDate,
    });

    expect(result.slots).toEqual([]);
    expect(result.unscheduledTasks.length).toBe(1);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('flags tasks that cannot fit before their deadline or inside the horizon', () => {
    const result = generateStudySchedule({
      tasks: [
        {
          _id: 't1',
          subjectId: 'sub1',
          title: 'Massive Revision',
          priority: 'critical',
          estimatedMinutes: 360,
          dueDate: new Date('2026-10-12T00:00:00Z'),
          status: 'pending',
        },
      ],
      subjects,
      topics,
      startDate: refDate,
      days: 2,
      dailyCapMinutes: 90,
      preferredStartHour: 9,
      preferredEndHour: 13,
      maxSessionMinutes: 90,
      referenceDate: refDate,
    });

    expect(result.meta.totalScheduledMinutes).toBe(180);
    expect(result.unscheduledTasks.length).toBe(1);
    expect(result.unscheduledTasks[0].remainingMinutes).toBe(180);
    expect(result.warnings.some((w) => w.includes('overload'))).toBe(true);
  });

  it('handles empty task list cleanly', () => {
    const result = generateStudySchedule({
      tasks: [],
      subjects: [],
      topics: [],
      startDate: refDate,
      days: 7,
      dailyCapMinutes: 240,
      referenceDate: refDate,
    });
    expect(result.slots).toEqual([]);
    expect(result.unscheduledTasks).toEqual([]);
    expect(result.warnings).toEqual([]);
  });
});

describe('Planning limits and exact durations', () => {
  it('preserves every minute even when the maximum is not divisible by five', () => {
    for (const max of [25, 31, 58, 90, 127, 180]) {
      for (let total = 15; total <= 1200; total++) {
        const chunks = splitDurationIntoChunks(total, max);
        if (Math.max(...chunks) > max || chunks.reduce((a, b) => a + b, 0) !== total) {
          throw new Error(`Incorrect split for ${total} minutes at cap ${max}`);
        }
      }
    }
    expect(splitDurationIntoChunks(0, 25)).toEqual([]);
  });

  it('fits a 90 minute task into three available half-hour days', () => {
    const plan = generateStudySchedule({
      tasks: [{ _id: 'a', title: 'Heaps', estimatedMinutes: 90 }],
      days: 3,
      dailyCapMinutes: 30,
      maxSessionMinutes: 90,
    });
    expect(plan.slots.map((s) => s.durationMinutes)).toEqual([30, 30, 30]);
    expect(plan.meta.totalUnscheduledMinutes).toBe(0);
  });

  it('credits previous completed minutes without placing new work in the past', () => {
    const plan = generateStudySchedule({
      tasks: [{ _id: 'a', title: 'Heaps', estimatedMinutes: 90 }],
      startDate: '2026-12-21',
      earliestDate: '2026-12-23',
      days: 4,
      lockedSlots: [
        {
          date: '2026-12-21',
          taskId: 'a',
          startMinutes: 540,
          endMinutes: 600,
          durationMinutes: 60,
          status: 'completed',
        },
      ],
    });
    expect(plan.slots.map((s) => [s.date, s.durationMinutes])).toEqual([
      ['2026-12-21', 60],
      ['2026-12-23', 30],
    ]);
  });
});

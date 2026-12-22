import crypto from 'crypto';
import { PriorityQueue } from './priorityQueue.js';
import { addDays, diffDays, parseDateKey, toDateKey } from '../utils/dates.js';

const PRIORITY_WEIGHTS = {
  low: 4,
  medium: 9,
  high: 14,
  critical: 18,
};

/**
 * Checks whether [startA, endA) overlaps with [startB, endB).
 */
export function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

/**
 * Checks whether a candidate interval collides with any existing slot on the same day.
 */
export function hasSlotConflict(daySlots, startMinutes, endMinutes, ignoreSlotId = null) {
  return daySlots.some((slot) => {
    if (ignoreSlotId && slot.slotId === ignoreSlotId) return false;
    return intervalsOverlap(startMinutes, endMinutes, slot.startMinutes, slot.endMinutes);
  });
}

/**
 * Finds the earliest free window inside [windowStart, windowEnd] that fits `duration`
 * while preserving `breakMinutes` buffers next to existing busy slots.
 * Busy slots are expected sorted ascending by startMinutes.
 */
export function findNextFreeInterval(busySlots, windowStart, windowEnd, duration, breakMinutes = 0) {
  const sorted = [...busySlots].sort((a, b) => a.startMinutes - b.startMinutes);
  let cursor = windowStart;

  for (const slot of sorted) {
    const slotEndWithBreak = slot.endMinutes + breakMinutes;
    const candidateEnd = cursor + duration;

    // Candidate must end before the next slot begins (minus break buffer if slot follows directly)
    if (candidateEnd + breakMinutes <= slot.startMinutes || candidateEnd <= slot.startMinutes && sorted.indexOf(slot) === -1) {
      if (candidateEnd <= windowEnd) {
        return { startMinutes: cursor, endMinutes: candidateEnd };
      }
      return null;
    }

    // Also allow tight ending before slot if break buffer would exceed gap only when exact fit
    if (candidateEnd <= slot.startMinutes && slot.startMinutes - candidateEnd >= breakMinutes) {
      if (candidateEnd <= windowEnd) {
        return { startMinutes: cursor, endMinutes: candidateEnd };
      }
    }

    if (slotEndWithBreak > cursor) {
      cursor = slotEndWithBreak;
    }
  }

  if (cursor + duration <= windowEnd) {
    return { startMinutes: cursor, endMinutes: cursor + duration };
  }

  return null;
}

/**
 * Splits a task's total estimated minutes into balanced study chunks.
 * Example: 180 min with maxSession=90 -> [90, 90]
 * Example: 100 min with maxSession=90, minSession=25 -> [50, 50]
 */
export function splitDurationIntoChunks(totalMinutes, maxSessionMinutes = 90, minSessionMinutes = 25) {
  const safeTotal = Math.max(15, Math.round(totalMinutes));
  const safeMax = Math.max(25, Math.round(maxSessionMinutes));
  const safeMin = Math.max(15, Math.min(safeMax, Math.round(minSessionMinutes)));

  if (safeTotal <= safeMax) {
    return [safeTotal];
  }

  const chunkCount = Math.ceil(safeTotal / safeMax);
  const baseSize = Math.floor(safeTotal / chunkCount);
  let remainder = safeTotal - baseSize * chunkCount;

  const chunks = [];
  for (let i = 0; i < chunkCount; i += 1) {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    chunks.push(baseSize + extra);
  }

  // Round to nearest 5 minutes where possible while preserving total reasonably
  const rounded = chunks.map((size) => Math.max(safeMin, Math.round(size / 5) * 5));
  const diff = safeTotal - rounded.reduce((sum, v) => sum + v, 0);
  if (diff !== 0 && rounded.length > 0) {
    const lastIdx = rounded.length - 1;
    const adjusted = rounded[lastIdx] + diff;
    if (adjusted >= 15 && adjusted <= safeMax + 15) {
      rounded[lastIdx] = adjusted;
    }
  }

  return rounded;
}

/**
 * Calculates the weighted priority score (0..100) for a task along with a
 * structured breakdown and human-readable explanation list.
 */
export function computePriorityScore({
  task,
  subject = null,
  remainingRatio = 0,
  nearestExamDate = null,
  referenceDate = new Date(),
}) {
  const refKey = toDateKey(referenceDate);
  const daysToTaskDue = task.dueDate ? diffDays(refKey, task.dueDate) : 14;
  const daysToExam = nearestExamDate ? diffDays(refKey, nearestExamDate) : null;

  // Use the tighter deadline for urgency pressure when an exam is upcoming
  const effectiveDays =
    daysToExam !== null && daysToExam >= 0 ? Math.min(daysToTaskDue, daysToExam) : daysToTaskDue;

  let urgency = 2;
  let urgencyLabel = `Due in ${effectiveDays} days`;

  if (daysToTaskDue < 0) {
    urgency = 32;
    const overdueDays = Math.abs(daysToTaskDue);
    urgencyLabel = `Overdue by ${overdueDays} day${overdueDays === 1 ? '' : 's'}`;
  } else if (effectiveDays === 0) {
    urgency = 30;
    urgencyLabel = 'Deadline is today';
  } else if (effectiveDays === 1) {
    urgency = 26;
    urgencyLabel = 'Deadline is tomorrow';
  } else if (effectiveDays <= 3) {
    urgency = 22;
    urgencyLabel = `Tight deadline in ${effectiveDays} days`;
  } else if (effectiveDays <= 7) {
    urgency = 16;
    urgencyLabel = `Due within a week (${effectiveDays} days)`;
  } else if (effectiveDays <= 14) {
    urgency = 10;
    urgencyLabel = `Due in ${effectiveDays} days`;
  } else if (effectiveDays <= 30) {
    urgency = 5;
    urgencyLabel = `Due in ${effectiveDays} days`;
  }

  let examProximity = 0;
  let examLabel = null;
  if (daysToExam !== null && daysToExam >= 0) {
    if (daysToExam <= 2) {
      examProximity = 20;
      examLabel = `Linked exam in ${daysToExam === 0 ? 'less than 1 day' : `${daysToExam} day${daysToExam === 1 ? '' : 's'}`}`;
    } else if (daysToExam <= 5) {
      examProximity = 15;
      examLabel = `Linked exam in ${daysToExam} days`;
    } else if (daysToExam <= 10) {
      examProximity = 10;
      examLabel = `Linked exam in ${daysToExam} days`;
    } else if (daysToExam <= 14) {
      examProximity = 5;
      examLabel = `Linked exam in ${daysToExam} days`;
    }
  }

  const userPriority = PRIORITY_WEIGHTS[task.priority] ?? PRIORITY_WEIGHTS.medium;
  const difficultyLevel = subject?.difficulty ?? 3;
  const difficulty = Math.round((difficultyLevel / 5) * 15);
  const clampedRatio = Math.max(0, Math.min(1, Number(remainingRatio) || 0));
  const remainingSyllabus = Math.round(clampedRatio * 10);
  const missedCount = Math.max(0, Number(task.missedCount) || 0);
  const missedPenalty = Math.min(missedCount * 5, 10);

  const rawTotal =
    urgency + examProximity + userPriority + difficulty + remainingSyllabus + missedPenalty;
  const score = Math.min(100, Math.max(0, rawTotal));

  const explanation = [`${urgencyLabel} (+${urgency})`];
  if (examLabel && examProximity > 0) {
    explanation.push(`${examLabel} (+${examProximity})`);
  }
  explanation.push(`User priority "${task.priority || 'medium'}" (+${userPriority})`);
  explanation.push(`Subject difficulty ${difficultyLevel}/5 (+${difficulty})`);
  if (remainingSyllabus > 0) {
    explanation.push(`${Math.round(clampedRatio * 100)}% syllabus remaining (+${remainingSyllabus})`);
  }
  if (missedPenalty > 0) {
    explanation.push(`Missed ${missedCount} time${missedCount === 1 ? '' : 's'} previously (+${missedPenalty})`);
  }

  return {
    score,
    daysToTaskDue,
    daysToExam,
    breakdown: {
      urgency,
      examProximity,
      userPriority,
      difficulty,
      remainingSyllabus,
      missedPenalty,
    },
    explanation,
  };
}

/**
 * Deterministic comparator for the Max-Heap.
 * Higher score -> earlier deadline -> shorter duration -> alphabetical title.
 */
function compareScoredTasks(a, b) {
  if (a.priorityScore !== b.priorityScore) {
    return a.priorityScore - b.priorityScore;
  }
  const dueA = a.dueTime ?? Number.MAX_SAFE_INTEGER;
  const dueB = b.dueTime ?? Number.MAX_SAFE_INTEGER;
  if (dueA !== dueB) {
    return dueB - dueA;
  }
  if (a.estimatedMinutes !== b.estimatedMinutes) {
    return b.estimatedMinutes - a.estimatedMinutes;
  }
  return String(b.title).localeCompare(String(a.title));
}

/**
 * Generates an optimized daily/weekly study schedule using:
 *  - Weighted Priority Scoring
 *  - Binary Max-Heap Priority Queue
 *  - Greedy Earliest-Valid-Interval Allocation with Task Splitting
 *  - Preservation of manually locked slots
 *
 * Time Complexity:  O(S + T log T + C * D * L)
 *   S = subjects + topics + exams, T = tasks, C = total chunks,
 *   D = planning days (default 7), L = max slots per day.
 * Space Complexity: O(S + T + C + D * L)
 */
export function generateStudySchedule({
  tasks = [],
  subjects = [],
  topics = [],
  exams = [],
  lockedSlots = [],
  startDate = new Date(),
  days = 7,
  dailyCapMinutes = 240,
  preferredStartHour = 9,
  preferredEndHour = 22,
  maxSessionMinutes = 90,
  minSessionMinutes = 25,
  breakMinutes = 15,
  referenceDate = new Date(),
}) {
  const safeDays = Math.max(1, Math.min(14, Number(days) || 7));
  const safeDailyCap = Math.max(0, Number(dailyCapMinutes) || 0);
  const windowStart = Math.max(0, Math.min(23 * 60, Number(preferredStartHour) * 60));
  const windowEnd = Math.max(windowStart, Math.min(24 * 60, Number(preferredEndHour) * 60));

  // Build O(1) lookup maps for subjects, remaining syllabus ratio, and nearest exam date
  const subjectMap = new Map();
  for (const subject of subjects) {
    subjectMap.set(String(subject._id), subject);
  }

  const topicStatsMap = new Map();
  for (const topic of topics) {
    const key = String(topic.subjectId);
    const entry = topicStatsMap.get(key) || { total: 0, pending: 0 };
    entry.total += 1;
    if (!topic.completed) entry.pending += 1;
    topicStatsMap.set(key, entry);
  }

  const refDateKey = toDateKey(referenceDate);
  const nearestExamMap = new Map();
  for (const exam of exams) {
    if (!exam.subjectId || !exam.examDate) continue;
    const daysAway = diffDays(refDateKey, exam.examDate);
    if (daysAway < 0) continue; // Ignore past exams
    const key = String(exam.subjectId);
    const current = nearestExamMap.get(key);
    if (!current || new Date(exam.examDate).getTime() < new Date(current).getTime()) {
      nearestExamMap.set(key, exam.examDate);
    }
  }

  // Initialize day buckets for the planning horizon
  const dayKeys = [];
  const dayBuckets = new Map();
  const baseStart = parseDateKey(startDate);
  for (let i = 0; i < safeDays; i += 1) {
    const key = toDateKey(addDays(baseStart, i));
    dayKeys.push(key);
    dayBuckets.set(key, {
      slots: [],
      usedMinutes: 0,
    });
  }

  const warnings = [];
  const lockedDurationByTask = new Map();

  // Place manually locked slots first so they are never overwritten or overlapped
  for (const locked of lockedSlots) {
    const bucket = dayBuckets.get(locked.date);
    if (!bucket) continue;
    const copy = {
      ...locked,
      locked: true,
    };
    bucket.slots.push(copy);
    bucket.usedMinutes += Number(copy.durationMinutes) || 0;
    if (copy.taskId && copy.status !== 'missed') {
      const tKey = String(copy.taskId);
      lockedDurationByTask.set(tKey, (lockedDurationByTask.get(tKey) || 0) + copy.durationMinutes);
    }
  }

  for (const key of dayKeys) {
    dayBuckets.get(key).slots.sort((a, b) => a.startMinutes - b.startMinutes);
  }

  // Push all non-completed tasks into the Max-Heap with weighted scores
  const heap = new PriorityQueue(compareScoredTasks);

  for (const task of tasks) {
    if (task.status === 'completed') continue;

    const taskIdStr = String(task._id);
    const lockedAlready = lockedDurationByTask.get(taskIdStr) || 0;
    const remainingMinutes = Math.max(0, (Number(task.estimatedMinutes) || 60) - lockedAlready);
    if (remainingMinutes === 0) continue;

    const subjectIdStr = task.subjectId ? String(task.subjectId) : null;
    const subject = subjectIdStr ? subjectMap.get(subjectIdStr) || null : null;
    const topicStats = subjectIdStr ? topicStatsMap.get(subjectIdStr) : null;
    const remainingRatio =
      topicStats && topicStats.total > 0 ? topicStats.pending / topicStats.total : 0;
    const nearestExamDate = subjectIdStr ? nearestExamMap.get(subjectIdStr) || null : null;

    const scoring = computePriorityScore({
      task,
      subject,
      remainingRatio,
      nearestExamDate,
      referenceDate,
    });

    heap.push({
      task,
      taskIdStr,
      subject,
      remainingMinutes,
      estimatedMinutes: remainingMinutes,
      dueDateKey: task.dueDate ? toDateKey(task.dueDate) : null,
      dueTime: task.dueDate ? new Date(task.dueDate).getTime() : Number.MAX_SAFE_INTEGER,
      title: task.title,
      priorityScore: scoring.score,
      scoreBreakdown: scoring.breakdown,
      explanation: scoring.explanation,
      daysToTaskDue: scoring.daysToTaskDue,
    });
  }

  const unscheduledTasks = [];
  const availableWindowMinutes = Math.max(0, windowEnd - windowStart);

  if (safeDailyCap === 0 || availableWindowMinutes < minSessionMinutes) {
    if (heap.size() > 0) {
      warnings.push(
        'Available daily study time is too small to fit new sessions. Adjust your daily goal or preferred study hours.'
      );
    }
    while (!heap.isEmpty()) {
      const entry = heap.pop();
      unscheduledTasks.push({
        taskId: entry.task._id,
        title: entry.title,
        remainingMinutes: entry.remainingMinutes,
        dueDate: entry.task.dueDate || null,
        priorityScore: entry.priorityScore,
        reason: 'No available study time configured in your daily window.',
      });
    }
  } else {
    // Greedy extraction: highest-priority tasks claim earliest valid intervals first
    while (!heap.isEmpty()) {
      const entry = heap.pop();
      const chunks = splitDurationIntoChunks(
        entry.remainingMinutes,
        maxSessionMinutes,
        minSessionMinutes
      );

      let placedCount = 0;
      let missedMinutes = 0;
      let missedDeadline = false;
      let dayCursor = 0;

      for (let idx = 0; idx < chunks.length; idx += 1) {
        const chunkDuration = chunks[idx];
        let placed = false;

        for (let d = dayCursor; d < dayKeys.length; d += 1) {
          const dayKey = dayKeys[d];
          const bucket = dayBuckets.get(dayKey);

          const remainingCap = safeDailyCap - bucket.usedMinutes;
          if (remainingCap < Math.min(chunkDuration, minSessionMinutes)) {
            continue;
          }

          if (chunkDuration > remainingCap) {
            continue;
          }

          const interval = findNextFreeInterval(
            bucket.slots,
            windowStart,
            windowEnd,
            chunkDuration,
            breakMinutes
          );

          if (!interval) {
            continue;
          }

          const slot = {
            slotId: `slot_${crypto.randomBytes(6).toString('hex')}`,
            date: dayKey,
            startMinutes: interval.startMinutes,
            endMinutes: interval.endMinutes,
            durationMinutes: chunkDuration,
            taskId: entry.task._id,
            subjectId: entry.subject?._id || null,
            title: entry.title,
            subjectName: entry.subject?.name || 'General',
            subjectColor: entry.subject?.color || '#4F46E5',
            taskType: entry.task.type || 'chapter',
            priority: entry.task.priority || 'medium',
            partIndex: idx + 1,
            totalParts: chunks.length,
            priorityScore: entry.priorityScore,
            scoreBreakdown: entry.scoreBreakdown,
            explanation: entry.explanation,
            locked: false,
            status: 'scheduled',
          };

          bucket.slots.push(slot);
          bucket.slots.sort((a, b) => a.startMinutes - b.startMinutes);
          bucket.usedMinutes += chunkDuration;

          if (entry.dueDateKey && dayKey > entry.dueDateKey) {
            missedDeadline = true;
          }

          placedCount += 1;
          placed = true;
          // Allow multiple chunks of a high-priority task on the same day if capacity remains
          dayCursor = d;
          break;
        }

        if (!placed) {
          missedMinutes += chunkDuration;
        }
      }

      if (missedMinutes > 0) {
        unscheduledTasks.push({
          taskId: entry.task._id,
          title: entry.title,
          remainingMinutes: missedMinutes,
          dueDate: entry.task.dueDate || null,
          priorityScore: entry.priorityScore,
          reason:
            placedCount === 0
              ? 'Not enough free capacity within this planning window.'
              : `${missedMinutes} min could not fit within this planning window.`,
        });
      }

      if (entry.daysToTaskDue < 0) {
        warnings.push(
          `"${entry.title}" is already overdue and was placed at top priority.`
        );
      } else if (missedDeadline) {
        warnings.push(
          `"${entry.title}" could not fully fit before its due date (${entry.dueDateKey}). Consider raising daily study hours or splitting scope.`
        );
      }
    }
  }

  if (unscheduledTasks.length > 0) {
    const totalOverflow = unscheduledTasks.reduce((sum, t) => sum + t.remainingMinutes, 0);
    warnings.unshift(
      `Workload overload: ${totalOverflow} min across ${unscheduledTasks.length} task(s) could not fit in the ${safeDays}-day plan.`
    );
  }

  const slots = [];
  for (const dayKey of dayKeys) {
    const bucket = dayBuckets.get(dayKey);
    bucket.slots.sort((a, b) => a.startMinutes - b.startMinutes);
    slots.push(...bucket.slots);
  }

  return {
    slots,
    warnings: Array.from(new Set(warnings)),
    unscheduledTasks,
    meta: {
      daysPlanned: safeDays,
      dailyCapMinutes: safeDailyCap,
      totalScheduledMinutes: slots.reduce((sum, s) => sum + s.durationMinutes, 0),
      totalUnscheduledMinutes: unscheduledTasks.reduce((sum, t) => sum + t.remainingMinutes, 0),
    },
  };
}

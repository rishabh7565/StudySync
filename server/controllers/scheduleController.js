import Schedule from '../models/Schedule.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import Exam from '../models/Exam.js';
import StudySession from '../models/StudySession.js';
import UserPreference from '../models/UserPreference.js';
import { generateStudySchedule, hasSlotConflict } from '../algorithms/scheduler.js';
import { diffDays, startOfWeekMonday, toDateKey } from '../utils/dates.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';
import { dateKeySchema } from '../validators/common.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function planDate(body, weekStartDate, days) {
  const today = body.today || toDateKey();
  if (diffDays(weekStartDate, today) >= days) {
    throw badRequest('This plan has ended. Select the current week or a future week.');
  }
  return today;
}

function resolveWeekStart(rawDate) {
  if (rawDate !== undefined) {
    if (!dateKeySchema.safeParse(rawDate).success) throw badRequest('Invalid plan start date.');
    return rawDate;
  }
  return toDateKey(startOfWeekMonday(new Date()));
}

async function loadSchedulerInputs(userId, weekStartDate) {
  const [prefs, subjects, topics, tasks, exams, existingSchedule] = await Promise.all([
    UserPreference.findOne({ userId }).lean(),
    Subject.find({ userId }).lean(),
    Topic.find({ userId }).lean(),
    Task.find({ userId, status: { $ne: 'completed' } }).lean(),
    Exam.find({ userId }).lean(),
    Schedule.findOne({ userId, weekStartDate }),
  ]);

  return { prefs, subjects, topics, tasks, exams, existingSchedule };
}

export const getSchedule = asyncHandler(async (req, res) => {
  const weekStartDate = resolveWeekStart(req.query.weekStartDate);
  const [schedule, prefs] = await Promise.all([
    Schedule.findOne({ userId: req.user._id, weekStartDate }).lean(),
    UserPreference.findOne({ userId: req.user._id }).lean(),
  ]);

  res.json({
    success: true,
    data: {
      weekStartDate,
      schedule: schedule || null,
      preferences: prefs || null,
    },
  });
});

export const generateSchedule = asyncHandler(async (req, res) => {
  const weekStartDate = resolveWeekStart(req.body.weekStartDate);
  const { prefs, subjects, topics, tasks, exams, existingSchedule } = await loadSchedulerInputs(
    req.user._id,
    weekStartDate
  );

  const days = req.body.days || 7;
  const today = planDate(req.body, weekStartDate, days);
  const dailyCapMinutes = req.body.dailyCapMinutes ?? prefs?.dailyGoalMinutes ?? 240;
  const preferredStartHour = req.body.preferredStartHour ?? prefs?.preferredStartHour ?? 9;
  const preferredEndHour = req.body.preferredEndHour ?? prefs?.preferredEndHour ?? 22;
  const maxSessionMinutes = req.body.maxSessionMinutes ?? prefs?.maxSessionMinutes ?? 90;
  const breakMinutes = req.body.breakMinutes ?? prefs?.breakMinutes ?? 15;

  if (preferredEndHour <= preferredStartHour) {
    throw badRequest('Preferred end hour must be after preferred start hour.');
  }

  // Preserve manually locked slots and already completed slots on regeneration
  const preservedSlots = existingSchedule
    ? existingSchedule.slots
        .filter((s) => s.locked || s.status === 'completed')
        .map((s) => s.toObject())
    : [];

  if (preservedSlots.some((slot) => diffDays(weekStartDate, slot.date) >= days)) {
    throw conflict('This shorter plan would remove locked or completed sessions.');
  }
  const result = generateStudySchedule({
    tasks,
    subjects,
    topics,
    exams,
    lockedSlots: preservedSlots,
    startDate: weekStartDate,
    days,
    dailyCapMinutes,
    preferredStartHour,
    preferredEndHour,
    maxSessionMinutes,
    breakMinutes,
    referenceDate: today,
    earliestDate: today,
  });

  const saved = await Schedule.findOneAndUpdate(
    { userId: req.user._id, weekStartDate },
    {
      $set: {
        days,
        dailyCapMinutes,
        generatedAt: new Date(),
        slots: result.slots,
        warnings: result.warnings,
        unscheduledTasks: result.unscheduledTasks,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    message: 'Smart study schedule generated.',
    data: {
      schedule: saved.toJSON(),
      meta: result.meta,
    },
  });
});

export const updateScheduleSlot = asyncHandler(async (req, res) => {
  const { weekStartDate: rawWeek, slotId } = req.params;
  const weekStartDate = resolveWeekStart(rawWeek);

  const schedule = await Schedule.findOne({ userId: req.user._id, weekStartDate });
  if (!schedule) throw notFound('Schedule not found for this week.');

  const slot = schedule.slots.find((s) => s.slotId === slotId);
  if (!slot) throw notFound('Study slot not found.');

  const nextDate = req.body.date ?? slot.date;
  const nextStart = req.body.startMinutes ?? slot.startMinutes;
  const nextEnd = req.body.endMinutes ?? slot.endMinutes;

  if (nextEnd <= nextStart) {
    throw badRequest('End time must be after start time.');
  }

  const timeChanged =
    req.body.date !== undefined ||
    req.body.startMinutes !== undefined ||
    req.body.endMinutes !== undefined;

  if (timeChanged) {
    const offset = diffDays(weekStartDate, nextDate);
    if (offset < 0 || offset >= schedule.days) throw badRequest('Choose a day inside this plan.');
    if (nextEnd - nextStart < 5 || nextEnd - nextStart > 480) {
      throw badRequest('Sessions must be between 5 and 480 minutes.');
    }
    const sameDaySlots = schedule.slots.filter((s) => s.date === nextDate);
    if (hasSlotConflict(sameDaySlots, nextStart, nextEnd, slot.slotId)) {
      throw conflict('This time overlaps with another scheduled study session on that day.');
    }
    slot.date = nextDate;
    slot.startMinutes = nextStart;
    slot.endMinutes = nextEnd;
    slot.durationMinutes = nextEnd - nextStart;
    // Automatically lock manually adjusted slots so regeneration keeps user's choice
    if (req.body.locked === undefined) {
      slot.locked = true;
    }
  }

  if (req.body.locked !== undefined) {
    slot.locked = req.body.locked;
  }

  const previousStatus = slot.status;
  if (req.body.status !== undefined) {
    slot.status = req.body.status;
  }

  await schedule.save();

  // Optional side-effects when marking a slot completed or missed
  if (req.body.status === 'missed' && previousStatus !== 'missed' && slot.taskId) {
    await Task.findOneAndUpdate(
      { _id: slot.taskId, userId: req.user._id },
      { $inc: { missedCount: 1 } }
    );
  }

  let loggedSession = null;
  if (req.body.status === 'completed' && previousStatus !== 'completed' && req.body.logSession) {
    const endedAt = new Date();
    const startedAt = new Date(endedAt.getTime() - slot.durationMinutes * 60 * 1000);
    const clientSessionId = `slot_${slot.slotId}`;

    loggedSession = await StudySession.findOneAndUpdate(
      { userId: req.user._id, clientSessionId },
      {
        $setOnInsert: {
          userId: req.user._id,
          subjectId: slot.subjectId || null,
          taskId: slot.taskId || null,
          scheduleSlotId: slot.slotId,
          mode: 'scheduled',
          durationMinutes: slot.durationMinutes,
          startedAt,
          endedAt,
          notes: `Completed scheduled slot: ${slot.title}`,
          clientSessionId,
        },
      },
      { upsert: true, new: true }
    );
  }

  res.json({
    success: true,
    message: 'Schedule slot updated.',
    data: {
      schedule: schedule.toJSON(),
      loggedSession,
    },
  });
});

export const rescheduleMissedSlots = asyncHandler(async (req, res) => {
  const weekStartDate = resolveWeekStart(req.body.weekStartDate);
  const { prefs, subjects, topics, tasks, exams, existingSchedule } = await loadSchedulerInputs(
    req.user._id,
    weekStartDate
  );

  if (!existingSchedule) {
    throw notFound('No schedule found for this week. Generate a schedule first.');
  }

  // Marking a slot missed already recorded the penalty. Replanning must not add it again.
  const days = existingSchedule.days || 7;
  const today = planDate(req.body, weekStartDate, days);
  const preservedSlots = existingSchedule.slots
    .filter((s) => (s.locked && s.status !== 'missed') || s.status === 'completed')
    .map((s) => s.toObject());

  const result = generateStudySchedule({
    tasks,
    subjects,
    topics,
    exams,
    lockedSlots: preservedSlots,
    startDate: weekStartDate,
    days,
    dailyCapMinutes: existingSchedule.dailyCapMinutes,
    preferredStartHour: prefs?.preferredStartHour ?? 9,
    preferredEndHour: prefs?.preferredEndHour ?? 22,
    maxSessionMinutes: prefs?.maxSessionMinutes ?? 90,
    breakMinutes: prefs?.breakMinutes ?? 15,
    referenceDate: today,
    earliestDate: today,
  });

  existingSchedule.slots = result.slots;
  existingSchedule.warnings = result.warnings;
  existingSchedule.unscheduledTasks = result.unscheduledTasks;
  existingSchedule.generatedAt = new Date();
  await existingSchedule.save();

  res.json({
    success: true,
    message: 'Incomplete and missed tasks rescheduled.',
    data: {
      schedule: existingSchedule.toJSON(),
      meta: result.meta,
    },
  });
});

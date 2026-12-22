import UserPreference from '../models/UserPreference.js';
import { badRequest } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPreferences = asyncHandler(async (req, res) => {
  let preferences = await UserPreference.findOne({ userId: req.user._id });
  if (!preferences) {
    preferences = await UserPreference.create({ userId: req.user._id });
  }
  res.json({
    success: true,
    data: { preferences: preferences.toJSON() },
  });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  let preferences = await UserPreference.findOne({ userId: req.user._id });
  if (!preferences) {
    preferences = await UserPreference.create({ userId: req.user._id });
  }

  const {
    dailyGoalMinutes,
    preferredStartHour,
    preferredEndHour,
    maxSessionMinutes,
    breakMinutes,
    theme,
    notifications,
    pomodoro,
  } = req.body;

  const nextStart = preferredStartHour ?? preferences.preferredStartHour;
  const nextEnd = preferredEndHour ?? preferences.preferredEndHour;
  if (nextEnd <= nextStart) {
    throw badRequest('Preferred end hour must be later than preferred start hour.');
  }

  if (dailyGoalMinutes !== undefined) preferences.dailyGoalMinutes = dailyGoalMinutes;
  if (preferredStartHour !== undefined) preferences.preferredStartHour = preferredStartHour;
  if (preferredEndHour !== undefined) preferences.preferredEndHour = preferredEndHour;
  if (maxSessionMinutes !== undefined) preferences.maxSessionMinutes = maxSessionMinutes;
  if (breakMinutes !== undefined) preferences.breakMinutes = breakMinutes;
  if (theme !== undefined) preferences.theme = theme;

  if (notifications) {
    preferences.notifications = {
      ...preferences.toObject().notifications,
      ...notifications,
    };
  }

  if (pomodoro) {
    preferences.pomodoro = {
      ...preferences.toObject().pomodoro,
      ...pomodoro,
    };
  }

  await preferences.save();

  res.json({
    success: true,
    message: 'Preferences saved.',
    data: { preferences: preferences.toJSON() },
  });
});

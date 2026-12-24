import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import UserPreference from '../models/UserPreference.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import StudySession from '../models/StudySession.js';
import Schedule from '../models/Schedule.js';
import Assignment from '../models/Assignment.js';
import Exam from '../models/Exam.js';
import Note from '../models/Note.js';
import { setAuthCookies, clearAuthCookies } from '../utils/jwt.js';
import { conflict, unauthorized } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const BCRYPT_ROUNDS = 10;

async function ensurePreferences(userId) {
  let prefs = await UserPreference.findOne({ userId });
  if (!prefs) {
    prefs = await UserPreference.create({ userId });
  }
  return prefs;
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, university, semester } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw conflict('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    university: university || '',
    semester: semester || '',
    lastLoginAt: new Date(),
  });

  const preferences = await UserPreference.create({ userId: user._id });
  const csrfToken = setAuthCookies(res, user._id, user.sessionVersion);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      user: user.toJSON(),
      preferences: preferences.toJSON(),
      csrfToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw unauthorized('Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw unauthorized('Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const preferences = await ensurePreferences(user._id);
  const csrfToken = setAuthCookies(res, user._id, user.sessionVersion);

  res.json({
    success: true,
    message: 'Welcome back to StudySync.',
    data: {
      user: user.toJSON(),
      preferences: preferences.toJSON(),
      csrfToken,
    },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const preferences = await ensurePreferences(req.user._id);
  res.json({
    success: true,
    data: {
      user: req.user.toJSON(),
      preferences: preferences.toJSON(),
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'bio', 'university', 'semester'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: user.toJSON() },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw unauthorized('Account not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw unauthorized('Current password is incorrect.');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const changed = await User.findOneAndUpdate(
    { _id: user._id, passwordHash: user.passwordHash },
    { $set: { passwordHash }, $inc: { sessionVersion: 1 } },
    { new: true }
  );
  if (!changed) throw unauthorized('Please sign in again.');
  user.sessionVersion = changed.sessionVersion;

  // Rotate auth and CSRF cookies after password change
  const csrfToken = setAuthCookies(res, user._id, user.sessionVersion);

  res.json({
    success: true,
    message: 'Password changed successfully.',
    data: { csrfToken },
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw unauthorized('Account not found.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw unauthorized('Password is incorrect. Account was not deleted.');
  }

  const userId = user._id;

  // Cascade delete all records owned by this user
  await Promise.all([
    Topic.deleteMany({ userId }),
    Task.deleteMany({ userId }),
    StudySession.deleteMany({ userId }),
    Schedule.deleteMany({ userId }),
    Assignment.deleteMany({ userId }),
    Exam.deleteMany({ userId }),
    Note.deleteMany({ userId }),
    Subject.deleteMany({ userId }),
    UserPreference.deleteMany({ userId }),
  ]);

  await User.deleteOne({ _id: userId });
  clearAuthCookies(res);

  res.json({
    success: true,
    message: 'Your account and all associated data have been permanently deleted.',
  });
});

import mongoose from 'mongoose';

const userPreferenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    dailyGoalMinutes: {
      type: Number,
      default: 240,
      min: [30, 'Daily goal must be at least 30 minutes'],
      max: [960, 'Daily goal cannot exceed 16 hours'],
    },
    preferredStartHour: {
      type: Number,
      default: 9,
      min: 0,
      max: 23,
    },
    preferredEndHour: {
      type: Number,
      default: 22,
      min: 1,
      max: 24,
    },
    maxSessionMinutes: {
      type: Number,
      default: 90,
      min: 25,
      max: 180,
    },
    breakMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 60,
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system',
    },
    notifications: {
      deadlines: { type: Boolean, default: true },
      dailySummary: { type: Boolean, default: true },
      sound: { type: Boolean, default: true },
    },
    pomodoro: {
      focusMinutes: { type: Number, default: 25, min: 5, max: 120 },
      shortBreakMinutes: { type: Number, default: 5, min: 1, max: 30 },
      longBreakMinutes: { type: Number, default: 15, min: 5, max: 60 },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const UserPreference = mongoose.model('UserPreference', userPreferenceSchema);
export default UserPreference;

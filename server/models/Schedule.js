import mongoose from 'mongoose';

const scoreBreakdownSchema = new mongoose.Schema(
  {
    urgency: { type: Number, default: 0 },
    examProximity: { type: Number, default: 0 },
    userPriority: { type: Number, default: 0 },
    difficulty: { type: Number, default: 0 },
    remainingSyllabus: { type: Number, default: 0 },
    missedPenalty: { type: Number, default: 0 },
  },
  { _id: false }
);

const scheduleSlotSchema = new mongoose.Schema(
  {
    slotId: {
      type: String,
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    startMinutes: {
      type: Number, // Minutes from midnight (0..1440)
      required: true,
      min: 0,
      max: 1440,
    },
    endMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 480,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    subjectName: {
      type: String,
      default: 'General',
    },
    subjectColor: {
      type: String,
      default: '#4F46E5',
    },
    taskType: {
      type: String,
      default: 'chapter',
    },
    priority: {
      type: String,
      default: 'medium',
    },
    partIndex: {
      type: Number,
      default: 1,
    },
    totalParts: {
      type: Number,
      default: 1,
    },
    priorityScore: {
      type: Number,
      default: 0,
    },
    scoreBreakdown: {
      type: scoreBreakdownSchema,
      default: () => ({}),
    },
    explanation: {
      type: [String],
      default: [],
    },
    locked: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'missed'],
      default: 'scheduled',
    },
  },
  { _id: false }
);

const unscheduledTaskSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    title: { type: String, required: true },
    remainingMinutes: { type: Number, required: true },
    dueDate: { type: Date, default: null },
    priorityScore: { type: Number, default: 0 },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const scheduleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    weekStartDate: {
      type: String, // YYYY-MM-DD (Monday)
      required: true,
    },
    days: { type: Number, min: 1, max: 14, default: 7 },
    dailyCapMinutes: {
      type: Number,
      required: true,
      default: 240,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
    slots: {
      type: [scheduleSlotSchema],
      default: [],
    },
    warnings: {
      type: [String],
      default: [],
    },
    unscheduledTasks: {
      type: [unscheduledTaskSchema],
      default: [],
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

scheduleSchema.index({ userId: 1, weekStartDate: 1 }, { unique: true });

const Schedule = mongoose.model('Schedule', scheduleSchema);
export default Schedule;

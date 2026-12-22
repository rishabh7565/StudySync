import mongoose from 'mongoose';

const SESSION_MODES = ['pomodoro', 'custom', 'manual', 'scheduled'];

const studySessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    scheduleSlotId: {
      type: String,
      default: null,
    },
    mode: {
      type: String,
      enum: SESSION_MODES,
      default: 'pomodoro',
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Session duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [600, 'Duration cannot exceed 10 hours'],
    },
    startedAt: {
      type: Date,
      required: true,
    },
    endedAt: {
      type: Date,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [400, 'Session notes cannot exceed 400 characters'],
      default: '',
    },
    // Idempotency key sent by timer client to prevent accidental duplicate saves
    clientSessionId: {
      type: String,
      trim: true,
      default: undefined,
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

studySessionSchema.index({ userId: 1, endedAt: -1 });
studySessionSchema.index({ userId: 1, subjectId: 1, endedAt: -1 });
studySessionSchema.index(
  { userId: 1, clientSessionId: 1 },
  { unique: true, sparse: true }
);

export { SESSION_MODES };
const StudySession = mongoose.model('StudySession', studySessionSchema);
export default StudySession;

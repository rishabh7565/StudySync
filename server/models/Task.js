import mongoose from 'mongoose';

const TASK_TYPES = ['lecture', 'chapter', 'assignment', 'revision', 'practical'];
const TASK_PRIORITIES = ['low', 'medium', 'high', 'critical'];
const TASK_STATUSES = ['pending', 'in-progress', 'completed'];

const taskSchema = new mongoose.Schema(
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
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [2, 'Task title must be at least 2 characters'],
      maxlength: [160, 'Task title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
      default: '',
    },
    type: {
      type: String,
      enum: TASK_TYPES,
      default: 'chapter',
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'medium',
    },
    estimatedMinutes: {
      type: Number,
      required: true,
      min: [15, 'Estimated time must be at least 15 minutes'],
      max: [1200, 'Estimated time cannot exceed 20 hours'],
      default: 60,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'pending',
    },
    missedCount: {
      type: Number,
      default: 0,
      min: 0,
      max: 20,
    },
    completedAt: {
      type: Date,
      default: null,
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

taskSchema.index({ userId: 1, status: 1, dueDate: 1 });
taskSchema.index({ userId: 1, priority: 1, status: 1 });
taskSchema.index({ userId: 1, completedAt: -1 });

export { TASK_TYPES, TASK_PRIORITIES, TASK_STATUSES };
const Task = mongoose.model('Task', taskSchema);
export default Task;

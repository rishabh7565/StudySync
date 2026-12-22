import mongoose from 'mongoose';

const ASSIGNMENT_STATUSES = ['pending', 'in-progress', 'submitted'];

const assignmentSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [800, 'Description cannot exceed 800 characters'],
      default: '',
    },
    dueDate: {
      type: Date,
      required: [true, 'Submission deadline is required'],
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ASSIGNMENT_STATUSES,
      default: 'pending',
    },
    maxMarks: {
      type: Number,
      min: 0,
      max: 1000,
      default: null,
    },
    weightage: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    submissionUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    submittedAt: {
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

assignmentSchema.index({ userId: 1, dueDate: 1 });
assignmentSchema.index({ userId: 1, status: 1, dueDate: 1 });

export { ASSIGNMENT_STATUSES };
const Assignment = mongoose.model('Assignment', assignmentSchema);
export default Assignment;

import mongoose from 'mongoose';

const EXAM_TYPES = ['midsem', 'endsem', 'quiz', 'lab', 'viva', 'other'];

const examSchema = new mongoose.Schema(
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
      required: [true, 'Exam title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    examType: {
      type: String,
      enum: EXAM_TYPES,
      default: 'midsem',
    },
    examDate: {
      type: Date,
      required: [true, 'Exam date is required'],
    },
    startTime: {
      type: String,
      trim: true,
      default: '09:30',
      match: [/^\d{2}:\d{2}$/, 'Start time must use HH:MM format'],
    },
    durationMinutes: {
      type: Number,
      default: 120,
      min: 15,
      max: 480,
    },
    venue: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    syllabusNotes: {
      type: String,
      trim: true,
      maxlength: 800,
      default: '',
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

examSchema.index({ userId: 1, examDate: 1 });

export { EXAM_TYPES };
const Exam = mongoose.model('Exam', examSchema);
export default Exam;

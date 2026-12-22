import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    moduleName: {
      type: String,
      trim: true,
      maxlength: [100, 'Module name cannot exceed 100 characters'],
      default: 'General',
    },
    title: {
      type: String,
      required: [true, 'Topic title is required'],
      trim: true,
      minlength: [2, 'Topic title must be at least 2 characters'],
      maxlength: [140, 'Topic title cannot exceed 140 characters'],
    },
    estimatedMinutes: {
      type: Number,
      default: 45,
      min: [5, 'Estimated duration must be at least 5 minutes'],
      max: [600, 'Estimated duration cannot exceed 10 hours'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    order: {
      type: Number,
      default: 0,
      min: 0,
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

topicSchema.index({ userId: 1, subjectId: 1, moduleName: 1, order: 1 });
topicSchema.index({ userId: 1, completed: 1, completedAt: -1 });

const Topic = mongoose.model('Topic', topicSchema);
export default Topic;

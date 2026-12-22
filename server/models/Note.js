import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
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
      required: [true, 'Note title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    content: {
      type: String,
      default: '',
      maxlength: [50000, 'Note content cannot exceed 50,000 characters'],
    },
    tags: {
      type: [String],
      default: [],
      set(values) {
        if (!Array.isArray(values)) return [];
        const unique = new Set(
          values
            .map((v) => String(v).trim().toLowerCase())
            .filter((v) => v.length > 0 && v.length <= 32)
        );
        return Array.from(unique).slice(0, 12);
      },
    },
    pinned: {
      type: Boolean,
      default: false,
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

noteSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });
noteSchema.index({ userId: 1, subjectId: 1, updatedAt: -1 });
noteSchema.index({ userId: 1, tags: 1 });

const Note = mongoose.model('Note', noteSchema);
export default Note;

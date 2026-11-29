import mongoose from 'mongoose';

const generationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['resume', 'interview'], required: true },
  targetRole: { type: String, required: true, trim: true, maxlength: 120 },
  mode: { type: String, enum: ['live', 'demo'], default: 'demo' },
  provider: { type: String, default: 'demo' },
  inputSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
  content: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true });

generationSchema.index({ user: 1, createdAt: -1 });
generationSchema.index({ type: 1, createdAt: -1 });

export default mongoose.model('Generation', generationSchema);

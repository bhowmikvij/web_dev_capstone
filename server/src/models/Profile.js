import mongoose from 'mongoose';
const profileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  education: { type: String, trim: true, maxlength: 2000, default: '' },
  skills: { type: [String], validate: v => v.length <= 40, default: [] },
  experience: { type: String, trim: true, maxlength: 5000, default: '' },
  targetRole: { type: String, trim: true, required: true, maxlength: 120 }
}, { timestamps: true });
export default mongoose.model('Profile', profileSchema);

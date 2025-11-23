import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['captain', 'player'], default: 'player' },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
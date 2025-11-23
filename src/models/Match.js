import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    opponentName: { type: String, required: true },
    venue: { type: String, required: true },
    matchDate: { type: Date, required: true },
    notes: { type: String },
    playingXI: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  { timestamps: true }
);

export default mongoose.model('Match', matchSchema);
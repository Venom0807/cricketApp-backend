import express from 'express';
import bcrypt from 'bcryptjs';
import auth from '../middleware/auth.js';
import captainOnly from '../middleware/captainOnly.js';
import User from '../models/User.js';
import Team from '../models/Team.js';

const router = express.Router();

router.use(auth);

router.get('/members', captainOnly, async (req, res) => {
  try {
    const members = await User.find({ team: req.user.team._id, role: 'player' }).select('_id name email role');
    res.json(members);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/members', captainOnly, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Missing fields' });
    }
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const player = await User.create({ name, email, passwordHash, role: 'player', team: req.user.team._id });
    await Team.findByIdAndUpdate(req.user.team._id, { $addToSet: { members: player._id } });
    res.status(201).json({ _id: player._id, name: player.name, email: player.email, role: player.role });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/members/:memberId', captainOnly, async (req, res) => {
  try {
    const { memberId } = req.params;
    const player = await User.findById(memberId);
    if (!player || String(player.team) !== String(req.user.team._id) || player.role !== 'player') {
      return res.status(404).json({ message: 'Member not found' });
    }
    await Team.findByIdAndUpdate(req.user.team._id, { $pull: { members: player._id } });
    await User.findByIdAndDelete(player._id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/playingxi', async (req, res) => {
  try {
    const team = await Team.findById(req.user.team._id).populate({ path: 'playingXI', select: 'name' });
    res.json(team.playingXI || []);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/playingxi', captainOnly, async (req, res) => {
  try {
    const { playingXI } = req.body;
    if (!Array.isArray(playingXI) || playingXI.length !== 11) {
      return res.status(400).json({ message: 'playingXI must be 11 players' });
    }
    const validPlayers = await User.find({ _id: { $in: playingXI }, team: req.user.team._id, role: 'player' }).select('_id');
    if (validPlayers.length !== 11) {
      return res.status(400).json({ message: 'Invalid players selected' });
    }
    const ids = validPlayers.map((p) => p._id);
    await Team.findByIdAndUpdate(req.user.team._id, { playingXI: ids }, { new: true });
    const team = await Team.findById(req.user.team._id).populate({ path: 'playingXI', select: 'name' });
    res.json(team.playingXI);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
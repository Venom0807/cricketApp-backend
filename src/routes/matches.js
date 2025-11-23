import express from 'express';
import auth from '../middleware/auth.js';
import captainOnly from '../middleware/captainOnly.js';
import Match from '../models/Match.js';
import User from '../models/User.js';

const router = express.Router();

router.use(auth);

router.post('/', captainOnly, async (req, res) => {
  try {
    const { opponentName, venue, matchDate, notes } = req.body;
    if (!opponentName || !venue || !matchDate) {
      return res.status(400).json({ message: 'Missing fields' });
    }
    const match = await Match.create({ team: req.user.team._id, opponentName, venue, matchDate, notes });
    res.status(201).json(match);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id', captainOnly, async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match || String(match.team) !== String(req.user.team._id)) {
      return res.status(404).json({ message: 'Match not found' });
    }
    const { opponentName, venue, matchDate, notes } = req.body;
    if (opponentName !== undefined) match.opponentName = opponentName;
    if (venue !== undefined) match.venue = venue;
    if (matchDate !== undefined) match.matchDate = matchDate;
    if (notes !== undefined) match.notes = notes;
    await match.save();
    res.json(match);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', captainOnly, async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match || String(match.team) !== String(req.user.team._id)) {
      return res.status(404).json({ message: 'Match not found' });
    }
    await match.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/squad', captainOnly, async (req, res) => {
  try {
    const { playingXI } = req.body;
    const match = await Match.findById(req.params.id);
    if (!match || String(match.team) !== String(req.user.team._id)) {
      return res.status(404).json({ message: 'Match not found' });
    }
    if (!Array.isArray(playingXI)) {
      return res.status(400).json({ message: 'Invalid playingXI' });
    }
    const validPlayers = await User.find({ _id: { $in: playingXI }, team: req.user.team._id, role: 'player' }).select('_id');
    match.playingXI = validPlayers.map((u) => u._id);
    await match.save();
    res.json(match);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/upcoming', async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const match = await Match.findOne({ team: req.user.team._id, matchDate: { $gte: todayStart } })
      .sort({ matchDate: 1 })
      .populate({ path: 'playingXI', select: 'name' });
    if (!match) return res.json(null);
    res.json(match);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/all', async (req, res) => {
  try {
    const matches = await Match.find({ team: req.user.team._id })
      .sort({ matchDate: 1 })
      .populate({ path: 'playingXI', select: 'name' });
    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
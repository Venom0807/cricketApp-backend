import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Team from '../models/Team.js';

dotenv.config();

const router = express.Router();

router.post('/register-captain', async (req, res) => {
  try {
    const { name, email, password, teamName } = req.body;
    if (!name || !email || !password || !teamName) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already in use' });

    const team = await Team.create({ name: teamName });
    const passwordHash = await bcrypt.hash(password, 10);
    const captain = await User.create({ name, email, passwordHash, role: 'captain', team: team._id });
    team.captain = captain._id;
    await team.save();

    const token = jwt.sign({ id: captain._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      token,
      user: { _id: captain._id, name: captain.name, email: captain.email, role: captain.role }
    });
  } catch (err) {
    console.error('register-captain error:', err?.message || err);
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { _id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error('login error:', err?.message || err);
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

export default router;
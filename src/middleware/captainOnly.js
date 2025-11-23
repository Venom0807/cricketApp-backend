export default function captainOnly(req, res, next) {
  if (!req.user || req.user.role !== 'captain') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
}
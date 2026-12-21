import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

export function signToken(admin) {
  return jwt.sign({ sub: admin._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Not signed in' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(payload.sub);
    if (!admin) return res.status(401).json({ error: 'Account not found' });
    req.admin = admin;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired, please sign in again' });
  }
}

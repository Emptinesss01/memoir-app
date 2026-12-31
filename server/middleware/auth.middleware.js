import { verifyAccessToken } from '../utils/tokens.js';
import db from '../database/index.js';
import { COOKIE_NAME } from '../controllers/auth.controller.js';

export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ errors: { auth: 'Authentication required.' } });

  try {
    const payload = verifyAccessToken(token);
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(payload.sub);
    if (!user) return res.status(401).json({ errors: { auth: 'Account not found.' } });
    req.userId = user.id;
    return next();
  } catch {
    return res.status(401).json({ errors: { auth: 'Session expired. Please sign in again.' } });
  }
}

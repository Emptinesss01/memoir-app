import { validateRegistration, validateLogin } from '../utils/validation.js';
import { hashPassword, verifyPassword } from '../services/auth.service.js';
import { signAccessToken } from '../utils/tokens.js';
import db from '../database/index.js';

const COOKIE_NAME = 'memoir_token';
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

function publicUser(user) {
  return { id: user.id, email: user.email, displayName: user.display_name };
}

export function register(req, res) {
  const { errors, value } = validateRegistration(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(value.email);
  if (existing) return res.status(409).json({ errors: { email: 'An account with this email already exists.' } });

  const registerUser = db.transaction(() => {
    const result = db.prepare(
      'INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)'
    ).run(value.email, hashPassword(value.password), value.displayName);
    db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(result.lastInsertRowid);
    return db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  });

  const user = registerUser();
  res.cookie(COOKIE_NAME, signAccessToken(user), COOKIE_OPTIONS);
  return res.status(201).json({ user: publicUser(user) });
}

export function login(req, res) {
  const { errors } = validateLogin(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email.trim().toLowerCase());
  if (!user || !verifyPassword(req.body.password, user.password_hash)) {
    return res.status(401).json({ errors: { form: 'Invalid email or password.' } });
  }

  res.cookie(COOKIE_NAME, signAccessToken(user), COOKIE_OPTIONS);
  return res.json({ user: publicUser(user) });
}

export function logout(_req, res) {
  res.clearCookie(COOKIE_NAME, { ...COOKIE_OPTIONS, maxAge: undefined });
  return res.status(204).end();
}

export function getCurrentUser(req, res) {
  const user = db.prepare('SELECT id, email, display_name FROM users WHERE id = ?').get(req.userId);
  if (!user) return res.status(401).json({ errors: { auth: 'Account not found.' } });
  return res.json({ user: publicUser(user) });
}

export { COOKIE_NAME };

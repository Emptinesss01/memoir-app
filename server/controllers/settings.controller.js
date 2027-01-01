import db from '../database/index.js';
import { hashPassword, verifyPassword } from '../services/auth.service.js';

const THEMES = new Set(['light', 'dark']);
const MOODS = new Set(['great', 'good', 'okay', 'low', 'rough', '']);
const EXPORT_TABLES = [
  ['profile', 'SELECT id, email, display_name, created_at, updated_at FROM users WHERE id = ?'],
  ['settings', 'SELECT user_id, theme, default_mood, writing_preferences, updated_at FROM user_settings WHERE user_id = ?'],
  ['categories', 'SELECT * FROM categories WHERE user_id = ?'],
  ['tags', 'SELECT * FROM tags WHERE user_id = ?'],
  ['notes', 'SELECT * FROM notes WHERE user_id = ?'],
  ['noteTags', 'SELECT nt.* FROM note_tags nt JOIN notes n ON n.id = nt.note_id WHERE n.user_id = ?'],
  ['journalEntries', 'SELECT * FROM journal_entries WHERE user_id = ?'],
  ['journalEntryTags', 'SELECT jet.* FROM journal_entry_tags jet JOIN journal_entries je ON je.id = jet.journal_entry_id WHERE je.user_id = ?'],
  ['bookmarkCollections', 'SELECT * FROM bookmark_collections WHERE user_id = ?'],
  ['bookmarks', 'SELECT * FROM bookmarks WHERE user_id = ?'],
  ['bookmarkTags', 'SELECT bt.* FROM bookmark_tags bt JOIN bookmarks b ON b.id = bt.bookmark_id WHERE b.user_id = ?'],
  ['relatedContent', `SELECT rc.* FROM related_content rc
    WHERE EXISTS (SELECT 1 FROM notes n WHERE n.user_id = ? AND ((rc.source_type = 'note' AND rc.source_id = n.id) OR (rc.target_type = 'note' AND rc.target_id = n.id)))
       OR EXISTS (SELECT 1 FROM journal_entries je WHERE je.user_id = ? AND ((rc.source_type = 'journal' AND rc.source_id = je.id) OR (rc.target_type = 'journal' AND rc.target_id = je.id)))`],
  ['recentlyAccessed', 'SELECT * FROM recently_accessed WHERE user_id = ?'],
];

function serializeSettings(row) {
  if (!row) return { theme: 'light', defaultMood: '', writingPreferences: {} };
  let writingPreferences = {};
  try { writingPreferences = JSON.parse(row.writing_preferences || '{}'); } catch { writingPreferences = {}; }
  return { theme: row.theme, defaultMood: row.default_mood || '', writingPreferences };
}

function ensureSettings(userId) {
  db.prepare('INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)').run(userId);
  return db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
}

export function getSettings(req, res) {
  return res.json({ settings: serializeSettings(ensureSettings(req.userId)) });
}

export function updateSettings(req, res) {
  const body = req.body ?? {};
  const current = ensureSettings(req.userId);
  const theme = THEMES.has(body.theme) ? body.theme : current.theme;
  const defaultMood = MOODS.has(body.defaultMood) ? body.defaultMood || null : current.default_mood;
  const writingPreferences = body.writingPreferences && typeof body.writingPreferences === 'object' && !Array.isArray(body.writingPreferences)
    ? JSON.stringify(body.writingPreferences).slice(0, 10000)
    : current.writing_preferences;

  db.prepare(`
    UPDATE user_settings
    SET theme = ?, default_mood = ?, writing_preferences = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE user_id = ?
  `).run(theme, defaultMood, writingPreferences, req.userId);

  return res.json({ settings: serializeSettings(db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(req.userId)) });
}

export function updateProfile(req, res) {
  const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
  if (!displayName || displayName.length > 80) {
    return res.status(400).json({ errors: { displayName: 'Display name must be between 1 and 80 characters.' } });
  }
  db.prepare("UPDATE users SET display_name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(displayName, req.userId);
  const user = db.prepare('SELECT id, email, display_name FROM users WHERE id = ?').get(req.userId);
  return res.json({ user: { id: user.id, email: user.email, displayName: user.display_name } });
}

export function updatePassword(req, res) {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (!currentPassword || !newPassword) return res.status(400).json({ errors: { password: 'Current and new password are required.' } });
  if (newPassword.length < 10 || newPassword.length > 128) return res.status(400).json({ errors: { password: 'New password must be between 10 and 128 characters.' } });

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId);
  if (!verifyPassword(currentPassword, user.password_hash)) {
    return res.status(400).json({ errors: { currentPassword: 'Current password is incorrect.' } });
  }
  db.prepare("UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(hashPassword(newPassword), req.userId);
  return res.status(204).end();
}

export function exportData(req, res) {
  const exportData = { exportedAt: new Date().toISOString(), memoirVersion: '0.1.0' };
  for (const [key, sql] of EXPORT_TABLES) {
    const params = key === 'relatedContent' ? [req.userId, req.userId] : [req.userId];
    exportData[key] = db.prepare(sql).all(...params);
  }
  res.setHeader('Content-Disposition', `attachment; filename="memoir-export-${new Date().toISOString().slice(0, 10)}.json"`);
  return res.json(exportData);
}

export function deleteAccount(req, res) {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) return res.status(400).json({ errors: { password: 'Password is required to delete your account.' } });
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId);
  if (!verifyPassword(password, user.password_hash)) {
    return res.status(400).json({ errors: { password: 'Password is incorrect.' } });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
  res.clearCookie('memoir_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  return res.status(204).end();
}

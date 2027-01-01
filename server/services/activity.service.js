import db from '../database/index.js';

const RECENT_TYPES = new Set(['note', 'journal', 'bookmark']);
const CONTENT_TABLES = { note: 'notes', journal: 'journal_entries', bookmark: 'bookmarks' };
const MAX_RECENT = 12;

export function recordAccess(userId, contentType, contentId) {
  if (!RECENT_TYPES.has(contentType) || !CONTENT_TABLES[contentType]) return;
  db.prepare(`
    INSERT INTO recently_accessed (user_id, content_type, content_id, accessed_at)
    VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ON CONFLICT (user_id, content_type, content_id)
    DO UPDATE SET accessed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  `).run(userId, contentType, contentId);
}

function summarize(type, id) {
  if (type === 'note') {
    const row = db.prepare(`
      SELECT n.id, n.title, n.content, n.updated_at, c.name AS category_name
      FROM notes n LEFT JOIN categories c ON c.id = n.category_id WHERE n.id = ?
    `).get(id);
    if (!row) return null;
    return { id: row.id, title: row.title || 'Untitled note', snippet: (row.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120), date: row.updated_at, meta: row.category_name };
  }
  if (type === 'journal') {
    const row = db.prepare('SELECT id, title, content, entry_date, mood FROM journal_entries WHERE id = ?').get(id);
    if (!row) return null;
    return { id: row.id, title: row.title, snippet: (row.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120), date: row.entry_date, meta: row.mood };
  }
  const row = db.prepare('SELECT id, title, url, description FROM bookmarks WHERE id = ?').get(id);
  if (!row) return null;
  return { id: row.id, title: row.title, snippet: row.description || row.url, date: null, meta: row.url, url: row.url };
}

export function listRecent(req, res) {
  const rows = db.prepare(`
    SELECT content_type, content_id, accessed_at FROM recently_accessed
    WHERE user_id = ? ORDER BY accessed_at DESC LIMIT ?
  `).all(req.userId, MAX_RECENT);

  const items = rows
    .map((row) => {
      const summary = summarize(row.content_type, row.content_id);
      return summary ? { type: row.content_type, accessedAt: row.accessed_at, ...summary } : null;
    })
    .filter(Boolean);

  return res.json({ items });
}

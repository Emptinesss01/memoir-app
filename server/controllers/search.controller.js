import db from '../database/index.js';

const MAX_QUERY_LENGTH = 200;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = new Set(['note', 'journal', 'bookmark']);

function escapeLike(value) {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function dateRange(req) {
  const from = typeof req.query.from === 'string' && DATE_PATTERN.test(req.query.from) ? req.query.from : null;
  const to = typeof req.query.to === 'string' && DATE_PATTERN.test(req.query.to) ? req.query.to : null;
  return { from, to };
}

function snippet(text, query, length = 140) {
  if (!text) return '';
  const plain = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const index = plain.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return plain.slice(0, length);
  const start = Math.max(0, index - 40);
  return `${start > 0 ? '…' : ''}${plain.slice(start, start + length)}${start + length < plain.length ? '…' : ''}`;
}

export function globalSearch(req, res) {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, MAX_QUERY_LENGTH) : '';
  const type = typeof req.query.type === 'string' && TYPES.has(req.query.type) ? req.query.type : null;
  const { from, to } = dateRange(req);
  const results = { notes: [], journal: [], bookmarks: [] };

  if (query) {
    const like = `%${escapeLike(query)}%`;

    if (!type || type === 'note') {
      const conditions = [`n.user_id = ?`, `(n.title LIKE ? ESCAPE '\\' OR n.content LIKE ? ESCAPE '\\' OR EXISTS (
        SELECT 1 FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE nt.note_id = n.id AND t.name LIKE ? ESCAPE '\\'
      ))`];
      const params = [req.userId, like, like, like];
      if (from) { conditions.push(`date(n.updated_at) >= ?`); params.push(from); }
      if (to) { conditions.push(`date(n.updated_at) <= ?`); params.push(to); }
      results.notes = db.prepare(`
        SELECT n.id, n.title, n.content, n.updated_at, c.name AS category_name
        FROM notes n LEFT JOIN categories c ON c.id = n.category_id
        WHERE ${conditions.join(' AND ')} ORDER BY n.updated_at DESC LIMIT 20
      `).all(...params).map((row) => ({
        id: row.id,
        title: row.title,
        snippet: snippet(row.content, query),
        category: row.category_name,
        date: row.updated_at,
      }));
    }

    if (!type || type === 'journal') {
      const conditions = [`user_id = ?`, `(title LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' OR mood LIKE ? ESCAPE '\\' OR EXISTS (
        SELECT 1 FROM journal_entry_tags jet JOIN tags t ON t.id = jet.tag_id WHERE jet.journal_entry_id = journal_entries.id AND t.name LIKE ? ESCAPE '\\'
      ))`];
      const params = [req.userId, like, like, like, like];
      if (from) { conditions.push(`entry_date >= ?`); params.push(from); }
      if (to) { conditions.push(`entry_date <= ?`); params.push(to); }
      results.journal = db.prepare(`
        SELECT id, title, content, entry_date, mood FROM journal_entries
        WHERE ${conditions.join(' AND ')} ORDER BY entry_date DESC LIMIT 20
      `).all(...params).map((row) => ({
        id: row.id,
        title: row.title,
        snippet: snippet(row.content, query),
        mood: row.mood,
        date: row.entry_date,
      }));
    }

    if (!type || type === 'bookmark') {
      const conditions = [`b.user_id = ?`, `(b.title LIKE ? ESCAPE '\\' OR b.url LIKE ? ESCAPE '\\' OR b.description LIKE ? ESCAPE '\\' OR EXISTS (
        SELECT 1 FROM bookmark_tags bt JOIN tags t ON t.id = bt.tag_id WHERE bt.bookmark_id = b.id AND t.name LIKE ? ESCAPE '\\'
      ))`];
      const params = [req.userId, like, like, like, like];
      if (from) { conditions.push(`date(b.updated_at) >= ?`); params.push(from); }
      if (to) { conditions.push(`date(b.updated_at) <= ?`); params.push(to); }
      results.bookmarks = db.prepare(`
        SELECT b.id, b.title, b.url, b.description, b.updated_at, bc.name AS collection_name
        FROM bookmarks b LEFT JOIN bookmark_collections bc ON bc.id = b.collection_id
        WHERE ${conditions.join(' AND ')} ORDER BY b.updated_at DESC LIMIT 20
      `).all(...params).map((row) => ({
        id: row.id,
        title: row.title,
        snippet: row.description ? snippet(row.description, query) : row.url,
        url: row.url,
        collection: row.collection_name,
        date: row.updated_at,
      }));
    }
  }

  return res.json({ results });
}

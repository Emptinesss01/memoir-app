import db from '../database/index.js';
import { sanitizeNoteContent } from '../utils/sanitize.js';
import { getDailyPrompt } from '../utils/prompts.js';
import { isValidEntryDate, validateJournalEntry } from '../utils/validation.js';
import { recordAccess } from '../services/activity.service.js';

const MAX_SEARCH_LENGTH = 200;
const MONTH_PATTERN = /^\d{4}-\d{2}$/;

function syncJournalTags(userId, entryId, tagNames) {
  const deleteStmt = db.prepare('DELETE FROM journal_entry_tags WHERE journal_entry_id = ?');
  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)');
  const findTag = db.prepare('SELECT id FROM tags WHERE user_id = ? AND name = ?');
  const linkStmt = db.prepare('INSERT OR IGNORE INTO journal_entry_tags (journal_entry_id, tag_id) VALUES (?, ?)');

  db.transaction(() => {
    deleteStmt.run(entryId);
    for (const name of tagNames) {
      insertTag.run(userId, name);
      const tag = findTag.get(userId, name);
      if (tag) linkStmt.run(entryId, tag.id);
    }
  })();
}

function tagsForEntry(entryId) {
  return db.prepare(
    `SELECT t.name FROM journal_entry_tags jet JOIN tags t ON t.id = jet.tag_id WHERE jet.journal_entry_id = ? ORDER BY t.name`
  ).all(entryId).map((row) => row.name);
}

function serializeEntry(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    entryDate: row.entry_date,
    mood: row.mood,
    tags: tagsForEntry(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const ENTRY_SELECT = 'SELECT * FROM journal_entries';

function findEntry(userId, id) {
  return db.prepare(`${ENTRY_SELECT} WHERE id = ? AND user_id = ?`).get(id, userId);
}

function dateTitle(entryDate) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${entryDate}T00:00:00Z`));
}

export function getPrompt(_req, res) {
  return res.json(getDailyPrompt());
}

export function listEntries(req, res) {
  const { q = '' } = req.query;
  const conditions = ['user_id = ?'];
  const params = [req.userId];

  const search = typeof q === 'string' ? q.trim().slice(0, MAX_SEARCH_LENGTH) : '';
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
    conditions.push(`(
      title LIKE ? ESCAPE '\\'
      OR content LIKE ? ESCAPE '\\'
      OR mood LIKE ? ESCAPE '\\'
      OR EXISTS (SELECT 1 FROM journal_entry_tags jet JOIN tags t ON t.id = jet.tag_id WHERE jet.journal_entry_id = journal_entries.id AND t.name LIKE ? ESCAPE '\\')
    )`);
    params.push(like, like, like, like);
  }

  const rows = db.prepare(`${ENTRY_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY entry_date DESC LIMIT 500`).all(...params);
  return res.json({ entries: rows.map(serializeEntry) });
}

export function getCalendar(req, res) {
  const month = typeof req.query.month === 'string' ? req.query.month : '';
  if (!MONTH_PATTERN.test(month)) {
    return res.status(400).json({ errors: { month: 'Month must be in YYYY-MM format.' } });
  }
  const rows = db.prepare(
    `SELECT id, entry_date, mood, title FROM journal_entries
     WHERE user_id = ? AND strftime('%Y-%m', entry_date) = ?
     ORDER BY entry_date`
  ).all(req.userId, month);
  return res.json({
    entries: rows.map((row) => ({ id: row.id, entryDate: row.entry_date, mood: row.mood, title: row.title })),
  });
}

export function getEntryByDate(req, res) {
  const { date } = req.params;
  if (!isValidEntryDate(date)) return res.status(400).json({ errors: { date: 'Invalid date.' } });
  const row = db.prepare(`${ENTRY_SELECT} WHERE user_id = ? AND entry_date = ?`).get(req.userId, date);
  return res.json({ entry: row ? serializeEntry(row) : null });
}

export function getEntry(req, res) {
  const row = findEntry(req.userId, req.params.id);
  if (!row) return res.status(404).json({ errors: { entry: 'Journal entry not found.' } });
  recordAccess(req.userId, 'journal', row.id);
  return res.json({ entry: serializeEntry(row) });
}

export function createEntry(req, res) {
  const { errors, value } = validateJournalEntry(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  const title = value.title || dateTitle(value.entryDate);
  const content = sanitizeNoteContent(value.content);

  try {
    const result = db.transaction(() => {
      const insert = db.prepare(
        `INSERT INTO journal_entries (user_id, title, content, entry_date, mood)
         VALUES (?, ?, ?, ?, ?)`
      ).run(req.userId, title, content, value.entryDate, value.mood);
      const entryId = insert.lastInsertRowid;
      syncJournalTags(req.userId, entryId, value.tags);
      return entryId;
    })();

    const row = findEntry(req.userId, result);
    return res.status(201).json({ entry: serializeEntry(row) });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ errors: { entryDate: 'An entry already exists for this date. Edit it instead.' } });
    }
    throw error;
  }
}

export function updateEntry(req, res) {
  const existing = findEntry(req.userId, req.params.id);
  if (!existing) return res.status(404).json({ errors: { entry: 'Journal entry not found.' } });

  const { errors, value } = validateJournalEntry(req.body ?? {}, { partial: true });
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  if (value.entryDate !== undefined && value.entryDate !== existing.entry_date) {
    const clash = db.prepare('SELECT id FROM journal_entries WHERE user_id = ? AND entry_date = ? AND id != ?').get(req.userId, value.entryDate, existing.id);
    if (clash) return res.status(409).json({ errors: { entryDate: 'An entry already exists for this date.' } });
  }

  const columnMap = { title: 'title', content: 'content', entryDate: 'entry_date', mood: 'mood' };
  const fields = [];
  const params = [];
  for (const [key, column] of Object.entries(columnMap)) {
    if (value[key] !== undefined) {
      let val = value[key];
      if (key === 'content') val = sanitizeNoteContent(val);
      fields.push(`${column} = ?`);
      params.push(val);
    }
  }

  db.transaction(() => {
    if (fields.length > 0) {
      db.prepare(`UPDATE journal_entries SET ${fields.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).run(...params, existing.id);
    }
    if (value.tags !== undefined) syncJournalTags(req.userId, existing.id, value.tags);
  })();

  const row = findEntry(req.userId, existing.id);
  return res.json({ entry: serializeEntry(row) });
}

export function deleteEntry(req, res) {
  const existing = findEntry(req.userId, req.params.id);
  if (!existing) return res.status(404).json({ errors: { entry: 'Journal entry not found.' } });
  db.prepare('DELETE FROM journal_entries WHERE id = ?').run(existing.id);
  return res.status(204).end();
}

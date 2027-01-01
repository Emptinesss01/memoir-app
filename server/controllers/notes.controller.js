import db from '../database/index.js';
import { sanitizeNoteContent } from '../utils/sanitize.js';
import { validateNote, validateNotePatch } from '../utils/validation.js';
import { recordAccess } from '../services/activity.service.js';

const MAX_SEARCH_LENGTH = 200;

function categoryExists(userId, categoryId) {
  if (categoryId === null || categoryId === undefined) return true;
  return !!db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?').get(categoryId, userId);
}

function syncTags(userId, noteId, tagNames) {
  const deleteStmt = db.prepare('DELETE FROM note_tags WHERE note_id = ?');
  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)');
  const findTag = db.prepare('SELECT id FROM tags WHERE user_id = ? AND name = ?');
  const linkStmt = db.prepare('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)');

  db.transaction(() => {
    deleteStmt.run(noteId);
    for (const name of tagNames) {
      insertTag.run(userId, name);
      const tag = findTag.get(userId, name);
      if (tag) linkStmt.run(noteId, tag.id);
    }
  })();
}

function tagsForNote(noteId) {
  return db.prepare(
    `SELECT t.name FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE nt.note_id = ? ORDER BY t.name`
  ).all(noteId).map((row) => row.name);
}

function serializeNote(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    categoryId: row.category_id,
    categoryName: row.category_name ?? null,
    categoryColor: row.category_color ?? null,
    tags: tagsForNote(row.id),
    isPinned: !!row.is_pinned,
    isArchived: !!row.is_archived,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const NOTE_SELECT = `
  SELECT n.*, c.name AS category_name, c.color AS category_color
  FROM notes n
  LEFT JOIN categories c ON c.id = n.category_id AND c.user_id = n.user_id
`;

export function listNotes(req, res) {
  const { q = '', pinned, archived } = req.query;
  const conditions = ['n.user_id = ?'];
  const params = [req.userId];

  const isArchived = archived === 'true' || archived === '1' ? 1 : 0;
  conditions.push('n.is_archived = ?');
  params.push(isArchived);

  if (pinned === 'true' || pinned === '1') {
    conditions.push('n.is_pinned = 1');
  }

  const search = typeof q === 'string' ? q.trim().slice(0, MAX_SEARCH_LENGTH) : '';
  if (search) {
    conditions.push(`(
      n.title LIKE ? ESCAPE '\\'
      OR n.content LIKE ? ESCAPE '\\'
      OR EXISTS (SELECT 1 FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE nt.note_id = n.id AND t.name LIKE ? ESCAPE '\\')
      OR EXISTS (SELECT 1 FROM categories c2 WHERE c2.id = n.category_id AND c2.name LIKE ? ESCAPE '\\')
    )`);
    const like = `%${search.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
    params.push(like, like, like, like);
  }

  const rows = db.prepare(`${NOTE_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY n.is_pinned DESC, n.updated_at DESC LIMIT 200`).all(...params);
  return res.json({ notes: rows.map(serializeNote) });
}

export function getNote(req, res) {
  const row = db.prepare(`${NOTE_SELECT} WHERE n.id = ? AND n.user_id = ?`).get(req.params.id, req.userId);
  if (!row) return res.status(404).json({ errors: { note: 'Note not found.' } });
  recordAccess(req.userId, 'note', row.id);
  return res.json({ note: serializeNote(row) });
}

export function createNote(req, res) {
  const { errors, value } = validateNote(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  if (!categoryExists(req.userId, value.categoryId)) {
    return res.status(400).json({ errors: { categoryId: 'Category not found.' } });
  }

  const content = sanitizeNoteContent(value.content);
  const insert = db.transaction(() => {
    const result = db.prepare(
      `INSERT INTO notes (user_id, category_id, title, content, is_pinned, is_archived)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(req.userId, value.categoryId, value.title, content, value.isPinned ? 1 : 0, value.isArchived ? 1 : 0);
    const noteId = result.lastInsertRowid;
    syncTags(req.userId, noteId, value.tags);
    return noteId;
  });

  const noteId = insert();
  const row = db.prepare(`${NOTE_SELECT} WHERE n.id = ?`).get(noteId);
  return res.status(201).json({ note: serializeNote(row) });
}

export function updateNote(req, res) {
  const existing = db.prepare('SELECT id FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ errors: { note: 'Note not found.' } });

  const { errors, value } = validateNotePatch(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  if (value.categoryId !== undefined && !categoryExists(req.userId, value.categoryId)) {
    return res.status(400).json({ errors: { categoryId: 'Category not found.' } });
  }

  const fields = [];
  const params = [];
  const columnMap = { title: 'title', content: 'content', categoryId: 'category_id', isPinned: 'is_pinned', isArchived: 'is_archived' };
  for (const [key, column] of Object.entries(columnMap)) {
    if (value[key] !== undefined) {
      let val = value[key];
      if (key === 'content') val = sanitizeNoteContent(val);
      if (key === 'isPinned' || key === 'isArchived') val = val ? 1 : 0;
      fields.push(`${column} = ?`);
      params.push(val);
    }
  }

  db.transaction(() => {
    if (fields.length > 0) {
      db.prepare(`UPDATE notes SET ${fields.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).run(...params, existing.id);
    }
    if (value.tags !== undefined) syncTags(req.userId, existing.id, value.tags);
  })();

  const row = db.prepare(`${NOTE_SELECT} WHERE n.id = ?`).get(existing.id);
  return res.json({ note: serializeNote(row) });
}

export function deleteNote(req, res) {
  const existing = db.prepare('SELECT id FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ errors: { note: 'Note not found.' } });
  db.prepare('DELETE FROM notes WHERE id = ?').run(existing.id);
  return res.status(204).end();
}

import db from '../database/index.js';
import { validateCategory, validateTag } from '../utils/validation.js';

export function listCategories(req, res) {
  const rows = db.prepare(
    `SELECT c.*, (SELECT COUNT(*) FROM notes n WHERE n.category_id = c.id AND n.user_id = c.user_id AND n.is_archived = 0) AS note_count
     FROM categories c WHERE c.user_id = ? ORDER BY c.name COLLATE NOCASE`
  ).all(req.userId);
  return res.json({
    categories: rows.map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      noteCount: row.note_count,
      createdAt: row.created_at,
    })),
  });
}

export function createCategory(req, res) {
  const { errors, value } = validateCategory(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  try {
    const result = db.prepare('INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)').run(req.userId, value.name, value.color);
    const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ category: { id: row.id, name: row.name, color: row.color, noteCount: 0, createdAt: row.created_at } });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ errors: { name: 'A category with this name already exists.' } });
    }
    throw error;
  }
}

export function deleteCategory(req, res) {
  const existing = db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ errors: { category: 'Category not found.' } });
  db.prepare('DELETE FROM categories WHERE id = ?').run(existing.id);
  return res.status(204).end();
}

export function listTags(req, res) {
  const rows = db.prepare(
    `SELECT t.id, t.name,
       (SELECT COUNT(*) FROM note_tags nt JOIN notes n ON n.id = nt.note_id WHERE nt.tag_id = t.id AND n.user_id = t.user_id AND n.is_archived = 0) AS note_count
     FROM tags t WHERE t.user_id = ? ORDER BY t.name COLLATE NOCASE`
  ).all(req.userId);
  return res.json({ tags: rows.map((row) => ({ id: row.id, name: row.name, noteCount: row.note_count })) });
}

export function createTag(req, res) {
  const { errors, value } = validateTag(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  db.prepare('INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)').run(req.userId, value.name);
  const row = db.prepare('SELECT id, name FROM tags WHERE user_id = ? AND name = ?').get(req.userId, value.name);
  return res.status(201).json({ tag: { id: row.id, name: row.name } });
}

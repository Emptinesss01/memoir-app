import db from '../database/index.js';
import { validateBookmark, validateCollection } from '../utils/validation.js';
import { recordAccess } from '../services/activity.service.js';

const MAX_SEARCH_LENGTH = 200;

function collectionExists(userId, collectionId) {
  if (collectionId === null || collectionId === undefined) return true;
  return !!db.prepare('SELECT id FROM bookmark_collections WHERE id = ? AND user_id = ?').get(collectionId, userId);
}

function syncBookmarkTags(userId, bookmarkId, tagNames) {
  const deleteStmt = db.prepare('DELETE FROM bookmark_tags WHERE bookmark_id = ?');
  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)');
  const findTag = db.prepare('SELECT id FROM tags WHERE user_id = ? AND name = ?');
  const linkStmt = db.prepare('INSERT OR IGNORE INTO bookmark_tags (bookmark_id, tag_id) VALUES (?, ?)');

  db.transaction(() => {
    deleteStmt.run(bookmarkId);
    for (const name of tagNames) {
      insertTag.run(userId, name);
      const tag = findTag.get(userId, name);
      if (tag) linkStmt.run(bookmarkId, tag.id);
    }
  })();
}

function tagsForBookmark(bookmarkId) {
  return db.prepare(
    `SELECT t.name FROM bookmark_tags bt JOIN tags t ON t.id = bt.tag_id WHERE bt.bookmark_id = ? ORDER BY t.name`
  ).all(bookmarkId).map((row) => row.name);
}

function serializeBookmark(row) {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    description: row.description,
    collectionId: row.collection_id,
    collectionName: row.collection_name ?? null,
    tags: tagsForBookmark(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const BOOKMARK_SELECT = `
  SELECT b.*, bc.name AS collection_name
  FROM bookmarks b
  LEFT JOIN bookmark_collections bc ON bc.id = b.collection_id AND bc.user_id = b.user_id
`;

function findBookmark(userId, id) {
  return db.prepare(`${BOOKMARK_SELECT} WHERE b.id = ? AND b.user_id = ?`).get(id, userId);
}

export function listBookmarks(req, res) {
  const { q = '', collectionId } = req.query;
  const conditions = ['b.user_id = ?'];
  const params = [req.userId];

  if (collectionId !== undefined && collectionId !== '') {
    const id = Number(collectionId);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ errors: { collectionId: 'Invalid collection.' } });
    conditions.push('b.collection_id = ?');
    params.push(id);
  }

  const search = typeof q === 'string' ? q.trim().slice(0, MAX_SEARCH_LENGTH) : '';
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
    conditions.push(`(
      b.title LIKE ? ESCAPE '\\'
      OR b.url LIKE ? ESCAPE '\\'
      OR b.description LIKE ? ESCAPE '\\'
      OR EXISTS (SELECT 1 FROM bookmark_tags bt JOIN tags t ON t.id = bt.tag_id WHERE bt.bookmark_id = b.id AND t.name LIKE ? ESCAPE '\\')
      OR EXISTS (SELECT 1 FROM bookmark_collections bc2 WHERE bc2.id = b.collection_id AND bc2.name LIKE ? ESCAPE '\\')
    )`);
    params.push(like, like, like, like, like);
  }

  const rows = db.prepare(`${BOOKMARK_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY b.updated_at DESC LIMIT 500`).all(...params);
  return res.json({ bookmarks: rows.map(serializeBookmark) });
}

export function getBookmark(req, res) {
  const row = findBookmark(req.userId, req.params.id);
  if (!row) return res.status(404).json({ errors: { bookmark: 'Bookmark not found.' } });
  recordAccess(req.userId, 'bookmark', row.id);
  return res.json({ bookmark: serializeBookmark(row) });
}

export function createBookmark(req, res) {
  const { errors, value } = validateBookmark(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  if (!collectionExists(req.userId, value.collectionId)) {
    return res.status(400).json({ errors: { collectionId: 'Collection not found.' } });
  }

  const title = value.title || new URL(value.url).hostname.replace(/^www\./, '');
  const result = db.transaction(() => {
    const insert = db.prepare(
      `INSERT INTO bookmarks (user_id, collection_id, title, url, description)
       VALUES (?, ?, ?, ?, ?)`
    ).run(req.userId, value.collectionId, title, value.url, value.description);
    const bookmarkId = insert.lastInsertRowid;
    syncBookmarkTags(req.userId, bookmarkId, value.tags);
    return bookmarkId;
  })();

  const row = findBookmark(req.userId, result);
  return res.status(201).json({ bookmark: serializeBookmark(row) });
}

export function updateBookmark(req, res) {
  const existing = findBookmark(req.userId, req.params.id);
  if (!existing) return res.status(404).json({ errors: { bookmark: 'Bookmark not found.' } });

  const { errors, value } = validateBookmark(req.body ?? {}, { partial: true });
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  if (value.collectionId !== undefined && value.collectionId !== null && !collectionExists(req.userId, value.collectionId)) {
    return res.status(400).json({ errors: { collectionId: 'Collection not found.' } });
  }

  const columnMap = { title: 'title', url: 'url', description: 'description', collectionId: 'collection_id' };
  const fields = [];
  const params = [];
  for (const [key, column] of Object.entries(columnMap)) {
    if (value[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(value[key]);
    }
  }

  db.transaction(() => {
    if (fields.length > 0) {
      db.prepare(`UPDATE bookmarks SET ${fields.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).run(...params, existing.id);
    }
    if (value.tags !== undefined) syncBookmarkTags(req.userId, existing.id, value.tags);
  })();

  const row = findBookmark(req.userId, existing.id);
  return res.json({ bookmark: serializeBookmark(row) });
}

export function deleteBookmark(req, res) {
  const existing = findBookmark(req.userId, req.params.id);
  if (!existing) return res.status(404).json({ errors: { bookmark: 'Bookmark not found.' } });
  db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existing.id);
  return res.status(204).end();
}

export function listCollections(req, res) {
  const rows = db.prepare(
    `SELECT bc.*,
       (SELECT COUNT(*) FROM bookmarks b WHERE b.collection_id = bc.id AND b.user_id = bc.user_id) AS bookmark_count
     FROM bookmark_collections bc WHERE bc.user_id = ? ORDER BY bc.name COLLATE NOCASE`
  ).all(req.userId);
  return res.json({
    collections: rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      bookmarkCount: row.bookmark_count,
      createdAt: row.created_at,
    })),
  });
}

export function createCollection(req, res) {
  const { errors, value } = validateCollection(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
  try {
    const result = db.prepare('INSERT INTO bookmark_collections (user_id, name, description) VALUES (?, ?, ?)').run(req.userId, value.name, value.description ?? '');
    const row = db.prepare('SELECT * FROM bookmark_collections WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ collection: { id: row.id, name: row.name, description: row.description, bookmarkCount: 0, createdAt: row.created_at } });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ errors: { name: 'A collection with this name already exists.' } });
    }
    throw error;
  }
}

export function updateCollection(req, res) {
  const existing = db.prepare('SELECT id FROM bookmark_collections WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ errors: { collection: 'Collection not found.' } });
  const { errors, value } = validateCollection(req.body ?? {}, { partial: true });
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  const fields = [];
  const params = [];
  if (value.name !== undefined) { fields.push('name = ?'); params.push(value.name); }
  if (value.description !== undefined) { fields.push('description = ?'); params.push(value.description); }
  if (fields.length > 0) {
    try {
      db.prepare(`UPDATE bookmark_collections SET ${fields.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).run(...params, existing.id);
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        return res.status(409).json({ errors: { name: 'A collection with this name already exists.' } });
      }
      throw error;
    }
  }
  const row = db.prepare('SELECT * FROM bookmark_collections WHERE id = ?').get(existing.id);
  const count = db.prepare('SELECT COUNT(*) AS c FROM bookmarks WHERE collection_id = ?').get(existing.id).c;
  return res.json({ collection: { id: row.id, name: row.name, description: row.description, bookmarkCount: count, createdAt: row.created_at } });
}

export function deleteCollection(req, res) {
  const existing = db.prepare('SELECT id FROM bookmark_collections WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ errors: { collection: 'Collection not found.' } });
  db.prepare('DELETE FROM bookmark_collections WHERE id = ?').run(existing.id);
  return res.status(204).end();
}

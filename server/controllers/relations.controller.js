import db from '../database/index.js';

const CONTENT_TYPES = new Set(['note', 'journal']);
const TABLES = { note: 'notes', journal: 'journal_entries' };

function contentExists(userId, type, id) {
  const table = TABLES[type];
  if (!table || !Number.isInteger(id) || id < 1) return false;
  return !!db.prepare(`SELECT id FROM ${table} WHERE id = ? AND user_id = ?`).get(id, userId);
}

function serializeRelation(row) {
  return {
    sourceType: row.source_type,
    sourceId: row.source_id,
    targetType: row.target_type,
    targetId: row.target_id,
    createdAt: row.created_at,
  };
}

function relatedTitle(type, id) {
  if (type === 'note') {
    const row = db.prepare('SELECT title FROM notes WHERE id = ?').get(id);
    return row?.title ?? 'Untitled note';
  }
  const row = db.prepare('SELECT title, entry_date FROM journal_entries WHERE id = ?').get(id);
  return row ? `${row.title} (${row.entry_date})` : 'Journal entry';
}

export function listRelations(req, res) {
  const { type, id } = req.params;
  if (!CONTENT_TYPES.has(type) || !contentExists(req.userId, type, Number(id))) {
    return res.status(404).json({ errors: { relation: 'Content not found.' } });
  }

  const rows = db.prepare(`
    SELECT * FROM related_content
    WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)
    ORDER BY created_at DESC
  `).all(type, id, type, id);

  const relations = rows
    .map((row) => {
      const isSource = row.source_type === type && row.source_id === Number(id);
      const otherType = isSource ? row.target_type : row.source_type;
      const otherId = isSource ? row.target_id : row.source_id;
      if (!contentExists(req.userId, otherType, otherId)) return null;
      return {
        ...serializeRelation(row),
        otherType,
        otherId,
        otherTitle: relatedTitle(otherType, otherId),
        direction: isSource ? 'outgoing' : 'incoming',
      };
    })
    .filter(Boolean);

  return res.json({ relations });
}

export function createRelation(req, res) {
  const { sourceType, sourceId, targetType, targetId } = req.body ?? {};
  if (!CONTENT_TYPES.has(sourceType) || !CONTENT_TYPES.has(targetType)) {
    return res.status(400).json({ errors: { type: 'Type must be "note" or "journal".' } });
  }
  if (!contentExists(req.userId, sourceType, sourceId) || !contentExists(req.userId, targetType, targetId)) {
    return res.status(404).json({ errors: { content: 'Content not found.' } });
  }
  if (sourceType === targetType && sourceId === targetId) {
    return res.status(400).json({ errors: { relation: 'Cannot relate an item to itself.' } });
  }

  db.prepare(`
    INSERT OR IGNORE INTO related_content (source_type, source_id, target_type, target_id)
    VALUES (?, ?, ?, ?)
  `).run(sourceType, sourceId, targetType, targetId);

  const row = db.prepare(`
    SELECT * FROM related_content
    WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?
  `).get(sourceType, sourceId, targetType, targetId);
  return res.status(201).json({ relation: serializeRelation(row) });
}

export function deleteRelation(req, res) {
  const { sourceType, sourceId, targetType, targetId } = req.query;
  if (!CONTENT_TYPES.has(sourceType) || !CONTENT_TYPES.has(targetType)) {
    return res.status(400).json({ errors: { type: 'Type must be "note" or "journal".' } });
  }
  const result = db.prepare(`
    DELETE FROM related_content
    WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?
  `).run(sourceType, Number(sourceId), targetType, Number(targetId));
  if (result.changes === 0) return res.status(404).json({ errors: { relation: 'Relation not found.' } });
  return res.status(204).end();
}

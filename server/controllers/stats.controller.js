import db from '../database/index.js';
import { MOODS } from '../utils/validation.js';

function count(table, userId) {
  return db.prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE user_id = ?`).get(userId).count;
}

function writingActivity(userId) {
  return db.prepare(`
    SELECT entry_date AS date, COUNT(*) AS count
    FROM journal_entries
    WHERE user_id = ?
    GROUP BY entry_date
    ORDER BY entry_date DESC
    LIMIT 30
  `).all(userId);
}

function topTags(userId, limit = 8) {
  return db.prepare(`
    SELECT t.name,
      (SELECT COUNT(*) FROM note_tags nt JOIN notes n ON n.id = nt.note_id WHERE nt.tag_id = t.id AND n.user_id = t.user_id) +
      (SELECT COUNT(*) FROM journal_entry_tags jet JOIN journal_entries je ON je.id = jet.journal_entry_id WHERE jet.tag_id = t.id AND je.user_id = t.user_id) +
      (SELECT COUNT(*) FROM bookmark_tags bt JOIN bookmarks b ON b.id = bt.bookmark_id WHERE bt.tag_id = t.id AND b.user_id = t.user_id) AS count
    FROM tags t
    WHERE t.user_id = ?
    ORDER BY count DESC, t.name COLLATE NOCASE
    LIMIT ?
  `).all(userId, limit);
}

function recentActivity(userId) {
  const rows = [];
  rows.push(...db.prepare(`SELECT 'note' AS type, id, title, updated_at AS occurred_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 5`).all(userId));
  rows.push(...db.prepare(`SELECT 'journal' AS type, id, title, updated_at AS occurred_at FROM journal_entries WHERE user_id = ? ORDER BY updated_at DESC LIMIT 5`).all(userId));
  rows.push(...db.prepare(`SELECT 'bookmark' AS type, id, title, updated_at AS occurred_at FROM bookmarks WHERE user_id = ? ORDER BY updated_at DESC LIMIT 5`).all(userId));
  return rows.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).slice(0, 12);
}

function moodDistribution(userId) {
  return db.prepare(`
    SELECT mood, COUNT(*) AS count
    FROM journal_entries
    WHERE user_id = ? AND mood IS NOT NULL AND mood != ''
    GROUP BY mood
  `).all(userId);
}

export function getStats(req, res) {
  const userId = req.userId;
  const notesTotal = count('notes', userId);
  const notesArchived = db.prepare('SELECT COUNT(*) AS count FROM notes WHERE user_id = ? AND is_archived = 1').get(userId).count;
  const notesPinned = db.prepare('SELECT COUNT(*) AS count FROM notes WHERE user_id = ? AND is_pinned = 1 AND is_archived = 0').get(userId).count;
  const journalTotal = count('journal_entries', userId);
  const bookmarksTotal = count('bookmarks', userId);
  const collectionsTotal = count('bookmark_collections', userId);
  const categoriesTotal = count('categories', userId);

  return res.json({
    totals: {
      notes: notesTotal,
      archivedNotes: notesArchived,
      pinnedNotes: notesPinned,
      journalEntries: journalTotal,
      bookmarks: bookmarksTotal,
      collections: collectionsTotal,
      categories: categoriesTotal,
    },
    writingActivity: writingActivity(userId),
    topTags: topTags(userId),
    recentActivity: recentActivity(userId),
    moodDistribution: moodDistribution(userId).map((row) => ({ mood: row.mood, count: row.count })),
    moods: MOODS,
  });
}

import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Pin, PinOff, Trash2 } from 'lucide-react';
import { formatDate, stripHtml } from '../utils/format.js';

export function NoteCard({ note, onTogglePin, onToggleArchive, onDelete }) {
  const excerpt = stripHtml(note.content).slice(0, 180);

  return (
    <article className={`note-card ${note.isPinned ? 'is-pinned' : ''}`}>
      <Link to={`/notes/${note.id}/edit`} className="note-card-link">
        <div className="note-card-top">
          <h3>{note.title || 'Untitled note'}</h3>
          {note.isPinned && <Pin size={15} className="pin-icon" aria-label="Pinned" />}
        </div>
        {note.categoryName && <span className="category-badge" style={{ borderColor: note.categoryColor }}>{note.categoryName}</span>}
        {excerpt && <p className="note-excerpt">{excerpt}</p>}
        {note.tags?.length > 0 && (
          <div className="note-tags">{note.tags.slice(0, 5).map((tag) => <span key={tag} className="mini-tag">#{tag}</span>)}</div>
        )}
        <small className="note-date">Updated {formatDate(note.updatedAt)}</small>
      </Link>
      <div className="note-card-actions">
        <button type="button" className="icon-button small" title={note.isPinned ? 'Unpin' : 'Pin'} aria-label={note.isPinned ? 'Unpin note' : 'Pin note'} onClick={() => onTogglePin(note)}>
          {note.isPinned ? <PinOff size={16} /> : <Pin size={16} />}
        </button>
        <button type="button" className="icon-button small" title={note.isArchived ? 'Restore' : 'Archive'} aria-label={note.isArchived ? 'Restore note' : 'Archive note'} onClick={() => onToggleArchive(note)}>
          {note.isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
        </button>
        <button type="button" className="icon-button small danger" title="Delete" aria-label="Delete note" onClick={() => onDelete(note)}>
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { NotebookPen, Plus, Search } from 'lucide-react';
import { notesService } from '../services/notes.service.js';
import { NoteCard } from '../components/NoteCard.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Button } from '../components/Button.jsx';
import { useConfirm } from '../hooks/useConfirm.js';

const TABS = [
  { key: 'all', label: 'All notes' },
  { key: 'pinned', label: 'Pinned' },
  { key: 'archived', label: 'Archived' },
];

export function NotesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'all';
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const debounceRef = useRef(null);
  const confirm = useConfirm();

  useEffect(() => {
    debounceRef.current = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    notesService.list({
      q: debouncedSearch || undefined,
      pinned: tab === 'pinned' ? 'true' : undefined,
      archived: tab === 'archived' ? 'true' : undefined,
    })
      .then((data) => { if (!cancelled) { setNotes(data.notes); setError(''); setLoading(false); } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false); } });
    return () => { cancelled = true; };
  }, [debouncedSearch, tab]);

  function setTab(next) {
    setSearchParams(next === 'all' ? {} : { tab: next });
  }

  async function togglePin(note) {
    const updated = { ...note, isPinned: !note.isPinned };
    setNotes((list) => list.map((n) => (n.id === note.id ? updated : n)));
    try {
      await notesService.update(note.id, { isPinned: updated.isPinned });
    } catch {
      setNotes((list) => list.map((n) => (n.id === note.id ? note : n)));
      setError('Could not update the note.');
    }
  }

  async function toggleArchive(note) {
    const updated = { ...note, isArchived: !note.isArchived };
    setNotes((list) => list.filter((n) => n.id !== note.id));
    try {
      await notesService.update(note.id, { isArchived: updated.isArchived });
    } catch {
      setNotes((list) => [...list, note]);
      setError('Could not update the note.');
    }
  }

  async function deleteNote(note) {
    if (!(await confirm(`Delete "${note.title || 'Untitled note'}"? This cannot be undone.`))) return;
    setNotes((list) => list.filter((n) => n.id !== note.id));
    try {
      await notesService.remove(note.id);
    } catch {
      setNotes((list) => [...list, note]);
      setError('Could not delete the note.');
    }
  }

  return (
    <section className="notes-page">
      <PageHeader eyebrow="Notes" title="Your notes" description="Ideas, lists, stories — everything worth keeping.">
        <Button to="/notes/new"><Plus size={18} />New note</Button>
      </PageHeader>

      <div className="notes-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search notes, tags, categories…" aria-label="Search notes" />
        </div>
        <div className="tabs" role="tablist">
          {TABS.map(({ key, label }) => (
            <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      {loading ? (
        <div className="empty-list"><p>Loading notes…</p></div>
      ) : notes.length === 0 ? (
        <div className="empty-state">
          <NotebookPen size={40} />
          <h2>{debouncedSearch ? 'No matching notes' : tab === 'archived' ? 'Nothing archived' : 'No notes yet'}</h2>
          <p className="muted">{debouncedSearch ? 'Try a different search term.' : 'Create your first note to start building your knowledge base.'}</p>
          {!debouncedSearch && tab !== 'archived' && <Button to="/notes/new"><Plus size={18} />New note</Button>}
        </div>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} onTogglePin={togglePin} onToggleArchive={toggleArchive} onDelete={deleteNote} />
          ))}
        </div>
      )}
    </section>
  );
}

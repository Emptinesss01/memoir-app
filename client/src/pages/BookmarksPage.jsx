import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Plus, Search } from 'lucide-react';
import { bookmarksService, collectionsService } from '../services/bookmarks.service.js';
import { BookmarkCard } from '../components/BookmarkCard.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Button } from '../components/Button.jsx';
import { useConfirm } from '../hooks/useConfirm.js';

export function BookmarksPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const collectionFilter = searchParams.get('collection') ?? '';
  const [bookmarks, setBookmarks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newCollection, setNewCollection] = useState('');
  const [showNewCollection, setShowNewCollection] = useState(false);
  const confirm = useConfirm();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  function loadCollections() {
    collectionsService.list().then((data) => setCollections(data.collections)).catch(() => {});
  }

  useEffect(() => { loadCollections(); }, []);

  useEffect(() => {
    let cancelled = false;
    bookmarksService.list({ q: debouncedSearch || undefined, collectionId: collectionFilter || undefined })
      .then((data) => { if (!cancelled) { setBookmarks(data.bookmarks); setLoading(false); setError(''); } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false); } });
    return () => { cancelled = true; };
  }, [debouncedSearch, collectionFilter]);

  function setCollectionFilter(value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('collection', value);
    else next.delete('collection');
    setSearchParams(next, { replace: true });
  }

  async function handleCreateCollection(event) {
    event.preventDefault();
    const name = newCollection.trim();
    if (!name) return;
    try {
      const { collection } = await collectionsService.create({ name });
      setCollections((list) => [...list, collection].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCollection('');
      setShowNewCollection(false);
      setCollectionFilter(String(collection.id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteCollection(collection) {
    if (!(await confirm(`Delete collection "${collection.name}"? Bookmarks in it will become uncategorized.`))) return;
    try {
      await collectionsService.remove(collection.id);
      setCollections((list) => list.filter((c) => c.id !== collection.id));
      if (String(collectionFilter) === String(collection.id)) setCollectionFilter('');
      loadCollections();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteBookmark(bookmark) {
    if (!(await confirm(`Delete "${bookmark.title}"?`))) return;
    setBookmarks((list) => list.filter((b) => b.id !== bookmark.id));
    try {
      await bookmarksService.remove(bookmark.id);
      loadCollections();
    } catch (err) {
      setBookmarks((list) => [...list, bookmark]);
      setError(err.message);
    }
  }

  return (
    <section className="bookmarks-page">
      <PageHeader eyebrow="Bookmarks" title="Saved links" description="Your library of useful websites and resources.">
        <Button to="/bookmarks/new"><Plus size={18} />Save link</Button>
      </PageHeader>

      <div className="bookmarks-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search bookmarks…" aria-label="Search bookmarks" />
        </div>
        <div className="collection-filters">
          <button className={!collectionFilter ? 'active' : ''} onClick={() => setCollectionFilter('')}>All</button>
          {collections.map((collection) => (
            <span key={collection.id} className="collection-chip-wrap">
              <button className={String(collectionFilter) === String(collection.id) ? 'active' : ''} onClick={() => setCollectionFilter(String(collection.id))}>
                {collection.name} <small>({collection.bookmarkCount})</small>
              </button>
              <button className="chip-remove" onClick={() => deleteCollection(collection)} aria-label={`Delete collection ${collection.name}`}>×</button>
            </span>
          ))}
          {!showNewCollection ? (
            <button className="collection-add" onClick={() => setShowNewCollection(true)}><Plus size={14} /> Collection</button>
          ) : (
            <form className="inline-create" onSubmit={handleCreateCollection}>
              <input value={newCollection} onChange={(event) => setNewCollection(event.target.value)} placeholder="Collection name" maxLength={80} autoFocus />
              <Button type="submit" variant="secondary" className="small">Add</Button>
            </form>
          )}
        </div>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      {loading ? (
        <div className="empty-list"><p>Loading bookmarks…</p></div>
      ) : bookmarks.length === 0 ? (
        <div className="empty-state">
          <Bookmark size={40} />
          <h2>{debouncedSearch || collectionFilter ? 'No matching bookmarks' : 'No bookmarks yet'}</h2>
          <p className="muted">{debouncedSearch || collectionFilter ? 'Try a different filter.' : 'Save your first useful link to build your library.'}</p>
          {!debouncedSearch && !collectionFilter && <Button to="/bookmarks/new"><Plus size={18} />Save a link</Button>}
        </div>
      ) : (
        <div className="bookmarks-grid">
          {bookmarks.map((bookmark) => <BookmarkCard key={bookmark.id} bookmark={bookmark} onDelete={deleteBookmark} />)}
        </div>
      )}
    </section>
  );
}

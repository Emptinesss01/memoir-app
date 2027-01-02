import { useEffect, useState } from 'react';
import { FolderOpen, Pencil, Plus, Trash2, X } from 'lucide-react';
import { collectionsService } from '../services/bookmarks.service.js';
import { PageHeader } from '../components/PageHeader.jsx';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { formatDate } from '../utils/format.js';
import { useConfirm } from '../hooks/useConfirm.js';

export function CollectionsPage() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const confirm = useConfirm();

  useEffect(() => {
    collectionsService.list()
      .then((data) => setCollections(data.collections))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function sortCollections(list) {
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }

  async function handleCreate(event) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    setError('');
    setCreating(true);
    try {
      const { collection } = await collectionsService.create({ name, description: form.description.trim() });
      setCollections((list) => sortCollections([...list, collection]));
      setForm({ name: '', description: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  function startEdit(collection) {
    setEditingId(collection.id);
    setEditForm({ name: collection.name, description: collection.description || '' });
    setError('');
  }

  async function saveEdit(collection) {
    const name = editForm.name.trim();
    if (!name) return;
    setError('');
    try {
      const { collection: updated } = await collectionsService.update(collection.id, {
        name,
        description: editForm.description.trim(),
      });
      setCollections((list) => sortCollections(list.map((item) => (item.id === collection.id ? updated : item))));
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteCollection(collection) {
    if (!(await confirm(`Delete collection "${collection.name}"? Its bookmarks will become uncategorized.`))) return;
    setError('');
    try {
      await collectionsService.remove(collection.id);
      setCollections((list) => list.filter((item) => item.id !== collection.id));
      if (editingId === collection.id) setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  const totalBookmarks = collections.reduce((sum, collection) => sum + (collection.bookmarkCount || 0), 0);

  return (
    <section className="collections-page">
      <PageHeader eyebrow="Collections" title="Organize your links" description="Group saved bookmarks into collections for easier browsing.">
        <Button to="/bookmarks/new"><Plus size={18} />Save link</Button>
      </PageHeader>

      <form className="collection-create-card" onSubmit={handleCreate}>
        <div className="collection-create-fields">
          <input
            value={form.name}
            onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))}
            placeholder="Collection name"
            maxLength={80}
            required
          />
          <input
            value={form.description}
            onChange={(event) => setForm((f) => ({ ...f, description: event.target.value }))}
            placeholder="Description (optional)"
            maxLength={500}
          />
        </div>
        <Button type="submit" disabled={creating || !form.name.trim()}>
          <Plus size={16} />{creating ? 'Creating…' : 'New collection'}
        </Button>
      </form>

      {error && <div className="form-error" role="alert">{error}</div>}

      {loading ? (
        <div className="empty-list"><p>Loading collections…</p></div>
      ) : collections.length === 0 ? (
        <div className="empty-state">
          <FolderOpen size={40} />
          <h2>No collections yet</h2>
          <p className="muted">Create a collection above, then assign bookmarks to it from the bookmark editor.</p>
        </div>
      ) : (
        <>
          <p className="muted collections-summary">{collections.length} collection{collections.length === 1 ? '' : 's'} · {totalBookmarks} bookmark{totalBookmarks === 1 ? '' : 's'}</p>
          <div className="collections-grid">
            {collections.map((collection) => (
              <Card key={collection.id} className="collection-card">
                {editingId === collection.id ? (
                  <form className="collection-edit-form" onSubmit={(event) => { event.preventDefault(); saveEdit(collection); }}>
                    <input
                      value={editForm.name}
                      onChange={(event) => setEditForm((f) => ({ ...f, name: event.target.value }))}
                      maxLength={80}
                      required
                      autoFocus
                    />
                    <input
                      value={editForm.description}
                      onChange={(event) => setEditForm((f) => ({ ...f, description: event.target.value }))}
                      placeholder="Description (optional)"
                      maxLength={500}
                    />
                    <div className="collection-edit-actions">
                      <Button type="submit" variant="secondary" className="small">Save</Button>
                      <Button type="button" variant="secondary" className="small" onClick={() => setEditingId(null)}>
                        <X size={14} />Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="collection-card-head">
                      <div className="bookmark-icon"><FolderOpen size={20} /></div>
                      <div className="collection-card-titles">
                        <h3>{collection.name}</h3>
                        <span className="bookmark-host">{collection.bookmarkCount} bookmark{collection.bookmarkCount === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                    {collection.description && <p className="bookmark-desc">{collection.description}</p>}
                    <div className="bookmark-meta">
                      <small>Created {formatDate(collection.createdAt)}</small>
                    </div>
                    <div className="collection-card-actions">
                      <Button to={`/bookmarks?collection=${collection.id}`} variant="secondary" className="small">View bookmarks</Button>
                      <button type="button" className="icon-button small" title="Rename" aria-label={`Rename ${collection.name}`} onClick={() => startEdit(collection)}>
                        <Pencil size={15} />
                      </button>
                      <button type="button" className="icon-button small danger" title="Delete" aria-label={`Delete ${collection.name}`} onClick={() => deleteCollection(collection)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </>
                )}
              </Card>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

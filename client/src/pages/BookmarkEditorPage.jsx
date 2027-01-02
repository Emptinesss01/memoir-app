import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Save, Trash2 } from 'lucide-react';
import { bookmarksService, collectionsService } from '../services/bookmarks.service.js';
import { taxonomyService } from '../services/notes.service.js';
import { TagInput } from '../components/TagInput.jsx';
import { Button } from '../components/Button.jsx';
import { useConfirm } from '../hooks/useConfirm.js';

export function BookmarkEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [tags, setTags] = useState([]);
  const [collections, setCollections] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [urlError, setUrlError] = useState('');
  const confirm = useConfirm();

  useEffect(() => {
    collectionsService.list().then((data) => setCollections(data.collections)).catch(() => {});
    taxonomyService.listTags().then((data) => setAllTags(data.tags.map((t) => t.name))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    bookmarksService.get(id)
      .then(({ bookmark }) => {
        if (cancelled) return;
        setUrl(bookmark.url);
        setTitle(bookmark.title);
        setDescription(bookmark.description);
        setCollectionId(bookmark.collectionId ? String(bookmark.collectionId) : '');
        setTags(bookmark.tags ?? []);
      })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, isEditing]);

  function validateUrl() {
    const trimmed = url.trim();
    if (!trimmed) { setUrlError('URL is required.'); return false; }
    try {
      const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
      const parsed = new URL(candidate);
      if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) throw new Error();
      setUrlError('');
      return true;
    } catch {
      setUrlError('Enter a valid http(s) URL, e.g. example.com/article.');
      return false;
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    if (!validateUrl()) return;
    setSaving(true);
    const payload = {
      url: url.trim(),
      title: title.trim(),
      description: description.trim(),
      collectionId: collectionId ? Number(collectionId) : null,
      tags,
    };
    try {
      if (isEditing) await bookmarksService.update(id, payload);
      else await bookmarksService.create(payload);
      navigate('/bookmarks');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!(await confirm('Delete this bookmark?'))) return;
    try {
      await bookmarksService.remove(id);
      navigate('/bookmarks');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="empty-list"><p>Loading bookmark…</p></div>;

  return (
    <section className="note-editor-page bookmark-editor-page">
      <Button variant="secondary" to="/bookmarks"><ArrowLeft size={16} />Back to bookmarks</Button>
      <form onSubmit={handleSave} className="note-editor">
        <div className="field">
          <span>URL</span>
          <div className="url-input-row">
            <input
              className="url-input"
              type="text"
              inputMode="url"
              value={url}
              onChange={(event) => { setUrl(event.target.value); setUrlError(''); }}
              onBlur={validateUrl}
              placeholder="https://example.com/article"
              required
              autoFocus={!isEditing}
            />
            {url.trim() && !urlError && (
              <a className="icon-button" href={url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`} target="_blank" rel="noopener noreferrer" title="Open link" aria-label="Open link"><ExternalLink size={17} /></a>
            )}
          </div>
          {urlError && <small className="field-error">{urlError}</small>}
        </div>

        <div className="field">
          <span>Title <small className="muted">(optional — hostname used if blank)</small></span>
          <input className="plain-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A useful article" maxLength={200} />
        </div>

        <div className="field">
          <span>Description</span>
          <textarea className="plain-input" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Why is this link worth saving?" maxLength={2000} />
        </div>

        <div className="note-meta">
          <label className="field">
            <span>Collection</span>
            <select value={collectionId} onChange={(event) => setCollectionId(event.target.value)}>
              <option value="">No collection</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>{collection.name}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="field">
          <span>Tags</span>
          <TagInput value={tags} onChange={setTags} suggestions={allTags} />
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="editor-actions">
          <Button type="submit" disabled={saving || !url.trim()}><Save size={17} />{saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save bookmark'}</Button>
          {isEditing && <Button type="button" variant="secondary" className="danger-text" onClick={handleDelete}><Trash2 size={16} />Delete</Button>}
        </div>
      </form>
    </section>
  );
}

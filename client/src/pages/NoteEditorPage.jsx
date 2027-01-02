import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { notesService, taxonomyService } from '../services/notes.service.js';
import { RichTextEditor } from '../components/RichTextEditor.jsx';
import { TagInput } from '../components/TagInput.jsx';
import { RelatedContent } from '../components/RelatedContent.jsx';
import { Button } from '../components/Button.jsx';
import { useConfirm } from '../hooks/useConfirm.js';

export function NoteEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const confirm = useConfirm();

  useEffect(() => {
    taxonomyService.listCategories().then((data) => setCategories(data.categories)).catch(() => {});
    taxonomyService.listTags().then((data) => setAllTags(data.tags.map((t) => t.name))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    notesService.get(id)
      .then(({ note }) => {
        if (cancelled) return;
        setTitle(note.title);
        setContentHtml(note.content);
        setCategoryId(note.categoryId ? String(note.categoryId) : '');
        setTags(note.tags ?? []);
      })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, isEditing]);

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      title: title.trim(),
      content: contentHtml,
      categoryId: categoryId ? Number(categoryId) : null,
      tags,
    };
    try {
      if (isEditing) await notesService.update(id, payload);
      else await notesService.create(payload);
      navigate('/notes');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleCreateCategory() {
    const name = newCategory.trim();
    if (!name) return;
    try {
      const { category } = await taxonomyService.createCategory({ name });
      setCategories((list) => [...list, category].sort((a, b) => a.name.localeCompare(b.name)));
      setCategoryId(String(category.id));
      setNewCategory('');
      setShowNewCategory(false);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete() {
    if (!(await confirm('Delete this note? This cannot be undone.'))) return;
    try {
      await notesService.remove(id);
      navigate('/notes');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="empty-list"><p>Loading note…</p></div>;

  return (
    <section className="note-editor-page">
      <Button variant="secondary" to="/notes"><ArrowLeft size={16} />Back to notes</Button>
      <form onSubmit={handleSave} className="note-editor">
        <input
          className="note-title-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Untitled note"
          maxLength={200}
          required
          autoFocus={!isEditing}
        />

        <div className="note-meta">
          <label className="field">
            <span>Category</span>
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          {!showNewCategory ? (
            <button type="button" className="button secondary small" onClick={() => setShowNewCategory(true)}>
              <Plus size={15} />New category
            </button>
          ) : (
            <div className="inline-create">
              <input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Category name" maxLength={60} />
              <Button type="submit" variant="secondary" className="small" onClick={(e) => { e.preventDefault(); handleCreateCategory(); }}>Add</Button>
              <button type="button" className="button secondary small" onClick={() => setShowNewCategory(false)}>Cancel</button>
            </div>
          )}
        </div>

        <div className="field">
          <span>Tags</span>
          <TagInput value={tags} onChange={setTags} suggestions={allTags} />
        </div>

        <div className="field">
          <span>Content</span>
          <RichTextEditor initialHtml={contentHtml} onChange={setContentHtml} />
        </div>

        {isEditing && <RelatedContent sourceType="note" sourceId={id} />}

        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="editor-actions">
          <Button type="submit" disabled={saving || !title.trim()}><Save size={17} />{saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create note'}</Button>
          {isEditing && <Button type="button" variant="secondary" className="danger-text" onClick={handleDelete}><Trash2 size={16} />Delete</Button>}
        </div>
      </form>
    </section>
  );
}

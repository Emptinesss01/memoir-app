import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { journalService } from '../services/journal.service.js';
import { taxonomyService } from '../services/notes.service.js';
import { RichTextEditor } from '../components/RichTextEditor.jsx';
import { TagInput } from '../components/TagInput.jsx';
import { MoodPicker } from '../components/MoodPicker.jsx';
import { RelatedContent } from '../components/RelatedContent.jsx';
import { useSettings } from '../hooks/useSettings.js';
import { Button } from '../components/Button.jsx';
import { useConfirm } from '../hooks/useConfirm.js';

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function dateTitle(dateStr) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${dateStr}T00:00:00Z`));
}

export function JournalEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { settings } = useSettings();

  const [entryId, setEntryId] = useState(id ?? null);
  const editing = Boolean(entryId);
  const [entryDate, setEntryDate] = useState(searchParams.get('date') || todayString());
  const [title, setTitle] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [mood, setMood] = useState(() => settings.defaultMood || '');
  const [tags, setTags] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const confirm = useConfirm();

  useEffect(() => {
    taxonomyService.listTags().then((data) => setAllTags(data.tags.map((t) => t.name))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!editing && !entryId && settings.defaultMood) {
      const timer = setTimeout(() => setMood((current) => current || settings.defaultMood), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [editing, entryId, settings.defaultMood]);

  function fillEntry(entry) {
    setEntryId(String(entry.id));
    setEntryDate(entry.entryDate);
    setTitle(entry.title === dateTitle(entry.entryDate) ? '' : entry.title);
    setContentHtml(entry.content);
    setMood(entry.mood ?? '');
    setTags(entry.tags ?? []);
  }

  useEffect(() => {
    if (isEditing) {
      let cancelled = false;
      journalService.get(id)
        .then(({ entry }) => { if (!cancelled) fillEntry(entry); })
        .catch((err) => { if (!cancelled) setError(err.message); })
        .finally(() => { if (!cancelled) setLoading(false); });
      return () => { cancelled = true; };
    }

    const date = searchParams.get('date');
    if (!date) return;
    let cancelled = false;
    journalService.getByDate(date)
      .then(({ entry }) => { if (!cancelled && entry) fillEntry(entry); })
      .catch(() => {});
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEditing]);

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      entryDate,
      title: title.trim(),
      content: contentHtml,
      mood: mood || null,
      tags,
    };
    try {
      if (editing) await journalService.update(entryId, payload);
      else await journalService.create(payload);
      navigate('/journal');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!(await confirm('Delete this journal entry? This cannot be undone.'))) return;
    try {
      await journalService.remove(entryId);
      navigate('/journal');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="empty-list"><p>Loading entry…</p></div>;

  return (
    <section className="note-editor-page journal-editor-page">
      <Button variant="secondary" to="/journal"><ArrowLeft size={16} />Back to journal</Button>
      <form onSubmit={handleSave} className="note-editor">
        <div className="journal-editor-head">
          <input
            className="note-title-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={dateTitle(entryDate)}
            maxLength={200}
          />
          <label className="field journal-date-field">
            <span>Date</span>
            <input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} required />
          </label>
        </div>

        <div className="field">
          <span>How are you feeling?</span>
          <MoodPicker value={mood} onChange={setMood} />
        </div>

        <div className="field">
          <span>Tags</span>
          <TagInput value={tags} onChange={setTags} suggestions={allTags} />
        </div>

        <div className="field">
          <span>Entry</span>
          <RichTextEditor initialHtml={contentHtml} onChange={setContentHtml} placeholder="Dear diary…" />
        </div>

        {editing && <RelatedContent sourceType="journal" sourceId={entryId} />}

        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="editor-actions">
          <Button type="submit" disabled={saving || !entryDate}><Save size={17} />{saving ? 'Saving…' : editing ? 'Save changes' : 'Save entry'}</Button>
          {editing && <Button type="button" variant="secondary" className="danger-text" onClick={handleDelete}><Trash2 size={16} />Delete</Button>}
        </div>
      </form>
    </section>
  );
}

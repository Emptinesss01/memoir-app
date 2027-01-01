import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Link2, X } from 'lucide-react';
import { relationsService } from '../services/search.service.js';
import { notesService } from '../services/notes.service.js';
import { journalService } from '../services/journal.service.js';

const TYPE_ROUTES = { note: (id) => `/notes/${id}/edit`, journal: (id) => `/journal/${id}/edit` };
const TYPE_LABELS = { note: 'Note', journal: 'Journal entry' };

export function RelatedContent({ sourceType, sourceId }) {
  const [relations, setRelations] = useState([]);
  const [candidates, setCandidates] = useState({ note: [], journal: [] });
  const [targetType, setTargetType] = useState(sourceType === 'note' ? 'journal' : 'note');
  const [targetId, setTargetId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sourceId) return;
    let cancelled = false;
    relationsService.list(sourceType, sourceId)
      .then((data) => { if (!cancelled) setRelations(data.relations); })
      .catch(() => {});
    Promise.all([
      notesService.list(),
      journalService.list(),
    ]).then(([notesData, journalData]) => {
      if (cancelled) return;
      setCandidates({
        note: notesData.notes.filter((n) => !(sourceType === 'note' && n.id === Number(sourceId))).map((n) => ({ id: n.id, title: n.title || 'Untitled note' })),
        journal: journalData.entries.filter((e) => !(sourceType === 'journal' && e.id === Number(sourceId))).map((e) => ({ id: e.id, title: e.title })),
      });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [sourceType, sourceId]);

  async function addRelation() {
    if (!targetId) return;
    setError('');
    try {
      await relationsService.create({ sourceType, sourceId: Number(sourceId), targetType, targetId: Number(targetId) });
      const data = await relationsService.list(sourceType, sourceId);
      setRelations(data.relations);
      setTargetId('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeRelation(relation) {
    const params = relation.direction === 'outgoing'
      ? { sourceType: relation.sourceType, sourceId: relation.sourceId, targetType: relation.targetType, targetId: relation.targetId }
      : { sourceType: relation.targetType, sourceId: relation.targetId, targetType: relation.sourceType, targetId: relation.sourceId };
    setRelations((list) => list.filter((r) => r !== relation));
    try {
      await relationsService.remove(params);
    } catch {
      const data = await relationsService.list(sourceType, sourceId);
      setRelations(data.relations);
    }
  }

  const options = candidates[targetType] ?? [];

  return (
    <div className="field related-content">
      <span>Related content</span>
      {relations.length > 0 && (
        <ul className="relation-list">
          {relations.map((relation) => (
            <li key={`${relation.sourceType}-${relation.sourceId}-${relation.targetType}-${relation.targetId}`}>
              <Link to={TYPE_ROUTES[relation.otherType](relation.otherId)}>{TYPE_LABELS[relation.otherType]}: {relation.otherTitle}</Link>
              <button type="button" className="icon-button small" aria-label="Remove relation" onClick={() => removeRelation(relation)}><X size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="relation-add">
        <select value={targetType} onChange={(event) => { setTargetType(event.target.value); setTargetId(''); }} aria-label="Related content type">
          <option value="note">Note</option>
          <option value="journal">Journal entry</option>
        </select>
        <select value={targetId} onChange={(event) => setTargetId(event.target.value)} aria-label="Related item">
          <option value="">Select {TYPE_LABELS[targetType].toLowerCase()}…</option>
          {options.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <button type="button" className="icon-button" title="Link related content" aria-label="Link related content" disabled={!targetId} onClick={addRelation}>
          <Link2 size={16} />
        </button>
      </div>
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}

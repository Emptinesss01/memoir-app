import { useState } from 'react';
import { Plus, X } from 'lucide-react';

const TAG_PATTERN = /^[a-z0-9][a-z0-9\s_-]{0,39}$/;

export function TagInput({ value = [], onChange, suggestions = [] }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  function addTag(raw) {
    const name = raw.trim().toLowerCase().replace(/,+$/, '');
    if (!name) return;
    if (!TAG_PATTERN.test(name)) {
      setError('Tags use letters, numbers, spaces, dashes, or underscores (max 40 chars).');
      return;
    }
    if (value.length >= 20) {
      setError('A note can have at most 20 tags.');
      return;
    }
    if (!value.includes(name)) onChange([...value, name]);
    setDraft('');
    setError('');
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag(draft);
    } else if (event.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  const availableSuggestions = suggestions.filter((name) => !value.includes(name)).slice(0, 8);

  return (
    <div className="tag-input">
      <div className="tag-chips">
        {value.map((tag) => (
          <span key={tag} className="tag-chip">#{tag}
            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove tag ${tag}`}><X size={12} /></button>
          </span>
        ))}
      </div>
      <input
        value={draft}
        onChange={(event) => { setDraft(event.target.value); setError(''); }}
        onKeyDown={handleKeyDown}
        onBlur={() => draft.trim() && addTag(draft)}
        placeholder={value.length ? 'Add another tag…' : 'Add tags…'}
        aria-label="Add tag"
      />
      {error && <small className="field-error">{error}</small>}
      {availableSuggestions.length > 0 && (
        <div className="tag-suggestions">
          {availableSuggestions.map((name) => (
            <button key={name} type="button" onClick={() => addTag(name)}><Plus size={12} />{name}</button>
          ))}
        </div>
      )}
    </div>
  );
}

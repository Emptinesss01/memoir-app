import { MOODS } from '../utils/moods.js';

export function MoodPicker({ value, onChange }) {
  return (
    <div className="mood-picker" role="radiogroup" aria-label="Mood">
      {MOODS.map((mood) => (
        <button
          key={mood.value}
          type="button"
          role="radio"
          aria-checked={value === mood.value}
          className={`mood-option ${value === mood.value ? 'active' : ''}`}
          onClick={() => onChange(value === mood.value ? '' : mood.value)}
        >
          <span className="mood-dot" style={{ background: mood.color }} />
          {mood.label}
        </button>
      ))}
    </div>
  );
}

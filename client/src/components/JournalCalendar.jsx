import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { moodMeta } from '../utils/moods.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toMonthString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(month, delta) {
  const [year, mon] = month.split('-').map(Number);
  return toMonthString(new Date(year, mon - 1 + delta, 1));
}

export function JournalCalendar({ month, entries, onSelectDay, onMonthChange }) {
  const entryByDate = useMemo(() => {
    const map = new Map();
    entries.forEach((entry) => map.set(entry.entryDate, entry));
    return map;
  }, [entries]);

  const [todayString] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });

  const cells = useMemo(() => {
    const [year, mon] = month.split('-').map(Number);
    const first = new Date(year, mon - 1, 1);
    const daysInMonth = new Date(year, mon, 0).getDate();
    const result = [];
    for (let i = 0; i < first.getDay(); i++) result.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${month}-${String(day).padStart(2, '0')}`;
      result.push({ date: dateStr, day, isToday: dateStr === todayString, entry: entryByDate.get(dateStr) ?? null });
    }
    return result;
  }, [month, entryByDate, todayString]);

  const monthLabel = useMemo(() => {
    const [year, mon] = month.split('-').map(Number);
    return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(year, mon - 1, 1));
  }, [month]);

  return (
    <div className="journal-calendar">
      <div className="calendar-header">
        <button type="button" className="icon-button" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Previous month"><ChevronLeft size={18} /></button>
        <strong>{monthLabel}</strong>
        <button type="button" className="icon-button" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Next month"><ChevronRight size={18} /></button>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => <span key={day} className="calendar-weekday">{day}</span>)}
        {cells.map((cell, index) => {
          if (!cell) return <span key={`empty-${index}`} className="calendar-cell empty" />;
          const mood = cell.entry?.mood ? moodMeta(cell.entry.mood) : null;
          return (
            <button
              key={cell.date}
              type="button"
              className={`calendar-cell ${cell.isToday ? 'today' : ''} ${cell.entry ? 'has-entry' : ''}`}
              onClick={() => onSelectDay(cell.date)}
              aria-label={`${cell.date}${cell.entry ? ', has journal entry' : ''}`}
              title={cell.entry?.title || ''}
            >
              <span>{cell.day}</span>
              {mood && <i className="mood-marker" style={{ background: mood.color }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

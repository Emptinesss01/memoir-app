import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { CalendarDays, Feather, Plus, Search } from 'lucide-react';
import { journalService } from '../services/journal.service.js';
import { JournalCalendar } from '../components/JournalCalendar.jsx';
import { moodMeta } from '../utils/moods.js';
import { PageHeader } from '../components/PageHeader.jsx';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { formatDate, stripHtml } from '../utils/format.js';

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function currentMonth() {
  return todayString().slice(0, 7);
}

export function JournalPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [view, setView] = useState('list');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [entries, setEntries] = useState([]);
  const [calendarEntries, setCalendarEntries] = useState([]);
  const [month, setMonth] = useState(currentMonth());
  const [prompt, setPrompt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    journalService.getPrompt().then((data) => setPrompt(data.prompt)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    journalService.list({ q: debouncedSearch || undefined })
      .then((data) => { if (!cancelled) { setEntries(data.entries); setLoading(false); setError(''); } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false); } });
    return () => { cancelled = true; };
  }, [debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    journalService.getCalendar(month)
      .then((data) => { if (!cancelled) setCalendarEntries(data.entries); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [month]);

  function openDay(date) {
    const existing = calendarEntries.find((entry) => entry.entryDate === date);
    if (existing) navigate(`/journal/${existing.id}/edit`);
    else navigate(`/journal/new?date=${date}`);
  }

  const hasTodayEntry = calendarEntries.some((entry) => entry.entryDate === todayString());
  const focusDate = searchParams.get('date') || todayString();

  return (
    <section className="journal-page">
      <PageHeader eyebrow="Journal" title="Daily reflections" description="Write about your day, track how you feel, and revisit your story.">
        <Button to={`/journal/new?date=${focusDate}`}><Plus size={18} />New entry</Button>
      </PageHeader>

      {prompt && (
        <Card className="prompt-card journal-prompt">
          <p className="eyebrow">Today’s prompt</p>
          <h2>{prompt}</h2>
          <Button to={`/journal/new?date=${todayString()}`} variant="secondary"><Feather size={17} />{hasTodayEntry ? 'Continue today’s entry' : 'Write about this'}</Button>
        </Card>
      )}

      <div className="journal-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search entries…" aria-label="Search journal entries" />
        </div>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><Feather size={15} /> Entries</button>
          <button role="tab" aria-selected={view === 'calendar'} className={view === 'calendar' ? 'active' : ''} onClick={() => setView('calendar')}><CalendarDays size={15} /> Calendar</button>
        </div>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      {view === 'calendar' ? (
        <Card className="calendar-card">
          <JournalCalendar month={month} entries={calendarEntries} onSelectDay={openDay} onMonthChange={setMonth} />
          <p className="muted calendar-hint">Select a day to write or revisit an entry.</p>
        </Card>
      ) : loading ? (
        <div className="empty-list"><p>Loading entries…</p></div>
      ) : entries.length === 0 ? (
        <div className="empty-state">
          <Feather size={40} />
          <h2>{debouncedSearch ? 'No matching entries' : 'No journal entries yet'}</h2>
          <p className="muted">{debouncedSearch ? 'Try a different search term.' : 'Your first entry is one sentence away.'}</p>
          {!debouncedSearch && <Button to={`/journal/new?date=${todayString()}`}><Plus size={18} />Write today</Button>}
        </div>
      ) : (
        <div className="journal-list">
          {entries.map((entry) => {
            const mood = moodMeta(entry.mood);
            return (
              <Link key={entry.id} to={`/journal/${entry.id}/edit`} className="journal-entry-card">
                <div className="journal-entry-date">
                  <strong>{formatDate(`${entry.entryDate}T00:00:00Z`)}</strong>
                  {mood && <span className="mood-badge" style={{ color: mood.color, borderColor: mood.color }}>{mood.label}</span>}
                </div>
                <h3>{entry.title}</h3>
                {entry.content && <p className="note-excerpt">{stripHtml(entry.content).slice(0, 160)}</p>}
                {entry.tags?.length > 0 && <div className="note-tags">{entry.tags.slice(0, 5).map((tag) => <span key={tag} className="mini-tag">#{tag}</span>)}</div>}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

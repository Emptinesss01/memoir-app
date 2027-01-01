import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, BookOpenText, CalendarDays, Link2, NotebookPen, Search } from 'lucide-react';
import { searchService } from '../services/search.service.js';
import { PageHeader } from '../components/PageHeader.jsx';
import { Button } from '../components/Button.jsx';
import { formatDate } from '../utils/format.js';

const TYPE_META = {
  notes: { label: 'Notes', icon: NotebookPen, to: (item) => `/notes/${item.id}/edit` },
  journal: { label: 'Journal', icon: CalendarDays, to: (item) => `/journal/${item.id}/edit` },
  bookmarks: { label: 'Bookmarks', icon: Link2, to: (item) => `/bookmarks/${item.id}/edit` },
};

const TYPE_FILTERS = [
  { key: '', label: 'All' },
  { key: 'note', label: 'Notes' },
  { key: 'journal', label: 'Journal' },
  { key: 'bookmark', label: 'Bookmarks' },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const type = searchParams.get('type') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';

  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const hasFilters = Boolean(query.trim() || type || from || to);

  useEffect(() => {
    if (!hasFilters) return;
    let cancelled = false;
    searchService.global({ q: query || undefined, type: type || undefined, from: from || undefined, to: to || undefined })
      .then((data) => { if (!cancelled) { setResults(data.results); setError(''); } })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [query, type, from, to, hasFilters]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('q');
    updateParam('q', String(value ?? '').trim());
  }

  const totalResults = results ? Object.values(results).reduce((sum, list) => sum + list.length, 0) : 0;

  return (
    <section className="search-page">
      <PageHeader eyebrow="Search" title="Find anything" description="Search across your notes, journal entries, and bookmarks." />

      <form className="search-hero" onSubmit={handleSubmit}>
        <Search size={22} />
        <input key={query} name="q" defaultValue={query} placeholder="Search your Memoir…" autoFocus />
        <Button type="submit">Search</Button>
      </form>

      <div className="search-filters">
        <div className="tabs">
          {TYPE_FILTERS.map(({ key, label }) => (
            <button key={key} className={type === key ? 'active' : ''} onClick={() => updateParam('type', key)}>{label}</button>
          ))}
        </div>
        <div className="date-filters">
          <label>From <input type="date" value={from} onChange={(event) => updateParam('from', event.target.value)} /></label>
          <label>To <input type="date" value={to} onChange={(event) => updateParam('to', event.target.value)} /></label>
        </div>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      {!hasFilters ? (
        <div className="empty-state">
          <BookOpenText size={40} />
          <h2>Start typing to search</h2>
          <p className="muted">Results span notes, journal entries, and bookmarks — including tags and categories.</p>
        </div>
      ) : results === null ? (
        <div className="empty-list"><p>Searching…</p></div>
      ) : totalResults === 0 ? (
        <div className="empty-state">
          <Search size={40} />
          <h2>No results found</h2>
          <p className="muted">Try different keywords or widen the date range.</p>
        </div>
      ) : (
        <div className="search-results">
          {Object.entries(results).map(([key, items]) => items.length > 0 && (
            <section key={key} className="search-group">
              <h2>{TYPE_META[key].label} <span>{items.length}</span></h2>
              <div className="search-cards">
                {items.map((item) => {
                  const meta = TYPE_META[key];
                  const Icon = meta.icon;
                  return (
                    <Link key={item.id} to={meta.to(item)} className="search-card">
                      <span className="search-card-icon"><Icon size={18} /></span>
                      <div className="search-card-body">
                        <strong>{item.title || 'Untitled'}</strong>
                        {item.snippet && <p>{item.snippet}</p>}
                        <small>
                          {key === 'bookmarks' ? item.url : formatDate(item.date)}
                          {item.category && ` · ${item.category}`}
                          {item.collection && ` · ${item.collection}`}
                          {item.mood && ` · ${item.mood}`}
                        </small>
                      </div>
                      <ArrowUpRight size={16} className="search-card-arrow" />
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

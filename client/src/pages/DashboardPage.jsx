import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenText, CalendarDays, Feather, History, Link2, NotebookPen, Plus } from 'lucide-react';
import { recentService } from '../services/search.service.js';
import { statsService } from '../services/settings.service.js';
import { useAuth } from '../hooks/useAuth.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { formatDate } from '../utils/format.js';

const prompts = [
  'What is one small moment from today that you want to remember?',
  'Describe a place that still feels like home to you.',
  'What are you learning about yourself this week?',
  'Write about a conversation that changed your perspective.',
];

const TYPE_ROUTES = {
  note: (id) => `/notes/${id}/edit`,
  journal: (id) => `/journal/${id}/edit`,
  bookmark: (id) => `/bookmarks/${id}/edit`,
};
const TYPE_ICONS = { note: NotebookPen, journal: CalendarDays, bookmark: Link2 };

export function DashboardPage() {
  const { user } = useAuth();
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    recentService.list().then((data) => setRecentItems(data.items.slice(0, 5))).catch(() => {});
    statsService.get().then(setStats).catch(() => {});
  }, []);
  const firstName = user?.displayName?.split(' ')[0] || 'there';
  const [today] = useState(() => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()));
  const [prompt] = useState(() => prompts[Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000) % prompts.length]);
  const overview = [
    { label: 'Notes', value: stats?.totals.notes ?? 0, icon: NotebookPen },
    { label: 'Journal entries', value: stats?.totals.journalEntries ?? 0, icon: CalendarDays },
    { label: 'Bookmarks', value: stats?.totals.bookmarks ?? 0, icon: Link2 },
  ];
  const maxActivity = Math.max(1, ...(stats?.writingActivity ?? []).map((item) => item.count));

  return (
    <section className="dashboard-page">
      <PageHeader eyebrow={today} title={`Good to see you, ${firstName}.`} description="A quiet place for your ideas, stories, and everything worth remembering." />

      <div className="quick-actions" aria-label="Quick actions">
        <Button to="/notes"><Plus size={18} />New note</Button>
        <Button to="/journal" variant="secondary"><Feather size={18} />Journal today</Button>
        <Button to="/bookmarks" variant="secondary"><Link2 size={18} />Save link</Button>
      </div>

      <div className="stats-grid">
        {overview.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="stat-card">
            <span className="stat-icon"><Icon size={20} /></span>
            <div><strong>{value}</strong><span>{label}</span></div>
          </Card>
        ))}
      </div>

      <div className="dashboard-grid">
        <Card className="prompt-card">
          <p className="eyebrow">Today’s prompt</p>
          <h2>{prompt}</h2>
          <p className="muted">Start a journal entry whenever you’re ready.</p>
          <Button to="/journal" variant="secondary"><ArrowRight size={18} />Write now</Button>
        </Card>

        <Card>
          <div className="section-heading"><h2>Recent activity</h2><Button to="/search" variant="secondary">Search</Button></div>
          {!stats?.recentActivity?.length ? (
            <div className="empty-list"><BookOpenText size={28} /><p>Your recent notes, entries, and bookmarks will appear here.</p></div>
          ) : (
            <ul className="recent-list">
              {stats.recentActivity.slice(0, 5).map((item) => {
                const Icon = TYPE_ICONS[item.type] ?? BookOpenText;
                return (
                  <li key={`${item.type}-${item.id}-${item.occurred_at}`}>
                    <Link to={TYPE_ROUTES[item.type](item.id)}>
                      <Icon size={16} />
                      <span><strong>{item.title || 'Untitled'}</strong><small>{item.type} · {formatDate(item.occurred_at)}</small></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="section-heading"><h2><History size={17} /> Recently accessed</h2><Button to="/search" variant="secondary">Search</Button></div>
          {recentItems.length === 0 ? (
            <div className="empty-list"><History size={28} /><p>Items you open will appear here.</p></div>
          ) : (
            <ul className="recent-list">
              {recentItems.map((item) => {
                const Icon = TYPE_ICONS[item.type] ?? BookOpenText;
                return (
                  <li key={`${item.type}-${item.id}`}>
                    <Link to={TYPE_ROUTES[item.type](item.id)}>
                      <Icon size={16} />
                      <span><strong>{item.title || 'Untitled'}</strong><small>{item.snippet}</small></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="activity-card">
          <div className="section-heading"><h2>Writing activity</h2><Button to="/journal" variant="secondary">Journal</Button></div>
          {!stats?.writingActivity?.length ? (
            <div className="empty-list"><CalendarDays size={28} /><p>Journal activity will appear here.</p></div>
          ) : (
            <div className="activity-chart" aria-label="Journal writing activity">
              {stats.writingActivity.slice(0, 14).reverse().map((item) => (
                <div key={item.date} className="activity-bar-wrap" title={`${item.date}: ${item.count} ${item.count === 1 ? 'entry' : 'entries'}`}>
                  <div className="activity-bar" style={{ height: `${Math.max(8, (item.count / maxActivity) * 100)}%` }} />
                  <small>{item.date.slice(5)}</small>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="section-heading"><h2>Most-used tags</h2><Button to="/search" variant="secondary">Search</Button></div>
          {!stats?.topTags?.length ? (
            <div className="empty-list"><BookOpenText size={28} /><p>Tags will appear here as you organize content.</p></div>
          ) : (
            <div className="tag-cloud">
              {stats.topTags.map((tag) => <span key={tag.name} className="mini-tag">#{tag.name} <small>{tag.count}</small></span>)}
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}

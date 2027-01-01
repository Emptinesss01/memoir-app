import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenText, CalendarDays, Feather, History, Link2, NotebookPen, Plus } from 'lucide-react';
import { recentService } from '../services/search.service.js';
import { useAuth } from '../hooks/useAuth.js';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';
import { PageHeader } from '../components/PageHeader.jsx';

const prompts = [
  'What is one small moment from today that you want to remember?',
  'Describe a place that still feels like home to you.',
  'What are you learning about yourself this week?',
  'Write about a conversation that changed your perspective.',
];

const overview = [
  { label: 'Notes', value: '0', icon: NotebookPen },
  { label: 'Journal entries', value: '0', icon: CalendarDays },
  { label: 'Bookmarks', value: '0', icon: Link2 },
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

  useEffect(() => {
    recentService.list().then((data) => setRecentItems(data.items.slice(0, 5))).catch(() => {});
  }, []);
  const firstName = user?.displayName?.split(' ')[0] || 'there';
  const [today] = useState(() => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()));
  const [prompt] = useState(() => prompts[Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000) % prompts.length]);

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
          <div className="section-heading"><h2>Recently updated</h2><Button to="/notes" variant="secondary">View notes</Button></div>
          <div className="empty-list"><BookOpenText size={28} /><p>Your latest notes will appear here.</p></div>
        </Card>

        <Card>
          <div className="section-heading"><h2>Recent journal entries</h2><Button to="/journal" variant="secondary">View journal</Button></div>
          <div className="empty-list"><CalendarDays size={28} /><p>Your reflections will appear here.</p></div>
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
      </div>
    </section>
  );
}

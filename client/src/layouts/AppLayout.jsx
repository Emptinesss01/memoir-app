import { Link, NavLink, Outlet } from 'react-router-dom';
import { BookOpenText, Bookmark, CalendarDays, LayoutDashboard, LogOut, NotebookPen, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/notes', label: 'Notes', icon: NotebookPen },
  { to: '/journal', label: 'Journal', icon: CalendarDays },
  { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/collections', label: 'Collections', icon: BookOpenText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/dashboard"><BookOpenText size={28} /><span>Memoir</span></Link>
        <nav>{navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to}><Icon size={20} /><span>{label}</span></NavLink>)}</nav>
        <div className="sidebar-footer">
          <div className="account"><span>{user?.displayName?.[0]?.toUpperCase()}</span><div><strong>{user?.displayName}</strong><small>{user?.email}</small></div></div>
          <button onClick={logout} className="icon-button" aria-label="Log out"><LogOut size={18} /></button>
        </div>
      </aside>
      <main className="main-content"><Outlet /></main>
    </div>
  );
}

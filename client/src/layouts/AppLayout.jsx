import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpenText, Bookmark, CalendarDays, LayoutDashboard, LogOut, Menu, NotebookPen, Search, Settings, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/notes', label: 'Notes', icon: NotebookPen },
  { to: '/journal', label: 'Journal', icon: CalendarDays },
  { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/collections', label: 'Collections', icon: BookOpenText },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <Link className="brand compact" to="/dashboard" onClick={closeMenu}><BookOpenText size={24} /><span>Memoir</span></Link>
        <button className="icon-button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {menuOpen && <button className="menu-backdrop" onClick={closeMenu} aria-label="Close navigation" />}

      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`}>
        <Link className="brand" to="/dashboard" onClick={closeMenu}><BookOpenText size={28} /><span>Memoir</span></Link>
        <nav aria-label="Primary navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={closeMenu} className={({ isActive }) => isActive || (to !== '/dashboard' && location.pathname.startsWith(to)) ? 'active' : ''}>
              <Icon size={20} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="account"><span>{user?.displayName?.[0]?.toUpperCase()}</span><div><strong>{user?.displayName}</strong><small>{user?.email}</small></div></div>
          <button onClick={() => { closeMenu(); logout(); }} className="icon-button" aria-label="Log out"><LogOut size={18} /></button>
        </div>
      </aside>

      <main className="main-content"><Outlet /></main>
    </div>
  );
}

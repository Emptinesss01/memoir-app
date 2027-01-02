import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ConfirmProvider } from './context/ConfirmContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import { AuthLayout } from './pages/AuthPage.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { ProtectedRoute } from './layouts/ProtectedRoute.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { NotesPage } from './pages/NotesPage.jsx';
import { NoteEditorPage } from './pages/NoteEditorPage.jsx';
import { JournalPage } from './pages/JournalPage.jsx';
import { JournalEditorPage } from './pages/JournalEditorPage.jsx';
import { BookmarkEditorPage } from './pages/BookmarkEditorPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';
import { BookmarksPage } from './pages/BookmarksPage.jsx';
import { CollectionsPage } from './pages/CollectionsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function RootRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading Memoir…</div>;
  return <Navigate to={user ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
      <ConfirmProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/login" element={<AuthLayout mode="login" />} />
          <Route path="/register" element={<AuthLayout mode="register" />} />
          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/notes/new" element={<NoteEditorPage />} />
            <Route path="/notes/:id/edit" element={<NoteEditorPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/journal/new" element={<JournalEditorPage />} />
            <Route path="/journal/:id/edit" element={<JournalEditorPage />} />
            <Route path="/bookmarks" element={<BookmarksPage />} />
            <Route path="/bookmarks/new" element={<BookmarkEditorPage />} />
            <Route path="/bookmarks/:id/edit" element={<BookmarkEditorPage />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
      </ConfirmProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

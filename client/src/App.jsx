import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AuthLayout } from './pages/AuthPage.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { ProtectedRoute } from './layouts/ProtectedRoute.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function RootRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading Memoir…</div>;
  return <Navigate to={user ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/login" element={<AuthLayout mode="login" />} />
          <Route path="/register" element={<AuthLayout mode="register" />} />
          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

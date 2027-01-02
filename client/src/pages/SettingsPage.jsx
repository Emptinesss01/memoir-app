import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, KeyRound, Sun, Moon, Trash2, UserRound } from 'lucide-react';
import { accountService } from '../services/settings.service.js';
import { useAuth } from '../hooks/useAuth.js';
import { useSettings } from '../hooks/useSettings.js';
import { useConfirm } from '../hooks/useConfirm.js';
import { MOODS } from '../utils/moods.js';
import { PageHeader } from '../components/PageHeader.jsx';
import { Button } from '../components/Button.jsx';
import { Card } from '../components/Card.jsx';

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const { settings, setSettings, updateSettings } = useSettings();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(() => user?.displayName ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const confirm = useConfirm();

  async function run(action, successMessage) {
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(successMessage);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    await run(async () => {
      await accountService.updateProfile({ displayName: displayName.trim() });
      await refreshUser();
    }, 'Profile updated.');
    setSavingProfile(false);
  }

  async function savePassword(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    await run(async () => {
      await accountService.updatePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }, 'Password updated.');
    setSavingPassword(false);
  }

  async function savePreferences(event) {
    event.preventDefault();
    setSavingSettings(true);
    await run(() => updateSettings({ theme: settings.theme, defaultMood: settings.defaultMood || null, writingPreferences: settings.writingPreferences }), 'Preferences saved.');
    setSavingSettings(false);
  }

  async function exportJson() {
    setError('');
    try {
      const data = await accountService.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `memoir-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    if (!(await confirm('This will permanently delete your Memoir account and all data. Continue?', { title: 'Delete account?', confirmLabel: 'Delete account' }))) return;
    setDeleting(true);
    setError('');
    try {
      await accountService.deleteAccount({ password: deletePassword });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  return (
    <section className="settings-page">
      <PageHeader eyebrow="Settings" title="Make Memoir yours" description="Profile, appearance, writing preferences, data, and account controls." />

      {message && <div className="form-success" role="status">{message}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="settings-grid">
        <Card className="settings-card">
          <div className="settings-card-heading"><UserRound size={20} /><div><h2>Profile</h2><p className="muted">How you appear inside Memoir.</p></div></div>
          <form onSubmit={saveProfile} className="settings-form">
            <label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength="80" required /></label>
            <label>Email<input value={user?.email ?? ''} disabled /></label>
            <Button type="submit" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save profile'}</Button>
          </form>
        </Card>

        <Card className="settings-card">
          <div className="settings-card-heading"><KeyRound size={20} /><div><h2>Password</h2><p className="muted">Keep your account secure.</p></div></div>
          <form onSubmit={savePassword} className="settings-form">
            <label>Current password<input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required /></label>
            <label>New password<input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength="10" required /></label>
            <label>Confirm new password<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength="10" required /></label>
            <Button type="submit" variant="secondary" disabled={savingPassword}>{savingPassword ? 'Updating…' : 'Update password'}</Button>
          </form>
        </Card>

        <Card className="settings-card">
          <div className="settings-card-heading"><Moon size={20} /><div><h2>Preferences</h2><p className="muted">Theme and journaling defaults.</p></div></div>
          <form onSubmit={savePreferences} className="settings-form">
            <div className="theme-toggle" role="group" aria-label="Theme">
              <button type="button" className={settings.theme === 'light' ? 'active' : ''} onClick={() => setSettings((current) => ({ ...current, theme: 'light' }))}><Sun size={17} /> Light</button>
              <button type="button" className={settings.theme === 'dark' ? 'active' : ''} onClick={() => setSettings((current) => ({ ...current, theme: 'dark' }))}><Moon size={17} /> Dark</button>
            </div>
            <label>Default journal mood
              <select value={settings.defaultMood} onChange={(event) => setSettings((current) => ({ ...current, defaultMood: event.target.value }))}>
                <option value="">No default</option>
                {MOODS.map((mood) => <option key={mood.value} value={mood.value}>{mood.label}</option>)}
              </select>
            </label>
            <Button type="submit" variant="secondary" disabled={savingSettings}>{savingSettings ? 'Saving…' : 'Save preferences'}</Button>
          </form>
        </Card>

        <Card className="settings-card">
          <div className="settings-card-heading"><Download size={20} /><div><h2>Data</h2><p className="muted">Export everything you have saved.</p></div></div>
          <div className="settings-actions">
            <Button type="button" variant="secondary" onClick={exportJson}><Download size={17} />Export JSON</Button>
          </div>
        </Card>

        <Card className="settings-card danger-card">
          <div className="settings-card-heading"><Trash2 size={20} /><div><h2>Danger zone</h2><p className="muted">Permanently delete your account and all Memoir data.</p></div></div>
          <form onSubmit={deleteAccount} className="settings-form">
            <label>Confirm password<input type="password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" required /></label>
            <Button type="submit" variant="secondary" className="danger-button" disabled={deleting}>{deleting ? 'Deleting…' : 'Delete account'}</Button>
          </form>
        </Card>
      </div>
    </section>
  );
}

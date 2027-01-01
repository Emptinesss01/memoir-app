import { useCallback, useEffect, useMemo, useState } from 'react';
import { accountService } from '../services/settings.service.js';
import { useAuth } from '../hooks/useAuth.js';
import { SettingsContext } from './settingsContext.js';

const DEFAULT_SETTINGS = { theme: 'light', defaultMood: '', writingPreferences: {} };

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      queueMicrotask(() => {
        if (!cancelled) {
          setSettings(DEFAULT_SETTINGS);
          setLoading(false);
        }
      });
      return () => { cancelled = true; };
    }

    accountService.getSettings()
      .then((data) => { if (!cancelled) setSettings(data.settings); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  const updateSettings = useCallback(async (patch) => {
    const data = await accountService.updateSettings(patch);
    setSettings(data.settings);
    return data.settings;
  }, []);

  const value = useMemo(() => ({ settings, setSettings, loading, updateSettings }), [settings, loading, updateSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface Settings {
  /** Скрывать доски для взрослых (18+) в общей ленте и списке досок */
  sfw: boolean;
}

const DEFAULTS: Settings = { sfw: true };
const STORAGE_KEY = 'dva4:settings';

interface SettingsContextValue {
  settings: Settings;
  /** Настройки прочитаны из localStorage */
  loaded: boolean;
  setSfw: (value: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Settings>;
        if (typeof parsed.sfw === 'boolean') {
          setSettings({ ...DEFAULTS, sfw: parsed.sfw });
        }
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  const setSfw = useCallback((value: boolean) => {
    setSettings((prev) => {
      const next: Settings = { ...prev, sfw: value };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, loaded, setSfw }), [settings, loaded, setSfw]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}

'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface ThemePreset {
  id: string;
  name: string;
  accent: string;
  accentStrong: string;
  bgBase: string;
  bgSurface: string;
  minLevel: number;
  gradient?: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'blueprint',
    name: 'Blueprint Cyan',
    accent: '#38bdf8',
    accentStrong: '#0ea5e9',
    bgBase: '#0b0e14',
    bgSurface: '#111622',
    minLevel: 1,
  },
  {
    id: 'emerald',
    name: 'Emerald Matrix',
    accent: '#34d399',
    accentStrong: '#10b981',
    bgBase: '#07100e',
    bgSurface: '#0d1a16',
    minLevel: 2,
  },
  {
    id: 'violet',
    name: 'Cyber Violet',
    accent: '#a78bfa',
    accentStrong: '#8b5cf6',
    bgBase: '#0c0a16',
    bgSurface: '#141126',
    minLevel: 3,
  },
  {
    id: 'amber',
    name: 'Solar Amber',
    accent: '#fbbf24',
    accentStrong: '#f59e0b',
    bgBase: '#110d08',
    bgSurface: '#1b150d',
    minLevel: 4,
  },
  {
    id: 'crimson',
    name: 'Crimson Core',
    accent: '#fb7185',
    accentStrong: '#f43f5e',
    bgBase: '#12090d',
    bgSurface: '#1d1016',
    minLevel: 5,
  },
  {
    id: 'acid',
    name: 'Matrix Acid',
    accent: '#a3e635',
    accentStrong: '#65a30d',
    bgBase: '#090e07',
    bgSurface: '#121b0d',
    minLevel: 10,
    gradient: 'linear-gradient(135deg, #34d399 0%, #a3e635 50%, #38bdf8 100%)',
  },
  {
    id: 'celestial',
    name: 'Celestial Gold',
    accent: '#22d3ee',
    accentStrong: '#a855f7',
    bgBase: '#070a14',
    bgSurface: '#101528',
    minLevel: 20,
    gradient: 'linear-gradient(135deg, #22d3ee 0%, #a855f7 50%, #fbbf24 100%)',
  },
];

export interface GradientPreset {
  id: string;
  name: string;
  value: string;
  minLevel: number;
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  { id: 'none', name: 'Brak (jednolity)', value: '', minLevel: 1 },
  {
    id: 'aurora',
    name: 'Aurora Cyan → Violet',
    value: 'linear-gradient(135deg, #22d3ee 0%, #818cf8 55%, #c084fc 100%)',
    minLevel: 8,
  },
  {
    id: 'sunset',
    name: 'Sunset Amber → Rose',
    value: 'linear-gradient(135deg, #fbbf24 0%, #fb7185 55%, #a855f7 100%)',
    minLevel: 8,
  },
  {
    id: 'mint',
    name: 'Neon Mint → Blue',
    value: 'linear-gradient(135deg, #34d399 0%, #22d3ee 50%, #3b82f6 100%)',
    minLevel: 10,
  },
  {
    id: 'prism',
    name: 'Mythic Prism',
    value: 'linear-gradient(135deg, #a855f7 0%, #ec4899 45%, #38bdf8 100%)',
    minLevel: 12,
  },
];

export type GlowIntensity = 'subtle' | 'medium' | 'neon';

export interface ThemeSettings {
  presetId: string;
  accent: string;
  accentStrong: string;
  bgBase: string;
  bgSurface: string;
  glow: GlowIntensity;
  animationsEnabled: boolean;
  gradientId: string;
  accentGradient: string;
}

const DEFAULT_THEME: ThemeSettings = {
  presetId: 'blueprint',
  accent: '#38bdf8',
  accentStrong: '#0ea5e9',
  bgBase: '#0b0e14',
  bgSurface: '#111622',
  glow: 'neon',
  animationsEnabled: true,
  gradientId: 'none',
  accentGradient: '',
};

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '56 189 248';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r} ${g} ${b}`;
}

interface ThemeContextValue {
  theme: ThemeSettings;
  adminUnlockAll: boolean;
  setAdminUnlockAll: (enabled: boolean) => void;
  applyPreset: (preset: ThemePreset) => void;
  applyGradient: (preset: GradientPreset) => void;
  setCustomAccent: (hex: string) => void;
  setGlow: (glow: GlowIntensity) => void;
  setAnimationsEnabled: (enabled: boolean) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const STORAGE_KEY = 'coreloop-theme-v1';
const ADMIN_UNLOCK_KEY = 'coreloop-admin-unlock-all-v1';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [adminUnlockAll, setAdminUnlockAllState] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
        setTheme((prev) => ({ ...prev, ...parsed }));
      }
      const unlockRaw = localStorage.getItem(ADMIN_UNLOCK_KEY);
      if (unlockRaw === '1') {
        setAdminUnlockAllState(true);
      }
    } catch {
      // ignore invalid localStorage
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--cl-accent', theme.accent);
    root.style.setProperty('--cl-accent-strong', theme.accentStrong);
    root.style.setProperty('--cl-accent-rgb', hexToRgbTriplet(theme.accent));
    root.style.setProperty('--cl-bg-base', theme.bgBase);
    root.style.setProperty('--cl-bg-surface', theme.bgSurface);

    if (theme.accentGradient) {
      root.style.setProperty('--cl-accent-gradient', theme.accentGradient);
    } else {
      root.style.removeProperty('--cl-accent-gradient');
    }

    const glowAlpha =
      theme.glow === 'subtle' ? '0.10' : theme.glow === 'medium' ? '0.22' : '0.38';
    root.style.setProperty('--cl-glow-alpha', glowAlpha);

    if (theme.animationsEnabled) {
      root.classList.remove('reduce-motion');
    } else {
      root.classList.add('reduce-motion');
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // ignore storage quota
    }
  }, [theme]);

  const setAdminUnlockAll = useCallback((enabled: boolean) => {
    setAdminUnlockAllState(enabled);
    try {
      localStorage.setItem(ADMIN_UNLOCK_KEY, enabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  const applyPreset = useCallback((preset: ThemePreset) => {
    setTheme((prev) => ({
      ...prev,
      presetId: preset.id,
      accent: preset.accent,
      accentStrong: preset.accentStrong,
      bgBase: preset.bgBase,
      bgSurface: preset.bgSurface,
      ...(preset.gradient
        ? { gradientId: preset.id, accentGradient: preset.gradient }
        : { gradientId: 'none', accentGradient: '' }),
    }));
  }, []);

  const applyGradient = useCallback((preset: GradientPreset) => {
    setTheme((prev) => ({
      ...prev,
      gradientId: preset.id,
      accentGradient: preset.value,
    }));
  }, []);

  const setCustomAccent = useCallback((hex: string) => {
    setTheme((prev) => ({
      ...prev,
      presetId: 'custom',
      accent: hex,
      accentStrong: hex,
    }));
  }, []);

  const setGlow = useCallback((glow: GlowIntensity) => {
    setTheme((prev) => ({ ...prev, glow }));
  }, []);

  const setAnimationsEnabled = useCallback((animationsEnabled: boolean) => {
    setTheme((prev) => ({ ...prev, animationsEnabled }));
  }, []);

  const resetTheme = useCallback(() => {
    setTheme(DEFAULT_THEME);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        adminUnlockAll,
        setAdminUnlockAll,
        applyPreset,
        applyGradient,
        setCustomAccent,
        setGlow,
        setAnimationsEnabled,
        resetTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

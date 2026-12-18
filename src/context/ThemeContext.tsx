'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface ThemePreset {
  id: string;
  name: string;
  accent: string;
  accentStrong: string;
  bgBase: string;
  bgSurface: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'blueprint',
    name: 'Blueprint Cyan',
    accent: '#38bdf8',
    accentStrong: '#0ea5e9',
    bgBase: '#0b0e14',
    bgSurface: '#111622',
  },
  {
    id: 'emerald',
    name: 'Emerald Matrix',
    accent: '#34d399',
    accentStrong: '#10b981',
    bgBase: '#07100e',
    bgSurface: '#0d1a16',
  },
  {
    id: 'violet',
    name: 'Cyber Violet',
    accent: '#a78bfa',
    accentStrong: '#8b5cf6',
    bgBase: '#0c0a16',
    bgSurface: '#141126',
  },
  {
    id: 'amber',
    name: 'Solar Amber',
    accent: '#fbbf24',
    accentStrong: '#f59e0b',
    bgBase: '#110d08',
    bgSurface: '#1b150d',
  },
  {
    id: 'crimson',
    name: 'Crimson Core',
    accent: '#fb7185',
    accentStrong: '#f43f5e',
    bgBase: '#12090d',
    bgSurface: '#1d1016',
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
}

const DEFAULT_THEME: ThemeSettings = {
  presetId: 'blueprint',
  accent: '#38bdf8',
  accentStrong: '#0ea5e9',
  bgBase: '#0b0e14',
  bgSurface: '#111622',
  glow: 'neon',
  animationsEnabled: true,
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
  applyPreset: (preset: ThemePreset) => void;
  setCustomAccent: (hex: string) => void;
  setGlow: (glow: GlowIntensity) => void;
  setAnimationsEnabled: (enabled: boolean) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const STORAGE_KEY = 'coreloop-theme-v1';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
        setTheme((prev) => ({ ...prev, ...parsed }));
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

  const applyPreset = useCallback((preset: ThemePreset) => {
    setTheme((prev) => ({
      ...prev,
      presetId: preset.id,
      accent: preset.accent,
      accentStrong: preset.accentStrong,
      bgBase: preset.bgBase,
      bgSurface: preset.bgSurface,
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
        applyPreset,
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
  if (!ctx) {
    throw new Error('useTheme musi być użyty wewnątrz ThemeProvider.');
  }
  return ctx;
}

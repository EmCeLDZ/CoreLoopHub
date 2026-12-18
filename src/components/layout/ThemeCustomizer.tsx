'use client';

import React, { useState } from 'react';
import { Palette, RotateCcw, Sparkles } from 'lucide-react';
import {
  THEME_PRESETS,
  useTheme,
  type GlowIntensity,
} from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export function ThemeCustomizer() {
  const {
    theme,
    applyPreset,
    setCustomAccent,
    setGlow,
    setAnimationsEnabled,
    resetTheme,
  } = useTheme();
  const [open, setOpen] = useState(false);

  const glowOptions: { id: GlowIntensity; label: string }[] = [
    { id: 'subtle', label: 'Subtelna' },
    { id: 'medium', label: 'Średnia' },
    { id: 'neon', label: 'Next-Gen Neon' },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Konfigurator motywu i kolorów"
        aria-label="Konfigurator motywu i kolorów"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[var(--cl-bg-surface)] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-all hover:border-[var(--cl-accent)] hover:text-white"
      >
        <span
          className="h-3 w-3 rounded-full shadow-sm"
          style={{
            backgroundColor: theme.accent,
            boxShadow: `0 0 10px ${theme.accent}`,
          }}
        />
        <Palette className="h-3.5 w-3.5" />
        <span className="hidden xl:inline">Motyw</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Konfigurator Motywu & HUD"
        subtitle="Dostosuj paletę Unreal Blueprint, poświatę neonową oraz animacje interfejsu."
        maxWidth="md"
      >
        <div className="space-y-6">
          {/* Presety */}
          <div className="space-y-2.5">
            <label className="block font-mono text-xs uppercase tracking-wider text-slate-400">
              Gotowe motywy Next-Gen
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {THEME_PRESETS.map((preset) => {
                const active = theme.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-[var(--cl-accent)] bg-white/5 shadow-lg'
                        : 'border-slate-800 bg-[#0b0e14]/80 hover:border-slate-700'
                    }`}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-lg border border-white/20"
                      style={{
                        backgroundColor: preset.accent,
                        boxShadow: `0 0 14px ${preset.accent}80`,
                      }}
                    />
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-white">
                        {preset.name}
                      </span>
                      <span className="block font-mono text-[10px] text-slate-400">
                        {preset.accent}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Własny kolor */}
          <div className="space-y-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-slate-400">
              Własny kolor akcentu
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
              <input
                type="color"
                value={theme.accent}
                onChange={(e) => setCustomAccent(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                aria-label="Wybierz własny kolor akcentu"
              />
              <div className="flex-1">
                <p className="text-xs font-medium text-white">Dowolny kolor HEX</p>
                <p className="font-mono text-xs text-slate-400">{theme.accent.toUpperCase()}</p>
              </div>
            </div>
          </div>

          {/* Poświata */}
          <div className="space-y-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-slate-400">
              Intensywność poświaty (Glow)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {glowOptions.map((opt) => {
                const active = theme.glow === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGlow(opt.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                      active
                        ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                        : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animacje */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[var(--cl-accent)]" />
              <div>
                <p className="text-sm font-medium text-white">Animacje Next-Gen HUD</p>
                <p className="text-xs text-slate-400">
                  Ruchoma siatka blueprint, skanery i przejścia kart.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={theme.animationsEnabled}
              onChange={(e) => setAnimationsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[var(--cl-accent)]"
            />
          </label>

          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            <Button variant="ghost" size="sm" onClick={resetTheme}>
              <RotateCcw className="h-3.5 w-3.5" />
              Przywróć domyślny
            </Button>
            <Button variant="primary" size="sm" onClick={() => setOpen(false)}>
              Gotowe
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

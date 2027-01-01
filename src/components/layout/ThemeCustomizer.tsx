'use client';

import React, { useEffect, useState } from 'react';
import { Lock, Palette, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  GRADIENT_PRESETS,
  THEME_PRESETS,
  useTheme,
  type GlowIntensity,
} from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { isSoundFxEnabled, setSoundFxEnabled } from '@/lib/soundFx';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export function ThemeCustomizer() {
  const {
    theme,
    adminUnlockAll,
    applyPreset,
    applyGradient,
    setCustomAccent,
    setGlow,
    setAnimationsEnabled,
    resetTheme,
  } = useTheme();
  const { profile, isAdmin } = useAuth();
  const { getUserXp } = useData();
  const [open, setOpen] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);

  useEffect(() => {
    setSfxEnabled(isSoundFxEnabled());
  }, [open]);

  const userLevel = profile ? getUserXp(profile).level : 1;
  const effectiveLevel = isAdmin && adminUnlockAll ? 999 : userLevel;

  const glowOptions: { id: GlowIntensity; label: string; minLevel: number }[] = [
    { id: 'subtle', label: 'Subtelna', minLevel: 1 },
    { id: 'medium', label: 'Średnia', minLevel: 1 },
    { id: 'neon', label: 'Next-Gen Neon', minLevel: 5 },
  ];

  const customHexUnlocked = effectiveLevel >= 4;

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
            background: theme.accentGradient || theme.accent,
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
        subtitle={`Twój poziom: LVL ${userLevel}${
          isAdmin && adminUnlockAll ? ' (TRYB TESTOWY ADMINA: wszystko odblokowane)' : ''
        }`}
        maxWidth="lg"
      >
        <div className="space-y-5">
          {/* Presety */}
          <div className="space-y-2.5">
            <label className="block font-mono text-xs uppercase tracking-wider text-slate-400">
              Gotowe motywy Next-Gen (odblokowywane poziomem)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {THEME_PRESETS.map((preset) => {
                const active = theme.presetId === preset.id;
                const unlocked = effectiveLevel >= preset.minLevel;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && applyPreset(preset)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-[var(--cl-accent)] bg-white/5 shadow-lg'
                        : unlocked
                        ? 'border-slate-800 bg-[#0b0e14]/80 hover:border-slate-700'
                        : 'cursor-not-allowed border-slate-800/60 bg-[#0b0e14]/40 opacity-55'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-6 w-6 shrink-0 rounded-lg border border-white/20"
                        style={{
                          background: preset.gradient || preset.accent,
                          boxShadow: unlocked ? `0 0 14px ${preset.accent}80` : undefined,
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
                    </div>
                    {!unlocked && (
                      <Badge variant="slate" mono>
                        <Lock className="h-3 w-3" />
                        LVL {preset.minLevel}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gradienty (LVL 8+) */}
          <div className="space-y-2">
            <label className="flex items-center justify-between font-mono text-xs uppercase tracking-wider text-slate-400">
              <span>Gradienty akcentu (LVL 8+)</span>
              {effectiveLevel < 8 && (
                <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                  <Lock className="h-3 w-3" />
                  Odblokuje się na LVL 8
                </span>
              )}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {GRADIENT_PRESETS.map((g) => {
                const active = theme.gradientId === g.id;
                const unlocked = effectiveLevel >= g.minLevel;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && applyGradient(g)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-all ${
                      active
                        ? 'border-[var(--cl-accent)] bg-white/5 text-white'
                        : unlocked
                        ? 'border-slate-800 bg-[#0b0e14] text-slate-300 hover:border-slate-700'
                        : 'cursor-not-allowed border-slate-800/60 bg-[#0b0e14]/40 text-slate-500 opacity-55'
                    }`}
                  >
                    <span
                      className="h-4 w-7 shrink-0 rounded border border-white/15"
                      style={{ background: g.value || theme.accent }}
                    />
                    <span className="flex-1 truncate font-medium">{g.name}</span>
                    {!unlocked && (
                      <span className="font-mono text-[9px]">L{g.minLevel}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Własny kolor */}
          <div className="space-y-2">
            <label className="flex items-center justify-between font-mono text-xs uppercase tracking-wider text-slate-400">
              <span>Własny kolor akcentu</span>
              {!customHexUnlocked && (
                <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                  <Lock className="h-3 w-3" />
                  Od LVL 4
                </span>
              )}
            </label>
            <div
              className={`flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-3 ${
                !customHexUnlocked ? 'opacity-55' : ''
              }`}
            >
              <input
                type="color"
                disabled={!customHexUnlocked}
                value={theme.accent}
                onChange={(e) => setCustomAccent(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent p-0 disabled:cursor-not-allowed"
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
                const unlocked = effectiveLevel >= opt.minLevel;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && setGlow(opt.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                      active
                        ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                        : unlocked
                        ? 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                        : 'cursor-not-allowed border-slate-800/60 bg-[#0b0e14]/40 text-slate-500 opacity-55'
                    }`}
                  >
                    {opt.label}
                    {!unlocked && ` (L${opt.minLevel})`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animacje + Dźwięki UI */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--cl-accent)]" />
                <div>
                  <p className="text-xs font-medium text-white">Animacje HUD</p>
                  <p className="text-[10px] text-slate-400">Siatka, aura, przejścia.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={theme.animationsEnabled}
                onChange={(e) => setAnimationsEnabled(e.target.checked)}
                className="h-4 w-4 accent-[var(--cl-accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
              <div className="flex items-center gap-2">
                {sfxEnabled ? (
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-500" />
                )}
                <div>
                  <p className="text-xs font-medium text-white">Dźwięki akcji (SFX)</p>
                  <p className="text-[10px] text-slate-400">Przejęcie, review, gotowe.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={sfxEnabled}
                onChange={(e) => {
                  const next = e.target.checked;
                  setSfxEnabled(next);
                  setSoundFxEnabled(next);
                }}
                className="h-4 w-4 accent-[var(--cl-accent)]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-3">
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

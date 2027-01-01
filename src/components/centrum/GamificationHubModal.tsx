'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  FolderArchive,
  GraduationCap,
  Lock,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  LEVEL_THRESHOLDS,
  LEVEL_TIER_META,
  LEVEL_UNLOCKS,
  type AchievementCategory,
  type AchievementRarity,
  type UserXpSummary,
} from '@/lib/xpSystem';
import type { UserProfile } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

interface GamificationHubModalProps {
  open: boolean;
  onClose: () => void;
  profile?: UserProfile;
  xp: UserXpSummary;
  rankPosition?: number;
  totalUsers?: number;
}

const RARITY_STYLES: Record<
  AchievementRarity,
  { label: string; border: string; bg: string; text: string }
> = {
  common: {
    label: 'Pospolite',
    border: 'border-slate-700',
    bg: 'bg-slate-800/40',
    text: 'text-slate-300',
  },
  rare: {
    label: 'Rzadkie',
    border: 'border-sky-500/45',
    bg: 'bg-sky-500/10',
    text: 'text-sky-300',
  },
  epic: {
    label: 'Epickie',
    border: 'border-purple-500/50',
    bg: 'bg-purple-500/12',
    text: 'text-purple-300',
  },
  legendary: {
    label: 'Legendarne',
    border: 'border-amber-400/60',
    bg: 'bg-amber-500/15',
    text: 'text-amber-200',
  },
};

const CATEGORY_TABS: Array<{ id: 'ALL' | 'UNLOCKED' | 'LOCKED' | AchievementCategory; label: string }> = [
  { id: 'ALL', label: 'Wszystkie' },
  { id: 'UNLOCKED', label: 'Zdobyte' },
  { id: 'LOCKED', label: 'Do zdobycia' },
  { id: 'tasks', label: 'Zadania' },
  { id: 'assets', label: 'Assety' },
  { id: 'mentoring', label: 'Mentorstwo' },
  { id: 'community', label: 'Społeczność' },
  { id: 'mastery', label: 'Mistrzostwo' },
];

export function GamificationHubModal({
  open,
  onClose,
  profile,
  xp,
  rankPosition,
  totalUsers,
}: GamificationHubModalProps) {
  const [sectionTab, setSectionTab] = useState<'achievements' | 'unlocks' | 'levels' | 'rules'>('achievements');
  const [filter, setFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED' | AchievementCategory>('ALL');

  const tierMeta = LEVEL_TIER_META[xp.tier];
  const unlockedCount = xp.badges.length;
  const totalCount = xp.allAchievements.length;

  const visibleAchievements = useMemo(() => {
    return xp.allAchievements.filter((a) => {
      if (filter === 'ALL') return true;
      if (filter === 'UNLOCKED') return a.unlocked;
      if (filter === 'LOCKED') return !a.unlocked;
      return a.category === filter;
    });
  }, [xp.allAchievements, filter]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Centrum Grywalizacji RPG"
      subtitle={
        profile
          ? `${profile.displayName} • Poziom ${xp.level} (${xp.title}) • Ranga: ${tierMeta.label}`
          : `Poziom ${xp.level} • ${xp.title}`
      }
      maxWidth="2xl"
    >
      <div className="space-y-5">
        {/* Hero RPG Stat Card */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-5 ${tierMeta.borderClass} bg-[#0b0e14]`}
          style={{
            boxShadow: `0 0 36px -12px ${tierMeta.glowHex}55`,
          }}
        >
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-25 blur-3xl"
            style={{ background: tierMeta.gradient }}
          />

          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/15 font-mono shadow-lg"
                style={{
                  background: tierMeta.gradient,
                  color: '#0b0e14',
                }}
              >
                <span className="text-[10px] font-bold uppercase leading-none opacity-80">LVL</span>
                <span className="text-2xl font-black leading-none">{xp.level}</span>
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-extrabold text-white">{xp.title}</h3>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${tierMeta.badgeClass}`}
                  >
                    Ranga: {tierMeta.label}
                  </span>
                </div>
                <p className="font-mono text-xs text-slate-300">
                  <strong className="text-white">{xp.totalXp} XP</strong> łącznie • brakuje{' '}
                  <strong style={{ color: tierMeta.glowHex }}>
                    {Math.max(0, xp.nextLevelTarget - xp.totalXp)} XP
                  </strong>{' '}
                  do poziomu {xp.level + 1}
                </p>
                {rankPosition && totalUsers && (
                  <p className="font-mono text-[11px] text-slate-400">
                    Pozycja w rankingu ekipy:{' '}
                    <strong className="text-amber-300">#{rankPosition}</strong> / {totalUsers}
                  </p>
                )}
              </div>
            </div>

            <div className="text-right font-mono">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-200">
                <Trophy className="h-4 w-4 text-amber-400" />
                {unlockedCount} / {totalCount} osiągnięć
              </div>
            </div>
          </div>

          {/* Pasek XP */}
          <div className="relative mt-4 space-y-1.5">
            <div className="flex justify-between font-mono text-[10px] text-slate-400">
              <span>LVL {xp.level} ({xp.currentLevelFloor} XP)</span>
              <span style={{ color: tierMeta.glowHex }}>{xp.progressPct}%</span>
              <span>LVL {xp.level + 1} ({xp.nextLevelTarget} XP)</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-800/90">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${xp.progressPct}%`,
                  background: tierMeta.gradient,
                  boxShadow: `0 0 14px ${tierMeta.glowHex}`,
                }}
              />
            </div>
          </div>

          {/* Statystyki RPG */}
          <div className="relative mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#111622]/90 p-2.5">
              <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                Ukończone zad.
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-white">
                {xp.completedTasksCount}{' '}
                <span className="text-[10px] font-normal text-emerald-400">
                  (+{xp.breakdown.tasksXp} XP)
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#111622]/90 p-2.5">
              <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <FolderArchive className="h-3 w-3 text-sky-400" />
                Assety (zatw.)
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-white">
                {xp.assetsCount} ({xp.approvedAssetsCount}){' '}
                <span className="text-[10px] font-normal text-sky-400">
                  (+{xp.breakdown.assetsXp} XP)
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#111622]/90 p-2.5">
              <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <GraduationCap className="h-3 w-3 text-purple-400" />
                Mentorstwo
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-white">
                {xp.mentorPairsCount}{' '}
                <span className="text-[10px] font-normal text-purple-400">
                  (+{xp.breakdown.mentoringXp} XP)
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#111622]/90 p-2.5">
              <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <Flame className="h-3 w-3 text-amber-400" />
                Hub & Profil
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-white">
                +{xp.breakdown.communityXp + xp.breakdown.profileXp} XP
              </p>
            </div>
          </div>
        </div>

        {/* Zakładki wewnątrz Hubu RPG */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
          {[
            { id: 'achievements' as const, label: `Osiągnięcia (${unlockedCount}/${totalCount})`, icon: Award },
            { id: 'unlocks' as const, label: 'Bonusy & Odblokowania', icon: Sparkles },
            { id: 'levels' as const, label: 'Drabinka (LVL 1–30+)', icon: Crown },
            { id: 'rules' as const, label: 'Jak zdobywać XP?', icon: Zap },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = sectionTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--cl-accent)] text-[#0b0e14]'
                    : 'bg-[#0b0e14] text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 1. Osiągnięcia */}
        {sectionTab === 'achievements' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] transition-colors ${
                    filter === cat.id
                      ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                      : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid max-h-[380px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {visibleAchievements.map((ach) => {
                const rarity = RARITY_STYLES[ach.rarity];
                const pct = Math.min(100, Math.round((ach.progress / Math.max(1, ach.target)) * 100));
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-3.5 transition-all ${
                      ach.unlocked
                        ? `${rarity.border} ${rarity.bg}`
                        : 'border-slate-800/80 bg-[#0b0e14]/70 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {ach.unlocked ? (
                          <Sparkles className={`h-4 w-4 shrink-0 ${rarity.text}`} />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        )}
                        <h4 className="text-xs font-bold text-white">{ach.label}</h4>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${rarity.bg} ${rarity.text}`}
                      >
                        {rarity.label}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-300 leading-relaxed">
                      {ach.description}
                    </p>
                    <div className="mt-2.5 space-y-1">
                      <div className="flex justify-between font-mono text-[10px]">
                        <span className={ach.unlocked ? 'text-emerald-300' : 'text-slate-500'}>
                          {ach.unlocked ? 'ZDOBYTE' : 'W TOKU'}
                        </span>
                        <span className="text-slate-400">
                          {ach.progress} / {ach.target}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            ach.unlocked ? 'bg-emerald-400' : 'bg-slate-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 1b. Bonusy i odblokowania za levele */}
        {sectionTab === 'unlocks' && (
          <div className="grid max-h-[400px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {LEVEL_UNLOCKS.map((perk) => {
              const unlocked = xp.level >= perk.level;
              const kindLabel =
                perk.kind === 'theme'
                  ? 'Motyw'
                  : perk.kind === 'gradient'
                  ? 'Gradient'
                  : perk.kind === 'card'
                  ? 'Karta Postaci'
                  : 'Funkcja';
              return (
                <div
                  key={perk.id}
                  className={`rounded-xl border p-3.5 transition-all ${
                    unlocked
                      ? 'border-emerald-500/40 bg-emerald-950/15'
                      : 'border-slate-800 bg-[#0b0e14]/75 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {unlocked ? (
                        <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      )}
                      <h4 className="text-xs font-bold text-white">{perk.label}</h4>
                    </div>
                    <Badge variant={unlocked ? 'emerald' : 'slate'} mono>
                      LVL {perk.level}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-300 leading-relaxed">
                    {perk.description}
                  </p>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px]">
                    <span className="text-slate-400">Typ: {kindLabel}</span>
                    <span className={unlocked ? 'text-emerald-300' : 'text-amber-300'}>
                      {unlocked ? 'ODBLOKOWANE' : `Od poziomu ${perk.level}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 2. Drabinka poziomów */}
        {sectionTab === 'levels' && (
          <div className="grid max-h-[400px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {LEVEL_THRESHOLDS.map((row) => {
              const meta = LEVEL_TIER_META[row.tier];
              const reached = xp.level >= row.level;
              const isCurrent = xp.level === row.level;
              return (
                <div
                  key={row.level}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                    isCurrent
                      ? `${meta.borderClass} bg-white/5 ring-1 ${meta.ringClass}`
                      : reached
                      ? 'border-emerald-500/25 bg-emerald-950/10'
                      : 'border-slate-800/80 bg-[#0b0e14]/70 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-extrabold"
                      style={
                        reached
                          ? { background: meta.gradient, color: '#0b0e14' }
                          : { background: '#1e293b', color: '#94a3b8' }
                      }
                    >
                      L{row.level}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{row.title}</p>
                      <p className="font-mono text-[10px] text-slate-400">
                        Ranga: {meta.label}
                      </p>
                    </div>
                  </div>
                  <Badge variant={reached ? 'emerald' : 'slate'} mono>
                    {row.minXp} XP
                  </Badge>
                </div>
              );
            })}
          </div>
        )}

        {/* 3. Zasady XP */}
        {sectionTab === 'rules' && (
          <div className="grid gap-2.5 text-xs sm:grid-cols-2">
            {[
              { label: 'Ukończenie zadania (Normalny / Niski)', value: '+100 XP', note: 'Liczone po trafieniu do kolumny Gotowe' },
              { label: 'Ukończenie zadania (Wysoki / Krytyczny)', value: '+130 XP', note: 'Premia za kluczowe zadania projektu' },
              { label: 'Przejęcie zadania (W toku)', value: '+15 XP', note: 'Jednorazowo za aktywne zadanie' },
              { label: 'Zatwierdzony asset w Banku', value: '+70 XP', note: 'Zwykły asset WIP: +40 XP' },
              { label: 'Opieka mentorska (para)', value: '+60 XP', note: 'Za każdą aktywną relację mentorską' },
              { label: 'Awans własnego pomysłu z Giełdy', value: '+150 XP', note: 'Premia dla autora wybranego projektu' },
              { label: 'Udział w wydarzeniu (Będę)', value: '+20 XP', note: 'Playtesty, calle i co-workingi' },
              { label: 'Głos w ankiecie / Giełdzie', value: '+10–15 XP', note: 'Limit 1 głosu na ankietę/pomysł (anty-farm)' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-3"
              >
                <div>
                  <p className="font-semibold text-white">{item.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{item.note}</p>
                </div>
                <Badge variant="emerald" mono>
                  {item.value}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

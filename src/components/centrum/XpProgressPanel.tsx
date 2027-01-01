'use client';

import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ChevronRight, Flame, FolderArchive, GraduationCap, Sparkles, Trophy } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { LEVEL_TIER_META } from '@/lib/xpSystem';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { GamificationHubModal } from '@/components/centrum/GamificationHubModal';
import type { UserProfile } from '@/types';

interface XpProgressPanelProps {
  currentProfile?: UserProfile;
  onInspectUser: (user: UserProfile) => void;
}

export function XpProgressPanel({
  currentProfile,
  onInspectUser,
}: XpProgressPanelProps) {
  const { users, getUserXp } = useData();
  const [hubOpen, setHubOpen] = useState(false);

  const myXp = useMemo(
    () => getUserXp(currentProfile),
    [getUserXp, currentProfile]
  );

  const allRanked = useMemo(() => {
    return users
      .map((u) => ({
        user: u,
        xp: getUserXp(u),
      }))
      .sort((a, b) => b.xp.totalXp - a.xp.totalXp);
  }, [users, getUserXp]);

  const leaderboard = useMemo(() => allRanked.slice(0, 5), [allRanked]);
  const myRank = useMemo(() => {
    if (!currentProfile) return undefined;
    const idx = allRanked.findIndex((r) => r.user.uid === currentProfile.uid);
    return idx >= 0 ? idx + 1 : undefined;
  }, [allRanked, currentProfile]);

  const tierMeta = LEVEL_TIER_META[myXp.tier];

  return (
    <>
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Karta poziomu aktualnego użytkownika — klikalna (otwiera RPG Hub) */}
      <Card
        glow
        onClick={() => setHubOpen(true)}
        className={`cursor-pointer space-y-4 lg:col-span-7 ${tierMeta.borderClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 font-mono text-sm font-black shadow-md"
              style={{
                background: tierMeta.gradient,
                color: '#0b0e14',
              }}
            >
              L{myXp.level}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white">
                  Poziom {myXp.level} • {myXp.title}
                </h2>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${tierMeta.badgeClass}`}
                >
                  {tierMeta.label}
                </span>
              </div>
              <p className="font-mono text-xs text-slate-400">
                {myXp.totalXp} XP łącznie • do następnego poziomu:{' '}
                {Math.max(0, myXp.nextLevelTarget - myXp.totalXp)} XP
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="sky" mono>
              <Flame className="h-3.5 w-3.5" />
              {myXp.totalXp} XP
            </Badge>
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-300">
              <Sparkles className="h-3 w-3" />
              Hub RPG
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between font-mono text-[11px] text-slate-400">
            <span>{myXp.currentLevelFloor} XP</span>
            <span style={{ color: 'var(--cl-accent)' }}>{myXp.progressPct}%</span>
            <span>{myXp.nextLevelTarget} XP</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${myXp.progressPct}%`,
                backgroundColor: 'var(--cl-accent)',
                boxShadow: '0 0 12px rgb(var(--cl-accent-rgb) / 0.6)',
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5">
            <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <CheckCircle2 className="h-3 w-3 text-emerald-400" />
              Zadania
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-white">
              +{myXp.breakdown.tasksXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5">
            <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <FolderArchive className="h-3 w-3 text-sky-400" />
              Assety
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-white">
              +{myXp.breakdown.assetsXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5">
            <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <GraduationCap className="h-3 w-3 text-emerald-400" />
              Mentorstwo
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-white">
              +{myXp.breakdown.mentoringXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5">
            <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <Award className="h-3 w-3 text-amber-400" />
              Hub & Profil
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-white">
              +{myXp.breakdown.communityXp + myXp.breakdown.profileXp} XP
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {myXp.badges.slice(0, 5).map((b) => (
              <Badge key={b.id} variant="amber" mono title={b.description}>
                <Award className="h-3 w-3" />
                {b.label}
              </Badge>
            ))}
            {myXp.badges.length > 5 && (
              <Badge variant="slate" mono>
                +{myXp.badges.length - 5} więcej
              </Badge>
            )}
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            Osiągnięcia: <strong className="text-white">{myXp.badges.length}/{myXp.allAchievements.length}</strong> • Kliknij po szczegóły
          </span>
        </div>
      </Card>

      {/* Top Twórców Ekipy */}
      <Card className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Trophy className="h-4 w-4 text-amber-400" />
            Ranking Aktywności Ekipy
          </h2>
          <span className="font-mono text-[10px] text-slate-500">TOP 5</span>
        </div>

        {leaderboard.length === 0 ? (
          <p className="py-4 text-xs text-slate-500">Brak jeszcze aktywności.</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((entry, idx) => (
              <button
                key={entry.user.uid}
                type="button"
                onClick={() => onInspectUser(entry.user)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0e14] px-3 py-2 text-left transition-colors hover:border-[var(--cl-accent)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="w-5 font-mono text-xs font-bold text-slate-500">
                    #{idx + 1}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={entry.user.avatarUrl}
                    alt={entry.user.displayName}
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {entry.user.displayName}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">
                      LVL {entry.xp.level} • {entry.xp.title}
                    </p>
                  </div>
                </div>
                <span
                  className="shrink-0 font-mono text-xs font-bold"
                  style={{ color: 'var(--cl-accent)' }}
                >
                  {entry.xp.totalXp} XP
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>

    <GamificationHubModal
      open={hubOpen}
      onClose={() => setHubOpen(false)}
      profile={currentProfile}
      xp={myXp}
      rankPosition={myRank}
      totalUsers={allRanked.length}
    />
    </>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { Filter, LogIn, Search, ShieldCheck, Users } from 'lucide-react';
import {
  AVAILABILITY_STATUSES,
  EXPERIENCE_LEVELS,
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type UserProfile,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { calculateUserXp } from '@/lib/xpSystem';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeletonGrid } from '@/components/ui/Skeleton';
import { CharacterCard } from '@/components/character/CharacterCard';
import { CharacterModal } from '@/components/character/CharacterModal';

export default function EkipaPage() {
  const { user, loading: authLoading, isDemoMode, signInWithGoogle } = useAuth();
  const {
    users,
    projects,
    projectMembers,
    tasks,
    assets,
    mentorships,
    pollVotes,
    eventRsvps,
    loading,
  } = useData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [expFilter, setExpFilter] = useState('ALL');
  const [mentorFilter, setMentorFilter] = useState<'ALL' | 'mentor' | 'needs_mentor'>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  const roleBalance = useMemo(() => {
    return GAME_ROLES.map((role) => {
      const count = users.filter(
        (u) => u.primaryRole === role || u.secondaryRoles.includes(role)
      ).length;
      return { role, short: ROLE_SHORT_LABELS[role], count };
    });
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          u.displayName.toLowerCase().includes(q) ||
          u.discordHandle.toLowerCase().includes(q) ||
          u.skills.some((s) => s.toLowerCase().includes(q)) ||
          u.bio.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (roleFilter !== 'ALL') {
        const hasRole =
          u.primaryRole === roleFilter ||
          u.secondaryRoles.includes(roleFilter as never) ||
          (mentorFilter === 'mentor' && u.mentorRoles?.includes(roleFilter as never)) ||
          (mentorFilter === 'needs_mentor' &&
            u.wantedMentorRoles?.includes(roleFilter as never));
        if (!hasRole) return false;
      }

      if (expFilter !== 'ALL' && u.experienceLevel !== expFilter) return false;

      if (mentorFilter === 'mentor' && !u.isMentor) return false;
      if (mentorFilter === 'needs_mentor' && !u.needsMentor) return false;

      if (statusFilter !== 'ALL' && u.availabilityStatus !== statusFilter) return false;

      if (projectFilter !== 'ALL') {
        const inProj = projectMembers.some(
          (m) => m.projectId === projectFilter && m.userId === u.uid
        );
        if (!inProj) return false;
      }

      return true;
    });
  }, [users, search, roleFilter, expFilter, mentorFilter, statusFilter, projectFilter, projectMembers]);

  const getUserProjects = (uid: string) =>
    projects.filter((p) =>
      projectMembers.some((m) => m.projectId === p.id && m.userId === uid)
    );

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setExpFilter('ALL');
    setMentorFilter('ALL');
    setStatusFilter('ALL');
    setProjectFilter('ALL');
  };

  if (!isDemoMode && !authLoading && !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="space-y-4 py-12 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border"
            style={{
              borderColor: 'rgb(var(--cl-accent-rgb) / 0.4)',
              backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.12)',
              color: 'var(--cl-accent)',
            }}
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Katalog Ekipy dla zalogowanych</h1>
          <p className="mx-auto max-w-md text-sm text-slate-400">
            Ze względu na prywatność członków (dane kontaktowe i profile postaci) katalog zespołu
            jest widoczny wyłącznie po zalogowaniu kontem Google.
          </p>
          <div className="pt-2">
            <Button size="lg" onClick={signInWithGoogle}>
              <LogIn className="h-4 w-4" />
              Zaloguj przez Google
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
          Katalog Ekipy
        </span>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Twórcy CoreLoop Project ({users.length})
        </h1>
        <p className="text-sm text-slate-400">
          Przeglądaj karty postaci, szukaj mentorów oraz sprawdzaj, jakich ról brakuje w zespole.
        </p>
      </div>

      {/* Pasek Balansu Ekipy */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white">Pasek Balansu Ekipy</h2>
            <p className="text-xs text-slate-400">
              Liczba osób deklarujących daną rolę (główną lub poboczną). Czerwone oznaczenie = luka
              w składzie.
            </p>
          </div>
          <Badge variant="red" mono>
            Luki: {roleBalance.filter((r) => r.count === 0).length}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {roleBalance.map((item) => (
            <button
              key={item.role}
              type="button"
              onClick={() =>
                setRoleFilter((prev) => (prev === item.role ? 'ALL' : item.role))
              }
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                roleFilter === item.role
                  ? 'border-sky-400 bg-sky-500/15'
                  : item.count === 0
                  ? 'border-red-500/40 bg-red-950/15 hover:border-red-400'
                  : 'border-slate-800 bg-[#0b0e14] hover:border-slate-700'
              }`}
              title={item.role}
            >
              <span className="truncate font-mono text-xs text-slate-200">{item.short}</span>
              {item.count === 0 ? (
                <span className="rounded bg-red-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-300">
                  BRAK
                </span>
              ) : (
                <span className="font-mono text-xs font-bold text-sky-400">{item.count}</span>
              )}
            </button>
          ))}
        </div>
      </Card>

      {/* Filtry */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400">
          <Filter className="h-3.5 w-3.5 text-sky-400" />
          Filtrowanie ekipy
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Szukaj po nicku, Discordzie, skillu..."
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] py-2 pl-9 pr-3 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          >
            <option value="ALL">Wszystkie role</option>
            {GAME_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={expFilter}
            onChange={(e) => setExpFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          >
            <option value="ALL">Każdy poziom</option>
            {EXPERIENCE_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          <select
            value={mentorFilter}
            onChange={(e) =>
              setMentorFilter(e.target.value as 'ALL' | 'mentor' | 'needs_mentor')
            }
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          >
            <option value="ALL">Mentoring: wszyscy</option>
            <option value="mentor">Tylko Mentorzy</option>
            <option value="needs_mentor">Szuka mentora</option>
          </select>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          >
            <option value="ALL">Wszystkie projekty</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <span className="font-mono text-xs text-slate-500">Dostępność:</span>
            {['ALL', ...AVAILABILITY_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  statusFilter === st
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {st === 'ALL' ? 'Wszyscy' : st}
              </button>
            ))}
          </div>

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Wyczyść filtry
          </Button>
        </div>
      </Card>

      {/* Grid postaci */}
      {loading ? (
        <PageSkeletonGrid count={6} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Brak pasujących postaci"
          description="Zmień kryteria wyszukiwania lub wyczyść filtry, aby zobaczyć wszystkich członków zespołu."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Pokaż całą ekipę
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((member) => (
            <CharacterCard
              key={member.uid}
              profile={member}
              projects={getUserProjects(member.uid)}
              xpInfo={calculateUserXp(member, {
                tasks,
                assets,
                mentorships,
                pollVotes,
                eventRsvps,
              })}
              compact
              showRadar={false}
              onClick={() => setSelectedUser(member)}
            />
          ))}
        </div>
      )}

      <CharacterModal
        profile={selectedUser}
        projects={selectedUser ? getUserProjects(selectedUser.uid) : []}
        onClose={() => setSelectedUser(null)}
      />
    </div>
  );
}

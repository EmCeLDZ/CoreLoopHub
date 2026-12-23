'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Filter, LogIn, Search, ShieldCheck, Users } from 'lucide-react';
import {
  AVAILABILITY_STATUSES,
  EXPERIENCE_LEVELS,
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type UserProfile,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeletonGrid } from '@/components/ui/Skeleton';
import { CharacterCard } from '@/components/character/CharacterCard';
import { CharacterModal } from '@/components/character/CharacterModal';

export default function EkipaPage() {
  const { user, loading: authLoading, isPmOrAdmin, isDemoMode, signInWithGoogle } = useAuth();
  const {
    users,
    projects,
    projectMembers,
    teams,
    getUserXp,
    loading,
  } = useData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [roleScope, setRoleScope] = useState<'all' | 'primary'>('all');
  const [expFilter, setExpFilter] = useState('ALL');
  const [mentorFilter, setMentorFilter] = useState<'ALL' | 'mentor' | 'needs_mentor'>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [minHoursFilter, setMinHoursFilter] = useState<0 | 5 | 10>(0);
  const [sortBy, setSortBy] = useState<'xp' | 'hours' | 'exp' | 'name'>('xp');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  const roleBalance = useMemo(() => {
    return GAME_ROLES.map((role) => {
      const count = users.filter((u) =>
        roleScope === 'primary'
          ? u.primaryRole === role
          : u.primaryRole === role || u.secondaryRoles.includes(role)
      ).length;
      return { role, short: ROLE_SHORT_LABELS[role], count };
    });
  }, [users, roleScope]);

  const filteredUsers = useMemo(() => {
    const expRank = new Map<string, number>(EXPERIENCE_LEVELS.map((l, i) => [l, i]));
    return users
      .filter((u) => {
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
            roleScope === 'primary'
              ? u.primaryRole === roleFilter
              : u.primaryRole === roleFilter ||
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

        if (minHoursFilter > 0 && (u.hoursPerWeek ?? 0) < minHoursFilter) return false;

        if (projectFilter !== 'ALL') {
          const inProj = projectMembers.some(
            (m) => m.projectId === projectFilter && m.userId === u.uid
          );
          if (!inProj) return false;
        }

        if (teamFilter === 'UNASSIGNED') {
          const inAnyProj = projectMembers.some(
            (m) => m.userId === u.uid && projects.some((p) => p.id === m.projectId)
          );
          const inAnyTeam = teams.some((t) => t.members.some((m) => m.userId === u.uid));
          if (inAnyProj || inAnyTeam) return false;
        } else if (teamFilter !== 'ALL') {
          const inTeam = teams.some(
            (t) => t.id === teamFilter && t.members.some((m) => m.userId === u.uid)
          );
          if (!inTeam) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'hours') return (b.hoursPerWeek ?? 0) - (a.hoursPerWeek ?? 0);
        if (sortBy === 'exp') {
          return (expRank.get(b.experienceLevel) ?? 0) - (expRank.get(a.experienceLevel) ?? 0);
        }
        if (sortBy === 'name') {
          return a.displayName.localeCompare(b.displayName, 'pl');
        }
        return getUserXp(b).totalXp - getUserXp(a).totalXp;
      });
  }, [
    users,
    search,
    roleFilter,
    roleScope,
    expFilter,
    mentorFilter,
    statusFilter,
    minHoursFilter,
    projectFilter,
    teamFilter,
    teams,
    projects,
    projectMembers,
    sortBy,
    getUserXp,
  ]);

  const getUserProjects = (uid: string) =>
    projects.filter((p) =>
      projectMembers.some((m) => m.projectId === p.id && m.userId === uid)
    );

  const getUserMemberships = (uid: string) =>
    projectMembers.filter((m) => m.userId === uid);

  const getUserTeams = (uid: string) =>
    teams.filter((t) => t.members.some((m) => m.userId === uid));

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setRoleScope('all');
    setExpFilter('ALL');
    setMentorFilter('ALL');
    setStatusFilter('ALL');
    setMinHoursFilter(0);
    setProjectFilter('ALL');
    setTeamFilter('ALL');
    setSortBy('xp');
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
      <div className="flex flex-wrap items-end justify-between gap-4">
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

        {isPmOrAdmin && (
          <Link href="/centrum?tab=teams">
            <Button variant="primary" size="sm">
              Zarządzaj Zespołami
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        )}
      </div>

      {/* Pasek Balansu Ekipy */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Pasek Balansu Ekipy</h2>
            <p className="text-xs text-slate-400">
              {roleScope === 'primary'
                ? 'Liczba osób, dla których dana rola jest ROLĄ GŁÓWNĄ. Czerwone oznaczenie = luka.'
                : 'Liczba osób deklarujących daną rolę (główną lub poboczną). Czerwone oznaczenie = luka w składzie.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#0b0e14] p-0.5 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setRoleScope('all')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  roleScope === 'all'
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Wszystkie role
              </button>
              <button
                type="button"
                onClick={() => setRoleScope('primary')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  roleScope === 'primary'
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tylko rola główna
              </button>
            </div>
            <Badge variant="red" mono>
              Luki: {roleBalance.filter((r) => r.count === 0).length}
            </Badge>
          </div>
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

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          >
            <option value="ALL">Wszystkie zespoły</option>
            <option value="UNASSIGNED">Wolni (bez projektu i zespołu)</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                Team: {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-slate-500">Dostępność:</span>
              {['ALL', ...AVAILABILITY_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    statusFilter === st
                      ? 'border border-sky-500/40 bg-sky-500/20 text-sky-300'
                      : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st === 'ALL' ? 'Wszyscy' : st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-slate-500">Czas:</span>
              {([0, 5, 10] as const).map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setMinHoursFilter(hrs)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    minHoursFilter === hrs
                      ? 'border border-sky-500/40 bg-sky-500/20 text-sky-300'
                      : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {hrs === 0 ? 'Dowolne godz.' : `${hrs}h+/tydz.`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-slate-500">Zakres roli:</span>
              <div className="inline-flex rounded-md border border-slate-800 bg-[#0b0e14] p-0.5 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => setRoleScope('all')}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    roleScope === 'all' ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Wszystkie
                </button>
                <button
                  type="button"
                  onClick={() => setRoleScope('primary')}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    roleScope === 'primary'
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Tylko główna
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'xp' | 'hours' | 'exp' | 'name')}
              className="rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="xp">Sortuj: Poziom / XP</option>
              <option value="hours">Sortuj: Najwięcej godzin</option>
              <option value="exp">Sortuj: Doświadczenie</option>
              <option value="name">Sortuj: Alfabetycznie A–Z</option>
            </select>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Wyczyść filtry
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between font-mono text-xs text-slate-400">
        <span>
          Pokazano <strong className="text-white">{filteredUsers.length}</strong> z{' '}
          <strong className="text-white">{users.length}</strong> twórców
          {roleFilter !== 'ALL' && (
            <>
              {' '}• Rola: <span className="text-sky-300">{ROLE_SHORT_LABELS[roleFilter as keyof typeof ROLE_SHORT_LABELS] ?? roleFilter}</span>{' '}
              ({roleScope === 'primary' ? 'tylko główna' : 'główna lub poboczna'})
            </>
          )}
        </span>
      </div>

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
              memberships={getUserMemberships(member.uid)}
              teams={getUserTeams(member.uid)}
              xpInfo={getUserXp(member)}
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

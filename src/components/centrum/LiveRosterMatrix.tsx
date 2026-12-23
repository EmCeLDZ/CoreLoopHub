'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Clock,
  GraduationCap,
  Search,
  Users,
} from 'lucide-react';
import { ROLE_SHORT_LABELS, type UserProfile } from '@/types';
import { formatRelativeHoursPL, getTaskBlockerState } from '@/lib/utils';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface LiveRosterMatrixProps {
  onInspectUser: (user: UserProfile) => void;
}

export function LiveRosterMatrix({ onInspectUser }: LiveRosterMatrixProps) {
  const { users, projects, projectMembers, tasks, mentorships } = useData();
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [onlyFree, setOnlyFree] = useState(false);
  const [onlyRisk, setOnlyRisk] = useState(false);

  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);
  const activeMentorships = useMemo(
    () => mentorships.filter((m) => m.status === 'active'),
    [mentorships]
  );

  const validProjectIds = useMemo(
    () => new Set(projects.map((p) => p.id)),
    [projects]
  );

  const activeTasksByUser = useMemo(() => {
    const map = new Map<string, typeof tasks>();
    for (const t of tasks) {
      if (t.status === 'in_progress' && t.assigneeId && validProjectIds.has(t.projectId)) {
        const list = map.get(t.assigneeId) ?? [];
        list.push(t);
        map.set(t.assigneeId, list);
      }
    }
    return map;
  }, [tasks, validProjectIds]);

  const unassignedUsers = useMemo(() => {
    const assignedSet = new Set(
      projectMembers
        .filter((m) => validProjectIds.has(m.projectId))
        .map((m) => m.userId)
    );
    return users.filter((u) => !assignedSet.has(u.uid));
  }, [users, projectMembers, validProjectIds]);

  const matchesFilters = (u: UserProfile) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      const ok =
        u.displayName.toLowerCase().includes(q) ||
        u.discordHandle.toLowerCase().includes(q) ||
        u.primaryRole.toLowerCase().includes(q);
      if (!ok) return false;
    }
    const myActive = activeTasksByUser.get(u.uid) ?? [];
    if (onlyFree && myActive.length > 0) return false;
    if (onlyRisk) {
      const hasRisk = myActive.some((t) => getTaskBlockerState(t).level !== 'ok');
      if (!hasRisk) return false;
    }
    return true;
  };

  const visibleProjects =
    projectFilter === 'ALL'
      ? projects
      : projects.filter((p) => p.id === projectFilter);

  const getMentorLabel = (uid: string) => {
    const pair = activeMentorships.find((m) => m.menteeId === uid);
    if (!pair) return null;
    return userMap.get(pair.mentorId)?.displayName ?? 'Mentor';
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-white">Kto co teraz robi — Macierz na żywo</h2>
        <p className="text-sm text-slate-400">
          Pełny podgląd składów, ról, przypisanych mentorów i aktualnie realizowanych zadań 2–4h.
        </p>
      </div>

      {/* Filtry */}
      <Card className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Szukaj członka, Discorda lub roli..."
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] py-2 pl-9 pr-3 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
        >
          <option value="ALL">Wszystkie projekty</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] px-3 py-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={onlyFree}
            onChange={(e) => setOnlyFree(e.target.checked)}
            className="h-3.5 w-3.5 accent-emerald-400"
          />
          Bez aktywnego zadania
        </label>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] px-3 py-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={onlyRisk}
            onChange={(e) => setOnlyRisk(e.target.checked)}
            className="h-3.5 w-3.5 accent-amber-400"
          />
          Zagrożone (&gt;48h)
        </label>
      </Card>

      {/* Projekty */}
      <div className="space-y-5">
        {visibleProjects.map((project) => {
          const members = projectMembers
            .filter((m) => m.projectId === project.id)
            .map((m) => ({ membership: m, user: userMap.get(m.userId) }))
            .filter((entry): entry is { membership: typeof entry.membership; user: UserProfile } =>
              Boolean(entry.user && matchesFilters(entry.user))
            );

          return (
            <Card key={project.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/projekty/${project.slug}`}
                    className="text-lg font-bold text-white hover:underline"
                  >
                    {project.title}
                  </Link>
                  <Badge variant={project.status === 'Aktywny — Cykl #1' ? 'emerald' : 'sky'}>
                    {project.status}
                  </Badge>
                  <Badge variant="slate" mono>
                    {members.length} os.
                  </Badge>
                </div>
                <Link href={`/projekty/${project.slug}`}>
                  <Button variant="outline" size="sm">
                    Tablica zadań
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>

              {members.length === 0 ? (
                <p className="py-3 text-xs text-slate-500">
                  Brak przypisanych członków pasujących do filtrów w tym projekcie.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {members.map(({ membership, user: person }) => {
                    const personTasks = (activeTasksByUser.get(person.uid) ?? []).filter(
                      (t) => t.projectId === project.id
                    );
                    const mentorName = getMentorLabel(person.uid);

                    return (
                      <div
                        key={membership.id}
                        className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => onInspectUser(person)}
                          className="flex items-center gap-3 text-left"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={person.avatarUrl}
                            alt={person.displayName}
                            className="h-10 w-10 rounded-lg border border-slate-700 object-cover"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-white">
                                {person.displayName}
                              </span>
                              <Badge variant="sky" mono>
                                {ROLE_SHORT_LABELS[membership.roleInProject]}
                              </Badge>
                              {person.isMentor && (
                                <Badge variant="emerald" mono>
                                  <GraduationCap className="h-3 w-3" />
                                  Mentor
                                </Badge>
                              )}
                              {mentorName && (
                                <Badge variant="amber" mono>
                                  Pod skrzydłami: {mentorName}
                                </Badge>
                              )}
                            </div>
                            <p className="font-mono text-[11px] text-slate-500">
                              {person.availabilityStatus} • ~{person.hoursPerWeek}h/tydz.
                              {membership.note ? ` • „${membership.note}”` : ''}
                            </p>
                          </div>
                        </button>

                        <div className="flex flex-wrap gap-2 md:justify-end">
                          {personTasks.length === 0 ? (
                            <Badge variant="slate" mono>
                              Wolny — gotowy na zadanie 2–4h
                            </Badge>
                          ) : (
                            personTasks.map((t) => {
                              const blocker = getTaskBlockerState(t);
                              return (
                                <div
                                  key={t.id}
                                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                                    blocker.level === 'blocked_72h'
                                      ? 'border-red-500/50 bg-red-950/25 text-red-200'
                                      : blocker.level === 'warning_48h'
                                      ? 'border-amber-500/45 bg-amber-950/20 text-amber-200'
                                      : 'border-slate-700 bg-[#0b0e14] text-slate-200'
                                  }`}
                                >
                                  {blocker.level === 'blocked_72h' ? (
                                    <AlertOctagon className="h-3.5 w-3.5 text-red-400" />
                                  ) : blocker.level === 'warning_48h' ? (
                                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                                  ) : (
                                    <Clock className="h-3.5 w-3.5" style={{ color: 'var(--cl-accent)' }} />
                                  )}
                                  <span className="max-w-[220px] truncate font-medium">
                                    {t.title}
                                  </span>
                                  <span className="font-mono text-[10px] opacity-75">
                                    {formatRelativeHoursPL(t.lastUpdateAt || t.claimedAt)}
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}

        {/* Osoby bez przypisanego projektu */}
        {projectFilter === 'ALL' && (
          <Card className="space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Users className="h-4 w-4 text-slate-400" />
              <h3 className="text-sm font-bold text-white">
                Oczekujący / Bez przypisanego projektu (
                {unassignedUsers.filter(matchesFilters).length})
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {unassignedUsers.filter(matchesFilters).length === 0 ? (
                <p className="text-xs text-slate-500">Wszyscy członkowie są przypisani do projektów.</p>
              ) : (
                unassignedUsers.filter(matchesFilters).map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => onInspectUser(u)}
                    className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] px-3 py-1.5 text-xs text-slate-200 transition-colors hover:border-[var(--cl-accent)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u.avatarUrl} alt={u.displayName} className="h-6 w-6 rounded object-cover" />
                    <span className="font-medium">{u.displayName}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {ROLE_SHORT_LABELS[u.primaryRole]}
                    </span>
                  </button>
                ))
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

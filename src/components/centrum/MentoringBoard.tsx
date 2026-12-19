'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Filter,
  GraduationCap,
  HeartHandshake,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type GameRole,
  type MentorshipPair,
  type UserProfile,
} from '@/types';
import { slugify } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';

interface MentoringBoardProps {
  onInspectUser: (user: UserProfile) => void;
}

function getEffectiveMentorRoles(u: UserProfile): GameRole[] {
  if (!u.isMentor) return [];
  if (u.mentorRoles && u.mentorRoles.length > 0) return u.mentorRoles;
  return [u.primaryRole];
}

function getEffectiveWantedRoles(u: UserProfile): GameRole[] {
  if (!u.needsMentor) return [];
  if (u.wantedMentorRoles && u.wantedMentorRoles.length > 0) {
    return u.wantedMentorRoles;
  }
  return [u.primaryRole];
}

export function MentoringBoard({ onInspectUser }: MentoringBoardProps) {
  const { user, profile, isPmOrAdmin } = useAuth();
  const {
    users,
    projects,
    mentorships,
    saveMentorship,
    editMentorship,
    removeMentorship,
  } = useData();

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | GameRole>('ALL');
  const [pairOpen, setPairOpen] = useState(false);
  const [selectedMentorId, setSelectedMentorId] = useState('');
  const [selectedMenteeId, setSelectedMenteeId] = useState('');
  const [selectedRole, setSelectedRole] = useState<GameRole>(GAME_ROLES[0]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);
  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const myMentorRoles = useMemo(
    () => (profile ? new Set(getEffectiveMentorRoles(profile)) : new Set<GameRole>()),
    [profile]
  );

  const mentors = useMemo(() => {
    const list = users.filter((u) => u.isMentor);
    if (categoryFilter === 'ALL') return list;
    return list.filter((u) => getEffectiveMentorRoles(u).includes(categoryFilter));
  }, [users, categoryFilter]);

  const activePairs = useMemo(
    () => mentorships.filter((m) => m.status === 'active'),
    [mentorships]
  );
  const completedPairs = useMemo(
    () => mentorships.filter((m) => m.status === 'completed'),
    [mentorships]
  );

  // Zbuduj listę otwartych potrzeb mentorskich per użytkownik (z wykluczeniem kategorii już obsadzonych)
  const waitingEntries = useMemo(() => {
    const activeRolesByMentee = new Map<string, Set<GameRole>>();
    for (const pair of activePairs) {
      const set = activeRolesByMentee.get(pair.menteeId) ?? new Set<GameRole>();
      if (pair.mentorRole) {
        set.add(pair.mentorRole);
      } else {
        const mentee = userMap.get(pair.menteeId);
        if (mentee) set.add(mentee.primaryRole);
      }
      activeRolesByMentee.set(pair.menteeId, set);
    }

    const result: Array<{
      user: UserProfile;
      openRoles: GameRole[];
      matchesMySpecialty: boolean;
    }> = [];

    for (const u of users) {
      if (!u.needsMentor) continue;
      const wanted = getEffectiveWantedRoles(u);
      const covered = activeRolesByMentee.get(u.uid) ?? new Set<GameRole>();
      const openRoles = wanted.filter((r) => !covered.has(r));
      if (openRoles.length === 0) continue;
      if (categoryFilter !== 'ALL' && !openRoles.includes(categoryFilter)) continue;

      const matchesMySpecialty = openRoles.some((r) => myMentorRoles.has(r));
      result.push({ user: u, openRoles, matchesMySpecialty });
    }

    return result.sort(
      (a, b) => Number(b.matchesMySpecialty) - Number(a.matchesMySpecialty)
    );
  }, [users, activePairs, userMap, categoryFilter, myMentorRoles]);

  const filteredActivePairs = useMemo(() => {
    if (categoryFilter === 'ALL') return activePairs;
    return activePairs.filter((pair) => {
      if (pair.mentorRole) return pair.mentorRole === categoryFilter;
      const mentor = userMap.get(pair.mentorId);
      return mentor ? getEffectiveMentorRoles(mentor).includes(categoryFilter) : false;
    });
  }, [activePairs, categoryFilter, userMap]);

  const pairsByMentor = useMemo(() => {
    const map = new Map<string, MentorshipPair[]>();
    for (const pair of filteredActivePairs) {
      const list = map.get(pair.mentorId) ?? [];
      list.push(pair);
      map.set(pair.mentorId, list);
    }
    return Array.from(map.entries());
  }, [filteredActivePairs]);

  const canCreatePair = Boolean(
    user && (isPmOrAdmin || profile?.isMentor || profile?.needsMentor)
  );

  const openPairModal = (
    presetMentorId = '',
    presetMenteeId = '',
    presetRole?: GameRole
  ) => {
    const fallbackMentor =
      presetMentorId ||
      (profile?.isMentor && user ? user.uid : mentors[0]?.uid || '');
    const fallbackMentee =
      presetMenteeId ||
      (profile?.needsMentor && user && fallbackMentor !== user.uid
        ? user.uid
        : waitingEntries[0]?.user.uid || '');

    const mentorObj = userMap.get(fallbackMentor);
    const defaultRole =
      presetRole ||
      (categoryFilter !== 'ALL' ? categoryFilter : undefined) ||
      (mentorObj ? getEffectiveMentorRoles(mentorObj)[0] : undefined) ||
      GAME_ROLES[0];

    setSelectedMentorId(fallbackMentor);
    setSelectedMenteeId(fallbackMentee);
    setSelectedRole(defaultRole);
    setSelectedProjectId('');
    setTopic('');
    setPairOpen(true);
  };

  const handleSavePair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !selectedMentorId ||
      !selectedMenteeId ||
      selectedMentorId === selectedMenteeId
    ) {
      return;
    }
    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const roleSlug = slugify(selectedRole) || 'ogolne';
    const id = `${selectedMentorId}_${selectedMenteeId}_${roleSlug}`;
    const ok = await saveMentorship({
      id,
      mentorId: selectedMentorId,
      menteeId: selectedMenteeId,
      mentorRole: selectedRole,
      ...(selectedProjectId ? { projectId: selectedProjectId } : {}),
      topic:
        topic.trim() ||
        `Wsparcie w kategorii: ${ROLE_SHORT_LABELS[selectedRole] ?? selectedRole}`,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setSubmitting(false);
    if (ok) {
      setPairOpen(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Nagłówek */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            Mapa Mentorstwa według Kategorii
          </h2>
          <p className="text-sm text-slate-400">
            Możesz być mentorem w jednej dziedzinie i jednocześnie szukać wsparcia w innej.
          </p>
        </div>

        {canCreatePair && (
          <Button variant="primary" size="sm" onClick={() => openPairModal()}>
            <Plus className="h-4 w-4" />
            Utwórz parę mentorską
          </Button>
        )}
      </div>

      {/* Filtr kategorii */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-slate-400">
          <Filter className="h-3.5 w-3.5" style={{ color: 'var(--cl-accent)' }} />
          Filtruj po kategorii / specjalizacji
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              categoryFilter === 'ALL'
                ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
            }`}
          >
            Wszystkie kategorie
          </button>
          {GAME_ROLES.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setCategoryFilter(role)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                categoryFilter === role
                  ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                  : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
              }`}
              title={role}
            >
              {ROLE_SHORT_LABELS[role]}
            </button>
          ))}
        </div>
      </Card>

      {/* Statystyki */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Mentorzy w filtrze
          </span>
          <p className="font-mono text-2xl font-bold text-emerald-400">
            {mentors.length}
          </p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Aktywne pary
          </span>
          <p
            className="font-mono text-2xl font-bold"
            style={{ color: 'var(--cl-accent)' }}
          >
            {filteredActivePairs.length}
          </p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Szukają mentora
          </span>
          <p className="font-mono text-2xl font-bold text-amber-400">
            {waitingEntries.length}
          </p>
        </Card>
      </div>

      {/* Szukają mentora według kategorii */}
      <section className="space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-wider text-amber-400">
          Szukają mentora — dopasowanie po kategorii ({waitingEntries.length})
        </h3>

        {waitingEntries.length === 0 ? (
          <Card className="py-6 text-center text-sm text-emerald-400">
            Brak nieobsadzonych zgłoszeń w wybranej kategorii!
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {waitingEntries.map(({ user: person, openRoles, matchesMySpecialty }) => {
              const matchedRole = openRoles.find((r) => myMentorRoles.has(r)) ?? openRoles[0];
              return (
                <Card
                  key={person.uid}
                  glow
                  className={`flex flex-col justify-between gap-4 ${
                    matchesMySpecialty
                      ? 'border-emerald-500/45 bg-emerald-950/10'
                      : ''
                  }`}
                >
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => onInspectUser(person)}
                      className="flex items-start gap-3 text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={person.avatarUrl}
                        alt={person.displayName}
                        className="h-11 w-11 shrink-0 rounded-xl border border-amber-500/40 object-cover"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate font-bold text-white">
                            {person.displayName}
                          </span>
                          {matchesMySpecialty && (
                            <Badge variant="emerald" mono>
                              <Sparkles className="h-3 w-3" />
                              Twoja dziedzina
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                          {person.experienceLevel} • ~{person.hoursPerWeek}h/tydz.
                        </p>
                      </div>
                    </button>

                    <div className="space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-amber-400">
                        Szuka mentora z:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {openRoles.map((role) => (
                          <Badge
                            key={role}
                            variant={myMentorRoles.has(role) ? 'emerald' : 'amber'}
                            mono
                          >
                            <HeartHandshake className="h-3 w-3" />
                            {ROLE_SHORT_LABELS[role] ?? role}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {person.bio && (
                      <p className="line-clamp-2 text-xs text-slate-400">{person.bio}</p>
                    )}
                  </div>

                  {user &&
                    (profile?.isMentor || isPmOrAdmin) &&
                    person.uid !== user.uid && (
                      <Button
                        variant="emerald"
                        size="sm"
                        onClick={() =>
                          openPairModal(
                            profile?.isMentor ? user.uid : mentors[0]?.uid || '',
                            person.uid,
                            matchedRole
                          )
                        }
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Weź pod skrzydła ({ROLE_SHORT_LABELS[matchedRole]})
                      </Button>
                    )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Dostępni mentorzy wg specjalizacji */}
      <section className="space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-400">
          Dostępni Mentorzy według kategorii ({mentors.length})
        </h3>

        {mentors.length === 0 ? (
          <Card className="py-6 text-center text-sm text-slate-400">
            Brak mentorów zadeklarowanych w tej kategorii.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {mentors.map((mentor) => {
              const roles = getEffectiveMentorRoles(mentor);
              return (
                <Card key={mentor.uid} glow className="flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => onInspectUser(mentor)}
                      className="flex items-center gap-3 text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={mentor.avatarUrl}
                        alt={mentor.displayName}
                        className="h-10 w-10 rounded-xl border border-emerald-500/40 object-cover"
                      />
                      <div>
                        <span className="block font-bold text-white">
                          {mentor.displayName}
                        </span>
                        <span className="block font-mono text-[11px] text-slate-400">
                          {mentor.experienceLevel}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-wrap gap-1.5">
                      {roles.map((r) => (
                        <Badge key={r} variant="emerald" mono>
                          <GraduationCap className="h-3 w-3" />
                          {ROLE_SHORT_LABELS[r] ?? r}
                        </Badge>
                      ))}
                    </div>

                    {mentor.mentoringTopics && (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {mentor.mentoringTopics}
                      </p>
                    )}
                  </div>

                  {user && user.uid !== mentor.uid && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        openPairModal(
                          mentor.uid,
                          user.uid,
                          categoryFilter !== 'ALL' ? categoryFilter : roles[0]
                        )
                      }
                    >
                      Poproś o mentoring
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Aktywne relacje */}
      <section className="space-y-4">
        <h3
          className="font-mono text-xs uppercase tracking-wider"
          style={{ color: 'var(--cl-accent)' }}
        >
          Aktywne relacje (Mentor → Podopieczny)
        </h3>

        {pairsByMentor.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Brak aktywnych par w tym widoku"
            description="Gdy mentor weźmie pod skrzydła osobę z wybranej kategorii, relacja pojawi się tutaj."
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {pairsByMentor.map(([mentorId, pairs]) => {
              const mentor = userMap.get(mentorId);
              return (
                <Card key={mentorId} glow className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                    <button
                      type="button"
                      onClick={() => mentor && onInspectUser(mentor)}
                      className="flex items-center gap-3 text-left"
                    >
                      {mentor && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={mentor.avatarUrl}
                          alt={mentor.displayName}
                          className="h-10 w-10 rounded-xl border border-emerald-500/40 object-cover"
                        />
                      )}
                      <div>
                        <span className="font-bold text-white">
                          {mentor?.displayName ?? 'Mentor'}
                        </span>
                        <p className="font-mono text-[11px] text-emerald-400">
                          Mentoruje {pairs.length} os.
                        </p>
                      </div>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {pairs.map((pair) => {
                      const mentee = userMap.get(pair.menteeId);
                      const proj = pair.projectId
                        ? projectMap.get(pair.projectId)
                        : undefined;
                      const canManage = Boolean(
                        user &&
                          (isPmOrAdmin ||
                            pair.mentorId === user.uid ||
                            pair.menteeId === user.uid)
                      );

                      return (
                        <div
                          key={pair.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-3"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-emerald-400" />
                            <button
                              type="button"
                              onClick={() => mentee && onInspectUser(mentee)}
                              className="flex min-w-0 items-start gap-2.5 text-left"
                            >
                              {mentee && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={mentee.avatarUrl}
                                  alt={mentee.displayName}
                                  className="h-8 w-8 shrink-0 rounded-lg border border-slate-700 object-cover"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-sm font-semibold text-white">
                                    {mentee?.displayName ?? 'Podopieczny'}
                                  </span>
                                  {pair.mentorRole && (
                                    <Badge variant="emerald" mono>
                                      {ROLE_SHORT_LABELS[pair.mentorRole] ??
                                        pair.mentorRole}
                                    </Badge>
                                  )}
                                  {proj && (
                                    <Badge variant="sky" mono>
                                      {proj.title}
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-400 leading-snug">
                                  {pair.topic}
                                </p>
                              </div>
                            </button>
                          </div>

                          {canManage && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="emerald"
                                size="sm"
                                title="Oznacz wdrożenie jako ukończone"
                                onClick={() =>
                                  editMentorship(pair.id, { status: 'completed' })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Odepnij parę"
                                onClick={() => removeMentorship(pair.id)}
                                className="text-slate-500 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {completedPairs.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-mono text-xs uppercase tracking-wider text-slate-500">
            Zakończone wdrożenia ({completedPairs.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {completedPairs.map((pair) => {
              const mentor = userMap.get(pair.mentorId);
              const mentee = userMap.get(pair.menteeId);
              return (
                <Badge key={pair.id} variant="slate" mono>
                  {mentor?.displayName ?? 'Mentor'} →{' '}
                  {mentee?.displayName ?? 'Członek'} (
                  {pair.mentorRole
                    ? ROLE_SHORT_LABELS[pair.mentorRole]
                    : pair.topic}
                  )
                </Badge>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal tworzenia pary */}
      <Modal
        open={pairOpen}
        onClose={() => setPairOpen(false)}
        title="Przypisz parę mentorską"
        subtitle="Wybierz mentora, podopiecznego oraz konkretną kategorię wsparcia."
      >
        <form onSubmit={handleSavePair} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Mentor *
              </label>
              <select
                required
                value={selectedMentorId}
                onChange={(e) => setSelectedMentorId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              >
                <option value="">Wybierz mentora...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} {u.isMentor ? '★ Mentor' : ''} (
                    {ROLE_SHORT_LABELS[u.primaryRole]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Podopieczny *
              </label>
              <select
                required
                value={selectedMenteeId}
                onChange={(e) => setSelectedMenteeId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              >
                <option value="">Wybierz osobę...</option>
                {users
                  .filter((u) => u.uid !== selectedMentorId)
                  .map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} {u.needsMentor ? '• Szuka' : ''} (
                      {ROLE_SHORT_LABELS[u.primaryRole]})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Kategoria wsparcia *
              </label>
              <select
                required
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as GameRole)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              >
                {GAME_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Projekt (opcjonalnie)
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              >
                <option value="">Ogólne wdrożenie w CoreLoop</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Temat / cel wdrożenia
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="np. Pierwszy model low-poly i eksport FBX pod silnik"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPairOpen(false)}
            >
              Anuluj
            </Button>
            <Button
              type="submit"
              disabled={submitting || selectedMentorId === selectedMenteeId}
            >
              {submitting ? 'Zapisywanie...' : 'Zapisz przypisanie'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

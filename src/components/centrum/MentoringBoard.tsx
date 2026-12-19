'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ROLE_SHORT_LABELS, type MentorshipPair, type UserProfile } from '@/types';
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

export function MentoringBoard({ onInspectUser }: MentoringBoardProps) {
  const { user, profile, isPmOrAdmin } = useAuth();
  const { users, projects, mentorships, saveMentorship, editMentorship, removeMentorship } =
    useData();

  const [pairOpen, setPairOpen] = useState(false);
  const [selectedMentorId, setSelectedMentorId] = useState('');
  const [selectedMenteeId, setSelectedMenteeId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const mentors = useMemo(() => users.filter((u) => u.isMentor), [users]);
  const activePairs = useMemo(
    () => mentorships.filter((m) => m.status === 'active'),
    [mentorships]
  );
  const completedPairs = useMemo(
    () => mentorships.filter((m) => m.status === 'completed'),
    [mentorships]
  );

  const pairedMenteeIds = useMemo(
    () => new Set(activePairs.map((p) => p.menteeId)),
    [activePairs]
  );

  const waitingForMentor = useMemo(
    () => users.filter((u) => u.needsMentor && !pairedMenteeIds.has(u.uid)),
    [users, pairedMenteeIds]
  );

  // Grupowanie aktywnych par według mentora
  const pairsByMentor = useMemo(() => {
    const map = new Map<string, MentorshipPair[]>();
    for (const pair of activePairs) {
      const list = map.get(pair.mentorId) ?? [];
      list.push(pair);
      map.set(pair.mentorId, list);
    }
    return Array.from(map.entries());
  }, [activePairs]);

  const canCreatePair = Boolean(user && (isPmOrAdmin || profile?.isMentor || profile?.needsMentor));

  const openPairModal = (presetMentorId = '', presetMenteeId = '') => {
    setSelectedMentorId(
      presetMentorId ||
        (profile?.isMentor && user ? user.uid : mentors[0]?.uid || '')
    );
    setSelectedMenteeId(
      presetMenteeId ||
        (profile?.needsMentor && !profile?.isMentor && user
          ? user.uid
          : waitingForMentor[0]?.uid || '')
    );
    setSelectedProjectId('');
    setTopic('');
    setPairOpen(true);
  };

  const handleSavePair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentorId || !selectedMenteeId || selectedMentorId === selectedMenteeId) {
      return;
    }
    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const id = `${selectedMentorId}_${selectedMenteeId}`;
    const ok = await saveMentorship({
      id,
      mentorId: selectedMentorId,
      menteeId: selectedMenteeId,
      ...(selectedProjectId ? { projectId: selectedProjectId } : {}),
      topic: topic.trim() || 'Spokojne wdrożenie i wsparcie w zadaniach 2–4h',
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
      {/* Nagłówek i statystyki */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Mapa Mentorstwa i Wdrożeń</h2>
          <p className="text-sm text-slate-400">
            Jasno widać, kto bierze kogo pod skrzydła i kto jeszcze czeka na swojego mentora.
          </p>
        </div>

        {canCreatePair && (
          <Button variant="primary" size="sm" onClick={() => openPairModal()}>
            <Plus className="h-4 w-4" />
            Utwórz parę mentorską
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Dostępni Mentorzy
          </span>
          <p className="font-mono text-2xl font-bold text-emerald-400">{mentors.length}</p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Aktywne pary mentorskie
          </span>
          <p className="font-mono text-2xl font-bold" style={{ color: 'var(--cl-accent)' }}>
            {activePairs.length}
          </p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Czekają na mentora
          </span>
          <p className="font-mono text-2xl font-bold text-amber-400">
            {waitingForMentor.length}
          </p>
        </Card>
      </div>

      {/* Aktywne przypisania wg mentorów */}
      <section className="space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-400">
          Aktywne relacje (Mentor → Podopieczny)
        </h3>

        {pairsByMentor.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Brak aktywnych par mentorskich"
            description="Gdy mentor weźmie pod skrzydła nową osobę, relacja pojawi się w tym miejscu wraz z projektem i tematem."
            action={
              canCreatePair ? (
                <Button variant="primary" size="sm" onClick={() => openPairModal()}>
                  Przypisz pierwszą parę
                </Button>
              ) : undefined
            }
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
                          className="h-11 w-11 rounded-xl border border-emerald-500/40 object-cover"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">
                            {mentor?.displayName ?? 'Mentor'}
                          </span>
                          <Badge variant="emerald" mono>
                            <GraduationCap className="h-3 w-3" />
                            MENTOR
                          </Badge>
                        </div>
                        <p className="font-mono text-[11px] text-slate-400">
                          {mentor ? ROLE_SHORT_LABELS[mentor.primaryRole] : '—'}
                          {mentor?.mentoringTopics ? ` • ${mentor.mentoringTopics}` : ''}
                        </p>
                      </div>
                    </button>
                    <Badge variant="sky" mono>
                      {pairs.length} os.
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    {pairs.map((pair) => {
                      const mentee = userMap.get(pair.menteeId);
                      const proj = pair.projectId ? projectMap.get(pair.projectId) : undefined;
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

      {/* Osoby szukające mentora */}
      <section className="space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-wider text-amber-400">
          Szukają mentora — czekają na parę ({waitingForMentor.length})
        </h3>

        {waitingForMentor.length === 0 ? (
          <Card className="py-6 text-center text-sm text-emerald-400">
            Każda osoba szukająca wdrożenia ma już przypisanego mentora!
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {waitingForMentor.map((person) => (
              <Card key={person.uid} glow className="flex flex-col justify-between gap-4">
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
                      <Badge variant="amber" mono>
                        <HeartHandshake className="h-3 w-3" />
                        Szuka
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {ROLE_SHORT_LABELS[person.primaryRole]} • {person.experienceLevel}
                    </p>
                    {person.bio && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">
                        {person.bio}
                      </p>
                    )}
                  </div>
                </button>

                {user && (profile?.isMentor || isPmOrAdmin) && person.uid !== user.uid && (
                  <Button
                    variant="emerald"
                    size="sm"
                    onClick={() =>
                      openPairModal(
                        profile?.isMentor ? user.uid : mentors[0]?.uid || '',
                        person.uid
                      )
                    }
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Weź pod skrzydła
                  </Button>
                )}
              </Card>
            ))}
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
                  {mentor?.displayName ?? 'Mentor'} → {mentee?.displayName ?? 'Członek'} ({pair.topic})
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
        subtitle="Połącz mentora z osobą potrzebującą wsparcia na starcie lub w konkretnym zadaniu."
      >
        <form onSubmit={handleSavePair} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Mentor *</label>
              <select
                required
                value={selectedMentorId}
                onChange={(e) => setSelectedMentorId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                <option value="">Wybierz mentora...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} {u.isMentor ? '★ Mentor' : ''} ({ROLE_SHORT_LABELS[u.primaryRole]})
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
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                <option value="">Wybierz osobę...</option>
                {users
                  .filter((u) => u.uid !== selectedMentorId)
                  .map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} {u.needsMentor ? '• Szuka mentora' : ''} (
                      {ROLE_SHORT_LABELS[u.primaryRole]})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Projekt (opcjonalnie)
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
            >
              <option value="">Ogólne wdrożenie w CoreLoop</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Zakres wsparcia / temat
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="np. Praca z Git LFS, pierwsze zadania 2–4h w projekcie"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPairOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit" disabled={submitting || selectedMentorId === selectedMenteeId}>
              {submitting ? 'Zapisywanie...' : 'Zapisz przypisanie'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Check, Lock, Plus, Trash2, Users, Vote, X } from 'lucide-react';
import { formatDateTimePL, isPollExpired } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import type { Poll } from '@/types';

export function PollsTab() {
  const { user, isAdmin, isPmOrAdmin, signInWithGoogle } = useAuth();
  const { polls, pollVotes, projects, users, addPoll, voteInPoll, toggleClosePoll, removePoll } =
    useData();

  const [createOpen, setCreateOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [projectId, setProjectId] = useState('');
  const [draftSelections, setDraftSelections] = useState<Record<string, string[]>>({});

  const userMap = new Map(users.map((u) => [u.uid, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const sortedPolls = [...polls].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim() || cleanOptions.length < 2) return;

    const newPoll: Poll = {
      id: `poll-${Date.now().toString(36)}`,
      question: question.trim(),
      options: cleanOptions.map((label, idx) => ({
        id: `opt-${idx + 1}-${Date.now().toString(36)}`,
        label,
      })),
      allowMultiple,
      isAnonymous,
      expiresAt: new Date(expiresAt).toISOString(),
      isClosed: false,
      ...(projectId ? { projectId } : {}),
      createdBy: user?.uid || 'anon',
      createdAt: new Date().toISOString(),
    };

    const ok = await addPoll(newPoll);
    if (ok) {
      setQuestion('');
      setOptions(['', '']);
      setCreateOpen(false);
    }
  };

  const toggleOption = (poll: Poll, optionId: string, currentSaved: string[]) => {
    const base = draftSelections[poll.id] ?? currentSaved;
    let next: string[];
    if (poll.allowMultiple) {
      next = base.includes(optionId)
        ? base.filter((id) => id !== optionId)
        : [...base, optionId];
    } else {
      next = [optionId];
    }
    setDraftSelections((prev) => ({ ...prev, [poll.id]: next }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Ankiety i decyzje zespołu</h2>
          <p className="text-sm text-slate-400">
            Wybieramy koncepty, terminy calli i zmiany w cyklach demokratycznie i asynchronicznie.
          </p>
        </div>
        {isPmOrAdmin ? (
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Utwórz ankietę
          </Button>
        ) : !user ? (
          <Button variant="outline" size="sm" onClick={signInWithGoogle}>
            Zaloguj się, aby głosować
          </Button>
        ) : null}
      </div>

      {sortedPolls.length === 0 ? (
        <EmptyState
          icon={Vote}
          title="Brak ankiet"
          description="Nie utworzono jeszcze żadnych ankiet w tym cyklu."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {sortedPolls.map((poll) => {
            const votes = pollVotes.filter((v) => v.pollId === poll.id);
            const myVote = user ? votes.find((v) => v.userId === user.uid) : undefined;
            const expired = isPollExpired(poll.expiresAt, poll.isClosed);
            const selectedIds =
              draftSelections[poll.id] ?? myVote?.selectedOptionIds ?? [];
            const totalBallots = votes.length;
            const canManage = Boolean(user && (isAdmin || poll.createdBy === user.uid));
            const linkedProject = poll.projectId ? projectMap.get(poll.projectId) : undefined;

            return (
              <Card key={poll.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={expired ? 'slate' : 'emerald'}>
                        {expired ? 'Zamknięta' : 'Aktywna'}
                      </Badge>
                      {poll.allowMultiple && (
                        <Badge variant="sky" mono>
                          Wielokrotny wybór
                        </Badge>
                      )}
                      {poll.isAnonymous && (
                        <Badge variant="purple" mono>
                          Anonimowa
                        </Badge>
                      )}
                      {linkedProject && (
                        <Badge variant="amber" mono>
                          {linkedProject.title}
                        </Badge>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      Do: {formatDateTimePL(poll.expiresAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{poll.question}</h3>

                  <div className="space-y-2.5">
                    {poll.options.map((opt) => {
                      const optVotes = votes.filter((v) =>
                        v.selectedOptionIds.includes(opt.id)
                      );
                      const pct =
                        totalBallots > 0
                          ? Math.round((optVotes.length / totalBallots) * 100)
                          : 0;
                      const isChecked = selectedIds.includes(opt.id);

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={expired || !user}
                          onClick={() =>
                            toggleOption(poll, opt.id, myVote?.selectedOptionIds ?? [])
                          }
                          className={`relative w-full overflow-hidden rounded-xl border p-3 text-left transition-colors ${
                            isChecked
                              ? 'border-sky-400/70 bg-sky-500/10'
                              : 'border-slate-800 bg-[#0b0e14] hover:border-slate-700'
                          } disabled:cursor-default`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-sky-500/15 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  isChecked
                                    ? 'border-sky-400 bg-sky-400 text-slate-950'
                                    : 'border-slate-600'
                                }`}
                              >
                                {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <span className="text-sm font-medium text-slate-100">
                                {opt.label}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-xs text-sky-300">
                              {optVotes.length} ({pct}%)
                            </span>
                          </div>

                          {!poll.isAnonymous && optVotes.length > 0 && (
                            <div className="relative mt-2 flex flex-wrap gap-1 pl-6">
                              {optVotes.map((v) => {
                                const voter = userMap.get(v.userId);
                                return (
                                  <span
                                    key={v.id}
                                    className="rounded bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                                  >
                                    {voter?.displayName ?? 'Członek'}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
                    <Users className="h-3.5 w-3.5 text-sky-400" />
                    Oddanych głosów: {totalBallots}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {!expired && user && (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={selectedIds.length === 0}
                        onClick={() => voteInPoll(poll.id, user.uid, selectedIds)}
                      >
                        {myVote ? 'Zmień głos' : 'Zagłosuj'}
                      </Button>
                    )}

                    {canManage && !poll.isClosed && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleClosePoll(poll.id, true)}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Zamknij
                      </Button>
                    )}

                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePoll(poll.id)}
                        className="text-slate-500 hover:text-red-400"
                        title="Usuń ankietę"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        closeOnBackdrop={false}
        title="Nowa ankieta zespołu"
        subtitle="Dodaj pytanie i od 2 do 10 opcji wyboru."
      >
        <form onSubmit={handleCreatePoll} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Pytanie *</label>
            <input
              type="text"
              required
              maxLength={300}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="np. Kiedy robimy playtest grayboxa?"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Opcje odpowiedzi (2–10)
            </label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={opt}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`Opcja #${idx + 1}`}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                />
                {options.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setOptions((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            {options.length < 10 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOptions((prev) => [...prev, ''])}
              >
                <Plus className="h-3.5 w-3.5" />
                Dodaj opcję
              </Button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Wygaśnięcie</label>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Powiązany projekt (opcjonalnie)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
              >
                <option value="">Ogólna (cały CoreLoop)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(e) => setAllowMultiple(e.target.checked)}
                className="h-4 w-4 accent-sky-400"
              />
              Wielokrotny wybór
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="h-4 w-4 accent-sky-400"
              />
              Głosowanie anonimowe
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit">Opublikuj ankietę</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

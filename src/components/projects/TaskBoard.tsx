'use client';

import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Hand,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type GameRole,
  type TaskItem,
  type TaskStatus,
  type UserProfile,
} from '@/types';
import { formatRelativeHoursPL, getTaskBlockerState } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';

interface TaskBoardProps {
  projectId: string;
  isProjectMember: boolean;
}

const COLUMNS: { status: TaskStatus; title: string; accent: string }[] = [
  { status: 'todo', title: 'DO WZIĘCIA', accent: 'border-sky-500/40 text-sky-300' },
  { status: 'in_progress', title: 'W TOKU', accent: 'border-amber-500/40 text-amber-300' },
  { status: 'done', title: 'GOTOWE', accent: 'border-emerald-500/40 text-emerald-300' },
];

export function TaskBoard({ projectId, isProjectMember }: TaskBoardProps) {
  const { user, isAdmin, isPmOrAdmin, signInWithGoogle } = useAuth();
  const {
    tasks,
    users,
    addTask,
    removeTask,
    claimTaskItem,
    reportTaskWork,
    releaseTaskToPool,
    completeTaskItem,
  } = useData();

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roleTag, setRoleTag] = useState<GameRole>(GAME_ROLES[0]);
  const [estimatedHours, setEstimatedHours] = useState('2–3h');
  const [progressTask, setProgressTask] = useState<TaskItem | null>(null);
  const [progressNote, setProgressNote] = useState('');
  const [releaseTask, setReleaseTask] = useState<TaskItem | null>(null);
  const [releaseNote, setReleaseNote] = useState('');

  const projectTasks = tasks.filter((t) => t.projectId === projectId);
  const userMap = new Map<string, UserProfile>(users.map((u) => [u.uid, u]));

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ok = await addTask({
      id: `task-${Date.now().toString(36)}`,
      projectId,
      title: title.trim(),
      description: description.trim(),
      roleTag,
      estimatedHours: estimatedHours.trim() || '2–4h',
      status: 'todo',
      assigneeId: null,
      claimedAt: null,
      lastUpdateAt: null,
      lastNote: '',
      createdBy: user?.uid || 'admin',
      createdAt: new Date().toISOString(),
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setNewTaskOpen(false);
    }
  };

  const handleSubmitProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progressTask) return;
    await reportTaskWork(progressTask.id, progressNote);
    setProgressTask(null);
    setProgressNote('');
  };

  const handleSubmitRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseTask) return;
    const note =
      releaseNote.trim() ||
      'Zwolnione dobrowolnie przez wykonawcę — gotowe do przejęcia.';
    await releaseTaskToPool(releaseTask.id, `Handoff: ${note}`);
    setReleaseTask(null);
    setReleaseNote('');
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            Tablica Atomowych Zadań (Pull Board 2–4h)
          </h2>
          <p className="text-sm text-slate-400">
            Bierz małe zadania bez przypisywania na siłę. Po 48h bez aktualizacji zapala się
            ostrzeżenie, a po 72h zadanie może wrócić do puli.
          </p>
        </div>

        {isPmOrAdmin && (
          <Button variant="primary" size="sm" onClick={() => setNewTaskOpen(true)}>
            <Plus className="h-4 w-4" />
            Dodaj zadanie 2–4h
          </Button>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colTasks = projectTasks.filter((t) => t.status === col.status);
          return (
            <div
              key={col.status}
              className="flex flex-col rounded-xl border border-slate-800 bg-[#0d121c] p-4"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                <span
                  className={`rounded-md border px-2.5 py-0.5 font-mono text-xs font-bold ${col.accent}`}
                >
                  {col.title}
                </span>
                <span className="font-mono text-xs text-slate-400">{colTasks.length}</span>
              </div>

              <div className="space-y-3">
                {colTasks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                    Brak zadań w kolumnie {col.title}
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const assignee = task.assigneeId ? userMap.get(task.assigneeId) : undefined;
                    const blocker = getTaskBlockerState(task);
                    const isOwner = Boolean(user && task.assigneeId === user.uid);

                    return (
                      <Card
                        key={task.id}
                        className={`space-y-3 p-4 ${
                          blocker.level === 'blocked_72h'
                            ? 'border-red-500/60 bg-red-950/15'
                            : blocker.level === 'warning_48h'
                            ? 'border-amber-500/50 bg-amber-950/10'
                            : 'bg-[#111622]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="sky" mono>
                            {ROLE_SHORT_LABELS[task.roleTag] ?? task.roleTag}
                          </Badge>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                            <Clock className="h-3 w-3 text-sky-400" />
                            {task.estimatedHours}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                          {task.description && (
                            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                              {task.description}
                            </p>
                          )}
                        </div>

                        {task.status === 'in_progress' && blocker.level === 'warning_48h' && (
                          <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                            <span>
                              Uwaga: brak aktualizacji od <strong>{blocker.hoursSinceUpdate}h</strong>{' '}
                              (&gt;48h)
                            </span>
                          </div>
                        )}

                        {task.status === 'in_progress' && blocker.level === 'blocked_72h' && (
                          <div className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-500/15 px-2.5 py-1.5 text-xs text-red-200">
                            <AlertOctagon className="h-4 w-4 shrink-0 text-red-400" />
                            <span>
                              <strong>BRAK AKTUALIZACJI ({blocker.hoursSinceUpdate}h)</strong> — do
                              zwolnienia!
                            </span>
                          </div>
                        )}

                        {assignee && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] px-2.5 py-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={assignee.avatarUrl}
                                alt={assignee.displayName}
                                className="h-6 w-6 rounded object-cover"
                              />
                              <span className="truncate font-medium text-slate-200">
                                {assignee.displayName}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-slate-500">
                              {formatRelativeHoursPL(task.lastUpdateAt || task.claimedAt)}
                            </span>
                          </div>
                        )}

                        {task.lastNote && (
                          <p className="rounded bg-slate-900/70 px-2.5 py-1.5 font-mono text-[11px] text-slate-400">
                            „{task.lastNote}”
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {task.status === 'todo' && (
                            <>
                              {!user ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full"
                                  onClick={signInWithGoogle}
                                >
                                  Zaloguj się, aby przejąć
                                </Button>
                              ) : isProjectMember || isPmOrAdmin ? (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="w-full"
                                  onClick={() => claimTaskItem(task.id, user.uid)}
                                >
                                  <Hand className="h-3.5 w-3.5" />
                                  Biorę to zadanie
                                </Button>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  Dołącz do projektu powyżej, aby przejąć zadanie.
                                </span>
                              )}
                            </>
                          )}

                          {task.status === 'in_progress' && (
                            <>
                              {isOwner && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setProgressTask(task);
                                      setProgressNote(task.lastNote || '');
                                    }}
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    Raportuj postęp
                                  </Button>
                                  <Button
                                    variant="emerald"
                                    size="sm"
                                    onClick={() => completeTaskItem(task.id)}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Gotowe
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setReleaseTask(task);
                                      setReleaseNote('');
                                    }}
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Zwolnij
                                  </Button>
                                </>
                              )}

                              {isAdmin && (
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() =>
                                    releaseTaskToPool(
                                      task.id,
                                      'Force Unlock (Anti-Blocker >48–72h) przez Admina.'
                                    )
                                  }
                                >
                                  <Unlock className="h-3.5 w-3.5" />
                                  Force Unlock
                                </Button>
                              )}
                            </>
                          )}

                          {isPmOrAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeTask(task.id)}
                              title="Usuń zadanie"
                              className="ml-auto text-slate-500 hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal dodawania zadania */}
      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        title="Nowe atomowe zadanie (2–4h)"
        subtitle="Zadanie trafi do kolumny DO WZIĘCIA w tym projekcie."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Tytuł zadania *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Prosty licznik amunicji na HUD"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Opis / kryteria</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Co dokładnie trzeba zrobić, żeby uznać zadanie za gotowe?"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Rola docelowa</label>
              <select
                value={roleTag}
                onChange={(e) => setRoleTag(e.target.value as GameRole)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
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
                Szacowany czas
              </label>
              <input
                type="text"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="np. 2–4h"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setNewTaskOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit">Dodaj zadanie</Button>
          </div>
        </form>
      </Modal>

      {/* Modal raportowania postępu */}
      <Modal
        open={Boolean(progressTask)}
        onClose={() => setProgressTask(null)}
        title="Raportuj postęp (reset licznika 48–72h)"
        subtitle={progressTask?.title}
      >
        <form onSubmit={handleSubmitProgress} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Krótki status dla zespołu
            </label>
            <textarea
              rows={3}
              required
              value={progressNote}
              onChange={(e) => setProgressNote(e.target.value)}
              placeholder="Co udało się zrobić i czy potrzebujesz wsparcia?"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setProgressTask(null)}>
              Anuluj
            </Button>
            <Button type="submit">Zapisz postęp</Button>
          </div>
        </form>
      </Modal>
      {/* Modal zwolnienia zadania (Handoff dla następnej osoby) */}
      <Modal
        open={Boolean(releaseTask)}
        onClose={() => setReleaseTask(null)}
        title="Przekaż zadanie z powrotem do puli (Handoff)"
        subtitle={releaseTask?.title}
      >
        <form onSubmit={handleSubmitRelease} className="space-y-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            Zero dramy przy oddawaniu zadania! Zostaw krótką notatkę, żeby kolejna osoba nie
            musiała zaczynać od zera (np. co już jest gotowe i w jakim folderze leżą pliki).
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Notatka przekazania (handoff)
            </label>
            <textarea
              rows={3}
              value={releaseNote}
              onChange={(e) => setReleaseNote(e.target.value)}
              placeholder="np. Bryła modelu wrzucona do Magazynu Assetów w folderze 02_Modele_3D_Tekstury, brakuje tylko UV."
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setReleaseTask(null)}>
              Anuluj
            </Button>
            <Button type="submit" variant="primary">
              Zwolnij do puli DO WZIĘCIA
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

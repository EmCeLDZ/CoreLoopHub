'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCode2,
  FolderArchive,
  GitBranch,
  GitPullRequest,
  Hand,
  Lock,
  MessageSquare,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type GameRole,
  type TaskPriority,
} from '@/types';
import {
  formatDateTimePL,
  getDueDateState,
  getProjectColumns,
  getTaskBlockerState,
  sanitizeSafeUrl,
} from '@/lib/utils';
import {
  getFileConflictsForTask,
  getTaskDependencyState,
  parseTargetFilesInput,
  wouldCreateCycle,
} from '@/lib/taskDependencies';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { TaskDependencyPicker } from '@/components/projects/TaskDependencyPicker';
import {
  MarkdownEditor,
  MarkdownView,
  toggleMarkdownCheckboxLine,
} from '@/components/ui/MarkdownEditor';
import { Skeleton } from '@/components/ui/Skeleton';

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; variant: 'slate' | 'sky' | 'amber' | 'red' }
> = {
  low: { label: 'Niski', variant: 'slate' },
  normal: { label: 'Normalny', variant: 'sky' },
  high: { label: 'Wysoki', variant: 'amber' },
  critical: { label: 'Krytyczny', variant: 'red' },
};

export default function TaskDetailPage() {
  const params = useParams<{ slug: string; taskId: string }>();
  const router = useRouter();
  const { user, profile, isPmOrAdmin, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const {
    projects,
    projectMembers,
    tasks,
    users,
    assets,
    loading,
    editTask,
    removeTask,
    claimTaskItem,
    completeTaskItem,
    releaseTaskToPool,
    moveTaskStatus,
    postTaskComment,
  } = useData();

  const project = projects.find((p) => p.slug === params?.slug);
  const task = tasks.find((t) => t.id === params?.taskId);

  const columns = useMemo(() => getProjectColumns(project), [project]);
  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editRole, setEditRole] = useState<GameRole>(GAME_ROLES[0]);
  const [editEst, setEditEst] = useState('2–4h');
  const [editDueDate, setEditDueDate] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('normal');
  const [editCycle, setEditCycle] = useState('');
  const [editSprint, setEditSprint] = useState('');
  const [editPrUrl, setEditPrUrl] = useState('');
  const [editAssigneeId, setEditAssigneeId] = useState('');
  const [editTargetFiles, setEditTargetFiles] = useState('');
  const [editBlockedBy, setEditBlockedBy] = useState<string[]>([]);

  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (task) {
      setEditTitle(task.title);
      setEditDesc(task.description);
      setEditRole(task.roleTag);
      setEditEst(task.estimatedHours || '2–4h');
      setEditDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '');
      setEditPriority(task.priority || 'normal');
      setEditCycle(task.cycle || '');
      setEditSprint(task.sprint || '');
      setEditPrUrl(task.prUrl || '');
      setEditAssigneeId(task.assigneeId || '');
      setEditTargetFiles(Array.isArray(task.targetFiles) ? task.targetFiles.join('\n') : '');
      setEditBlockedBy(Array.isArray(task.blockedBy) ? task.blockedBy : []);
    }
  }, [task]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!project || !task) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={FolderArchive}
          title="Nie znaleziono zadania"
          description="Zadanie mogło zostać usunięte lub przeniesione."
          action={
            <Link href={project ? `/projekty/${project.slug}` : '/projekty'}>
              <Button variant="primary">Wróć do projektu</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = Boolean(user && task.assigneeId === user.uid);
  const isProjectMember = Boolean(
    user && projectMembers.some((m) => m.projectId === project.id && m.userId === user.uid)
  );
  const assignee = task.assigneeId ? userMap.get(task.assigneeId) : undefined;
  const activeColumnIds = new Set(
    columns.filter((c) => c.kind === 'in_progress').map((c) => c.id)
  );
  const doneColumnIds = new Set(
    columns.filter((c) => c.kind === 'done').map((c) => c.id)
  );
  const blocker = getTaskBlockerState(task, activeColumnIds);
  const due = getDueDateState(task.dueDate, doneColumnIds.has(task.status));
  const priorityMeta = PRIORITY_META[task.priority || 'normal'];
  const linkedAssets = assets.filter((a) => a.taskId === task.id);
  const comments = task.comments ?? [];
  const safePrUrl = sanitizeSafeUrl(task.prUrl);
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const depState = getTaskDependencyState(task, projectTasks, doneColumnIds);
  const fileConflicts = getFileConflictsForTask(task, projectTasks, doneColumnIds, userMap);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    const ok = await editTask(task.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      roleTag: editRole,
      estimatedHours: editEst.trim() || '2–4h',
      dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
      priority: editPriority,
      cycle: editCycle.trim(),
      sprint: editSprint.trim(),
      prUrl: sanitizeSafeUrl(editPrUrl) ?? '',
      targetFiles: parseTargetFilesInput(editTargetFiles),
      blockedBy: editBlockedBy.filter(
        (id) => id !== task.id && !wouldCreateCycle(task.id, id, projectTasks)
      ),
      ...(isPmOrAdmin ? { assigneeId: editAssigneeId || null } : {}),
    });
    if (ok) setEditing(false);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !commentText.trim()) return;
    setSendingComment(true);
    const ok = await postTaskComment(
      task.id,
      {
        id: `c-${Date.now().toString(36)}`,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Członek',
        text: commentText.trim(),
        createdAt: new Date().toISOString(),
      },
      isOwner
    );
    setSendingComment(false);
    if (ok) setCommentText('');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projekty/${project.slug}`}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Wróć do tablicy: {project.title}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isPmOrAdmin && (
            <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
              <Pencil className="h-3.5 w-3.5" />
              {editing ? 'Anuluj edycję' : 'Edytuj zadanie'}
            </Button>
          )}
          {isPmOrAdmin && (
            <Button variant="danger" size="sm" onClick={() => setConfirmDeleteOpen(true)}>
              <Trash2 className="h-3.5 w-3.5" />
              Usuń
            </Button>
          )}
        </div>
      </div>

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="sky" mono>
            {ROLE_SHORT_LABELS[task.roleTag] ?? task.roleTag}
          </Badge>
          <Badge variant={priorityMeta.variant} mono>
            Priorytet: {priorityMeta.label}
          </Badge>
          <Badge variant="slate" mono>
            <Clock className="h-3 w-3" />
            {task.estimatedHours}
          </Badge>
          {task.cycle && (
            <Badge variant="purple" mono>
              {task.cycle}
            </Badge>
          )}
          {task.sprint && (
            <Badge variant="amber" mono>
              {task.sprint}
            </Badge>
          )}
          {due.level !== 'none' && (
            <Badge
              variant={
                due.level === 'overdue' ? 'red' : due.level === 'soon' ? 'amber' : 'slate'
              }
              mono
            >
              <Calendar className="h-3 w-3" />
              {due.label}
            </Badge>
          )}
          {blocker.level !== 'ok' && (
            <Badge variant={blocker.level === 'blocked_72h' ? 'red' : 'amber'} mono>
              Anti-Blocker: {blocker.hoursSinceUpdate}h bez wpisu
            </Badge>
          )}
        </div>

        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{task.title}</h1>

        {/* Status, wykonawca i szybkie akcje */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0b0e14] p-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono text-slate-400">Kolumna:</span>
              {isOwner || isPmOrAdmin ? (
                <select
                  value={task.status}
                  onChange={(e) => {
                    const nextCol = columns.find((c) => c.id === e.target.value);
                    void moveTaskStatus(
                      task.id,
                      e.target.value,
                      undefined,
                      nextCol?.kind === 'in_progress'
                    );
                  }}
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs text-white"
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              ) : (
                <Badge variant="slate" mono>
                  {columns.find((c) => c.id === task.status)?.title ?? task.status}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-sky-400" />
              <span className="font-mono text-slate-400">Wykonawca:</span>
              {isPmOrAdmin ? (
                <select
                  value={task.assigneeId || ''}
                  onChange={async (e) => {
                    const nextUid = e.target.value || null;
                    const prevName = task.assigneeId
                      ? userMap.get(task.assigneeId)?.displayName || 'Wykonawca'
                      : null;
                    const nextName = nextUid
                      ? userMap.get(nextUid)?.displayName || 'Wykonawca'
                      : null;
                    const ok = await editTask(task.id, {
                      assigneeId: nextUid,
                      claimedAt: nextUid ? new Date().toISOString() : null,
                      lastUpdateAt: new Date().toISOString(),
                      lastNote: !nextUid && prevName
                        ? `Zdjęto z zadania: ${prevName}`
                        : nextName
                        ? `Przypisano do: ${nextName}`
                        : '',
                    });
                    if (ok) {
                      showToast(
                        nextName
                          ? `Przypisano zadanie do: ${nextName}`
                          : `Zdjęto przypisanie${prevName ? ` (${prevName})` : ''}`,
                        'info'
                      );
                    }
                  }}
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">— Wolne (brak przypisania) —</option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({ROLE_SHORT_LABELS[u.primaryRole] ?? u.primaryRole})
                    </option>
                  ))}
                </select>
              ) : (
                <strong className="text-white">
                  {assignee?.displayName ?? 'Wolne (DO WZIĘCIA)'}
                </strong>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!user ? (
              <Button size="sm" variant="outline" onClick={signInWithGoogle}>
                Zaloguj się, aby przejąć
              </Button>
            ) : !task.assigneeId && (isProjectMember || isPmOrAdmin) ? (
              depState.isLocked ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled
                  className="cursor-not-allowed opacity-70"
                  title={`Najpierw ukończ: ${depState.unresolvedBlockers.map((b) => b.title).join(', ')}`}
                >
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                  Zablokowane ({depState.unresolvedBlockers.length})
                </Button>
              ) : (
                <Button size="sm" variant="primary" onClick={() => void claimTaskItem(task.id, user.uid)}>
                  <Hand className="h-3.5 w-3.5" />
                  Biorę to zadanie
                </Button>
              )
            ) : null}
            {isOwner && !doneColumnIds.has(task.status) && (
              <>
                <Button size="sm" variant="emerald" onClick={() => void completeTaskItem(task.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Gotowe
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void releaseTaskToPool(task.id, 'Handoff z karty zadania.')}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Zwolnij
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Zależności & Pliki robocze na stronie zadania */}
        {(depState.blockers.length > 0 ||
          depState.dependents.length > 0 ||
          (task.targetFiles && task.targetFiles.length > 0)) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(depState.blockers.length > 0 || depState.dependents.length > 0) && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-4 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <GitBranch className="h-4 w-4 text-purple-400" />
                  Zależności zadania
                </div>
                {depState.blockers.length > 0 && (
                  <div className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      Wymaga najpierw:
                    </span>
                    {depState.blockers.map((b) => {
                      const done = doneColumnIds.has(b.status);
                      return (
                        <Link
                          key={b.id}
                          href={`/projekty/${project.slug}/zadania/${b.id}`}
                          className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#111622] px-2.5 py-1.5 text-slate-200 hover:border-slate-600"
                        >
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                          )}
                          <span className="truncate">{b.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
                {depState.dependents.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      Odblokowuje:
                    </span>
                    {depState.dependents.map((d) => (
                      <Link
                        key={d.id}
                        href={`/projekty/${project.slug}/zadania/${d.id}`}
                        className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#111622] px-2.5 py-1.5 text-slate-300 hover:border-slate-600"
                      >
                        <GitBranch className="h-3.5 w-3.5 shrink-0 text-purple-400" />
                        <span className="truncate">{d.title}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {task.targetFiles && task.targetFiles.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-4 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <FileCode2 className="h-4 w-4 text-amber-400" />
                  Pliki / Blueprinty robocze
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {task.targetFiles.map((file) => {
                    const hasConflict = fileConflicts.some(
                      (c) => c.file.toLowerCase() === file.toLowerCase()
                    );
                    return (
                      <span
                        key={file}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] ${
                          hasConflict
                            ? 'border border-red-500/50 bg-red-500/15 text-red-200'
                            : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {hasConflict && <AlertTriangle className="h-3 w-3 text-red-400" />}
                        {file}
                      </span>
                    );
                  })}
                </div>
                {fileConflicts.length > 0 && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-[11px] text-red-200">
                    <strong>Uwaga: konflikt!</strong> Te pliki są teraz edytowane przez inną osobę:
                    {fileConflicts.map((c) => (
                      <div key={`${c.task.id}-${c.file}`} className="mt-0.5">
                        • <code>{c.file}</code> — {c.assigneeName} ({c.task.title})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Opis / Edycja Markdown */}
        {editing ? (
          <form onSubmit={handleSaveEdit} className="space-y-4 rounded-xl border border-slate-800 bg-[#0b0e14] p-4">
            <input
              type="text"
              required
              maxLength={140}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#111622] px-3 py-2 text-sm font-semibold text-white"
            />
            <MarkdownEditor value={editDesc} onChange={setEditDesc} rows={8} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Rola / Kategoria</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as GameRole)}
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                >
                  {GAME_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_SHORT_LABELS[r] ?? r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Priorytet</label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="low">Niski</option>
                  <option value="normal">Normalny</option>
                  <option value="high">Wysoki</option>
                  <option value="critical">Krytyczny</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Czas (np. 2–4h)</label>
                <input
                  type="text"
                  maxLength={30}
                  value={editEst}
                  onChange={(e) => setEditEst(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Cykl</label>
                <input
                  type="text"
                  maxLength={40}
                  value={editCycle}
                  onChange={(e) => setEditCycle(e.target.value)}
                  placeholder="np. Cykl #1"
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Sprint</label>
                <input
                  type="text"
                  maxLength={40}
                  value={editSprint}
                  onChange={(e) => setEditSprint(e.target.value)}
                  placeholder="np. Sprint 1"
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Termin</label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Link PR / Issue</label>
                <input
                  type="url"
                  value={editPrUrl}
                  onChange={(e) => setEditPrUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
              {isPmOrAdmin && (
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Przypisany wykonawca</label>
                  <select
                    value={editAssigneeId}
                    onChange={(e) => setEditAssigneeId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="">— Wolne (brak przypisania) —</option>
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <FileCode2 className="h-3.5 w-3.5 text-amber-400" />
                  Pliki / Blueprinty (nie ruszać równolegle)
                </label>
                <textarea
                  rows={3}
                  value={editTargetFiles}
                  onChange={(e) => setEditTargetFiles(e.target.value)}
                  placeholder="BP_PlayerCharacter&#10;M_Door.uasset"
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-[11px] text-white"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <GitBranch className="h-3.5 w-3.5 text-purple-400" />
                  Zależy od zadań
                </label>
                <TaskDependencyPicker
                  currentTaskId={task.id}
                  projectTasks={projectTasks}
                  columns={columns}
                  doneColumnIds={doneColumnIds}
                  selectedIds={editBlockedBy}
                  onChange={setEditBlockedBy}
                  maxHeightClass="max-h-36"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Anuluj
              </Button>
              <Button type="submit" size="sm">
                Zapisz zmiany
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0b0e14] p-5">
            <MarkdownView
              content={task.description}
              onToggleCheckbox={
                isOwner || isPmOrAdmin
                  ? (lineIdx, nextChecked) => {
                      const nextDesc = toggleMarkdownCheckboxLine(
                        task.description,
                        lineIdx,
                        nextChecked
                      );
                      void editTask(task.id, { description: nextDesc });
                    }
                  : undefined
              }
            />
            {task.lastNote && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                  task.lastNote.startsWith('Handoff:')
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-slate-800 bg-[#111622] text-slate-300'
                }`}
              >
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Ostatnia notatka / Handoff
                </span>
                <span className="mt-0.5 block">{task.lastNote}</span>
              </div>
            )}
            {safePrUrl && (
              <a
                href={safePrUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-xs hover:underline"
                style={{ color: 'var(--cl-accent)' }}
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                PR / Issue na GitHubie
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </Card>

      {/* Assety i komentarze */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <FolderArchive className="h-4 w-4 text-sky-400" />
              Podpięte assety ({linkedAssets.length})
            </h2>
            <Link href={`/assety?projekt=${project.id}&zadanie=${task.id}`}>
              <Button variant="outline" size="sm">
                + Dodaj asset
              </Button>
            </Link>
          </div>
          {linkedAssets.length === 0 ? (
            <p className="text-xs text-slate-500">Brak podpiętych assetów do tego zadania.</p>
          ) : (
            <div className="space-y-2">
              {linkedAssets.map((a) => (
                <a
                  key={a.id}
                  href={sanitizeSafeUrl(a.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 text-xs hover:border-sky-500/40"
                >
                  <span className="truncate font-medium text-white">{a.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                </a>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-4 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <MessageSquare className="h-4 w-4 text-sky-400" />
            Dziennik i komentarze ({comments.length})
          </h2>
          {comments.length === 0 ? (
            <p className="text-xs text-slate-500">Brak komentarzy — napisz pierwszy wpis!</p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((c) => (
                <div key={c.id} className="rounded-lg border border-slate-800 bg-[#0b0e14] p-3 text-xs">
                  <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                    <span className="font-semibold text-sky-300">{c.authorName}</span>
                    <span>{formatDateTimePL(c.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-line text-slate-200">{c.text}</p>
                </div>
              ))}
            </div>
          )}
          {user && (
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                maxLength={500}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Dodaj komentarz lub aktualizację..."
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              />
              <Button type="submit" size="sm" disabled={sendingComment || !commentText.trim()}>
                <Send className="h-3.5 w-3.5" />
                Wyślij
              </Button>
            </form>
          )}
        </Card>
      </div>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Usunąć zadanie?"
        description={`Czy na pewno chcesz trwale usunąć zadanie „${task.title}”?`}
        confirmLabel="Usuń zadanie"
        variant="danger"
        onConfirm={async () => {
          const ok = await removeTask(task.id);
          if (ok) router.push(`/projekty/${project.slug}`);
        }}
        onClose={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}

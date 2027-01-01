'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  FolderArchive,
  GitBranch,
  GitPullRequest,
  Lock,
  MessageSquare,
  Pencil,
  Send,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type AssetItem,
  type BoardColumn,
  type GameRole,
  type Project,
  type TaskItem,
  type TaskPriority,
  type UserProfile,
} from '@/types';
import { TaskDependencyPicker } from '@/components/projects/TaskDependencyPicker';
import {
  MarkdownEditor,
  MarkdownView,
  toggleMarkdownCheckboxLine,
} from '@/components/ui/MarkdownEditor';
import {
  formatDateTimePL,
  getDueDateState,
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
import { Modal } from '@/components/ui/Modal';

interface TaskDetailModalProps {
  task: TaskItem | null;
  project: Project;
  projectTasks?: TaskItem[];
  columns: BoardColumn[];
  assignee?: UserProfile;
  linkedAssets: AssetItem[];
  onSelectTask?: (taskId: string) => void;
  onClose: () => void;
}

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; variant: 'slate' | 'sky' | 'amber' | 'red' }
> = {
  low: { label: 'Niski', variant: 'slate' },
  normal: { label: 'Normalny', variant: 'sky' },
  high: { label: 'Wysoki', variant: 'amber' },
  critical: { label: 'Krytyczny', variant: 'red' },
};

export function TaskDetailModal({
  task,
  project,
  projectTasks = [],
  columns,
  assignee,
  linkedAssets,
  onSelectTask,
  onClose,
}: TaskDetailModalProps) {
  const { user, profile, isPmOrAdmin } = useAuth();
  const { users, postTaskComment, moveTaskStatus, editTask } = useData();
  const { showToast } = useToast();

  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editRole, setEditRole] = useState<GameRole>(GAME_ROLES[0]);
  const [editDueDate, setEditDueDate] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('normal');
  const [editCycle, setEditCycle] = useState('');
  const [editSprint, setEditSprint] = useState('');
  const [editPrUrl, setEditPrUrl] = useState('');
  const [editAssigneeId, setEditAssigneeId] = useState('');
  const [editAllowMultiple, setEditAllowMultiple] = useState(false);
  const [editTargetFiles, setEditTargetFiles] = useState('');
  const [editBlockedBy, setEditBlockedBy] = useState<string[]>([]);

  useEffect(() => {
    if (task) {
      setEditing(false);
      setEditTitle(task.title);
      setEditDesc(task.description);
      setEditRole(task.roleTag);
      setEditDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '');
      setEditPriority(task.priority || 'normal');
      setEditCycle(task.cycle || '');
      setEditSprint(task.sprint || '');
      setEditPrUrl(task.prUrl || '');
      setEditAssigneeId(task.assigneeId || '');
      setEditAllowMultiple(Boolean(task.allowMultipleAssignees));
      setEditTargetFiles(Array.isArray(task.targetFiles) ? task.targetFiles.join('\n') : '');
      setEditBlockedBy(Array.isArray(task.blockedBy) ? task.blockedBy : []);
      setCommentText('');
    }
  }, [task]);

  if (!task) return null;

  const isOwner = Boolean(user && task.assigneeId === user.uid);
  const canMove = isOwner || isPmOrAdmin;
  const activeColumnIds = new Set(
    columns.filter((c) => c.kind === 'in_progress').map((c) => c.id)
  );
  const doneColumnIds = new Set(
    columns.filter((c) => c.kind === 'done').map((c) => c.id)
  );
  const blocker = getTaskBlockerState(task, activeColumnIds);
  const due = getDueDateState(task.dueDate, doneColumnIds.has(task.status));
  const priorityMeta = PRIORITY_META[task.priority || 'normal'];
  const safePrUrl = sanitizeSafeUrl(task.prUrl);
  const comments = task.comments ?? [];
  const userMap = new Map(users.map((u) => [u.uid, u]));
  const depState = getTaskDependencyState(task, projectTasks, doneColumnIds);
  const fileConflicts = getFileConflictsForTask(task, projectTasks, doneColumnIds, userMap);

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

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    const safePr = sanitizeSafeUrl(editPrUrl) ?? '';
    const nextAssignee = isPmOrAdmin ? editAssigneeId || null : task.assigneeId ?? null;
    const assigneeChanged = isPmOrAdmin && (task.assigneeId ?? null) !== nextAssignee;
    const prevOwnerName = task.assigneeId
      ? userMap.get(task.assigneeId)?.displayName || 'Wykonawca'
      : null;
    const nextOwnerName = nextAssignee
      ? userMap.get(nextAssignee)?.displayName || 'Wykonawca'
      : null;

    const ok = await editTask(task.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      roleTag: editRole,
      dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
      priority: editPriority,
      cycle: editCycle.trim(),
      sprint: editSprint.trim(),
      prUrl: safePr,
      allowMultipleAssignees: editAllowMultiple,
      targetFiles: parseTargetFilesInput(editTargetFiles),
      blockedBy: editBlockedBy.filter(
        (id) => id !== task.id && !wouldCreateCycle(task.id, id, projectTasks)
      ),
      ...(isPmOrAdmin
        ? {
            assigneeId: nextAssignee,
            ...(assigneeChanged
              ? {
                  claimedAt: nextAssignee ? new Date().toISOString() : null,
                  lastUpdateAt: new Date().toISOString(),
                  lastNote: !nextAssignee && prevOwnerName
                    ? `Zdjęto z zadania: ${prevOwnerName}`
                    : nextOwnerName
                    ? `Przypisano do: ${nextOwnerName}`
                    : '',
                }
              : {}),
          }
        : {}),
    });
    if (ok) {
      if (assigneeChanged) {
        showToast(
          nextOwnerName
            ? `Przypisano zadanie do: ${nextOwnerName}`
            : `Zdjęto przypisanie${prevOwnerName ? ` (${prevOwnerName})` : ''}`,
          'info'
        );
      }
      setEditing(false);
    }
  };

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title={task.title}
      subtitle={`${project.title} • ${ROLE_SHORT_LABELS[task.roleTag] ?? task.roleTag} • ${task.estimatedHours}`}
      maxWidth="2xl"
    >
      <div className="space-y-6">
        {/* Pasek metadanych */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={priorityMeta.variant} mono>
              Priorytet: {priorityMeta.label}
            </Badge>
            {due.level !== 'none' && (
              <Badge
                variant={
                  due.level === 'overdue'
                    ? 'red'
                    : due.level === 'soon'
                    ? 'amber'
                    : 'slate'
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

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/projekty/${project.slug}/zadania/${task.id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="ghost" size="sm" title="Otwórz zadanie jako osobną kartę przeglądarki">
                <ExternalLink className="h-3.5 w-3.5" />
                Nowa karta
              </Button>
            </Link>
            {canMove && (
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
                className="rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            )}
            {isPmOrAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing((prev) => !prev)}
              >
                <Pencil className="h-3.5 w-3.5" />
                {editing ? 'Anuluj edycję' : 'Edytuj'}
              </Button>
            )}
          </div>
        </div>

        {/* Opis lub formularz edycji */}
        {editing ? (
          <form
            onSubmit={handleSaveEdit}
            className="space-y-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-4"
          >
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#111622] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
            <MarkdownEditor value={editDesc} onChange={setEditDesc} rows={5} />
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
            </div>
            {isPmOrAdmin && (
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Wykonawca (PM / Admin — zmiana ownera)
                </label>
                <select
                  value={editAssigneeId}
                  onChange={(e) => setEditAssigneeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">— Wolne (brak przypisania) —</option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({ROLE_SHORT_LABELS[u.primaryRole] ?? u.primaryRole})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1.5 text-xs text-purple-100">
              <input
                type="checkbox"
                checked={editAllowMultiple}
                onChange={(e) => setEditAllowMultiple(e.target.checked)}
                className="h-4 w-4 rounded accent-purple-400"
              />
              <span>Zadanie grupowe (wiele osób może się dopisywać)</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Termin</label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs text-white"
                />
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
                <label className="mb-1 block text-[11px] text-slate-400">
                  Link PR / Issue
                </label>
                <input
                  type="url"
                  value={editPrUrl}
                  onChange={(e) => setEditPrUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <FileCode2 className="h-3 w-3 text-amber-400" />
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
                  <GitBranch className="h-3 w-3 text-purple-400" />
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
            <div className="flex justify-end">
              <Button type="submit" size="sm">
                Zapisz zmiany
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-4">
            <MarkdownView
              content={task.description}
              onToggleCheckbox={
                canMove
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
            <div className="flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
              <span>
                Wykonawca:{' '}
                <strong className="text-white">
                  {assignee?.displayName ?? 'Wolne (DO WZIĘCIA)'}
                </strong>
              </span>
              {safePrUrl && (
                <a
                  href={safePrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono hover:underline"
                  style={{ color: 'var(--cl-accent)' }}
                >
                  <GitPullRequest className="h-3.5 w-3.5" />
                  PR / Issue na GitHubie
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Zależności & Pliki robocze */}
        {(depState.blockers.length > 0 ||
          depState.dependents.length > 0 ||
          (task.targetFiles && task.targetFiles.length > 0)) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(depState.blockers.length > 0 || depState.dependents.length > 0) && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <GitBranch className="h-3.5 w-3.5 text-purple-400" />
                  Zależności w drzewku
                </div>
                {depState.blockers.length > 0 && (
                  <div className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      Wymaga najpierw:
                    </span>
                    {depState.blockers.map((b) => {
                      const done = doneColumnIds.has(b.status);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectTask?.(b.id)}
                          className="flex w-full items-center gap-1.5 rounded-md border border-slate-800 bg-[#111622] px-2 py-1 text-left text-[11px] hover:border-slate-600"
                        >
                          {done ? (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                          ) : (
                            <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                          )}
                          <span className="truncate text-slate-200">{b.title}</span>
                        </button>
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
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onSelectTask?.(d.id)}
                        className="flex w-full items-center gap-1.5 rounded-md border border-slate-800 bg-[#111622] px-2 py-1 text-left text-[11px] text-slate-300 hover:border-slate-600"
                      >
                        <GitBranch className="h-3 w-3 shrink-0 text-purple-400" />
                        <span className="truncate">{d.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {task.targetFiles && task.targetFiles.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <FileCode2 className="h-3.5 w-3.5 text-amber-400" />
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
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-2 text-[11px] text-red-200">
                    <strong>Uwaga: konflikt!</strong> Te pliki są teraz edytowane w innym aktywnym zadaniu:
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

        {/* Podpięte Assety */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <FolderArchive className="h-4 w-4" style={{ color: 'var(--cl-accent)' }} />
              Podpięte assety ({linkedAssets.length})
            </h3>
            <Link href={`/assety?projekt=${project.id}&zadanie=${task.id}`}>
              <Button variant="outline" size="sm">
                + Dodaj asset do zadania
              </Button>
            </Link>
          </div>

          {linkedAssets.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
              Brak przypiętych plików. Graficy i audio mogą dodać plik bezpośrednio pod to zadanie.
            </p>
          ) : (
            <div className="space-y-2">
              {linkedAssets.map((a) => {
                const safe = sanitizeSafeUrl(a.fileUrl);
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0e14] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{a.name}</span>
                      <Badge variant="sky" mono>
                        {a.version}
                      </Badge>
                      <Badge variant="slate" mono>
                        {a.status}
                      </Badge>
                    </div>
                    {safe && (
                      <a
                        href={safe}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono hover:underline"
                        style={{ color: 'var(--cl-accent)' }}
                      >
                        Otwórz
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dziennik postępów i komentarzy */}
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <MessageSquare className="h-4 w-4" style={{ color: 'var(--cl-accent)' }} />
            Dziennik postępów i komentarzy ({comments.length})
          </h3>

          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-xs text-slate-500">
                Brak komentarzy. Zostaw notatkę z postępem, pytaniem albo handoffem.
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{c.authorName}</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {formatDateTimePL(c.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-slate-300 leading-relaxed">
                    {c.text}
                  </p>
                </div>
              ))
            )}
          </div>

          {user && (
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  isOwner
                    ? 'Dodaj aktualizację (zresetuje licznik 48–72h)...'
                    : 'Napisz komentarz lub wskazówkę...'
                }
                className="flex-1 rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={sendingComment || !commentText.trim()}>
                <Send className="h-3.5 w-3.5" />
                Wyślij
              </Button>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}

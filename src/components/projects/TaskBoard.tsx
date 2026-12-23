'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Columns3,
  FolderArchive,
  Hand,
  LayoutGrid,
  List,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type BoardColumnColor,
  type GameRole,
  type Project,
  type TaskItem,
  type TaskPriority,
  type UserProfile,
} from '@/types';
import {
  formatRelativeHoursPL,
  getDueDateState,
  getProjectColumns,
  getTaskBlockerState,
  sanitizeSafeUrl,
} from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { BoardColumnsModal } from '@/components/projects/BoardColumnsModal';
import { TaskDetailModal } from '@/components/projects/TaskDetailModal';

interface TaskBoardProps {
  project: Project;
  isProjectMember: boolean;
}

const COLUMN_ACCENT_CLASSES: Record<BoardColumnColor, string> = {
  sky: 'border-[rgb(var(--cl-accent-rgb)/0.45)] text-[var(--cl-accent)]',
  amber: 'border-amber-500/40 text-amber-300',
  emerald: 'border-emerald-500/40 text-emerald-300',
  purple: 'border-purple-500/40 text-purple-300',
  red: 'border-red-500/40 text-red-300',
  slate: 'border-slate-600 text-slate-300',
};

const PRIORITY_BADGE: Record<
  TaskPriority,
  { label: string; variant: 'slate' | 'sky' | 'amber' | 'red' }
> = {
  low: { label: 'Niski', variant: 'slate' },
  normal: { label: 'Normalny', variant: 'sky' },
  high: { label: 'Wysoki', variant: 'amber' },
  critical: { label: 'Krytyczny', variant: 'red' },
};

export function TaskBoard({ project, isProjectMember }: TaskBoardProps) {
  const { user, profile, isAdmin, isPmOrAdmin, signInWithGoogle } = useAuth();
  const {
    tasks,
    users,
    assets,
    addTask,
    removeTask,
    editProject,
    claimTaskItem,
    reportTaskWork,
    releaseTaskToPool,
    completeTaskItem,
    postTaskComment,
  } = useData();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TaskPriority>('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyTodo, setOnlyTodo] = useState(false);
  const [onlyRisk, setOnlyRisk] = useState(false);

  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roleTag, setRoleTag] = useState<GameRole>(GAME_ROLES[0]);
  const [estimatedHours, setEstimatedHours] = useState('2–3h');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [prUrl, setPrUrl] = useState('');
  const [initialColId, setInitialColId] = useState('todo');

  const [progressTask, setProgressTask] = useState<TaskItem | null>(null);
  const [progressNote, setProgressNote] = useState('');
  const [releaseTask, setReleaseTask] = useState<TaskItem | null>(null);
  const [releaseNote, setReleaseNote] = useState('');

  const columns = useMemo(() => getProjectColumns(project), [project]);
  const activeColumnIds = useMemo(
    () => new Set(columns.filter((c) => c.kind === 'in_progress').map((c) => c.id)),
    [columns]
  );
  const todoColumnIds = useMemo(
    () => new Set(columns.filter((c) => c.kind === 'todo').map((c) => c.id)),
    [columns]
  );
  const doneColumnIds = useMemo(
    () => new Set(columns.filter((c) => c.kind === 'done').map((c) => c.id)),
    [columns]
  );

  const userMap = useMemo(
    () => new Map<string, UserProfile>(users.map((u) => [u.uid, u])),
    [users]
  );

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === project.id),
    [tasks, project.id]
  );

  const projectAssets = useMemo(
    () => assets.filter((a) => a.projectId === project.id),
    [assets, project.id]
  );

  const filteredTasks = useMemo(() => {
    return projectTasks.filter((task) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const assigneeName = task.assigneeId
          ? userMap.get(task.assigneeId)?.displayName.toLowerCase() ?? ''
          : '';
        const hit =
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          assigneeName.includes(q);
        if (!hit) return false;
      }
      if (roleFilter !== 'ALL' && task.roleTag !== roleFilter) return false;
      if (priorityFilter !== 'ALL' && (task.priority || 'normal') !== priorityFilter) {
        return false;
      }
      if (onlyMine && (!user || task.assigneeId !== user.uid)) return false;
      if (onlyTodo && !todoColumnIds.has(task.status)) return false;
      if (onlyRisk && getTaskBlockerState(task, activeColumnIds).level === 'ok') {
        return false;
      }
      return true;
    });
  }, [
    projectTasks,
    search,
    roleFilter,
    priorityFilter,
    onlyMine,
    onlyTodo,
    onlyRisk,
    user,
    userMap,
    todoColumnIds,
    activeColumnIds,
  ]);

  const selectedTask = selectedTaskId
    ? projectTasks.find((t) => t.id === selectedTaskId) ?? null
    : null;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const safePr = sanitizeSafeUrl(prUrl);
    const ok = await addTask({
      id: `task-${Date.now().toString(36)}`,
      projectId: project.id,
      title: title.trim(),
      description: description.trim(),
      roleTag,
      estimatedHours: estimatedHours.trim() || '2–4h',
      status: initialColId || 'todo',
      assigneeId: null,
      claimedAt: null,
      lastUpdateAt: null,
      lastNote: '',
      ...(dueDate ? { dueDate: new Date(dueDate).toISOString() } : {}),
      priority,
      ...(safePr ? { prUrl: safePr } : {}),
      comments: [],
      createdBy: user?.uid || 'admin',
      createdAt: new Date().toISOString(),
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setDueDate('');
      setPriority('normal');
      setPrUrl('');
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
    if (releaseNote.trim() && user) {
      await postTaskComment(
        releaseTask.id,
        {
          id: `cmt_${Date.now()}`,
          authorId: user.uid,
          authorName: profile?.displayName || user.displayName || 'Członek ekipy',
          text: `[Handoff] ${releaseNote.trim()}`,
          createdAt: new Date().toISOString(),
        },
        false
      );
    }
    await releaseTaskToPool(releaseTask.id, `Handoff: ${note}`);
    setReleaseTask(null);
    setReleaseNote('');
  };

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setPriorityFilter('ALL');
    setOnlyMine(false);
    setOnlyTodo(false);
    setOnlyRisk(false);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            Tablica Zadań ({filteredTasks.length} / {projectTasks.length})
          </h2>
          <p className="text-sm text-slate-400">
            Kliknij dowolną kartę, aby otworzyć dziennik komentarzy, podpięte assety i terminy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-800 bg-[#0b0e14] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Tablica
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
          </div>

          {isPmOrAdmin && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setColumnsModalOpen(true)}
              >
                <Columns3 className="h-4 w-4" />
                Kolumny tablicy
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setInitialColId(columns[0]?.id || 'todo');
                  setNewTaskOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Dodaj zadanie
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Pasek filtrów przeciw chaosowi */}
      <Card className="space-y-3 p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Szukaj po tytule, opisie lub wykonawcy..."
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] py-2 pl-9 pr-3 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          >
            <option value="ALL">Wszystkie role</option>
            {GAME_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_SHORT_LABELS[r] ?? r}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'ALL' | TaskPriority)
            }
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          >
            <option value="ALL">Każdy priorytet</option>
            <option value="critical">Krytyczny</option>
            <option value="high">Wysoki</option>
            <option value="normal">Normalny</option>
            <option value="low">Niski</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {user && (
              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  onlyMine
                    ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                    : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
                }`}
              >
                Moje zadania
              </button>
            )}
            <button
              type="button"
              onClick={() => setOnlyTodo((v) => !v)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                onlyTodo
                  ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                  : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
              }`}
            >
              Tylko wolne
            </button>
            <button
              type="button"
              onClick={() => setOnlyRisk((v) => !v)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                onlyRisk
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                  : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
              }`}
            >
              Zagrożone (&gt;48h)
            </button>
          </div>

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Wyczyść filtry
          </Button>
        </div>
      </Card>

      {/* Widok Kanban */}
      {viewMode === 'kanban' ? (
        <div
          className={
            columns.length <= 3
              ? 'grid gap-5 lg:grid-cols-3'
              : 'flex gap-5 overflow-x-auto pb-3'
          }
        >
          {columns.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const accent = COLUMN_ACCENT_CLASSES[col.color] ?? COLUMN_ACCENT_CLASSES.sky;

            return (
              <div
                key={col.id}
                className={`flex flex-col rounded-xl border border-slate-800 bg-[#0d121c] p-4 ${
                  columns.length > 3 ? 'min-w-[300px] flex-1' : ''
                }`}
              >
                <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                  <span
                    className={`rounded-md border px-2.5 py-0.5 font-mono text-xs font-bold ${accent}`}
                  >
                    {col.title}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                      Brak zadań w kolumnie {col.title}
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const assignee = task.assigneeId
                        ? userMap.get(task.assigneeId)
                        : undefined;
                      const blocker = getTaskBlockerState(task, activeColumnIds);
                      const due = getDueDateState(
                        task.dueDate,
                        doneColumnIds.has(task.status)
                      );
                      const isOwner = Boolean(user && task.assigneeId === user.uid);
                      const isTodoCol = todoColumnIds.has(task.status);
                      const isActiveCol = activeColumnIds.has(task.status);
                      const prio = PRIORITY_BADGE[task.priority || 'normal'];
                      const commentCount = task.comments?.length ?? 0;
                      const assetCount = projectAssets.filter(
                        (a) => a.taskId === task.id
                      ).length;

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
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="sky" mono>
                                {ROLE_SHORT_LABELS[task.roleTag] ?? task.roleTag}
                              </Badge>
                              {(task.priority === 'high' ||
                                task.priority === 'critical') && (
                                <Badge variant={prio.variant} mono>
                                  {prio.label}
                                </Badge>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                              <Clock
                                className="h-3 w-3"
                                style={{ color: 'var(--cl-accent)' }}
                              />
                              {task.estimatedHours}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedTaskId(task.id)}
                            className="block w-full text-left group"
                          >
                            <h4 className="text-sm font-semibold text-white transition-colors group-hover:text-[var(--cl-accent)]">
                              {task.title}
                            </h4>
                            {task.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-400 leading-relaxed">
                                {task.description}
                              </p>
                            )}
                          </button>

                          {(due.level !== 'none' ||
                            commentCount > 0 ||
                            assetCount > 0) && (
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                              {due.level !== 'none' && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${
                                    due.level === 'overdue'
                                      ? 'bg-red-500/20 text-red-300'
                                      : due.level === 'soon'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-slate-800/80 text-slate-400'
                                  }`}
                                >
                                  <Calendar className="h-3 w-3" />
                                  {due.label}
                                </span>
                              )}
                              {commentCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <MessageSquare className="h-3 w-3" />
                                  {commentCount}
                                </span>
                              )}
                              {assetCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <FolderArchive className="h-3 w-3" />
                                  {assetCount}
                                </span>
                              )}
                            </div>
                          )}

                          {task.lastNote &&
                            task.lastNote !== 'Zadanie przejęte z puli DO WZIĘCIA.' && (
                              <div
                                className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed ${
                                  task.lastNote.startsWith('Handoff:')
                                    ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                                    : 'border-slate-800 bg-[#0b0e14]/80 text-slate-300'
                                }`}
                              >
                                {task.lastNote}
                              </div>
                            )}

                          {isActiveCol && blocker.level === 'warning_48h' && (
                            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200">
                              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                              <span>
                                Brak wpisu od{' '}
                                <strong>{blocker.hoursSinceUpdate}h</strong> (&gt;48h)
                              </span>
                            </div>
                          )}

                          {isActiveCol && blocker.level === 'blocked_72h' && (
                            <div className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-500/15 px-2.5 py-1.5 text-xs text-red-200">
                              <AlertOctagon className="h-4 w-4 shrink-0 text-red-400" />
                              <span>
                                <strong>
                                  BRAK AKTUALIZACJI ({blocker.hoursSinceUpdate}h)
                                </strong>
                              </span>
                            </div>
                          )}

                          {assignee && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] px-2.5 py-2 text-xs">
                              <div className="flex min-w-0 items-center gap-2">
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
                                {formatRelativeHoursPL(
                                  task.lastUpdateAt || task.claimedAt
                                )}
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {isTodoCol && (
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
                                    Dołącz do projektu powyżej, aby przejąć.
                                  </span>
                                )}
                              </>
                            )}

                            {isActiveCol && (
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
                                      Postęp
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
                                    Unlock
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
      ) : (
        /* Widok listy kompaktowej (pod dziesiątki/setki zadań) */
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d121c] font-mono text-[11px] text-slate-400">
                <th className="px-4 py-3">Zadanie</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Rola</th>
                <th className="px-4 py-3">Priorytet</th>
                <th className="px-4 py-3">Termin</th>
                <th className="px-4 py-3">Wykonawca</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Brak zadań spełniających filtry.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const col = columns.find((c) => c.id === task.status);
                  const prio = PRIORITY_BADGE[task.priority || 'normal'];
                  const due = getDueDateState(
                    task.dueDate,
                    doneColumnIds.has(task.status)
                  );
                  const assignee = task.assigneeId
                    ? userMap.get(task.assigneeId)
                    : undefined;
                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-semibold text-white">
                        {task.title}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <Badge variant="slate" mono>
                          {col?.title ?? task.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="sky" mono>
                          {ROLE_SHORT_LABELS[task.roleTag] ?? task.roleTag}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={prio.variant} mono>
                          {prio.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {due.level === 'none' ? '—' : due.label}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {assignee?.displayName ?? '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </Card>
      )}

      {/* Modal własnych kolumn (PM / Admin) */}
      <BoardColumnsModal
        open={columnsModalOpen}
        project={project}
        onClose={() => setColumnsModalOpen(false)}
        onSave={(nextColumns) =>
          editProject(project.id, { boardColumns: nextColumns })
        }
      />

      {/* Panel szczegółów zadania (komentarze, assety, edycja) */}
      <TaskDetailModal
        task={selectedTask}
        project={project}
        columns={columns}
        assignee={
          selectedTask?.assigneeId
            ? userMap.get(selectedTask.assigneeId)
            : undefined
        }
        linkedAssets={
          selectedTask
            ? projectAssets.filter((a) => a.taskId === selectedTask.id)
            : []
        }
        onClose={() => setSelectedTaskId(null)}
      />

      {/* Modal dodawania zadania */}
      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        closeOnBackdrop={false}
        title="Nowe zadanie"
        subtitle="Dodaj zadanie z rolą, priorytetem i opcjonalnym terminem."
        maxWidth="xl"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Tytuł zadania *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Prosty licznik amunicji na HUD"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Opis / kryteria ukończenia
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Rola docelowa
              </label>
              <select
                value={roleTag}
                onChange={(e) => setRoleTag(e.target.value as GameRole)}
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
                Kolumna startowa
              </label>
              <select
                value={initialColId}
                onChange={(e) => setInitialColId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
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
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Priorytet
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              >
                <option value="low">Niski</option>
                <option value="normal">Normalny</option>
                <option value="high">Wysoki</option>
                <option value="critical">Krytyczny</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Termin (opcjonalnie)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Link PR / Issue (opcjonalnie)
              </label>
              <input
                type="url"
                value={prUrl}
                onChange={(e) => setPrUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setNewTaskOpen(false)}
            >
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
          <textarea
            rows={3}
            required
            value={progressNote}
            onChange={(e) => setProgressNote(e.target.value)}
            placeholder="Co udało się zrobić i czy potrzebujesz wsparcia?"
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setProgressTask(null)}
            >
              Anuluj
            </Button>
            <Button type="submit">Zapisz postęp</Button>
          </div>
        </form>
      </Modal>

      {/* Modal zwolnienia zadania (Handoff) */}
      <Modal
        open={Boolean(releaseTask)}
        onClose={() => setReleaseTask(null)}
        title="Przekaż zadanie z powrotem do puli (Handoff)"
        subtitle={releaseTask?.title}
      >
        <form onSubmit={handleSubmitRelease} className="space-y-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            Zostaw krótką notatkę, żeby kolejna osoba nie musiała zaczynać od zera.
          </p>
          <textarea
            rows={3}
            value={releaseNote}
            onChange={(e) => setReleaseNote(e.target.value)}
            placeholder="np. Bryła wrzucona do Magazynu Assetów, brakuje tylko UV."
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReleaseTask(null)}
            >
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

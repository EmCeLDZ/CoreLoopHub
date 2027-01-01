'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Columns3,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FolderArchive,
  GitBranch,
  Hand,
  LayoutGrid,
  List,
  Lock,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sheet,
  Trash2,
  Unlock,
  Upload,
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
import { useToast } from '@/context/ToastContext';
import {
  downloadTasksCsv,
  parseTasksFromSheetText,
  serializeTasksToDelimited,
} from '@/lib/taskSheetSync';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { MarkdownEditor } from '@/components/ui/MarkdownEditor';
import { Modal } from '@/components/ui/Modal';
import { BoardColumnsModal } from '@/components/projects/BoardColumnsModal';
import {
  getActiveFileLocks,
  getFileConflictsForTask,
  getTaskDependencyState,
  parseTargetFilesInput,
  wouldCreateCycle,
} from '@/lib/taskDependencies';
import { TaskDependencyPicker } from '@/components/projects/TaskDependencyPicker';
import { TaskDependencyTree } from '@/components/projects/TaskDependencyTree';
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
  const { showToast } = useToast();
  const {
    tasks,
    users,
    assets,
    addTask,
    editTask,
    removeTask,
    editProject,
    claimTaskItem,
    reportTaskWork,
    releaseTaskToPool,
    completeTaskItem,
    moveTaskStatus,
    postTaskComment,
  } = useData();

  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'tree'>('kanban');
  const [expandedWidth, setExpandedWidth] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TaskPriority>('ALL');
  const [cycleFilter, setCycleFilter] = useState('ALL');
  const [sprintFilter, setSprintFilter] = useState('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyTodo, setOnlyTodo] = useState(false);
  const [onlyRisk, setOnlyRisk] = useState(false);
  const [filtersLoaded, setFiltersLoaded] = useState(false);

  const storageKey = `coreloop:taskboard:${project.id}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<{
          viewMode: 'kanban' | 'list' | 'tree';
          expandedWidth: boolean;
          roleFilter: string;
          priorityFilter: 'ALL' | TaskPriority;
          cycleFilter: string;
          sprintFilter: string;
          onlyMine: boolean;
          onlyTodo: boolean;
          onlyRisk: boolean;
        }>;
        if (saved.viewMode === 'kanban' || saved.viewMode === 'list' || saved.viewMode === 'tree') {
          setViewMode(saved.viewMode);
        }
        if (typeof saved.expandedWidth === 'boolean') setExpandedWidth(saved.expandedWidth);
        if (typeof saved.roleFilter === 'string') setRoleFilter(saved.roleFilter);
        if (
          saved.priorityFilter === 'ALL' ||
          saved.priorityFilter === 'low' ||
          saved.priorityFilter === 'normal' ||
          saved.priorityFilter === 'high' ||
          saved.priorityFilter === 'critical'
        ) {
          setPriorityFilter(saved.priorityFilter);
        }
        if (typeof saved.cycleFilter === 'string') setCycleFilter(saved.cycleFilter);
        if (typeof saved.sprintFilter === 'string') setSprintFilter(saved.sprintFilter);
        if (typeof saved.onlyMine === 'boolean') setOnlyMine(saved.onlyMine);
        if (typeof saved.onlyTodo === 'boolean') setOnlyTodo(saved.onlyTodo);
        if (typeof saved.onlyRisk === 'boolean') setOnlyRisk(saved.onlyRisk);
      }
    } catch {
      // ignore localStorage errors
    } finally {
      setFiltersLoaded(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!filtersLoaded) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          viewMode,
          expandedWidth,
          roleFilter,
          priorityFilter,
          cycleFilter,
          sprintFilter,
          onlyMine,
          onlyTodo,
          onlyRisk,
        })
      );
    } catch {
      // ignore localStorage errors
    }
  }, [
    filtersLoaded,
    storageKey,
    viewMode,
    expandedWidth,
    roleFilter,
    priorityFilter,
    cycleFilter,
    sprintFilter,
    onlyMine,
    onlyTodo,
    onlyRisk,
  ]);

  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [sheetImportText, setSheetImportText] = useState('');
  const [sheetImporting, setSheetImporting] = useState(false);

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roleTag, setRoleTag] = useState<GameRole>(GAME_ROLES[0]);
  const [estimatedHours, setEstimatedHours] = useState('2–3h');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [cycle, setCycle] = useState('Cykl #1');
  const [sprint, setSprint] = useState('');
  const [prUrl, setPrUrl] = useState('');
  const [assigneeIdForm, setAssigneeIdForm] = useState('');
  const [allowMultipleForm, setAllowMultipleForm] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const [blockedByForm, setBlockedByForm] = useState<string[]>([]);
  const [targetFilesInput, setTargetFilesInput] = useState('');
  const [initialColId, setInitialColId] = useState('todo');

  const [progressTask, setProgressTask] = useState<TaskItem | null>(null);
  const [progressNote, setProgressNote] = useState('');
  const [releaseTask, setReleaseTask] = useState<TaskItem | null>(null);
  const [releaseNote, setReleaseNote] = useState('');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<unknown> | unknown;
  } | null>(null);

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

  const activeFileLocks = useMemo(
    () => getActiveFileLocks(projectTasks, doneColumnIds, userMap),
    [projectTasks, doneColumnIds, userMap]
  );

  const formLiveFileConflicts = useMemo(() => {
    const parsed = parseTargetFilesInput(targetFilesInput);
    if (parsed.length === 0) return [];
    return getFileConflictsForTask(
      { id: editingTaskId || '__new__', targetFiles: parsed },
      projectTasks,
      doneColumnIds,
      userMap
    );
  }, [targetFilesInput, editingTaskId, projectTasks, doneColumnIds, userMap]);

  const availableCycles = useMemo(() => {
    const set = new Set<string>();
    for (const t of projectTasks) {
      if (t.cycle?.trim()) set.add(t.cycle.trim());
    }
    return Array.from(set).sort();
  }, [projectTasks]);

  const availableSprints = useMemo(() => {
    const set = new Set<string>();
    for (const t of projectTasks) {
      if (t.sprint?.trim()) set.add(t.sprint.trim());
    }
    return Array.from(set).sort();
  }, [projectTasks]);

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
          assigneeName.includes(q) ||
          (task.cycle ?? '').toLowerCase().includes(q) ||
          (task.sprint ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (roleFilter !== 'ALL' && task.roleTag !== roleFilter) return false;
      if (priorityFilter !== 'ALL' && (task.priority || 'normal') !== priorityFilter) {
        return false;
      }
      if (cycleFilter !== 'ALL' && (task.cycle || '') !== cycleFilter) return false;
      if (sprintFilter !== 'ALL' && (task.sprint || '') !== sprintFilter) return false;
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
    cycleFilter,
    sprintFilter,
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

  const openCreateModal = () => {
    setEditingTaskId(null);
    setTitle('');
    setDescription('');
    setRoleTag(GAME_ROLES[0]);
    setEstimatedHours('2–3h');
    setDueDate('');
    setPriority('normal');
    setCycle('Cykl #1');
    setSprint('');
    setPrUrl('');
    setAssigneeIdForm('');
    setAllowMultipleForm(false);
    setBlockedByForm([]);
    setTargetFilesInput('');
    const defaultColId =
      columns.find((c) => c.isDefault)?.id ??
      columns.find((c) => c.id === 'todo')?.id ??
      columns.find((c) => c.kind === 'todo')?.id ??
      columns[0]?.id ??
      'todo';
    setInitialColId(defaultColId);
    setNewTaskOpen(true);
  };

  const openQuickEditModal = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description);
    setRoleTag(task.roleTag);
    setEstimatedHours(task.estimatedHours || '2–3h');
    setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '');
    setPriority(task.priority || 'normal');
    setCycle(task.cycle || '');
    setSprint(task.sprint || '');
    setPrUrl(task.prUrl || '');
    setAssigneeIdForm(task.assigneeId || '');
    setAllowMultipleForm(Boolean(task.allowMultipleAssignees));
    setBlockedByForm(Array.isArray(task.blockedBy) ? task.blockedBy : []);
    setTargetFilesInput(Array.isArray(task.targetFiles) ? task.targetFiles.join('\n') : '');
    setInitialColId(task.status);
    setNewTaskOpen(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const safePr = sanitizeSafeUrl(prUrl);
    const parsedFiles = parseTargetFilesInput(targetFilesInput);

    if (editingTaskId) {
      const cleanBlockedBy = blockedByForm.filter(
        (id) => id !== editingTaskId && !wouldCreateCycle(editingTaskId, id, projectTasks)
      );
      const prevTask = projectTasks.find((t) => t.id === editingTaskId);
      const nextAssignee = isPmOrAdmin ? assigneeIdForm || null : prevTask?.assigneeId ?? null;
      const assigneeChanged = isPmOrAdmin && prevTask && (prevTask.assigneeId ?? null) !== nextAssignee;
      const prevOwnerName = prevTask?.assigneeId
        ? userMap.get(prevTask.assigneeId)?.displayName || 'Wykonawca'
        : null;
      const nextOwnerName = nextAssignee
        ? userMap.get(nextAssignee)?.displayName || 'Wykonawca'
        : null;

      const ok = await editTask(editingTaskId, {
        title: title.trim(),
        description: description.trim(),
        roleTag,
        estimatedHours: estimatedHours.trim() || '2–4h',
        status: initialColId || 'todo',
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        priority,
        cycle: cycle.trim(),
        sprint: sprint.trim(),
        prUrl: safePr ?? '',
        allowMultipleAssignees: allowMultipleForm,
        blockedBy: cleanBlockedBy,
        targetFiles: parsedFiles,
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
        setEditingTaskId(null);
        setNewTaskOpen(false);
      }
      return;
    }

    const ok = await addTask({
      id: `task-${Date.now().toString(36)}`,
      projectId: project.id,
      title: title.trim(),
      description: description.trim(),
      roleTag,
      estimatedHours: estimatedHours.trim() || '2–4h',
      status: initialColId || 'todo',
      assigneeId: isPmOrAdmin && assigneeIdForm ? assigneeIdForm : null,
      allowMultipleAssignees: allowMultipleForm,
      coAssigneeIds: [],
      claimedAt: isPmOrAdmin && assigneeIdForm ? new Date().toISOString() : null,
      lastUpdateAt: isPmOrAdmin && assigneeIdForm ? new Date().toISOString() : null,
      lastNote: '',
      ...(dueDate ? { dueDate: new Date(dueDate).toISOString() } : {}),
      priority,
      ...(cycle.trim() ? { cycle: cycle.trim() } : {}),
      ...(sprint.trim() ? { sprint: sprint.trim() } : {}),
      ...(safePr ? { prUrl: safePr } : {}),
      ...(blockedByForm.length > 0 ? { blockedBy: blockedByForm } : {}),
      ...(parsedFiles.length > 0 ? { targetFiles: parsedFiles } : {}),
      comments: [],
      createdBy: user?.uid || 'admin',
      createdAt: new Date().toISOString(),
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setDueDate('');
      setPriority('normal');
      setSprint('');
      setPrUrl('');
      setAssigneeIdForm('');
      setBlockedByForm([]);
      setTargetFilesInput('');
      setNewTaskOpen(false);
    }
  };

  const handleCopyTsvForSheets = async () => {
    try {
      const tsv = serializeTasksToDelimited(projectTasks, users, '\t');
      await navigator.clipboard.writeText(tsv);
      showToast(
        'Skopiowano tablicę dla Google Sheets',
        'success',
        'Otwórz Google Sheets i wklej (Ctrl+V).'
      );
    } catch {
      showToast('Nie udało się skopiować do schowka', 'error');
    }
  };

  const handleSheetImport = async () => {
    const validStatuses = new Set(columns.map((c) => c.id));
    const parsed = parseTasksFromSheetText(
      sheetImportText,
      users,
      validStatuses,
      columns[0]?.id || 'todo'
    );
    if (parsed.length === 0) {
      showToast('Nie znaleziono poprawnych wierszy do importu', 'warning');
      return;
    }

    setSheetImporting(true);
    let createdCount = 0;
    let updatedCount = 0;
    const existingIds = new Set(projectTasks.map((t) => t.id));

    for (const row of parsed) {
      if (row.id && existingIds.has(row.id)) {
        const ok = await editTask(row.id, {
          title: row.title,
          description: row.description,
          roleTag: row.roleTag,
          estimatedHours: row.estimatedHours,
          status: row.status,
          priority: row.priority,
          cycle: row.cycle ?? '',
          sprint: row.sprint ?? '',
          dueDate: row.dueDate ?? null,
          ...(isAdmin && row.assigneeId !== undefined ? { assigneeId: row.assigneeId } : {}),
          ...(row.prUrl !== undefined ? { prUrl: sanitizeSafeUrl(row.prUrl) ?? '' } : {}),
        });
        if (ok) updatedCount += 1;
      } else {
        const newId = row.id || `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
        const ok = await addTask({
          id: newId,
          projectId: project.id,
          title: row.title,
          description: row.description,
          roleTag: row.roleTag,
          estimatedHours: row.estimatedHours,
          status: row.status,
          assigneeId: isAdmin && row.assigneeId ? row.assigneeId : null,
          claimedAt: null,
          lastUpdateAt: null,
          lastNote: '',
          dueDate: row.dueDate ?? null,
          priority: row.priority,
          ...(row.cycle ? { cycle: row.cycle } : {}),
          ...(row.sprint ? { sprint: row.sprint } : {}),
          ...(row.prUrl ? { prUrl: sanitizeSafeUrl(row.prUrl) ?? '' } : {}),
          comments: [],
          createdBy: user?.uid || 'admin',
          createdAt: new Date().toISOString(),
        });
        if (ok) createdCount += 1;
      }
    }

    setSheetImporting(false);
    setSheetImportText('');
    setSheetModalOpen(false);
    showToast(
      'Import zakończony',
      'success',
      `Dodano: ${createdCount} • Zaktualizowano: ${updatedCount}`
    );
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
    setCycleFilter('ALL');
    setSprintFilter('ALL');
    setOnlyMine(false);
    setOnlyTodo(false);
    setOnlyRisk(false);
  };

  return (
    <section
      className={`space-y-4 ${
        expandedWidth
          ? 'lg:relative lg:left-1/2 lg:w-[calc(100vw-3rem)] lg:-translate-x-1/2'
          : ''
      }`}
    >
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
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'tree'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Drzewko
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandedWidth((v) => !v)}
            className="hidden lg:inline-flex"
            title="Rozciągnij tablicę na pełną szerokość ekranu"
          >
            {expandedWidth ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Normalna szerokość
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Pełna szerokość
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setSheetModalOpen(true)}
            title="Eksport lub import zadań do Google Sheets / CSV"
          >
            <Sheet className="h-3.5 w-3.5" />
            Google Sheets
          </Button>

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
                onClick={openCreateModal}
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
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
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

          <select
            value={cycleFilter}
            onChange={(e) => setCycleFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          >
            <option value="ALL">Wszystkie cykle</option>
            {availableCycles.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sprintFilter}
            onChange={(e) => setSprintFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          >
            <option value="ALL">Wszystkie sprinty</option>
            {availableSprints.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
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

      {/* Kompaktowy pasek plików w użyciu (widoczny na Tablicy i Liście) */}
      {viewMode !== 'tree' && activeFileLocks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#111622] px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
            <FileCode2 className="h-3.5 w-3.5" />
            Pliki w użyciu:
          </span>
          {activeFileLocks.slice(0, 8).map((lock) => (
            <button
              key={lock.normalized}
              type="button"
              onClick={() => setSelectedTaskId(lock.holders[0].taskId)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                lock.hasConflict
                  ? 'border-red-500/60 bg-red-500/15 text-red-200 hover:bg-red-500/25'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
              }`}
              title={lock.holders
                .map((h) => `${h.assigneeName}: ${h.taskTitle}`)
                .join('\n')}
            >
              {lock.hasConflict && <AlertTriangle className="h-3 w-3 text-red-400" />}
              {lock.displayName}
              <span className="opacity-75">({lock.holders.map((h) => h.assigneeName).join(', ')})</span>
            </button>
          ))}
          {activeFileLocks.length > 8 && (
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className="font-mono text-[10px] text-sky-300 hover:underline"
            >
              +{activeFileLocks.length - 8} więcej →
            </button>
          )}
        </div>
      )}

      {/* Widok Drzewka Zależności (DAG) */}
      {viewMode === 'tree' ? (
        <TaskDependencyTree
          allProjectTasks={projectTasks}
          filteredTasks={filteredTasks}
          doneColumnIds={doneColumnIds}
          activeColumnIds={activeColumnIds}
          userMap={userMap}
          isPmOrAdmin={isPmOrAdmin}
          onSelectTask={(id) => setSelectedTaskId(id)}
          onQuickEditTask={openQuickEditModal}
          onUpdateDependencies={(taskId, nextBlockedBy) =>
            editTask(taskId, { blockedBy: nextBlockedBy })
          }
        />
      ) : viewMode === 'kanban' ? (
        <div
          className={
            expandedWidth
              ? 'grid gap-4 pb-3'
              : columns.length <= 3
              ? 'grid gap-5 lg:grid-cols-3'
              : 'flex gap-5 overflow-x-auto pb-3'
          }
          style={
            expandedWidth
              ? {
                  gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, minmax(240px, 1fr))`,
                }
              : undefined
          }
        >
          {columns.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const accent = COLUMN_ACCENT_CLASSES[col.color] ?? COLUMN_ACCENT_CLASSES.sky;

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  if (!draggedTaskId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverColId !== col.id) setDragOverColId(col.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    if (dragOverColId === col.id) setDragOverColId(null);
                  }
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  setDragOverColId(null);
                  setDraggedTaskId(null);
                  if (!taskId) return;
                  const draggedTask = projectTasks.find((t) => t.id === taskId);
                  if (!draggedTask || draggedTask.status === col.id) return;
                  await moveTaskStatus(
                    draggedTask.id,
                    col.id,
                    undefined,
                    col.kind === 'in_progress'
                  );
                }}
                className={`flex flex-col rounded-xl border p-4 transition-all duration-200 ${
                  dragOverColId === col.id
                    ? 'scale-[1.01] border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.08)] ring-2 ring-[rgb(var(--cl-accent-rgb)/0.45)]'
                    : 'border-slate-800 bg-[#0d121c]'
                } ${
                  !expandedWidth && columns.length > 3 ? 'min-w-[300px] flex-1' : 'min-w-0'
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
                      const depState = getTaskDependencyState(
                        task,
                        projectTasks,
                        doneColumnIds
                      );
                      const fileConflicts = getFileConflictsForTask(
                        task,
                        projectTasks,
                        doneColumnIds,
                        userMap
                      );

                      const canDrag = isOwner || isPmOrAdmin;
                      const isDragging = draggedTaskId === task.id;
                      const coAssigneeIds = Array.isArray(task.coAssigneeIds)
                        ? task.coAssigneeIds
                        : [];
                      const isCoAssignee = Boolean(user && coAssigneeIds.includes(user.uid));

                      return (
                        <Card
                          key={task.id}
                          draggable={canDrag}
                          onDragStart={(e) => {
                            if (!canDrag) return;
                            setDraggedTaskId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColId(null);
                          }}
                          onClick={() => setSelectedTaskId(task.id)}
                          className={`cursor-pointer space-y-3 p-4 transition-all duration-200 hover:border-slate-500/70 ${
                            isDragging
                              ? 'scale-[0.97] rotate-1 border-[var(--cl-accent)] opacity-50 ring-2 ring-[rgb(var(--cl-accent-rgb)/0.4)]'
                              : ''
                          } ${
                            canDrag ? 'active:cursor-grabbing' : ''
                          } ${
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
                            </div>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                              <Clock
                                className="h-3 w-3"
                                style={{ color: 'var(--cl-accent)' }}
                              />
                              {task.estimatedHours}
                            </span>
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTaskId(task.id)}
                              className="block min-w-0 flex-1 text-left group"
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
                            <Link
                              href={`/projekty/${project.slug}/zadania/${task.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title="Otwórz zadanie w nowej karcie"
                              className="mt-0.5 shrink-0 rounded p-1 text-slate-500 transition-colors hover:bg-slate-800 hover:text-sky-300"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          {(due.level !== 'none' ||
                            commentCount > 0 ||
                            assetCount > 0 ||
                            depState.isLocked ||
                            (task.targetFiles && task.targetFiles.length > 0)) && (
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                              {depState.isLocked && (
                                <span
                                  className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-amber-200"
                                  title={`Wymaga najpierw: ${depState.unresolvedBlockers
                                    .map((b) => b.title)
                                    .join(', ')}`}
                                >
                                  <Lock className="h-3 w-3" />
                                  Czeka na {depState.unresolvedBlockers.length} zad.
                                </span>
                              )}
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
                              {task.targetFiles?.slice(0, 2).map((file) => {
                                const hasConflict = fileConflicts.some(
                                  (c) => c.file.toLowerCase() === file.toLowerCase()
                                );
                                return (
                                  <span
                                    key={file}
                                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${
                                      hasConflict
                                        ? 'border border-red-500/50 bg-red-500/15 text-red-200'
                                        : 'bg-slate-800/90 text-slate-300'
                                    }`}
                                    title={
                                      hasConflict
                                        ? `Konflikt! Ten plik jest w użyciu w innym aktywnym zadaniu.`
                                        : `Plik roboczy: ${file}`
                                    }
                                  >
                                    {hasConflict ? (
                                      <AlertTriangle className="h-2.5 w-2.5 text-red-400" />
                                    ) : (
                                      <FileCode2 className="h-2.5 w-2.5 text-slate-400" />
                                    )}
                                    {file}
                                  </span>
                                );
                              })}
                              {task.targetFiles && task.targetFiles.length > 2 && (
                                <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-slate-400">
                                  +{task.targetFiles.length - 2} plików
                                </span>
                              )}
                            </div>
                          )}

                          {fileConflicts.length > 0 && (
                            <div className="flex items-start gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-200">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                              <span>
                                <strong>Uwaga: konflikt pliku!</strong>{' '}
                                {fileConflicts[0].file} jest używany przez{' '}
                                <strong>{fileConflicts[0].assigneeName}</strong>.
                              </span>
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

                          {(assignee || coAssigneeIds.length > 0 || task.allowMultipleAssignees) && (
                            <div className="space-y-1.5">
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
                              {task.allowMultipleAssignees && (
                                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2 py-1 text-[10px] text-purple-200">
                                  <span className="font-mono font-bold">
                                    Grupowe ({(assignee ? 1 : 0) + coAssigneeIds.length})
                                  </span>
                                  {coAssigneeIds.slice(0, 4).map((uid) => {
                                    const p = userMap.get(uid);
                                    return (
                                      <span
                                        key={uid}
                                        className="rounded bg-black/30 px-1.5 py-0.5 text-slate-200"
                                      >
                                        {p?.displayName ?? 'Twórca'}
                                      </span>
                                    );
                                  })}
                                  {coAssigneeIds.length > 4 && (
                                    <span>+{coAssigneeIds.length - 4}</span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          <div
                            className="flex flex-wrap items-center gap-1.5 pt-1"
                            onClick={(e) => e.stopPropagation()}
                          >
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
                                  depState.isLocked ? (
                                    <div className="w-full space-y-1.5">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="w-full cursor-not-allowed opacity-70"
                                        title={`Najpierw ukończ: ${depState.unresolvedBlockers
                                          .map((b) => b.title)
                                          .join(', ')}`}
                                      >
                                        <Lock className="h-3.5 w-3.5 text-amber-400" />
                                        Zablokowane przez {depState.unresolvedBlockers.length} zad.
                                      </Button>
                                      <p className="text-[10px] text-amber-300/90">
                                        Najpierw: <strong>{depState.unresolvedBlockers[0].title}</strong>
                                        {depState.unresolvedBlockers.length > 1
                                          ? ` (+${depState.unresolvedBlockers.length - 1})`
                                          : ''}
                                      </p>
                                    </div>
                                  ) : (
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      className="w-full"
                                      onClick={() => claimTaskItem(task.id, user.uid)}
                                    >
                                      <Hand className="h-3.5 w-3.5" />
                                      Biorę to zadanie
                                    </Button>
                                  )
                                ) : (
                                  <span className="text-[11px] text-slate-500">
                                    Dołącz do projektu powyżej, aby przejąć.
                                  </span>
                                )}
                              </>
                            )}

                            {task.allowMultipleAssignees &&
                              user &&
                              !isOwner &&
                              (isProjectMember || isPmOrAdmin) &&
                              !doneColumnIds.has(task.status) && (
                                <Button
                                  variant={isCoAssignee ? 'ghost' : 'outline'}
                                  size="sm"
                                  className="w-full"
                                  onClick={async () => {
                                    const next = isCoAssignee
                                      ? coAssigneeIds.filter((id) => id !== user.uid)
                                      : [...coAssigneeIds, user.uid];
                                    const ok = await editTask(task.id, { coAssigneeIds: next });
                                    if (ok) {
                                      showToast(
                                        isCoAssignee
                                          ? 'Wypisano z zadania grupowego'
                                          : 'Dopisałeś się do zadania grupowego!',
                                        'info'
                                      );
                                    }
                                  }}
                                >
                                  {isCoAssignee ? 'Wypisz się ze wsparcia' : '+ Dopisz się do zadania'}
                                </Button>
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
                                      setConfirmState({
                                        title: 'Zwolnić zadanie (Force Unlock)?',
                                        description: `Czy na pewno chcesz zwolnić zadanie „${task.title}” z powrotem do puli DO WZIĘCIA?`,
                                        confirmLabel: 'Force Unlock',
                                        variant: 'danger',
                                        action: () =>
                                          releaseTaskToPool(
                                            task.id,
                                            'Force Unlock (Anti-Blocker >48–72h) przez Admina.'
                                          ),
                                      })
                                    }
                                  >
                                    <Unlock className="h-3.5 w-3.5" />
                                    Unlock
                                  </Button>
                                )}
                              </>
                            )}

                            {isPmOrAdmin && (
                              <div className="ml-auto flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openQuickEditModal(task)}
                                  title="Szybka edycja zadania"
                                  className="text-slate-400 hover:text-sky-300"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setConfirmState({
                                      title: 'Usunąć zadanie?',
                                      description: `Czy na pewno chcesz trwale usunąć zadanie „${task.title}”?`,
                                      confirmLabel: 'Usuń zadanie',
                                      variant: 'danger',
                                      action: () => removeTask(task.id),
                                    })
                                  }
                                  title="Usuń zadanie"
                                  className="text-slate-500 hover:text-red-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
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
        projectTasks={projectTasks}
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
        onSelectTask={(id) => setSelectedTaskId(id)}
        onClose={() => setSelectedTaskId(null)}
      />

      {/* Modal dodawania / szybkiej edycji zadania */}
      <Modal
        open={newTaskOpen}
        onClose={() => {
          setNewTaskOpen(false);
          setEditingTaskId(null);
        }}
        closeOnBackdrop={false}
        title={editingTaskId ? 'Szybka edycja zadania' : 'Nowe zadanie'}
        subtitle="Edytor Markdown, rola, priorytet, cykl/sprint oraz przypisanie wykonawcy."
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Tytuł zadania *
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Prosty licznik amunicji na HUD"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Opis / kryteria ukończenia (Markdown)
            </label>
            <MarkdownEditor value={description} onChange={setDescription} rows={5} />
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
                Kolumna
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
                maxLength={30}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="np. 2–4h"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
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
                Cykl
              </label>
              <input
                type="text"
                maxLength={40}
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                placeholder="np. Cykl #1"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Sprint
              </label>
              <input
                type="text"
                maxLength={40}
                value={sprint}
                onChange={(e) => setSprint(e.target.value)}
                placeholder="np. Sprint 1"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
              />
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
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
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
            {isPmOrAdmin && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Wykonawca (PM / Admin — zmiana ownera)
                </label>
                <select
                  value={assigneeIdForm}
                  onChange={(e) => setAssigneeIdForm(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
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
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-2 text-xs text-purple-100">
            <input
              type="checkbox"
              checked={allowMultipleForm}
              onChange={(e) => setAllowMultipleForm(e.target.checked)}
              className="h-4 w-4 rounded accent-purple-400"
            />
            <span>
              <strong>Zadanie grupowe</strong> — pozwól wielu osobom dopisywać się do tego zadania (np. propsy, assety, dźwięki).
            </span>
          </label>

          {/* Pliki robocze / Soft lock & Zależności (drzewko) */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <FileCode2 className="h-3.5 w-3.5 text-amber-400" />
                Pliki / Blueprinty (nie ruszać równolegle)
              </label>
              <textarea
                rows={3}
                value={targetFilesInput}
                onChange={(e) => setTargetFilesInput(e.target.value)}
                placeholder={'BP_PlayerCharacter\nM_Door.uasset\nL_Floor8.umap (po jednym w linii lub po przecinku)'}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-[11px] text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
              {formLiveFileConflicts.length > 0 && (
                <div className="mt-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-200">
                  <strong>Konflikt!</strong>{' '}
                  {formLiveFileConflicts.map((c) => (
                    <span key={`${c.task.id}-${c.file}`} className="block">
                      • <code>{c.file}</code> — używa {c.assigneeName} ({c.task.title})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <GitBranch className="h-3.5 w-3.5 text-purple-400" />
                Zależy od zadań (najpierw muszą być Gotowe)
              </label>
              <TaskDependencyPicker
                currentTaskId={editingTaskId}
                projectTasks={projectTasks}
                columns={columns}
                doneColumnIds={doneColumnIds}
                selectedIds={blockedByForm}
                onChange={setBlockedByForm}
                maxHeightClass="max-h-36"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setNewTaskOpen(false);
                setEditingTaskId(null);
              }}
            >
              Anuluj
            </Button>
            <Button type="submit">
              {editingTaskId ? 'Zapisz zmiany' : 'Dodaj zadanie'}
            </Button>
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

      {/* Modal Google Sheets / CSV Eksport & Import */}
      <Modal
        open={sheetModalOpen}
        onClose={() => setSheetModalOpen(false)}
        title="Eksport / Import Google Sheets (CSV / TSV)"
        subtitle={`Projekt: ${project.title} • ${projectTasks.length} zadań`}
        maxWidth="xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-4">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => downloadTasksCsv(project.slug, projectTasks, users)}
            >
              <Download className="h-4 w-4" />
              Pobierz plik CSV (UTF-8)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyTsvForSheets()}
            >
              <Copy className="h-4 w-4" />
              Kopiuj do wklejenia w Google Sheets (Ctrl+V)
            </Button>
          </div>

          {isPmOrAdmin ? (
            <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-4">
              <p className="text-xs font-semibold text-white">
                Import z Google Sheets / CSV (aktualizuje istniejące po kolumnie <code>id</code> lub dodaje nowe):
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-[#111622] px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500">
                <Upload className="h-3.5 w-3.5 text-sky-400" />
                Wczytaj plik .csv
                <input
                  type="file"
                  accept=".csv,.tsv,text/csv,text/tab-separated-values"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const txt = await f.text();
                    setSheetImportText(txt);
                  }}
                />
              </label>
              <textarea
                rows={6}
                value={sheetImportText}
                onChange={(e) => setSheetImportText(e.target.value)}
                placeholder="Wklej tutaj tabelę skopiowaną z Google Sheets (TSV) albo zawartość pliku CSV..."
                className="w-full rounded-lg border border-slate-700 bg-[#111622] p-3 font-mono text-[11px] text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setSheetModalOpen(false)}>
                  Zamknij
                </Button>
                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  disabled={sheetImporting || !sheetImportText.trim()}
                  onClick={() => void handleSheetImport()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {sheetImporting ? 'Importowanie...' : 'Importuj zadania'}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Import zadań z Google Sheets jest dostępny dla moderatorów i administratorów.
            </p>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
        onConfirm={async () => {
          if (confirmState) await confirmState.action();
        }}
        onClose={() => setConfirmState(null)}
      />
    </section>
  );
}

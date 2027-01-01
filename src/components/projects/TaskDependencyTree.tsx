'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  GitBranch,
  Link2,
  Lock,
  Pencil,
  Plus,
  Unlink,
  X,
} from 'lucide-react';
import {
  ROLE_SHORT_LABELS,
  type TaskItem,
  type UserProfile,
} from '@/types';
import {
  buildDependencyLayers,
  getActiveFileLocks,
  getFileConflictsForTask,
  getTaskDependencyState,
  wouldCreateCycle,
} from '@/lib/taskDependencies';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface TaskDependencyTreeProps {
  allProjectTasks: TaskItem[];
  filteredTasks: TaskItem[];
  doneColumnIds: Set<string>;
  activeColumnIds: Set<string>;
  userMap: Map<string, UserProfile>;
  isPmOrAdmin: boolean;
  onSelectTask: (taskId: string) => void;
  onQuickEditTask: (task: TaskItem) => void;
  onUpdateDependencies: (taskId: string, blockedBy: string[]) => Promise<boolean>;
}

interface EdgeLine {
  id: string;
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  resolved: boolean;
}

export function TaskDependencyTree({
  allProjectTasks,
  filteredTasks,
  doneColumnIds,
  activeColumnIds,
  userMap,
  isPmOrAdmin,
  onSelectTask,
  onQuickEditTask,
  onUpdateDependencies,
}: TaskDependencyTreeProps) {
  const [onlyLinked, setOnlyLinked] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [linkingFromId, setLinkingFromId] = useState<string | null>(null);
  const [savingLink, setSavingLink] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [edges, setEdges] = useState<EdgeLine[]>([]);
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });

  const fileLocks = useMemo(
    () => getActiveFileLocks(allProjectTasks, doneColumnIds, userMap),
    [allProjectTasks, doneColumnIds, userMap]
  );

  const displayedTasks = useMemo(() => {
    if (!onlyLinked) return filteredTasks;
    return filteredTasks.filter((t) => {
      const dep = getTaskDependencyState(t, allProjectTasks, doneColumnIds);
      return dep.blockers.length > 0 || dep.dependents.length > 0;
    });
  }, [filteredTasks, onlyLinked, allProjectTasks, doneColumnIds]);

  const layers = useMemo(() => buildDependencyLayers(displayedTasks), [displayedTasks]);

  const stats = useMemo(() => {
    let lockedCount = 0;
    let readyCount = 0;
    let doneCount = 0;
    let edgeCount = 0;
    for (const t of allProjectTasks) {
      if (doneColumnIds.has(t.status)) {
        doneCount += 1;
      } else {
        const dep = getTaskDependencyState(t, allProjectTasks, doneColumnIds);
        if (dep.isLocked) lockedCount += 1;
        else if (!t.assigneeId) readyCount += 1;
      }
      if (Array.isArray(t.blockedBy)) {
        edgeCount += t.blockedBy.filter((pid) => allProjectTasks.some((x) => x.id === pid)).length;
      }
    }
    return {
      lockedCount,
      readyCount,
      doneCount,
      edgeCount,
      conflictFiles: fileLocks.filter((f) => f.hasConflict).length,
    };
  }, [allProjectTasks, doneColumnIds, fileLocks]);

  // Podświetlany łańcuch przodków i potomków przy najechaniu
  const highlightedSet = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    const taskMap = new Map(allProjectTasks.map((t) => [t.id, t]));

    // Przodkowie (blockers)
    const upStack = [hoveredId];
    while (upStack.length > 0) {
      const cur = upStack.pop()!;
      const t = taskMap.get(cur);
      if (!t?.blockedBy) continue;
      for (const pid of t.blockedBy) {
        if (!set.has(pid)) {
          set.add(pid);
          upStack.push(pid);
        }
      }
    }

    // Potomkowie (dependents)
    const downStack = [hoveredId];
    while (downStack.length > 0) {
      const cur = downStack.pop()!;
      for (const t of allProjectTasks) {
        if (t.blockedBy?.includes(cur) && !set.has(t.id)) {
          set.add(t.id);
          downStack.push(t.id);
        }
      }
    }

    return set;
  }, [hoveredId, allProjectTasks]);

  const recalcEdges = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const scrollLeft = container.scrollLeft;
    const scrollTop = container.scrollTop;

    const nextEdges: EdgeLine[] = [];
    const displayedIds = new Set(displayedTasks.map((t) => t.id));
    const taskMap = new Map(allProjectTasks.map((t) => [t.id, t]));

    for (const task of displayedTasks) {
      if (!Array.isArray(task.blockedBy)) continue;
      const toEl = nodeRefs.current.get(task.id);
      if (!toEl) continue;
      const toRect = toEl.getBoundingClientRect();
      const x2 = toRect.left - cRect.left + scrollLeft;
      const y2 = toRect.top - cRect.top + scrollTop + toRect.height / 2;

      for (const parentId of task.blockedBy) {
        if (!displayedIds.has(parentId)) continue;
        const fromEl = nodeRefs.current.get(parentId);
        if (!fromEl) continue;
        const fromRect = fromEl.getBoundingClientRect();
        const x1 = fromRect.right - cRect.left + scrollLeft;
        const y1 = fromRect.top - cRect.top + scrollTop + fromRect.height / 2;
        const parentTask = taskMap.get(parentId);
        const resolved = parentTask ? doneColumnIds.has(parentTask.status) : false;

        nextEdges.push({
          id: `${parentId}->${task.id}`,
          fromId: parentId,
          toId: task.id,
          x1,
          y1,
          x2,
          y2,
          resolved,
        });
      }
    }

    setSvgSize({ width: container.scrollWidth, height: container.scrollHeight });
    setEdges(nextEdges);
  }, [displayedTasks, allProjectTasks, doneColumnIds]);

  useLayoutEffect(() => {
    recalcEdges();
  }, [recalcEdges, layers]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => recalcEdges());
    ro.observe(container);
    window.addEventListener('resize', recalcEdges);
    const timer = window.setTimeout(recalcEdges, 120);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recalcEdges);
      window.clearTimeout(timer);
    };
  }, [recalcEdges]);

  const handleLinkClick = async (targetTask: TaskItem) => {
    if (!linkingFromId || linkingFromId === targetTask.id) {
      setLinkingFromId(null);
      return;
    }
    if (wouldCreateCycle(targetTask.id, linkingFromId, allProjectTasks)) {
      return;
    }
    const existing = Array.isArray(targetTask.blockedBy) ? targetTask.blockedBy : [];
    const next = existing.includes(linkingFromId)
      ? existing.filter((id) => id !== linkingFromId)
      : [...existing, linkingFromId];
    setSavingLink(true);
    await onUpdateDependencies(targetTask.id, next);
    setSavingLink(false);
    setLinkingFromId(null);
  };

  const linkingFromTask = linkingFromId
    ? allProjectTasks.find((t) => t.id === linkingFromId) ?? null
    : null;

  return (
    <div className="space-y-4">
      {/* Pasek podsumowania drzewka */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111622] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="emerald" mono>
            <CheckCircle2 className="h-3 w-3" />
            Gotowe: {stats.doneCount}
          </Badge>
          <Badge variant="sky" mono>
            Wolne (odblokowane): {stats.readyCount}
          </Badge>
          <Badge variant={stats.lockedCount > 0 ? 'amber' : 'slate'} mono>
            <Lock className="h-3 w-3" />
            Zablokowane: {stats.lockedCount}
          </Badge>
          <Badge variant="purple" mono>
            <GitBranch className="h-3 w-3" />
            Powiązań: {stats.edgeCount}
          </Badge>
          {stats.conflictFiles > 0 && (
            <Badge variant="red" mono>
              <AlertTriangle className="h-3 w-3" />
              Konfliktów plików: {stats.conflictFiles}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={onlyLinked}
              onChange={(e) => setOnlyLinked(e.target.checked)}
              className="rounded border-slate-600 bg-[#111622]"
            />
            Tylko powiązane
          </label>
          {linkingFromTask && (
            <button
              type="button"
              onClick={() => setLinkingFromId(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-purple-500/50 bg-purple-500/15 px-2.5 py-1 text-xs font-medium text-purple-200 hover:bg-purple-500/25"
            >
              <X className="h-3.5 w-3.5" />
              Anuluj łączenie z „{linkingFromTask.title}”
            </button>
          )}
        </div>
      </div>

      {/* Tryb łączenia 1-kliknięciem */}
      {linkingFromTask && (
        <div className="rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-2.5 text-xs text-purple-200">
          Kliknij teraz zadanie, które <strong>wymaga wcześniejszego ukończenia</strong>{' '}
          <span className="font-semibold text-white">„{linkingFromTask.title}”</span> (ponowne kliknięcie usuwa powiązanie).
        </div>
      )}

      {/* Pasek zablokowanych plików / BP w użyciu */}
      {fileLocks.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-[#111622] px-4 py-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-200">
            <FileCode2 className="h-3.5 w-3.5 text-amber-400" />
            Pliki obecnie w użyciu (nie ruszaj równolegle)
          </div>
          <div className="flex flex-wrap gap-2">
            {fileLocks.map((lock) => (
              <button
                key={lock.normalized}
                type="button"
                onClick={() => onSelectTask(lock.holders[0].taskId)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  lock.hasConflict
                    ? 'border-red-500/60 bg-red-500/15 text-red-200 hover:bg-red-500/25'
                    : 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                }`}
                title={lock.holders
                  .map((h) => `${h.assigneeName}: ${h.taskTitle}`)
                  .join('\n')}
              >
                {lock.hasConflict && <AlertTriangle className="h-3 w-3 shrink-0 text-red-400" />}
                <span>{lock.displayName}</span>
                <span className="text-[10px] opacity-80">
                  ({lock.holders.map((h) => h.assigneeName).join(', ')})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Interaktywny graf DAG */}
      {layers.length === 0 ? (
        <Card className="py-12 text-center">
          <GitBranch className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-3 text-sm font-medium text-slate-300">
            {onlyLinked
              ? 'Brak jeszcze powiązanych zadań. Odznacz „Tylko powiązane” i połącz pierwsze zadania.'
              : 'Brak zadań spełniających filtry.'}
          </p>
        </Card>
      ) : (
        <div
          ref={containerRef}
          className="relative overflow-x-auto rounded-2xl border border-slate-800 bg-[#0b0e14] p-6"
        >
          {/* Warstwa SVG z krzywymi połączeń */}
          <svg
            width={Math.max(svgSize.width, 1)}
            height={Math.max(svgSize.height, 1)}
            className="pointer-events-none absolute left-0 top-0 z-0"
          >
            <defs>
              <marker
                id="dep-arrow-resolved"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
              </marker>
              <marker
                id="dep-arrow-blocking"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
              </marker>
            </defs>
            {edges.map((edge) => {
              const dx = Math.max(48, Math.abs(edge.x2 - edge.x1) * 0.45);
              const d = `M ${edge.x1} ${edge.y1} C ${edge.x1 + dx} ${edge.y1}, ${edge.x2 - dx} ${edge.y2}, ${edge.x2} ${edge.y2}`;
              const isHighlighted =
                !highlightedSet ||
                (highlightedSet.has(edge.fromId) && highlightedSet.has(edge.toId));
              return (
                <path
                  key={edge.id}
                  d={d}
                  fill="none"
                  stroke={edge.resolved ? '#34d399' : '#f59e0b'}
                  strokeWidth={isHighlighted ? 2.2 : 1.2}
                  strokeDasharray={edge.resolved ? undefined : '6 4'}
                  opacity={isHighlighted ? 0.9 : 0.16}
                  markerEnd={
                    edge.resolved ? 'url(#dep-arrow-resolved)' : 'url(#dep-arrow-blocking)'
                  }
                />
              );
            })}
          </svg>

          {/* Kolumny poziomów zależności */}
          <div className="relative z-10 flex items-start gap-12">
            {layers.map((layer, layerIndex) => (
              <div key={`layer-${layerIndex}`} className="flex w-[270px] shrink-0 flex-col gap-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {layerIndex === 0 ? 'Start (bez blokad)' : `Etap ${layerIndex + 1}`}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {layer.length}
                  </span>
                </div>

                {layer.map((task) => {
                  const dep = getTaskDependencyState(task, allProjectTasks, doneColumnIds);
                  const isDone = doneColumnIds.has(task.status);
                  const isActive = activeColumnIds.has(task.status);
                  const assignee = task.assigneeId ? userMap.get(task.assigneeId) : undefined;
                  const conflicts = getFileConflictsForTask(
                    task,
                    allProjectTasks,
                    doneColumnIds,
                    userMap
                  );
                  const isDimmed = Boolean(highlightedSet && !highlightedSet.has(task.id));
                  const isLinkingSource = linkingFromId === task.id;
                  const wouldCycle =
                    Boolean(linkingFromId) &&
                    linkingFromId !== task.id &&
                    wouldCreateCycle(task.id, linkingFromId!, allProjectTasks);
                  const alreadyLinked =
                    Boolean(linkingFromId) && Boolean(task.blockedBy?.includes(linkingFromId!));

                  return (
                    <div
                      key={task.id}
                      ref={(el) => {
                        if (el) nodeRefs.current.set(task.id, el);
                        else nodeRefs.current.delete(task.id);
                      }}
                      onMouseEnter={() => setHoveredId(task.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => {
                        if (linkingFromId) {
                          if (!wouldCycle && !savingLink) void handleLinkClick(task);
                        } else {
                          onSelectTask(task.id);
                        }
                      }}
                      className={`group cursor-pointer rounded-xl border p-3.5 transition-all ${
                        isLinkingSource
                          ? 'border-purple-400 bg-purple-500/15 ring-2 ring-purple-500/40'
                          : isDone
                          ? 'border-emerald-500/40 bg-[#111622]'
                          : dep.isLocked
                          ? 'border-amber-500/45 bg-[#15131a]'
                          : isActive
                          ? 'border-sky-500/45 bg-[#111622]'
                          : 'border-slate-700/80 bg-[#111622] hover:border-slate-500'
                      } ${isDimmed ? 'opacity-25' : 'opacity-100'} ${
                        wouldCycle ? 'cursor-not-allowed opacity-40' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={isDone ? 'emerald' : dep.isLocked ? 'amber' : 'sky'} mono>
                            {isDone ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                Gotowe
                              </>
                            ) : dep.isLocked ? (
                              <>
                                <Lock className="h-3 w-3" />
                                Zablokowane ({dep.unresolvedBlockers.length})
                              </>
                            ) : isActive ? (
                              'W toku'
                            ) : (
                              'Wolne'
                            )}
                          </Badge>
                        </div>

                        {isPmOrAdmin && !linkingFromId && (
                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLinkingFromId(task.id);
                              }}
                              title="Połącz zależność z innym zadaniem"
                              className="rounded p-1 text-slate-400 hover:bg-purple-500/20 hover:text-purple-200"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickEditTask(task);
                              }}
                              title="Edytuj zadanie"
                              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <h4 className="mt-2 line-clamp-2 text-sm font-semibold text-white">
                        {task.title}
                      </h4>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
                        <span className="font-mono">{ROLE_SHORT_LABELS[task.roleTag] ?? task.roleTag}</span>
                        <span>{assignee ? assignee.displayName : 'Nieprzypisane'}</span>
                      </div>

                      {/* Pliki / Blueprinty */}
                      {task.targetFiles && task.targetFiles.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {task.targetFiles.slice(0, 3).map((file) => {
                            const hasConflict = conflicts.some(
                              (c) => c.file.toLowerCase() === file.toLowerCase()
                            );
                            return (
                              <span
                                key={file}
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                  hasConflict
                                    ? 'bg-red-500/20 text-red-200'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                <FileCode2 className="h-2.5 w-2.5" />
                                {file}
                              </span>
                            );
                          })}
                          {task.targetFiles.length > 3 && (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                              +{task.targetFiles.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Podpowiedź w trybie łączenia */}
                      {linkingFromId && !isLinkingSource && (
                        <div className="mt-2.5 border-t border-slate-800 pt-2">
                          {wouldCycle ? (
                            <span className="text-[10px] text-red-300">
                              Nie można połączyć (utworzyłoby cykl)
                            </span>
                          ) : alreadyLinked ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                              <Unlink className="h-3 w-3" />
                              Kliknij, aby odłączyć zależność
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] text-purple-300">
                              <Link2 className="h-3 w-3" />
                              Kliknij, aby ustawić jako zależne
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5 bg-emerald-400" />
              Poprzednik ukończony (odblokowane)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-amber-400" />
              Oczekuje na ukończenie poprzednika
            </span>
            {isPmOrAdmin && (
              <span className="ml-auto text-slate-400">
                Wskazówka: kliknij <strong className="text-purple-300">+</strong> na karcie, aby szybko połączyć ją z kolejnym zadaniem.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

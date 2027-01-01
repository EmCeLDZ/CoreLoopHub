'use client';

import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type BoardColumn,
  type TaskItem,
} from '@/types';
import { wouldCreateCycle } from '@/lib/taskDependencies';

interface TaskDependencyPickerProps {
  currentTaskId: string | null;
  projectTasks: TaskItem[];
  columns: BoardColumn[];
  doneColumnIds: Set<string>;
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  maxHeightClass?: string;
}

export function TaskDependencyPicker({
  currentTaskId,
  projectTasks,
  columns,
  doneColumnIds,
  selectedIds,
  onChange,
  maxHeightClass = 'max-h-44',
}: TaskDependencyPickerProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'DONE'>('ALL');

  const colMap = useMemo(
    () => new Map(columns.map((c) => [c.id, c.title])),
    [columns]
  );

  const taskMap = useMemo(
    () => new Map(projectTasks.map((t) => [t.id, t])),
    [projectTasks]
  );

  const availableTasks = useMemo(() => {
    return projectTasks.filter((t) => {
      if (t.id === currentTaskId) return false;
      if (currentTaskId && wouldCreateCycle(currentTaskId, t.id, projectTasks)) {
        return false;
      }
      return true;
    });
  }, [projectTasks, currentTaskId]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableTasks.filter((t) => {
      if (roleFilter !== 'ALL' && t.roleTag !== roleFilter) return false;
      const isDone = doneColumnIds.has(t.status);
      if (statusFilter === 'OPEN' && isDone) return false;
      if (statusFilter === 'DONE' && !isDone) return false;
      if (q) {
        const hit =
          t.title.toLowerCase().includes(q) ||
          (t.sprint ?? '').toLowerCase().includes(q) ||
          (t.cycle ?? '').toLowerCase().includes(q) ||
          (ROLE_SHORT_LABELS[t.roleTag] ?? t.roleTag).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [availableTasks, roleFilter, statusFilter, search, doneColumnIds]);

  const selectedTasks = selectedIds
    .map((id) => taskMap.get(id))
    .filter((t): t is TaskItem => Boolean(t));

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="space-y-2 rounded-lg border border-slate-700 bg-[#0b0e14] p-2">
      {/* Wybrane już zależności (widoczne zawsze nad filtrami) */}
      {selectedTasks.length > 0 && (
        <div className="flex flex-wrap gap-1 border-b border-slate-800 pb-2">
          {selectedTasks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggle(t.id)}
              className="inline-flex max-w-full items-center gap-1 rounded border border-purple-500/45 bg-purple-500/15 px-1.5 py-0.5 text-[10px] text-purple-100 hover:bg-purple-500/25"
              title="Kliknij, aby usunąć zależność"
            >
              <span className="truncate">{t.title}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Szukaj + filtry */}
      <div className="grid gap-1.5 sm:grid-cols-3">
        <div className="relative sm:col-span-1">
          <Search className="absolute left-2 top-2 h-3 w-3 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Szukaj..."
            className="w-full rounded border border-slate-700 bg-[#111622] py-1 pl-6 pr-2 text-[11px] text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded border border-slate-700 bg-[#111622] px-1.5 py-1 text-[11px] text-white focus:border-[var(--cl-accent)] focus:outline-none"
        >
          <option value="ALL">Wszystkie role</option>
          {GAME_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_SHORT_LABELS[r] ?? r}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'OPEN' | 'DONE')}
          className="rounded border border-slate-700 bg-[#111622] px-1.5 py-1 text-[11px] text-white focus:border-[var(--cl-accent)] focus:outline-none"
        >
          <option value="ALL">Każdy status</option>
          <option value="OPEN">Nieukończone</option>
          <option value="DONE">Gotowe</option>
        </select>
      </div>

      {/* Lista zadań */}
      <div className={`${maxHeightClass} space-y-1 overflow-y-auto pr-0.5`}>
        {filteredTasks.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-slate-500">
            Brak zadań pasujących do filtra.
          </p>
        ) : (
          filteredTasks.map((t) => {
            const checked = selectedIds.includes(t.id);
            const isDone = doneColumnIds.has(t.status);
            const colTitle = colMap.get(t.status) ?? t.status;
            return (
              <label
                key={t.id}
                className={`flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-[11px] transition-colors ${
                  checked
                    ? 'bg-purple-500/15 text-white'
                    : 'text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(t.id)}
                  className="shrink-0 rounded border-slate-600 bg-[#111622]"
                />
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
                <span className="hidden shrink-0 rounded bg-slate-800 px-1 py-0.5 font-mono text-[9px] text-sky-300 sm:inline">
                  {ROLE_SHORT_LABELS[t.roleTag] ?? t.roleTag}
                </span>
                <span
                  className={`shrink-0 rounded px-1 py-0.5 font-mono text-[9px] ${
                    isDone
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {colTitle}
                </span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

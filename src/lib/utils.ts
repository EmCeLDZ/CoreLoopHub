import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DEFAULT_BOARD_COLUMNS, type BoardColumn, type TaskItem } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDatePL(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimePL(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeHoursPL(isoDate: string | null | undefined): string {
  if (!isoDate) return 'brak danych';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'brak danych';
  const diffMs = Date.now() - date.getTime();
  const hours = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  if (hours < 1) return 'przed chwilą';
  if (hours < 24) return `${hours}h temu`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h temu` : `${days}d temu`;
}

export interface TaskBlockerState {
  hoursSinceUpdate: number;
  level: 'ok' | 'warning_48h' | 'blocked_72h';
}

export function getProjectColumns(project?: {
  boardColumns?: BoardColumn[];
}): BoardColumn[] {
  if (project?.boardColumns && project.boardColumns.length > 0) {
    return project.boardColumns;
  }
  return DEFAULT_BOARD_COLUMNS;
}

export function getTaskBlockerState(
  task: TaskItem,
  activeColumnIds?: Set<string>
): TaskBlockerState {
  const isActive = activeColumnIds
    ? activeColumnIds.has(task.status)
    : task.status === 'in_progress';
  if (!isActive) {
    return { hoursSinceUpdate: 0, level: 'ok' };
  }
  const refDate = task.lastUpdateAt || task.claimedAt;
  if (!refDate) {
    return { hoursSinceUpdate: 0, level: 'ok' };
  }
  const ts = new Date(refDate).getTime();
  if (Number.isNaN(ts)) {
    return { hoursSinceUpdate: 0, level: 'ok' };
  }
  const hoursSinceUpdate = Math.max(0, Math.floor((Date.now() - ts) / (1000 * 60 * 60)));
  if (hoursSinceUpdate >= 72) {
    return { hoursSinceUpdate, level: 'blocked_72h' };
  }
  if (hoursSinceUpdate >= 48) {
    return { hoursSinceUpdate, level: 'warning_48h' };
  }
  return { hoursSinceUpdate, level: 'ok' };
}

export interface DueDateState {
  label: string;
  level: 'none' | 'ok' | 'soon' | 'overdue';
}

export function getDueDateState(
  dueDate?: string | null,
  isDone = false
): DueDateState {
  if (!dueDate) return { label: '', level: 'none' };
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime())) return { label: '', level: 'none' };
  const label = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: 'short',
  }).format(date);
  if (isDone) return { label, level: 'ok' };

  const endOfDueDay = new Date(date);
  endOfDueDay.setHours(23, 59, 59, 999);
  const diffMs = endOfDueDay.getTime() - Date.now();
  if (diffMs < 0) return { label: `Po terminie (${label})`, level: 'overdue' };
  if (diffMs <= 24 * 60 * 60 * 1000) return { label: `Pilne (${label})`, level: 'soon' };
  return { label, level: 'ok' };
}

export function slugify(text: string): string {
  const map: Record<string, string> = {
    ą: 'a',
    ć: 'c',
    ę: 'e',
    ł: 'l',
    ń: 'n',
    ó: 'o',
    ś: 's',
    ź: 'z',
    ż: 'z',
  };
  return text
    .toLowerCase()
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isPollExpired(expiresAt: string, isClosed: boolean): boolean {
  if (isClosed) return true;
  const ts = new Date(expiresAt).getTime();
  return !Number.isNaN(ts) && ts < Date.now();
}

export function sanitizeSafeUrl(
  rawUrl?: string,
  allowPresetSvgData = false
): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (allowPresetSvgData && trimmed.startsWith('data:image/svg+xml;utf8,')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function formatBytesPL(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${idx === 0 ? value : value.toFixed(1)} ${units[idx]}`;
}

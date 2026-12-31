import {
  normalizeGameRole,
  type TaskItem,
  type TaskPriority,
  type UserProfile,
} from '@/types';

const SHEET_HEADERS = [
  'id',
  'title',
  'description',
  'roleTag',
  'estimatedHours',
  'status',
  'priority',
  'cycle',
  'sprint',
  'dueDate',
  'assignee',
  'prUrl',
] as const;

function escapeCell(value: string, delimiter: ',' | '\t'): string {
  const s = value ?? '';
  if (delimiter === '\t') {
    return s.replace(/\r?\n/g, '\\n').replace(/\t/g, ' ');
  }
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function serializeTasksToDelimited(
  tasks: TaskItem[],
  users: UserProfile[],
  delimiter: ',' | '\t'
): string {
  const userMap = new Map(users.map((u) => [u.uid, u]));
  const lines: string[] = [SHEET_HEADERS.join(delimiter)];

  for (const t of tasks) {
    const assigneeLabel = t.assigneeId
      ? userMap.get(t.assigneeId)?.displayName || t.assigneeId
      : '';
    const row = [
      t.id,
      t.title,
      t.description,
      t.roleTag,
      t.estimatedHours,
      t.status,
      t.priority || 'normal',
      t.cycle || '',
      t.sprint || '',
      t.dueDate ? t.dueDate.slice(0, 10) : '',
      assigneeLabel,
      t.prUrl || '',
    ];
    lines.push(row.map((cell) => escapeCell(cell, delimiter)).join(delimiter));
  }

  return lines.join('\n');
}

export function downloadTasksCsv(
  projectSlug: string,
  tasks: TaskItem[],
  users: UserProfile[]
): void {
  const csv = '\uFEFF' + serializeTasksToDelimited(tasks, users, ',');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kanban-${projectSlug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseCsvRow(line: string, delimiter: ',' | '\t'): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((cell) => cell.replace(/\\n/g, '\n'));
  }
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export interface ParsedSheetTask {
  id?: string;
  title: string;
  description: string;
  roleTag: ReturnType<typeof normalizeGameRole>;
  estimatedHours: string;
  status: string;
  priority: TaskPriority;
  cycle?: string;
  sprint?: string;
  dueDate?: string | null;
  assigneeId?: string | null;
  prUrl?: string;
}

const VALID_PRIORITIES = new Set<TaskPriority>(['low', 'normal', 'high', 'critical']);

export function parseTasksFromSheetText(
  rawText: string,
  users: UserProfile[],
  validStatuses: Set<string>,
  defaultStatus: string
): ParsedSheetTask[] {
  const clean = rawText.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const delimiter: ',' | '\t' = firstLine.includes('\t') ? '\t' : ',';

  // Obsługa wieloliniowych pól CSV w cudzysłowie
  const rows: string[] = [];
  if (delimiter === '\t') {
    rows.push(...clean.split(/\r?\n/));
  } else {
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
        cur += ch;
      } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
        if (ch === '\r' && clean[i + 1] === '\n') i += 1;
        if (cur.trim()) rows.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) rows.push(cur);
  }

  if (rows.length === 0) return [];

  const headerCells = parseCsvRow(rows[0], delimiter).map((h) => h.trim().toLowerCase());
  const hasHeader = headerCells.includes('title') || headerCells.includes('tytul') || headerCells.includes('tytuł');

  const colIdx = (names: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const found = headerCells.findIndex((h) => names.includes(h));
    return found;
  };

  const iId = colIdx(['id'], 0);
  const iTitle = colIdx(['title', 'tytul', 'tytuł', 'zadanie'], 1);
  const iDesc = colIdx(['description', 'opis'], 2);
  const iRole = colIdx(['roletag', 'role', 'rola', 'kategoria'], 3);
  const iEst = colIdx(['estimatedhours', 'czas', 'est', 'hours'], 4);
  const iStatus = colIdx(['status', 'kolumna', 'column'], 5);
  const iPrio = colIdx(['priority', 'priorytet'], 6);
  const iCycle = colIdx(['cycle', 'cykl'], 7);
  const iSprint = colIdx(['sprint'], 8);
  const iDue = colIdx(['duedate', 'termin', 'due'], 9);
  const iAssignee = colIdx(['assignee', 'owner', 'wykonawca', 'przypisany'], 10);
  const iPr = colIdx(['prurl', 'pr', 'link'], 11);

  const startIdx = hasHeader ? 1 : 0;
  const results: ParsedSheetTask[] = [];

  for (let r = startIdx; r < rows.length; r += 1) {
    const cells = parseCsvRow(rows[r], delimiter);
    const get = (idx: number) => (idx >= 0 && idx < cells.length ? cells[idx].trim() : '');

    const title = get(iTitle);
    if (!title) continue;

    const rawStatus = get(iStatus);
    const status = rawStatus && validStatuses.has(rawStatus) ? rawStatus : defaultStatus;

    const rawPrio = get(iPrio).toLowerCase() as TaskPriority;
    const priority: TaskPriority = VALID_PRIORITIES.has(rawPrio) ? rawPrio : 'normal';

    const rawDue = get(iDue);
    const parsedDue = rawDue ? new Date(rawDue) : null;
    const dueDate =
      parsedDue && !Number.isNaN(parsedDue.getTime()) ? parsedDue.toISOString() : null;

    const rawAssignee = get(iAssignee);
    let assigneeId: string | null | undefined;
    if (!rawAssignee) {
      assigneeId = null;
    } else {
      const lower = rawAssignee.toLowerCase();
      const matched = users.find(
        (u) =>
          u.uid === rawAssignee ||
          u.displayName.toLowerCase() === lower ||
          u.email.toLowerCase() === lower
      );
      if (matched) assigneeId = matched.uid;
    }

    const rawId = get(iId);
    const cycle = get(iCycle);
    const sprint = get(iSprint);
    const prUrl = get(iPr);

    results.push({
      ...(rawId ? { id: rawId } : {}),
      title: title.slice(0, 140),
      description: get(iDesc).slice(0, 2000),
      roleTag: normalizeGameRole(get(iRole)),
      estimatedHours: get(iEst).slice(0, 30) || '2–4h',
      status,
      priority,
      ...(cycle ? { cycle: cycle.slice(0, 40) } : { cycle: '' }),
      ...(sprint ? { sprint: sprint.slice(0, 40) } : { sprint: '' }),
      dueDate,
      ...(assigneeId !== undefined ? { assigneeId } : {}),
      ...(prUrl ? { prUrl: prUrl.slice(0, 300) } : {}),
    });
  }

  return results;
}

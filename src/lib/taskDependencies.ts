import type { TaskItem, UserProfile } from '@/types';

export interface ActiveFileLock {
  normalized: string;
  displayName: string;
  holders: Array<{
    taskId: string;
    taskTitle: string;
    assigneeId: string;
    assigneeName: string;
    status: string;
  }>;
  hasConflict: boolean;
}

export interface TaskDependencyState {
  blockers: TaskItem[];
  unresolvedBlockers: TaskItem[];
  isLocked: boolean;
  dependents: TaskItem[];
}

export function normalizeFilePath(raw: string): string {
  return raw.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').toLowerCase();
}

export function parseTargetFilesInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[\n,;]+/)) {
    const clean = part.trim();
    if (!clean) continue;
    const norm = normalizeFilePath(clean);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    result.push(clean);
  }
  return result.slice(0, 20);
}

export function getTaskDependencyState(
  task: TaskItem,
  projectTasks: TaskItem[],
  doneColumnIds: Set<string>
): TaskDependencyState {
  const taskMap = new Map(projectTasks.map((t) => [t.id, t]));
  const blockerIds = Array.isArray(task.blockedBy) ? task.blockedBy : [];
  const blockers = blockerIds
    .map((id) => taskMap.get(id))
    .filter((t): t is TaskItem => Boolean(t));

  const unresolvedBlockers = blockers.filter((b) => !doneColumnIds.has(b.status));
  const dependents = projectTasks.filter(
    (other) => other.id !== task.id && Array.isArray(other.blockedBy) && other.blockedBy.includes(task.id)
  );

  return {
    blockers,
    unresolvedBlockers,
    isLocked: unresolvedBlockers.length > 0 && !doneColumnIds.has(task.status),
    dependents,
  };
}

/**
 * Sprawdza, czy dodanie zależności `taskId` <- `candidateBlockerId`
 * utworzyłoby cykl w grafie zależności.
 */
export function wouldCreateCycle(
  taskId: string,
  candidateBlockerId: string,
  projectTasks: TaskItem[]
): boolean {
  if (!taskId || taskId === candidateBlockerId) return true;
  const taskMap = new Map(projectTasks.map((t) => [t.id, t]));
  const visited = new Set<string>();
  const stack = [candidateBlockerId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    if (currentId === taskId) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    const current = taskMap.get(currentId);
    if (!current || !Array.isArray(current.blockedBy)) continue;
    for (const parentId of current.blockedBy) {
      if (!visited.has(parentId)) stack.push(parentId);
    }
  }
  return false;
}

export function getActiveFileLocks(
  projectTasks: TaskItem[],
  doneColumnIds: Set<string>,
  userMap: Map<string, UserProfile>
): ActiveFileLock[] {
  const map = new Map<string, ActiveFileLock>();

  for (const task of projectTasks) {
    if (doneColumnIds.has(task.status)) continue;
    if (!task.assigneeId) continue;
    const files = Array.isArray(task.targetFiles) ? task.targetFiles : [];
    if (files.length === 0) continue;

    const assigneeName = userMap.get(task.assigneeId)?.displayName || 'Członek';
    for (const f of files) {
      const norm = normalizeFilePath(f);
      if (!norm) continue;
      let entry = map.get(norm);
      if (!entry) {
        entry = {
          normalized: norm,
          displayName: f.trim(),
          holders: [],
          hasConflict: false,
        };
        map.set(norm, entry);
      }
      entry.holders.push({
        taskId: task.id,
        taskTitle: task.title,
        assigneeId: task.assigneeId,
        assigneeName,
        status: task.status,
      });
    }
  }

  const list = Array.from(map.values());
  for (const entry of list) {
    entry.hasConflict = entry.holders.length > 1;
  }

  return list.sort((a, b) => {
    if (a.hasConflict !== b.hasConflict) return a.hasConflict ? -1 : 1;
    if (b.holders.length !== a.holders.length) return b.holders.length - a.holders.length;
    return a.displayName.localeCompare(b.displayName);
  });
}

export function getFileConflictsForTask(
  task: Pick<TaskItem, 'id' | 'targetFiles'>,
  projectTasks: TaskItem[],
  doneColumnIds: Set<string>,
  userMap: Map<string, UserProfile>
): Array<{ file: string; task: TaskItem; assigneeName: string }> {
  const myFiles = Array.isArray(task.targetFiles) ? task.targetFiles : [];
  if (myFiles.length === 0) return [];
  const myNormSet = new Set(myFiles.map(normalizeFilePath).filter(Boolean));
  const conflicts: Array<{ file: string; task: TaskItem; assigneeName: string }> = [];

  for (const other of projectTasks) {
    if (other.id === task.id) continue;
    if (doneColumnIds.has(other.status)) continue;
    if (!other.assigneeId) continue;
    const otherFiles = Array.isArray(other.targetFiles) ? other.targetFiles : [];
    const assigneeName = userMap.get(other.assigneeId)?.displayName || 'Członek';
    for (const f of otherFiles) {
      if (myNormSet.has(normalizeFilePath(f))) {
        conflicts.push({ file: f.trim(), task: other, assigneeName });
      }
    }
  }

  return conflicts;
}

export function buildDependencyLayers(tasks: TaskItem[]): TaskItem[][] {
  const idSet = new Set(tasks.map((t) => t.id));
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const depthMemo = new Map<string, number>();

  const getDepth = (id: string, visiting: Set<string>): number => {
    if (depthMemo.has(id)) return depthMemo.get(id)!;
    if (visiting.has(id)) return 0; // safety guard
    visiting.add(id);
    const task = taskMap.get(id);
    let maxParent = -1;
    if (task && Array.isArray(task.blockedBy)) {
      for (const pid of task.blockedBy) {
        if (!idSet.has(pid)) continue;
        const d = getDepth(pid, visiting);
        if (d > maxParent) maxParent = d;
      }
    }
    visiting.delete(id);
    const depth = maxParent + 1;
    depthMemo.set(id, depth);
    return depth;
  };

  const layers: TaskItem[][] = [];
  for (const task of tasks) {
    const d = getDepth(task.id, new Set());
    if (!layers[d]) layers[d] = [];
    layers[d].push(task);
  }

  return layers.filter((layer) => layer && layer.length > 0);
}

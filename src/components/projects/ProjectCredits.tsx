'use client';

import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Copy, FolderArchive } from 'lucide-react';
import { ROLE_SHORT_LABELS, type Project, type UserProfile } from '@/types';
import { getProjectColumns } from '@/lib/utils';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface ProjectCreditsProps {
  project: Project;
}

export function ProjectCredits({ project }: ProjectCreditsProps) {
  const { users, projectMembers, tasks, assets } = useData();
  const { showToast } = useToast();
  const [showAll, setShowAll] = useState(false);

  const columns = useMemo(() => getProjectColumns(project), [project]);
  const doneColumnIds = useMemo(
    () => new Set(columns.filter((c) => c.kind === 'done').map((c) => c.id)),
    [columns]
  );

  const contributors = useMemo(() => {
    const userMap = new Map<string, UserProfile>(users.map((u) => [u.uid, u]));
    const stats = new Map<
      string,
      {
        uid: string;
        name: string;
        avatarUrl?: string;
        roles: Set<string>;
        doneTasks: number;
        assetsCount: number;
      }
    >();

    const ensure = (uid: string) => {
      if (!stats.has(uid)) {
        const u = userMap.get(uid);
        stats.set(uid, {
          uid,
          name: u?.displayName ?? 'Twórca',
          avatarUrl: u?.avatarUrl,
          roles: new Set<string>(),
          doneTasks: 0,
          assetsCount: 0,
        });
      }
      return stats.get(uid)!;
    };

    for (const m of projectMembers.filter((pm) => pm.projectId === project.id)) {
      const entry = ensure(m.userId);
      entry.roles.add(ROLE_SHORT_LABELS[m.roleInProject] ?? m.roleInProject);
    }

    for (const t of tasks.filter(
      (tk) => tk.projectId === project.id && doneColumnIds.has(tk.status) && tk.assigneeId
    )) {
      const entry = ensure(t.assigneeId!);
      entry.doneTasks += 1;
      entry.roles.add(ROLE_SHORT_LABELS[t.roleTag] ?? t.roleTag);
    }

    for (const a of assets.filter((as) => as.projectId === project.id)) {
      const entry = ensure(a.uploaderId);
      entry.assetsCount += 1;
    }

    return Array.from(stats.values()).sort(
      (a, b) =>
        b.doneTasks + b.assetsCount - (a.doneTasks + a.assetsCount)
    );
  }, [users, projectMembers, tasks, assets, project.id, doneColumnIds]);

  const handleCopyMarkdown = async () => {
    const lines = [
      `## Credits — ${project.title}`,
      '',
      ...contributors.map((c) => {
        const roleStr = Array.from(c.roles).join(', ') || 'Współtwórca';
        const parts: string[] = [];
        if (c.doneTasks > 0) parts.push(`${c.doneTasks} ukończonych zadań`);
        if (c.assetsCount > 0) parts.push(`${c.assetsCount} assetów`);
        const suffix = parts.length > 0 ? ` — ${parts.join(', ')}` : '';
        return `- **${c.name}** (${roleStr})${suffix}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Skopiowano Credits w formacie Markdown!', 'success');
    } catch {
      showToast('Nie udało się skopiować do schowka', 'error');
    }
  };

  if (contributors.length === 0) return null;

  const activeContributors = contributors.filter((c) => c.doneTasks > 0 || c.assetsCount > 0);
  const visibleContributors =
    showAll || activeContributors.length === 0 ? contributors : activeContributors;
  const hiddenCount = contributors.length - visibleContributors.length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Award className="h-5 w-5" style={{ color: 'var(--cl-accent)' }} />
            Automatyczne Credits ({activeContributors.length} z wkładem / {contributors.length} w składzie)
          </h2>
          <p className="text-xs text-slate-400">
            Zliczane na żywo z ukończonych zadań oraz wrzuconych assetów — idealne na itch.io i do CV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(hiddenCount > 0 || showAll) && activeContributors.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
              {showAll
                ? 'Pokaż tylko osoby z wkładem'
                : `Pokaż wszystkich (+${hiddenCount})`}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleCopyMarkdown}>
            <Copy className="h-3.5 w-3.5" />
            Kopiuj Credits (Markdown)
          </Button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleContributors.map((c) => (
          <Card key={c.uid} className="flex items-center gap-3 p-4">
            {c.avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={c.avatarUrl}
                alt={c.name}
                className="h-10 w-10 shrink-0 rounded-lg border border-slate-700 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 font-mono text-xs font-bold text-slate-300">
                {c.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-sm font-bold text-white">{c.name}</p>
              <p className="truncate font-mono text-[10px] text-slate-400">
                {Array.from(c.roles).join(' • ') || 'Współtwórca'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="emerald" mono>
                  <CheckCircle2 className="h-3 w-3" />
                  {c.doneTasks} zadań
                </Badge>
                {c.assetsCount > 0 && (
                  <Badge variant="sky" mono>
                    <FolderArchive className="h-3 w-3" />
                    {c.assetsCount} assetów
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

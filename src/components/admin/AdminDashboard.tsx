'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  AlertTriangle,
  FolderKanban,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { getTaskBlockerState } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useTheme } from '@/context/ThemeContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import type { AppRole, ProjectStatus } from '@/types';

export function AdminDashboard() {
  const { isAdmin, isDemoMode, user } = useAuth();
  const { adminUnlockAll, setAdminUnlockAll } = useTheme();
  const {
    users,
    projects,
    projectMembers,
    projectPitches,
    teams,
    tasks,
    polls,
    events,
    announcements,
    setUserAppRole,
    releaseTaskToPool,
    addProject,
    editProject,
    removeProject,
    moveProjectToPitch,
    toggleClosePoll,
    removePoll,
    removeEvent,
    removeAnnouncement,
    purgeOrphanedData,
  } = useData();

  const [createProjOpen, setCreateProjOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<unknown> | unknown;
  } | null>(null);

  if (!isAdmin && !isDemoMode) {
    return (
      <Card className="mx-auto max-w-xl py-12 text-center">
        <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-red-400" />
        <h2 className="text-lg font-bold text-white">Brak uprawnień administratora</h2>
        <p className="mt-2 text-sm text-slate-400">
          Ten panel jest dostępny wyłącznie dla kont z rolą <code className="font-mono">admin</code>{' '}
          (lub emaili zdefiniowanych w <code className="font-mono">NEXT_PUBLIC_ADMIN_EMAILS</code>).
        </p>
        <div className="mt-5">
          <Link href="/">
            <Button variant="secondary">Wróć na stronę główną</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const userMap = new Map(users.map((u) => [u.uid, u]));

  const atRiskTasks = tasks
    .filter((t) => t.status === 'in_progress' && projectMap.has(t.projectId))
    .map((task) => ({ task, blocker: getTaskBlockerState(task) }))
    .filter((item) => item.blocker.level !== 'ok')
    .sort((a, b) => b.blocker.hoursSinceUpdate - a.blocker.hoursSinceUpdate);

  const orphanedTasks = tasks.filter((t) => !projectMap.has(t.projectId));
  const orphanedMembers = projectMembers.filter((m) => !projectMap.has(m.projectId));

  return (
    <div className="space-y-8">
      {/* Przełącznik trybu testowego bonusów RPG */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-purple-500/35 bg-purple-950/15 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/40 bg-purple-500/15 text-purple-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Tryb testowy bonusów RPG (Admin Preview)
            </h2>
            <p className="text-xs text-slate-300">
              Pozwala chwilowo odblokować <strong>wszystkie</strong> motywy, gradienty, własny HEX i
              efekty poziomu bez zmieniania XP w bazie. Wyłącz, aby zobaczyć widok zwykłego użytkownika.
            </p>
          </div>
        </div>
        <Button
          variant={adminUnlockAll ? 'emerald' : 'outline'}
          size="sm"
          onClick={() => setAdminUnlockAll(!adminUnlockAll)}
        >
          <Sparkles className="h-4 w-4" />
          {adminUnlockAll ? 'Bonusy odblokowane (Wyłącz)' : 'Odblokuj wszystko do testów'}
        </Button>
      </Card>

      {(orphanedTasks.length > 0 || orphanedMembers.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/45 bg-amber-950/20 p-4 text-sm text-amber-100">
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              Wykryto osierocone dane po usuniętych projektach
            </p>
            <p className="text-xs text-amber-100/80">
              Zadania bez projektu: <strong>{orphanedTasks.length}</strong> • Przypisania do
              usuniętych projektów: <strong>{orphanedMembers.length}</strong>. Assety zostaną
              bezpiecznie przeniesione do Wspólnego Banku.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => void purgeOrphanedData()}>
            <Trash2 className="h-4 w-4" />
            Wyczyść osierocone dane ({orphanedTasks.length} zadań, {orphanedMembers.length}{' '}
            przypisań)
          </Button>
        </div>
      )}
      {isDemoMode && (
        <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-4 text-sm text-sky-100">
          <strong>Podgląd Panelu Admina w trybie Demo:</strong> widzisz wszystkie narzędzia
          administracyjne na danych przykładowych. Po skonfigurowaniu Firebase{' '}
          <code className="font-mono text-sky-300">.env.local</code> dostęp otrzymają wyłącznie
          konta z rolą <code className="font-mono text-sky-300">admin</code>.
        </div>
      )}

      {/* Statystyki i Seed */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="space-y-1">
          <span className="font-mono text-xs text-slate-500">ZAGROŻONE ZADANIA (&gt;48h)</span>
          <p className="font-mono text-2xl font-bold text-amber-400">{atRiskTasks.length}</p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-xs text-slate-500">CZŁONKOWIE EKIPY</span>
          <p className="font-mono text-2xl font-bold text-sky-400">{users.length}</p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-xs text-slate-500">PROJEKTY</span>
          <p className="font-mono text-2xl font-bold text-emerald-400">{projects.length}</p>
        </Card>
        <Card className="space-y-1">
          <span className="font-mono text-xs text-slate-500">POMYSŁY NA GIEŁDZIE</span>
          <p className="font-mono text-2xl font-bold text-purple-400">
            {projectPitches.filter((p) => p.status === 'voting').length}
          </p>
        </Card>
        <Link href="/centrum?tab=teams" className="block">
          <Card className="h-full space-y-1 transition-colors hover:border-[rgb(var(--cl-accent-rgb)/0.5)]">
            <span className="font-mono text-xs text-slate-500">ZESPOŁY (TEAMY)</span>
            <p className="font-mono text-2xl font-bold text-cyan-300">{teams.length}</p>
            <span className="block text-[11px] text-sky-400">Otwórz kreator →</span>
          </Card>
        </Link>
      </div>

      {/* Sekcja Anti-Blocker */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              Alerty Anti-Blocker (&gt;48h / &gt;72h)
            </h2>
            <p className="text-xs text-slate-400">
              Zadania „W TOKU” bez aktualizacji ze wszystkich projektów — użyj Force Unlock, aby
              odblokować pulę DO WZIĘCIA.
            </p>
          </div>
          <Badge variant={atRiskTasks.length > 0 ? 'red' : 'emerald'} mono>
            {atRiskTasks.length} alertów
          </Badge>
        </div>

        {atRiskTasks.length === 0 ? (
          <p className="py-4 text-sm text-emerald-400">
            Wszystkie aktywne zadania mają świeże aktualizacje (&lt;48h).
          </p>
        ) : (
          <div className="space-y-3">
            {atRiskTasks.map(({ task, blocker }) => {
              const proj = projectMap.get(task.projectId);
              const assignee = task.assigneeId ? userMap.get(task.assigneeId) : undefined;
              const isCritical = blocker.level === 'blocked_72h';

              return (
                <div
                  key={task.id}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
                    isCritical
                      ? 'border-red-500/50 bg-red-950/15'
                      : 'border-amber-500/40 bg-amber-950/10'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isCritical ? (
                        <Badge variant="red" mono>
                          <AlertOctagon className="h-3.5 w-3.5" />
                          {blocker.hoursSinceUpdate}h (&gt;72h)
                        </Badge>
                      ) : (
                        <Badge variant="amber" mono>
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {blocker.hoursSinceUpdate}h (&gt;48h)
                        </Badge>
                      )}
                      <span className="font-mono text-xs text-sky-400">
                        {proj?.title ?? task.projectId}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                    <p className="text-xs text-slate-400">
                      Przypisany: <strong>{assignee?.displayName ?? 'Nieznany'}</strong> • Ostatnia
                      notatka: „{task.lastNote || 'brak'}”
                    </p>
                  </div>

                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setConfirmState({
                        title: 'Zwolnić zadanie (Force Unlock)?',
                        description: `Czy na pewno chcesz cofnąć zadanie „${task.title}” do puli DO WZIĘCIA?`,
                        confirmLabel: 'Force Unlock',
                        variant: 'danger',
                        action: () =>
                          releaseTaskToPool(
                            task.id,
                            `Force Unlock wykonany z Panelu Admina po ${blocker.hoursSinceUpdate}h ciszy.`
                          ),
                      })
                    }
                  >
                    <Unlock className="h-4 w-4" />
                    Force Unlock
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Role użytkowników */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Users className="h-5 w-5 text-sky-400" />
          <h2 className="text-lg font-bold text-white">Zarządzanie rolami użytkowników</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 font-mono text-xs text-slate-400">
                <th className="pb-3 pr-4">Twórca</th>
                <th className="pb-3 pr-4">Email / Discord</th>
                <th className="pb-3 pr-4">Klasa</th>
                <th className="pb-3">Rola w systemie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 pr-4 font-medium text-white">{u.displayName}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-400">
                    {u.email} {u.discordHandle ? `• ${u.discordHandle}` : ''}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-300">{u.primaryRole}</td>
                  <td className="py-3">
                    <select
                      value={u.appRole}
                      onChange={(e) => setUserAppRole(u.uid, e.target.value as AppRole)}
                      className="rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1.5 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
                    >
                      <option value="member">member</option>
                      <option value="pm">pm</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Zarządzanie projektami */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-sky-400" />
            <h2 className="text-lg font-bold text-white">Szybkie zarządzanie projektami</h2>
          </div>
          <Button size="sm" onClick={() => setCreateProjOpen(true)}>
            Nowy projekt
          </Button>
        </div>

        <div className="space-y-3">
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5"
            >
              <div>
                <Link
                  href={`/projekty/${proj.slug}`}
                  className="font-semibold text-white hover:text-sky-300"
                >
                  {proj.title}
                </Link>
                <p className="font-mono text-xs text-slate-500">/{proj.slug}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={proj.status}
                  onChange={(e) =>
                    editProject(proj.id, { status: e.target.value as ProjectStatus })
                  }
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="Propozycja do głosowania">Propozycja do głosowania</option>
                  <option value="Aktywny — Cykl #1">Aktywny — Cykl #1</option>
                  <option value="Wstrzymany">Wstrzymany</option>
                  <option value="Ukończony">Ukończony</option>
                </select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setConfirmState({
                      title: 'Przenieść projekt na Giełdę Pomysłów?',
                      description: `Czy na pewno chcesz przenieść „${proj.title}” z Aktywnych Projektów na Giełdę Pomysłów? Zadania i przypisania zostaną wyczyszczone.`,
                      confirmLabel: 'Przenieś na Giełdę',
                      variant: 'primary',
                      action: () => moveProjectToPitch(proj, user?.uid || 'admin'),
                    })
                  }
                  title="Przenieś projekt na Giełdę Pomysłów do głosowania"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Na Giełdę
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    setConfirmState({
                      title: 'Trwale usunąć projekt?',
                      description: `Czy na pewno chcesz trwale usunąć projekt „${proj.title}” wraz z jego zadaniami i przypisaniami? Assety trafią do Wspólnego Banku.`,
                      confirmLabel: 'Usuń projekt',
                      variant: 'danger',
                      action: () => removeProject(proj.id),
                    })
                  }
                  title="Usuń projekt"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Szybkie zarządzanie Hubem */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="space-y-3">
          <h3 className="font-mono text-xs uppercase tracking-wider text-sky-400">
            Ankiety ({polls.length})
          </h3>
          {polls.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 text-xs"
            >
              <span className="truncate text-slate-200">{p.question}</span>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleClosePoll(p.id, !p.isClosed)}
                >
                  {p.isClosed ? 'Otwórz' : 'Zamknij'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setConfirmState({
                      title: 'Usunąć ankietę?',
                      description: `Czy na pewno chcesz trwale usunąć ankietę „${p.question}”?`,
                      confirmLabel: 'Usuń ankietę',
                      variant: 'danger',
                      action: () => removePoll(p.id),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-400" />
                </Button>
              </div>
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <h3 className="font-mono text-xs uppercase tracking-wider text-sky-400">
            Wydarzenia ({events.length})
          </h3>
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 text-xs"
            >
              <span className="truncate text-slate-200">{ev.title}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setConfirmState({
                    title: 'Usunąć wydarzenie?',
                    description: `Czy na pewno chcesz trwale usunąć wydarzenie „${ev.title}”?`,
                    confirmLabel: 'Usuń wydarzenie',
                    variant: 'danger',
                    action: () => removeEvent(ev.id),
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5 text-red-400" />
              </Button>
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <h3 className="font-mono text-xs uppercase tracking-wider text-sky-400">
            Ogłoszenia ({announcements.length})
          </h3>
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 text-xs"
            >
              <span className="truncate text-slate-200">{ann.title}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setConfirmState({
                    title: 'Usunąć ogłoszenie?',
                    description: `Czy na pewno chcesz trwale usunąć ogłoszenie „${ann.title}”?`,
                    confirmLabel: 'Usuń ogłoszenie',
                    variant: 'danger',
                    action: () => removeAnnouncement(ann.id),
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5 text-red-400" />
              </Button>
            </div>
          ))}
        </Card>
      </div>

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

      <CreateProjectModal
        open={createProjOpen}
        onClose={() => setCreateProjOpen(false)}
        onCreate={addProject}
      />
    </div>
  );
}

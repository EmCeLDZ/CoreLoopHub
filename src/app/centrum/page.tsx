'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderArchive,
  GraduationCap,
  Hand,
  LayoutDashboard,
  LogIn,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ROLE_SHORT_LABELS, type UserProfile } from '@/types';
import { getProjectColumns, getTaskBlockerState } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CharacterModal } from '@/components/character/CharacterModal';
import { MentoringBoard } from '@/components/centrum/MentoringBoard';
import { LiveRosterMatrix } from '@/components/centrum/LiveRosterMatrix';
import { TeamsBoard } from '@/components/centrum/TeamsBoard';
import { OnboardingChecklist } from '@/components/centrum/OnboardingChecklist';
import { XpProgressPanel } from '@/components/centrum/XpProgressPanel';
import { TaskDetailModal } from '@/components/projects/TaskDetailModal';

type CentrumTab = 'cockpit' | 'teams' | 'mentoring' | 'roster';

function CentrumContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as CentrumTab) || 'cockpit';
  const [activeTab, setActiveTab] = useState<CentrumTab>(
    ['cockpit', 'teams', 'mentoring', 'roster'].includes(initialTab) ? initialTab : 'cockpit'
  );
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const tab = searchParams.get('tab') as CentrumTab | null;
    if (tab && ['cockpit', 'teams', 'mentoring', 'roster'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const { user, profile, loading: authLoading, isDemoMode, signInWithGoogle } = useAuth();
  const {
    users,
    projects,
    projectMembers,
    tasks,
    assets,
    mentorships,
    claimTaskItem,
    completeTaskItem,
  } = useData();
  const [inspectedTaskId, setInspectedTaskId] = useState<string | null>(null);

  const currentUid = user?.uid || (isDemoMode ? 'demo-emce' : undefined);
  const currentProfile =
    profile || (isDemoMode ? users.find((u) => u.uid === 'demo-emce') : undefined);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);

  const { doneColumnIds, todoColumnIds } = useMemo(() => {
    const done = new Set<string>(['done']);
    const todo = new Set<string>(['todo']);
    for (const p of projects) {
      for (const col of getProjectColumns(p)) {
        if (col.kind === 'done') done.add(col.id);
        if (col.kind === 'todo') todo.add(col.id);
      }
    }
    return { doneColumnIds: done, todoColumnIds: todo };
  }, [projects]);

  const myActiveTasks = useMemo(
    () =>
      currentUid
        ? tasks.filter(
            (t) =>
              projectMap.has(t.projectId) &&
              t.assigneeId === currentUid &&
              !todoColumnIds.has(t.status) &&
              !doneColumnIds.has(t.status)
          )
        : [],
    [tasks, currentUid, projectMap, todoColumnIds, doneColumnIds]
  );

  const myProjects = useMemo(
    () =>
      currentUid
        ? projects.filter((p) =>
            projectMembers.some((m) => m.projectId === p.id && m.userId === currentUid)
          )
        : [],
    [projects, projectMembers, currentUid]
  );

  const myMentorPair = useMemo(
    () =>
      currentUid
        ? mentorships.find((m) => m.status === 'active' && m.menteeId === currentUid)
        : undefined,
    [mentorships, currentUid]
  );

  const myMentees = useMemo(
    () =>
      currentUid
        ? mentorships.filter((m) => m.status === 'active' && m.mentorId === currentUid)
        : [],
    [mentorships, currentUid]
  );

  const recommendedTasks = useMemo(() => {
    const myRoles = new Set<string>(
      currentProfile
        ? [currentProfile.primaryRole, ...currentProfile.secondaryRoles]
        : []
    );
    return tasks
      .filter((t) => t.status === 'todo' && projectMap.has(t.projectId))
      .sort((a, b) => {
        const aMatch = myRoles.has(a.roleTag) ? 1 : 0;
        const bMatch = myRoles.has(b.roleTag) ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 6);
  }, [tasks, currentProfile, projectMap]);

  if (!isDemoMode && !authLoading && !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="space-y-4 py-12 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border"
            style={{
              borderColor: 'rgb(var(--cl-accent-rgb) / 0.4)',
              backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.12)',
              color: 'var(--cl-accent)',
            }}
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Centrum Operacyjne dla zalogowanych</h1>
          <p className="mx-auto max-w-md text-sm text-slate-400">
            Zaloguj się kontem Google, aby zobaczyć swój codzienny pulpit, mapę mentorstwa oraz
            macierz zespołów na żywo.
          </p>
          <div className="pt-2">
            <Button size="lg" onClick={signInWithGoogle}>
              <LogIn className="h-4 w-4" />
              Zaloguj przez Google
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const tabs: { id: CentrumTab; label: string; icon: React.ElementType }[] = [
    { id: 'cockpit', label: 'Mój Pulpit Dzienny', icon: LayoutDashboard },
    { id: 'teams', label: 'Zespoły (Teamy)', icon: Users },
    { id: 'mentoring', label: 'Mapa Mentorstwa', icon: GraduationCap },
    { id: 'roster', label: 'Kto co teraz robi', icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span
            className="font-mono text-xs uppercase tracking-widest"
            style={{ color: 'var(--cl-accent)' }}
          >
            Codzienne Centrum Operacyjne
          </span>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Przegląd pracy, mentorstwa i zespołów
          </h1>
          <p className="text-sm text-slate-400">
            Jedno miejsce, żeby w 10 sekund sprawdzić, kto z kim działa, gdzie są blokery i jakie
            zadanie 2–4h możesz wziąć dzisiaj.
          </p>
        </div>

        <Link href="/assety">
          <Button variant="outline" size="sm">
            <FolderArchive className="h-4 w-4" />
            Magazyn Assetów
          </Button>
        </Link>
      </div>

      <OnboardingChecklist />

      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'border-[rgb(var(--cl-accent-rgb)/0.5)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white shadow-sm'
                  : 'border-slate-800 bg-[var(--cl-bg-surface)] text-slate-400 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'cockpit' && (
        <div className="space-y-6">
          <XpProgressPanel
            currentProfile={currentProfile}
            onInspectUser={setInspectedUser}
          />
          <div className="grid gap-6 lg:grid-cols-12">
          {/* Moje zadania w toku */}
          <div className="space-y-6 lg:col-span-7">
            <Card className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-base font-bold text-white">
                  Moje aktywne zadania W TOKU ({myActiveTasks.length})
                </h2>
                <Link href="/projekty" className="font-mono text-xs hover:underline" style={{ color: 'var(--cl-accent)' }}>
                  Wszystkie tablice →
                </Link>
              </div>

              {myActiveTasks.length === 0 ? (
                <p className="py-4 text-sm text-slate-400">
                  Nie masz teraz przejętego żadnego zadania. Wybierz małą cegiełkę 2–4h z listy
                  obok!
                </p>
              ) : (
                <div className="space-y-3">
                  {myActiveTasks.map((task) => {
                    const proj = projectMap.get(task.projectId);
                    const blocker = getTaskBlockerState(task);
                    return (
                      <div
                        key={task.id}
                        onClick={() => setInspectedTaskId(task.id)}
                        className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors hover:border-[var(--cl-accent)] ${
                          blocker.level === 'blocked_72h'
                            ? 'border-red-500/50 bg-red-950/15'
                            : blocker.level === 'warning_48h'
                            ? 'border-amber-500/45 bg-amber-950/10'
                            : 'border-slate-800 bg-[#0b0e14]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="sky" mono>
                              {proj?.title ?? task.projectId}
                            </Badge>
                            {blocker.level === 'blocked_72h' ? (
                              <Badge variant="red" mono>
                                <AlertOctagon className="h-3 w-3" />
                                {blocker.hoursSinceUpdate}h
                              </Badge>
                            ) : blocker.level === 'warning_48h' ? (
                              <Badge variant="amber" mono>
                                <AlertTriangle className="h-3 w-3" />
                                {blocker.hoursSinceUpdate}h
                              </Badge>
                            ) : (
                              <Badge variant="emerald" mono>
                                <Clock className="h-3 w-3" />
                                OK
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-white">{task.title}</p>
                        </div>

                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="emerald"
                            size="sm"
                            onClick={() => completeTaskItem(task.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Gotowe
                          </Button>
                          {proj && (
                            <Link href={`/projekty/${proj.slug}`}>
                              <Button variant="outline" size="sm">
                                Tablica
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Polecane wolne zadania 2–4h */}
            <Card className="space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-base font-bold text-white">
                  Szybki Pull — wolne zadania 2–4h
                </h2>
                <p className="text-xs text-slate-400">
                  Posortowane pod Twoją rolę ({currentProfile ? ROLE_SHORT_LABELS[currentProfile.primaryRole] : 'wszystkie role'}).
                </p>
              </div>

              {recommendedTasks.length === 0 ? (
                <p className="py-4 text-sm text-slate-400">
                  Brak wolnych zadań w puli DO WZIĘCIA.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {recommendedTasks.map((task) => {
                    const proj = projectMap.get(task.projectId);
                    const isMember = Boolean(
                      currentUid &&
                        projectMembers.some(
                          (m) => m.projectId === task.projectId && m.userId === currentUid
                        )
                    );

                    return (
                      <div
                        key={task.id}
                        onClick={() => setInspectedTaskId(task.id)}
                        className="flex cursor-pointer flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5 transition-all hover:border-[var(--cl-accent)] hover:bg-[#101624]"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="sky" mono>
                              {ROLE_SHORT_LABELS[task.roleTag]}
                            </Badge>
                            <span className="font-mono text-[10px] text-slate-400">
                              {task.estimatedHours}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-white">{task.title}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {proj?.title ?? task.projectId}
                          </p>
                        </div>

                        <div onClick={(e) => e.stopPropagation()}>
                        {user && isMember ? (
                          <Button
                            variant="primary"
                            size="sm"
                            className="w-full"
                            onClick={() => claimTaskItem(task.id, user.uid)}
                          >
                            <Hand className="h-3.5 w-3.5" />
                            Biorę to
                          </Button>
                        ) : proj ? (
                          <Link href={`/projekty/${proj.slug}`}>
                            <Button variant="outline" size="sm" className="w-full">
                              Zobacz projekt
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Moje projekty i relacje mentorskie */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-base font-bold text-white">Moje Mentorstwo</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('mentoring')}
                  className="font-mono text-xs hover:underline"
                  style={{ color: 'var(--cl-accent)' }}
                >
                  Pełna mapa →
                </button>
              </div>

              {myMentorPair ? (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs">
                  <p className="font-mono uppercase tracking-wider text-amber-400">Twój Mentor</p>
                  <p className="mt-1 text-sm font-bold text-white">
                    {userMap.get(myMentorPair.mentorId)?.displayName ?? 'Mentor'}
                  </p>
                  <p className="mt-0.5 text-amber-100/80">{myMentorPair.topic}</p>
                </div>
              ) : null}

              {myMentees.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                    Pod Twoimi skrzydłami ({myMentees.length})
                  </p>
                  {myMentees.map((pair) => {
                    const mentee = userMap.get(pair.menteeId);
                    return (
                      <div
                        key={pair.id}
                        className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs"
                      >
                        <p className="font-semibold text-white">
                          {mentee?.displayName ?? 'Podopieczny'}
                        </p>
                        <p className="text-slate-400">{pair.topic}</p>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {!myMentorPair && myMentees.length === 0 && (
                <p className="text-sm text-slate-400">
                  Nie masz jeszcze aktywnej pary mentorskiej. Otwórz zakładkę{' '}
                  <strong>Mapa Mentorstwa</strong>, aby kogoś wesprzeć lub poprosić o wdrożenie.
                </p>
              )}
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-base font-bold text-white">
                  Moje Projekty ({myProjects.length})
                </h2>
                <Link href="/projekty" className="font-mono text-xs hover:underline" style={{ color: 'var(--cl-accent)' }}>
                  Przeglądaj →
                </Link>
              </div>
              {myProjects.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Nie należysz jeszcze do żadnego projektu. Dołącz rolą na tablicy projektów!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {myProjects.map((proj) => (
                    <Link
                      key={proj.id}
                      href={`/projekty/${proj.slug}`}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b0e14] p-3 transition-colors hover:border-[var(--cl-accent)]"
                    >
                      <div>
                        <p className="font-semibold text-white">{proj.title}</p>
                        <p className="font-mono text-[11px] text-slate-400">{proj.status}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </div>
          </div>
        </div>
      )}

      {activeTab === 'teams' && <TeamsBoard onInspectUser={setInspectedUser} />}
      {activeTab === 'mentoring' && <MentoringBoard onInspectUser={setInspectedUser} />}
      {activeTab === 'roster' && <LiveRosterMatrix onInspectUser={setInspectedUser} />}

      <CharacterModal
        profile={inspectedUser}
        projects={
          inspectedUser
            ? projects.filter((p) =>
                projectMembers.some(
                  (m) => m.projectId === p.id && m.userId === inspectedUser.uid
                )
              )
            : []
        }
        onClose={() => setInspectedUser(null)}
      />

      {(() => {
        const activeTask = inspectedTaskId
          ? tasks.find((t) => t.id === inspectedTaskId) ?? null
          : null;
        const activeProj = activeTask ? projectMap.get(activeTask.projectId) : undefined;
        if (!activeTask || !activeProj) return null;
        return (
          <TaskDetailModal
            task={activeTask}
            project={activeProj}
            projectTasks={tasks.filter((t) => t.projectId === activeProj.id)}
            columns={getProjectColumns(activeProj)}
            assignee={activeTask.assigneeId ? userMap.get(activeTask.assigneeId) : undefined}
            linkedAssets={assets.filter((a) => a.taskId === activeTask.id)}
            onSelectTask={(id) => setInspectedTaskId(id)}
            onClose={() => setInspectedTaskId(null)}
          />
        );
      })()}
    </div>
  );
}

export default function CentrumPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-400">
          Ładowanie Centrum Operacyjnego...
        </div>
      }
    >
      <CentrumContent />
    </Suspense>
  );
}

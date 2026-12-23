'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FolderKanban, Lightbulb, Plus } from 'lucide-react';
import { GAME_SETTINGS, type GameRole, type Project, type ProjectStatus } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeletonGrid } from '@/components/ui/Skeleton';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { JoinProjectModal } from '@/components/projects/JoinProjectModal';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { PitchArena } from '@/components/projects/PitchArena';

const STATUS_FILTERS: ('ALL' | ProjectStatus)[] = [
  'ALL',
  'Aktywny — Cykl #1',
  'Propozycja do głosowania',
  'Wstrzymany',
  'Ukończony',
];

function ProjektyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();
  const {
    projects,
    projectMembers,
    tasks,
    projectPitches,
    loading,
    addProject,
    joinProjectTeam,
    leaveProjectTeam,
    moveProjectToPitch,
  } = useData();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'projects' | 'pitches'>(
    tabParam === 'pitches' ? 'pitches' : 'projects'
  );

  useEffect(() => {
    if (tabParam === 'pitches') {
      setActiveTab('pitches');
    } else if (tabParam === 'projects') {
      setActiveTab('projects');
    }
  }, [tabParam]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');
  const [settingFilter, setSettingFilter] = useState<string>('ALL');
  const [modalProject, setModalProject] = useState<Project | null>(null);
  const [modalMode, setModalMode] = useState<'join' | 'leave'>('join');
  const [createOpen, setCreateOpen] = useState(false);

  const votingPitchesCount = projectPitches.filter((p) => p.status === 'voting').length;

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (settingFilter !== 'ALL' && (p.setting || '') !== settingFilter) return false;
      return true;
    });
  }, [projects, statusFilter, settingFilter]);

  const handleJoinClick = async (project: Project) => {
    if (!user) {
      showToast('Zaloguj się przez Google, aby dołączyć swoją postacią', 'info');
      await signInWithGoogle();
      return;
    }
    if (!profile?.hasCompletedProfile) {
      showToast(
        'Najpierw zapisz swoją Kartę Postaci',
        'warning',
        'Przekierowujemy do kreatora postaci — ustaw swoją rolę i dostępność.'
      );
      router.push('/postac');
      return;
    }
    setModalMode('join');
    setModalProject(project);
  };

  const handleLeaveClick = (project: Project) => {
    setModalMode('leave');
    setModalProject(project);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
            Tablica Projektów
          </span>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Projekty i Koncepcje CoreLoop Project
          </h1>
          <p className="text-sm text-slate-400">
            Każdy projekt ma jasno określony scope, brakujące role oraz tablicę atomowych zadań
            2–4h.
          </p>
        </div>

        {isAdmin && activeTab === 'projects' && (
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Dodaj projekt
          </Button>
        )}
      </div>

      {/* Przełącznik zakładek */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
            activeTab === 'projects'
              ? 'border-[rgb(var(--cl-accent-rgb)/0.5)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white shadow-sm'
              : 'border-slate-800 bg-[var(--cl-bg-surface)] text-slate-400 hover:border-slate-700 hover:text-white'
          }`}
        >
          <FolderKanban className="h-4 w-4" />
          Aktywne Projekty ({projects.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pitches')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
            activeTab === 'pitches'
              ? 'border-[rgb(var(--cl-accent-rgb)/0.5)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white shadow-sm'
              : 'border-slate-800 bg-[var(--cl-bg-surface)] text-slate-400 hover:border-slate-700 hover:text-white'
          }`}
        >
          <Lightbulb className="h-4 w-4" />
          Giełda Pomysłów — Głosowanie ({votingPitchesCount})
        </button>
      </div>

      {activeTab === 'pitches' ? (
        <PitchArena />
      ) : (
        <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                statusFilter === st
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-[#111622] text-slate-400 hover:border-slate-700 hover:text-white'
              }`}
            >
              {st === 'ALL' ? `Wszystkie (${projects.length})` : st}
            </button>
          ))}
        </div>

        <select
          value={settingFilter}
          onChange={(e) => setSettingFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
        >
          <option value="ALL">Wszystkie settingi</option>
          {GAME_SETTINGS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <PageSkeletonGrid count={3} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Brak aktywnych projektów"
          description={
            isAdmin
              ? 'Dodaj nowy projekt przyciskiem powyżej albo awansuj zwycięski pomysł z Giełdy Pomysłów.'
              : 'Sprawdź zakładkę Giełda Pomysłów lub poczekaj na uruchomienie kolejnego projektu.'
          }
          action={
            <Button variant="outline" onClick={() => setActiveTab('pitches')}>
              <Lightbulb className="h-4 w-4" />
              Otwórz Giełdę Pomysłów
            </Button>
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Brak projektów dla wybranego statusu"
          description="Zmień filtr statusu lub dodaj nową koncepcję."
          action={
            <Button variant="secondary" onClick={() => setStatusFilter('ALL')}>
              Pokaż wszystkie projekty
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              members={projectMembers}
              tasks={tasks}
              currentUserId={user?.uid}
              isAdmin={isAdmin}
              onJoinClick={handleJoinClick}
              onLeaveClick={handleLeaveClick}
              onMoveToPitch={(proj) => {
                if (user) {
                  void moveProjectToPitch(proj, user.uid);
                }
              }}
            />
          ))}
        </div>
      )}
        </>
      )}

      <JoinProjectModal
        project={modalProject}
        defaultRole={profile?.primaryRole}
        mode={modalMode}
        onClose={() => setModalProject(null)}
        onConfirmJoin={async (projectId, role: GameRole, note: string) => {
          if (!user) return;
          await joinProjectTeam(projectId, user.uid, role, note);
        }}
        onConfirmLeave={async (projectId) => {
          if (!user) return;
          await leaveProjectTeam(projectId, user.uid);
        }}
      />

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={addProject}
      />
    </div>
  );
}

export default function ProjektyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-400">
          Ładowanie Tablicy Projektów...
        </div>
      }
    >
      <ProjektyContent />
    </Suspense>
  );
}

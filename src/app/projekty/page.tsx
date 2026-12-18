'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database, FolderKanban, Plus } from 'lucide-react';
import type { GameRole, Project, ProjectStatus } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeletonGrid } from '@/components/ui/Skeleton';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { JoinProjectModal } from '@/components/projects/JoinProjectModal';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';

const STATUS_FILTERS: ('ALL' | ProjectStatus)[] = [
  'ALL',
  'Aktywny — Cykl #1',
  'Propozycja do głosowania',
  'Wstrzymany',
  'Ukończony',
];

export default function ProjektyPage() {
  const router = useRouter();
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();
  const {
    projects,
    projectMembers,
    tasks,
    loading,
    addProject,
    joinProjectTeam,
    leaveProjectTeam,
    runSeedDatabase,
  } = useData();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');
  const [modalProject, setModalProject] = useState<Project | null>(null);
  const [modalMode, setModalMode] = useState<'join' | 'leave'>('join');
  const [createOpen, setCreateOpen] = useState(false);

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'ALL') return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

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

        {isAdmin && (
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Dodaj projekt
          </Button>
        )}
      </div>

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

      {loading ? (
        <PageSkeletonGrid count={3} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Brak projektów w bazie Firestore"
          description={
            isAdmin
              ? 'Baza jest jeszcze pusta. Kliknij przycisk poniżej, aby wgrać 3 startowe projekty Cyklu #1, przykładowe zadania, ankiety i wydarzenia.'
              : 'Administrator nie zaseedował jeszcze projektów startowych Cyklu #1.'
          }
          action={
            isAdmin ? (
              <Button variant="primary" onClick={() => runSeedDatabase(false)}>
                <Database className="h-4 w-4" />
                Zaseeduj 3 projekty startowe
              </Button>
            ) : undefined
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
              onJoinClick={handleJoinClick}
              onLeaveClick={handleLeaveClick}
            />
          ))}
        </div>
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

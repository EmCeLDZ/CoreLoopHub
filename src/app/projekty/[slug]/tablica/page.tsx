'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, FolderArchive, Layers, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { TaskBoard } from '@/components/projects/TaskBoard';

export default function ProjectKanbanStandalonePage() {
  const params = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { projects, projectMembers, loading } = useData();

  const project = projects.find((p) => p.slug === params?.slug);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] space-y-4 px-4 py-6 sm:px-6">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={Layers}
          title="Nie znaleziono projektu"
          description="Sprawdź adres URL lub wróć na listę projektów."
          action={
            <Link href="/projekty">
              <Button variant="primary">Wróć do listy projektów</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const members = projectMembers.filter((m) => m.projectId === project.id);
  const myMembership = user ? members.find((m) => m.userId === user.uid) : undefined;

  return (
    <div className="mx-auto max-w-[1800px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0d121c] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/projekty/${project.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Projekt
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold text-white sm:text-xl">
                {project.title}
              </h1>
              <Badge variant={project.status === 'Aktywny — Cykl #1' ? 'emerald' : 'sky'} mono>
                {project.status}
              </Badge>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400">
                <Users className="h-3.5 w-3.5 text-sky-400" />
                {members.length}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/assety?projekt=${project.id}`}>
            <Button variant="outline" size="sm">
              <FolderArchive className="h-3.5 w-3.5" />
              Assety projektu
            </Button>
          </Link>
          <Link href={`/projekty/${project.slug}?tab=overview`}>
            <Button variant="ghost" size="sm">
              Lore & Plan
            </Button>
          </Link>
        </div>
      </div>

      <TaskBoard project={project} isProjectMember={Boolean(myMembership)} />
    </div>
  );
}

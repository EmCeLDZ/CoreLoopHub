'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  FolderKanban,
  Lightbulb,
  ListChecks,
  LogOut,
  UserPlus,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { AutoGalleryCover } from '@/components/projects/AutoGalleryCover';
import { ROLE_SHORT_LABELS, type Project, type ProjectMember, type TaskItem } from '@/types';

interface ProjectCardProps {
  project: Project;
  members: ProjectMember[];
  tasks: TaskItem[];
  currentUserId?: string;
  isAdmin?: boolean;
  onJoinClick: (project: Project) => void;
  onLeaveClick: (project: Project) => void;
  onMoveToPitch?: (project: Project) => void;
}

export function ProjectCard({
  project,
  members,
  tasks,
  currentUserId,
  isAdmin = false,
  onJoinClick,
  onLeaveClick,
  onMoveToPitch,
}: ProjectCardProps) {
  const router = useRouter();
  const [leavingConfirm, setLeavingConfirm] = useState(false);
  const [moveConfirmOpen, setMoveConfirmOpen] = useState(false);

  const projMembers = members.filter((m) => m.projectId === project.id);
  const myMembership = currentUserId
    ? projMembers.find((m) => m.userId === currentUserId)
    : undefined;
  const projTasks = tasks.filter((t) => t.projectId === project.id);
  const todoCount = projTasks.filter((t) => t.status === 'todo').length;

  const statusVariant =
    project.status === 'Aktywny — Cykl #1'
      ? 'emerald'
      : project.status === 'Propozycja do głosowania'
      ? 'sky'
      : project.status === 'Wstrzymany'
      ? 'amber'
      : 'slate';

  const filledRoles = new Set(projMembers.map((m) => m.roleInProject));

  return (
    <Card
      glow
      onClick={() => router.push(`/projekty/${project.slug}`)}
      className="flex cursor-pointer flex-col justify-between gap-5 overflow-hidden"
    >
      <div className="space-y-4">
        {project.gallery && project.gallery.length > 0 && (
          <Link
            href={`/projekty/${project.slug}`}
            className="relative -mx-5 -mt-5 mb-1 block overflow-hidden border-b border-slate-800 sm:-mx-6 sm:-mt-6"
          >
            <AutoGalleryCover
              items={project.gallery}
              alt={project.title}
              className="h-40 w-full"
            />
          </Link>
        )}

        <div className="flex flex-wrap items-start justify-between gap-2">
          <Badge variant={statusVariant}>{project.status}</Badge>
          <div className="flex items-center gap-1.5">
            <Badge variant="slate" mono>
              Scope: {project.scopeLevel}
            </Badge>
            {isAdmin && onMoveToPitch && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMoveConfirmOpen(true);
                }}
                title="Przenieś ten projekt do Giełdy Pomysłów (głosowanie)"
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-300 transition-colors hover:bg-amber-500/20"
              >
                <Lightbulb className="h-3 w-3" />
                Na Giełdę
              </button>
            )}
          </div>
        </div>

        <div>
          <Link
            href={`/projekty/${project.slug}`}
            className="text-xl font-bold text-white transition-colors hover:text-sky-300"
          >
            {project.title}
          </Link>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{project.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
          {project.setting && (
            <Badge variant="purple" mono>
              {project.setting}
            </Badge>
          )}
          <Badge variant="slate" mono>
            {project.genre}
          </Badge>
          <Badge variant="slate" mono>
            {project.perspective}
          </Badge>
          <Badge variant="sky" mono>
            {project.engine}
          </Badge>
        </div>

        {(project.lore || (project.milestones && project.milestones.length > 0)) && (
          <div className="flex flex-wrap gap-3 font-mono text-[11px] text-slate-400">
            {project.lore && (
              <span className="inline-flex items-center gap-1 text-purple-300">
                <BookOpen className="h-3 w-3" />
                Lore
              </span>
            )}
            {project.milestones && project.milestones.length > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <ListChecks className="h-3 w-3" />
                Plan: {project.milestones.length} et.
              </span>
            )}
          </div>
        )}

        <div>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Kluczowe role (zielony = obsadzona, czerwony = brak):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {project.neededRoles.map((role) => {
              const isFilled = filledRoles.has(role);
              return (
                <Badge
                  key={role}
                  variant={isFilled ? 'emerald' : 'red'}
                  mono
                  title={role}
                >
                  {ROLE_SHORT_LABELS[role] ?? role}
                </Badge>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between font-mono text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-sky-400" />
            {projMembers.length} osób w składzie
          </span>
          <span>{todoCount} zadań DO WZIĘCIA</span>
        </div>

        {myMembership && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            Działasz jako: <strong>{ROLE_SHORT_LABELS[myMembership.roleInProject]}</strong>
          </div>
        )}

        <div
          className="flex flex-wrap items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Link href={`/projekty/${project.slug}`} className="flex-1">
            <Button variant="secondary" className="w-full">
              Tablica & Projekt
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link
            href={`/projekty/${project.slug}/tablica`}
            target="_blank"
            rel="noopener noreferrer"
            title="Otwórz tablicę Kanban w nowej karcie"
          >
            <Button variant="outline" size="md">
              <FolderKanban className="h-4 w-4" />
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>

          {myMembership ? (
            leavingConfirm ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setLeavingConfirm(false);
                    onLeaveClick(project);
                  }}
                >
                  Potwierdź
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLeavingConfirm(false)}
                >
                  Anuluj
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="md"
                onClick={() => setLeavingConfirm(true)}
                title="Wypisz się z projektu"
              >
                <LogOut className="h-4 w-4" />
                Wypisz się
              </Button>
            )
          ) : (
            <Button variant="primary" size="md" onClick={() => onJoinClick(project)}>
              <UserPlus className="h-4 w-4" />
              Dołącz postacią
            </Button>
          )}
        </div>
      </div>

      <ConfirmModal
        open={moveConfirmOpen}
        title="Przenieść projekt na Giełdę Pomysłów?"
        description={`Czy na pewno chcesz przenieść „${project.title}” z Aktywnych Projektów na Giełdę Pomysłów (głosowanie)? Lore, galeria i plan rozwoju zostaną zachowane, ale zadania i przypisania zostaną wyczyszczone.`}
        confirmLabel="Przenieś na Giełdę"
        variant="primary"
        onConfirm={() => {
          if (onMoveToPitch) onMoveToPitch(project);
        }}
        onClose={() => setMoveConfirmOpen(false)}
      />
    </Card>
  );
}

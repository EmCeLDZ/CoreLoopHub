'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  ExternalLink,
  FolderGit2,
  FolderKanban,
  GraduationCap,
  HeartHandshake,
  ImageIcon,
  Layers,
  LogOut,
  Pencil,
  PlayCircle,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type GameRole,
  type UserProfile,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { sanitizeSafeUrl } from '@/lib/utils';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { JoinProjectModal } from '@/components/projects/JoinProjectModal';
import { TaskBoard } from '@/components/projects/TaskBoard';
import { ProjectCredits } from '@/components/projects/ProjectCredits';
import { CharacterModal } from '@/components/character/CharacterModal';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { MediaGalleryLightbox } from '@/components/projects/MediaGalleryLightbox';
import { resolveMediaUrl } from '@/components/projects/MediaGalleryInput';

export default function ProjectDetailsPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, profile, isPmOrAdmin, signInWithGoogle } = useAuth();
  const {
    projects,
    projectMembers,
    tasks,
    assets,
    users,
    loading,
    editProject,
    joinProjectTeam,
    leaveProjectTeam,
  } = useData();
  const { showToast } = useToast();

  const initialTab = searchParams?.get('tab');
  const [activeTab, setActiveTab] = useState<'board' | 'overview' | 'team' | 'credits'>(
    initialTab === 'overview' || initialTab === 'team' || initialTab === 'credits'
      ? initialTab
      : 'board'
  );
  const [memberSearch, setMemberSearch] = useState('');

  useEffect(() => {
    const t = searchParams?.get('tab');
    if (t === 'board' || t === 'overview' || t === 'team' || t === 'credits') {
      setActiveTab(t);
    }
  }, [searchParams]);

  const [joinOpen, setJoinOpen] = useState(false);
  const [joinMode, setJoinMode] = useState<'join' | 'leave'>('join');
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<GameRole>(GAME_ROLES[0]);
  const [assignNote, setAssignNote] = useState('');

  const project = projects.find((p) => p.slug === params?.slug);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={Layers}
          title="Nie znaleziono takiego projektu"
          description="Sprawdź adres URL lub wróć na tablicę projektów."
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
  const userMap = new Map(users.map((u) => [u.uid, u]));
  const myMembership = user ? members.find((m) => m.userId === user.uid) : undefined;

  const openJoinOrChange = async () => {
    if (!user) {
      showToast('Zaloguj się przez Google, aby dołączyć do projektu', 'info');
      await signInWithGoogle();
      return;
    }
    if (!profile?.hasCompletedProfile) {
      showToast(
        'Uzupełnij najpierw swoją Kartę Postaci',
        'warning',
        'Przekierowujemy do kreatora /postac.'
      );
      router.push('/postac');
      return;
    }
    setJoinMode('join');
    setJoinOpen(true);
  };

  const openLeave = () => {
    setJoinMode('leave');
    setJoinOpen(true);
  };

  const projectTaskCount = tasks.filter((t) => t.projectId === project.id).length;
  const latestBuildAsset = assets
    .filter(
      (a) =>
        a.projectId === project.id &&
        a.folderId === '06_Buildy_Playtesty' &&
        a.status !== 'Archiwum' &&
        Boolean(sanitizeSafeUrl(a.fileUrl))
    )
    .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt))[0];
  const smartBuildUrl = latestBuildAsset
    ? sanitizeSafeUrl(latestBuildAsset.fileUrl)
    : sanitizeSafeUrl(project.links.buildUrl);
  const filteredMembers = memberSearch.trim()
    ? members.filter((m) => {
        const person = userMap.get(m.userId);
        const q = memberSearch.toLowerCase();
        return (
          person?.displayName.toLowerCase().includes(q) ||
          m.roleInProject.toLowerCase().includes(q) ||
          (m.note ?? '').toLowerCase().includes(q)
        );
      })
    : members;
  const filteredExtraMembers = filteredMembers.filter(
    (m) => !project.neededRoles.includes(m.roleInProject)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <Link
          href="/projekty"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Wróć do Tablicy Projektów
        </Link>
      </div>

      {/* Kompaktowy Hero Projektu */}
      <section className="bg-blueprint-grid overflow-hidden rounded-2xl border border-slate-800">
        {project.gallery && project.gallery.length > 0 && (
          <div className="relative h-32 w-full border-b border-slate-800 bg-[#070a10] sm:h-40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveMediaUrl(project.gallery[0])}
              alt={project.title}
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-transparent to-transparent" />
          </div>
        )}
        <div className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-3xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={
                    project.status === 'Aktywny — Cykl #1' ? 'emerald' : 'sky'
                  }
                >
                  {project.status}
                </Badge>
                {project.setting && (
                  <Badge variant="purple" mono>
                    {project.setting}
                  </Badge>
                )}
                <Badge variant="slate" mono>
                  {project.genre}
                </Badge>
                <Badge variant="sky" mono>
                  {project.engine}
                </Badge>
                <Badge variant="amber" mono>
                  Scope: {project.scopeLevel}
                </Badge>
              </div>

              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                {project.title}
              </h1>
              <p className="line-clamp-2 text-sm text-slate-300 leading-relaxed">
                {project.tagline}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                href={`/projekty/${project.slug}/tablica`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="emerald" size="md">
                  <FolderKanban className="h-4 w-4" />
                  Tablica w nowej karcie
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
              {isPmOrAdmin && (
                <Button variant="outline" size="md" onClick={() => setEditProjectOpen(true)}>
                  <Pencil className="h-4 w-4" />
                  Edytuj projekt
                </Button>
              )}
              <Button variant="primary" size="md" onClick={openJoinOrChange}>
                <UserPlus className="h-4 w-4" />
                {myMembership ? 'Zmień rolę' : 'Dołącz'}
              </Button>
              {myMembership && (
                <Button variant="danger" size="md" onClick={openLeave}>
                  <LogOut className="h-4 w-4" />
                  Wypisz się
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pasek zakładek — Tablica Zadań od razu na górze! */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0d121c]/95 p-1.5 backdrop-blur">
        <div className="flex flex-wrap items-center gap-1">
          {[
            {
              id: 'board' as const,
              label: `Tablica Zadań (${projectTaskCount})`,
              icon: FolderKanban,
            },
            {
              id: 'overview' as const,
              label: 'Przegląd, Lore & Galeria',
              icon: BookOpen,
            },
            {
              id: 'team' as const,
              label: `Skład Projektu (${members.length})`,
              icon: Users,
            },
            {
              id: 'credits' as const,
              label: 'Credits & Zasoby',
              icon: Award,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--cl-accent)] text-[#0b0e14] shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Zakładka: Tablica Zadań (domyślna!) */}
      {activeTab === 'board' && (
        <TaskBoard project={project} isProjectMember={Boolean(myMembership)} />
      )}

      {/* Zakładka: Wizja, Plan, Core Loop, Lore i Galeria */}
      {activeTab === 'overview' && (
      <section className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-7">
            <h2 className="text-lg font-bold text-white">Wizja gry i opis</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{project.description}</p>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="mb-1 flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                Dlaczego to dowieziemy (twarde granice scope’u)
              </p>
              <p className="text-sm text-emerald-100/90 leading-relaxed">
                {project.whyWeShipIt}
              </p>
            </div>
          </Card>

          <Card className="space-y-4 lg:col-span-5">
            <h2 className="text-lg font-bold text-white">Plan Cyklu (Graybox vs Mięso)</h2>
            <div className="space-y-3">
              {project.milestones.map((ms) => (
                <div
                  key={ms.phase}
                  className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="sky" mono>
                      {ms.phase}
                    </Badge>
                    <span className="text-xs font-semibold text-white">{ms.title}</span>
                  </div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
                    {ms.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Diagram kroków Core Loopu */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-sky-400" />
            <h2 className="text-lg font-bold text-white">Pętla Rozgrywki (30s Core Loop)</h2>
          </div>
          <div className="flex flex-wrap items-stretch gap-3">
            {project.coreLoopSteps.map((step, idx) => (
              <React.Fragment key={idx}>
                <div className="min-w-[170px] flex-1 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5">
                  <span className="font-mono text-[11px] font-bold text-sky-400">
                    KROK 0{idx + 1}
                  </span>
                  <p className="mt-1 text-xs font-medium text-slate-200 leading-relaxed">
                    {step}
                  </p>
                </div>
                {idx < project.coreLoopSteps.length - 1 && (
                  <div className="hidden items-center text-sky-500/60 sm:flex">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </Card>

        {/* Lore i Świat Gry */}
        {(project.lore || isPmOrAdmin) && (
          <Card className="space-y-3 border-purple-500/25 bg-purple-950/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-purple-300" />
                <h2 className="text-lg font-bold text-white">Lore i Świat Gry</h2>
                {project.setting && (
                  <Badge variant="purple" mono>
                    {project.setting}
                  </Badge>
                )}
              </div>
              {isPmOrAdmin && (
                <Button variant="ghost" size="sm" onClick={() => setEditProjectOpen(true)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edytuj lore
                </Button>
              )}
            </div>
            {project.lore ? (
              <p className="whitespace-pre-line text-sm text-slate-200 leading-relaxed">
                {project.lore}
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Brak opisu lore. Kliknij „Edytuj lore”, aby dodać zarys świata, frakcji lub tła
                fabularnego.
              </p>
            )}
          </Card>
        )}

        {/* Galeria: Screeny & Concept Arty */}
        {((project.gallery && project.gallery.length > 0) || isPmOrAdmin) && (
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-sky-400" />
                <h2 className="text-lg font-bold text-white">
                  Galeria: Screeny & Concept Arty ({project.gallery?.length ?? 0})
                </h2>
              </div>
              {isPmOrAdmin && (
                <Button variant="outline" size="sm" onClick={() => setEditProjectOpen(true)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Zarządzaj galerią
                </Button>
              )}
            </div>
            {project.gallery && project.gallery.length > 0 ? (
              <MediaGalleryLightbox items={project.gallery} />
            ) : (
              <p className="text-xs text-slate-400">
                Brak grafik. Dodaj screeny z silnika lub concept arty, aby pokazać wizję projektu.
              </p>
            )}
          </Card>
        )}
      </section>
      )}

      {/* Zakładka: Skład Projektu (kompaktowy widok z wyszukiwarką) */}
      {activeTab === 'team' && (
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">Skład Projektu ({members.length} osób)</h2>
            <p className="text-xs text-slate-400">
              Kliknij osobę, aby podejrzeć jej Kartę Postaci. Czerwone sloty czekają na chętnych.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Szukaj po nicku lub roli..."
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] py-2 pl-8 pr-3 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>
          {isPmOrAdmin && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5">
              <select
                value={assignUserId}
                onChange={(e) => {
                  const uid = e.target.value;
                  setAssignUserId(uid);
                  const target = userMap.get(uid);
                  if (target) setAssignRole(target.primaryRole);
                }}
                className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                <option value="">Dopisz osobę do projektu...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} ({ROLE_SHORT_LABELS[u.primaryRole] ?? u.primaryRole})
                  </option>
                ))}
              </select>
              <select
                value={assignRole}
                onChange={(e) => setAssignRole(e.target.value as GameRole)}
                className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                {GAME_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_SHORT_LABELS[r] ?? r}
                  </option>
                ))}
              </select>
              <input
                type="text"
                maxLength={140}
                value={assignNote}
                onChange={(e) => setAssignNote(e.target.value)}
                placeholder="Notatka (opcj.)"
                className="w-36 rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
              <Button
                size="sm"
                variant="primary"
                disabled={!assignUserId}
                onClick={async () => {
                  const ok = await joinProjectTeam(
                    project.id,
                    assignUserId,
                    assignRole,
                    assignNote.trim()
                  );
                  if (ok) {
                    setAssignUserId('');
                    setAssignNote('');
                  }
                }}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Dopisz
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {project.neededRoles.map((role) => {
            const roleMembers = filteredMembers.filter((m) => m.roleInProject === role);
            return (
              <Card
                key={role}
                className={
                  roleMembers.length === 0
                    ? 'border-red-500/40 bg-red-950/10'
                    : 'border-slate-800'
                }
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <span className="text-xs font-semibold text-white">{role}</span>
                  <Badge variant={roleMembers.length > 0 ? 'emerald' : 'red'} mono>
                    {roleMembers.length > 0 ? `${roleMembers.length} os.` : 'BRAK'}
                  </Badge>
                </div>

                {roleMembers.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 py-2">
                    <span className="text-xs text-red-300">Brakująca rola — wolny slot</span>
                    <Button variant="outline" size="sm" onClick={openJoinOrChange}>
                      Obsadź
                    </Button>
                  </div>
                ) : (
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                    {roleMembers.map((m) => {
                      const person = userMap.get(m.userId);
                      if (!person) return null;
                      return (
                        <div key={m.id} className="flex items-start gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectedUser(person)}
                            className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5 text-left transition-colors hover:border-sky-500/40"
                          >
                          <div className="flex items-center gap-2.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={person.avatarUrl}
                              alt={person.displayName}
                              className="h-8 w-8 rounded-lg object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-sm font-semibold text-white">
                                  {person.displayName}
                                </span>
                                {person.isMentor && (
                                  <Badge variant="emerald" mono>
                                    <GraduationCap className="h-3 w-3" />
                                    Mentor
                                  </Badge>
                                )}
                                {person.needsMentor && (
                                  <Badge variant="amber" mono>
                                    <HeartHandshake className="h-3 w-3" />
                                    Wdrożenie
                                  </Badge>
                                )}
                              </div>
                              {m.note && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                                  „{m.note}”
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                        {isPmOrAdmin && (
                          <button
                            type="button"
                            onClick={() => void leaveProjectTeam(project.id, m.userId)}
                            className="mt-2 shrink-0 rounded-lg border border-slate-800 p-1.5 text-slate-500 transition-colors hover:border-red-500/40 hover:text-red-400"
                            title="Usuń z projektu"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}

          {filteredExtraMembers.length > 0 && (
            <Card>
              <div className="mb-3 flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                <span className="text-xs font-semibold text-white">Dodatkowe wsparcie</span>
                <Badge variant="sky" mono>
                  {filteredExtraMembers.length} os.
                </Badge>
              </div>
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {filteredExtraMembers.map((m) => {
                  const person = userMap.get(m.userId);
                  if (!person) return null;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setInspectedUser(person)}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0b0e14] p-2 text-left hover:border-sky-500/40"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={person.avatarUrl}
                        alt={person.displayName}
                        className="h-7 w-7 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {person.displayName}
                        </p>
                        <p className="truncate font-mono text-[10px] text-sky-400">
                          {ROLE_SHORT_LABELS[m.roleInProject]}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </section>
      )}

      {/* Zakładka: Credits & Zasoby */}
      {activeTab === 'credits' && (
      <div className="space-y-8">
      {/* Automatyczne Credits */}
      <ProjectCredits project={project} />

      {/* Strefa Techniczna i Zasoby */}
      <section>
        <Card className="space-y-4 border-slate-800 bg-[#0d121c]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-5 w-5" style={{ color: 'var(--cl-accent)' }} />
              <h2 className="text-lg font-bold text-white">Strefa Techniczna i Zasoby Projektu</h2>
            </div>
            <Link href={`/assety?projekt=${project.id}`}>
              <Button variant="primary" size="sm">
                Otwórz Magazyn Assetów tego projektu
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-4 text-xs text-slate-300 leading-relaxed">
              <p className="font-mono font-bold" style={{ color: 'var(--cl-accent)' }}>
                HIGIENA REPOZYTORIUM (GIT + LFS)
              </p>
              <p>{project.links.repoInfo}</p>
              <ul className="list-disc space-y-1 pl-4 text-slate-400">
                <li>
                  <strong>Branch Protection:</strong> brak bezpośredniego pusha na{' '}
                  <code style={{ color: 'var(--cl-accent)' }}>main</code> — pracujemy na krótkich
                  gałęziach zadaniowych.
                </li>
                <li>
                  <strong>Małe PR-y i brak ciężkich plików WIP:</strong> surowe `.blend`, `.psd`,
                  `.wav` i paczki testowe wrzucaj do naszego{' '}
                  <Link href={`/assety?projekt=${project.id}`} className="underline">
                    Magazynu Assetów
                  </Link>
                  .
                </li>
                <li>
                  <strong>Osobny folder roboczy:</strong> trzymaj testy w swoim katalogu WIP przed
                  wpięciem do głównego buildu.
                </li>
              </ul>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0b0e14] p-4 text-xs text-slate-300">
              <div className="space-y-2">
                <p className="font-mono font-bold text-emerald-400">
                  ART SANDBOX / WEEKLY BUILD
                </p>
                <p className="text-slate-400 leading-relaxed">
                  Graficy, dźwiękowcy i testerzy nie muszą kompilować silnika, żeby zobaczyć postępy
                  — co tydzień wrzucamy spakowany build testowy i foldery referencyjne do Magazynu.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/assety?projekt=${project.id}`}>
                  <Button variant="outline" size="sm">
                    Magazyn Assetów (Drive)
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </Link>
                {smartBuildUrl ? (
                  <a
                    href={smartBuildUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={
                      latestBuildAsset
                        ? `Najnowszy build z Banku Assetów: ${latestBuildAsset.name} (${latestBuildAsset.version})`
                        : 'Zewnętrzny link do buildu'
                    }
                  >
                    <Button variant={latestBuildAsset ? 'emerald' : 'secondary'} size="sm">
                      {latestBuildAsset
                        ? `Weekly Build (${latestBuildAsset.version})`
                        : 'Weekly Build'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                ) : (
                  <Link href={`/assety?projekt=${project.id}`}>
                    <Button variant="secondary" size="sm">
                      Dodaj Weekly Build
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )}
              </div>
              {latestBuildAsset && (
                <p className="font-mono text-[10px] text-emerald-300/90">
                  Z Banku Assetów (06 • Buildy / Playtesty): {latestBuildAsset.name}
                </p>
              )}
            </div>
          </div>
        </Card>
      </section>
      </div>
      )}

      <JoinProjectModal
        project={joinOpen ? project : null}
        defaultRole={myMembership?.roleInProject ?? profile?.primaryRole}
        mode={joinMode}
        onClose={() => setJoinOpen(false)}
        onConfirmJoin={async (projectId, role: GameRole, note: string) => {
          if (!user) return;
          await joinProjectTeam(projectId, user.uid, role, note);
        }}
        onConfirmLeave={async (projectId) => {
          if (!user) return;
          await leaveProjectTeam(projectId, user.uid);
        }}
      />

      <CharacterModal
        profile={inspectedUser}
        projects={
          inspectedUser
            ? projects.filter((p) =>
                projectMembers.some((m) => m.projectId === p.id && m.userId === inspectedUser.uid)
              )
            : []
        }
        onClose={() => setInspectedUser(null)}
      />

      {isPmOrAdmin && (
        <CreateProjectModal
          open={editProjectOpen}
          initialProject={project}
          onClose={() => setEditProjectOpen(false)}
          onSaveEdit={editProject}
        />
      )}
    </div>
  );
}

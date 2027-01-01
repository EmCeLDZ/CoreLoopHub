'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Check,
  ImageIcon,
  Lightbulb,
  ListChecks,
  LogIn,
  Pencil,
  Rocket,
  Search,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Trophy,
} from 'lucide-react';
import { GAME_SETTINGS, ROLE_SHORT_LABELS, type ProjectPitch } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { CreatePitchModal } from '@/components/projects/CreatePitchModal';
import { MediaGalleryLightbox } from '@/components/projects/MediaGalleryLightbox';
import { AutoGalleryCover } from '@/components/projects/AutoGalleryCover';

const ENGINE_FILTERS = ['ALL', 'Dowolny', 'Unreal Engine 5', 'Unity', 'Godot'];

export function PitchArena() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openNewParam = searchParams.get('nowy') === '1';
  const inspectPitchParam = searchParams.get('pitch');
  const { user, profile, isAdmin, isDemoMode, signInWithGoogle } = useAuth();
  const {
    users,
    projects,
    projectPitches,
    pitchVotes,
    savePitch,
    removePitch,
    toggleVoteOnPitch,
    promotePitchToProject,
  } = useData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [engineFilter, setEngineFilter] = useState('ALL');
  const [settingFilter, setSettingFilter] = useState('ALL');
  const [showPromoted, setShowPromoted] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPitch, setEditingPitch] = useState<ProjectPitch | null>(null);
  const [inspectedPitch, setInspectedPitch] = useState<ProjectPitch | null>(null);

  useEffect(() => {
    if (!inspectPitchParam) return;
    const found = projectPitches.find((p) => p.id === inspectPitchParam);
    if (found) setInspectedPitch(found);
  }, [inspectPitchParam, projectPitches]);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<unknown> | unknown;
  } | null>(null);

  useEffect(() => {
    if (openNewParam && user && profile?.hasCompletedProfile) {
      setModalOpen(true);
    }
  }, [openNewParam, user, profile?.hasCompletedProfile]);

  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);

  const myActivePitch = useMemo(
    () =>
      user
        ? projectPitches.find(
            (p) => p.authorId === user.uid && p.status === 'voting'
          ) ?? null
        : null,
    [projectPitches, user]
  );

  const rankedPitches = useMemo(() => {
    const activeProjectSlugs = new Set(projects.map((p) => p.slug));
    const activeProjectTitles = new Set(
      projects.map((p) => p.title.trim().toLowerCase())
    );
    const isEffectivelyPromoted = (p: ProjectPitch) =>
      p.status === 'promoted' ||
      Boolean(p.promotedProjectSlug && activeProjectSlugs.has(p.promotedProjectSlug)) ||
      activeProjectTitles.has(p.title.trim().toLowerCase());

    return projectPitches
      .filter((p) => {
        if (!showPromoted && isEffectivelyPromoted(p)) return false;
        if (engineFilter !== 'ALL' && p.engine !== engineFilter) return false;
        if (settingFilter !== 'ALL' && (p.setting || '') !== settingFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const ok =
            p.title.toLowerCase().includes(q) ||
            p.tagline.toLowerCase().includes(q) ||
            p.genre.toLowerCase().includes(q) ||
            (p.setting ?? '').toLowerCase().includes(q) ||
            (p.lore ?? '').toLowerCase().includes(q);
          if (!ok) return false;
        }
        return true;
      })
      .map((pitch) => {
        const votes = pitchVotes.filter((v) => v.pitchId === pitch.id);
        const myVote = user
          ? votes.some((v) => v.userId === user.uid)
          : false;
        return {
          pitch,
          voteCount: votes.length,
          myVote,
          effectivelyPromoted: isEffectivelyPromoted(pitch),
        };
      })
      .sort((a, b) => b.voteCount - a.voteCount);
  }, [projectPitches, pitchVotes, projects, showPromoted, engineFilter, settingFilter, search, user]);

  const handleOpenPitchModal = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!profile?.hasCompletedProfile) {
      showToast(
        'Najpierw ukończ swoją Kartę Postaci',
        'warning',
        'Wymagana jako zabezpieczenie przed spamem na Giełdzie Pomysłów.'
      );
      router.push('/postac');
      return;
    }
    setEditingPitch(myActivePitch);
    setModalOpen(true);
  };

  if (!isDemoMode && !user) {
    return (
      <Card className="mx-auto max-w-2xl space-y-4 py-12 text-center">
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
        <h2 className="text-xl font-bold text-white">
          Giełda Pomysłów dla zalogowanych
        </h2>
        <p className="mx-auto max-w-md text-sm text-slate-400">
          Zaloguj się kontem Google, aby zgłosić własny koncept projektu lub głosować na
          pomysły społeczności.
        </p>
        <div className="pt-2">
          <Button size="lg" onClick={signInWithGoogle}>
            <LogIn className="h-4 w-4" />
            Zaloguj przez Google
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Górny pasek */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-[rgb(var(--cl-accent-rgb)/0.35)] bg-[rgb(var(--cl-accent-rgb)/0.05)]">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Lightbulb className="h-5 w-5" style={{ color: 'var(--cl-accent)' }} />
            Giełda Pomysłów Społeczności
          </h2>
          <p className="text-xs text-slate-400">
            Limit anty-spamowy: <strong>1 aktywny pomysł na osobę</strong> (wymagana
            Karta Postaci). Najlepiej ocenione koncepty Admin może jednym kliknięciem
            awansować do Aktywnych Projektów!
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={handleOpenPitchModal}>
          {myActivePitch ? (
            <>
              <Pencil className="h-4 w-4" />
              Edytuj mój pomysł
            </>
          ) : (
            <>
              <Lightbulb className="h-4 w-4" />
              Zgłoś pomysł
            </>
          )}
        </Button>
      </Card>

      {/* Filtry */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Szukaj po tytule, opisie lub gatunku..."
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] py-2 pl-9 pr-3 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ENGINE_FILTERS.map((eng) => (
            <button
              key={eng}
              type="button"
              onClick={() => setEngineFilter(eng)}
              className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                engineFilter === eng
                  ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                  : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
              }`}
            >
              {eng === 'ALL' ? 'Wszystkie silniki' : eng}
            </button>
          ))}
        </div>

        <select
          value={settingFilter}
          onChange={(e) => setSettingFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
        >
          <option value="ALL">Wszystkie settingi</option>
          {GAME_SETTINGS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={showPromoted}
            onChange={(e) => setShowPromoted(e.target.checked)}
            className="h-3.5 w-3.5 accent-emerald-400"
          />
          Pokaż awansowane
        </label>
      </Card>

      {/* Lista pomysłów */}
      {rankedPitches.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="Brak pomysłów na Giełdzie"
          description="Bądź pierwszy i wrzuć krótki, konkretny pomysł na małą grę do głosowania!"
          action={
            <Button variant="primary" size="sm" onClick={handleOpenPitchModal}>
              Zgłoś swój pomysł
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {rankedPitches.map(({ pitch, voteCount, myVote, effectivelyPromoted }, idx) => {
            const author = userMap.get(pitch.authorId);
            const isAuthor = Boolean(user && pitch.authorId === user.uid);
            const isPromoted = effectivelyPromoted;

            return (
              <Card
                key={pitch.id}
                glow
                onClick={() => setInspectedPitch(pitch)}
                className={`flex cursor-pointer flex-col justify-between gap-4 overflow-hidden ${
                  isPromoted
                    ? 'border-emerald-500/40 bg-emerald-950/10'
                    : idx === 0 && voteCount > 0
                    ? 'border-[rgb(var(--cl-accent-rgb)/0.45)]'
                    : ''
                }`}
              >
                <div className="space-y-3">
                  {/* Okładka z galerii (auto-zmiana concept artów) */}
                  {pitch.gallery && pitch.gallery.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setInspectedPitch(pitch)}
                      className="relative -mx-5 -mt-5 mb-2 block w-[calc(100%+2.5rem)] overflow-hidden border-b border-slate-800 sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)]"
                    >
                      <AutoGalleryCover
                        items={pitch.gallery}
                        alt={pitch.title}
                        className="h-44 w-full"
                      />
                    </button>
                  )}

                  {/* Treść pitcha */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isPromoted ? (
                          <Badge variant="emerald" mono>
                            <Rocket className="h-3 w-3" />
                            AWANSOWANY
                          </Badge>
                        ) : idx < 3 && voteCount > 0 ? (
                          <Badge variant="amber" mono>
                            <Trophy className="h-3 w-3" />#{idx + 1} TOP
                          </Badge>
                        ) : null}
                        {pitch.setting && (
                          <Badge variant="purple" mono>
                            {pitch.setting}
                          </Badge>
                        )}
                        <Badge variant="sky" mono>
                          {pitch.engine}
                        </Badge>
                        <Badge variant="slate" mono>
                          {pitch.perspective} • {pitch.scopeLevel}
                        </Badge>
                      </div>

                      {/* Wyraźny przycisk głosowania */}
                      <button
                        type="button"
                        disabled={isPromoted || !user}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (user) void toggleVoteOnPitch(pitch.id, user.uid, myVote);
                        }}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                          myVote
                            ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-md hover:bg-emerald-500/30'
                            : 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.12)] text-white hover:bg-[rgb(var(--cl-accent-rgb)/0.24)]'
                        } disabled:cursor-default disabled:opacity-60`}
                        title={myVote ? 'Kliknij, aby cofnąć głos' : 'Kliknij, aby zagłosować'}
                      >
                        {myVote ? (
                          <Check className="h-4 w-4 text-emerald-300" />
                        ) : (
                          <ThumbsUp className="h-4 w-4" style={{ color: 'var(--cl-accent)' }} />
                        )}
                        <span>{myVote ? 'Zagłosowano' : 'Zagłosuj'}</span>
                        <span className="rounded-md bg-black/35 px-1.5 py-0.5 font-mono text-xs font-bold">
                          {voteCount}
                        </span>
                      </button>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">{pitch.title}</h3>
                      <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                        {pitch.tagline}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 text-xs text-slate-400">
                      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        Pętla 30s:
                      </span>
                      {pitch.coreLoopSteps.join(' → ')}
                    </div>

                    <p className="text-xs text-emerald-200/90">
                      <strong>Dlaczego dowieziemy:</strong> {pitch.whyWeShipIt}
                    </p>

                    <div className="flex flex-wrap gap-1">
                      {pitch.neededRoles.map((r) => (
                        <Badge key={r} variant="slate" mono>
                          {ROLE_SHORT_LABELS[r] ?? r}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-400">
                      <div className="flex flex-wrap items-center gap-3">
                        {pitch.lore && (
                          <span className="inline-flex items-center gap-1 text-purple-300">
                            <BookOpen className="h-3 w-3" />
                            Lore
                          </span>
                        )}
                        {pitch.devPlan && pitch.devPlan.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <ListChecks className="h-3 w-3" />
                            Plan: {pitch.devPlan.length} et.
                          </span>
                        )}
                        {pitch.gallery && pitch.gallery.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <ImageIcon className="h-3 w-3" />
                            Galeria: {pitch.gallery.length}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectedPitch(pitch)}
                        className="font-semibold hover:underline"
                        style={{ color: 'var(--cl-accent)' }}
                      >
                        Szczegóły, Lore & Plan →
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stopka karty */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {author && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={author.avatarUrl}
                        alt={author.displayName}
                        className="h-6 w-6 rounded object-cover"
                      />
                    )}
                    <span>
                      Autor: <strong className="text-slate-200">{author?.displayName ?? 'Twórca'}</strong>
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isPromoted &&
                      (pitch.promotedProjectSlug &&
                      projects.some((p) => p.slug === pitch.promotedProjectSlug) ? (
                        <Link href={`/projekty/${pitch.promotedProjectSlug}`}>
                          <Button variant="emerald" size="sm">
                            Otwórz projekt
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      ) : isAdmin ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            setConfirmState({
                              title: 'Przywrócić projekt z Giełdy?',
                              description: `Czy na pewno chcesz przywrócić „${pitch.title}” do Aktywnych Projektów wraz z lore, galerią i planem rozwoju?`,
                              confirmLabel: 'Przywróć do Projektów',
                              variant: 'primary',
                              action: () => promotePitchToProject(pitch),
                            })
                          }
                          title="Projekt nie istnieje w Aktywnych — kliknij, aby odtworzyć go z pełnymi danymi tego pomysłu"
                        >
                          <Rocket className="h-3.5 w-3.5" />
                          Przywróć do Projektów
                        </Button>
                      ) : null)}

                    {!isPromoted && isAdmin && (
                      <Button
                        variant="emerald"
                        size="sm"
                        onClick={() =>
                          setConfirmState({
                            title: 'Awansować pomysł do Aktywnych Projektów?',
                            description: `Czy na pewno chcesz awansować „${pitch.title}” do Aktywnych Projektów Cyklu #1?`,
                            confirmLabel: 'Awansuj do Projektów',
                            variant: 'primary',
                            action: () => promotePitchToProject(pitch),
                          })
                        }
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Awansuj do Projektów
                      </Button>
                    )}

                    {!isPromoted && (isAuthor || isAdmin) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingPitch(pitch);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edytuj
                      </Button>
                    )}

                    {(isAuthor || isAdmin) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setConfirmState({
                            title: 'Usunąć pomysł z Giełdy?',
                            description: `Czy na pewno chcesz trwale usunąć pomysł „${pitch.title}” z Giełdy Pomysłów? Tej operacji nie można cofnąć.`,
                            confirmLabel: 'Usuń pomysł',
                            variant: 'danger',
                            action: () => removePitch(pitch.id),
                          })
                        }
                        className="text-slate-500 hover:text-red-400"
                        title="Usuń pomysł"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Szczegółów Pomysłu */}
      <Modal
        open={Boolean(inspectedPitch)}
        onClose={() => setInspectedPitch(null)}
        title={inspectedPitch?.title ?? 'Szczegóły pomysłu'}
        subtitle={
          inspectedPitch
            ? `${inspectedPitch.setting ? `${inspectedPitch.setting} • ` : ''}${inspectedPitch.genre} • ${inspectedPitch.engine} • ${inspectedPitch.perspective} • Scope: ${inspectedPitch.scopeLevel}`
            : undefined
        }
        maxWidth="2xl"
      >
        {inspectedPitch && (() => {
          const votes = pitchVotes.filter((v) => v.pitchId === inspectedPitch.id);
          const myVote = user ? votes.some((v) => v.userId === user.uid) : false;
          const isPromoted = inspectedPitch.status === 'promoted';
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-200 leading-relaxed">{inspectedPitch.tagline}</p>
                <button
                  type="button"
                  disabled={isPromoted || !user}
                  onClick={() =>
                    user && toggleVoteOnPitch(inspectedPitch.id, user.uid, myVote)
                  }
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                    myVote
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white hover:bg-[rgb(var(--cl-accent-rgb)/0.25)]'
                  } disabled:opacity-60`}
                >
                  {myVote ? (
                    <Check className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <ThumbsUp className="h-4 w-4" style={{ color: 'var(--cl-accent)' }} />
                  )}
                  {myVote ? 'Zagłosowano' : 'Zagłosuj'} ({votes.length})
                </button>
              </div>

              {inspectedPitch.gallery && inspectedPitch.gallery.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-mono text-xs uppercase tracking-wider text-sky-400">
                    Galeria: Screeny & Concept Arty
                  </h4>
                  <MediaGalleryLightbox items={inspectedPitch.gallery} columnsClass="grid-cols-1 sm:grid-cols-2" />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-4 text-xs text-slate-300">
                  <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-sky-400">
                    Pętla 30 sekund
                  </span>
                  {inspectedPitch.coreLoopSteps.join(' → ')}
                </div>
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-4 text-xs text-emerald-100">
                  <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    Dlaczego to dowieziemy
                  </span>
                  {inspectedPitch.whyWeShipIt}
                </div>
              </div>

              {inspectedPitch.lore && (
                <div className="rounded-xl border border-purple-500/25 bg-purple-950/10 p-4">
                  <span className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-purple-300">
                    <BookOpen className="h-3.5 w-3.5" />
                    Lore i Świat Gry
                  </span>
                  <p className="whitespace-pre-line text-sm text-slate-200 leading-relaxed">
                    {inspectedPitch.lore}
                  </p>
                </div>
              )}

              {inspectedPitch.devPlan && inspectedPitch.devPlan.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-emerald-400">
                    <ListChecks className="h-4 w-4" />
                    Plan Developmentu
                  </h4>
                  <div className="grid gap-3 md:grid-cols-2">
                    {inspectedPitch.devPlan.map((phase, i) => (
                      <div
                        key={i}
                        className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-sky-400">
                            {phase.phase}
                          </span>
                          <span className="text-xs font-semibold text-white">{phase.title}</span>
                        </div>
                        <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
                          {phase.items.map((item, j) => (
                            <li key={j}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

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

      {user && (
        <CreatePitchModal
          open={modalOpen}
          authorId={user.uid}
          initialPitch={editingPitch}
          onClose={() => {
            setModalOpen(false);
            setEditingPitch(null);
          }}
          onSave={async (pitch: ProjectPitch) => savePitch(pitch)}
        />
      )}
    </div>
  );
}

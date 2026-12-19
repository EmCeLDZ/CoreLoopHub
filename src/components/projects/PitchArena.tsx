'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Lightbulb,
  LogIn,
  Pencil,
  Rocket,
  Search,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Trophy,
} from 'lucide-react';
import { ROLE_SHORT_LABELS, type ProjectPitch } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { CreatePitchModal } from '@/components/projects/CreatePitchModal';

const ENGINE_FILTERS = ['ALL', 'Dowolny', 'Unreal Engine 5', 'Unity', 'Godot'];

export function PitchArena() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openNewParam = searchParams.get('nowy') === '1';
  const { user, profile, isAdmin, isDemoMode, signInWithGoogle } = useAuth();
  const {
    users,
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
  const [showPromoted, setShowPromoted] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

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
    return projectPitches
      .filter((p) => {
        if (!showPromoted && p.status === 'promoted') return false;
        if (engineFilter !== 'ALL' && p.engine !== engineFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const ok =
            p.title.toLowerCase().includes(q) ||
            p.tagline.toLowerCase().includes(q) ||
            p.genre.toLowerCase().includes(q);
          if (!ok) return false;
        }
        return true;
      })
      .map((pitch) => {
        const votes = pitchVotes.filter((v) => v.pitchId === pitch.id);
        const myVote = user
          ? votes.some((v) => v.userId === user.uid)
          : false;
        return { pitch, voteCount: votes.length, myVote };
      })
      .sort((a, b) => b.voteCount - a.voteCount);
  }, [projectPitches, pitchVotes, showPromoted, engineFilter, search, user]);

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
          {rankedPitches.map(({ pitch, voteCount, myVote }, idx) => {
            const author = userMap.get(pitch.authorId);
            const isAuthor = Boolean(user && pitch.authorId === user.uid);
            const isPromoted = pitch.status === 'promoted';

            return (
              <Card
                key={pitch.id}
                glow
                className={`flex flex-col justify-between gap-4 ${
                  isPromoted
                    ? 'border-emerald-500/40 bg-emerald-950/10'
                    : idx === 0 && voteCount > 0
                    ? 'border-[rgb(var(--cl-accent-rgb)/0.45)]'
                    : ''
                }`}
              >
                <div className="space-y-3">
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
                        onClick={() =>
                          user && toggleVoteOnPitch(pitch.id, user.uid, myVote)
                        }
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

                  <div className="flex flex-wrap items-center gap-2">
                    {isPromoted && pitch.promotedProjectSlug && (
                      <Link href={`/projekty/${pitch.promotedProjectSlug}`}>
                        <Button variant="emerald" size="sm">
                          Otwórz projekt
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    )}

                    {!isPromoted && isAdmin && (
                      <Button
                        variant="emerald"
                        size="sm"
                        onClick={() => promotePitchToProject(pitch)}
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Awansuj do Projektów
                      </Button>
                    )}

                    {!isPromoted && isAuthor && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setModalOpen(true)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edytuj
                      </Button>
                    )}

                    {(isAuthor || isAdmin) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePitch(pitch.id)}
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

      {user && (
        <CreatePitchModal
          open={modalOpen}
          authorId={user.uid}
          initialPitch={myActivePitch}
          onClose={() => setModalOpen(false)}
          onSave={async (pitch: ProjectPitch) => savePitch(pitch)}
        />
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FolderArchive,
  FolderKanban,
  Handshake,
  HeartOff,
  LayoutDashboard,
  Lightbulb,
  MessageSquareHeart,
  Scale,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { DISCORD_URL, ROLE_SHORT_LABELS } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AutoGalleryCover } from '@/components/projects/AutoGalleryCover';

const RULES = [
  {
    icon: Handshake,
    title: 'Brak oceny na starcie',
    desc: 'Każdy przychodzi z własnej woli — niezależnie czy ma 10 lat doświadczenia, czy otwiera swój pierwszy silnik gry. Jeśli utkniesz, Twoim zadaniem jest głośno o tym powiedzieć, aż ktoś weźmie Cię pod skrzydła.',
  },
  {
    icon: MessageSquareHeart,
    title: 'Komunikacja > ego',
    desc: 'Obok skilla technicznego liczy się asertywność i komunikatywność — wychodzimy z naszych „lochów” i uczymy się realnej pracy zespołowej zamiast chować się przed feedbackiem.',
  },
  {
    icon: HeartOff,
    title: 'Zero dramy przy odpadaniu',
    desc: 'Brak etatu = pełne zrozumienie dla pracy, studiów i życia prywatnego. Jedyny wymóg to krótki komunikat na Discordzie lub w hubie, żeby nie blokować reszty ekipy.',
  },
  {
    icon: Scale,
    title: 'Zasada Fair Play (bez NDA)',
    desc: 'Własne assety, dźwięki i screeny z postępów możesz bez problemu wrzucać do portfolio. Nie udostępniamy jednak publicznie całych buildów ani źródeł poza CoreLoop bez zgody zespołu.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Box,
    title: 'Szkielet (Tydzień 1–2)',
    desc: 'Budujemy grywalny 30-sekundowy core loop / graybox na szarych blokach lub darmowych paczkach assetów. Najpierw sprawdzamy, czy gra w ogóle działa i daje frajdę.',
  },
  {
    step: '02',
    icon: FolderKanban,
    title: 'Atomowe Zadania (2–4h) + Pull System',
    desc: 'Nikt nikomu niczego nie narzuca. Wchodzisz na tablicę projektu i sam przejmujesz jedno małe zadanie z puli DO WZIĘCIA, dopasowane do Twojego czasu w ten weekend.',
  },
  {
    step: '03',
    icon: Clock,
    title: 'Anti-Blocker (48–72h) & Ewolucja Cykli',
    desc: 'Po 2–3 dniach ciszy zadanie wraca bezpiecznie do puli, żeby projekt nie stał. Po każdym cyklu robimy krótkie podsumowanie: co zostaje, a co wyrzucamy w kolejnym cyklu.',
  },
];

const HERO_HEADLINES = [
  'koniec z wiecznym prototypowaniem.',
  'od pomysłu do grywalnego buildu.',
  'małe zadania, realne gry.',
  'wspólny gamedev bez wypalenia.',
];

export default function HomePage() {
  const router = useRouter();
  const { user, signInWithGoogle } = useAuth();
  const [headlineIdx, setHeadlineIdx] = useState(0);
  const [headlinePhase, setHeadlinePhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    let swapTimer: number | undefined;
    const interval = window.setInterval(() => {
      setHeadlinePhase('out');
      swapTimer = window.setTimeout(() => {
        setHeadlineIdx((prev) => (prev + 1) % HERO_HEADLINES.length);
        setHeadlinePhase('in');
      }, 280);
    }, 4400);
    return () => {
      window.clearInterval(interval);
      if (swapTimer) window.clearTimeout(swapTimer);
    };
  }, []);
  const {
    projects,
    projectMembers,
    tasks,
    users,
    mentorships,
    projectPitches,
    pitchVotes,
    toggleVoteOnPitch,
  } = useData();
  const pitchCarouselRef = useRef<HTMLDivElement>(null);

  const openTasksCount = tasks.filter((t) => t.status === 'todo').length;
  const activeMentorships = mentorships.filter((m) => m.status === 'active').length;

  const rankedVotingPitches = useMemo(() => {
    const activeProjectSlugs = new Set(projects.map((p) => p.slug));
    const activeProjectTitles = new Set(
      projects.map((p) => p.title.trim().toLowerCase())
    );
    return projectPitches
      .filter((p) => {
        if (p.status !== 'voting') return false;
        if (p.promotedProjectSlug && activeProjectSlugs.has(p.promotedProjectSlug)) return false;
        if (activeProjectTitles.has(p.title.trim().toLowerCase())) return false;
        return true;
      })
      .map((pitch) => {
        const votes = pitchVotes.filter((v) => v.pitchId === pitch.id);
        const myVote = user ? votes.some((v) => v.userId === user.uid) : false;
        return { pitch, voteCount: votes.length, myVote };
      })
      .sort((a, b) => b.voteCount - a.voteCount);
  }, [projectPitches, pitchVotes, projects, user]);

  const scrollCarousel = (dir: -1 | 1) => {
    pitchCarouselRef.current?.scrollBy({
      left: dir * 380,
      behavior: 'smooth',
    });
  };

  const handleCharacterCta = async () => {
    if (user) {
      router.push('/postac');
      return;
    }
    await signInWithGoogle();
    router.push('/postac');
  };

  return (
    <div>
      {/* Hero z siatką Unreal Blueprint + Next-Gen HUD */}
      <section className="bg-blueprint-grid relative overflow-hidden border-b border-slate-800/90 py-16 sm:py-24">
        {/* Ambient glow orbs */}
        <div
          aria-hidden="true"
          className="animate-float-orb pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full blur-[110px]"
          style={{ backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.22)' }}
        />
        <div
          aria-hidden="true"
          className="animate-float-orb pointer-events-none absolute -bottom-24 right-1/5 h-64 w-64 rounded-full blur-[110px]"
          style={{
            backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.14)',
            animationDelay: '3s',
          }}
        />
        {/* Subtelny skaner HUD */}
        <div
          aria-hidden="true"
          className="animate-scanline pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-[rgb(var(--cl-accent-rgb)/0.08)] to-transparent"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="animate-fade-up max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="sky"
                mono
                className="border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.12)] text-white"
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                    style={{ backgroundColor: 'var(--cl-accent)' }}
                  />
                  <span
                    className="relative inline-flex h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--cl-accent)' }}
                  />
                </span>
                CYKL #1 • PO GODZINACH • KAŻDY SILNIK
              </Badge>
              <Badge variant="emerald" mono>
                <Sparkles className="h-3.5 w-3.5" />
                OPEN-SOURCE GAMEDEV • KRÓTKIE CYKLE
              </Badge>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
              <span className="block">CoreLoop Project —</span>
              <span className="relative flex min-h-[2.45em] items-center sm:min-h-[2.25em]">
                <span
                  key={`${headlineIdx}-${headlinePhase}`}
                  className={`inline-block bg-clip-text text-transparent ${
                    headlinePhase === 'out' ? 'animate-glitch-out' : 'animate-glitch-in'
                  }`}
                  style={{
                    backgroundImage:
                      'var(--cl-accent-gradient, linear-gradient(90deg, var(--cl-accent), #e2e8f0 95%))',
                  }}
                >
                  {HERO_HEADLINES[headlineIdx]}
                </span>
              </span>
              <span className="block">Kończymy małe gry w krótkich cyklach.</span>
            </h1>

            <p className="text-base text-slate-300 sm:text-lg leading-relaxed">
              Kolaboracyjna inicjatywa gamedevowa tworzona po godzinach i w weekendy. Uczymy się
              realnej współpracy, budujemy konkretne gry do portfolio i wypychamy grywalne buildy
              zamiast kolejnych niedokończonych folderów na dysku.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" variant="primary" onClick={handleCharacterCta}>
                <UserPlus className="h-5 w-5" />
                Stwórz swoją postać
              </Button>
              <Link href="/projekty">
                <Button size="lg" variant="secondary">
                  Zobacz projekty
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
                <Button size="lg" variant="outline">
                  Discord CoreLoop
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            </div>

            {/* Pasek szybkiego dostępu i statystyk na żywo */}
            <div className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/projekty"
                className="nextgen-card nextgen-card-glow rounded-xl border border-slate-800/90 p-3.5"
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Aktywne projekty
                </span>
                <span
                  className="mt-0.5 block font-mono text-2xl font-bold"
                  style={{ color: 'var(--cl-accent)' }}
                >
                  {projects.length}
                </span>
              </Link>
              <Link
                href="/centrum"
                className="nextgen-card nextgen-card-glow rounded-xl border border-slate-800/90 p-3.5"
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Wolne zadania 2–4h
                </span>
                <span className="mt-0.5 block font-mono text-2xl font-bold text-emerald-400">
                  {openTasksCount}
                </span>
              </Link>
              <Link
                href="/centrum?tab=mentoring"
                className="nextgen-card nextgen-card-glow rounded-xl border border-slate-800/90 p-3.5"
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Pary mentorskie
                </span>
                <span className="mt-0.5 block font-mono text-2xl font-bold text-amber-400">
                  {activeMentorships}
                </span>
              </Link>
              <Link
                href="/assety"
                className="nextgen-card nextgen-card-glow rounded-xl border border-slate-800/90 p-3.5"
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Twórcy w ekipie
                </span>
                <span className="mt-0.5 block font-mono text-2xl font-bold text-white">
                  {users.length || projectMembers.length}
                </span>
              </Link>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link href="/centrum">
                <Button variant="ghost" size="sm">
                  <LayoutDashboard className="h-4 w-4" />
                  Centrum Operacyjne & Mentorstwo
                </Button>
              </Link>
              <Link href="/assety">
                <Button variant="ghost" size="sm">
                  <FolderArchive className="h-4 w-4" />
                  Centralny Magazyn Assetów
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Zasady Gry */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl space-y-2">
          <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
            Czym jesteśmy / Zasady Gry
          </span>
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Proste reguły, dzięki którym zespoły nie rozpadają się po pierwszym tygodniu
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {RULES.map((rule, idx) => {
            const Icon = rule.icon;
            return (
              <Card
                key={rule.title}
                glow
                className="animate-fade-up flex gap-4"
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: 'rgb(var(--cl-accent-rgb) / 0.35)',
                    backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.12)',
                    color: 'var(--cl-accent)',
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">{rule.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{rule.desc}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Workflow v1.0 */}
      <section className="border-y border-slate-800/80 bg-[#0d111a] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Jak pracujemy • Workflow v1.0
              </span>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Od szarych bloków do grywalnego buildu w 3 krokach
              </h2>
            </div>
            <Link href="/hub">
              <Button variant="outline" size="sm">
                Zobacz ankiety i podsumowania Cyklu #1
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.step}
                  glow
                  className="animate-fade-up relative flex flex-col gap-4 border-slate-800"
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-lg border px-2.5 py-1 font-mono text-xs font-bold text-white"
                      style={{
                        borderColor: 'rgb(var(--cl-accent-rgb) / 0.45)',
                        backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.14)',
                      }}
                    >
                      KROK {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Karuzela Giełdy Pomysłów z głosowaniem na żywo */}
      <section className="border-b border-slate-800/80 bg-[#0b0f18] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <span
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest"
                style={{ color: 'var(--cl-accent)' }}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Giełda Pomysłów • Głosowanie na żywo
              </span>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Przewiń koncepcje i zagłosuj na kolejną grę
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {rankedVotingPitches.length > 2 && (
                <div className="hidden items-center gap-1.5 sm:flex">
                  <button
                    type="button"
                    onClick={() => scrollCarousel(-1)}
                    className="rounded-lg border border-slate-800 bg-[var(--cl-bg-surface)] p-2 text-slate-300 transition-colors hover:border-[var(--cl-accent)] hover:text-white"
                    aria-label="Przewiń w lewo"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCarousel(1)}
                    className="rounded-lg border border-slate-800 bg-[var(--cl-bg-surface)] p-2 text-slate-300 transition-colors hover:border-[var(--cl-accent)] hover:text-white"
                    aria-label="Przewiń w prawo"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
              <Link href="/projekty?tab=pitches&nowy=1">
                <Button variant="primary" size="sm">
                  <Lightbulb className="h-4 w-4" />
                  Zgłoś pomysł
                </Button>
              </Link>
              <Link href="/projekty?tab=pitches">
                <Button variant="outline" size="sm">
                  Giełda ({rankedVotingPitches.length})
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          {rankedVotingPitches.length === 0 ? (
            <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <h3 className="text-base font-bold text-white">
                  Giełda czeka na kolejne pomysły społeczności
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Masz pomysł na małą, grywalną pętlę? Wrzuć go do głosowania.
                </p>
              </div>
              <Link href="/projekty?tab=pitches&nowy=1">
                <Button variant="outline" size="sm">
                  Wrzuć do głosowania
                </Button>
              </Link>
            </Card>
          ) : (
            <div
              ref={pitchCarouselRef}
              className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 pt-1"
            >
              {rankedVotingPitches.map(({ pitch, voteCount, myVote }, idx) => (
                <Card
                  key={pitch.id}
                  glow
                  onClick={() => router.push(`/projekty?tab=pitches&pitch=${pitch.id}`)}
                  className="flex w-[310px] shrink-0 cursor-pointer snap-start flex-col justify-between gap-4 overflow-hidden sm:w-[370px]"
                >
                  <div className="space-y-3">
                    {pitch.gallery && pitch.gallery.length > 0 && (
                      <div className="-mx-5 -mt-5 mb-1 overflow-hidden border-b border-slate-800 sm:-mx-6 sm:-mt-6">
                        <AutoGalleryCover
                          items={pitch.gallery}
                          alt={pitch.title}
                          className="h-32 w-full"
                        />
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {idx < 3 && voteCount > 0 && (
                          <Badge variant="amber" mono>
                            <Trophy className="h-3 w-3" />#{idx + 1} TOP
                          </Badge>
                        )}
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

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!user) {
                            void signInWithGoogle();
                            return;
                          }
                          void toggleVoteOnPitch(pitch.id, user.uid, myVote);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                          myVote
                            ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow hover:bg-emerald-500/30'
                            : 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.12)] text-white hover:bg-[rgb(var(--cl-accent-rgb)/0.24)]'
                        }`}
                        title={
                          user
                            ? myVote
                              ? 'Kliknij, aby cofnąć głos'
                              : 'Kliknij, aby zagłosować'
                            : 'Zaloguj się, aby zagłosować'
                        }
                      >
                        {myVote ? (
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <ThumbsUp className="h-3.5 w-3.5" style={{ color: 'var(--cl-accent)' }} />
                        )}
                        <span>{myVote ? 'Twój głos' : 'Zagłosuj'}</span>
                        <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-xs font-bold">
                          {voteCount}
                        </span>
                      </button>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">{pitch.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-300 leading-relaxed">
                        {pitch.tagline}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-2.5 text-xs text-slate-400">
                      <span
                        className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                        style={{ color: 'var(--cl-accent)' }}
                      >
                        Pętla 30s
                      </span>
                      <p className="line-clamp-2">{pitch.coreLoopSteps.join(' → ')}</p>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {pitch.neededRoles.slice(0, 4).map((r) => (
                        <Badge key={r} variant="slate" mono>
                          {ROLE_SHORT_LABELS[r] ?? r}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
                    <span className="truncate text-slate-400">
                      {pitch.genre}
                    </span>
                    <Link
                      href={`/projekty?tab=pitches&pitch=${pitch.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-mono font-semibold hover:underline"
                      style={{ color: 'var(--cl-accent)' }}
                    >
                      Szczegóły
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Podgląd aktywnych projektów */}
      {projects.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              Aktywne Projekty w Produkcji
            </span>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Gry, nad którymi ekipa aktualnie pracuje
            </h2>
          </div>
          <Link href="/projekty">
            <Button variant="secondary" size="sm">
              Wszystkie projekty
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {projects.slice(0, 3).map((proj) => {
            const membersCount = projectMembers.filter((m) => m.projectId === proj.id).length;
            return (
              <Card
                key={proj.id}
                glow
                onClick={() => router.push(`/projekty/${proj.slug}`)}
                className="flex cursor-pointer flex-col justify-between gap-5 overflow-hidden"
              >
                <div className="space-y-3">
                  {proj.gallery && proj.gallery.length > 0 && (
                    <div className="-mx-5 -mt-5 mb-1 overflow-hidden border-b border-slate-800 sm:-mx-6 sm:-mt-6">
                      <AutoGalleryCover
                        items={proj.gallery}
                        alt={proj.title}
                        className="h-44 w-full"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={proj.status === 'Aktywny — Cykl #1' ? 'emerald' : 'sky'}
                    >
                      {proj.status}
                    </Badge>
                    <span className="font-mono text-xs text-slate-400">
                      {proj.perspective} • {proj.scopeLevel}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white">{proj.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{proj.tagline}</p>

                  <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3 text-xs text-slate-400">
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-sky-400">
                      Dlaczego dowieziemy
                    </span>
                    {proj.whyWeShipIt}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {proj.neededRoles.slice(0, 4).map((r) => (
                      <Badge key={r} variant="slate" mono>
                        {ROLE_SHORT_LABELS[r] ?? r}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    {membersCount} osób w składzie
                  </span>
                  <Link
                    href={`/projekty/${proj.slug}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button variant="primary" size="sm">
                      Wejdź do projektu
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
}

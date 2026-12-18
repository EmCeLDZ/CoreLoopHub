'use client';

import React from 'react';
import { LogIn, ShieldAlert, UserCircle2 } from 'lucide-react';
import { PRESET_AVATARS, type UserProfile } from '@/types';
import { SEED_USERS } from '@/lib/seedData';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { CharacterEditor } from '@/components/character/CharacterEditor';

export default function PostacPage() {
  const { user, profile, loading, isDemoMode, signInWithGoogle } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-[520px] lg:col-span-7" />
          <Skeleton className="h-[520px] lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (isDemoMode) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-100">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <strong>Podgląd Kreatora Postaci RPG (Tryb Demo):</strong> edytujesz lokalny
              podgląd przykładowej karty postaci. Aby zapisać własną postać na stałe w chmurze,
              podłącz Firebase w <code className="font-mono">.env.local</code> i zaloguj się
              kontem Google.
            </div>
          </div>
        </div>
        <CharacterEditor initialProfile={SEED_USERS[0]} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="space-y-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-500/40 bg-sky-500/15 text-sky-400">
            <UserCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">
              Stwórz swoją Kartę Postaci CoreLoop
            </h1>
            <p className="mx-auto max-w-md text-sm text-slate-400 leading-relaxed">
              Zaloguj się kontem Google, aby ustawić swoje role, statystyki RPG, skille,
              dostępność godzinową oraz tryb mentora. Po zapisaniu będziesz mógł dołączać do
              projektów i przejmować zadania 2–4h.
            </p>
          </div>
          <div>
            <Button size="lg" onClick={signInWithGoogle}>
              <LogIn className="h-5 w-5" />
              Zaloguj przez Google
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const fallbackProfile: UserProfile = profile ?? {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName || 'Nowy Twórca',
    discordHandle: '',
    avatarUrl: user.photoURL || PRESET_AVATARS[0].url,
    bio: '',
    portfolioLinks: {},
    primaryRole: 'Inna / dopiero szukam ścieżki',
    secondaryRoles: [],
    experienceLevel: 'Nowicjusz',
    experienceDetails: '',
    stats: {
      tech: 5,
      art: 5,
      design: 5,
      audio: 3,
      communication: 7,
      organization: 6,
    },
    skills: [],
    hoursPerWeek: 6,
    preferredTimes: ['Dni robocze wieczorem (18:00–23:00)'],
    timezone: 'Europe/Warsaw (CET)',
    isMentor: false,
    mentoringTopics: '',
    needsMentor: true,
    availabilityStatus: 'Aktywny',
    appRole: 'member',
    hasCompletedProfile: false,
    updatedAt: new Date().toISOString(),
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
          Karta Bohatera Gamedevu
        </span>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Kreator i Profil Twojej Postaci
        </h1>
        <p className="text-sm text-slate-400">
          Twoje dane zapisują się w Firestore i są widoczne dla reszty ekipy w katalogu oraz w
          projektach.
        </p>
      </div>

      <CharacterEditor initialProfile={fallbackProfile} />
    </div>
  );
}

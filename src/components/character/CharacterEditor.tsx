'use client';

import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Save, Sparkles, X } from 'lucide-react';
import {
  AVAILABILITY_STATUSES,
  EXPERIENCE_LEVELS,
  GAME_ROLES,
  PREFERRED_TIMES_OPTIONS,
  PRESET_AVATARS,
  SUGGESTED_SKILLS,
  type AvailabilityStatus,
  type CharacterStats,
  type ExperienceLevel,
  type GameRole,
  type UserProfile,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { sanitizeSafeUrl } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CharacterCard } from '@/components/character/CharacterCard';

interface CharacterEditorProps {
  initialProfile: UserProfile;
}

const STAT_CONFIG: { key: keyof CharacterStats; label: string; hint: string }[] = [
  { key: 'tech', label: 'Technologia / Silnik & Kod', hint: 'UE5, Blueprints, C++, Unity, Git' },
  { key: 'art', label: 'Art & Wizualia (2D/3D/UI)', hint: 'Modele, tekstury, UI, animacje, VFX' },
  { key: 'design', label: 'Game Design & Mechaniki', hint: 'Core loop, level design, narrative, balans' },
  { key: 'audio', label: 'Audio & Klimat', hint: 'SFX, muzyka, FMOD, MetaSounds' },
  { key: 'communication', label: 'Komunikacja & Praca Zespołowa', hint: 'Feedback, pytania o blokery, zero ego' },
  { key: 'organization', label: 'Organizacja & Dowiezienie', hint: 'Atomowe zadania, dowożenie do końca' },
];

export function CharacterEditor({ initialProfile }: CharacterEditorProps) {
  const { user } = useAuth();
  const {
    saveProfile,
    projects,
    projectMembers,
    teams,
    getUserXp,
  } = useData();
  const { showToast } = useToast();

  const [form, setForm] = useState<UserProfile>(initialProfile);
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(initialProfile);
  }, [initialProfile]);

  const userMemberships = projectMembers.filter((m) => m.userId === form.uid);
  const userTeams = teams.filter((t) => t.members.some((m) => m.userId === form.uid));
  const userProjects = projects.filter((proj) =>
    userMemberships.some((m) => m.projectId === proj.id)
  );
  const xpInfo = getUserXp(form);

  const toggleSecondaryRole = (role: GameRole) => {
    if (role === form.primaryRole) return;
    setForm((prev) => ({
      ...prev,
      secondaryRoles: prev.secondaryRoles.includes(role)
        ? prev.secondaryRoles.filter((r) => r !== role)
        : [...prev.secondaryRoles, role],
    }));
  };

  const togglePreferredTime = (slot: string) => {
    setForm((prev) => ({
      ...prev,
      preferredTimes: prev.preferredTimes.includes(slot)
        ? prev.preferredTimes.filter((t) => t !== slot)
        : [...prev.preferredTimes, slot],
    }));
  };

  const toggleMentorRole = (role: GameRole) => {
    setForm((prev) => {
      const current = prev.mentorRoles ?? [];
      const next = current.includes(role)
        ? current.filter((r) => r !== role)
        : [...current, role];
      return { ...prev, mentorRoles: next };
    });
  };

  const toggleWantedMentorRole = (role: GameRole) => {
    setForm((prev) => {
      const current = prev.wantedMentorRoles ?? [];
      const next = current.includes(role)
        ? current.filter((r) => r !== role)
        : [...current, role];
      return { ...prev, wantedMentorRoles: next };
    });
  };

  const addSkill = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (form.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, clean] }));
    setSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.displayName.trim()) {
      showToast('Podaj swój nick / nazwę postaci', 'warning');
      return;
    }
    setSaving(true);
    const safeAvatar =
      sanitizeSafeUrl(form.avatarUrl, true) || user?.photoURL || PRESET_AVATARS[0].url;
    await saveProfile({
      ...form,
      displayName: form.displayName.trim(),
      discordHandle: form.discordHandle.trim(),
      avatarUrl: safeAvatar,
      bio: form.bio.trim(),
      portfolioLinks: {
        artstation: sanitizeSafeUrl(form.portfolioLinks.artstation) ?? '',
        github: sanitizeSafeUrl(form.portfolioLinks.github) ?? '',
        itch: sanitizeSafeUrl(form.portfolioLinks.itch) ?? '',
        soundcloud: sanitizeSafeUrl(form.portfolioLinks.soundcloud) ?? '',
      },
      appRole: form.appRole,
      hasCompletedProfile: true,
      updatedAt: new Date().toISOString(),
    });
    setSaving(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
        {/* Podstawowe dane */}
        <Card className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">1. Dane Podstawowe & Awatar</h2>
              <p className="text-xs text-slate-400">Widoczne na Twojej karcie w katalogu Ekipy.</p>
            </div>
            <Sparkles className="h-5 w-5 text-sky-400" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nick / Nazwa wyświetlana *
              </label>
              <input
                type="text"
                required
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="np. EmCe"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nick na Discordzie
              </label>
              <input
                type="text"
                value={form.discordHandle}
                onChange={(e) => setForm({ ...form, discordHandle: e.target.value })}
                placeholder="np. @emce_ue"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-slate-300">
                Awatar (wybierz ikonę RPG, wklej własny URL lub kliknij ponownie, aby odznaczyć)
              </label>
              {user?.photoURL && form.avatarUrl !== user.photoURL && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, avatarUrl: user.photoURL || '' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:border-sky-500/60 hover:text-sky-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  Przywróć awatar Google
                </button>
              )}
            </div>
            <div className="mb-3 flex flex-wrap gap-2.5">
              {PRESET_AVATARS.map((preset) => {
                const isSelected = form.avatarUrl === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        avatarUrl: isSelected ? user?.photoURL || '' : preset.url,
                      })
                    }
                    title={isSelected ? 'Kliknij, aby odznaczyć ikonę' : `Wybierz: ${preset.label}`}
                    className={`flex items-center gap-2 rounded-lg border p-1.5 text-xs transition-all ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preset.url} alt={preset.label} className="h-7 w-7 rounded" />
                    <span className="pr-1 font-mono">{preset.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                placeholder="https://... (puste = domyślny awatar Google)"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-slate-300 focus:border-sky-500 focus:outline-none"
              />
              {form.avatarUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, avatarUrl: '' })}
                  title="Wyczyść URL awatara"
                  className="shrink-0 rounded-lg border border-slate-700 bg-[#0b0e14] p-2 text-slate-400 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Krótkie bio / motto gamedevowe
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Co lubisz robić w grach, w czym czujesz się najlepiej albo czego chcesz się nauczyć w Cyklu #1?"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">GitHub (opcjonalnie)</label>
              <input
                type="url"
                value={form.portfolioLinks.github ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    portfolioLinks: { ...form.portfolioLinks, github: e.target.value },
                  })
                }
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">ArtStation (opcjonalnie)</label>
              <input
                type="url"
                value={form.portfolioLinks.artstation ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    portfolioLinks: { ...form.portfolioLinks, artstation: e.target.value },
                  })
                }
                placeholder="https://artstation.com/..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">itch.io (opcjonalnie)</label>
              <input
                type="url"
                value={form.portfolioLinks.itch ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    portfolioLinks: { ...form.portfolioLinks, itch: e.target.value },
                  })
                }
                placeholder="https://twoj-nick.itch.io"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">SoundCloud (opcjonalnie)</label>
              <input
                type="url"
                value={form.portfolioLinks.soundcloud ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    portfolioLinks: { ...form.portfolioLinks, soundcloud: e.target.value },
                  })
                }
                placeholder="https://soundcloud.com/..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </Card>

        {/* Role i Poziom */}
        <Card className="space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">2. Klasa Postaci i Doświadczenie</h2>
            <p className="text-xs text-slate-400">
              Wybierz główną rolę oraz role poboczne, w których możesz okazjonalnie pomóc.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Rola główna</label>
            <select
              value={form.primaryRole}
              onChange={(e) => {
                const nextPrimary = e.target.value as GameRole;
                setForm((prev) => ({
                  ...prev,
                  primaryRole: nextPrimary,
                  secondaryRoles: prev.secondaryRoles.filter((r) => r !== nextPrimary),
                }));
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              {GAME_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-300">
              Role poboczne (wielokrotny wybór)
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {GAME_ROLES.filter((r) => r !== form.primaryRole).map((role) => {
                const active = form.secondaryRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleSecondaryRole(role)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Poziom doświadczenia
              </label>
              <select
                value={form.experienceLevel}
                onChange={(e) =>
                  setForm({ ...form, experienceLevel: e.target.value as ExperienceLevel })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Lata / opis praktyki
              </label>
              <input
                type="text"
                value={form.experienceDetails}
                onChange={(e) => setForm({ ...form, experienceDetails: e.target.value })}
                placeholder="np. 2 game jamy, podstawy UE5"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </Card>

        {/* Statystyki RPG */}
        <Card className="space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">3. Atrybuty Postaci (1–10)</h2>
            <p className="text-xs text-slate-400">
              Ustaw szczerą samoocenę — nie oceniamy na starcie, to pomaga dobierać pary mentorów i zadania.
            </p>
          </div>

          <div className="space-y-4">
            {STAT_CONFIG.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium text-slate-200">{item.label}</span>
                    <span className="ml-2 text-slate-500">{item.hint}</span>
                  </div>
                  <span className="font-mono text-sm font-bold text-sky-400">
                    {form.stats[item.key]} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={form.stats[item.key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      stats: { ...form.stats, [item.key]: Number(e.target.value) },
                    })
                  }
                  className="h-2 w-full cursor-pointer accent-sky-400"
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Drzewko skilli */}
        <Card className="space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">4. Drzewko Skilli i Narzędzi</h2>
            <p className="text-xs text-slate-400">Dodaj silniki, programy i narzędzia, w których działasz.</p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Wpisz własny tag (np. MetaSounds) i naciśnij Enter"
              className="flex-1 rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
            <Button type="button" variant="secondary" onClick={() => addSkill(skillInput)}>
              <Plus className="h-4 w-4" />
              Dodaj
            </Button>
          </div>

          {form.skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="rounded hover:bg-sky-500/20"
                    aria-label={`Usuń ${skill}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Szybkie podpowiedzi:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.filter((s) => !form.skills.includes(s)).map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => addSkill(skill)}
                  className="rounded border border-slate-800 bg-[#0b0e14] px-2 py-1 font-mono text-[11px] text-slate-400 transition-colors hover:border-sky-500/40 hover:text-sky-300"
                >
                  + {skill}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Dostępność i Tryb Mentorski */}
        <Card className="space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">5. Dostępność i Tryb Mentorski</h2>
            <p className="text-xs text-slate-400">
              Praca po godzinach / w weekendy — powiedz otwarcie, ile realnie masz czasu.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">Godziny tygodniowo</span>
              <span className="font-mono text-sm font-bold text-sky-400">
                {form.hoursPerWeek >= 20 ? '20h+ / tydz.' : `${form.hoursPerWeek}h / tydz.`}
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={20}
              value={form.hoursPerWeek}
              onChange={(e) => setForm({ ...form, hoursPerWeek: Number(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-sky-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-300">
              Preferowane dni i pory
            </label>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_TIMES_OPTIONS.map((slot) => {
                const active = form.preferredTimes.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => togglePreferredTime(slot)}
                    className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                      active
                        ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Status aktywności
              </label>
              <select
                value={form.availabilityStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    availabilityStatus: e.target.value as AvailabilityStatus,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {AVAILABILITY_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Strefa czasowa
              </label>
              <input
                type="text"
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0b0e14] p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={form.isMentor}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setForm((prev) => ({
                    ...prev,
                    isMentor: checked,
                    mentorRoles:
                      checked && (!prev.mentorRoles || prev.mentorRoles.length === 0)
                        ? [prev.primaryRole]
                        : prev.mentorRoles,
                  }));
                }}
                className="mt-0.5 h-4 w-4 accent-emerald-400"
              />
              <div>
                <span className="block text-sm font-medium text-emerald-300">
                  Chcę uczyć i brać pod skrzydła innych (Mentor)
                </span>
                <span className="block text-xs text-slate-400">
                  Wybierz kategorie, w których możesz wspierać innych.
                </span>
              </div>
            </label>

            {form.isMentor && (
              <div className="space-y-3 pl-7">
                <div>
                  <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-emerald-400/90">
                    Kategorie, w których mentoruję:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {GAME_ROLES.map((role) => {
                      const active = (form.mentorRoles ?? []).includes(role);
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => toggleMentorRole(role)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                            active
                              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                              : 'border-slate-800 bg-[#111622] text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {role}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <input
                  type="text"
                  value={form.mentoringTopics}
                  onChange={(e) => setForm({ ...form, mentoringTopics: e.target.value })}
                  placeholder="Konkretne tematy (np. Blueprints, Git LFS, Blender UV, miks audio)"
                  className="w-full rounded-lg border border-slate-700 bg-[#111622] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-3 border-t border-slate-800/80 pt-3">
              <input
                type="checkbox"
                checked={form.needsMentor}
                onChange={(e) => setForm({ ...form, needsMentor: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-amber-400"
              />
              <div>
                <span className="block text-sm font-medium text-amber-300">
                  Szukam mentora w wybranej kategorii / potrzebuję wdrożenia
                </span>
                <span className="block text-xs text-slate-400">
                  Możesz być mentorem w jednej dziedzinie i jednocześnie szukać wsparcia w innej.
                </span>
              </div>
            </label>

            {form.needsMentor && (
              <div className="space-y-1.5 pl-7">
                <p className="font-mono text-[11px] uppercase tracking-wider text-amber-400/90">
                  Kategorie, w których szukam mentora:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {GAME_ROLES.map((role) => {
                    const active = (form.wantedMentorRoles ?? []).includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleWantedMentorRole(role)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                          active
                            ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                            : 'border-slate-800 bg-[#111622] text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Zapisywanie...' : 'Zapisz Kartę Postaci'}
          </Button>
        </div>
      </form>

      {/* Podgląd na żywo */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-wider text-sky-400">
              Podgląd Karty Postaci (Na żywo)
            </span>
            <span className="font-mono text-xs text-slate-500">RPG Sheet v1.0</span>
          </div>
          <CharacterCard
            profile={form}
            projects={userProjects}
            memberships={userMemberships}
            teams={userTeams}
            xpInfo={xpInfo}
            compact={false}
            showRadar
          />
        </div>
      </div>
    </div>
  );
}

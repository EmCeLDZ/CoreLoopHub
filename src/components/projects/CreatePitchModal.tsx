'use client';

import React, { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import {
  GAME_ROLES,
  GAME_SETTINGS,
  ROLE_SHORT_LABELS,
  type DevPlanPhase,
  type GameRole,
  type ProjectMediaItem,
  type ProjectPitch,
  type ProjectScopeLevel,
} from '@/types';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { MediaGalleryInput } from '@/components/projects/MediaGalleryInput';
import { DevPlanEditor } from '@/components/projects/DevPlanEditor';

interface CreatePitchModalProps {
  open: boolean;
  authorId: string;
  initialPitch?: ProjectPitch | null;
  onClose: () => void;
  onSave: (pitch: ProjectPitch) => Promise<boolean>;
}

const ENGINES = ['Dowolny', 'Unreal Engine 5', 'Unity', 'Godot'];
const PERSPECTIVES = ['FPP', 'TPP', 'Top-Down', '2D', 'Izometryczna'];
const PITCH_DRAFT_KEY = 'coreloop_pitch_draft';

interface PitchDraft {
  title: string;
  tagline: string;
  genre: string;
  setting: string;
  lore: string;
  gallery: ProjectMediaItem[];
  devPlan: DevPlanPhase[];
  perspective: string;
  engine: string;
  scopeLevel: ProjectScopeLevel;
  coreLoopText: string;
  whyWeShipIt: string;
  neededRoles: GameRole[];
}

const DEFAULT_DEV_PLAN: DevPlanPhase[] = [
  {
    phase: 'Tydzień 1–2',
    title: 'Graybox & Core Loop',
    items: ['Grywalna pętla 30 sekund na prostych bryłach'],
  },
  {
    phase: 'Tydzień 3–4',
    title: 'Assety, Audio & Playtest',
    items: ['Podmiana grafik, podstawowe SFX i test z ekipą'],
  },
];

function clearPitchDraft() {
  try {
    sessionStorage.removeItem(PITCH_DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function CreatePitchModal({
  open,
  authorId,
  initialPitch,
  onClose,
  onSave,
}: CreatePitchModalProps) {
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [genre, setGenre] = useState('Akcja / Survival');
  const [setting, setSetting] = useState<string>(GAME_SETTINGS[0]);
  const [lore, setLore] = useState('');
  const [gallery, setGallery] = useState<ProjectMediaItem[]>([]);
  const [devPlan, setDevPlan] = useState<DevPlanPhase[]>(DEFAULT_DEV_PLAN);
  const [perspective, setPerspective] = useState('TPP');
  const [engine, setEngine] = useState('Dowolny');
  const [scopeLevel, setScopeLevel] = useState<ProjectScopeLevel>('Mały');
  const [coreLoopText, setCoreLoopText] = useState(
    'Wejdź do lokacji\nWykonaj krótkie wyzwanie\nWróć i odblokuj ulepszenie'
  );
  const [whyWeShipIt, setWhyWeShipIt] = useState('');
  const [neededRoles, setNeededRoles] = useState<GameRole[]>([
    'Programowanie — Unreal Engine (Blueprints / C++)',
    'Grafika 3D / Modele / Tekstury',
    'Game Design / Level Design',
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialPitch) {
      setTitle(initialPitch.title);
      setTagline(initialPitch.tagline);
      setGenre(initialPitch.genre);
      setSetting(initialPitch.setting || GAME_SETTINGS[0]);
      setLore(initialPitch.lore || '');
      setGallery(initialPitch.gallery ?? []);
      setDevPlan(
        initialPitch.devPlan && initialPitch.devPlan.length > 0
          ? initialPitch.devPlan
          : DEFAULT_DEV_PLAN
      );
      setPerspective(initialPitch.perspective);
      setEngine(initialPitch.engine);
      setScopeLevel(initialPitch.scopeLevel);
      setCoreLoopText(initialPitch.coreLoopSteps.join('\n'));
      setWhyWeShipIt(initialPitch.whyWeShipIt);
      setNeededRoles(initialPitch.neededRoles);
      return;
    }
    try {
      const raw = sessionStorage.getItem(PITCH_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<PitchDraft>;
        setTitle(typeof draft.title === 'string' ? draft.title : '');
        setTagline(typeof draft.tagline === 'string' ? draft.tagline : '');
        setGenre(typeof draft.genre === 'string' ? draft.genre : 'Akcja / Survival');
        setSetting(typeof draft.setting === 'string' ? draft.setting : GAME_SETTINGS[0]);
        setLore(typeof draft.lore === 'string' ? draft.lore : '');
        setGallery(Array.isArray(draft.gallery) ? draft.gallery : []);
        setDevPlan(
          Array.isArray(draft.devPlan) && draft.devPlan.length > 0
            ? draft.devPlan
            : DEFAULT_DEV_PLAN
        );
        setPerspective(typeof draft.perspective === 'string' ? draft.perspective : 'TPP');
        setEngine(typeof draft.engine === 'string' ? draft.engine : 'Dowolny');
        setScopeLevel(
          draft.scopeLevel === 'Kompaktowy' || draft.scopeLevel === 'Mały' || draft.scopeLevel === 'Średni'
            ? draft.scopeLevel
            : 'Mały'
        );
        setCoreLoopText(
          typeof draft.coreLoopText === 'string'
            ? draft.coreLoopText
            : 'Wejdź do lokacji\nWykonaj krótkie wyzwanie\nWróć i odblokuj ulepszenie'
        );
        setWhyWeShipIt(typeof draft.whyWeShipIt === 'string' ? draft.whyWeShipIt : '');
        if (Array.isArray(draft.neededRoles) && draft.neededRoles.length > 0) {
          setNeededRoles(draft.neededRoles);
        }
        return;
      }
    } catch {
      // ignore corrupted draft
    }
    setTitle('');
    setTagline('');
    setGenre('Akcja / Survival');
    setSetting(GAME_SETTINGS[0]);
    setLore('');
    setGallery([]);
    setDevPlan(DEFAULT_DEV_PLAN);
    setPerspective('TPP');
    setEngine('Dowolny');
    setScopeLevel('Mały');
    setCoreLoopText(
      'Wejdź do lokacji\nWykonaj krótkie wyzwanie\nWróć i odblokuj ulepszenie'
    );
    setWhyWeShipIt('');
  }, [open, initialPitch]);

  useEffect(() => {
    if (!open || initialPitch) return;
    const hasContent = Boolean(
      title.trim() || tagline.trim() || whyWeShipIt.trim() || lore.trim() || gallery.length > 0
    );
    if (!hasContent) return;
    try {
      const draft: PitchDraft = {
        title,
        tagline,
        genre,
        setting,
        lore,
        gallery,
        devPlan,
        perspective,
        engine,
        scopeLevel,
        coreLoopText,
        whyWeShipIt,
        neededRoles,
      };
      sessionStorage.setItem(PITCH_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [
    open,
    initialPitch,
    title,
    tagline,
    genre,
    setting,
    lore,
    gallery,
    devPlan,
    perspective,
    engine,
    scopeLevel,
    coreLoopText,
    whyWeShipIt,
    neededRoles,
  ]);

  const toggleRole = (role: GameRole) => {
    setNeededRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanTagline = tagline.trim();
    const cleanWhy = whyWeShipIt.trim();
    const steps = coreLoopText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);

    if (cleanTitle.length < 3 || cleanTitle.length > 80) {
      setError('Tytuł musi mieć od 3 do 80 znaków.');
      return;
    }
    if (cleanTagline.length < 10 || cleanTagline.length > 180) {
      setError('Jednozdaniowy pitch musi mieć od 10 do 180 znaków.');
      return;
    }
    if (cleanWhy.length < 10 || cleanWhy.length > 400) {
      setError('Opisz krótko „Dlaczego to dowieziemy” (10–400 znaków).');
      return;
    }
    if (steps.length < 2) {
      setError('Podaj przynajmniej 2 kroki pętli rozgrywki (po jednym w linii).');
      return;
    }
    if (neededRoles.length === 0) {
      setError('Wybierz przynajmniej jedną potrzebną rolę.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const cleanDevPlan = devPlan
      .map((ph) => ({
        phase: ph.phase.trim(),
        title: ph.title.trim(),
        items: (ph.items ?? []).map((it) => it.trim()).filter(Boolean),
      }))
      .filter((ph) => ph.phase || ph.title);

    const ok = await onSave({
      id: initialPitch?.id ?? authorId, // Twardy limit: 1 aktywny pomysł na użytkownika (lub edycja istniejącego)
      authorId: initialPitch?.authorId ?? authorId,
      title: cleanTitle,
      tagline: cleanTagline,
      genre: genre.trim() || 'Indie',
      setting,
      ...(lore.trim() ? { lore: lore.trim().slice(0, 2500) } : {}),
      ...(gallery.length > 0 ? { gallery: gallery.slice(0, 6) } : {}),
      ...(cleanDevPlan.length > 0 ? { devPlan: cleanDevPlan.slice(0, 6) } : {}),
      perspective,
      engine,
      scopeLevel,
      coreLoopSteps: steps,
      whyWeShipIt: cleanWhy,
      neededRoles,
      status: 'voting',
      createdAt: initialPitch?.createdAt ?? nowIso,
      updatedAt: nowIso,
    });
    setSubmitting(false);
    if (ok) {
      if (!initialPitch) clearPitchDraft();
      onClose();
    }
  };

  const handleCancel = () => {
    if (!initialPitch) clearPitchDraft();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      closeOnEscape={false}
      title={initialPitch ? 'Edytuj swój pomysł' : 'Zgłoś pomysł na projekt'}
      subtitle="Każdy twórca może mieć 1 aktywny pomysł w głosowaniu — szkic zapisuje się automatycznie podczas pisania."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Tytuł projektu *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Kuźnia na Krawędzi"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Gatunek
            </label>
            <input
              type="text"
              maxLength={60}
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="np. Arcade / Co-op"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Jednozdaniowy hook / pitch *
          </label>
          <input
            type="text"
            required
            minLength={10}
            maxLength={180}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Co sprawia, że ktoś chciałby w to zagrać i pomóc to zrobić?"
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Setting (klimat)</label>
            <select
              value={setting}
              onChange={(e) => setSetting(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
            >
              {GAME_SETTINGS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Silnik</label>
            <select
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
            >
              {ENGINES.map((eng) => (
                <option key={eng} value={eng}>
                  {eng}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Perspektywa</label>
            <select
              value={perspective}
              onChange={(e) => setPerspective(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
            >
              {PERSPECTIVES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Scope</label>
            <select
              value={scopeLevel}
              onChange={(e) => setScopeLevel(e.target.value as ProjectScopeLevel)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white"
            >
              <option value="Kompaktowy">Kompaktowy</option>
              <option value="Mały">Mały</option>
              <option value="Średni">Średni</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Pętla rozgrywki 30s (2–5 kroków, każdy w nowej linii) *
          </label>
          <textarea
            rows={3}
            required
            maxLength={600}
            value={coreLoopText}
            onChange={(e) => setCoreLoopText(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Dlaczego to dowieziemy? (twarde granice scope’u) *
          </label>
          <input
            type="text"
            required
            minLength={10}
            maxLength={400}
            value={whyWeShipIt}
            onChange={(e) => setWhyWeShipIt(e.target.value)}
            placeholder="np. Jedna arena, 1 przeciwnik, zero długiej fabuły"
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Lore / Świat gry (opcjonalnie)
          </label>
          <textarea
            rows={3}
            maxLength={2500}
            value={lore}
            onChange={(e) => setLore(e.target.value)}
            placeholder="Krótki zarys świata, klimatu, frakcji lub tła fabularnego..."
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
          />
        </div>

        <MediaGalleryInput
          value={gallery}
          onChange={setGallery}
          projectSlug="00_Gielda_Pomyslow"
          maxItems={6}
        />

        <DevPlanEditor value={devPlan} onChange={setDevPlan} maxPhases={6} />

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-300">
            Potrzebne role w zespole *
          </label>
          <div className="flex flex-wrap gap-1.5">
            {GAME_ROLES.map((role) => {
              const active = neededRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                    active
                      ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                      : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {ROLE_SHORT_LABELS[role] ?? role}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/45 bg-red-950/30 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={handleCancel}>
            Anuluj
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            <Lightbulb className="h-4 w-4" />
            {submitting
              ? 'Zapisywanie...'
              : initialPitch
              ? 'Zaktualizuj pomysł'
              : 'Wrzuć do głosowania'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

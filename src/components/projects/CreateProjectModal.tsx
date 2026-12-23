'use client';

import React, { useEffect, useState } from 'react';
import {
  GAME_ROLES,
  GAME_SETTINGS,
  type DevPlanPhase,
  type GameRole,
  type Project,
  type ProjectMediaItem,
  type ProjectScopeLevel,
  type ProjectStatus,
} from '@/types';
import { slugify } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { MediaGalleryInput } from '@/components/projects/MediaGalleryInput';
import { DevPlanEditor } from '@/components/projects/DevPlanEditor';

interface CreateProjectModalProps {
  open: boolean;
  initialProject?: Project | null;
  onClose: () => void;
  onCreate?: (project: Project) => Promise<boolean>;
  onSaveEdit?: (projectId: string, patch: Partial<Project>) => Promise<boolean>;
}

const ACCENT_OPTIONS: { id: string; label: string; dot: string }[] = [
  { id: 'sky', label: 'Blueprint (Sky)', dot: 'bg-sky-400' },
  { id: 'emerald', label: 'Szmaragdowy', dot: 'bg-emerald-400' },
  { id: 'amber', label: 'Bursztynowy', dot: 'bg-amber-400' },
  { id: 'purple', label: 'Fioletowy', dot: 'bg-purple-400' },
  { id: 'rose', label: 'Karmazynowy', dot: 'bg-rose-400' },
];

const DEFAULT_MILESTONES: DevPlanPhase[] = [
  {
    phase: 'Tydzień 1–2',
    title: 'Szkielet & Graybox',
    items: ['Grywalny core loop 30 sekund na szarych blokach'],
  },
  {
    phase: 'Tydzień 3+',
    title: 'Modułowe „Mięso”',
    items: ['Podmiana assetów, warstwa audio/UI i playtesty'],
  },
];

export function CreateProjectModal({
  open,
  initialProject,
  onClose,
  onCreate,
  onSaveEdit,
}: CreateProjectModalProps) {
  const isEdit = Boolean(initialProject);

  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('Action / Survival');
  const [setting, setSetting] = useState<string>(GAME_SETTINGS[0]);
  const [coverAccent, setCoverAccent] = useState<string>('sky');
  const [lore, setLore] = useState('');
  const [gallery, setGallery] = useState<ProjectMediaItem[]>([]);
  const [milestones, setMilestones] = useState<DevPlanPhase[]>(DEFAULT_MILESTONES);
  const [perspective, setPerspective] = useState('FPP');
  const [engine, setEngine] = useState('Unreal Engine 5');
  const [scopeLevel, setScopeLevel] = useState<ProjectScopeLevel>('Mały');
  const [status, setStatus] = useState<ProjectStatus>('Propozycja do głosowania');
  const [whyWeShipIt, setWhyWeShipIt] = useState('');
  const [coreLoopText, setCoreLoopText] = useState(
    'Wejdź na mapę\nZbierz zasób\nWróć i ulepsz sprzęt'
  );
  const [neededRoles, setNeededRoles] = useState<GameRole[]>([
    'Programowanie — Unreal Engine (Blueprints / C++)',
    'Game Design / Level Design',
    'Grafika 3D / Modele / Tekstury',
  ]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProject) {
      setTitle(initialProject.title);
      setTagline(initialProject.tagline);
      setDescription(initialProject.description);
      setGenre(initialProject.genre);
      setSetting(initialProject.setting || GAME_SETTINGS[0]);
      setCoverAccent(initialProject.coverAccent || 'sky');
      setLore(initialProject.lore || '');
      setGallery(initialProject.gallery ?? []);
      setMilestones(
        initialProject.milestones && initialProject.milestones.length > 0
          ? initialProject.milestones
          : DEFAULT_MILESTONES
      );
      setPerspective(initialProject.perspective);
      setEngine(initialProject.engine);
      setScopeLevel(initialProject.scopeLevel);
      setStatus(initialProject.status);
      setWhyWeShipIt(initialProject.whyWeShipIt);
      setCoreLoopText((initialProject.coreLoopSteps ?? []).join('\n'));
      setNeededRoles(initialProject.neededRoles ?? []);
    } else {
      setTitle('');
      setTagline('');
      setDescription('');
      setGenre('Action / Survival');
      setSetting(GAME_SETTINGS[0]);
      setCoverAccent('sky');
      setLore('');
      setGallery([]);
      setMilestones(DEFAULT_MILESTONES);
      setPerspective('FPP');
      setEngine('Unreal Engine 5');
      setScopeLevel('Mały');
      setStatus('Propozycja do głosowania');
      setWhyWeShipIt('');
      setCoreLoopText('Wejdź na mapę\nZbierz zasób\nWróć i ulepsz sprzęt');
      setNeededRoles([
        'Programowanie — Unreal Engine (Blueprints / C++)',
        'Game Design / Level Design',
        'Grafika 3D / Modele / Tekstury',
      ]);
    }
  }, [open, initialProject]);

  const toggleRole = (role: GameRole) => {
    setNeededRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !tagline.trim()) return;
    setSubmitting(true);

    const cleanMilestones = milestones
      .map((m) => ({
        phase: m.phase.trim(),
        title: m.title.trim(),
        items: (m.items ?? []).map((it) => it.trim()).filter(Boolean),
      }))
      .filter((m) => m.phase || m.title);

    const cleanCoreLoop = coreLoopText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    let ok = false;
    if (initialProject && onSaveEdit) {
      ok = await onSaveEdit(initialProject.id, {
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim() || tagline.trim(),
        genre: genre.trim(),
        setting,
        coverAccent,
        lore: lore.trim().slice(0, 2500),
        gallery: gallery.slice(0, 6),
        milestones: cleanMilestones.length > 0 ? cleanMilestones : DEFAULT_MILESTONES,
        perspective: perspective.trim(),
        engine: engine.trim(),
        scopeLevel,
        status,
        whyWeShipIt:
          whyWeShipIt.trim() ||
          'Zamknięty scope 1 mapy, brak rozbudowanej fabuły, start od grayboxa.',
        coreLoopSteps: cleanCoreLoop,
        neededRoles,
      });
    } else if (onCreate) {
      const slug = slugify(title.trim()) || `projekt-${Date.now()}`;
      const newProject: Project = {
        id: `proj-${slug}-${Date.now().toString(36)}`,
        slug,
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim() || tagline.trim(),
        genre: genre.trim(),
        setting,
        ...(lore.trim() ? { lore: lore.trim().slice(0, 2500) } : {}),
        ...(gallery.length > 0 ? { gallery: gallery.slice(0, 6) } : {}),
        perspective: perspective.trim(),
        engine: engine.trim(),
        scopeLevel,
        whyWeShipIt:
          whyWeShipIt.trim() ||
          'Zamknięty scope 1 mapy, brak rozbudowanej fabuły, start od grayboxa.',
        coreLoopSteps: cleanCoreLoop,
        status,
        coverAccent,
        neededRoles,
        links: {
          repoInfo: 'GitHub + Git LFS • brak bezpośredniego pusha na main • folder Content/WIP/',
          sandboxUrl: 'https://drive.google.com',
          buildUrl: 'https://itch.io',
          driveUrl: 'https://drive.google.com',
        },
        milestones: cleanMilestones.length > 0 ? cleanMilestones : DEFAULT_MILESTONES,
        createdAt: new Date().toISOString(),
      };
      ok = await onCreate(newProject);
    }

    setSubmitting(false);
    if (ok) {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      title={isEdit ? `Edytuj projekt — ${initialProject?.title}` : 'Dodaj nowy projekt / koncepcję'}
      subtitle="Zdefiniuj setting, lore, galerię grafik, plan developmentu i kluczowe role."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Nazwa projektu *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Neonowa Kuźnia"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="Propozycja do głosowania">Propozycja do głosowania</option>
              <option value="Aktywny — Cykl #1">Aktywny — Cykl #1</option>
              <option value="Wstrzymany">Wstrzymany</option>
              <option value="Ukończony">Ukończony</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            1-zdaniowy pitch *
          </label>
          <input
            type="text"
            required
            maxLength={180}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Krótki konkretny opis, o czym jest gra"
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Pełny opis</label>
          <textarea
            rows={3}
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Setting (klimat)</label>
            <select
              value={setting}
              onChange={(e) => setSetting(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            >
              {GAME_SETTINGS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Gatunek</label>
            <input
              type="text"
              maxLength={60}
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Perspektywa</label>
            <input
              type="text"
              maxLength={40}
              value={perspective}
              onChange={(e) => setPerspective(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Silnik</label>
            <input
              type="text"
              maxLength={50}
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Scope</label>
            <select
              value={scopeLevel}
              onChange={(e) => setScopeLevel(e.target.value as ProjectScopeLevel)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="Kompaktowy">Kompaktowy</option>
              <option value="Mały">Mały</option>
              <option value="Średni">Średni</option>
            </select>
          </div>
        </div>

        {/* Kolor wyróżnienia kart postaci w ekipie */}
        <div>
          <label className="mb-1.5 block text-xs text-slate-400">
            Kolor akcentu projektu (wyróżnia też karty postaci członków tego projektu)
          </label>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCoverAccent(opt.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                  coverAccent === opt.id
                    ? 'border-white/70 bg-slate-800 text-white'
                    : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-600'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Lore i Świat Gry (opcjonalnie)
          </label>
          <textarea
            rows={3}
            maxLength={2500}
            value={lore}
            onChange={(e) => setLore(e.target.value)}
            placeholder="Opis świata, klimatu, frakcji, historii lub notatki dla narrative designera..."
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <MediaGalleryInput
          value={gallery}
          onChange={setGallery}
          projectSlug={initialProject?.slug || slugify(title.trim()) || 'projekty'}
          maxItems={6}
        />

        <DevPlanEditor value={milestones} onChange={setMilestones} maxPhases={6} />

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Kroki Core Loopu (każdy krok w nowej linii)
          </label>
          <textarea
            rows={3}
            maxLength={600}
            value={coreLoopText}
            onChange={(e) => setCoreLoopText(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Dlaczego to dowieziemy? (granice scope’u)
          </label>
          <input
            type="text"
            maxLength={400}
            value={whyWeShipIt}
            onChange={(e) => setWhyWeShipIt(e.target.value)}
            placeholder="np. Jedna mała arena, 1 przeciwnik, gotowe paczki z Fab"
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-300">
            Poszukiwane role w projekcie
          </label>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {GAME_ROLES.map((role) => {
              const selected = neededRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                    selected
                      ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-[#0b0e14] text-slate-400'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Anuluj
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting
              ? isEdit
                ? 'Zapisywanie...'
                : 'Dodawanie...'
              : isEdit
              ? 'Zapisz zmiany'
              : 'Utwórz projekt'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

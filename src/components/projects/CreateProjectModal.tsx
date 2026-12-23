'use client';

import React, { useState } from 'react';
import {
  GAME_ROLES,
  type GameRole,
  type Project,
  type ProjectScopeLevel,
  type ProjectStatus,
} from '@/types';
import { slugify } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (project: Project) => Promise<boolean>;
}

export function CreateProjectModal({ open, onClose, onCreate }: CreateProjectModalProps) {
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('Action / Survival');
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

  const toggleRole = (role: GameRole) => {
    setNeededRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !tagline.trim()) return;
    setSubmitting(true);
    const slug = slugify(title.trim()) || `projekt-${Date.now()}`;
    const newProject: Project = {
      id: `proj-${slug}-${Date.now().toString(36)}`,
      slug,
      title: title.trim(),
      tagline: tagline.trim(),
      description: description.trim() || tagline.trim(),
      genre: genre.trim(),
      perspective: perspective.trim(),
      engine: engine.trim(),
      scopeLevel,
      whyWeShipIt:
        whyWeShipIt.trim() ||
        'Zamknięty scope 1 mapy, brak rozbudowanej fabuły, start od grayboxa.',
      coreLoopSteps: coreLoopText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      status,
      coverAccent: 'sky',
      neededRoles,
      links: {
        repoInfo: 'GitHub + Git LFS • brak bezpośredniego pusha na main • folder Content/WIP/',
        sandboxUrl: 'https://drive.google.com',
        buildUrl: 'https://itch.io',
        driveUrl: 'https://drive.google.com',
      },
      milestones: [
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
      ],
      createdAt: new Date().toISOString(),
    };

    const ok = await onCreate(newProject);
    setSubmitting(false);
    if (ok) {
      setTitle('');
      setTagline('');
      setDescription('');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      title="Dodaj nowy projekt / koncepcję"
      subtitle="Zdefiniuj krótki scope i kluczowe role potrzebne w cyklu."
      maxWidth="xl"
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
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Gatunek</label>
            <input
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Perspektywa</label>
            <input
              type="text"
              value={perspective}
              onChange={(e) => setPerspective(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Silnik</label>
            <input
              type="text"
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Scope</label>
            <select
              value={scopeLevel}
              onChange={(e) => setScopeLevel(e.target.value as ProjectScopeLevel)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="Kompaktowy">Kompaktowy</option>
              <option value="Mały">Mały</option>
              <option value="Średni">Średni</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Kroki Core Loopu (każdy krok w nowej linii)
          </label>
          <textarea
            rows={3}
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
            {submitting ? 'Dodawanie...' : 'Utwórz projekt'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

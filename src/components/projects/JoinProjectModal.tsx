'use client';

import React, { useState } from 'react';
import { GAME_ROLES, type GameRole, type Project } from '@/types';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface JoinProjectModalProps {
  project: Project | null;
  defaultRole?: GameRole;
  mode: 'join' | 'leave';
  onClose: () => void;
  onConfirmJoin: (projectId: string, role: GameRole, note: string) => Promise<void>;
  onConfirmLeave: (projectId: string, note: string) => Promise<void>;
}

export function JoinProjectModal({
  project,
  defaultRole = GAME_ROLES[0],
  mode,
  onClose,
  onConfirmJoin,
  onConfirmLeave,
}: JoinProjectModalProps) {
  const [role, setRole] = useState<GameRole>(defaultRole);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    if (mode === 'join') {
      await onConfirmJoin(project.id, role, note);
    } else {
      await onConfirmLeave(project.id, note);
    }
    setSubmitting(false);
    setNote('');
    onClose();
  };

  return (
    <Modal
      open={Boolean(project)}
      onClose={onClose}
      title={
        mode === 'join'
          ? `Dołącz do projektu: ${project?.title ?? ''}`
          : `Wypisanie z projektu: ${project?.title ?? ''}`
      }
      subtitle={
        mode === 'join'
          ? 'Wybierz rolę, w której chcesz wesprzeć zespół w tym cyklu.'
          : 'Zero dramy przy odpadaniu — zostaw krótki komunikat, żeby zespół wiedział, czy przejąć Twoje tematy.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'join' && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Rola w tym projekcie
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as GameRole)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              {GAME_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            {mode === 'join'
              ? 'Opcjonalna notatka dla zespołu'
              : 'Krótka informacja dla reszty zespołu (opcjonalnie)'}
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              mode === 'join'
                ? 'np. Mogę zrobić prosty prototyp UI w weekend'
                : 'np. W tym tygodniu mam nawał pracy zawodowej — wrócę na kolejny cykl!'
            }
            className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Anuluj
          </Button>
          <Button
            type="submit"
            variant={mode === 'join' ? 'primary' : 'danger'}
            disabled={submitting}
          >
            {submitting
              ? 'Zapisywanie...'
              : mode === 'join'
              ? 'Dołącz swoją postacią'
              : 'Wypisz się z projektu'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

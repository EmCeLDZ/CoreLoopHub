'use client';

import React from 'react';
import { ListChecks, Plus, Trash2 } from 'lucide-react';
import type { DevPlanPhase } from '@/types';
import { Button } from '@/components/ui/Button';

interface DevPlanEditorProps {
  value: DevPlanPhase[];
  onChange: (next: DevPlanPhase[]) => void;
  maxPhases?: number;
}

export function DevPlanEditor({
  value,
  onChange,
  maxPhases = 6,
}: DevPlanEditorProps) {
  const updatePhase = (idx: number, patch: Partial<DevPlanPhase>) => {
    const copy = value.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange(copy);
  };

  const addPhase = () => {
    if (value.length >= maxPhases) return;
    onChange([
      ...value,
      {
        phase: `Etap ${value.length + 1}`,
        title: 'Nowa faza',
        items: [''],
      },
    ]);
  };

  const removePhase = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0b0e14]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
          <ListChecks className="h-4 w-4 text-emerald-400" />
          Plan Developmentu ({value.length}/{maxPhases} etapów)
        </span>
        {value.length < maxPhases && (
          <Button type="button" variant="outline" size="sm" onClick={addPhase}>
            <Plus className="h-3.5 w-3.5" />
            Dodaj etap
          </Button>
        )}
      </div>

      {value.length === 0 ? (
        <p className="text-xs text-slate-500">
          Brak zdefiniowanych etapów. Dodaj plan, aby ekipa widziała kierunek prac.
        </p>
      ) : (
        <div className="space-y-2.5">
          {value.map((phase, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-lg border border-slate-800 bg-[#111622] p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={40}
                  value={phase.phase}
                  onChange={(e) => updatePhase(idx, { phase: e.target.value })}
                  placeholder="np. Tydzień 1–2"
                  className="w-36 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 font-mono text-xs text-sky-300"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={phase.title}
                  onChange={(e) => updatePhase(idx, { title: e.target.value })}
                  placeholder="Tytuł fazy (np. Graybox & Core Loop)"
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => removePhase(idx)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                  title="Usuń etap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                maxLength={600}
                value={(phase.items ?? []).join('\n')}
                onChange={(e) =>
                  updatePhase(idx, {
                    items: e.target.value.split('\n'),
                  })
                }
                placeholder="Cele / zadania w tej fazie (po jednym w linii)"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1.5 text-xs text-slate-200"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Star, Trash2 } from 'lucide-react';
import type { BoardColumn, BoardColumnColor, BoardColumnKind, Project } from '@/types';
import { getProjectColumns, slugify } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface BoardColumnsModalProps {
  open: boolean;
  project: Project;
  onClose: () => void;
  onSave: (columns: BoardColumn[]) => Promise<boolean>;
}

const CORE_COLUMN_IDS = new Set(['todo', 'in_progress', 'done']);

const COLOR_OPTIONS: { value: BoardColumnColor; label: string }[] = [
  { value: 'sky', label: 'Akcent motywu' },
  { value: 'amber', label: 'Bursztynowy' },
  { value: 'emerald', label: 'Szmaragdowy' },
  { value: 'purple', label: 'Fioletowy' },
  { value: 'red', label: 'Czerwony' },
  { value: 'slate', label: 'Neutralny' },
];

const KIND_OPTIONS: { value: BoardColumnKind; label: string }[] = [
  { value: 'todo', label: 'Pula do wzięcia' },
  { value: 'in_progress', label: 'W toku (Anti-Blocker)' },
  { value: 'done', label: 'Ukończone (Credits)' },
];

export function BoardColumnsModal({
  open,
  project,
  onClose,
  onSave,
}: BoardColumnsModalProps) {
  const [columns, setColumns] = useState<BoardColumn[]>(() => getProjectColumns(project));
  const [newTitle, setNewTitle] = useState('');
  const [newColor, setNewColor] = useState<BoardColumnColor>('purple');
  const [newKind, setNewKind] = useState<BoardColumnKind>('in_progress');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setColumns(getProjectColumns(project));
    }
  }, [open, project]);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= columns.length) return;
    setColumns((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const addColumn = () => {
    const clean = newTitle.trim();
    if (!clean) return;
    const baseId = slugify(clean) || 'kolumna';
    const uniqueId = columns.some((c) => c.id === baseId)
      ? `${baseId}-${Date.now().toString(36).slice(-4)}`
      : baseId;
    setColumns((prev) => [
      ...prev,
      { id: uniqueId, title: clean.toUpperCase(), color: newColor, kind: newKind },
    ]);
    setNewTitle('');
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await onSave(columns);
    setSaving(false);
    if (ok) onClose();
  };

  const effectiveDefaultId =
    columns.find((c) => c.isDefault)?.id ??
    columns.find((c) => c.id === 'todo')?.id ??
    columns.find((c) => c.kind === 'todo')?.id ??
    columns[0]?.id;

  const setDefaultColumn = (colId: string) => {
    setColumns((prev) =>
      prev.map((c) => ({ ...c, isDefault: c.id === colId }))
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kolumny tablicy statusów"
      subtitle={`Dostosuj etapy pracy wyłącznie dla projektu „${project.title}”. Gwiazdka oznacza domyślną kolumnę dla nowych zadań.`}
      maxWidth="2xl"
    >
      <div className="space-y-5">
        <div className="space-y-2.5">
          {columns.map((col, idx) => {
            const isCore = CORE_COLUMN_IDS.has(col.id);
            return (
              <div
                key={col.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-3"
              >
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                    aria-label="Przesuń w górę"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === columns.length - 1}
                    onClick={() => move(idx, 1)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                    aria-label="Przesuń w dół"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  value={col.title}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c) => (c.id === col.id ? { ...c, title: e.target.value } : c))
                    )
                  }
                  className="min-w-[140px] flex-1 rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs font-bold text-white focus:border-[var(--cl-accent)] focus:outline-none"
                />

                <select
                  value={col.color}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c) =>
                        c.id === col.id
                          ? { ...c, color: e.target.value as BoardColumnColor }
                          : c
                      )
                    )
                  }
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2 py-1.5 text-xs text-white"
                >
                  {COLOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={col.kind}
                  disabled={isCore}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c) =>
                        c.id === col.id
                          ? { ...c, kind: e.target.value as BoardColumnKind }
                          : c
                      )
                    )
                  }
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2 py-1.5 text-xs text-white disabled:opacity-60"
                  title={isCore ? 'Typ bazowej kolumny jest stały' : 'Zachowanie kolumny'}
                >
                  {KIND_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  variant={col.id === effectiveDefaultId ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setDefaultColumn(col.id)}
                  title="Ustaw jako domyślną kolumnę dla nowych zadań"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      col.id === effectiveDefaultId ? 'fill-current' : ''
                    }`}
                  />
                  {col.id === effectiveDefaultId ? 'Domyślna' : 'Ustaw'}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isCore}
                  onClick={() =>
                    setColumns((prev) => prev.filter((c) => c.id !== col.id))
                  }
                  title={
                    isCore
                      ? 'Kolumny bazowe (todo, in_progress, done) są wymagane'
                      : 'Usuń kolumnę'
                  }
                  className="text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-dashed border-slate-700 bg-[#0b0e14]/70 p-3.5">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Dodaj nową kolumnę statusu
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addColumn();
                }
              }}
              placeholder="np. DO PRZEGLĄDU / QA"
              className="min-w-[160px] flex-1 rounded-lg border border-slate-700 bg-[#111622] px-3 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
            <select
              value={newColor}
              onChange={(e) => setNewColor(e.target.value as BoardColumnColor)}
              className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
            >
              {COLOR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as BoardColumnKind)}
              className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white"
            >
              {KIND_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <Button type="button" variant="secondary" size="sm" onClick={addColumn}>
              <Plus className="h-3.5 w-3.5" />
              Dodaj
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Anuluj
          </Button>
          <Button type="button" variant="primary" disabled={saving} onClick={handleSave}>
            <Save className="h-4 w-4" />
            {saving ? 'Zapisywanie...' : 'Zapisz układ tablicy'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

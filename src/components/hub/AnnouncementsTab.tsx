'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  Pin,
  PinOff,
  Plus,
  RefreshCcw,
  Trash2,
} from 'lucide-react';
import { formatDateTimePL } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';

export function AnnouncementsTab() {
  const { user, isAdmin, isPmOrAdmin } = useAuth();
  const {
    announcements,
    retrospectives,
    users,
    addAnnouncement,
    editAnnouncement,
    removeAnnouncement,
    saveRetrospective,
  } = useData();

  const [annOpen, setAnnOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPinned, setAnnPinned] = useState(true);

  const [retroOpen, setRetroOpen] = useState(false);
  const [cycleLabel, setCycleLabel] = useState('Cykl #1 — Podsumowanie');
  const [workedWellText, setWorkedWellText] = useState('');
  const [blockedUsText, setBlockedUsText] = useState('');

  const userMap = new Map(users.map((u) => [u.uid, u]));

  const sortedAnnouncements = [...announcements].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    const ok = await addAnnouncement({
      id: `ann-${Date.now().toString(36)}`,
      title: annTitle.trim(),
      content: annContent.trim(),
      pinned: annPinned,
      authorId: user?.uid || 'admin',
      createdAt: new Date().toISOString(),
    });
    if (ok) {
      setAnnTitle('');
      setAnnContent('');
      setAnnOpen(false);
    }
  };

  const handleSaveRetro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cycleLabel.trim()) return;
    const ok = await saveRetrospective({
      id: `retro-${Date.now().toString(36)}`,
      cycleLabel: cycleLabel.trim(),
      workedWell: workedWellText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      blockedUs: blockedUsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    });
    if (ok) {
      setWorkedWellText('');
      setBlockedUsText('');
      setRetroOpen(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Ogłoszenia */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Ogłoszenia organizatora</h2>
            <p className="text-sm text-slate-400">
              Najważniejsze ustalenia po callach, przypięte zasady i komunikaty zespołu.
            </p>
          </div>
          {isAdmin && (
            <Button variant="primary" size="sm" onClick={() => setAnnOpen(true)}>
              <Plus className="h-4 w-4" />
              Nowe ogłoszenie
            </Button>
          )}
        </div>

        {sortedAnnouncements.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Brak ogłoszeń"
            description="W tym cyklu nie opublikowano jeszcze żadnych ogłoszeń."
          />
        ) : (
          <div className="space-y-4">
            {sortedAnnouncements.map((ann) => {
              const author = userMap.get(ann.authorId);
              return (
                <Card
                  key={ann.id}
                  className={ann.pinned ? 'border-sky-500/45 bg-sky-950/10' : ''}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {ann.pinned && (
                          <Badge variant="sky" mono>
                            <Pin className="h-3 w-3" />
                            PRZYPIĘTE
                          </Badge>
                        )}
                        <h3 className="text-base font-bold text-white">{ann.title}</h3>
                      </div>
                      <p className="font-mono text-xs text-slate-500">
                        {author?.displayName ?? 'Organizator'} • {formatDateTimePL(ann.createdAt)}
                      </p>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => editAnnouncement(ann.id, { pinned: !ann.pinned })}
                          title={ann.pinned ? 'Odepnij' : 'Przypnij'}
                        >
                          {ann.pinned ? (
                            <PinOff className="h-4 w-4" />
                          ) : (
                            <Pin className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAnnouncement(ann.id)}
                          className="text-slate-500 hover:text-red-400"
                          title="Usuń"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm text-slate-300 leading-relaxed">
                    {ann.content}
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Podsumowania Cykli i Wnioski */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Podsumowania Cykli i Wnioski
            </h2>
            <p className="text-sm text-slate-400">
              Po każdym cyklu zapisujemy krótko, co zadziałało, a co zmieniamy w kolejnym etapie.
            </p>
          </div>
          {isPmOrAdmin && (
            <Button variant="outline" size="sm" onClick={() => setRetroOpen(true)}>
              <RefreshCcw className="h-4 w-4" />
              Dodaj podsumowanie cyklu
            </Button>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {retrospectives.map((retro) => (
            <Card key={retro.id} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="font-mono text-sm font-bold text-sky-300">{retro.cycleLabel}</h3>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatDateTimePL(retro.updatedAt)}
                </span>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    CO ZADZIAŁAŁO (ZOSTAJE)
                  </p>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-300 leading-relaxed">
                    {retro.workedWell.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    CO NAS ZABLOKOWAŁO / CO ZMIENIAMY
                  </p>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-300 leading-relaxed">
                    {retro.blockedUs.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Modal
        open={annOpen}
        onClose={() => setAnnOpen(false)}
        closeOnBackdrop={false}
        title="Nowe ogłoszenie"
        subtitle="Publikacja widoczna dla całej społeczności CoreLoop Project."
      >
        <form onSubmit={handleAddAnnouncement} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Tytuł *</label>
            <input
              type="text"
              required
              maxLength={160}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Treść *</label>
            <textarea
              rows={4}
              required
              maxLength={2000}
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={annPinned}
              onChange={(e) => setAnnPinned(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
            Przypnij na górze listy ogłoszeń
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAnnOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit">Opublikuj</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={retroOpen}
        onClose={() => setRetroOpen(false)}
        closeOnBackdrop={false}
        title="Nowe Podsumowanie Cyklu"
        subtitle="Podsumuj krótko: co zostaje w procesie, a co zmieniamy."
      >
        <form onSubmit={handleSaveRetro} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Nazwa cyklu / wersji *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={cycleLabel}
              onChange={(e) => setCycleLabel(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-emerald-300">
              Co zadziałało (każdy punkt w nowej linii)
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={workedWellText}
              onChange={(e) => setWorkedWellText(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-amber-300">
              Co nas zablokowało / co zmieniamy (każdy punkt w nowej linii)
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={blockedUsText}
              onChange={(e) => setBlockedUsText(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setRetroOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit">Zapisz podsumowanie</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

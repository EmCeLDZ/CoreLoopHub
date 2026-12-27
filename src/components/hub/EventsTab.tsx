'use client';

import React, { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Clock,
  Eye,
  EyeOff,
  Hash,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { formatDateTimePL } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  DISCORD_URL,
  ROLE_SHORT_LABELS,
  type HubEvent,
  type HubEventType,
  type RsvpStatus,
} from '@/types';

const EVENT_TYPES: HubEventType[] = [
  'Call organizacyjny',
  'Co-working',
  'Playtest buildu',
  'Check-in tygodniowy',
];

export function EventsTab() {
  const { user, isAdmin, isPmOrAdmin, signInWithGoogle } = useAuth();
  const {
    events,
    eventRsvps,
    projects,
    users,
    addEvent,
    editEvent,
    removeEvent,
    setEventRsvp,
  } = useData();

  const [viewFilter, setViewFilter] = useState<'board' | 'archived' | 'hidden'>('board');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<HubEvent | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<HubEvent | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<HubEventType>('Call organizacyjny');
  const [startsAt, setStartsAt] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [discordChannel, setDiscordChannel] = useState('#Spotkania');
  const [agendaText, setAgendaText] = useState(
    'Szybki status zadań\nOdblokowanie wiszących tematów\nPlan na kolejne 48h'
  );
  const [projectId, setProjectId] = useState('');

  const userMap = new Map(users.map((u) => [u.uid, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const nowTs = Date.now();
  const sorted = [...events].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
  );
  const boardEvents = sorted.filter((e) => !e.archived && !e.hiddenFromBoard);
  const archivedEvents = sorted
    .filter((e) => Boolean(e.archived) && !e.hiddenFromBoard)
    .reverse();
  const hiddenEvents = sorted.filter((e) => Boolean(e.hiddenFromBoard)).reverse();

  const upcoming = boardEvents.filter((e) => new Date(e.startsAt).getTime() >= nowTs);
  const past = boardEvents
    .filter((e) => new Date(e.startsAt).getTime() < nowTs)
    .reverse();

  const openCreateModal = () => {
    setEditingEvent(null);
    setTitle('');
    setType('Call organizacyjny');
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    setStartsAt(d.toISOString().slice(0, 16));
    setDurationMinutes(45);
    setDiscordChannel('#Spotkania');
    setAgendaText('Szybki status zadań\nOdblokowanie wiszących tematów\nPlan na kolejne 48h');
    setProjectId('');
    setCreateOpen(true);
  };

  const openEditModal = (ev: HubEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setType(ev.type);
    const parsed = new Date(ev.startsAt);
    const localIso = Number.isNaN(parsed.getTime())
      ? new Date().toISOString().slice(0, 16)
      : new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16);
    setStartsAt(localIso);
    setDurationMinutes(ev.durationMinutes || 45);
    setDiscordChannel(ev.discordChannel || '#Spotkania');
    setAgendaText((ev.agenda ?? []).join('\n'));
    setProjectId(ev.projectId ?? '');
    setCreateOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const agenda = agendaText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 20);

    if (editingEvent) {
      const ok = await editEvent(editingEvent.id, {
        title: title.trim(),
        type,
        startsAt: new Date(startsAt).toISOString(),
        durationMinutes: Number(durationMinutes) || 45,
        discordChannel: discordChannel.trim() || '#Spotkania',
        agenda,
        projectId: projectId || undefined,
      });
      if (ok) {
        setEditingEvent(null);
        setTitle('');
        setCreateOpen(false);
      }
      return;
    }

    const newEvent: HubEvent = {
      id: `event-${Date.now().toString(36)}`,
      title: title.trim(),
      type,
      startsAt: new Date(startsAt).toISOString(),
      durationMinutes: Number(durationMinutes) || 45,
      discordChannel: discordChannel.trim() || '#Spotkania',
      agenda,
      ...(projectId ? { projectId } : {}),
      archived: false,
      hiddenFromBoard: false,
      createdBy: user?.uid || 'anon',
    };
    const ok = await addEvent(newEvent);
    if (ok) {
      setTitle('');
      setCreateOpen(false);
    }
  };

  const renderEventCard = (event: HubEvent, isPast: boolean) => {
    const rsvps = eventRsvps.filter((r) => r.eventId === event.id);
    const myRsvp = user ? rsvps.find((r) => r.userId === user.uid) : undefined;
    const goingList = rsvps.filter((r) => r.status === 'going');
    const maybeList = rsvps.filter((r) => r.status === 'maybe');
    const notGoingList = rsvps.filter((r) => r.status === 'not_going');
    const linkedProject = event.projectId ? projectMap.get(event.projectId) : undefined;
    const canManage = Boolean(user && (isAdmin || isPmOrAdmin || event.createdBy === user.uid));

    const rsvpButtons: { status: RsvpStatus; label: string }[] = [
      { status: 'going', label: 'Będę' },
      { status: 'maybe', label: 'Niepewny' },
      { status: 'not_going', label: 'Nie dam rady' },
    ];

    return (
      <Card key={event.id} className={`space-y-4 ${isPast ? 'opacity-75' : ''}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={isPast ? 'slate' : 'sky'}>{event.type}</Badge>
            {linkedProject && (
              <Badge variant="amber" mono>
                {linkedProject.title}
              </Badge>
            )}
            {event.archived && (
              <Badge variant="slate" mono>
                Zarchiwizowane
              </Badge>
            )}
            {event.hiddenFromBoard && (
              <Badge variant="red" mono>
                Zdjęte z tablicy
              </Badge>
            )}
          </div>
          {canManage && (
            <div className="flex flex-wrap items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openEditModal(event)}
                title="Edytuj wydarzenie"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void editEvent(event.id, {
                    archived: !event.archived,
                    hiddenFromBoard: false,
                  })
                }
                title={event.archived ? 'Przywróć z archiwum' : 'Archiwizuj wydarzenie'}
              >
                {event.archived ? (
                  <ArchiveRestore className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Archive className="h-3.5 w-3.5 text-amber-400" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void editEvent(event.id, {
                    hiddenFromBoard: !event.hiddenFromBoard,
                  })
                }
                title={event.hiddenFromBoard ? 'Przywróć na tablicę' : 'Zdejmij z tablicy'}
              >
                {event.hiddenFromBoard ? (
                  <Eye className="h-3.5 w-3.5 text-sky-400" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeletingEvent(event)}
                className="text-slate-500 hover:text-red-400"
                title="Usuń trwale"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>

        <div>
          <h3 className="text-base font-bold text-white">{event.title}</h3>
          <div className="mt-2 flex flex-wrap gap-4 font-mono text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <Calendar className="h-3.5 w-3.5" />
              {formatDateTimePL(event.startsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              {event.durationMinutes} min
            </span>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
            >
              <Hash className="h-3.5 w-3.5" />
              {event.discordChannel.replace(/^#/, '')}
            </a>
          </div>
        </div>

        {event.agenda.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
            <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Agenda spotkania
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
              {event.agenda.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
              <Users className="h-3.5 w-3.5 text-sky-400" />
              Będzie: {goingList.length} • Niepewny: {maybeList.length} • Nie da rady: {notGoingList.length}
            </span>

            {user ? (
              <div className="flex flex-wrap gap-1.5">
                {rsvpButtons.map((btn) => {
                  const active = myRsvp?.status === btn.status;
                  return (
                    <Button
                      key={btn.status}
                      size="sm"
                      variant={
                        active
                          ? btn.status === 'going'
                            ? 'emerald'
                            : btn.status === 'maybe'
                            ? 'primary'
                            : 'danger'
                          : 'outline'
                      }
                      onClick={() => setEventRsvp(event.id, user.uid, btn.status)}
                    >
                      {btn.label}
                    </Button>
                  );
                })}
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={signInWithGoogle}>
                Zaloguj się, aby potwierdzić udział
              </Button>
            )}
          </div>

          {(goingList.length > 0 || maybeList.length > 0 || notGoingList.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {goingList.map((r) => {
                const person = userMap.get(r.userId);
                return (
                  <Badge key={r.id} variant="emerald" mono>
                    {person?.displayName ?? 'Uczestnik'}{' '}
                    {person ? `(${ROLE_SHORT_LABELS[person.primaryRole]})` : ''}
                  </Badge>
                );
              })}
              {maybeList.map((r) => {
                const person = userMap.get(r.userId);
                return (
                  <Badge key={r.id} variant="amber" mono>
                    ? {person?.displayName ?? 'Uczestnik'}
                  </Badge>
                );
              })}
              {notGoingList.map((r) => {
                const person = userMap.get(r.userId);
                return (
                  <Badge key={r.id} variant="red" mono>
                    {person?.displayName ?? 'Uczestnik'}{' '}
                    {person ? `(${ROLE_SHORT_LABELS[person.primaryRole]})` : ''}
                  </Badge>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Wydarzenia, Co-working i Playtesty</h2>
          <p className="text-sm text-slate-400">
            Zero zbędnych daily stand-upów — spotykamy się konkretnie na co-working i testy buildów.
          </p>
        </div>

        {isPmOrAdmin ? (
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Dodaj wydarzenie
          </Button>
        ) : !user ? (
          <Button variant="outline" size="sm" onClick={signInWithGoogle}>
            Zaloguj się, aby potwierdzić udział
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setViewFilter('board')}
          className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
            viewFilter === 'board'
              ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white'
              : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
          }`}
        >
          Na tablicy ({boardEvents.length})
        </button>
        <button
          type="button"
          onClick={() => setViewFilter('archived')}
          className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
            viewFilter === 'archived'
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
              : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
          }`}
        >
          Zarchiwizowane ({archivedEvents.length})
        </button>
        {isPmOrAdmin && (
          <button
            type="button"
            onClick={() => setViewFilter('hidden')}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
              viewFilter === 'hidden'
                ? 'border-red-500/50 bg-red-500/15 text-red-200'
                : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
            }`}
          >
            Zdjęte z tablicy ({hiddenEvents.length})
          </button>
        )}
      </div>

      {viewFilter === 'archived' ? (
        archivedEvents.length === 0 ? (
          <EmptyState
            icon={Archive}
            title="Archiwum wydarzeń jest puste"
            description="Tutaj trafią zarchiwizowane spotkania wraz z historią frekwencji."
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {archivedEvents.map((ev) => renderEventCard(ev, true))}
          </div>
        )
      ) : viewFilter === 'hidden' ? (
        hiddenEvents.length === 0 ? (
          <EmptyState
            icon={EyeOff}
            title="Brak wydarzeń zdjętych z tablicy"
            description="Wydarzenia zdjęte z tablicy są widoczne tylko dla moderatorów i administratorów."
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {hiddenEvents.map((ev) => renderEventCard(ev, true))}
          </div>
        )
      ) : boardEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Brak zaplanowanych wydarzeń"
          description="Dodaj pierwszy call organizacyjny, sesję co-workingową albo playtest."
        />
      ) : (
        <div className="space-y-8">
          <div className="space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-wider text-sky-400">
              Nadchodzące ({upcoming.length})
            </h3>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500">Brak nadchodzących spotkań.</p>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {upcoming.map((ev) => renderEventCard(ev, false))}
              </div>
            )}
          </div>

          {past.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-mono text-xs uppercase tracking-wider text-slate-500">
                Minione ({past.length})
              </h3>
              <div className="grid gap-5 lg:grid-cols-2">
                {past.map((ev) => renderEventCard(ev, true))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        closeOnBackdrop={false}
        title={editingEvent ? 'Edytuj wydarzenie' : 'Nowe wydarzenie w Hubie'}
        subtitle="Zaproponuj call, co-working lub playtest na Discordzie."
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Tytuł *</label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Sobotni Co-working UE5 + Blender"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Typ</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as HubEventType)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Kanał Discord
              </label>
              <input
                type="text"
                maxLength={60}
                value={discordChannel}
                onChange={(e) => setDiscordChannel(e.target.value)}
                placeholder="#Spotkania / #Co-working"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-400">Data i godzina</label>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Czas (min)</label>
              <input
                type="number"
                min={10}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Powiązany projekt (opcjonalnie)
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            >
              <option value="">Ogólne (cały CoreLoop)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Agenda (każdy punkt w nowej linii)
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={agendaText}
              onChange={(e) => setAgendaText(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit">
              {editingEvent ? 'Zapisz zmiany' : 'Utwórz wydarzenie'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingEvent)}
        title="Usunąć trwale wydarzenie?"
        description={`Czy na pewno chcesz usunąć „${deletingEvent?.title ?? ''}”? Jeśli chcesz zachować historię obecności, użyj zamiast tego Archiwizuj lub Zdejmij z tablicy.`}
        confirmLabel="Usuń trwale"
        variant="danger"
        onConfirm={async () => {
          if (deletingEvent) await removeEvent(deletingEvent.id);
        }}
        onClose={() => setDeletingEvent(null)}
      />
    </div>
  );
}

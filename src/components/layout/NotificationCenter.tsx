'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  FolderArchive,
  GraduationCap,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { formatRelativeHoursPL, getProjectColumns, getTaskBlockerState } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

type NotifCategory = 'tasks' | 'comments' | 'assets' | 'hub';

interface DerivedNotification {
  id: string;
  category: NotifCategory;
  title: string;
  description: string;
  timestamp: string;
  href: string;
  severity: 'info' | 'warning' | 'success';
}

export function NotificationCenter() {
  const router = useRouter();
  const { user, isPmOrAdmin } = useAuth();
  const { projects, tasks, assets, mentorships, announcements, events } = useData();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | NotifCategory>('ALL');
  const [readIds, setReadIds] = useState<string[]>([]);

  const storageKey = user ? `coreloop:notifications:read:${user.uid}` : null;

  useEffect(() => {
    if (!storageKey) {
      setReadIds([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setReadIds(parsed.filter((x) => typeof x === 'string'));
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const markAsRead = (ids: string[]) => {
    if (!storageKey || ids.length === 0) return;
    setReadIds((prev) => {
      const next = Array.from(new Set([...prev, ...ids])).slice(-200);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const notifications = useMemo<DerivedNotification[]>(() => {
    if (!user) return [];
    const uid = user.uid;
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const list: DerivedNotification[] = [];

    for (const task of tasks) {
      const proj = projectMap.get(task.projectId);
      if (!proj) continue;
      const cols = getProjectColumns(proj);
      const activeIds = new Set(cols.filter((c) => c.kind === 'in_progress').map((c) => c.id));
      const doneIds = new Set(cols.filter((c) => c.kind === 'done').map((c) => c.id));
      const taskHref = `/projekty/${proj.slug}/zadania/${task.id}`;
      const isMine = task.assigneeId === uid;
      const isCoAssignee = Array.isArray(task.coAssigneeIds) && task.coAssigneeIds.includes(uid);

      // 0. Przypisanie do zadania (główny wykonawca lub współwykonawca)
      if (isMine && !doneIds.has(task.status)) {
        list.push({
          id: `assigned-${task.id}-${task.claimedAt ?? ''}`,
          category: 'tasks',
          title: 'Jesteś przypisany do zadania',
          description: `${proj.title} • ${task.title}`,
          timestamp: task.claimedAt || task.lastUpdateAt || task.createdAt,
          href: taskHref,
          severity: 'info',
        });
      } else if (isCoAssignee && !doneIds.has(task.status)) {
        list.push({
          id: `coassigned-${task.id}`,
          category: 'tasks',
          title: 'Współtworzysz zadanie grupowe',
          description: `${proj.title} • ${task.title}`,
          timestamp: task.lastUpdateAt || task.createdAt,
          href: taskHref,
          severity: 'info',
        });
      }

      // 0b. Powiadomienie o zdjęciu z zadania (jeśli zapisano w notatce)
      if (task.lastNote && task.lastNote.includes('Zdjęto z zadania:')) {
        list.push({
          id: `unassigned-${task.id}-${task.lastUpdateAt ?? ''}`,
          category: 'tasks',
          title: 'Zmieniono przypisanie zadania',
          description: `${proj.title} • ${task.title} — ${task.lastNote}`,
          timestamp: task.lastUpdateAt || task.createdAt,
          href: taskHref,
          severity: 'warning',
        });
      }

      // 1. Ostrzeżenia Anti-Blocker na moich zadaniach
      if (isMine && activeIds.has(task.status)) {
        const blocker = getTaskBlockerState(task, activeIds);
        if (blocker.level !== 'ok') {
          list.push({
            id: `blocker-${task.id}-${blocker.level}`,
            category: 'tasks',
            title: `Wymagana aktualizacja (${blocker.hoursSinceUpdate}h)`,
            description: `${proj.title} • ${task.title}`,
            timestamp: task.lastUpdateAt || task.claimedAt || task.createdAt,
            href: taskHref,
            severity: 'warning',
          });
        }
      }

      // 2. Zadanie trafiło do REVIEW / GOTOWE
      const colObj = cols.find((c) => c.id === task.status);
      const isReview =
        colObj &&
        (colObj.title.toLowerCase().includes('review') ||
          colObj.title.toLowerCase().includes('przegl'));
      if (doneIds.has(task.status) && isMine) {
        list.push({
          id: `done-${task.id}-${task.lastUpdateAt ?? ''}`,
          category: 'tasks',
          title: 'Twoje zadanie jest w kolumnie GOTOWE',
          description: `${proj.title} • ${task.title}`,
          timestamp: task.lastUpdateAt || task.createdAt,
          href: taskHref,
          severity: 'success',
        });
      } else if (isReview && (isMine || isPmOrAdmin)) {
        list.push({
          id: `review-${task.id}-${task.lastUpdateAt ?? ''}`,
          category: 'tasks',
          title: isMine ? 'Twoje zadanie czeka na REVIEW' : 'Nowe zadanie do REVIEW',
          description: `${proj.title} • ${task.title}`,
          timestamp: task.lastUpdateAt || task.createdAt,
          href: taskHref,
          severity: 'info',
        });
      }

      // 3. Handoff / zwrot do puli
      if (task.lastNote && task.lastNote.startsWith('Handoff:') && isPmOrAdmin) {
        list.push({
          id: `handoff-${task.id}-${task.lastUpdateAt ?? ''}`,
          category: 'tasks',
          title: 'Zadanie wróciło do puli (do poprawy / handoff)',
          description: `${proj.title} • ${task.title} — ${task.lastNote}`,
          timestamp: task.lastUpdateAt || task.createdAt,
          href: taskHref,
          severity: 'warning',
        });
      }

      // 4. Nowe komentarze od innych osób w moich zadaniach lub zadaniach, w których brałem udział
      const comments = Array.isArray(task.comments) ? task.comments : [];
      const iCommented = comments.some((c) => c.authorId === uid);
      if (isMine || iCommented) {
        const lastOther = [...comments].reverse().find((c) => c.authorId !== uid);
        if (lastOther) {
          list.push({
            id: `comment-${task.id}-${lastOther.id}`,
            category: 'comments',
            title: `Nowy komentarz od ${lastOther.authorName}`,
            description: `${task.title}: „${lastOther.text}”`,
            timestamp: lastOther.createdAt,
            href: taskHref,
            severity: 'info',
          });
        }
      }
    }

    // 5. Status moich assetów
    for (const a of assets) {
      if (a.uploaderId !== uid) continue;
      if (a.status === 'Zatwierdzone') {
        list.push({
          id: `asset-ok-${a.id}-${a.updatedAt}`,
          category: 'assets',
          title: 'Twój asset został zatwierdzony',
          description: a.name,
          timestamp: a.updatedAt || a.createdAt,
          href: '/assety',
          severity: 'success',
        });
      } else if (a.status === 'Do przeglądu' && isPmOrAdmin) {
        list.push({
          id: `asset-rev-${a.id}-${a.updatedAt}`,
          category: 'assets',
          title: 'Asset czeka na przegląd',
          description: a.name,
          timestamp: a.updatedAt || a.createdAt,
          href: '/assety',
          severity: 'info',
        });
      }
    }

    // 6. Pary mentorskie
    for (const m of mentorships) {
      if (m.mentorId === uid || m.menteeId === uid) {
        list.push({
          id: `mentor-${m.id}`,
          category: 'hub',
          title: m.mentorId === uid ? 'Nowy podopieczny pod Twoimi skrzydłami' : 'Przypisano Ci Mentora',
          description: m.topic,
          timestamp: m.createdAt,
          href: '/centrum?tab=mentoring',
          severity: 'success',
        });
      }
    }

    // 7. Przypięte ogłoszenia
    for (const ann of announcements) {
      if (ann.pinned) {
        list.push({
          id: `ann-${ann.id}`,
          category: 'hub',
          title: `Ogłoszenie: ${ann.title}`,
          description: ann.content.slice(0, 110),
          timestamp: ann.createdAt,
          href: '/hub',
          severity: 'info',
        });
      }
    }

    // 8. Nadchodzące wydarzenia (w ciągu 7 dni)
    const nowMs = Date.now();
    for (const ev of events) {
      if (ev.archived || ev.hiddenFromBoard) continue;
      const startMs = new Date(ev.startsAt).getTime();
      if (startMs > nowMs && startMs - nowMs <= 7 * 24 * 3600 * 1000) {
        list.push({
          id: `event-${ev.id}`,
          category: 'hub',
          title: `Nadchodzące wydarzenie: ${ev.title}`,
          description: `${ev.type} • ${ev.discordChannel}`,
          timestamp: ev.startsAt,
          href: '/hub',
          severity: 'info',
        });
      }
    }

    return list
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
      .slice(0, 40);
  }, [user, isPmOrAdmin, projects, tasks, assets, mentorships, announcements, events]);

  if (!user) return null;

  const readSet = new Set(readIds);
  const unreadCount = notifications.filter((n) => !readSet.has(n.id)).length;

  const visible = notifications.filter((n) => {
    if (filter === 'UNREAD') return !readSet.has(n.id);
    if (filter === 'ALL') return true;
    return n.category === filter;
  });

  const renderIcon = (n: DerivedNotification) => {
    if (n.severity === 'warning') return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />;
    if (n.category === 'comments') return <MessageSquare className="h-4 w-4 shrink-0 text-sky-400" />;
    if (n.category === 'assets') return <FolderArchive className="h-4 w-4 shrink-0 text-emerald-400" />;
    if (n.category === 'hub') {
      if (n.title.startsWith('Ogłoszenie:')) return <Megaphone className="h-4 w-4 shrink-0 text-purple-400" />;
      if (n.title.includes('Mentor') || n.title.includes('podopieczny')) {
        return <GraduationCap className="h-4 w-4 shrink-0 text-emerald-400" />;
      }
      return <Calendar className="h-4 w-4 shrink-0 text-sky-400" />;
    }
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Centrum powiadomień"
        aria-label="Centrum powiadomień"
        className="relative inline-flex items-center justify-center rounded-lg border border-slate-800 bg-[var(--cl-bg-surface)] p-2 text-slate-300 transition-all hover:border-[var(--cl-accent)] hover:text-white"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 font-mono text-[9px] font-bold text-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Centrum Powiadomień"
        subtitle={
          unreadCount > 0
            ? `Masz ${unreadCount} nieprzeczytanych aktualizacji.`
            : 'Wszystkie powiadomienia są przeczytane.'
        }
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ALL' as const, label: 'Wszystkie' },
                { id: 'UNREAD' as const, label: `Nieprzeczytane (${unreadCount})` },
                { id: 'tasks' as const, label: 'Zadania' },
                { id: 'comments' as const, label: 'Komentarze' },
                { id: 'assets' as const, label: 'Assety' },
                { id: 'hub' as const, label: 'Hub' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                    filter === t.id
                      ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                      : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => markAsRead(notifications.map((n) => n.id))}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Oznacz wszystkie
              </Button>
            )}
          </div>

          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {visible.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-xs text-slate-500">
                Brak powiadomień w tej kategorii.
              </div>
            ) : (
              visible.map((n) => {
                const isUnread = !readSet.has(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markAsRead([n.id]);
                      setOpen(false);
                      router.push(n.href);
                    }}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      isUnread
                        ? 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.07)] hover:bg-[rgb(var(--cl-accent-rgb)/0.14)]'
                        : 'border-slate-800/80 bg-[#0b0e14]/70 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="mt-0.5">{renderIcon(n)}</div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-white">{n.title}</p>
                        {isUnread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--cl-accent)]" />
                        )}
                      </div>
                      <p className="line-clamp-2 text-[11px] text-slate-300">{n.description}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {formatRelativeHoursPL(n.timestamp)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}

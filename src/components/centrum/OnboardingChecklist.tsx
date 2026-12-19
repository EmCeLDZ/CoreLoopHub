'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Circle, Sparkles, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Card } from '@/components/ui/Card';

const DISMISS_KEY = 'coreloop-onboarding-dismissed-v1';

export function OnboardingChecklist() {
  const { user, profile, isDemoMode } = useAuth();
  const { projectMembers, mentorships, tasks } = useData();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  if (isDemoMode || !user || dismissed) return null;

  const hasProfile = Boolean(profile?.hasCompletedProfile);
  const hasProject = projectMembers.some((m) => m.userId === user.uid);
  const hasMentorship = Boolean(
    profile?.isMentor ||
      mentorships.some(
        (m) =>
          m.status === 'active' &&
          (m.mentorId === user.uid || m.menteeId === user.uid)
      )
  );
  const hasTask = tasks.some((t) => t.assigneeId === user.uid);

  const steps = [
    {
      id: 'profile',
      label: 'Uzupełnij Kartę Postaci',
      href: '/postac',
      done: hasProfile,
    },
    {
      id: 'project',
      label: 'Dołącz rolą do projektu',
      href: '/projekty',
      done: hasProject,
    },
    {
      id: 'mentor',
      label: 'Dobierz mentora / zadeklaruj wsparcie',
      href: '/centrum?tab=mentoring',
      done: hasMentorship,
    },
    {
      id: 'task',
      label: 'Przejmij pierwsze zadanie 2–4h',
      href: '/projekty',
      done: hasTask,
    },
  ];

  const completed = steps.filter((s) => s.done).length;
  if (completed === steps.length) return null;

  const pct = Math.round((completed / steps.length) * 100);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  return (
    <Card className="space-y-4 border-[rgb(var(--cl-accent-rgb)/0.35)] bg-[rgb(var(--cl-accent-rgb)/0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--cl-accent)' }} />
            <h2 className="text-sm font-bold text-white">
              Pierwsze 15 minut w CoreLoop ({completed}/{steps.length})
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Wykonaj te 4 krótkie kroki, aby od razu włączyć się do zespołu.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-white"
          aria-label="Ukryj checklistę"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: 'var(--cl-accent)' }}
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step) => (
          <Link
            key={step.id}
            href={step.href}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
              step.done
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-slate-800 bg-[#0b0e14] text-slate-200 hover:border-[var(--cl-accent)]'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              {step.done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-slate-500" />
              )}
              <span className={step.done ? 'line-through opacity-80' : ''}>
                {step.label}
              </span>
            </span>
            {!step.done && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
          </Link>
        ))}
      </div>
    </Card>
  );
}

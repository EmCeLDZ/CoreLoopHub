'use client';

import React, { useState } from 'react';
import { Calendar, Megaphone, Vote } from 'lucide-react';
import { PollsTab } from '@/components/hub/PollsTab';
import { EventsTab } from '@/components/hub/EventsTab';
import { AnnouncementsTab } from '@/components/hub/AnnouncementsTab';

type HubTab = 'polls' | 'events' | 'announcements';

export default function HubPage() {
  const [activeTab, setActiveTab] = useState<HubTab>('polls');

  const tabs: { id: HubTab; label: string; icon: React.ElementType }[] = [
    { id: 'polls', label: 'Ankiety', icon: Vote },
    { id: 'events', label: 'Wydarzenia i Spotkania', icon: Calendar },
    { id: 'announcements', label: 'Ogłoszenia & Podsumowania', icon: Megaphone },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
          Centralny Hub Organizacyjny
        </span>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Ankiety, Spotkania i Ewolucja Cykli
        </h1>
        <p className="text-sm text-slate-400">
          Wszystkie decyzje zespołu, terminy co-workingów, przypięte ogłoszenia oraz podsumowania cykli w
          jednym miejscu.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-[#111622] text-slate-400 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'polls' && <PollsTab />}
      {activeTab === 'events' && <EventsTab />}
      {activeTab === 'announcements' && <AnnouncementsTab />}
    </div>
  );
}

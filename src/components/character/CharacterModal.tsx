'use client';

import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { CharacterCard } from '@/components/character/CharacterCard';
import { useData } from '@/context/DataContext';
import type { Project, UserProfile } from '@/types';

interface CharacterModalProps {
  profile: UserProfile | null;
  projects: Project[];
  onClose: () => void;
}

export function CharacterModal({ profile, projects, onClose }: CharacterModalProps) {
  const { projectMembers, teams, getUserXp } = useData();
  const xpInfo = profile ? getUserXp(profile) : undefined;
  const userMemberships = profile
    ? projectMembers.filter((m) => m.userId === profile.uid)
    : [];
  const userTeams = profile
    ? teams.filter((t) => t.members.some((m) => m.userId === profile.uid))
    : [];

  return (
    <Modal
      open={Boolean(profile)}
      onClose={onClose}
      title={profile ? `Karta Postaci — ${profile.displayName}` : 'Karta Postaci'}
      subtitle={profile?.experienceDetails || profile?.primaryRole}
      maxWidth="lg"
    >
      {profile && (
        <div className="space-y-4">
          <CharacterCard
            profile={profile}
            projects={projects}
            memberships={userMemberships}
            teams={userTeams}
            xpInfo={xpInfo}
            compact={false}
            showRadar
          />
          {profile.isMentor && profile.mentoringTopics && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-100">
              <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
                Tematy mentorskie
              </p>
              <p className="mt-1">{profile.mentoringTopics}</p>
            </div>
          )}
          {profile.preferredTimes.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5 text-xs text-slate-300">
              <p className="font-mono uppercase tracking-wider text-slate-500">
                Preferowane pory pracy ({profile.timezone})
              </p>
              <p className="mt-1">{profile.preferredTimes.join(' • ')}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

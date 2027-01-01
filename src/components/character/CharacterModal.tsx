'use client';

import React from 'react';
import { Award, CheckCircle2, FolderArchive, GraduationCap, Trophy } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { CharacterCard } from '@/components/character/CharacterCard';
import { useData } from '@/context/DataContext';
import { LEVEL_TIER_META } from '@/lib/xpSystem';
import type { Project, UserProfile } from '@/types';

interface CharacterModalProps {
  profile: UserProfile | null;
  projects: Project[];
  onClose: () => void;
}

export function CharacterModal({ profile, projects, onClose }: CharacterModalProps) {
  const { projectMembers, teams, getUserXp } = useData();
  const xpInfo = profile ? getUserXp(profile) : undefined;
  const tierMeta = xpInfo ? LEVEL_TIER_META[xpInfo.tier] : null;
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
      subtitle={
        xpInfo && tierMeta
          ? `Poziom ${xpInfo.level} • ${xpInfo.title} • Ranga: ${tierMeta.label}`
          : profile?.experienceDetails || profile?.primaryRole
      }
      maxWidth="xl"
    >
      {profile && (
        <div className="animate-fade-up space-y-4">
          <CharacterCard
            profile={profile}
            projects={projects}
            memberships={userMemberships}
            teams={userTeams}
            xpInfo={xpInfo}
            compact={false}
            showRadar
          />

          {/* Statystyki dorobku RPG */}
          {xpInfo && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  Zadania Gotowe
                </span>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {xpInfo.completedTasksCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  <FolderArchive className="h-3 w-3 text-sky-400" />
                  Assety (zatw.)
                </span>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {xpInfo.assetsCount}{' '}
                  <span className="text-xs font-normal text-sky-400">
                    ({xpInfo.approvedAssetsCount})
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  <GraduationCap className="h-3 w-3 text-purple-400" />
                  Podopieczni
                </span>
                <p className="mt-1 font-mono text-base font-bold text-white">
                  {xpInfo.mentorPairsCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  <Trophy className="h-3 w-3 text-amber-400" />
                  Osiągnięcia
                </span>
                <p className="mt-1 font-mono text-base font-bold text-amber-200">
                  {xpInfo.badges.length} / {xpInfo.allAchievements.length}
                </p>
              </div>
            </div>
          )}

          {/* Zdobyte osiągnięcia */}
          {xpInfo && xpInfo.badges.length > 0 && (
            <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                <Award className="h-3.5 w-3.5" />
                Zdobyte Osiągnięcia ({xpInfo.badges.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {xpInfo.badges.map((b) => (
                  <span
                    key={b.id}
                    title={b.description}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2 py-1 font-mono text-[11px] font-medium text-amber-100"
                  >
                    <Award className="h-3 w-3 text-amber-400" />
                    {b.label}
                  </span>
                ))}
              </div>
            </div>
          )}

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

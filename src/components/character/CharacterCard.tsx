import React from 'react';
import { Clock, ExternalLink, GraduationCap, HeartHandshake, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { StatsRadarChart } from '@/components/character/StatsRadarChart';
import { ROLE_SHORT_LABELS, type Project, type UserProfile } from '@/types';
import { cn, sanitizeSafeUrl } from '@/lib/utils';
import type { UserXpSummary } from '@/lib/xpSystem';

interface CharacterCardProps {
  profile: UserProfile;
  projects?: Project[];
  xpInfo?: UserXpSummary;
  compact?: boolean;
  showRadar?: boolean;
  onClick?: () => void;
}

const STAT_LABELS: { key: keyof UserProfile['stats']; label: string }[] = [
  { key: 'tech', label: 'Technologia' },
  { key: 'art', label: 'Art & UI' },
  { key: 'design', label: 'Game Design' },
  { key: 'audio', label: 'Audio' },
  { key: 'communication', label: 'Komunikacja' },
  { key: 'organization', label: 'Organizacja' },
];

export function CharacterCard({
  profile,
  projects = [],
  xpInfo,
  compact = false,
  showRadar = true,
  onClick,
}: CharacterCardProps) {
  const statusVariant =
    profile.availabilityStatus === 'Aktywny'
      ? 'emerald'
      : profile.availabilityStatus === 'Ograniczony czas'
      ? 'amber'
      : 'red';

  return (
    <Card
      glow={Boolean(onClick)}
      onClick={onClick}
      className={cn(
        'flex flex-col gap-4',
        onClick && 'cursor-pointer hover:bg-[#141b2a]'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.avatarUrl}
            alt={profile.displayName}
            className="h-14 w-14 shrink-0 rounded-xl border border-slate-700 bg-slate-900 object-cover"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-bold text-white">
                {profile.displayName}
              </h3>
              {profile.appRole === 'admin' && (
                <Badge variant="amber" mono>
                  ADMIN
                </Badge>
              )}
              {profile.appRole === 'pm' && (
                <Badge variant="purple" mono>
                  PM
                </Badge>
              )}
            </div>
            {profile.discordHandle && (
              <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-sky-400">
                <MessageSquare className="h-3 w-3" />
                {profile.discordHandle}
              </p>
            )}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge variant={statusVariant}>{profile.availabilityStatus}</Badge>
              <Badge variant="slate" mono>
                {profile.experienceLevel}
              </Badge>
              {xpInfo && (
                <Badge variant="sky" mono>
                  LVL {xpInfo.level} • {xpInfo.title}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {xpInfo && (
        <div className="space-y-1 rounded-xl border border-slate-800/80 bg-[#0b0e14]/70 px-3 py-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>
              LVL {xpInfo.level} ({xpInfo.totalXp} XP)
            </span>
            <span style={{ color: 'var(--cl-accent)' }}>
              {xpInfo.progressPct}% do LVL {xpInfo.level + 1}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${xpInfo.progressPct}%`,
                backgroundColor: 'var(--cl-accent)',
              }}
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
          Klasa główna
        </p>
        <Badge variant="sky" className="text-xs">
          {profile.primaryRole}
        </Badge>
        {profile.secondaryRoles.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {profile.secondaryRoles.map((role) => (
              <Badge key={role} variant="slate" mono>
                + {ROLE_SHORT_LABELS[role] ?? role}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {(profile.isMentor || profile.needsMentor) && (
        <div className="flex flex-wrap gap-1.5">
          {profile.isMentor && (
            <Badge variant="emerald">
              <GraduationCap className="h-3.5 w-3.5" />
              Mentor
              {profile.mentorRoles && profile.mentorRoles.length > 0
                ? `: ${profile.mentorRoles.map((r) => ROLE_SHORT_LABELS[r] ?? r).join(', ')}`
                : ''}
            </Badge>
          )}
          {profile.needsMentor && (
            <Badge variant="amber">
              <HeartHandshake className="h-3.5 w-3.5" />
              Szuka mentora
              {profile.wantedMentorRoles && profile.wantedMentorRoles.length > 0
                ? `: ${profile.wantedMentorRoles.map((r) => ROLE_SHORT_LABELS[r] ?? r).join(', ')}`
                : ''}
            </Badge>
          )}
        </div>
      )}

      {profile.bio && (
        <p className={cn('text-sm text-slate-300 leading-relaxed', compact && 'line-clamp-3')}>
          {profile.bio}
        </p>
      )}

      {showRadar ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0b0e14]/70 p-2">
          <StatsRadarChart stats={profile.stats} height={compact ? 195 : 225} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {STAT_LABELS.map((item) => (
            <div key={item.key} className="rounded-lg border border-slate-800 bg-[#0b0e14]/60 px-2.5 py-1.5">
              <div className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>{item.label}</span>
                <span style={{ color: 'var(--cl-accent)' }}>{profile.stats[item.key]}/10</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${profile.stats[item.key] * 10}%`,
                    backgroundColor: 'var(--cl-accent)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {profile.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {profile.skills.slice(0, compact ? 6 : 14).map((skill) => (
            <span
              key={skill}
              className="rounded border border-slate-800 bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-slate-300"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {projects.length > 0 && (
        <div className="border-t border-slate-800/80 pt-3">
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Projekty w ekipie
          </p>
          <div className="flex flex-wrap gap-1.5">
            {projects.map((proj) => (
              <Badge key={proj.id} variant="sky" mono>
                {proj.title}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-mono">
          <Clock className="h-3.5 w-3.5 text-sky-400" />
          ~{profile.hoursPerWeek}h / tydz.
        </span>

        {!compact && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(profile.portfolioLinks).map(([key, url]) => {
              const safeUrl = sanitizeSafeUrl(url);
              return safeUrl ? (
                <a
                  key={key}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-sky-400 hover:underline"
                >
                  {key}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : null;
            })}
          </div>
        )}
      </div>
    </Card>
  );
}

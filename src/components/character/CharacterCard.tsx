import React from 'react';
import {
  Award,
  Clock,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Sparkles,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { StatsRadarChart } from '@/components/character/StatsRadarChart';
import {
  ROLE_SHORT_LABELS,
  type Project,
  type ProjectMember,
  type Team,
  type UserProfile,
} from '@/types';
import { cn, sanitizeSafeUrl } from '@/lib/utils';
import { LEVEL_TIER_META, type UserXpSummary } from '@/lib/xpSystem';

interface CharacterCardProps {
  profile: UserProfile;
  projects?: Project[];
  memberships?: ProjectMember[];
  teams?: Team[];
  xpInfo?: UserXpSummary;
  compact?: boolean;
  showRadar?: boolean;
  onClick?: () => void;
}

const ACCENT_STYLES: Record<
  string,
  { bar: string; border: string; chip: string }
> = {
  sky: {
    bar: 'bg-sky-400',
    border: 'border-sky-500/35',
    chip: 'border-sky-500/40 bg-sky-500/12 text-sky-200',
  },
  emerald: {
    bar: 'bg-emerald-400',
    border: 'border-emerald-500/35',
    chip: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200',
  },
  amber: {
    bar: 'bg-amber-400',
    border: 'border-amber-500/35',
    chip: 'border-amber-500/40 bg-amber-500/12 text-amber-200',
  },
  purple: {
    bar: 'bg-purple-400',
    border: 'border-purple-500/35',
    chip: 'border-purple-500/40 bg-purple-500/12 text-purple-200',
  },
  rose: {
    bar: 'bg-rose-400',
    border: 'border-rose-500/35',
    chip: 'border-rose-500/40 bg-rose-500/12 text-rose-200',
  },
  cyan: {
    bar: 'bg-cyan-400',
    border: 'border-cyan-500/35',
    chip: 'border-cyan-500/40 bg-cyan-500/12 text-cyan-200',
  },
};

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
  memberships = [],
  teams = [],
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

  const primaryAccentKey =
    projects.length > 0
      ? projects[0].coverAccent && ACCENT_STYLES[projects[0].coverAccent]
        ? projects[0].coverAccent
        : 'sky'
      : teams.length > 0
      ? 'cyan'
      : '';
  const theme = primaryAccentKey ? ACCENT_STYLES[primaryAccentKey] : null;
  const membershipByProject = new Map(memberships.map((m) => [m.projectId, m]));
  const tierMeta = xpInfo ? LEVEL_TIER_META[xpInfo.tier] : null;
  const isHighTier =
    xpInfo &&
    (xpInfo.tier === 'gold' ||
      xpInfo.tier === 'emerald' ||
      xpInfo.tier === 'mythic' ||
      xpInfo.tier === 'celestial');
  const isMythicPlus =
    xpInfo && (xpInfo.tier === 'mythic' || xpInfo.tier === 'celestial');

  return (
    <Card
      glow={Boolean(onClick)}
      onClick={onClick}
      className={cn(
        'relative flex flex-col gap-4 overflow-hidden',
        tierMeta ? tierMeta.borderClass : theme && theme.border,
        isMythicPlus && tierMeta && `ring-1 ${tierMeta.ringClass}`,
        onClick && 'cursor-pointer hover:bg-[#141b2a]'
      )}
      style={
        tierMeta && isHighTier
          ? {
              boxShadow: `0 12px 36px -16px ${tierMeta.glowHex}70, inset 0 1px 0 0 ${tierMeta.glowHex}35`,
            }
          : undefined
      }
    >
      {/* Górny pasek energii zależny od poziomu */}
      {(tierMeta || theme) && (
        <div
          className="absolute inset-x-0 top-0 h-[3px]"
          style={tierMeta ? { background: tierMeta.gradient } : undefined}
        />
      )}

      {/* Ambient aura + holograficzny połysk dla wyższych poziomów */}
      {tierMeta && isHighTier && (
        <>
          <div
            aria-hidden="true"
            className="animate-aura-breathe pointer-events-none absolute -right-14 -top-14 h-36 w-36 rounded-full blur-3xl"
            style={{ background: tierMeta.gradient }}
          />
          <div
            aria-hidden="true"
            className="animate-holo-foil pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
          />
        </>
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            {tierMeta && isHighTier && (
              <div
                aria-hidden="true"
                className="animate-aura-breathe absolute -inset-1 rounded-2xl opacity-60 blur-sm"
                style={{ background: tierMeta.gradient }}
              />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className={cn(
                'relative h-14 w-14 rounded-xl border-2 bg-slate-900 object-cover',
                tierMeta ? tierMeta.borderClass : 'border-slate-700'
              )}
            />
            {xpInfo && tierMeta && (
              <span
                className="absolute -bottom-1.5 -right-1.5 flex h-6 min-w-6 items-center justify-center rounded-md border border-white/20 px-1 font-mono text-[10px] font-black shadow-md"
                style={{ background: tierMeta.gradient, color: '#0b0e14' }}
                title={`Poziom ${xpInfo.level} • ${xpInfo.title} (${tierMeta.label})`}
              >
                L{xpInfo.level}
              </span>
            )}
          </div>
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
              {xpInfo && tierMeta && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold',
                    tierMeta.badgeClass
                  )}
                >
                  {isHighTier && <Sparkles className="h-2.5 w-2.5" />}
                  LVL {xpInfo.level} • {xpInfo.title}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {xpInfo && tierMeta && (
        <div className="relative space-y-1.5 rounded-xl border border-slate-800/80 bg-[#0b0e14]/75 px-3 py-2.5">
          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>
              Ranga: <strong className="text-white">{tierMeta.label}</strong> ({xpInfo.totalXp} XP)
            </span>
            <span style={{ color: tierMeta.glowHex }}>
              {xpInfo.progressPct}% do LVL {xpInfo.level + 1}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${xpInfo.progressPct}%`,
                background: tierMeta.gradient,
                boxShadow: `0 0 10px ${tierMeta.glowHex}`,
              }}
            />
          </div>
          {xpInfo.progressPct < 100 && xpInfo.nextUnlock && !compact && (
            <div className="flex items-center justify-between pt-0.5 font-mono text-[9px] text-slate-400">
              <span>Następna nagroda:</span>
              <span style={{ color: tierMeta.glowHex }}>
                LVL {xpInfo.nextUnlock.level} • {xpInfo.nextUnlock.label}
              </span>
            </div>
          )}
          {!compact && xpInfo.badges.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {xpInfo.badges.slice(0, 4).map((b) => (
                <span
                  key={b.id}
                  title={b.description}
                  className="inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-200"
                >
                  <Award className="h-2.5 w-2.5" />
                  {b.label}
                </span>
              ))}
              {xpInfo.badges.length > 4 && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                  +{xpInfo.badges.length - 4}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Wyraźne oznaczenie przydziału do Projektów i Teamów */}
      <div className="space-y-1.5 rounded-xl border border-slate-800/80 bg-[#0b0e14]/70 px-3 py-2.5">
        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
          Przydział: Projekty & Zespoły
        </p>
        {projects.length === 0 && teams.length === 0 ? (
          <Badge variant="slate" mono>
            Wolny — do przydzielenia
          </Badge>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {projects.map((proj) => {
              const style = ACCENT_STYLES[proj.coverAccent] ?? ACCENT_STYLES.sky;
              const mem = membershipByProject.get(proj.id);
              const roleShort = mem
                ? ROLE_SHORT_LABELS[mem.roleInProject] ?? mem.roleInProject
                : null;
              return (
                <span
                  key={proj.id}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium',
                    style.chip
                  )}
                >
                  <FolderKanban className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[140px]">{proj.title}</span>
                  {roleShort && <span className="opacity-75">• {roleShort}</span>}
                </span>
              );
            })}
            {teams.map((team) => {
              const slot = team.members.find((m) => m.userId === profile.uid);
              const roleShort = slot
                ? ROLE_SHORT_LABELS[slot.role] ?? slot.role
                : null;
              return (
                <span
                  key={team.id}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium',
                    ACCENT_STYLES.cyan.chip
                  )}
                >
                  <Users className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[140px]">{team.name}</span>
                  {roleShort && <span className="opacity-75">• {roleShort}</span>}
                </span>
              );
            })}
          </div>
        )}
      </div>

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

      {showRadar && !compact && (
        <div className="relative space-y-2 rounded-xl border border-slate-800/80 bg-[#0b0e14]/70 p-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
            {STAT_LABELS.map(({ key, label }) => {
              const val = profile.stats[key];
              return (
                <div key={key} className="space-y-0.5">
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-bold text-white">{val}/10</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, val * 10)}%`,
                        background: tierMeta ? tierMeta.gradient : 'var(--cl-accent)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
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

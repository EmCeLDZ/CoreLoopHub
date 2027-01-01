import type {
  AssetItem,
  EventRsvp,
  MentorshipPair,
  PitchVote,
  PollVote,
  ProjectPitch,
  TaskItem,
  UserProfile,
} from '@/types';

export type LevelTier =
  | 'iron'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'emerald'
  | 'mythic'
  | 'celestial';

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type AchievementCategory =
  | 'tasks'
  | 'assets'
  | 'mentoring'
  | 'community'
  | 'mastery';

export interface XpBadge {
  id: string;
  label: string;
  description: string;
  rarity: AchievementRarity;
  category: AchievementCategory;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface UserXpSummary {
  totalXp: number;
  level: number;
  title: string;
  tier: LevelTier;
  currentLevelFloor: number;
  nextLevelTarget: number;
  progressPct: number;
  breakdown: {
    profileXp: number;
    tasksXp: number;
    assetsXp: number;
    mentoringXp: number;
    communityXp: number;
  };
  completedTasksCount: number;
  highPriorityTasksCount: number;
  assetsCount: number;
  approvedAssetsCount: number;
  mentorPairsCount: number;
  /** Tylko zdobyte osiągnięcia (dla kompatybilności wstecznej i kompaktowych list) */
  badges: XpBadge[];
  /** Pełna lista osiągnięć (zdobyte + do zdobycia z paskiem postępu) */
  allAchievements: XpBadge[];
}

export const LEVEL_THRESHOLDS: Array<{
  level: number;
  minXp: number;
  title: string;
  tier: LevelTier;
}> = [
  { level: 1, minXp: 0, title: 'Rekrut CoreLoop', tier: 'iron' },
  { level: 2, minXp: 100, title: 'Adept Cyklu', tier: 'iron' },
  { level: 3, minXp: 250, title: 'Rzemieślnik', tier: 'bronze' },
  { level: 4, minXp: 450, title: 'Budowniczy', tier: 'bronze' },
  { level: 5, minXp: 700, title: 'Twórca MVP', tier: 'silver' },
  { level: 6, minXp: 1000, title: 'Inżynier Pętli', tier: 'silver' },
  { level: 7, minXp: 1400, title: 'Weteran Cyklu', tier: 'gold' },
  { level: 8, minXp: 1900, title: 'Architekt Gier', tier: 'gold' },
  { level: 9, minXp: 2500, title: 'Mistrz CoreLoop', tier: 'emerald' },
  { level: 10, minXp: 3200, title: 'Kustosz Builda', tier: 'emerald' },
  { level: 11, minXp: 4000, title: 'Lider Produkcji', tier: 'emerald' },
  { level: 12, minXp: 5000, title: 'Mistrz Rzemiosła', tier: 'mythic' },
  { level: 13, minXp: 6200, title: 'Strażnik Jakości', tier: 'mythic' },
  { level: 14, minXp: 7600, title: 'Wirtuoz Silnika', tier: 'mythic' },
  { level: 15, minXp: 9200, title: 'Legenda Cyklu', tier: 'mythic' },
  { level: 16, minXp: 11000, title: 'Tytan Gamedevu', tier: 'celestial' },
  { level: 17, minXp: 13000, title: 'Arcymistrz CoreLoop', tier: 'celestial' },
  { level: 18, minXp: 15500, title: 'Kowal Światów', tier: 'celestial' },
  { level: 19, minXp: 18500, title: 'Ikona Społeczności', tier: 'celestial' },
  { level: 20, minXp: 22000, title: 'Nieśmiertelny Twórca', tier: 'celestial' },
];

export const LEVEL_TIER_META: Record<
  LevelTier,
  {
    label: string;
    ringClass: string;
    borderClass: string;
    glowHex: string;
    gradient: string;
    badgeClass: string;
  }
> = {
  iron: {
    label: 'Żelazo',
    ringClass: 'ring-slate-500/40',
    borderClass: 'border-slate-700',
    glowHex: '#94a3b8',
    gradient: 'linear-gradient(135deg, #64748b, #94a3b8)',
    badgeClass: 'border-slate-600 bg-slate-800/70 text-slate-200',
  },
  bronze: {
    label: 'Brąz',
    ringClass: 'ring-amber-600/50',
    borderClass: 'border-amber-700/60',
    glowHex: '#d97706',
    gradient: 'linear-gradient(135deg, #b45309, #f59e0b)',
    badgeClass: 'border-amber-600/50 bg-amber-950/50 text-amber-200',
  },
  silver: {
    label: 'Srebro',
    ringClass: 'ring-sky-400/55',
    borderClass: 'border-sky-400/50',
    glowHex: '#38bdf8',
    gradient: 'linear-gradient(135deg, #38bdf8, #e2e8f0)',
    badgeClass: 'border-sky-400/50 bg-sky-950/50 text-sky-200',
  },
  gold: {
    label: 'Złoto',
    ringClass: 'ring-amber-400/65',
    borderClass: 'border-amber-400/60',
    glowHex: '#fbbf24',
    gradient: 'linear-gradient(135deg, #f59e0b, #fef08a)',
    badgeClass: 'border-amber-400/60 bg-amber-500/15 text-amber-200',
  },
  emerald: {
    label: 'Szmaragd',
    ringClass: 'ring-emerald-400/70',
    borderClass: 'border-emerald-400/60',
    glowHex: '#34d399',
    gradient: 'linear-gradient(135deg, #10b981, #5eead4)',
    badgeClass: 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200',
  },
  mythic: {
    label: 'Mityczny',
    ringClass: 'ring-purple-400/75',
    borderClass: 'border-purple-400/65',
    glowHex: '#c084fc',
    gradient: 'linear-gradient(135deg, #a855f7, #ec4899, #38bdf8)',
    badgeClass: 'border-purple-400/65 bg-purple-500/15 text-purple-200',
  },
  celestial: {
    label: 'Niebiański',
    ringClass: 'ring-cyan-300/80',
    borderClass: 'border-cyan-300/70',
    glowHex: '#22d3ee',
    gradient: 'linear-gradient(135deg, #22d3ee, #a855f7, #fbbf24)',
    badgeClass: 'border-cyan-300/70 bg-cyan-500/15 text-cyan-100',
  },
};

export function getLevelFromXp(totalXp: number): {
  level: number;
  title: string;
  tier: LevelTier;
  currentLevelFloor: number;
  nextLevelTarget: number;
  progressPct: number;
} {
  const last = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  if (totalXp >= last.minXp) {
    const step = 4000;
    const extraLevels = Math.floor((totalXp - last.minXp) / step);
    const level = last.level + extraLevels;
    const floor = last.minXp + extraLevels * step;
    const next = floor + step;
    return {
      level,
      title: level > 20 ? `Nieśmiertelny Twórca +${level - 20}` : last.title,
      tier: 'celestial',
      currentLevelFloor: floor,
      nextLevelTarget: next,
      progressPct: Math.min(100, Math.round(((totalXp - floor) / (next - floor)) * 100)),
    };
  }

  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1];
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (totalXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? {
        level: current.level + 1,
        minXp: current.minXp + 4000,
        title: last.title,
        tier: 'celestial' as LevelTier,
      };
    }
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.min(
    100,
    Math.round(((totalXp - current.minXp) / span) * 100)
  );

  return {
    level: current.level,
    title: current.title,
    tier: current.tier,
    currentLevelFloor: current.minXp,
    nextLevelTarget: next.minXp,
    progressPct,
  };
}

export function calculateUserXp(
  profile: UserProfile | undefined,
  data: {
    tasks: TaskItem[];
    assets: AssetItem[];
    mentorships: MentorshipPair[];
    pollVotes: PollVote[];
    eventRsvps: EventRsvp[];
    projectPitches?: ProjectPitch[];
    pitchVotes?: PitchVote[];
    doneColumnIds?: Set<string>;
    todoColumnIds?: Set<string>;
  }
): UserXpSummary {
  const uid = profile?.uid ?? '';
  const doneSet = data.doneColumnIds ?? new Set(['done']);
  const todoSet = data.todoColumnIds ?? new Set(['todo']);

  const profileXp = profile?.hasCompletedProfile ? 50 : 0;

  let tasksXp = 0;
  let completedTasksCount = 0;
  let highPriorityTasksCount = 0;
  let prCompletedTasksCount = 0;
  const completedProjectIds = new Set<string>();

  for (const t of data.tasks) {
    if (t.assigneeId !== uid) continue;
    if (doneSet.has(t.status)) {
      completedTasksCount += 1;
      completedProjectIds.add(t.projectId);
      const isHigh = t.priority === 'high' || t.priority === 'critical';
      if (isHigh) highPriorityTasksCount += 1;
      if (t.prUrl && t.prUrl.trim().length > 8) prCompletedTasksCount += 1;
      tasksXp += isHigh ? 130 : 100;
    } else if (!todoSet.has(t.status)) {
      tasksXp += 15;
    }
  }

  let assetsXp = 0;
  let assetsCount = 0;
  let approvedAssetsCount = 0;
  for (const a of data.assets) {
    if (a.uploaderId !== uid) continue;
    assetsCount += 1;
    if (a.status === 'Zatwierdzone') {
      approvedAssetsCount += 1;
      assetsXp += 70;
    } else {
      assetsXp += 40;
    }
  }

  const mentorPairsCount = data.mentorships.filter((m) => m.mentorId === uid).length;
  const mentoringXp = mentorPairsCount * 60;

  const votesCount = data.pollVotes.filter((v) => v.userId === uid).length;
  const pitchVotesCount = (data.pitchVotes ?? []).filter(
    (v) => v.userId === uid
  ).length;
  const authoredPitches = (data.projectPitches ?? []).filter(
    (p) => p.authorId === uid
  );
  const promotedPitchesCount = authoredPitches.filter(
    (p) => p.status === 'promoted' || Boolean(p.promotedProjectSlug)
  ).length;
  const goingCount = data.eventRsvps.filter(
    (r) => r.userId === uid && r.status === 'going'
  ).length;

  const communityXp =
    votesCount * 15 +
    goingCount * 20 +
    pitchVotesCount * 10 +
    authoredPitches.length * 25 +
    promotedPitchesCount * 150;

  const totalXp = profileXp + tasksXp + assetsXp + mentoringXp + communityXp;
  const lvl = getLevelFromXp(totalXp);

  const allAchievements: XpBadge[] = [
    {
      id: 'first-task',
      label: 'Pierwsza Cegiełka',
      description: 'Ukończ 1 zadanie z tablicy (status Gotowe).',
      rarity: 'common',
      category: 'tasks',
      unlocked: completedTasksCount >= 1,
      progress: Math.min(completedTasksCount, 1),
      target: 1,
    },
    {
      id: 'reliable',
      label: 'Niezawodny',
      description: 'Ukończ 3 zadania z tablicy.',
      rarity: 'common',
      category: 'tasks',
      unlocked: completedTasksCount >= 3,
      progress: Math.min(completedTasksCount, 3),
      target: 3,
    },
    {
      id: 'production-machine',
      label: 'Maszyna Produkcyjna',
      description: 'Ukończ 10 zadań z tablicy.',
      rarity: 'rare',
      category: 'tasks',
      unlocked: completedTasksCount >= 10,
      progress: Math.min(completedTasksCount, 10),
      target: 10,
    },
    {
      id: 'studio-pillar',
      label: 'Filar Studia',
      description: 'Ukończ 25 zadań z tablicy.',
      rarity: 'epic',
      category: 'tasks',
      unlocked: completedTasksCount >= 25,
      progress: Math.min(completedTasksCount, 25),
      target: 25,
    },
    {
      id: 'critical-hero',
      label: 'Pogromca Krytyków',
      description: 'Ukończ 2 zadania o priorytecie Wysoki lub Krytyczny.',
      rarity: 'rare',
      category: 'tasks',
      unlocked: highPriorityTasksCount >= 2,
      progress: Math.min(highPriorityTasksCount, 2),
      target: 2,
    },
    {
      id: 'pr-contributor',
      label: 'Czysty PR',
      description: 'Ukończ 3 zadania z podpiętym linkiem do Pull Requesta / Issue.',
      rarity: 'rare',
      category: 'tasks',
      unlocked: prCompletedTasksCount >= 3,
      progress: Math.min(prCompletedTasksCount, 3),
      target: 3,
    },
    {
      id: 'multi-project',
      label: 'Wszechstronny',
      description: 'Ukończ zadania w co najmniej 2 różnych projektach.',
      rarity: 'epic',
      category: 'tasks',
      unlocked: completedProjectIds.size >= 2,
      progress: Math.min(completedProjectIds.size, 2),
      target: 2,
    },
    {
      id: 'asset-creator',
      label: 'Dostawca Assetów',
      description: 'Dodaj co najmniej 1 zasób do Banku Assetów.',
      rarity: 'common',
      category: 'assets',
      unlocked: assetsCount >= 1,
      progress: Math.min(assetsCount, 1),
      target: 1,
    },
    {
      id: 'asset-approved-3',
      label: 'Jakość Produkcyjna',
      description: 'Zdobądź status „Zatwierdzone” dla 3 swoich assetów.',
      rarity: 'rare',
      category: 'assets',
      unlocked: approvedAssetsCount >= 3,
      progress: Math.min(approvedAssetsCount, 3),
      target: 3,
    },
    {
      id: 'asset-approved-10',
      label: 'Skarbiec Studia',
      description: 'Zdobądź status „Zatwierdzone” dla 10 swoich assetów.',
      rarity: 'epic',
      category: 'assets',
      unlocked: approvedAssetsCount >= 10,
      progress: Math.min(approvedAssetsCount, 10),
      target: 10,
    },
    {
      id: 'mentor-guide',
      label: 'Przewodnik',
      description: 'Weź pod swoje skrzydła co najmniej 1 osobę jako Mentor.',
      rarity: 'rare',
      category: 'mentoring',
      unlocked: mentorPairsCount >= 1,
      progress: Math.min(mentorPairsCount, 1),
      target: 1,
    },
    {
      id: 'mentor-academy',
      label: 'Akademia CoreLoop',
      description: 'Wspieraj 5 osób jako Mentor.',
      rarity: 'epic',
      category: 'mentoring',
      unlocked: mentorPairsCount >= 5,
      progress: Math.min(mentorPairsCount, 5),
      target: 5,
    },
    {
      id: 'community-voice',
      label: 'Głos Ekipy',
      description: 'Weź udział w ankiecie lub zadeklaruj obecność na spotkaniu.',
      rarity: 'common',
      category: 'community',
      unlocked: votesCount >= 1 || goingCount >= 1,
      progress: Math.min(votesCount + goingCount, 1),
      target: 1,
    },
    {
      id: 'event-regular',
      label: 'Bywalec Playtestów',
      description: 'Zadeklaruj udział w 3 wydarzeniach Hubu (playtesty / calle).',
      rarity: 'rare',
      category: 'community',
      unlocked: goingCount >= 3,
      progress: Math.min(goingCount, 3),
      target: 3,
    },
    {
      id: 'pitch-winner',
      label: 'Wizjoner',
      description: 'Twój pomysł z Giełdy został awansowany do Aktywnych Projektów.',
      rarity: 'legendary',
      category: 'mastery',
      unlocked: promotedPitchesCount >= 1,
      progress: Math.min(promotedPitchesCount, 1),
      target: 1,
    },
    {
      id: 'coreloop-legend',
      label: 'Legenda CoreLoop',
      description: 'Osiągnij Poziom 10 lub wyższy na swoim koncie.',
      rarity: 'legendary',
      category: 'mastery',
      unlocked: lvl.level >= 10,
      progress: Math.min(lvl.level, 10),
      target: 10,
    },
  ];

  const badges = allAchievements.filter((a) => a.unlocked);

  return {
    totalXp,
    ...lvl,
    breakdown: {
      profileXp,
      tasksXp,
      assetsXp,
      mentoringXp,
      communityXp,
    },
    completedTasksCount,
    highPriorityTasksCount,
    assetsCount,
    approvedAssetsCount,
    mentorPairsCount,
    badges,
    allAchievements,
  };
}

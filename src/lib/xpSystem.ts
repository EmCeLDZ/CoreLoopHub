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

export interface LevelUnlockPerk {
  id: string;
  level: number;
  label: string;
  description: string;
  kind: 'theme' | 'gradient' | 'card' | 'feature';
}

export const LEVEL_UNLOCKS: LevelUnlockPerk[] = [
  {
    id: 'theme-blueprint',
    level: 1,
    label: 'Motyw: Blueprint Cyan',
    description: 'Domyślny motyw taktyczny CoreLoop dostępny od startu.',
    kind: 'theme',
  },
  {
    id: 'theme-emerald',
    level: 2,
    label: 'Motyw: Emerald Matrix',
    description: 'Odblokowuje zieloną paletę Matrix w konfiguratorze motywów.',
    kind: 'theme',
  },
  {
    id: 'theme-violet',
    level: 3,
    label: 'Motyw: Cyber Violet',
    description: 'Odblokowuje fioletowy motyw cyberpunkowy + przełącznik dźwięków UI.',
    kind: 'theme',
  },
  {
    id: 'theme-amber',
    level: 4,
    label: 'Motyw: Solar Amber + Własny HEX',
    description: 'Odblokowuje bursztynowy motyw oraz dowolny własny kolor akcentu HEX.',
    kind: 'feature',
  },
  {
    id: 'theme-crimson',
    level: 5,
    label: 'Motyw: Crimson Core + Poświata Neon',
    description: 'Odblokowuje karmazynowy motyw i tryb poświaty Next-Gen Neon.',
    kind: 'theme',
  },
  {
    id: 'card-silver-aura',
    level: 6,
    label: 'Srebrna aura Karty Postaci',
    description: 'Karta postaci zyskuje wyraźniejszą srebrną obwódkę i badge rangi.',
    kind: 'card',
  },
  {
    id: 'feature-gradients',
    level: 8,
    label: 'Gradienty w motywach (Aurora & Sunset)',
    description: 'Odblokowuje gradientowe akcenty na przyciskach, paskach i nagłówkach.',
    kind: 'gradient',
  },
  {
    id: 'card-holo',
    level: 9,
    label: 'Holograficzny połysk Karty Postaci',
    description: 'Animowany błysk światła oraz pulsująca poświata wokół awatara.',
    kind: 'card',
  },
  {
    id: 'theme-acid',
    level: 10,
    label: 'Motyw: Matrix Acid + Gradient Neon Mint',
    description: 'Ekskluzywna paleta dla weteranów z ponad 3 200 XP.',
    kind: 'gradient',
  },
  {
    id: 'card-conic-ring',
    level: 12,
    label: 'Obrotowy pierścień Mityczny',
    description: 'Animowany pierścień energetyczny wokół awatara oraz gradient Mythic Prism.',
    kind: 'card',
  },
  {
    id: 'feature-ultra-fx',
    level: 15,
    label: 'Pakiet Ultra FX & Korona Legendy',
    description: 'Wzmocniona poświata kart i odznaka Legendy Cyklu.',
    kind: 'feature',
  },
  {
    id: 'theme-celestial',
    level: 20,
    label: 'Motyw: Celestial Gold (Prestige)',
    description: 'Najwyższa kosmetyczna nagroda dla twórców z 22 000+ XP.',
    kind: 'theme',
  },
];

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
  badges: XpBadge[];
  allAchievements: XpBadge[];
  nextUnlock: LevelUnlockPerk | null;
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
  { level: 21, minXp: 26000, title: 'Władca Cykli', tier: 'celestial' },
  { level: 22, minXp: 30000, title: 'Stwórca Mechanik', tier: 'celestial' },
  { level: 23, minXp: 34500, title: 'Mentor Pokoleń', tier: 'celestial' },
  { level: 24, minXp: 39000, title: 'Głos Studia', tier: 'celestial' },
  { level: 25, minXp: 44000, title: 'Mityczny Deweloper', tier: 'celestial' },
  { level: 26, minXp: 49000, title: 'Patron CoreLoop', tier: 'celestial' },
  { level: 27, minXp: 54500, title: 'Architekt Wymiarów', tier: 'celestial' },
  { level: 28, minXp: 60000, title: 'Strażnik Repo', tier: 'celestial' },
  { level: 29, minXp: 66000, title: 'Srebrny Orzeł Gamedevu', tier: 'celestial' },
  { level: 30, minXp: 72500, title: 'Apex CoreLoop', tier: 'celestial' },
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
    const step = 7500;
    const extraLevels = Math.floor((totalXp - last.minXp) / step);
    const level = last.level + extraLevels;
    const floor = last.minXp + extraLevels * step;
    const next = floor + step;
    return {
      level,
      title: level > last.level ? `${last.title} +${level - last.level}` : last.title,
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
        minXp: current.minXp + 7500,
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
  let commentsWrittenCount = 0;
  let filesDocumentedCount = 0;
  const completedProjectIds = new Set<string>();

  for (const t of data.tasks) {
    if (Array.isArray(t.comments)) {
      commentsWrittenCount += t.comments.filter((c) => c.authorId === uid).length;
    }
    const isCoAssignee = Array.isArray(t.coAssigneeIds) && t.coAssigneeIds.includes(uid);
    if (t.assigneeId !== uid && !isCoAssignee) continue;
    if (Array.isArray(t.targetFiles) && t.targetFiles.length > 0) {
      filesDocumentedCount += 1;
    }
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
  const assetFoldersUsed = new Set<string>();
  for (const a of data.assets) {
    if (a.uploaderId !== uid) continue;
    assetsCount += 1;
    assetFoldersUsed.add(a.folderId);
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
    promotedPitchesCount * 150 +
    Math.min(commentsWrittenCount, 40) * 5;

  const totalXp = profileXp + tasksXp + assetsXp + mentoringXp + communityXp;
  const lvl = getLevelFromXp(totalXp);

  const allAchievements: XpBadge[] = [
    // ZADANIA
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
      id: 'task-titan',
      label: 'Tytan Produkcji',
      description: 'Ukończ 50 zadań z tablicy.',
      rarity: 'legendary',
      category: 'tasks',
      unlocked: completedTasksCount >= 50,
      progress: Math.min(completedTasksCount, 50),
      target: 50,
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
      id: 'firefighter',
      label: 'Strażak Projektu',
      description: 'Ukończ 10 zadań o priorytecie Wysoki lub Krytyczny.',
      rarity: 'epic',
      category: 'tasks',
      unlocked: highPriorityTasksCount >= 10,
      progress: Math.min(highPriorityTasksCount, 10),
      target: 10,
    },
    {
      id: 'pr-contributor',
      label: 'Czysty PR',
      description: 'Ukończ 3 zadania z podpiętym linkiem PR / Issue.',
      rarity: 'rare',
      category: 'tasks',
      unlocked: prCompletedTasksCount >= 3,
      progress: Math.min(prCompletedTasksCount, 3),
      target: 3,
    },
    {
      id: 'repo-guardian',
      label: 'Strażnik Repo',
      description: 'Oznacz pliki robocze (soft lock) w 3 swoich zadaniach.',
      rarity: 'common',
      category: 'tasks',
      unlocked: filesDocumentedCount >= 3,
      progress: Math.min(filesDocumentedCount, 3),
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

    // ASSETY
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
      id: 'asset-multitool',
      label: 'Kreatywny Kombajn',
      description: 'Dodaj assety do co najmniej 3 różnych kategorii folderów.',
      rarity: 'rare',
      category: 'assets',
      unlocked: assetFoldersUsed.size >= 3,
      progress: Math.min(assetFoldersUsed.size, 3),
      target: 3,
    },

    // MENTORSTWO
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
      id: 'mentor-dean',
      label: 'Dziekan Ekipy',
      description: 'Wspieraj 12 osób jako Mentor.',
      rarity: 'legendary',
      category: 'mentoring',
      unlocked: mentorPairsCount >= 12,
      progress: Math.min(mentorPairsCount, 12),
      target: 12,
    },

    // SPOŁECZNOŚĆ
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
      id: 'active-reviewer',
      label: 'Głos Feedbacku',
      description: 'Dodaj 5 komentarzy w dziennikach zadań.',
      rarity: 'common',
      category: 'community',
      unlocked: commentsWrittenCount >= 5,
      progress: Math.min(commentsWrittenCount, 5),
      target: 5,
    },
    {
      id: 'idea-author',
      label: 'Inkubator Pomysłów',
      description: 'Zgłoś własną koncepcję gry na Giełdzie Pomysłów.',
      rarity: 'common',
      category: 'community',
      unlocked: authoredPitches.length >= 1,
      progress: Math.min(authoredPitches.length, 1),
      target: 1,
    },

    // MISTRZOSTWO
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
      id: 'level-10',
      label: 'Kustosz Builda (LVL 10)',
      description: 'Osiągnij Poziom 10 na swoim koncie.',
      rarity: 'epic',
      category: 'mastery',
      unlocked: lvl.level >= 10,
      progress: Math.min(lvl.level, 10),
      target: 10,
    },
    {
      id: 'coreloop-legend',
      label: 'Legenda CoreLoop (LVL 15)',
      description: 'Osiągnij Poziom 15 na swoim koncie.',
      rarity: 'legendary',
      category: 'mastery',
      unlocked: lvl.level >= 15,
      progress: Math.min(lvl.level, 15),
      target: 15,
    },
    {
      id: 'celestial-20',
      label: 'Nieśmiertelny Twórca (LVL 20)',
      description: 'Osiągnij Poziom 20 na swoim koncie.',
      rarity: 'legendary',
      category: 'mastery',
      unlocked: lvl.level >= 20,
      progress: Math.min(lvl.level, 20),
      target: 20,
    },
  ];

  const badges = allAchievements.filter((a) => a.unlocked);
  const nextUnlock = LEVEL_UNLOCKS.find((u) => u.level > lvl.level) ?? null;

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
    nextUnlock,
  };
}

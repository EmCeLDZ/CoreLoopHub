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

export interface XpBadge {
  id: string;
  label: string;
  description: string;
}

export interface UserXpSummary {
  totalXp: number;
  level: number;
  title: string;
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
  assetsCount: number;
  badges: XpBadge[];
}

const LEVEL_THRESHOLDS = [
  { level: 1, minXp: 0, title: 'Rekrut CoreLoop' },
  { level: 2, minXp: 100, title: 'Adept Cyklu' },
  { level: 3, minXp: 250, title: 'Budowniczy' },
  { level: 4, minXp: 450, title: 'Twórca MVP' },
  { level: 5, minXp: 700, title: 'Weteran Pętli' },
  { level: 6, minXp: 1000, title: 'Architekt Gier' },
  { level: 7, minXp: 1400, title: 'Mistrz CoreLoop' },
];

export function getLevelFromXp(totalXp: number): {
  level: number;
  title: string;
  currentLevelFloor: number;
  nextLevelTarget: number;
  progressPct: number;
} {
  if (totalXp >= 1400) {
    const extraLevels = Math.floor((totalXp - 1400) / 500);
    const level = 7 + extraLevels;
    const floor = 1400 + extraLevels * 500;
    const next = floor + 500;
    return {
      level,
      title: level >= 9 ? 'Legenda Cyklu' : 'Mistrz CoreLoop',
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
        minXp: current.minXp + 500,
        title: 'Legenda Cyklu',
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
  for (const t of data.tasks) {
    if (t.assigneeId !== uid) continue;
    if (doneSet.has(t.status)) {
      completedTasksCount += 1;
      const isHigh = t.priority === 'high' || t.priority === 'critical';
      tasksXp += isHigh ? 130 : 100;
    } else if (!todoSet.has(t.status)) {
      tasksXp += 15;
    }
  }

  let assetsXp = 0;
  let assetsCount = 0;
  for (const a of data.assets) {
    if (a.uploaderId !== uid) continue;
    assetsCount += 1;
    assetsXp += a.status === 'Zatwierdzone' ? 70 : 40;
  }

  const mentorPairsCount = data.mentorships.filter((m) => m.mentorId === uid).length;
  const mentoringXp = mentorPairsCount * 60;

  const votesCount = data.pollVotes.filter((v) => v.userId === uid).length;
  const pitchVotesCount = (data.pitchVotes ?? []).filter(
    (v) => v.userId === uid
  ).length;
  const authoredPitchesCount = (data.projectPitches ?? []).filter(
    (p) => p.authorId === uid
  ).length;
  const goingCount = data.eventRsvps.filter(
    (r) => r.userId === uid && r.status === 'going'
  ).length;
  const communityXp =
    votesCount * 15 +
    goingCount * 20 +
    pitchVotesCount * 10 +
    authoredPitchesCount * 25;

  const totalXp = profileXp + tasksXp + assetsXp + mentoringXp + communityXp;
  const lvl = getLevelFromXp(totalXp);

  const badges: XpBadge[] = [];
  if (completedTasksCount >= 1) {
    badges.push({
      id: 'first-task',
      label: 'Pierwsza Cegiełka',
      description: 'Ukończono co najmniej 1 zadanie z tablicy',
    });
  }
  if (completedTasksCount >= 3) {
    badges.push({
      id: 'reliable',
      label: 'Niezawodny',
      description: 'Ukończono 3 lub więcej zadań',
    });
  }
  if (assetsCount >= 1) {
    badges.push({
      id: 'asset-creator',
      label: 'Dostawca Assetów',
      description: 'Dodano plik lub zasób do Magazynu',
    });
  }
  if (mentorPairsCount >= 1) {
    badges.push({
      id: 'mentor-guide',
      label: 'Przewodnik',
      description: 'Wsparcie innych w roli Mentora',
    });
  }
  if (votesCount >= 1 || goingCount >= 1) {
    badges.push({
      id: 'community-voice',
      label: 'Głos Ekipy',
      description: 'Aktywny udział w ankietach lub spotkaniach',
    });
  }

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
    assetsCount,
    badges,
  };
}

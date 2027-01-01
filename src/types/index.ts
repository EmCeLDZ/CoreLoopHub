export const DISCORD_URL = 'https://discord.gg/5auKwqe5Yy';

export const GAME_ROLES = [
  'Programowanie — Unreal Engine (Blueprints / C++)',
  'Programowanie — Unity (C#)',
  'Programowanie — Godot (GDScript / C#)',
  'Grafika 2D / Concept Art',
  'UI / UX / Interfejs',
  'Grafika 3D / Modele / Tekstury',
  'Animacja',
  'VFX',
  'Audio / Dźwięk / Muzyka',
  'Game Design / Mechaniki',
  'Level Design / Blokady',
  'Narrative Design / Fabuła / Lore',
  'QA / Testowanie / Feedback',
  'Organizacja / PM / Produkcja',
  'Inna / dopiero szukam ścieżki',
] as const;

export type GameRole = (typeof GAME_ROLES)[number];

export const ROLE_SHORT_LABELS: Record<GameRole, string> = {
  'Programowanie — Unreal Engine (Blueprints / C++)': 'UE5 BP/C++',
  'Programowanie — Unity (C#)': 'Unity C#',
  'Programowanie — Godot (GDScript / C#)': 'Godot',
  'Grafika 2D / Concept Art': '2D / Concept',
  'UI / UX / Interfejs': 'UI / UX',
  'Grafika 3D / Modele / Tekstury': '3D / Modele',
  'Animacja': 'Animacja',
  'VFX': 'VFX',
  'Audio / Dźwięk / Muzyka': 'Audio',
  'Game Design / Mechaniki': 'Game Design',
  'Level Design / Blokady': 'Level Design',
  'Narrative Design / Fabuła / Lore': 'Narrative',
  'QA / Testowanie / Feedback': 'QA',
  'Organizacja / PM / Produkcja': 'PM / Org',
  'Inna / dopiero szukam ścieżki': 'Odkrywa ścieżkę',
};

export function normalizeGameRole(role: string): GameRole {
  if (role === 'Grafika 2D / Concept Art / UI') {
    return 'Grafika 2D / Concept Art';
  }
  if (role === 'Game Design / Level Design' || role === 'Game Design / Level Design / Fabuła') {
    return 'Game Design / Mechaniki';
  }
  if ((GAME_ROLES as readonly string[]).includes(role)) {
    return role as GameRole;
  }
  return 'Inna / dopiero szukam ścieżki';
}

export const EXPERIENCE_LEVELS = [
  'Nowicjusz',
  'Początkujący / Junior',
  'Średniozaawansowany / Mid',
  'Doświadczony / Senior',
  'Weteran',
] as const;

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const AVAILABILITY_STATUSES = [
  'Aktywny',
  'Ograniczony czas',
  'Przerwa',
] as const;

export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const PREFERRED_TIMES_OPTIONS = [
  'Dni robocze wieczorem (18:00–23:00)',
  'Dni robocze rano / południe',
  'Weekendy rano / południe',
  'Weekendy popołudnie / wieczór',
  'Elastycznie / asynchronicznie',
] as const;

export const SUGGESTED_SKILLS = [
  'UE5',
  'Blueprints',
  'C++',
  'Unity',
  'C#',
  'Godot',
  'GDScript',
  'Blender',
  'Substance Painter',
  'ZBrush',
  'Figma',
  'Photoshop',
  'Aseprite',
  'Niagara VFX',
  'FMOD',
  'Wwise',
  'Reaper',
  'Git LFS',
  'Perforce',
  'Level Design',
  'Graybox',
  'Narrative Design',
  'Lore / Questy',
  'Optimization',
  'QA',
  'UI/UX',
  'Control Rig',
] as const;

export interface PresetAvatar {
  id: string;
  label: string;
  url: string;
}

function makeAvatarSvg(bg: string, accent: string, glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="20" fill="${bg}"/><rect x="6" y="6" width="108" height="108" rx="16" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.45"/><path d="M20 20h12M20 20v12M100 20H88M100 20v12M20 100h12M20 100V88M100 100H88M100 100V88" stroke="${accent}" stroke-width="2" stroke-opacity="0.7" fill="none"/><text x="60" y="72" text-anchor="middle" font-family="monospace" font-weight="700" font-size="38" fill="${accent}">${glyph}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  { id: 'bp', label: 'Blueprint', url: makeAvatarSvg('#0c1929', '#38bdf8', 'BP') },
  { id: 'cpp', label: 'C++ Core', url: makeAvatarSvg('#131726', '#60a5fa', 'C+') },
  { id: 'mesh', label: '3D Mesh', url: makeAvatarSvg('#0f241f', '#34d399', '3D') },
  { id: 'sfx', label: 'Audio Wave', url: makeAvatarSvg('#231810', '#fbbf24', 'FX') },
  { id: 'gd', label: 'Game Design', url: makeAvatarSvg('#1e152a', '#c084fc', 'GD') },
  { id: 'nar', label: 'Narrative', url: makeAvatarSvg('#1f1628', '#e879f9', 'NR') },
  { id: 'qa', label: 'Bug Hunter', url: makeAvatarSvg('#261217', '#f87171', 'QA') },
];

export type AppRole = 'admin' | 'pm' | 'member';

export interface PortfolioLinks {
  artstation?: string;
  github?: string;
  itch?: string;
  soundcloud?: string;
}

export interface CharacterStats {
  tech: number;
  art: number;
  design: number;
  audio: number;
  communication: number;
  organization: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  discordHandle: string;
  avatarUrl: string;
  bio: string;
  portfolioLinks: PortfolioLinks;
  primaryRole: GameRole;
  secondaryRoles: GameRole[];
  experienceLevel: ExperienceLevel;
  experienceDetails: string;
  stats: CharacterStats;
  skills: string[];
  hoursPerWeek: number;
  preferredTimes: string[];
  timezone: string;
  isMentor: boolean;
  mentoringTopics: string;
  mentorRoles?: GameRole[];
  needsMentor: boolean;
  wantedMentorRoles?: GameRole[];
  availabilityStatus: AvailabilityStatus;
  appRole: AppRole;
  hasCompletedProfile: boolean;
  updatedAt: string;
}

export type ProjectStatus =
  | 'Propozycja do głosowania'
  | 'Aktywny — Cykl #1'
  | 'Wstrzymany'
  | 'Ukończony';

export type ProjectScopeLevel = 'Mały' | 'Średni' | 'Kompaktowy';

export interface ProjectMilestone {
  phase: string;
  title: string;
  items: string[];
}

export interface ProjectLinks {
  repoInfo: string;
  sandboxUrl: string;
  buildUrl: string;
  driveUrl: string;
}

export type BoardColumnColor =
  | 'sky'
  | 'amber'
  | 'emerald'
  | 'purple'
  | 'red'
  | 'slate';

export type BoardColumnKind = 'todo' | 'in_progress' | 'done';

export interface BoardColumn {
  id: string;
  title: string;
  color: BoardColumnColor;
  kind: BoardColumnKind;
  isDefault?: boolean;
}

export const DEFAULT_BOARD_COLUMNS: BoardColumn[] = [
  { id: 'todo', title: 'DO WZIĘCIA', color: 'sky', kind: 'todo' },
  { id: 'in_progress', title: 'W TOKU', color: 'amber', kind: 'in_progress' },
  { id: 'done', title: 'GOTOWE', color: 'emerald', kind: 'done' },
];

export const GAME_SETTINGS = [
  'Dark Fantasy',
  'High Fantasy',
  'Sci-Fi',
  'Cyberpunk',
  'Post-Apo',
  'Military / Taktyczny',
  'Horror / Thriller',
  'Historyczny',
  'Współczesny / Modern',
  'Stylizowany / Bajkowy',
  'Steampunk / Dieselpunk',
  'Inny',
] as const;

export type GameSetting = (typeof GAME_SETTINGS)[number];

export interface ProjectMediaItem {
  id: string;
  url: string;
  driveFileId?: string;
  caption?: string;
  kind: 'screenshot' | 'concept_art';
}

export interface DevPlanPhase {
  phase: string;
  title: string;
  items: string[];
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  genre: string;
  setting?: GameSetting | string;
  lore?: string;
  gallery?: ProjectMediaItem[];
  perspective: string;
  engine: string;
  scopeLevel: ProjectScopeLevel;
  whyWeShipIt: string;
  coreLoopSteps: string[];
  status: ProjectStatus;
  coverAccent: string;
  neededRoles: GameRole[];
  links: ProjectLinks;
  milestones: ProjectMilestone[];
  boardColumns?: BoardColumn[];
  createdAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  roleInProject: GameRole;
  note: string;
  joinedAt: string;
}

export type TaskStatus = string;

export type TaskPriority = 'low' | 'normal' | 'high' | 'critical';

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string;
  roleTag: GameRole;
  estimatedHours: string;
  status: TaskStatus;
  assigneeId: string | null;
  allowMultipleAssignees?: boolean;
  coAssigneeIds?: string[];
  claimedAt: string | null;
  lastUpdateAt: string | null;
  lastNote: string;
  dueDate?: string | null;
  priority?: TaskPriority;
  cycle?: string;
  sprint?: string;
  prUrl?: string;
  blockedBy?: string[];
  targetFiles?: string[];
  comments?: TaskComment[];
  createdBy: string;
  createdAt: string;
}

export interface PollOption {
  id: string;
  label: string;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  allowMultiple: boolean;
  isAnonymous: boolean;
  expiresAt: string;
  isClosed: boolean;
  projectId?: string;
  createdBy: string;
  createdAt: string;
}

export interface PollVote {
  id: string;
  pollId: string;
  userId: string;
  selectedOptionIds: string[];
  votedAt: string;
}

export type HubEventType =
  | 'Call organizacyjny'
  | 'Co-working'
  | 'Playtest buildu'
  | 'Check-in tygodniowy';

export interface HubEvent {
  id: string;
  title: string;
  type: HubEventType;
  startsAt: string;
  durationMinutes: number;
  discordChannel: string;
  agenda: string[];
  projectId?: string;
  callUrl?: string;
  archived?: boolean;
  hiddenFromBoard?: boolean;
  createdBy: string;
}

export type RsvpStatus = 'going' | 'maybe' | 'not_going';

export interface EventRsvp {
  id: string;
  eventId: string;
  userId: string;
  status: RsvpStatus;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  authorId: string;
  createdAt: string;
}

export interface Retrospective {
  id: string;
  cycleLabel: string;
  workedWell: string[];
  blockedUs: string[];
  updatedAt: string;
}

export const ASSET_FOLDERS = [
  {
    id: '01_Concept_2D_UI',
    label: '01 • Concept / 2D / UI',
    description: 'Szkice, ikony, HUD, fonty, referencje',
  },
  {
    id: '02_Modele_3D_Tekstury',
    label: '02 • Modele 3D / Tekstury',
    description: 'FBX, GLB, Blend, tekstury PBR, materiały',
  },
  {
    id: '03_Animacje_VFX',
    label: '03 • Animacje / VFX',
    description: 'Rigi, klipy animacji, cząsteczki, shadery',
  },
  {
    id: '04_Audio_Muzyka',
    label: '04 • Audio / Muzyka',
    description: 'SFX, ambienty, ścieżki WAV/OGG/MP3',
  },
  {
    id: '05_Design_Dokumenty',
    label: '05 • Design / Dokumenty',
    description: 'GDD, fabuła, questy, lore, mapki 2D, tabele balansu',
  },
  {
    id: '06_Buildy_Playtesty',
    label: '06 • Buildy / Playtesty',
    description: 'Paczki testowe, wideo z playtestów, raporty QA',
  },
] as const;

export type AssetFolderId = (typeof ASSET_FOLDERS)[number]['id'];

export const ASSET_STATUSES = [
  'WIP',
  'Do przeglądu',
  'Zatwierdzone',
  'Archiwum',
] as const;

export type AssetStatus = (typeof ASSET_STATUSES)[number];

export const GLOBAL_BANK_PROJECT_ID = 'global';

export interface AssetItem {
  id: string;
  projectId: string;
  folderId: AssetFolderId;
  name: string;
  description: string;
  fileUrl: string;
  driveFileId?: string;
  previewFileId?: string;
  previewFileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  version: string;
  status: AssetStatus;
  uploaderId: string;
  taskId?: string;
  storageSource: 'google_drive' | 'external_link';
  createdAt: string;
  updatedAt: string;
}

export interface AssetFavorite {
  id: string;
  assetId: string;
  userId: string;
  createdAt: string;
}

export interface TeamMemberSlot {
  userId: string;
  role: GameRole;
  note?: string;
  addedAt: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  projectId?: string;
  neededRoles: GameRole[];
  members: TeamMemberSlot[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type MentorshipStatus = 'active' | 'completed';

export interface MentorshipPair {
  id: string;
  mentorId: string;
  menteeId: string;
  mentorRole?: GameRole;
  projectId?: string;
  topic: string;
  status: MentorshipStatus;
  createdAt: string;
  updatedAt: string;
}

export type PitchStatus = 'voting' | 'promoted' | 'archived';

export interface ProjectPitch {
  id: string;
  authorId: string;
  title: string;
  tagline: string;
  genre: string;
  setting?: GameSetting | string;
  lore?: string;
  gallery?: ProjectMediaItem[];
  devPlan?: DevPlanPhase[];
  perspective: string;
  engine: string;
  scopeLevel: ProjectScopeLevel;
  coreLoopSteps: string[];
  whyWeShipIt: string;
  neededRoles: GameRole[];
  status: PitchStatus;
  promotedProjectSlug?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PitchVote {
  id: string;
  pitchId: string;
  userId: string;
  createdAt: string;
}

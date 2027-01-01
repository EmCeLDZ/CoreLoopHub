'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { isFirebaseConfigured } from '@/lib/firebase';
import {
  SEED_ANNOUNCEMENTS,
  SEED_ASSETS,
  SEED_EVENT_RSVPS,
  SEED_EVENTS,
  SEED_MENTORSHIPS,
  SEED_PITCH_VOTES,
  SEED_PITCHES,
  SEED_POLL_VOTES,
  SEED_POLLS,
  SEED_PROJECT_MEMBERS,
  SEED_PROJECTS,
  SEED_RETROSPECTIVES,
  SEED_TASKS,
  SEED_USERS,
} from '@/lib/seedData';
import * as fs from '@/lib/firestoreService';
import { getProjectColumns, slugify } from '@/lib/utils';
import { calculateUserXp, type UserXpSummary } from '@/lib/xpSystem';
import { notifyDiscordClient } from '@/lib/notifyClient';
import { playClaimSound, playCompleteOrReviewSound } from '@/lib/soundFx';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  normalizeGameRole,
  type Announcement,
  type AppRole,
  type AssetFavorite,
  AssetItem,
  EventRsvp,
  GameRole,
  HubEvent,
  MentorshipPair,
  PitchVote,
  Poll,
  PollVote,
  Project,
  ProjectMember,
  ProjectPitch,
  Retrospective,
  RsvpStatus,
  TaskComment,
  TaskItem,
  type Team,
  UserProfile,
} from '@/types';

interface DataContextValue {
  users: UserProfile[];
  projects: Project[];
  projectMembers: ProjectMember[];
  tasks: TaskItem[];
  polls: Poll[];
  pollVotes: PollVote[];
  events: HubEvent[];
  eventRsvps: EventRsvp[];
  announcements: Announcement[];
  retrospectives: Retrospective[];
  mentorships: MentorshipPair[];
  assets: AssetItem[];
  assetFavorites: AssetFavorite[];
  teams: Team[];
  projectPitches: ProjectPitch[];
  pitchVotes: PitchVote[];
  loading: boolean;
  isDemoMode: boolean;

  saveProfile: (profile: UserProfile) => Promise<boolean>;
  setUserAppRole: (uid: string, appRole: AppRole) => Promise<boolean>;
  addProject: (project: Project) => Promise<boolean>;
  editProject: (projectId: string, patch: Partial<Project>) => Promise<boolean>;
  removeProject: (projectId: string) => Promise<boolean>;
  joinProjectTeam: (
    projectId: string,
    userId: string,
    roleInProject: GameRole,
    note: string
  ) => Promise<boolean>;
  leaveProjectTeam: (projectId: string, userId: string) => Promise<boolean>;
  addTask: (task: TaskItem) => Promise<boolean>;
  editTask: (taskId: string, patch: Partial<TaskItem>) => Promise<boolean>;
  removeTask: (taskId: string) => Promise<boolean>;
  claimTaskItem: (taskId: string, userId: string) => Promise<boolean>;
  reportTaskWork: (taskId: string, note: string) => Promise<boolean>;
  releaseTaskToPool: (taskId: string, reasonNote?: string) => Promise<boolean>;
  completeTaskItem: (taskId: string, note?: string) => Promise<boolean>;
  postTaskComment: (
    taskId: string,
    comment: TaskComment,
    isAssignee: boolean
  ) => Promise<boolean>;
  moveTaskStatus: (
    taskId: string,
    status: string,
    note?: string,
    resetTimer?: boolean
  ) => Promise<boolean>;
  addPoll: (poll: Poll) => Promise<boolean>;
  voteInPoll: (pollId: string, userId: string, selectedOptionIds: string[]) => Promise<boolean>;
  toggleClosePoll: (pollId: string, isClosed: boolean) => Promise<boolean>;
  removePoll: (pollId: string) => Promise<boolean>;
  addEvent: (event: HubEvent) => Promise<boolean>;
  editEvent: (eventId: string, patch: Partial<HubEvent>) => Promise<boolean>;
  removeEvent: (eventId: string) => Promise<boolean>;
  setEventRsvp: (eventId: string, userId: string, status: RsvpStatus) => Promise<boolean>;
  addAnnouncement: (ann: Announcement) => Promise<boolean>;
  editAnnouncement: (id: string, patch: Partial<Announcement>) => Promise<boolean>;
  removeAnnouncement: (id: string) => Promise<boolean>;
  saveRetrospective: (retro: Retrospective) => Promise<boolean>;
  saveMentorship: (pair: MentorshipPair) => Promise<boolean>;
  editMentorship: (id: string, patch: Partial<MentorshipPair>) => Promise<boolean>;
  removeMentorship: (id: string) => Promise<boolean>;
  addAsset: (asset: AssetItem) => Promise<boolean>;
  editAsset: (id: string, patch: Partial<AssetItem>) => Promise<boolean>;
  removeAsset: (id: string) => Promise<boolean>;
  toggleAssetFavorite: (assetId: string, userId: string, currentlyFav: boolean) => Promise<boolean>;
  saveTeam: (team: Team) => Promise<boolean>;
  editTeam: (teamId: string, patch: Partial<Team>) => Promise<boolean>;
  removeTeam: (teamId: string) => Promise<boolean>;
  purgeOrphanedData: () => Promise<void>;
  savePitch: (pitch: ProjectPitch) => Promise<boolean>;
  editPitch: (id: string, patch: Partial<ProjectPitch>) => Promise<boolean>;
  removePitch: (id: string) => Promise<boolean>;
  toggleVoteOnPitch: (
    pitchId: string,
    userId: string,
    currentlyVoted: boolean
  ) => Promise<boolean>;
  promotePitchToProject: (pitch: ProjectPitch) => Promise<boolean>;
  moveProjectToPitch: (project: Project, authorId: string) => Promise<boolean>;
  getUserXp: (targetProfile: UserProfile | undefined) => UserXpSummary;
  runSeedDatabase: (forceOverwrite?: boolean) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const autoSeedAttempted = useRef(false);
  const writeTimestampsRef = useRef<number[]>([]);
  const [users, setUsers] = useState<UserProfile[]>(isFirebaseConfigured ? [] : SEED_USERS);
  const [projects, setProjects] = useState<Project[]>(isFirebaseConfigured ? [] : SEED_PROJECTS);
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>(
    isFirebaseConfigured ? [] : SEED_PROJECT_MEMBERS
  );
  const [tasks, setTasks] = useState<TaskItem[]>(isFirebaseConfigured ? [] : SEED_TASKS);
  const [polls, setPolls] = useState<Poll[]>(isFirebaseConfigured ? [] : SEED_POLLS);
  const [pollVotes, setPollVotes] = useState<PollVote[]>(
    isFirebaseConfigured ? [] : SEED_POLL_VOTES
  );
  const [events, setEvents] = useState<HubEvent[]>(isFirebaseConfigured ? [] : SEED_EVENTS);
  const [eventRsvps, setEventRsvps] = useState<EventRsvp[]>(
    isFirebaseConfigured ? [] : SEED_EVENT_RSVPS
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(
    isFirebaseConfigured ? [] : SEED_ANNOUNCEMENTS
  );
  const [retrospectives, setRetrospectives] = useState<Retrospective[]>(
    isFirebaseConfigured ? [] : SEED_RETROSPECTIVES
  );
  const [mentorships, setMentorships] = useState<MentorshipPair[]>(
    isFirebaseConfigured ? [] : SEED_MENTORSHIPS
  );
  const [assets, setAssets] = useState<AssetItem[]>(
    isFirebaseConfigured ? [] : SEED_ASSETS
  );
  const [assetFavorites, setAssetFavorites] = useState<AssetFavorite[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [projectPitches, setProjectPitches] = useState<ProjectPitch[]>(
    isFirebaseConfigured ? [] : SEED_PITCHES
  );
  const [pitchVotes, setPitchVotes] = useState<PitchVote[]>(
    isFirebaseConfigured ? [] : SEED_PITCH_VOTES
  );
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    if (authLoading) {
      return;
    }

    let initializedCount = 0;
    const markLoaded = () => {
      initializedCount += 1;
      if (initializedCount >= 3) {
        setLoading(false);
      }
    };

    const handleSnapError = (label: string) => (err: Error) => {
      console.error(`Błąd subskrypcji ${label}:`, err);
      setLoading(false);
    };

    const unsubs: (() => void)[] = [
      onSnapshot(
        fs.getCollectionRef('projects'),
        (snap) => {
          setProjects(
            snap.docs.map((d) => {
              const p = d.data() as Project;
              return {
                ...p,
                neededRoles: (p.neededRoles ?? []).map(normalizeGameRole),
              };
            })
          );
          markLoaded();
        },
        handleSnapError('projects')
      ),
      onSnapshot(
        fs.getCollectionRef('projectMembers'),
        (snap) => {
          setProjectMembers(
            snap.docs.map((d) => {
              const m = d.data() as ProjectMember;
              return { ...m, roleInProject: normalizeGameRole(m.roleInProject) };
            })
          );
          markLoaded();
        },
        handleSnapError('projectMembers')
      ),
      onSnapshot(
        fs.getCollectionRef('tasks'),
        (snap) => {
          setTasks(
            snap.docs.map((d) => {
              const t = d.data() as TaskItem;
              return { ...t, roleTag: normalizeGameRole(t.roleTag) };
            })
          );
          markLoaded();
        },
        handleSnapError('tasks')
      ),
      onSnapshot(
        fs.getCollectionRef('polls'),
        (snap) => {
          setPolls(snap.docs.map((d) => d.data() as Poll));
        },
        handleSnapError('polls')
      ),
      onSnapshot(
        fs.getCollectionRef('events'),
        (snap) => {
          setEvents(snap.docs.map((d) => d.data() as HubEvent));
        },
        handleSnapError('events')
      ),
      onSnapshot(
        fs.getCollectionRef('announcements'),
        (snap) => {
          setAnnouncements(snap.docs.map((d) => d.data() as Announcement));
        },
        handleSnapError('announcements')
      ),
      onSnapshot(
        fs.getCollectionRef('retrospectives'),
        (snap) => {
          setRetrospectives(snap.docs.map((d) => d.data() as Retrospective));
        },
        handleSnapError('retrospectives')
      ),
      onSnapshot(
        fs.getCollectionRef('projectPitches'),
        (snap) => {
          setProjectPitches(
            snap.docs.map((d) => {
              const pitch = d.data() as ProjectPitch;
              return {
                ...pitch,
                neededRoles: (pitch.neededRoles ?? []).map(normalizeGameRole),
              };
            })
          );
        },
        handleSnapError('projectPitches')
      ),
      onSnapshot(
        fs.getCollectionRef('pitchVotes'),
        (snap) => {
          setPitchVotes(snap.docs.map((d) => d.data() as PitchVote));
        },
        handleSnapError('pitchVotes')
      ),
    ];

    if (user) {
      unsubs.push(
        onSnapshot(
          fs.getCollectionRef('users'),
          (snap) => {
            setUsers(
              snap.docs.map((d) => {
                const u = d.data() as UserProfile;
                return {
                  ...u,
                  primaryRole: normalizeGameRole(u.primaryRole),
                  secondaryRoles: (u.secondaryRoles ?? []).map(normalizeGameRole),
                  mentorRoles: u.mentorRoles?.map(normalizeGameRole),
                  wantedMentorRoles: u.wantedMentorRoles?.map(normalizeGameRole),
                };
              })
            );
          },
          handleSnapError('users')
        ),
        onSnapshot(
          fs.getCollectionRef('pollVotes'),
          (snap) => {
            setPollVotes(snap.docs.map((d) => d.data() as PollVote));
          },
          handleSnapError('pollVotes')
        ),
        onSnapshot(
          fs.getCollectionRef('eventRsvps'),
          (snap) => {
            setEventRsvps(snap.docs.map((d) => d.data() as EventRsvp));
          },
          handleSnapError('eventRsvps')
        ),
        onSnapshot(
          fs.getCollectionRef('mentorships'),
          (snap) => {
            setMentorships(snap.docs.map((d) => d.data() as MentorshipPair));
          },
          handleSnapError('mentorships')
        ),
        onSnapshot(
          fs.getCollectionRef('assets'),
          (snap) => {
            setAssets(snap.docs.map((d) => d.data() as AssetItem));
          },
          handleSnapError('assets')
        ),
        onSnapshot(
          fs.getCollectionRef('assetFavorites'),
          (snap) => {
            setAssetFavorites(snap.docs.map((d) => d.data() as AssetFavorite));
          },
          handleSnapError('assetFavorites')
        ),
        onSnapshot(
          fs.getCollectionRef('teams'),
          (snap) => {
            setTeams(
              snap.docs.map((d) => {
                const t = d.data() as Team;
                return {
                  ...t,
                  neededRoles: (t.neededRoles ?? []).map(normalizeGameRole),
                  members: (t.members ?? []).map((m) => ({
                    ...m,
                    role: normalizeGameRole(m.role),
                  })),
                };
              })
            );
          },
          handleSnapError('teams')
        )
      );
    } else {
      setUsers([]);
      setPollVotes([]);
      setEventRsvps([]);
      setMentorships([]);
      setAssets([]);
      setAssetFavorites([]);
      setTeams([]);
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [user, authLoading]);

  const guardDemoWrite = useCallback(() => {
    if (!isFirebaseConfigured) {
      showToast(
        'Tryb Podglądu Demo (Read-Only)',
        'warning',
        'Brak konfiguracji .env.local dla Firebase — zapisy do bazy są wyłączone.'
      );
      return true;
    }
    return false;
  }, [showToast]);

  const wrapWrite = useCallback(
    async (
      fn: () => Promise<void>,
      successTitle: string,
      errorTitle = 'Operacja nie powiodła się'
    ): Promise<boolean> => {
      if (guardDemoWrite()) return false;
      const now = Date.now();
      const recent = writeTimestampsRef.current.filter((ts) => now - ts < 10_000);
      if (recent.length >= 15) {
        showToast(
          'Zbyt wiele akcji w krótkim czasie — odczekaj chwilę',
          'warning',
          'Ochrona przed przypadkowym spamem zapisów.'
        );
        return false;
      }
      recent.push(now);
      writeTimestampsRef.current = recent;
      try {
        await fn();
        showToast(successTitle, 'success');
        return true;
      } catch (err) {
        console.error(err);
        showToast(
          errorTitle,
          'error',
          err instanceof Error ? err.message : 'Sprawdź uprawnienia Firestore.'
        );
        return false;
      }
    },
    [guardDemoWrite, showToast]
  );

  const saveProfile = useCallback(
    (profile: UserProfile) =>
      wrapWrite(() => fs.saveUserProfile(profile), 'Zapisano Kartę Postaci'),
    [wrapWrite]
  );

  const setUserAppRole = useCallback(
    (uid: string, appRole: AppRole) =>
      wrapWrite(() => fs.updateUserAppRole(uid, appRole), `Zmieniono rolę na: ${appRole}`),
    [wrapWrite]
  );

  const addProject = useCallback(
    (project: Project) =>
      wrapWrite(() => fs.createProject(project), `Dodano projekt „${project.title}”`),
    [wrapWrite]
  );

  const editProject = useCallback(
    (projectId: string, patch: Partial<Project>) =>
      wrapWrite(() => fs.updateProject(projectId, patch), 'Zaktualizowano projekt'),
    [wrapWrite]
  );

  const removeProject = useCallback(
    (projectId: string) =>
      wrapWrite(() => fs.deleteProject(projectId), 'Usunięto projekt'),
    [wrapWrite]
  );

  const joinProjectTeam = useCallback(
    (projectId: string, userId: string, roleInProject: GameRole, note: string) =>
      wrapWrite(
        () => fs.joinProject(projectId, userId, roleInProject, note),
        'Dołączono postacią do projektu!'
      ),
    [wrapWrite]
  );

  const leaveProjectTeam = useCallback(
    (projectId: string, userId: string) =>
      wrapWrite(
        () => fs.leaveProject(projectId, userId),
        'Wypisano z projektu (bez dramy — dzięki za info!)'
      ),
    [wrapWrite]
  );

  const addTask = useCallback(
    (task: TaskItem) =>
      wrapWrite(() => fs.createTask(task), 'Dodano zadanie do puli DO WZIĘCIA'),
    [wrapWrite]
  );

  const editTask = useCallback(
    (taskId: string, patch: Partial<TaskItem>) =>
      wrapWrite(() => fs.updateTask(taskId, patch), 'Zaktualizowano zadanie'),
    [wrapWrite]
  );

  const removeTask = useCallback(
    (taskId: string) => wrapWrite(() => fs.deleteTask(taskId), 'Usunięto zadanie'),
    [wrapWrite]
  );

  const claimTaskItem = useCallback(
    async (taskId: string, userId: string) => {
      const ok = await wrapWrite(
        () => fs.claimTask(taskId, userId),
        'Przejęto zadanie! Licznik 48–72h wystartował.'
      );
      if (ok) playClaimSound();
      return ok;
    },
    [wrapWrite]
  );

  const reportTaskWork = useCallback(
    (taskId: string, note: string) =>
      wrapWrite(
        () => fs.reportTaskProgress(taskId, note),
        'Zapisano postęp — licznik Anti-Blocker zresetowany'
      ),
    [wrapWrite]
  );

  const emitDiscord = useCallback(
    async (
      eventType:
        | 'asset_added'
        | 'task_claimed'
        | 'task_released'
        | 'task_completed'
        | 'poll_created'
        | 'event_created'
        | 'announcement_created'
        | 'pitch_created',
      title: string,
      description: string,
      color: number
    ) => {
      if (!isFirebaseConfigured || !user) return;
      const token = await user.getIdToken().catch(() => undefined);
      void notifyDiscordClient(token, {
        eventType,
        title,
        description,
        color,
      });
    },
    [user]
  );

  const releaseTaskToPool = useCallback(
    async (taskId: string, reasonNote?: string) => {
      const ok = await wrapWrite(
        () => fs.releaseTask(taskId, reasonNote),
        'Zadanie wróciło do puli DO WZIĘCIA'
      );
      if (ok) {
        const t = tasks.find((x) => x.id === taskId);
        void emitDiscord(
          'task_released',
          `Zadanie wróciło do puli: ${t?.title ?? taskId}`,
          reasonNote || 'Gotowe do przejęcia przez kolejną osobę.',
          0xfbbf24
        );
      }
      return ok;
    },
    [wrapWrite, tasks, emitDiscord]
  );

  const completeTaskItem = useCallback(
    async (taskId: string, note?: string) => {
      const ok = await wrapWrite(
        () => fs.completeTask(taskId, note),
        'Zadanie oznaczone jako GOTOWE!'
      );
      if (ok) {
        playCompleteOrReviewSound(true);
        const t = tasks.find((x) => x.id === taskId);
        void emitDiscord(
          'task_completed',
          `Ukończono zadanie: ${t?.title ?? taskId}`,
          note || 'Zadanie zostało oznaczone jako gotowe.',
          0x34d399
        );
      }
      return ok;
    },
    [wrapWrite, tasks, emitDiscord]
  );

  const postTaskComment = useCallback(
    (taskId: string, comment: TaskComment, isAssignee: boolean) =>
      wrapWrite(
        () => fs.addTaskComment(taskId, comment, isAssignee),
        isAssignee
          ? 'Dodano komentarz i zresetowano licznik 48–72h'
          : 'Dodano komentarz do zadania'
      ),
    [wrapWrite]
  );

  const moveTaskStatus = useCallback(
    async (taskId: string, status: string, note?: string, resetTimer = false) => {
      const ok = await wrapWrite(
        () => fs.moveTaskToStatus(taskId, status, note, resetTimer),
        'Przeniesiono zadanie do nowej kolumny'
      );
      if (ok) {
        const lower = status.toLowerCase();
        if (lower.includes('done') || lower.includes('gotowe')) {
          playCompleteOrReviewSound(true);
        } else if (lower.includes('review') || lower.includes('przegl')) {
          playCompleteOrReviewSound(false);
        }
      }
      return ok;
    },
    [wrapWrite]
  );

  const addPoll = useCallback(
    async (poll: Poll) => {
      const ok = await wrapWrite(() => fs.createPoll(poll), 'Utworzono nową ankietę');
      if (ok) {
        void emitDiscord('poll_created', `Nowa ankieta: ${poll.question}`, 'Zagłosuj w Hubie CoreLoop Project.', 0x38bdf8);
      }
      return ok;
    },
    [wrapWrite, emitDiscord]
  );

  const voteInPoll = useCallback(
    (pollId: string, userId: string, selectedOptionIds: string[]) =>
      wrapWrite(() => fs.castVote(pollId, userId, selectedOptionIds), 'Twój głos został zapisany'),
    [wrapWrite]
  );

  const toggleClosePoll = useCallback(
    (pollId: string, isClosed: boolean) =>
      wrapWrite(
        () => fs.closePoll(pollId, isClosed),
        isClosed ? 'Zamknięto ankietę' : 'Otwarto ankietę ponownie'
      ),
    [wrapWrite]
  );

  const removePoll = useCallback(
    (pollId: string) => wrapWrite(() => fs.deletePoll(pollId), 'Usunięto ankietę'),
    [wrapWrite]
  );

  const addEvent = useCallback(
    async (event: HubEvent) => {
      const ok = await wrapWrite(() => fs.createEvent(event), 'Dodano nowe wydarzenie');
      if (ok) {
        void emitDiscord('event_created', `Nowe wydarzenie: ${event.title}`, `${event.type} • ${event.discordChannel}`, 0xa78bfa);
      }
      return ok;
    },
    [wrapWrite, emitDiscord]
  );

  const editEvent = useCallback(
    (eventId: string, patch: Partial<HubEvent>) =>
      wrapWrite(() => fs.updateEvent(eventId, patch), 'Zaktualizowano wydarzenie'),
    [wrapWrite]
  );

  const removeEvent = useCallback(
    (eventId: string) => wrapWrite(() => fs.deleteEvent(eventId), 'Usunięto wydarzenie'),
    [wrapWrite]
  );

  const setEventRsvp = useCallback(
    (eventId: string, userId: string, status: RsvpStatus) =>
      wrapWrite(() => fs.upsertEventRsvp(eventId, userId, status), 'Zaktualizowano status RSVP'),
    [wrapWrite]
  );

  const addAnnouncement = useCallback(
    async (ann: Announcement) => {
      const ok = await wrapWrite(() => fs.createAnnouncement(ann), 'Opublikowano ogłoszenie');
      if (ok) {
        void emitDiscord('announcement_created', `Ogłoszenie: ${ann.title}`, ann.content, 0xfbbf24);
      }
      return ok;
    },
    [wrapWrite, emitDiscord]
  );

  const editAnnouncement = useCallback(
    (id: string, patch: Partial<Announcement>) =>
      wrapWrite(() => fs.updateAnnouncement(id, patch), 'Zaktualizowano ogłoszenie'),
    [wrapWrite]
  );

  const removeAnnouncement = useCallback(
    (id: string) => wrapWrite(() => fs.deleteAnnouncement(id), 'Usunięto ogłoszenie'),
    [wrapWrite]
  );

  const saveRetrospective = useCallback(
    (retro: Retrospective) =>
      wrapWrite(() => fs.upsertRetrospective(retro), 'Zapisano podsumowanie cyklu'),
    [wrapWrite]
  );

  const saveMentorship = useCallback(
    (pair: MentorshipPair) =>
      wrapWrite(
        () => fs.upsertMentorship(pair),
        'Przypisano parę mentorską!'
      ),
    [wrapWrite]
  );

  const editMentorship = useCallback(
    (id: string, patch: Partial<MentorshipPair>) =>
      wrapWrite(
        () => fs.updateMentorship(id, patch),
        'Zaktualizowano relację mentorską'
      ),
    [wrapWrite]
  );

  const removeMentorship = useCallback(
    (id: string) =>
      wrapWrite(
        () => fs.deleteMentorship(id),
        'Usunięto przypisanie mentorskie'
      ),
    [wrapWrite]
  );

  const addAsset = useCallback(
    async (asset: AssetItem) => {
      const ok = await wrapWrite(
        () => fs.createAsset(asset),
        `Dodano asset „${asset.name}”`
      );
      if (ok) {
        void emitDiscord(
          'asset_added',
          `Nowy asset: ${asset.name} (${asset.version})`,
          `Folder: ${asset.folderId} • Status: ${asset.status}`,
          0x38bdf8
        );
      }
      return ok;
    },
    [wrapWrite, emitDiscord]
  );

  const editAsset = useCallback(
    (id: string, patch: Partial<AssetItem>) =>
      wrapWrite(() => fs.updateAsset(id, patch), 'Zaktualizowano status assetu'),
    [wrapWrite]
  );

  const removeAsset = useCallback(
    (id: string) =>
      wrapWrite(() => fs.deleteAsset(id), 'Usunięto wpis assetu z rejestru'),
    [wrapWrite]
  );

  const toggleAssetFavorite = useCallback(
    async (assetId: string, userId: string, currentlyFav: boolean) => {
      if (guardDemoWrite()) return false;
      try {
        if (currentlyFav) {
          await fs.removeAssetFavorite(assetId, userId);
          showToast('Usunięto z ulubionych', 'info');
        } else {
          await fs.setAssetFavorite(assetId, userId);
          showToast('Dodano do ulubionych', 'success');
        }
        return true;
      } catch (err) {
        console.error(err);
        showToast(
          'Nie udało się zaktualizować ulubionych',
          'error',
          err instanceof Error ? err.message : 'Sprawdź uprawnienia Firestore.'
        );
        return false;
      }
    },
    [guardDemoWrite, showToast]
  );

  const saveTeam = useCallback(
    (team: Team) => wrapWrite(() => fs.upsertTeam(team), `Zapisano zespół „${team.name}”`),
    [wrapWrite]
  );

  const editTeam = useCallback(
    (teamId: string, patch: Partial<Team>) =>
      wrapWrite(() => fs.updateTeam(teamId, patch), 'Zaktualizowano zespół'),
    [wrapWrite]
  );

  const removeTeam = useCallback(
    (teamId: string) => wrapWrite(() => fs.deleteTeam(teamId), 'Usunięto zespół'),
    [wrapWrite]
  );

  const purgeOrphanedData = useCallback(async () => {
    if (guardDemoWrite()) return;
    try {
      const res = await fs.cleanupOrphanedProjectData(projects.map((p) => p.id));
      showToast(
        'Wyczyszczono osierocone dane',
        'success',
        `Usunięto zadań: ${res.deletedTasks}, przypisań: ${res.deletedMembers}, przeniesiono assetów do Banku: ${res.reassignedAssets}.`
      );
    } catch (err) {
      console.error(err);
      showToast(
        'Nie udało się wyczyścić osieroconych danych',
        'error',
        err instanceof Error ? err.message : 'Sprawdź uprawnienia administratora.'
      );
    }
  }, [guardDemoWrite, projects, showToast]);

  const savePitch = useCallback(
    async (pitch: ProjectPitch) => {
      const ok = await wrapWrite(
        () => fs.upsertProjectPitch(pitch),
        `Zapisano pomysł „${pitch.title}” na Giełdzie`
      );
      if (ok) {
        void emitDiscord(
          'pitch_created',
          `Nowy pomysł na projekt: ${pitch.title}`,
          `${pitch.tagline}\nSilnik: ${pitch.engine} • Scope: ${pitch.scopeLevel}`,
          0xa78bfa
        );
      }
      return ok;
    },
    [wrapWrite, emitDiscord]
  );

  const editPitch = useCallback(
    (id: string, patch: Partial<ProjectPitch>) =>
      wrapWrite(() => fs.updateProjectPitch(id, patch), 'Zaktualizowano pomysł'),
    [wrapWrite]
  );

  const removePitch = useCallback(
    (id: string) =>
      wrapWrite(() => fs.deleteProjectPitch(id), 'Usunięto pomysł z Giełdy'),
    [wrapWrite]
  );

  const toggleVoteOnPitch = useCallback(
    (pitchId: string, userId: string, currentlyVoted: boolean) =>
      wrapWrite(
        () => fs.togglePitchVoteDoc(pitchId, userId, currentlyVoted),
        currentlyVoted ? 'Cofnięto głos' : 'Oddano głos na pomysł'
      ),
    [wrapWrite]
  );

  const promotePitchToProject = useCallback(
    async (pitch: ProjectPitch) => {
      const baseSlug = slugify(pitch.title) || 'projekt';
      const slug = projects.some((p) => p.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
        : baseSlug;
      const newProject: Project = {
        id: `proj-${slug}`,
        slug,
        title: pitch.title,
        tagline: pitch.tagline,
        description: pitch.tagline,
        genre: pitch.genre,
        ...(pitch.setting ? { setting: pitch.setting } : {}),
        ...(pitch.lore ? { lore: pitch.lore } : {}),
        ...(pitch.gallery && pitch.gallery.length > 0 ? { gallery: pitch.gallery } : {}),
        perspective: pitch.perspective,
        engine: pitch.engine,
        scopeLevel: pitch.scopeLevel,
        whyWeShipIt: pitch.whyWeShipIt,
        coreLoopSteps: pitch.coreLoopSteps,
        status: 'Aktywny — Cykl #1',
        coverAccent: 'sky',
        neededRoles: pitch.neededRoles,
        links: {
          repoInfo: 'GitHub + Git LFS • branch main chroniony • osobne gałęzie zadaniowe',
          sandboxUrl: 'https://drive.google.com',
          buildUrl: 'https://itch.io',
          driveUrl: 'https://drive.google.com',
        },
        milestones:
          pitch.devPlan && pitch.devPlan.length > 0
            ? pitch.devPlan
            : [
                {
                  phase: 'Tydzień 1–2',
                  title: 'Szkielet & Graybox',
                  items: ['Grywalny core loop 30 sekund na szarych blokach'],
                },
                {
                  phase: 'Tydzień 3+',
                  title: 'Modułowe „Mięso”',
                  items: ['Podmiana assetów, warstwa audio/UI i playtesty'],
                },
              ],
        createdAt: new Date().toISOString(),
      };
      const created = await wrapWrite(
        () => fs.createProject(newProject),
        `Awansowano „${pitch.title}” do Aktywnych Projektów!`
      );
      if (created) {
        await fs.updateProjectPitch(pitch.id, {
          status: 'promoted',
          promotedProjectSlug: slug,
        });
      }
      return created;
    },
    [projects, wrapWrite]
  );

  const moveProjectToPitch = useCallback(
    async (project: Project, authorId: string) => {
      const nowIso = new Date().toISOString();
      const pitch: ProjectPitch = {
        id: `pitch-${project.slug}`,
        authorId,
        title: project.title.slice(0, 80),
        tagline: (project.tagline || project.description).slice(0, 180),
        genre: project.genre,
        ...(project.setting ? { setting: project.setting } : {}),
        ...(project.lore ? { lore: project.lore } : {}),
        ...(project.gallery && project.gallery.length > 0 ? { gallery: project.gallery } : {}),
        ...(project.milestones && project.milestones.length > 0
          ? { devPlan: project.milestones }
          : {}),
        perspective: project.perspective,
        engine: project.engine,
        scopeLevel: project.scopeLevel,
        coreLoopSteps:
          project.coreLoopSteps.length >= 2
            ? project.coreLoopSteps.slice(0, 5)
            : ['Wejdź do gry', 'Wykonaj główną pętlę i wróć z wynikiem'],
        whyWeShipIt: (
          project.whyWeShipIt ||
          'Mały, zamknięty zakres dopasowany pod krótki cykl.'
        ).slice(0, 400),
        neededRoles: project.neededRoles,
        status: 'voting',
        createdAt: project.createdAt || nowIso,
        updatedAt: nowIso,
      };

      const ok = await wrapWrite(async () => {
        await fs.upsertProjectPitch(pitch);
        await fs.deleteProject(project.id);
      }, `Przeniesiono „${project.title}” na Giełdę Pomysłów`);
      return ok;
    },
    [wrapWrite]
  );

  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      authLoading ||
      loading ||
      !user ||
      !isAdmin ||
      projects.length > 0 ||
      projectPitches.length > 0 ||
      autoSeedAttempted.current
    ) {
      return;
    }
    autoSeedAttempted.current = true;
    fs.seedCoreStarterData(user.uid, false)
      .then((count) => {
        if (count > 0) {
          showToast(
            'Dodano 3 projekty startowe Cyklu #1',
            'success',
            'Schron / Brama, Ostatnia Wieża i Strefa 0 są gotowe.'
          );
        }
      })
      .catch((err) => {
        console.error('Automatyczne zasilenie projektów nie powiodło się:', err);
      });
  }, [
    authLoading,
    loading,
    user,
    isAdmin,
    projects.length,
    projectPitches.length,
    showToast,
  ]);

  const runSeedDatabase = useCallback(
    async (forceOverwrite = false) => {
      if (guardDemoWrite()) return;
      try {
        const count = await fs.seedCoreStarterData(user?.uid || 'admin', forceOverwrite);
        if (count === 0) {
          showToast(
            'Baza zawiera już dane startowe',
            'info',
            'Użyj opcji nadpisania, jeśli chcesz zresetować dokumenty startowe.'
          );
        } else {
          showToast(`Zapisano ${count} dokumentów startowych w Firestore`, 'success');
        }
      } catch (err) {
        console.error(err);
        showToast(
          'Nie udało się zapisać danych w Firestore',
          'error',
          err instanceof Error ? err.message : undefined
        );
      }
    },
    [guardDemoWrite, showToast, user?.uid]
  );

  const { doneColumnIds, todoColumnIds } = useMemo(() => {
    const done = new Set<string>(['done']);
    const todo = new Set<string>(['todo']);
    for (const p of projects) {
      for (const col of getProjectColumns(p)) {
        if (col.kind === 'done') done.add(col.id);
        if (col.kind === 'todo') todo.add(col.id);
      }
    }
    return { doneColumnIds: done, todoColumnIds: todo };
  }, [projects]);

  const validProjectIds = useMemo(
    () => new Set(projects.map((p) => p.id)),
    [projects]
  );

  const getUserXp = useCallback(
    (targetProfile: UserProfile | undefined) =>
      calculateUserXp(targetProfile, {
        tasks: tasks.filter((t) => validProjectIds.has(t.projectId)),
        assets,
        mentorships,
        pollVotes,
        eventRsvps,
        projectPitches,
        pitchVotes,
        doneColumnIds,
        todoColumnIds,
      }),
    [
      tasks,
      validProjectIds,
      assets,
      mentorships,
      pollVotes,
      eventRsvps,
      projectPitches,
      pitchVotes,
      doneColumnIds,
      todoColumnIds,
    ]
  );

  return (
    <DataContext.Provider
      value={{
        users,
        projects,
        projectMembers,
        tasks,
        polls,
        pollVotes,
        events,
        eventRsvps,
        announcements,
        retrospectives,
        mentorships,
        assets,
        assetFavorites,
        teams,
        projectPitches,
        pitchVotes,
        loading,
        isDemoMode: !isFirebaseConfigured,
        saveProfile,
        setUserAppRole,
        addProject,
        editProject,
        removeProject,
        joinProjectTeam,
        leaveProjectTeam,
        addTask,
        editTask,
        removeTask,
        claimTaskItem,
        reportTaskWork,
        releaseTaskToPool,
        completeTaskItem,
        postTaskComment,
        moveTaskStatus,
        addPoll,
        voteInPoll,
        toggleClosePoll,
        removePoll,
        addEvent,
        editEvent,
        removeEvent,
        setEventRsvp,
        addAnnouncement,
        editAnnouncement,
        removeAnnouncement,
        saveRetrospective,
        saveMentorship,
        editMentorship,
        removeMentorship,
        addAsset,
        editAsset,
        removeAsset,
        toggleAssetFavorite,
        saveTeam,
        editTeam,
        removeTeam,
        purgeOrphanedData,
        savePitch,
        editPitch,
        removePitch,
        toggleVoteOnPitch,
        promotePitchToProject,
        moveProjectToPitch,
        getUserXp,
        runSeedDatabase,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData musi być użyty wewnątrz DataProvider.');
  }
  return ctx;
}

'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { isFirebaseConfigured } from '@/lib/firebase';
import {
  SEED_ANNOUNCEMENTS,
  SEED_ASSETS,
  SEED_EVENT_RSVPS,
  SEED_EVENTS,
  SEED_MENTORSHIPS,
  SEED_POLL_VOTES,
  SEED_POLLS,
  SEED_PROJECT_MEMBERS,
  SEED_PROJECTS,
  SEED_RETROSPECTIVES,
  SEED_TASKS,
  SEED_USERS,
} from '@/lib/seedData';
import * as fs from '@/lib/firestoreService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type {
  Announcement,
  AppRole,
  AssetItem,
  EventRsvp,
  GameRole,
  HubEvent,
  MentorshipPair,
  Poll,
  PollVote,
  Project,
  ProjectMember,
  Retrospective,
  RsvpStatus,
  TaskItem,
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
  addPoll: (poll: Poll) => Promise<boolean>;
  voteInPoll: (pollId: string, userId: string, selectedOptionIds: string[]) => Promise<boolean>;
  toggleClosePoll: (pollId: string, isClosed: boolean) => Promise<boolean>;
  removePoll: (pollId: string) => Promise<boolean>;
  addEvent: (event: HubEvent) => Promise<boolean>;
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
  runSeedDatabase: (forceOverwrite?: boolean) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const autoSeedAttempted = useRef(false);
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
          setProjects(snap.docs.map((d) => d.data() as Project));
          markLoaded();
        },
        handleSnapError('projects')
      ),
      onSnapshot(
        fs.getCollectionRef('projectMembers'),
        (snap) => {
          setProjectMembers(snap.docs.map((d) => d.data() as ProjectMember));
          markLoaded();
        },
        handleSnapError('projectMembers')
      ),
      onSnapshot(
        fs.getCollectionRef('tasks'),
        (snap) => {
          setTasks(snap.docs.map((d) => d.data() as TaskItem));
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
    ];

    if (user) {
      unsubs.push(
        onSnapshot(
          fs.getCollectionRef('users'),
          (snap) => {
            setUsers(snap.docs.map((d) => d.data() as UserProfile));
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
        )
      );
    } else {
      setUsers([]);
      setPollVotes([]);
      setEventRsvps([]);
      setMentorships([]);
      setAssets([]);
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
    (taskId: string, userId: string) =>
      wrapWrite(
        () => fs.claimTask(taskId, userId),
        'Przejęto zadanie! Licznik 48–72h wystartował.'
      ),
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

  const releaseTaskToPool = useCallback(
    (taskId: string, reasonNote?: string) =>
      wrapWrite(
        () => fs.releaseTask(taskId, reasonNote),
        'Zadanie wróciło do puli DO WZIĘCIA'
      ),
    [wrapWrite]
  );

  const completeTaskItem = useCallback(
    (taskId: string, note?: string) =>
      wrapWrite(() => fs.completeTask(taskId, note), 'Zadanie oznaczone jako GOTOWE!'),
    [wrapWrite]
  );

  const addPoll = useCallback(
    (poll: Poll) => wrapWrite(() => fs.createPoll(poll), 'Utworzono nową ankietę'),
    [wrapWrite]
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
    (event: HubEvent) => wrapWrite(() => fs.createEvent(event), 'Dodano nowe wydarzenie'),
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
    (ann: Announcement) =>
      wrapWrite(() => fs.createAnnouncement(ann), 'Opublikowano ogłoszenie'),
    [wrapWrite]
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
      wrapWrite(() => fs.upsertRetrospective(retro), 'Zapisano wpis retrospektywy'),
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
    (asset: AssetItem) =>
      wrapWrite(() => fs.createAsset(asset), `Dodano asset „${asset.name}”`),
    [wrapWrite]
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

  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      authLoading ||
      loading ||
      !user ||
      !isAdmin ||
      projects.length > 0 ||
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
  }, [authLoading, loading, user, isAdmin, projects.length, showToast]);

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
        addPoll,
        voteInPoll,
        toggleClosePoll,
        removePoll,
        addEvent,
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

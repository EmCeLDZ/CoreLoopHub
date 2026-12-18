import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  SEED_ANNOUNCEMENTS,
  SEED_EVENT_RSVPS,
  SEED_EVENTS,
  SEED_POLL_VOTES,
  SEED_POLLS,
  SEED_PROJECT_MEMBERS,
  SEED_PROJECTS,
  SEED_RETROSPECTIVES,
  SEED_TASKS,
  SEED_USERS,
} from '@/lib/seedData';
import type {
  Announcement,
  AppRole,
  GameRole,
  HubEvent,
  Poll,
  Project,
  Retrospective,
  RsvpStatus,
  TaskItem,
  UserProfile,
} from '@/types';

function requireDb() {
  if (!db) {
    throw new Error('Firebase Firestore nie jest skonfigurowany.');
  }
  return db;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const firestore = requireDb();
  const ref = doc(firestore, 'users', profile.uid);
  await setDoc(
    ref,
    {
      ...profile,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function updateUserAppRole(uid: string, appRole: AppRole): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid), {
    appRole,
    updatedAt: new Date().toISOString(),
  });
}

export async function createProject(project: Project): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'projects', project.id), project);
}

export async function updateProject(
  projectId: string,
  patch: Partial<Project>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'projects', projectId), patch);
}

export async function deleteProject(projectId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'projects', projectId));
}

export async function joinProject(
  projectId: string,
  userId: string,
  roleInProject: GameRole,
  note: string
): Promise<void> {
  const firestore = requireDb();
  const id = `${projectId}_${userId}`;
  await setDoc(doc(firestore, 'projectMembers', id), {
    id,
    projectId,
    userId,
    roleInProject,
    note: note.trim(),
    joinedAt: new Date().toISOString(),
  });
}

export async function leaveProject(projectId: string, userId: string): Promise<void> {
  const firestore = requireDb();
  const id = `${projectId}_${userId}`;
  await deleteDoc(doc(firestore, 'projectMembers', id));
}

export async function createTask(task: TaskItem): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'tasks', task.id), task);
}

export async function updateTask(
  taskId: string,
  patch: Partial<TaskItem>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'tasks', taskId), patch);
}

export async function deleteTask(taskId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'tasks', taskId));
}

export async function claimTask(taskId: string, userId: string): Promise<void> {
  const firestore = requireDb();
  const nowIso = new Date().toISOString();
  await updateDoc(doc(firestore, 'tasks', taskId), {
    status: 'in_progress',
    assigneeId: userId,
    claimedAt: nowIso,
    lastUpdateAt: nowIso,
    lastNote: 'Zadanie przejęte z puli DO WZIĘCIA.',
  });
}

export async function reportTaskProgress(
  taskId: string,
  note: string
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'tasks', taskId), {
    lastUpdateAt: new Date().toISOString(),
    lastNote: note.trim() || 'Zaktualizowano postęp prac.',
  });
}

export async function releaseTask(taskId: string, reasonNote?: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'tasks', taskId), {
    status: 'todo',
    assigneeId: null,
    claimedAt: null,
    lastUpdateAt: null,
    lastNote: reasonNote?.trim() || 'Zadanie zwrócone do puli DO WZIĘCIA.',
  });
}

export async function completeTask(taskId: string, note?: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'tasks', taskId), {
    status: 'done',
    lastUpdateAt: new Date().toISOString(),
    lastNote: note?.trim() || 'Zadanie ukończone!',
  });
}

export async function createPoll(poll: Poll): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'polls', poll.id), poll);
}

export async function castVote(
  pollId: string,
  userId: string,
  selectedOptionIds: string[]
): Promise<void> {
  const firestore = requireDb();
  const id = `${pollId}_${userId}`;
  await setDoc(doc(firestore, 'pollVotes', id), {
    id,
    pollId,
    userId,
    selectedOptionIds,
    votedAt: new Date().toISOString(),
  });
}

export async function closePoll(pollId: string, isClosed = true): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'polls', pollId), { isClosed });
}

export async function deletePoll(pollId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'polls', pollId));
}

export async function createEvent(event: HubEvent): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'events', event.id), event);
}

export async function deleteEvent(eventId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'events', eventId));
}

export async function upsertEventRsvp(
  eventId: string,
  userId: string,
  status: RsvpStatus
): Promise<void> {
  const firestore = requireDb();
  const id = `${eventId}_${userId}`;
  await setDoc(doc(firestore, 'eventRsvps', id), {
    id,
    eventId,
    userId,
    status,
    updatedAt: new Date().toISOString(),
  });
}

export async function createAnnouncement(announcement: Announcement): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'announcements', announcement.id), announcement);
}

export async function updateAnnouncement(
  announcementId: string,
  patch: Partial<Announcement>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'announcements', announcementId), patch);
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'announcements', announcementId));
}

export async function upsertRetrospective(retro: Retrospective): Promise<void> {
  const firestore = requireDb();
  await setDoc(
    doc(firestore, 'retrospectives', retro.id),
    {
      ...retro,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function seedFirestoreDatabase(forceOverwrite = false): Promise<number> {
  const firestore = requireDb();

  if (!forceOverwrite) {
    const existing = await getDoc(doc(firestore, 'projects', SEED_PROJECTS[0].id));
    if (existing.exists()) {
      return 0;
    }
  }

  const batch = writeBatch(firestore);
  let count = 0;

  for (const user of SEED_USERS) {
    batch.set(doc(firestore, 'users', user.uid), user, { merge: true });
    count++;
  }
  for (const project of SEED_PROJECTS) {
    batch.set(doc(firestore, 'projects', project.id), project, { merge: true });
    count++;
  }
  for (const member of SEED_PROJECT_MEMBERS) {
    batch.set(doc(firestore, 'projectMembers', member.id), member, { merge: true });
    count++;
  }
  for (const task of SEED_TASKS) {
    batch.set(doc(firestore, 'tasks', task.id), task, { merge: true });
    count++;
  }
  for (const poll of SEED_POLLS) {
    batch.set(doc(firestore, 'polls', poll.id), poll, { merge: true });
    count++;
  }
  for (const vote of SEED_POLL_VOTES) {
    batch.set(doc(firestore, 'pollVotes', vote.id), vote, { merge: true });
    count++;
  }
  for (const event of SEED_EVENTS) {
    batch.set(doc(firestore, 'events', event.id), event, { merge: true });
    count++;
  }
  for (const rsvp of SEED_EVENT_RSVPS) {
    batch.set(doc(firestore, 'eventRsvps', rsvp.id), rsvp, { merge: true });
    count++;
  }
  for (const ann of SEED_ANNOUNCEMENTS) {
    batch.set(doc(firestore, 'announcements', ann.id), ann, { merge: true });
    count++;
  }
  for (const retro of SEED_RETROSPECTIVES) {
    batch.set(doc(firestore, 'retrospectives', retro.id), retro, { merge: true });
    count++;
  }

  await batch.commit();
  return count;
}

export function getCollectionRef(name: string) {
  const firestore = requireDb();
  return collection(firestore, name);
}

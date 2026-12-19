import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  SEED_ANNOUNCEMENTS,
  SEED_EVENTS,
  SEED_POLLS,
  SEED_PROJECTS,
  SEED_RETROSPECTIVES,
  SEED_TASKS,
} from '@/lib/seedData';
import type {
  Announcement,
  AppRole,
  AssetItem,
  GameRole,
  HubEvent,
  MentorshipPair,
  Poll,
  Project,
  ProjectPitch,
  Retrospective,
  RsvpStatus,
  TaskComment,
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

export async function addTaskComment(
  taskId: string,
  comment: TaskComment,
  isAssignee: boolean
): Promise<void> {
  const firestore = requireDb();
  const patch: Record<string, unknown> = {
    comments: arrayUnion(comment),
  };
  if (isAssignee) {
    patch.lastUpdateAt = new Date().toISOString();
    patch.lastNote = comment.text.slice(0, 200);
  }
  await updateDoc(doc(firestore, 'tasks', taskId), patch);
}

export async function moveTaskToStatus(
  taskId: string,
  status: string,
  note?: string,
  resetTimer = false
): Promise<void> {
  const firestore = requireDb();
  const patch: Record<string, unknown> = { status };
  if (resetTimer) {
    patch.lastUpdateAt = new Date().toISOString();
  }
  if (note !== undefined && note.trim()) {
    patch.lastNote = note.trim();
  }
  await updateDoc(doc(firestore, 'tasks', taskId), patch);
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

export async function upsertMentorship(pair: MentorshipPair): Promise<void> {
  const firestore = requireDb();
  await setDoc(
    doc(firestore, 'mentorships', pair.id),
    {
      ...pair,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function updateMentorship(
  id: string,
  patch: Partial<MentorshipPair>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'mentorships', id), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteMentorship(id: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'mentorships', id));
}

export async function createAsset(asset: AssetItem): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'assets', asset.id), asset);
}

export async function updateAsset(
  id: string,
  patch: Partial<AssetItem>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'assets', id), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteAsset(id: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'assets', id));
}

export async function upsertProjectPitch(pitch: ProjectPitch): Promise<void> {
  const firestore = requireDb();
  await setDoc(
    doc(firestore, 'projectPitches', pitch.id),
    {
      ...pitch,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function updateProjectPitch(
  id: string,
  patch: Partial<ProjectPitch>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'projectPitches', id), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteProjectPitch(id: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'projectPitches', id));
}

export async function togglePitchVoteDoc(
  pitchId: string,
  userId: string,
  currentlyVoted: boolean
): Promise<void> {
  const firestore = requireDb();
  const id = `${pitchId}_${userId}`;
  const ref = doc(firestore, 'pitchVotes', id);
  if (currentlyVoted) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, {
      id,
      pitchId,
      userId,
      createdAt: new Date().toISOString(),
    });
  }
}

export async function seedCoreStarterData(
  adminUid: string,
  forceOverwrite = false
): Promise<number> {
  const firestore = requireDb();

  if (!forceOverwrite) {
    const [existingProjects, existingPitches] = await Promise.all([
      getDocs(query(collection(firestore, 'projects'), limit(1))),
      getDocs(query(collection(firestore, 'projectPitches'), limit(1))),
    ]);
    if (!existingProjects.empty || !existingPitches.empty) {
      return 0;
    }
  }

  const batch = writeBatch(firestore);
  let count = 0;

  for (const project of SEED_PROJECTS) {
    batch.set(doc(firestore, 'projects', project.id), project, { merge: true });
    count++;
  }
  for (const task of SEED_TASKS) {
    batch.set(
      doc(firestore, 'tasks', task.id),
      {
        ...task,
        status: 'todo',
        assigneeId: null,
        claimedAt: null,
        lastUpdateAt: null,
        lastNote: '',
        createdBy: adminUid,
      },
      { merge: true }
    );
    count++;
  }
  for (const poll of SEED_POLLS) {
    batch.set(
      doc(firestore, 'polls', poll.id),
      { ...poll, createdBy: adminUid },
      { merge: true }
    );
    count++;
  }
  for (const event of SEED_EVENTS) {
    batch.set(
      doc(firestore, 'events', event.id),
      { ...event, createdBy: adminUid },
      { merge: true }
    );
    count++;
  }
  for (const ann of SEED_ANNOUNCEMENTS) {
    batch.set(
      doc(firestore, 'announcements', ann.id),
      { ...ann, authorId: adminUid },
      { merge: true }
    );
    count++;
  }
  for (const retro of SEED_RETROSPECTIVES) {
    batch.set(doc(firestore, 'retrospectives', retro.id), retro, { merge: true });
    count++;
  }

  await batch.commit();
  return count;
}

export async function seedFirestoreDatabase(
  forceOverwrite = false,
  adminUid = 'admin'
): Promise<number> {
  return seedCoreStarterData(adminUid, forceOverwrite);
}

export function getCollectionRef(name: string) {
  const firestore = requireDb();
  return collection(firestore, name);
}

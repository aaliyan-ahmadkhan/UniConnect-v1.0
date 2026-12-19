import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedDatabase } from '../data/seedData';
import {
  Announcement,
  AnnouncementCategory,
  Assignment,
  AssignmentSubmission,
  AttendanceSession,
  AttendanceStatus,
  AuditLogEntry,
  Course,
  CourseMark,
  CourseMaterial,
  MaterialType,
  ModuleKey,
  PendingSyncItem,
  UniversityDatabase,
  UserRecord,
  UserRole,
} from '../types/uniconnect';

const STORAGE_KEYS = {
  SERVER_DB: 'uniconnect_uni_server_v1',
  DEVICE_CACHE: 'uniconnect_device_cache_v1',
  LAST_SYNC: 'uniconnect_last_sync_v1',
  SYNC_QUEUE: 'uniconnect_sync_queue_v1',
  SESSION_USER_ID: 'uniconnect_session_user_v1',
  READ_ANNOUNCEMENTS: 'uniconnect_read_notices_v1',
} as const;

export interface ToastNotice {
  id: string;
  title: string;
  tone: 'info' | 'success' | 'warning';
}

interface UniConnectContextValue {
  // Data shown in UI (reads from device cache first — offline-first)
  db: UniversityDatabase;
  currentUser: UserRecord | null;
  isOffline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string;
  pendingSync: PendingSyncItem[];
  readAnnouncementIds: string[];
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;

  // Auth
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;

  // Offline simulation & sync
  toggleOffline: () => void;
  syncNow: () => void;
  resetPrototypeData: () => void;

  // Module helpers
  isModuleEnabled: (key: ModuleKey) => boolean;
  toggleModule: (key: ModuleKey) => void;

  // Student actions
  submitAssignment: (assignmentId: string, fileName: string, notes: string) => void;
  markAnnouncementRead: (announcementId: string) => void;
  markAllAnnouncementsRead: () => void;

  // Instructor actions
  saveAttendanceSession: (
    courseId: string,
    date: string,
    topic: string,
    records: Record<string, AttendanceStatus>
  ) => void;
  saveCourseMarks: (
    courseId: string,
    updates: {
      studentId: string;
      quiz: number;
      assignment: number;
      midterm: number;
      final: number;
    }[],
    publish: boolean,
    reason: string
  ) => void;
  addCourseMaterial: (
    courseId: string,
    title: string,
    type: MaterialType,
    description: string,
    sizeLabel: string
  ) => void;
  createAssignment: (
    courseId: string,
    title: string,
    instructions: string,
    dueDate: string,
    maxMarks: number
  ) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;

  // Shared post announcement (Instructor / Admin)
  postAnnouncement: (input: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    scope: 'university' | 'department' | 'course';
    courseId?: string;
    pinned?: boolean;
  }) => void;

  // Admin actions
  addUser: (user: Omit<UserRecord, 'id' | 'active'>) => { ok: boolean; error?: string };
  toggleUserActive: (userId: string) => void;
  createCourse: (input: {
    code: string;
    title: string;
    section: string;
    creditHours: number;
    instructorId: string;
    schedule: string;
    room: string;
    department: string;
  }) => void;
}

const UniConnectContext = createContext<UniConnectContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in prototype
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function UniConnectProvider({ children }: { children: ReactNode }) {
  const [serverDb, setServerDb] = useState<UniversityDatabase>(() => {
    const existing = readJson<UniversityDatabase | null>(STORAGE_KEYS.SERVER_DB, null);
    if (existing && existing.users && existing.courses) return existing;
    const seeded = createSeedDatabase();
    writeJson(STORAGE_KEYS.SERVER_DB, seeded);
    return seeded;
  });

  const [cacheDb, setCacheDb] = useState<UniversityDatabase>(() => {
    const existing = readJson<UniversityDatabase | null>(STORAGE_KEYS.DEVICE_CACHE, null);
    if (existing && existing.users && existing.courses) return existing;
    const initial = readJson<UniversityDatabase | null>(STORAGE_KEYS.SERVER_DB, null) ?? createSeedDatabase();
    writeJson(STORAGE_KEYS.DEVICE_CACHE, initial);
    return initial;
  });

  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
    if (saved) return saved;
    const now = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
    return now;
  });

  const [pendingSync, setPendingSync] = useState<PendingSyncItem[]>(() =>
    readJson<PendingSyncItem[]>(STORAGE_KEYS.SYNC_QUEUE, [])
  );

  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_KEYS.SESSION_USER_ID)
  );

  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.READ_ANNOUNCEMENTS, ['ann-3', 'ann-4'])
  );

  const [isOffline, setIsOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((title: string, tone: ToastNotice['tone'] = 'info') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, title, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist server DB, cache DB, sync queue, and read notices
  useEffect(() => {
    writeJson(STORAGE_KEYS.SERVER_DB, serverDb);
  }, [serverDb]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.DEVICE_CACHE, cacheDb);
  }, [cacheDb]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.SYNC_QUEUE, pendingSync);
  }, [pendingSync]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.READ_ANNOUNCEMENTS, readAnnouncementIds);
  }, [readAnnouncementIds]);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    return cacheDb.users.find((u) => u.id === sessionUserId) ?? null;
  }, [cacheDb.users, sessionUserId]);

  const createAudit = useCallback(
    (action: string, target: string, details: string): AuditLogEntry => {
      const actor = currentUser ?? serverDb.users[0];
      return {
        id: makeId('aud'),
        timestamp: new Date().toISOString(),
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action,
        target,
        details,
      };
    },
    [currentUser, serverDb.users]
  );

  // Commits a mutation immediately when online, or caches locally + queues when offline
  const commitMutation = useCallback(
    (
      updater: (draft: UniversityDatabase) => UniversityDatabase,
      queueMeta: Omit<PendingSyncItem, 'id' | 'createdAt' | 'actorName'>,
      auditEntry?: AuditLogEntry,
      successMessage?: string
    ) => {
      const applyWithAudit = (prev: UniversityDatabase): UniversityDatabase => {
        const next = updater(prev);
        if (auditEntry) {
          return {
            ...next,
            auditLogs: [auditEntry, ...next.auditLogs],
          };
        }
        return next;
      };

      // Always update local device cache immediately (offline-first UX)
      setCacheDb(applyWithAudit);

      if (isOffline) {
        const item: PendingSyncItem = {
          id: makeId('sync'),
          createdAt: new Date().toISOString(),
          actorName: currentUser?.name ?? 'User',
          ...queueMeta,
        };
        setPendingSync((prev) => [...prev, item]);
        pushToast('Saved locally — queued to sync when server returns.', 'warning');
      } else {
        setServerDb(applyWithAudit);
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
        if (successMessage) pushToast(successMessage, 'success');
      }
    },
    [currentUser?.name, isOffline, pushToast]
  );

  // Flush pending offline actions to the university server when reconnecting
  const syncNow = useCallback(() => {
    if (isOffline) {
      pushToast('University server is still unreachable. Showing cached data.', 'warning');
      return;
    }
    setIsSyncing(true);
    window.setTimeout(() => {
      setServerDb(() => {
        const syncAudit: AuditLogEntry[] =
          pendingSync.length > 0
            ? [
                {
                  id: makeId('aud'),
                  timestamp: new Date().toISOString(),
                  actorId: currentUser?.id ?? 'system',
                  actorName: currentUser?.name ?? 'Sync Service',
                  actorRole: currentUser?.role ?? UserRole.ADMIN,
                  action: 'Offline Queue Synced',
                  target: 'University Server',
                  details: `Synced ${pendingSync.length} queued offline update${pendingSync.length === 1 ? '' : 's'}.`,
                },
              ]
            : [];
        const syncedState: UniversityDatabase = {
          ...cacheDb,
          auditLogs: [...syncAudit, ...cacheDb.auditLogs],
        };
        setCacheDb(syncedState);
        return syncedState;
      });
      const count = pendingSync.length;
      setPendingSync([]);
      const now = new Date().toISOString();
      setLastSyncedAt(now);
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
      setIsSyncing(false);
      pushToast(
        count > 0
          ? `Synced ${count} offline change${count === 1 ? '' : 's'} with Beaconfield University.`
          : 'All records are up to date.',
        'success'
      );
    }, 550);
  }, [cacheDb, currentUser, isOffline, pendingSync.length, pushToast]);

  const toggleOffline = useCallback(() => {
    setIsOffline((prev) => {
      const next = !prev;
      if (next) {
        pushToast('Simulated server outage. Reading from local offline cache.', 'warning');
      } else {
        // Trigger automatic sync when coming back online
        window.setTimeout(() => {
          setIsSyncing(true);
          window.setTimeout(() => {
            setPendingSync((currentQueue) => {
              if (currentQueue.length > 0) {
                setCacheDb((latestCache) => {
                  const syncLog: AuditLogEntry = {
                    id: makeId('aud'),
                    timestamp: new Date().toISOString(),
                    actorId: currentUser?.id ?? 'system',
                    actorName: currentUser?.name ?? 'Sync Engine',
                    actorRole: currentUser?.role ?? UserRole.INSTRUCTOR,
                    action: 'Offline Queue Synced',
                    target: 'University Server',
                    details: `Synced ${currentQueue.length} offline action${currentQueue.length === 1 ? '' : 's'} after reconnect.`,
                  };
                  const merged = {
                    ...latestCache,
                    auditLogs: [syncLog, ...latestCache.auditLogs],
                  };
                  setServerDb(merged);
                  return merged;
                });
                pushToast(
                  `Server restored. Synced ${currentQueue.length} queued change${currentQueue.length === 1 ? '' : 's'}.`,
                  'success'
                );
              } else {
                setServerDb((latestServer) => {
                  setCacheDb(latestServer);
                  return latestServer;
                });
                pushToast('Server restored. Local cache refreshed.', 'success');
              }
              return [];
            });
            const now = new Date().toISOString();
            setLastSyncedAt(now);
            localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
            setIsSyncing(false);
          }, 500);
        }, 60);
      }
      return next;
    });
  }, [currentUser, pushToast]);

  const login = useCallback(
    (identifier: string, password: string): { ok: boolean; error?: string } => {
      const normalized = identifier.trim().toLowerCase();
      const source = isOffline ? cacheDb : serverDb;
      const found = source.users.find(
        (u) => u.identifier.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        return { ok: false, error: 'Invalid roll number / staff ID or password.' };
      }
      if (!found.active) {
        return { ok: false, error: 'This account is currently deactivated. Contact the registrar.' };
      }
      // On login, hydrate device cache from the university server if online
      if (!isOffline) {
        setCacheDb(serverDb);
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
      }
      setSessionUserId(found.id);
      localStorage.setItem(STORAGE_KEYS.SESSION_USER_ID, found.id);
      return { ok: true };
    },
    [cacheDb, isOffline, serverDb]
  );

  const logout = useCallback(() => {
    // Per documentation Section 10: erase active device session cache on logout
    setSessionUserId(null);
    localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);
    localStorage.removeItem(STORAGE_KEYS.DEVICE_CACHE);
    // Keep serverDb intact so edits persist across demo role switches; re-seed cache for next offline preview
    setCacheDb(serverDb);
    pushToast('Signed out. Local session cache cleared.', 'info');
  }, [pushToast, serverDb]);

  const resetPrototypeData = useCallback(() => {
    const fresh = createSeedDatabase();
    setServerDb(fresh);
    setCacheDb(fresh);
    setPendingSync([]);
    setIsOffline(false);
    const now = new Date().toISOString();
    setLastSyncedAt(now);
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC, now);
    setReadAnnouncementIds(['ann-3', 'ann-4']);
    pushToast('Prototype reset to default Beaconfield University data.', 'info');
  }, [pushToast]);

  const isModuleEnabled = useCallback(
    (key: ModuleKey) => {
      return cacheDb.modules.find((m) => m.key === key)?.enabled ?? true;
    },
    [cacheDb.modules]
  );

  const toggleModule = useCallback(
    (key: ModuleKey) => {
      const targetMod = cacheDb.modules.find((m) => m.key === key);
      if (!targetMod) return;
      const nextState = !targetMod.enabled;
      commitMutation(
        (prev) => ({
          ...prev,
          modules: prev.modules.map((m) =>
            m.key === key ? { ...m, enabled: nextState } : m
          ),
        }),
        {
          kind: 'module',
          summary: `${nextState ? 'Enabled' : 'Disabled'} ${targetMod.label}`,
          payload: { key, enabled: nextState },
        },
        createAudit(
          nextState ? 'Module Enabled' : 'Module Disabled',
          targetMod.label,
          `Turned ${nextState ? 'ON' : 'OFF'} for all university users.`
        ),
        `${targetMod.label} turned ${nextState ? 'on' : 'off'}.`
      );
    },
    [cacheDb.modules, commitMutation, createAudit]
  );

  const submitAssignment = useCallback(
    (assignmentId: string, fileName: string, notes: string) => {
      if (!currentUser) return;
      const assignment = cacheDb.assignments.find((a) => a.id === assignmentId);
      const existing = cacheDb.submissions.find(
        (s) => s.assignmentId === assignmentId && s.studentId === currentUser.id
      );
      const newSub: AssignmentSubmission = existing
        ? {
            ...existing,
            fileName: fileName.trim(),
            notes: notes.trim(),
            submittedAt: new Date().toISOString(),
            status: 'Submitted',
          }
        : {
            id: makeId('sub'),
            assignmentId,
            studentId: currentUser.id,
            fileName: fileName.trim(),
            notes: notes.trim(),
            submittedAt: new Date().toISOString(),
            status: 'Submitted',
          };

      commitMutation(
        (prev) => ({
          ...prev,
          submissions: existing
            ? prev.submissions.map((s) => (s.id === existing.id ? newSub : s))
            : [newSub, ...prev.submissions],
        }),
        {
          kind: 'submission',
          summary: `Submitted ${assignment?.title ?? 'assignment'}`,
          payload: { assignmentId, fileName },
        },
        createAudit(
          existing ? 'Assignment Resubmitted' : 'Assignment Submitted',
          assignment?.title ?? assignmentId,
          `${currentUser.identifier} uploaded ${fileName.trim()}.`
        ),
        existing ? 'Assignment updated.' : 'Assignment submitted.'
      );
    },
    [cacheDb.assignments, cacheDb.submissions, commitMutation, createAudit, currentUser]
  );

  const markAnnouncementRead = useCallback((announcementId: string) => {
    setReadAnnouncementIds((prev) =>
      prev.includes(announcementId) ? prev : [...prev, announcementId]
    );
  }, []);

  const markAllAnnouncementsRead = useCallback(() => {
    setReadAnnouncementIds(cacheDb.announcements.map((a) => a.id));
  }, [cacheDb.announcements]);

  const saveAttendanceSession = useCallback(
    (
      courseId: string,
      date: string,
      topic: string,
      records: Record<string, AttendanceStatus>
    ) => {
      const course = cacheDb.courses.find((c) => c.id === courseId);
      const existing = cacheDb.attendanceSessions.find(
        (s) => s.courseId === courseId && s.date === date
      );
      const session: AttendanceSession = {
        id: existing ? existing.id : makeId('att'),
        courseId,
        date,
        topic: topic.trim() || 'Regular Lecture',
        records,
        recordedBy: currentUser?.name ?? 'Instructor',
        updatedAt: new Date().toISOString(),
      };
      const presentCount = Object.values(records).filter((v) => v === AttendanceStatus.PRESENT).length;
      const totalCount = Object.keys(records).length;

      commitMutation(
        (prev) => ({
          ...prev,
          attendanceSessions: existing
            ? prev.attendanceSessions.map((s) => (s.id === existing.id ? session : s))
            : [...prev.attendanceSessions, session],
        }),
        {
          kind: 'attendance',
          summary: `Attendance ${course?.code ?? courseId} (${date})`,
          payload: { courseId, date, presentCount, totalCount },
        },
        createAudit(
          existing ? 'Attendance Updated' : 'Attendance Recorded',
          `${course?.code ?? courseId} · ${course?.section ?? ''}`.trim(),
          `Marked ${presentCount}/${totalCount} present for ${date} (${session.topic}).`
        ),
        `Attendance saved for ${course?.code ?? 'course'} (${date}).`
      );
    },
    [cacheDb.attendanceSessions, cacheDb.courses, commitMutation, createAudit, currentUser]
  );

  const saveCourseMarks = useCallback(
    (
      courseId: string,
      updates: {
        studentId: string;
        quiz: number;
        assignment: number;
        midterm: number;
        final: number;
      }[],
      publish: boolean,
      reason: string
    ) => {
      const course = cacheDb.courses.find((c) => c.id === courseId);
      const wasPublished = cacheDb.marks.some((m) => m.courseId === courseId && m.published);
      const now = new Date().toISOString();

      commitMutation(
        (prev) => {
          const nextMarks: CourseMark[] = [...prev.marks];
          for (const upd of updates) {
            const idx = nextMarks.findIndex(
              (m) => m.courseId === courseId && m.studentId === upd.studentId
            );
            if (idx >= 0) {
              nextMarks[idx] = {
                ...nextMarks[idx],
                quiz: upd.quiz,
                assignment: upd.assignment,
                midterm: upd.midterm,
                final: upd.final,
                published: publish,
                updatedAt: now,
                updatedBy: currentUser?.name ?? 'Instructor',
              };
            } else {
              nextMarks.push({
                id: makeId('mrk'),
                courseId,
                studentId: upd.studentId,
                quiz: upd.quiz,
                assignment: upd.assignment,
                midterm: upd.midterm,
                final: upd.final,
                published: publish,
                updatedAt: now,
                updatedBy: currentUser?.name ?? 'Instructor',
              });
            }
          }
          return { ...prev, marks: nextMarks };
        },
        {
          kind: 'marks',
          summary: `${publish ? 'Published' : 'Saved draft'} marks for ${course?.code ?? courseId}`,
          payload: { courseId, count: updates.length, publish, reason },
        },
        createAudit(
          publish ? (wasPublished ? 'Published Marks Edited' : 'Marks Published') : 'Marks Draft Saved',
          `${course?.code ?? courseId} · ${course?.section ?? ''}`.trim(),
          `Updated ${updates.length} student records.${reason.trim() ? ` Reason: ${reason.trim()}` : ''}`
        ),
        publish
          ? `Marks published for ${course?.code ?? 'course'}.`
          : `Draft marks saved for ${course?.code ?? 'course'}.`
      );
    },
    [cacheDb.courses, cacheDb.marks, commitMutation, createAudit, currentUser]
  );

  const addCourseMaterial = useCallback(
    (
      courseId: string,
      title: string,
      type: MaterialType,
      description: string,
      sizeLabel: string
    ) => {
      const course = cacheDb.courses.find((c) => c.id === courseId);
      const item: CourseMaterial = {
        id: makeId('mat'),
        courseId,
        title: title.trim(),
        type,
        description: description.trim(),
        uploadedAt: new Date().toISOString().slice(0, 10),
        uploadedBy: currentUser?.name ?? 'Instructor',
        sizeLabel: sizeLabel.trim() || '1.2 MB PDF',
      };
      commitMutation(
        (prev) => ({ ...prev, materials: [item, ...prev.materials] }),
        {
          kind: 'material',
          summary: `Added material: ${item.title}`,
          payload: { courseId, type },
        },
        createAudit(
          'Material Uploaded',
          `${course?.code ?? courseId}`,
          `Uploaded "${item.title}" (${type}).`
        ),
        'Course material added.'
      );
    },
    [cacheDb.courses, commitMutation, createAudit, currentUser]
  );

  const createAssignment = useCallback(
    (
      courseId: string,
      title: string,
      instructions: string,
      dueDate: string,
      maxMarks: number
    ) => {
      const course = cacheDb.courses.find((c) => c.id === courseId);
      const item: Assignment = {
        id: makeId('asg'),
        courseId,
        title: title.trim(),
        instructions: instructions.trim(),
        dueDate,
        maxMarks,
        createdBy: currentUser?.name ?? 'Instructor',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      commitMutation(
        (prev) => ({ ...prev, assignments: [item, ...prev.assignments] }),
        {
          kind: 'assignment',
          summary: `Created assignment: ${item.title}`,
          payload: { courseId, dueDate, maxMarks },
        },
        createAudit(
          'Assignment Created',
          `${course?.code ?? courseId}`,
          `Created "${item.title}" due ${dueDate} (${maxMarks} marks).`
        ),
        'Assignment published to course.'
      );
    },
    [cacheDb.courses, commitMutation, createAudit, currentUser]
  );

  const gradeSubmission = useCallback(
    (submissionId: string, score: number, feedback: string) => {
      const sub = cacheDb.submissions.find((s) => s.id === submissionId);
      const asg = cacheDb.assignments.find((a) => a.id === sub?.assignmentId);
      const student = cacheDb.users.find((u) => u.id === sub?.studentId);

      commitMutation(
        (prev) => ({
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === submissionId
              ? { ...s, status: 'Graded', score, feedback: feedback.trim() }
              : s
          ),
        }),
        {
          kind: 'marks',
          summary: `Graded ${student?.identifier ?? 'submission'}`,
          payload: { submissionId, score },
        },
        createAudit(
          'Submission Graded',
          asg?.title ?? 'Assignment',
          `Assigned ${score}/${asg?.maxMarks ?? 100} to ${student?.name ?? 'student'}.`
        ),
        'Submission graded.'
      );
    },
    [cacheDb.assignments, cacheDb.submissions, cacheDb.users, commitMutation, createAudit]
  );

  const postAnnouncement = useCallback(
    (input: {
      title: string;
      body: string;
      category: AnnouncementCategory;
      scope: 'university' | 'department' | 'course';
      courseId?: string;
      pinned?: boolean;
    }) => {
      if (!currentUser) return;
      const course = input.courseId
        ? cacheDb.courses.find((c) => c.id === input.courseId)
        : undefined;
      const notice: Announcement = {
        id: makeId('ann'),
        title: input.title.trim(),
        body: input.body.trim(),
        category: input.category,
        scope: input.scope,
        courseId: input.courseId,
        department: input.scope === 'department' ? currentUser.department : undefined,
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorRole: currentUser.role,
        createdAt: new Date().toISOString(),
        pinned: Boolean(input.pinned),
      };
      commitMutation(
        (prev) => ({ ...prev, announcements: [notice, ...prev.announcements] }),
        {
          kind: 'announcement',
          summary: `Posted notice: ${notice.title}`,
          payload: { scope: notice.scope, category: notice.category },
        },
        createAudit(
          'Announcement Published',
          course ? `${course.code} · ${course.section}` : input.scope === 'university' ? 'University-Wide' : currentUser.department,
          `Published "${notice.title}" (${notice.category}).`
        ),
        'Announcement posted.'
      );
    },
    [cacheDb.courses, commitMutation, createAudit, currentUser]
  );

  const addUser = useCallback(
    (user: Omit<UserRecord, 'id' | 'active'>): { ok: boolean; error?: string } => {
      const exists = cacheDb.users.some(
        (u) => u.identifier.toLowerCase() === user.identifier.trim().toLowerCase()
      );
      if (exists) {
        return { ok: false, error: 'A user with this roll number or staff ID already exists.' };
      }
      const newUser: UserRecord = {
        ...user,
        id: makeId(user.role === UserRole.STUDENT ? 'stu' : user.role === UserRole.INSTRUCTOR ? 'ins' : 'adm'),
        identifier: user.identifier.trim(),
        name: user.name.trim(),
        email: user.email.trim(),
        active: true,
      };
      commitMutation(
        (prev) => ({ ...prev, users: [...prev.users, newUser] }),
        {
          kind: 'module',
          summary: `Added user ${newUser.identifier}`,
          payload: { identifier: newUser.identifier, role: newUser.role },
        },
        createAudit(
          'User Created',
          `${newUser.identifier} · ${newUser.name}`,
          `Added ${newUser.role} account in ${newUser.department}.`
        ),
        `${newUser.name} added to directory.`
      );
      return { ok: true };
    },
    [cacheDb.users, commitMutation, createAudit]
  );

  const toggleUserActive = useCallback(
    (userId: string) => {
      const user = cacheDb.users.find((u) => u.id === userId);
      if (!user) return;
      const nextActive = !user.active;
      commitMutation(
        (prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, active: nextActive } : u)),
        }),
        {
          kind: 'module',
          summary: `${nextActive ? 'Activated' : 'Deactivated'} ${user.identifier}`,
          payload: { userId, active: nextActive },
        },
        createAudit(
          nextActive ? 'User Activated' : 'User Deactivated',
          `${user.identifier} · ${user.name}`,
          `Account access ${nextActive ? 'restored' : 'suspended'}.`
        ),
        `${user.name} ${nextActive ? 'activated' : 'deactivated'}.`
      );
    },
    [cacheDb.users, commitMutation, createAudit]
  );

  const createCourse = useCallback(
    (input: {
      code: string;
      title: string;
      section: string;
      creditHours: number;
      instructorId: string;
      schedule: string;
      room: string;
      department: string;
    }) => {
      const studentIds = cacheDb.users
        .filter((u) => u.role === UserRole.STUDENT)
        .map((u) => u.id);
      const instructor = cacheDb.users.find((u) => u.id === input.instructorId);
      const newCourse: Course = {
        id: makeId('crs'),
        code: input.code.trim().toUpperCase(),
        title: input.title.trim(),
        section: input.section.trim() || 'Section A',
        creditHours: input.creditHours,
        instructorId: input.instructorId,
        schedule: input.schedule.trim() || 'TBD',
        room: input.room.trim() || 'TBD',
        department: input.department.trim() || 'Computer Science',
        enrolledStudentIds: studentIds,
      };
      commitMutation(
        (prev) => ({ ...prev, courses: [...prev.courses, newCourse] }),
        {
          kind: 'module',
          summary: `Created course ${newCourse.code}`,
          payload: { code: newCourse.code, instructorId: newCourse.instructorId },
        },
        createAudit(
          'Course Created',
          `${newCourse.code} · ${newCourse.section}`,
          `Assigned to ${instructor?.name ?? 'Instructor'} (${newCourse.creditHours} credit hours).`
        ),
        `${newCourse.code} added to catalog.`
      );
    },
    [cacheDb.users, commitMutation, createAudit]
  );

  const value: UniConnectContextValue = {
    db: cacheDb,
    currentUser,
    isOffline,
    isSyncing,
    lastSyncedAt,
    pendingSync,
    readAnnouncementIds,
    toasts,
    dismissToast,
    login,
    logout,
    toggleOffline,
    syncNow,
    resetPrototypeData,
    isModuleEnabled,
    toggleModule,
    submitAssignment,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    saveAttendanceSession,
    saveCourseMarks,
    addCourseMaterial,
    createAssignment,
    gradeSubmission,
    postAnnouncement,
    addUser,
    toggleUserActive,
    createCourse,
  };

  return <UniConnectContext.Provider value={value}>{children}</UniConnectContext.Provider>;
}

export function useUniConnect(): UniConnectContextValue {
  const ctx = useContext(UniConnectContext);
  if (!ctx) throw new Error('useUniConnect must be used inside UniConnectProvider');
  return ctx;
}

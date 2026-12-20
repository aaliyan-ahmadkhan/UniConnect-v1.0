import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BEACONFIELD_PROFILE,
  createInitialDirectory,
  createNewUniversityDatabase,
  createSeedDatabaseByUniversityId,
  NewUniversityInput,
} from '../data/seedData';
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
  MessageTopic,
  ModuleKey,
  PendingSyncItem,
  TeacherMessageThread,
  ThreadMessage,
  UniversityDatabase,
  UniversityProfile,
  UserRecord,
  UserRole,
} from '../types/uniconnect';

const DIRECTORY_KEY = 'uniconnect_directory_v2';
const ACTIVE_UNI_KEY = 'uniconnect_active_uni_v2';
const SESSION_USER_KEY = 'uniconnect_session_user_v2';

function uniKey(prefix: string, uniId: string): string {
  return `uniconnect_${prefix}_v2_${uniId}`;
}

export interface ToastNotice {
  id: string;
  title: string;
  tone: 'info' | 'success' | 'warning';
}

interface UniConnectContextValue {
  // Multi-university directory
  universities: UniversityProfile[];
  selectedUniversityId: string;
  activeUniversity: UniversityProfile;
  selectUniversity: (uniId: string) => void;
  addUniversity: (input: NewUniversityInput) => { ok: boolean; error?: string; university?: UniversityProfile };

  // Data shown in UI (reads from device cache first — offline-first)
  db: UniversityDatabase;
  currentUser: UserRecord | null;
  isOffline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string;
  pendingSync: PendingSyncItem[];
  readAnnouncementIds: string[];
  unreadMessagesCount: number;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;

  // Auth
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;

  // Offline simulation & sync
  toggleOffline: () => void;
  syncNow: () => void;
  resetTestData: () => void;

  // Module helpers
  isModuleEnabled: (key: ModuleKey) => boolean;
  toggleModule: (key: ModuleKey) => void;

  // Student actions
  submitAssignment: (assignmentId: string, fileName: string, notes: string) => void;
  markAnnouncementRead: (announcementId: string) => void;
  markAllAnnouncementsRead: () => void;

  // Contact Teacher messaging (Student & Instructor)
  startMessageThread: (input: {
    courseId: string;
    instructorId: string;
    subject: string;
    topic: MessageTopic;
    body: string;
  }) => void;
  replyToMessageThread: (threadId: string, body: string) => void;
  markThreadRead: (threadId: string) => void;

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
    // Ignore quota errors in local testing storage
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadServerDb(uniId: string): UniversityDatabase {
  const saved = readJson<UniversityDatabase | null>(uniKey('server', uniId), null);
  if (saved && saved.users && saved.courses) {
    // Ensure messageThreads exists if migrating older records
    return {
      ...saved,
      messageThreads: saved.messageThreads ?? [],
    };
  }
  const seeded = createSeedDatabaseByUniversityId(uniId);
  writeJson(uniKey('server', uniId), seeded);
  return seeded;
}

function loadCacheDb(uniId: string): UniversityDatabase {
  const saved = readJson<UniversityDatabase | null>(uniKey('cache', uniId), null);
  if (saved && saved.users && saved.courses) {
    return {
      ...saved,
      messageThreads: saved.messageThreads ?? [],
    };
  }
  const initial = loadServerDb(uniId);
  writeJson(uniKey('cache', uniId), initial);
  return initial;
}

export function UniConnectProvider({ children }: { children: ReactNode }) {
  const [universities, setUniversities] = useState<UniversityProfile[]>(() => {
    const existing = readJson<UniversityProfile[] | null>(DIRECTORY_KEY, null);
    if (existing && existing.length > 0) return existing;
    const initial = createInitialDirectory();
    writeJson(DIRECTORY_KEY, initial);
    // Pre-seed both default university isolated stores
    writeJson(uniKey('server', initial[0].id), createSeedDatabaseByUniversityId(initial[0].id));
    writeJson(uniKey('server', initial[1].id), createSeedDatabaseByUniversityId(initial[1].id));
    return initial;
  });

  const [selectedUniversityId, setSelectedUniversityId] = useState<string>(() => {
    const saved = localStorage.getItem(ACTIVE_UNI_KEY);
    return saved || BEACONFIELD_PROFILE.id;
  });

  // Resolve valid university ID if storage changed
  const safeUniId = useMemo(() => {
    return universities.some((u) => u.id === selectedUniversityId)
      ? selectedUniversityId
      : universities[0].id;
  }, [selectedUniversityId, universities]);

  const activeUniversity = useMemo(
    () => universities.find((u) => u.id === safeUniId) ?? universities[0],
    [safeUniId, universities]
  );

  const [serverDb, setServerDb] = useState<UniversityDatabase>(() => loadServerDb(safeUniId));
  const [cacheDb, setCacheDb] = useState<UniversityDatabase>(() => loadCacheDb(safeUniId));

  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => {
    const saved = localStorage.getItem(uniKey('sync', safeUniId));
    if (saved) return saved;
    const now = new Date().toISOString();
    localStorage.setItem(uniKey('sync', safeUniId), now);
    return now;
  });

  const [pendingSync, setPendingSync] = useState<PendingSyncItem[]>(() =>
    readJson<PendingSyncItem[]>(uniKey('queue', safeUniId), [])
  );

  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() =>
    readJson<string[]>(uniKey('read', safeUniId), ['ann-3', 'ann-4'])
  );

  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    localStorage.getItem(SESSION_USER_KEY)
  );

  const [isOffline, setIsOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((title: string, tone: ToastNotice['tone'] = 'info') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, title, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist directory & active university
  useEffect(() => {
    writeJson(DIRECTORY_KEY, universities);
  }, [universities]);

  useEffect(() => {
    localStorage.setItem(ACTIVE_UNI_KEY, safeUniId);
  }, [safeUniId]);

  // Persist active university's isolated serverDb, cacheDb, queue, and read notices
  useEffect(() => {
    if (serverDb.university.id === safeUniId) {
      writeJson(uniKey('server', safeUniId), serverDb);
    }
  }, [safeUniId, serverDb]);

  useEffect(() => {
    if (cacheDb.university.id === safeUniId) {
      writeJson(uniKey('cache', safeUniId), cacheDb);
    }
  }, [safeUniId, cacheDb]);

  useEffect(() => {
    writeJson(uniKey('queue', safeUniId), pendingSync);
  }, [pendingSync, safeUniId]);

  useEffect(() => {
    writeJson(uniKey('read', safeUniId), readAnnouncementIds);
  }, [readAnnouncementIds, safeUniId]);

  // Load isolated database whenever switching active university
  const loadTenantIntoState = useCallback((uniId: string) => {
    const nextServer = loadServerDb(uniId);
    const nextCache = loadCacheDb(uniId);
    setSelectedUniversityId(uniId);
    setServerDb(nextServer);
    setCacheDb(nextCache);
    setPendingSync(readJson<PendingSyncItem[]>(uniKey('queue', uniId), []));
    setReadAnnouncementIds(readJson<string[]>(uniKey('read', uniId), []));
    const savedSync = localStorage.getItem(uniKey('sync', uniId)) ?? new Date().toISOString();
    setLastSyncedAt(savedSync);
  }, []);

  const selectUniversity = useCallback(
    (uniId: string) => {
      if (uniId === safeUniId) return;
      if (!universities.some((u) => u.id === uniId)) return;
      // Switching universities clears any active user session to enforce isolation
      setSessionUserId(null);
      localStorage.removeItem(SESSION_USER_KEY);
      loadTenantIntoState(uniId);
    },
    [loadTenantIntoState, safeUniId, universities]
  );

  const addUniversity = useCallback(
    (
      input: NewUniversityInput
    ): { ok: boolean; error?: string; university?: UniversityProfile } => {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        return { ok: false, error: 'Please enter the university name.' };
      }
      if (
        universities.some((u) => u.name.toLowerCase() === trimmedName.toLowerCase())
      ) {
        return { ok: false, error: 'A university with that name is already registered.' };
      }

      const newDb = createNewUniversityDatabase(input);
      const profile = newDb.university;

      // Save isolated server & cache records for the new university
      writeJson(uniKey('server', profile.id), newDb);
      writeJson(uniKey('cache', profile.id), newDb);
      writeJson(uniKey('queue', profile.id), []);
      writeJson(uniKey('read', profile.id), []);
      localStorage.setItem(uniKey('sync', profile.id), new Date().toISOString());

      setUniversities((prev) => [...prev, profile]);

      // If user is on the login screen (logged out), select the new university immediately for testing
      if (!sessionUserId) {
        setSelectedUniversityId(profile.id);
        setServerDb(newDb);
        setCacheDb(newDb);
        setPendingSync([]);
        setReadAnnouncementIds([]);
        setLastSyncedAt(new Date().toISOString());
      }

      pushToast(`${profile.name} added to the UniConnect directory.`, 'success');
      return { ok: true, university: profile };
    },
    [pushToast, sessionUserId, universities]
  );

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    return cacheDb.users.find((u) => u.id === sessionUserId) ?? null;
  }, [cacheDb.users, sessionUserId]);

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    if (currentUser.role === UserRole.STUDENT) {
      return cacheDb.messageThreads.filter(
        (t) => t.studentId === currentUser.id && !t.readByStudent
      ).length;
    }
    if (currentUser.role === UserRole.INSTRUCTOR) {
      return cacheDb.messageThreads.filter(
        (t) => t.instructorId === currentUser.id && !t.readByInstructor
      ).length;
    }
    return 0;
  }, [cacheDb.messageThreads, currentUser]);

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
        localStorage.setItem(uniKey('sync', safeUniId), now);
        if (successMessage) pushToast(successMessage, 'success');
      }
    },
    [currentUser?.name, isOffline, pushToast, safeUniId]
  );

  const syncNow = useCallback(() => {
    if (isOffline) {
      pushToast(`${activeUniversity.name} server is unreachable. Showing cached data.`, 'warning');
      return;
    }
    setIsSyncing(true);
    window.setTimeout(() => {
      const count = pendingSync.length;
      const syncAudit: AuditLogEntry[] =
        count > 0
          ? [
              {
                id: makeId('aud'),
                timestamp: new Date().toISOString(),
                actorId: currentUser?.id ?? 'system',
                actorName: currentUser?.name ?? 'Sync Service',
                actorRole: currentUser?.role ?? UserRole.ADMIN,
                action: 'Offline Queue Synced',
                target: `${activeUniversity.shortName} Server`,
                details: `Synced ${count} queued offline update${count === 1 ? '' : 's'}.`,
              },
            ]
          : [];
      const syncedState: UniversityDatabase = {
        ...cacheDb,
        auditLogs: [...syncAudit, ...cacheDb.auditLogs],
      };
      setServerDb(syncedState);
      setCacheDb(syncedState);
      setPendingSync([]);
      const now = new Date().toISOString();
      setLastSyncedAt(now);
      localStorage.setItem(uniKey('sync', safeUniId), now);
      setIsSyncing(false);
      pushToast(
        count > 0
          ? `Synced ${count} offline change${count === 1 ? '' : 's'} with ${activeUniversity.name}.`
          : 'All records are up to date.',
        'success'
      );
    }, 500);
  }, [activeUniversity, cacheDb, currentUser, isOffline, pendingSync.length, pushToast, safeUniId]);

  const toggleOffline = useCallback(() => {
    setIsOffline((prev) => {
      const next = !prev;
      if (next) {
        pushToast(
          `Simulated outage for ${activeUniversity.shortName}. Reading from local offline cache.`,
          'warning'
        );
      } else {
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
                    actorName: currentUser?.name ?? 'Sync Service',
                    actorRole: currentUser?.role ?? UserRole.INSTRUCTOR,
                    action: 'Offline Queue Synced',
                    target: `${activeUniversity.shortName} Server`,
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
                pushToast(`${activeUniversity.name} server restored. Cache refreshed.`, 'success');
              }
              return [];
            });
            const now = new Date().toISOString();
            setLastSyncedAt(now);
            localStorage.setItem(uniKey('sync', safeUniId), now);
            setIsSyncing(false);
          }, 480);
        }, 60);
      }
      return next;
    });
  }, [activeUniversity, currentUser, pushToast, safeUniId]);

  const login = useCallback(
    (identifier: string, password: string): { ok: boolean; error?: string } => {
      const normalized = identifier.trim().toLowerCase();
      const source = isOffline ? cacheDb : serverDb;
      const found = source.users.find(
        (u) => u.identifier.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        return {
          ok: false,
          error: `No matching account found on ${activeUniversity.name}. Check your ID and password.`,
        };
      }
      if (!found.active) {
        return { ok: false, error: 'This account is currently suspended. Contact the registrar.' };
      }
      if (!isOffline) {
        setCacheDb(serverDb);
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        localStorage.setItem(uniKey('sync', safeUniId), now);
      }
      setSessionUserId(found.id);
      localStorage.setItem(SESSION_USER_KEY, found.id);
      return { ok: true };
    },
    [activeUniversity.name, cacheDb, isOffline, safeUniId, serverDb]
  );

  const logout = useCallback(() => {
    // Erase active device session cache for security
    setSessionUserId(null);
    localStorage.removeItem(SESSION_USER_KEY);
    localStorage.removeItem(uniKey('cache', safeUniId));
    setCacheDb(serverDb);
    pushToast('Signed out. Local session cache cleared.', 'info');
  }, [pushToast, safeUniId, serverDb]);

  const resetTestData = useCallback(() => {
    const freshDir = createInitialDirectory();
    setUniversities(freshDir);
    writeJson(DIRECTORY_KEY, freshDir);
    const bf = createSeedDatabaseByUniversityId(freshDir[0].id);
    const cv = createSeedDatabaseByUniversityId(freshDir[1].id);
    writeJson(uniKey('server', freshDir[0].id), bf);
    writeJson(uniKey('cache', freshDir[0].id), bf);
    writeJson(uniKey('queue', freshDir[0].id), []);
    writeJson(uniKey('server', freshDir[1].id), cv);
    writeJson(uniKey('cache', freshDir[1].id), cv);
    writeJson(uniKey('queue', freshDir[1].id), []);
    setSelectedUniversityId(freshDir[0].id);
    setServerDb(bf);
    setCacheDb(bf);
    setPendingSync([]);
    setIsOffline(false);
    setSessionUserId(null);
    localStorage.removeItem(SESSION_USER_KEY);
    const now = new Date().toISOString();
    setLastSyncedAt(now);
    localStorage.setItem(uniKey('sync', freshDir[0].id), now);
    setReadAnnouncementIds(['ann-3', 'ann-4']);
    pushToast('Testing environment reset to default universities.', 'info');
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
          `Turned ${nextState ? 'ON' : 'OFF'} for ${activeUniversity.name}.`
        ),
        `${targetMod.label} turned ${nextState ? 'on' : 'off'}.`
      );
    },
    [activeUniversity.name, cacheDb.modules, commitMutation, createAudit]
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

  // Contact Teacher messaging handlers
  const startMessageThread = useCallback(
    (input: {
      courseId: string;
      instructorId: string;
      subject: string;
      topic: MessageTopic;
      body: string;
    }) => {
      if (!currentUser || !input.subject.trim() || !input.body.trim()) return;
      const now = new Date().toISOString();
      const instructor = cacheDb.users.find((u) => u.id === input.instructorId);
      const course = cacheDb.courses.find((c) => c.id === input.courseId);

      const newMsg: ThreadMessage = {
        id: makeId('msg'),
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        body: input.body.trim(),
        sentAt: now,
      };
      const newThread: TeacherMessageThread = {
        id: makeId('thr'),
        studentId: currentUser.id,
        instructorId: input.instructorId,
        courseId: input.courseId,
        subject: input.subject.trim(),
        topic: input.topic,
        messages: [newMsg],
        updatedAt: now,
        readByStudent: true,
        readByInstructor: false,
      };

      commitMutation(
        (prev) => ({
          ...prev,
          messageThreads: [newThread, ...prev.messageThreads],
        }),
        {
          kind: 'message',
          summary: `Message to ${instructor?.name ?? 'teacher'} (${course?.code ?? ''})`,
          payload: { subject: newThread.subject },
        },
        createAudit(
          'Message Sent',
          `${course?.code ?? 'Course'} · ${instructor?.name ?? 'Instructor'}`,
          `Started thread "${newThread.subject}" (${newThread.topic}).`
        ),
        `Message sent to ${instructor?.name ?? 'your teacher'}.`
      );
    },
    [cacheDb.courses, cacheDb.users, commitMutation, createAudit, currentUser]
  );

  const replyToMessageThread = useCallback(
    (threadId: string, body: string) => {
      if (!currentUser || !body.trim()) return;
      const thread = cacheDb.messageThreads.find((t) => t.id === threadId);
      if (!thread) return;
      const now = new Date().toISOString();
      const newMsg: ThreadMessage = {
        id: makeId('msg'),
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        body: body.trim(),
        sentAt: now,
      };

      commitMutation(
        (prev) => ({
          ...prev,
          messageThreads: prev.messageThreads.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  messages: [...t.messages, newMsg],
                  updatedAt: now,
                  readByStudent: currentUser.role === UserRole.STUDENT,
                  readByInstructor: currentUser.role === UserRole.INSTRUCTOR,
                }
              : t
          ),
        }),
        {
          kind: 'message',
          summary: `Reply on "${thread.subject}"`,
          payload: { threadId },
        },
        undefined,
        'Reply sent.'
      );
    },
    [cacheDb.messageThreads, commitMutation, currentUser]
  );

  const markThreadRead = useCallback(
    (threadId: string) => {
      if (!currentUser) return;
      const updateFn = (prev: UniversityDatabase): UniversityDatabase => ({
        ...prev,
        messageThreads: prev.messageThreads.map((t) =>
          t.id === threadId
            ? {
                ...t,
                readByStudent: currentUser.role === UserRole.STUDENT ? true : t.readByStudent,
                readByInstructor:
                  currentUser.role === UserRole.INSTRUCTOR ? true : t.readByInstructor,
              }
            : t
        ),
      });
      setCacheDb(updateFn);
      if (!isOffline) setServerDb(updateFn);
    },
    [currentUser, isOffline]
  );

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
          course
            ? `${course.code} · ${course.section}`
            : input.scope === 'university'
              ? 'University-Wide'
              : currentUser.department,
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
        id: makeId(
          user.role === UserRole.STUDENT ? 'stu' : user.role === UserRole.INSTRUCTOR ? 'ins' : 'adm'
        ),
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
        department: input.department.trim() || activeUniversity.department,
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
    [activeUniversity.department, cacheDb.users, commitMutation, createAudit]
  );

  const value: UniConnectContextValue = {
    universities,
    selectedUniversityId: safeUniId,
    activeUniversity,
    selectUniversity,
    addUniversity,
    db: cacheDb,
    currentUser,
    isOffline,
    isSyncing,
    lastSyncedAt,
    pendingSync,
    readAnnouncementIds,
    unreadMessagesCount,
    toasts,
    dismissToast,
    login,
    logout,
    toggleOffline,
    syncNow,
    resetTestData,
    isModuleEnabled,
    toggleModule,
    submitAssignment,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    startMessageThread,
    replyToMessageThread,
    markThreadRead,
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

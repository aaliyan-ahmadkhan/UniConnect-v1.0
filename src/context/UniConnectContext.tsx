import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createSeedDatabaseByCampusId,
  MAIN_CAMPUS_PROFILE,
  UNIVERSITY_CAMPUSES,
  UNIVERSITY_NAME,
} from '../data/seedData';
import {
  Announcement,
  AnnouncementCategory,
  Assignment,
  AssignmentSubmission,
  AttendanceSession,
  AttendanceStatus,
  AuditLogEntry,
  CampusDatabase,
  CampusProfile,
  CampusRoom,
  Course,
  CourseMark,
  CourseMaterial,
  HelpDeskTicket,
  MaterialType,
  MessageTopic,
  ModuleKey,
  PendingSyncItem,
  RoomBooking,
  TeacherMessageThread,
  ThreadMessage,
  TicketCategory,
  TicketStatus,
  UserRecord,
  UserRole,
} from '../types/uniconnect';
import { createDefaultModules } from '../data/seedData';

const ACTIVE_CAMPUS_KEY = 'uniconnect_gvu_campus_v4';
const SESSION_USER_KEY = 'uniconnect_gvu_session_v4';

function campusKey(prefix: string, campusId: string): string {
  return `uniconnect_gvu_${prefix}_v4_${campusId}`;
}

export interface ToastNotice {
  id: string;
  title: string;
  tone: 'info' | 'success' | 'warning';
}

interface UniConnectContextValue {
  // Single university, multiple campuses (Main & City)
  universityName: string;
  campuses: CampusProfile[];
  activeCampus: CampusProfile;
  selectCampus: (campusId: string) => void;
  switchAdminCampus: (campusId: string) => void;

  // Data shown in UI (reads from device cache first — offline-first)
  db: CampusDatabase;
  currentUser: UserRecord | null;
  isOffline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string;
  pendingSync: PendingSyncItem[];
  readAnnouncementIds: string[];
  unreadMessagesCount: number;
  openTicketsCount: number;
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

  // Class scheduling & room booking
  bookRoom: (input: {
    roomId: string;
    courseId?: string;
    title: string;
    kind: RoomBooking['kind'];
    date: string;
    startTime: string;
    endTime: string;
  }) => { ok: boolean; error?: string };
  cancelRoomBooking: (bookingId: string) => void;
  addCampusRoom: (input: Omit<CampusRoom, 'id'>) => { ok: boolean; error?: string };

  // Help Desk (queries & complaints)
  submitHelpDeskTicket: (input: {
    category: TicketCategory;
    priority: 'Normal' | 'High';
    subject: string;
    description: string;
  }) => void;
  respondToHelpDeskTicket: (
    ticketId: string,
    status: TicketStatus,
    response: string
  ) => void;

  // Admin actions
  addUser: (user: Omit<UserRecord, 'id' | 'active' | 'campusId'>) => { ok: boolean; error?: string };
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
    // Ignore quota errors in testing storage
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function normalizeCampusDb(saved: CampusDatabase, campusId: string): CampusDatabase {
  const seeded = createSeedDatabaseByCampusId(campusId);
  const existingModules = saved.modules ?? [];
  const defaultMods = createDefaultModules();
  const mergedModules = defaultMods.map((def) => {
    const match = existingModules.find((m) => m.key === def.key);
    return match ? { ...def, enabled: match.enabled } : def;
  });
  return {
    ...saved,
    messageThreads: saved.messageThreads ?? [],
    rooms: saved.rooms && saved.rooms.length > 0 ? saved.rooms : seeded.rooms,
    roomBookings: saved.roomBookings ?? seeded.roomBookings,
    helpDeskTickets: saved.helpDeskTickets ?? seeded.helpDeskTickets,
    modules: mergedModules,
  };
}

function loadServerDb(campusId: string): CampusDatabase {
  const saved = readJson<CampusDatabase | null>(campusKey('server', campusId), null);
  if (saved && saved.users && saved.courses && saved.campus) {
    return normalizeCampusDb(saved, campusId);
  }
  const seeded = createSeedDatabaseByCampusId(campusId);
  writeJson(campusKey('server', campusId), seeded);
  return seeded;
}

function loadCacheDb(campusId: string): CampusDatabase {
  const saved = readJson<CampusDatabase | null>(campusKey('cache', campusId), null);
  if (saved && saved.users && saved.courses && saved.campus) {
    return normalizeCampusDb(saved, campusId);
  }
  const initial = loadServerDb(campusId);
  writeJson(campusKey('cache', campusId), initial);
  return initial;
}

export function UniConnectProvider({ children }: { children: ReactNode }) {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(() => {
    const saved = localStorage.getItem(ACTIVE_CAMPUS_KEY);
    return UNIVERSITY_CAMPUSES.some((c) => c.id === saved) ? (saved as string) : MAIN_CAMPUS_PROFILE.id;
  });

  const activeCampus = useMemo(
    () => UNIVERSITY_CAMPUSES.find((c) => c.id === selectedCampusId) ?? MAIN_CAMPUS_PROFILE,
    [selectedCampusId]
  );

  const [serverDb, setServerDb] = useState<CampusDatabase>(() => loadServerDb(activeCampus.id));
  const [cacheDb, setCacheDb] = useState<CampusDatabase>(() => loadCacheDb(activeCampus.id));

  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => {
    const saved = localStorage.getItem(campusKey('sync', activeCampus.id));
    if (saved) return saved;
    const now = new Date().toISOString();
    localStorage.setItem(campusKey('sync', activeCampus.id), now);
    return now;
  });

  const [pendingSync, setPendingSync] = useState<PendingSyncItem[]>(() =>
    readJson<PendingSyncItem[]>(campusKey('queue', activeCampus.id), [])
  );

  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() =>
    readJson<string[]>(campusKey('read', activeCampus.id), [])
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
    }, 3500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    localStorage.setItem(ACTIVE_CAMPUS_KEY, activeCampus.id);
  }, [activeCampus.id]);

  useEffect(() => {
    if (serverDb.campus.id === activeCampus.id) {
      writeJson(campusKey('server', activeCampus.id), serverDb);
    }
  }, [activeCampus.id, serverDb]);

  useEffect(() => {
    if (cacheDb.campus.id === activeCampus.id) {
      writeJson(campusKey('cache', activeCampus.id), cacheDb);
    }
  }, [activeCampus.id, cacheDb]);

  useEffect(() => {
    writeJson(campusKey('queue', activeCampus.id), pendingSync);
  }, [activeCampus.id, pendingSync]);

  useEffect(() => {
    writeJson(campusKey('read', activeCampus.id), readAnnouncementIds);
  }, [activeCampus.id, readAnnouncementIds]);

  const selectCampus = useCallback(
    (campusId: string) => {
      if (campusId === activeCampus.id) return;
      if (!UNIVERSITY_CAMPUSES.some((c) => c.id === campusId)) return;
      setSessionUserId(null);
      localStorage.removeItem(SESSION_USER_KEY);
      setSelectedCampusId(campusId);
      setServerDb(loadServerDb(campusId));
      setCacheDb(loadCacheDb(campusId));
      setPendingSync(readJson<PendingSyncItem[]>(campusKey('queue', campusId), []));
      setReadAnnouncementIds(readJson<string[]>(campusKey('read', campusId), []));
      const savedSync = localStorage.getItem(campusKey('sync', campusId)) ?? new Date().toISOString();
      setLastSyncedAt(savedSync);
    },
    [activeCampus.id]
  );

  const switchAdminCampus = useCallback(
    (campusId: string) => {
      if (campusId === activeCampus.id) return;
      if (!UNIVERSITY_CAMPUSES.some((c) => c.id === campusId)) return;
      const nextServer = loadServerDb(campusId);
      const nextCache = loadCacheDb(campusId);
      const targetAdmin = nextCache.users.find((u) => u.role === UserRole.ADMIN) ?? null;
      setSelectedCampusId(campusId);
      setServerDb(nextServer);
      setCacheDb(nextCache);
      setPendingSync(readJson<PendingSyncItem[]>(campusKey('queue', campusId), []));
      setReadAnnouncementIds(readJson<string[]>(campusKey('read', campusId), []));
      const savedSync = localStorage.getItem(campusKey('sync', campusId)) ?? new Date().toISOString();
      setLastSyncedAt(savedSync);
      if (targetAdmin) {
        setSessionUserId(targetAdmin.id);
        localStorage.setItem(SESSION_USER_KEY, targetAdmin.id);
      }
      const nextProfile = UNIVERSITY_CAMPUSES.find((c) => c.id === campusId);
      pushToast(`Switched Admin Console to ${nextProfile?.name ?? campusId}.`, 'info');
    },
    [activeCampus.id, pushToast]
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

  const openTicketsCount = useMemo(() => {
    return (cacheDb.helpDeskTickets ?? []).filter((t) => t.status !== TicketStatus.RESOLVED).length;
  }, [cacheDb.helpDeskTickets]);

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
      updater: (draft: CampusDatabase) => CampusDatabase,
      queueMeta: Omit<PendingSyncItem, 'id' | 'createdAt' | 'actorName'>,
      auditEntry?: AuditLogEntry,
      successMessage?: string
    ) => {
      const applyWithAudit = (prev: CampusDatabase): CampusDatabase => {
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
        localStorage.setItem(campusKey('sync', activeCampus.id), now);
        if (successMessage) pushToast(successMessage, 'success');
      }
    },
    [activeCampus.id, currentUser?.name, isOffline, pushToast]
  );

  const syncNow = useCallback(() => {
    if (isOffline) {
      pushToast(`${activeCampus.name} server is unreachable. Showing cached data.`, 'warning');
      return;
    }
    setIsSyncing(true);
    window.setTimeout(() => {
      // Deduplicate queued items by unique ID so re-uploads never create copies
      const syncedKey = campusKey('synced_ops', activeCampus.id);
      const alreadySynced = new Set(readJson<string[]>(syncedKey, []));
      const uniqueQueue = pendingSync.filter((item) => !alreadySynced.has(item.id));
      const count = uniqueQueue.length;
      if (count > 0) {
        uniqueQueue.forEach((item) => alreadySynced.add(item.id));
        writeJson(syncedKey, Array.from(alreadySynced).slice(-200));
      }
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
                target: activeCampus.name,
                details: `Synced ${count} unique queued update${count === 1 ? '' : 's'} (duplicate check passed).`,
              },
            ]
          : [];
      const syncedState: CampusDatabase = {
        ...cacheDb,
        auditLogs: [...syncAudit, ...cacheDb.auditLogs],
      };
      setServerDb(syncedState);
      setCacheDb(syncedState);
      setPendingSync([]);
      const now = new Date().toISOString();
      setLastSyncedAt(now);
      localStorage.setItem(campusKey('sync', activeCampus.id), now);
      setIsSyncing(false);
      pushToast(
        count > 0
          ? `Synced ${count} offline change${count === 1 ? '' : 's'} with ${activeCampus.name}.`
          : 'All records are up to date (no duplicates).',
        'success'
      );
    }, 500);
  }, [activeCampus, cacheDb, currentUser, isOffline, pendingSync, pushToast]);

  const toggleOffline = useCallback(() => {
    setIsOffline((prev) => {
      const next = !prev;
      if (next) {
        pushToast(
          `Simulated outage for ${activeCampus.name}. Reading from local offline cache.`,
          'warning'
        );
      } else {
        window.setTimeout(() => {
          setIsSyncing(true);
          window.setTimeout(() => {
            setPendingSync((currentQueue) => {
              const syncedKey = campusKey('synced_ops', activeCampus.id);
              const alreadySynced = new Set(readJson<string[]>(syncedKey, []));
              const uniqueQueue = currentQueue.filter((item) => !alreadySynced.has(item.id));
              if (uniqueQueue.length > 0) {
                uniqueQueue.forEach((item) => alreadySynced.add(item.id));
                writeJson(syncedKey, Array.from(alreadySynced).slice(-200));
                setCacheDb((latestCache) => {
                  const syncLog: AuditLogEntry = {
                    id: makeId('aud'),
                    timestamp: new Date().toISOString(),
                    actorId: currentUser?.id ?? 'system',
                    actorName: currentUser?.name ?? 'Sync Service',
                    actorRole: currentUser?.role ?? UserRole.INSTRUCTOR,
                    action: 'Offline Queue Synced',
                    target: activeCampus.name,
                    details: `Synced ${uniqueQueue.length} unique offline action${uniqueQueue.length === 1 ? '' : 's'} after reconnect (duplicate check passed).`,
                  };
                  const merged = {
                    ...latestCache,
                    auditLogs: [syncLog, ...latestCache.auditLogs],
                  };
                  setServerDb(merged);
                  return merged;
                });
                pushToast(
                  `Server restored. Synced ${uniqueQueue.length} queued change${uniqueQueue.length === 1 ? '' : 's'}.`,
                  'success'
                );
              } else {
                setServerDb((latestServer) => {
                  setCacheDb(latestServer);
                  return latestServer;
                });
                pushToast(`${activeCampus.name} server restored. Cache refreshed.`, 'success');
              }
              return [];
            });
            const now = new Date().toISOString();
            setLastSyncedAt(now);
            localStorage.setItem(campusKey('sync', activeCampus.id), now);
            setIsSyncing(false);
          }, 480);
        }, 60);
      }
      return next;
    });
  }, [activeCampus, currentUser, pushToast]);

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
          error: `No matching account found on ${activeCampus.name}. Check your ID and password.`,
        };
      }
      if (!found.active) {
        return { ok: false, error: 'This account is currently suspended. Contact the registrar.' };
      }
      if (!isOffline) {
        setCacheDb(serverDb);
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        localStorage.setItem(campusKey('sync', activeCampus.id), now);
      }
      setSessionUserId(found.id);
      localStorage.setItem(SESSION_USER_KEY, found.id);
      return { ok: true };
    },
    [activeCampus.id, activeCampus.name, cacheDb, isOffline, serverDb]
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    localStorage.removeItem(SESSION_USER_KEY);
    localStorage.removeItem(campusKey('cache', activeCampus.id));
    setCacheDb(serverDb);
    pushToast('Signed out. Local session cache cleared.', 'info');
  }, [activeCampus.id, pushToast, serverDb]);

  const resetTestData = useCallback(() => {
    const mainDb = createSeedDatabaseByCampusId('main');
    const cityDb = createSeedDatabaseByCampusId('city');
    writeJson(campusKey('server', 'main'), mainDb);
    writeJson(campusKey('cache', 'main'), mainDb);
    writeJson(campusKey('queue', 'main'), []);
    writeJson(campusKey('read', 'main'), []);
    writeJson(campusKey('synced_ops', 'main'), []);
    writeJson(campusKey('server', 'city'), cityDb);
    writeJson(campusKey('cache', 'city'), cityDb);
    writeJson(campusKey('queue', 'city'), []);
    writeJson(campusKey('read', 'city'), []);
    writeJson(campusKey('synced_ops', 'city'), []);
    setSelectedCampusId('main');
    setServerDb(mainDb);
    setCacheDb(mainDb);
    setPendingSync([]);
    setIsOffline(false);
    setSessionUserId(null);
    localStorage.removeItem(SESSION_USER_KEY);
    const now = new Date().toISOString();
    setLastSyncedAt(now);
    localStorage.setItem(campusKey('sync', 'main'), now);
    setReadAnnouncementIds([]);
    pushToast('Demo data reset for Main and City campuses.', 'info');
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
          `Turned ${nextState ? 'ON' : 'OFF'} for ${activeCampus.name}.`
        ),
        `${targetMod.label} turned ${nextState ? 'on' : 'off'}.`
      );
    },
    [activeCampus.name, cacheDb.modules, commitMutation, createAudit]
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
      const updateFn = (prev: CampusDatabase): CampusDatabase => ({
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
          `${activeCampus.shortName} · ${course?.code ?? courseId}`,
          `Marked ${presentCount}/${totalCount} present for ${date} (${session.topic}).`
        ),
        `Attendance saved for ${course?.code ?? 'course'} (${date}).`
      );
    },
    [activeCampus.shortName, cacheDb.attendanceSessions, cacheDb.courses, commitMutation, createAudit, currentUser]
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
          `${activeCampus.shortName} · ${course?.code ?? courseId}`,
          `Updated ${updates.length} student records.${reason.trim() ? ` Reason: ${reason.trim()}` : ''}`
        ),
        publish
          ? `Marks published for ${course?.code ?? 'course'}.`
          : `Draft marks saved for ${course?.code ?? 'course'}.`
      );
    },
    [activeCampus.shortName, cacheDb.courses, cacheDb.marks, commitMutation, createAudit, currentUser]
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
          `${activeCampus.shortName} · ${course?.code ?? courseId}`,
          `Uploaded "${item.title}" (${type}).`
        ),
        'Course material added.'
      );
    },
    [activeCampus.shortName, cacheDb.courses, commitMutation, createAudit, currentUser]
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
          `${activeCampus.shortName} · ${course?.code ?? courseId}`,
          `Created "${item.title}" due ${dueDate} (${maxMarks} marks).`
        ),
        'Assignment published to course.'
      );
    },
    [activeCampus.shortName, cacheDb.courses, commitMutation, createAudit, currentUser]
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
            ? `${activeCampus.shortName} · ${course.code}`
            : input.scope === 'university'
              ? activeCampus.name
              : currentUser.department,
          `Published "${notice.title}" (${notice.category}).`
        ),
        'Announcement posted.'
      );
    },
    [activeCampus, cacheDb.courses, commitMutation, createAudit, currentUser]
  );

  const addUser = useCallback(
    (user: Omit<UserRecord, 'id' | 'active' | 'campusId'>): { ok: boolean; error?: string } => {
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
        campusId: activeCampus.id,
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
          `${activeCampus.shortName} · ${newUser.identifier}`,
          `Added ${newUser.role} account ${newUser.name} in ${newUser.department}.`
        ),
        `${newUser.name} added to ${activeCampus.name}.`
      );
      return { ok: true };
    },
    [activeCampus, cacheDb.users, commitMutation, createAudit]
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
          `${activeCampus.shortName} · ${user.identifier}`,
          `Account access ${nextActive ? 'restored' : 'suspended'} for ${user.name}.`
        ),
        `${user.name} ${nextActive ? 'activated' : 'deactivated'}.`
      );
    },
    [activeCampus.shortName, cacheDb.users, commitMutation, createAudit]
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
        department: input.department.trim() || activeCampus.department,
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
          `${activeCampus.shortName} · ${newCourse.code}`,
          `Assigned to ${instructor?.name ?? 'Instructor'} (${newCourse.creditHours} credit hours).`
        ),
        `${newCourse.code} added to ${activeCampus.name}.`
      );
    },
    [activeCampus, cacheDb.users, commitMutation, createAudit]
  );

  const bookRoom = useCallback(
    (input: {
      roomId: string;
      courseId?: string;
      title: string;
      kind: RoomBooking['kind'];
      date: string;
      startTime: string;
      endTime: string;
    }): { ok: boolean; error?: string } => {
      if (!currentUser) return { ok: false, error: 'You must be signed in to book a room.' };
      if (!input.title.trim()) return { ok: false, error: 'Please enter a session title.' };
      if (input.startTime >= input.endTime) {
        return { ok: false, error: 'End time must be after start time.' };
      }

      const room = cacheDb.rooms.find((r) => r.id === input.roomId);
      if (!room) return { ok: false, error: 'Selected room was not found.' };

      // Strict double-booking prevention: overlap check on same room & date
      const conflict = cacheDb.roomBookings.find(
        (b) =>
          b.roomId === input.roomId &&
          b.date === input.date &&
          input.startTime < b.endTime &&
          b.startTime < input.endTime
      );
      if (conflict) {
        return {
          ok: false,
          error: `Booking rejected: ${room.name} is already reserved from ${conflict.startTime} to ${conflict.endTime} for "${conflict.title}".`,
        };
      }

      const newBooking: RoomBooking = {
        id: makeId('bk'),
        roomId: input.roomId,
        courseId: input.courseId || undefined,
        title: input.title.trim(),
        kind: input.kind,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        bookedById: currentUser.id,
        bookedByName: currentUser.name,
        createdAt: new Date().toISOString(),
      };

      commitMutation(
        (prev) => ({
          ...prev,
          roomBookings: [...prev.roomBookings, newBooking],
        }),
        {
          kind: 'booking',
          summary: `Booked ${room.name} (${input.date} ${input.startTime})`,
          payload: { roomId: input.roomId, date: input.date, startTime: input.startTime },
        },
        createAudit(
          'Room Booked',
          `${activeCampus.shortName} · ${room.name}`,
          `Scheduled "${newBooking.title}" (${newBooking.kind}) on ${newBooking.date}, ${newBooking.startTime}–${newBooking.endTime}.`
        ),
        `${room.name} booked for ${input.date} (${input.startTime}–${input.endTime}).`
      );
      return { ok: true };
    },
    [activeCampus.shortName, cacheDb.roomBookings, cacheDb.rooms, commitMutation, createAudit, currentUser]
  );

  const cancelRoomBooking = useCallback(
    (bookingId: string) => {
      const target = cacheDb.roomBookings.find((b) => b.id === bookingId);
      if (!target) return;
      const room = cacheDb.rooms.find((r) => r.id === target.roomId);
      commitMutation(
        (prev) => ({
          ...prev,
          roomBookings: prev.roomBookings.filter((b) => b.id !== bookingId),
        }),
        {
          kind: 'booking',
          summary: `Cancelled booking: ${target.title}`,
          payload: { bookingId },
        },
        createAudit(
          'Room Booking Cancelled',
          `${activeCampus.shortName} · ${room?.name ?? 'Room'}`,
          `Removed "${target.title}" scheduled for ${target.date} (${target.startTime}–${target.endTime}).`
        ),
        'Room booking cancelled.'
      );
    },
    [activeCampus.shortName, cacheDb.roomBookings, cacheDb.rooms, commitMutation, createAudit]
  );

  const addCampusRoom = useCallback(
    (input: Omit<CampusRoom, 'id'>): { ok: boolean; error?: string } => {
      const exists = cacheDb.rooms.some(
        (r) =>
          r.name.toLowerCase() === input.name.trim().toLowerCase() &&
          r.building.toLowerCase() === input.building.trim().toLowerCase()
      );
      if (exists) {
        return { ok: false, error: 'A room with this name already exists in that building.' };
      }
      const newRoom: CampusRoom = {
        ...input,
        id: makeId('rm'),
        name: input.name.trim(),
        building: input.building.trim(),
      };
      commitMutation(
        (prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }),
        {
          kind: 'booking',
          summary: `Added room ${newRoom.name}`,
          payload: { name: newRoom.name, building: newRoom.building },
        },
        createAudit(
          'Room Added',
          `${activeCampus.shortName} · ${newRoom.name}`,
          `Added ${newRoom.type} (${newRoom.capacity} seats) in ${newRoom.building}.`
        ),
        `${newRoom.name} added to ${activeCampus.name}.`
      );
      return { ok: true };
    },
    [activeCampus, cacheDb.rooms, commitMutation, createAudit]
  );

  const submitHelpDeskTicket = useCallback(
    (input: {
      category: TicketCategory;
      priority: 'Normal' | 'High';
      subject: string;
      description: string;
    }) => {
      if (!currentUser || !input.subject.trim() || !input.description.trim()) return;
      const now = new Date().toISOString();
      const num = 100 + cacheDb.helpDeskTickets.length + 1;
      const ticket: HelpDeskTicket = {
        id: makeId('tkt'),
        ticketNumber: `HD-${activeCampus.shortName}-${num}`,
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorRole: currentUser.role,
        authorIdentifier: currentUser.identifier,
        category: input.category,
        priority: input.priority,
        subject: input.subject.trim(),
        description: input.description.trim(),
        status: TicketStatus.OPEN,
        createdAt: now,
        updatedAt: now,
      };
      commitMutation(
        (prev) => ({
          ...prev,
          helpDeskTickets: [ticket, ...prev.helpDeskTickets],
        }),
        {
          kind: 'ticket',
          summary: `Filed ticket ${ticket.ticketNumber}`,
          payload: { ticketNumber: ticket.ticketNumber, category: ticket.category },
        },
        createAudit(
          'Help Desk Ticket Filed',
          `${activeCampus.shortName} · ${ticket.ticketNumber}`,
          `${currentUser.name} (${currentUser.role}) filed "${ticket.subject}" (${ticket.category}).`
        ),
        `Ticket ${ticket.ticketNumber} submitted to Help Desk.`
      );
    },
    [activeCampus.shortName, cacheDb.helpDeskTickets.length, commitMutation, createAudit, currentUser]
  );

  const respondToHelpDeskTicket = useCallback(
    (ticketId: string, status: TicketStatus, response: string) => {
      if (!currentUser) return;
      const ticket = cacheDb.helpDeskTickets.find((t) => t.id === ticketId);
      if (!ticket) return;
      const now = new Date().toISOString();
      commitMutation(
        (prev) => ({
          ...prev,
          helpDeskTickets: prev.helpDeskTickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status,
                  updatedAt: now,
                  adminResponse: response.trim() || t.adminResponse,
                  respondedBy: currentUser.name,
                  respondedAt: now,
                }
              : t
          ),
        }),
        {
          kind: 'ticket',
          summary: `Updated ${ticket.ticketNumber} to ${status}`,
          payload: { ticketId, status },
        },
        createAudit(
          'Help Desk Ticket Updated',
          `${activeCampus.shortName} · ${ticket.ticketNumber}`,
          `Set status to ${status}${response.trim() ? ` with response: "${response.trim()}"` : ''}.`
        ),
        `${ticket.ticketNumber} updated (${status}).`
      );
    },
    [activeCampus.shortName, cacheDb.helpDeskTickets, commitMutation, createAudit, currentUser]
  );

  const value: UniConnectContextValue = {
    universityName: UNIVERSITY_NAME,
    campuses: UNIVERSITY_CAMPUSES,
    activeCampus,
    selectCampus,
    switchAdminCampus,
    db: cacheDb,
    currentUser,
    isOffline,
    isSyncing,
    lastSyncedAt,
    pendingSync,
    readAnnouncementIds,
    unreadMessagesCount,
    openTicketsCount,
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
    bookRoom,
    cancelRoomBooking,
    addCampusRoom,
    submitHelpDeskTicket,
    respondToHelpDeskTicket,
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

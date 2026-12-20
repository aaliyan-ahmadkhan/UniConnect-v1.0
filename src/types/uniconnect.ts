export enum UserRole {
  STUDENT = 'student',
  INSTRUCTOR = 'instructor',
  ADMIN = 'admin',
}

export enum ModuleKey {
  MARKS = 'marks',
  ATTENDANCE = 'attendance',
  COURSES = 'courses',
  ASSIGNMENTS = 'assignments',
  ANNOUNCEMENTS = 'announcements',
  MESSAGES = 'messages',
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
}

export enum AnnouncementCategory {
  GENERAL = 'General',
  EXAM = 'Exam',
  DEADLINE = 'Deadline',
  SCHEDULE = 'Schedule Change',
}

export enum MaterialType {
  SLIDES = 'Lecture Slides',
  NOTES = 'Reading Notes',
  LAB = 'Lab Guide',
  SYLLABUS = 'Syllabus',
}

export enum MessageTopic {
  QUESTION = 'Course Question',
  MARKS = 'Marks Review',
  ATTENDANCE = 'Attendance',
  ASSIGNMENT = 'Assignment Help',
  GENERAL = 'General',
}

export interface UniversityProfile {
  id: string;
  name: string;
  shortName: string;
  domain: string;
  serverEndpoint: string;
  department: string;
  term: string;
  campus: string;
  connectorMode: 'Connector to existing system' | 'Fully hosted on UniConnect';
  accentColor: string;
  createdAt: string;
}

export interface UserRecord {
  id: string;
  identifier: string; // Roll number or Staff ID
  password: string; // Testing credential
  name: string;
  email: string;
  role: UserRole;
  department: string;
  program?: string; // Students only
  semester?: number; // Students only
  title?: string; // Staff only
  active: boolean;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  section: string;
  creditHours: number;
  instructorId: string;
  schedule: string;
  room: string;
  department: string;
  enrolledStudentIds: string[];
}

export interface CourseMark {
  id: string;
  courseId: string;
  studentId: string;
  quiz: number; // out of 15
  assignment: number; // out of 15
  midterm: number; // out of 30
  final: number; // out of 40
  published: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface AttendanceSession {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  topic: string;
  records: Record<string, AttendanceStatus>;
  recordedBy: string;
  updatedAt: string;
}

export interface CourseMaterial {
  id: string;
  courseId: string;
  title: string;
  type: MaterialType;
  description: string;
  uploadedAt: string;
  uploadedBy: string;
  sizeLabel: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  dueDate: string; // YYYY-MM-DD
  maxMarks: number;
  createdBy: string;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileName: string;
  notes: string;
  submittedAt: string;
  status: 'Submitted' | 'Graded';
  score?: number;
  feedback?: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  scope: 'university' | 'department' | 'course';
  courseId?: string;
  department?: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
  pinned: boolean;
}

export interface ThreadMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  sentAt: string;
}

export interface TeacherMessageThread {
  id: string;
  studentId: string;
  instructorId: string;
  courseId: string;
  subject: string;
  topic: MessageTopic;
  messages: ThreadMessage[];
  updatedAt: string;
  readByStudent: boolean;
  readByInstructor: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
}

export interface PendingSyncItem {
  id: string;
  createdAt: string;
  actorName: string;
  kind:
    | 'attendance'
    | 'marks'
    | 'material'
    | 'assignment'
    | 'submission'
    | 'announcement'
    | 'module'
    | 'message';
  summary: string;
  payload: Record<string, unknown>;
}

export interface ModuleConfig {
  key: ModuleKey;
  label: string;
  description: string;
  enabled: boolean;
}

export interface UniversityDatabase {
  university: UniversityProfile;
  users: UserRecord[];
  courses: Course[];
  marks: CourseMark[];
  attendanceSessions: AttendanceSession[];
  materials: CourseMaterial[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  announcements: Announcement[];
  messageThreads: TeacherMessageThread[];
  auditLogs: AuditLogEntry[];
  modules: ModuleConfig[];
}

export type AppView =
  | 'dashboard'
  | 'marks'
  | 'attendance'
  | 'courses'
  | 'messages'
  | 'announcements'
  | 'users'
  | 'manage-courses'
  | 'modules'
  | 'universities'
  | 'audit';

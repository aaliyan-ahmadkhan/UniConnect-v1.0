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
  SCHEDULE = 'schedule',
  HELPDESK = 'helpdesk',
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

export enum TicketCategory {
  PORTAL = 'Portal / Technical',
  MARKS = 'Marks & Results',
  ATTENDANCE = 'Attendance',
  FACILITIES = 'Room & Facilities',
  OTHER = 'Other',
}

export enum TicketStatus {
  OPEN = 'Open',
  IN_REVIEW = 'In Review',
  RESOLVED = 'Resolved',
}

export interface CampusProfile {
  id: string;
  name: string;
  shortName: string;
  universityName: string;
  universityShortName: string;
  domain: string;
  serverEndpoint: string;
  department: string;
  term: string;
  address: string;
  connectorMode: 'Connector to existing system' | 'Fully hosted on UniConnect';
  accentColor: string;
}

export interface UserRecord {
  id: string;
  identifier: string; // Roll number or Staff ID
  password: string; // Testing credential
  name: string;
  email: string;
  role: UserRole;
  department: string;
  campusId: string;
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

export interface CampusRoom {
  id: string;
  name: string;
  building: string;
  capacity: number;
  type: 'Lecture Hall' | 'Lab' | 'Seminar Room';
}

export interface RoomBooking {
  id: string;
  roomId: string;
  courseId?: string;
  title: string;
  kind: 'Regular Class' | 'Makeup Class' | 'Exam Review' | 'Meeting';
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  bookedById: string;
  bookedByName: string;
  createdAt: string;
}

export interface HelpDeskTicket {
  id: string;
  ticketNumber: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorIdentifier: string;
  category: TicketCategory;
  priority: 'Normal' | 'High';
  subject: string;
  description: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  adminResponse?: string;
  respondedBy?: string;
  respondedAt?: string;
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
    | 'message'
    | 'booking'
    | 'ticket';
  summary: string;
  payload: Record<string, unknown>;
}

export interface ModuleConfig {
  key: ModuleKey;
  label: string;
  description: string;
  enabled: boolean;
}

export interface CampusDatabase {
  campus: CampusProfile;
  users: UserRecord[];
  courses: Course[];
  marks: CourseMark[];
  attendanceSessions: AttendanceSession[];
  materials: CourseMaterial[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  announcements: Announcement[];
  messageThreads: TeacherMessageThread[];
  rooms: CampusRoom[];
  roomBookings: RoomBooking[];
  helpDeskTickets: HelpDeskTicket[];
  auditLogs: AuditLogEntry[];
  modules: ModuleConfig[];
}

export type AppView =
  | 'dashboard'
  | 'marks'
  | 'attendance'
  | 'courses'
  | 'schedule'
  | 'messages'
  | 'helpdesk'
  | 'announcements'
  | 'users'
  | 'manage-courses'
  | 'modules'
  | 'campuses'
  | 'audit';

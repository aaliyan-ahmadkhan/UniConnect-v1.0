import {
  AnnouncementCategory,
  AttendanceSession,
  AttendanceStatus,
  CourseMark,
  MaterialType,
  MessageTopic,
  ModuleConfig,
  ModuleKey,
  UniversityDatabase,
  UniversityProfile,
  UserRole,
} from '../types/uniconnect';

export const ACCENT_PRESETS = [
  { label: 'Collegiate Navy', value: '#1E3A5F' },
  { label: 'Deep Forest', value: '#1F4E46' },
  { label: 'Oxford Slate', value: '#334155' },
  { label: 'Academic Burgundy', value: '#6B2435' },
] as const;

export function createDefaultModules(): ModuleConfig[] {
  return [
    {
      key: ModuleKey.MARKS,
      label: 'Marks & Results',
      description: 'View semester grades, GPA, and instructor mark entry.',
      enabled: true,
    },
    {
      key: ModuleKey.ATTENDANCE,
      label: 'Attendance Tracking',
      description: 'Session logs, low-attendance alerts, and roll-call tools.',
      enabled: true,
    },
    {
      key: ModuleKey.COURSES,
      label: 'Courses & Materials',
      description: 'Enrolled courses, lecture slides, lab guides, and notes.',
      enabled: true,
    },
    {
      key: ModuleKey.ASSIGNMENTS,
      label: 'Assignments',
      description: 'Deadlines, student submissions, and instructor grading.',
      enabled: true,
    },
    {
      key: ModuleKey.MESSAGES,
      label: 'Contact Teacher',
      description: 'Direct academic messaging between students and instructors.',
      enabled: true,
    },
    {
      key: ModuleKey.ANNOUNCEMENTS,
      label: 'Official Announcements',
      description: 'Verified university, department, and course notices.',
      enabled: true,
    },
  ];
}

function buildSessions(
  courseId: string,
  studentIds: string[],
  recordedBy: string,
  datesAndTopics: { date: string; topic: string }[],
  absentMap: Record<number, string[]> = {},
  lateMap: Record<number, string[]> = {}
): AttendanceSession[] {
  return datesAndTopics.map((item, idx) => {
    const records: Record<string, AttendanceStatus> = {};
    const absentees = new Set(absentMap[idx] ?? []);
    const lates = new Set(lateMap[idx] ?? []);
    for (const sid of studentIds) {
      if (absentees.has(sid)) records[sid] = AttendanceStatus.ABSENT;
      else if (lates.has(sid)) records[sid] = AttendanceStatus.LATE;
      else records[sid] = AttendanceStatus.PRESENT;
    }
    return {
      id: `att-${courseId}-${idx + 1}`,
      courseId,
      date: item.date,
      topic: item.topic,
      records,
      recordedBy,
      updatedAt: `${item.date}T11:30:00Z`,
    };
  });
}

function buildMarks(
  courseId: string,
  updatedBy: string,
  published: boolean,
  rows: [string, number, number, number, number][]
): CourseMark[] {
  return rows.map(([studentId, quiz, assignment, midterm, final]) => ({
    id: `mrk-${courseId}-${studentId}`,
    courseId,
    studentId,
    quiz,
    assignment,
    midterm,
    final,
    published,
    updatedAt: '2026-12-16T14:20:00Z',
    updatedBy,
  }));
}

export const BEACONFIELD_PROFILE: UniversityProfile = {
  id: 'beaconfield',
  name: 'Beaconfield University',
  shortName: 'BU',
  domain: 'beaconfield.edu',
  serverEndpoint: 'https://portal-api.beaconfield.edu/uniconnect',
  department: 'Department of Computer Science',
  term: 'Fall Semester 2026',
  campus: 'Main Campus',
  connectorMode: 'Connector to existing system',
  accentColor: '#1E3A5F',
  createdAt: '2026-09-01T08:00:00Z',
};

export const CRESTVIEW_PROFILE: UniversityProfile = {
  id: 'crestview',
  name: 'Crestview Institute of Technology',
  shortName: 'CIT',
  domain: 'crestview.edu',
  serverEndpoint: 'https://uniconnect.crestview.edu/api',
  department: 'School of Software Engineering',
  term: 'Fall Semester 2026',
  campus: 'North Campus',
  connectorMode: 'Fully hosted on UniConnect',
  accentColor: '#1F4E46',
  createdAt: '2026-10-12T10:15:00Z',
};

export function createBeaconfieldDatabase(): UniversityDatabase {
  const STUDENT_IDS = [
    'stu-01',
    'stu-02',
    'stu-03',
    'stu-04',
    'stu-05',
    'stu-06',
    'stu-07',
    'stu-08',
  ];

  return {
    university: BEACONFIELD_PROFILE,
    users: [
      {
        id: 'stu-01',
        identifier: 'CS-2026-041',
        password: 'demo',
        name: 'Amina Tariq',
        email: 'amina.tariq@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-02',
        identifier: 'CS-2026-042',
        password: 'demo',
        name: 'Bilal Hassan',
        email: 'bilal.hassan@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-03',
        identifier: 'CS-2026-043',
        password: 'demo',
        name: 'Hira Mansoor',
        email: 'hira.mansoor@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-04',
        identifier: 'CS-2026-044',
        password: 'demo',
        name: 'Daniel Okafor',
        email: 'daniel.okafor@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-05',
        identifier: 'CS-2026-045',
        password: 'demo',
        name: 'Sana Qureshi',
        email: 'sana.qureshi@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-06',
        identifier: 'CS-2026-046',
        password: 'demo',
        name: 'Omar Farooq',
        email: 'omar.farooq@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-07',
        identifier: 'CS-2026-047',
        password: 'demo',
        name: 'Mei-Ling Zhou',
        email: 'meiling.zhou@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'stu-08',
        identifier: 'CS-2026-048',
        password: 'demo',
        name: 'Zainab Malik',
        email: 'zainab.malik@beaconfield.edu',
        role: UserRole.STUDENT,
        department: 'Computer Science',
        program: 'B.S. Computer Science',
        semester: 3,
        active: true,
      },
      {
        id: 'ins-01',
        identifier: 'FAC-CS-108',
        password: 'demo',
        name: 'Dr. Kamran Siddiqui',
        email: 'k.siddiqui@beaconfield.edu',
        role: UserRole.INSTRUCTOR,
        department: 'Computer Science',
        title: 'Associate Professor',
        active: true,
      },
      {
        id: 'ins-02',
        identifier: 'FAC-CS-114',
        password: 'demo',
        name: 'Prof. Sarah Jenkins',
        email: 's.jenkins@beaconfield.edu',
        role: UserRole.INSTRUCTOR,
        department: 'Computer Science',
        title: 'Assistant Professor',
        active: true,
      },
      {
        id: 'ins-03',
        identifier: 'FAC-ENG-202',
        password: 'demo',
        name: 'Dr. Imran Javed',
        email: 'i.javed@beaconfield.edu',
        role: UserRole.INSTRUCTOR,
        department: 'Humanities',
        title: 'Senior Lecturer',
        active: true,
      },
      {
        id: 'adm-01',
        identifier: 'ADM-001',
        password: 'demo',
        name: 'Nadia Farooq',
        email: 'nadia.farooq@beaconfield.edu',
        role: UserRole.ADMIN,
        department: 'Academic Registry',
        title: 'University Registrar',
        active: true,
      },
    ],
    courses: [
      {
        id: 'crs-cs201',
        code: 'CS-201',
        title: 'Data Structures & Algorithms',
        section: 'Section A',
        creditHours: 4,
        instructorId: 'ins-01',
        schedule: 'Mon / Wed · 09:30 – 11:00',
        room: 'Academic Block 2 · Room 204',
        department: 'Computer Science',
        enrolledStudentIds: STUDENT_IDS,
      },
      {
        id: 'crs-cs204',
        code: 'CS-204',
        title: 'Database Systems',
        section: 'Section A',
        creditHours: 3,
        instructorId: 'ins-01',
        schedule: 'Tue / Thu · 11:15 – 12:45',
        room: 'CS Lab 1 · Ground Floor',
        department: 'Computer Science',
        enrolledStudentIds: STUDENT_IDS,
      },
      {
        id: 'crs-cs208',
        code: 'CS-208',
        title: 'Operating Systems',
        section: 'Section B',
        creditHours: 3,
        instructorId: 'ins-02',
        schedule: 'Mon / Wed · 13:30 – 15:00',
        room: 'Academic Block 1 · Room 112',
        department: 'Computer Science',
        enrolledStudentIds: STUDENT_IDS,
      },
      {
        id: 'crs-eng105',
        code: 'ENG-105',
        title: 'Technical & Academic Writing',
        section: 'Section A',
        creditHours: 3,
        instructorId: 'ins-03',
        schedule: 'Fri · 09:00 – 12:00',
        room: 'Humanities Hall · Room 302',
        department: 'Humanities',
        enrolledStudentIds: STUDENT_IDS,
      },
    ],
    marks: [
      ...buildMarks('crs-cs201', 'Dr. Kamran Siddiqui', true, [
        ['stu-01', 13, 14, 26, 35],
        ['stu-02', 11, 12, 22, 29],
        ['stu-03', 14, 15, 28, 37],
        ['stu-04', 10, 11, 19, 27],
        ['stu-05', 12, 13, 24, 33],
        ['stu-06', 9, 10, 18, 25],
        ['stu-07', 14, 14, 27, 36],
        ['stu-08', 12, 13, 23, 31],
      ]),
      ...buildMarks('crs-cs204', 'Dr. Kamran Siddiqui', false, [
        ['stu-01', 14, 13, 25, 34],
        ['stu-02', 12, 13, 24, 31],
        ['stu-03', 13, 14, 27, 35],
        ['stu-04', 11, 12, 20, 28],
        ['stu-05', 13, 14, 25, 34],
        ['stu-06', 10, 11, 19, 26],
        ['stu-07', 15, 14, 28, 38],
        ['stu-08', 11, 12, 22, 30],
      ]),
      ...buildMarks('crs-cs208', 'Prof. Sarah Jenkins', true, [
        ['stu-01', 11, 12, 21, 29],
        ['stu-02', 13, 13, 25, 33],
        ['stu-03', 14, 14, 26, 36],
        ['stu-04', 12, 11, 22, 30],
        ['stu-05', 11, 12, 21, 28],
        ['stu-06', 8, 9, 16, 22],
        ['stu-07', 13, 15, 27, 35],
        ['stu-08', 12, 12, 24, 32],
      ]),
      ...buildMarks('crs-eng105', 'Dr. Imran Javed', true, [
        ['stu-01', 14, 15, 27, 36],
        ['stu-02', 12, 13, 23, 30],
        ['stu-03', 13, 14, 26, 34],
        ['stu-04', 13, 12, 24, 32],
        ['stu-05', 14, 14, 25, 35],
        ['stu-06', 11, 12, 21, 29],
        ['stu-07', 14, 14, 26, 34],
        ['stu-08', 13, 13, 25, 33],
      ]),
    ],
    attendanceSessions: [
      ...buildSessions(
        'crs-cs201',
        STUDENT_IDS,
        'Dr. Kamran Siddiqui',
        [
          { date: '2026-12-02', topic: 'Balanced Binary Search Trees (AVL)' },
          { date: '2026-12-04', topic: 'Red-Black Trees & Rotation Proofs' },
          { date: '2026-12-09', topic: 'Heap Sort & Priority Queues' },
          { date: '2026-12-11', topic: 'Graph Traversals (BFS & DFS)' },
          { date: '2026-12-16', topic: 'Dijkstra Shortest Path Algorithm' },
          { date: '2026-12-18', topic: 'Dynamic Programming Foundations' },
        ],
        {
          1: ['stu-04', 'stu-06'],
          3: ['stu-06'],
          4: ['stu-02'],
        },
        {
          2: ['stu-01'],
          4: ['stu-04'],
        }
      ),
      ...buildSessions(
        'crs-cs204',
        STUDENT_IDS,
        'Dr. Kamran Siddiqui',
        [
          { date: '2026-12-01', topic: 'Relational Algebra & Tuple Calculus' },
          { date: '2026-12-03', topic: 'Normalization (1NF through BCNF)' },
          { date: '2026-12-08', topic: 'Indexing & B+ Tree Internals' },
          { date: '2026-12-10', topic: 'SQL Joins & Query Execution Plans' },
          { date: '2026-12-15', topic: 'Transactions & ACID Guarantees' },
          { date: '2026-12-17', topic: 'Concurrency Control & Locking' },
        ],
        {
          0: ['stu-06'],
          2: ['stu-04', 'stu-06'],
          5: ['stu-02', 'stu-06'],
        },
        {
          1: ['stu-04'],
          4: ['stu-01'],
        }
      ),
      ...buildSessions(
        'crs-cs208',
        STUDENT_IDS,
        'Prof. Sarah Jenkins',
        [
          { date: '2026-12-02', topic: 'Process Scheduling Algorithms' },
          { date: '2026-12-04', topic: 'Threads & Synchronization Primitives' },
          { date: '2026-12-09', topic: 'Deadlocks & Banker Algorithm' },
          { date: '2026-12-11', topic: 'Paging & Virtual Memory' },
          { date: '2026-12-16', topic: 'Page Replacement Policies' },
          { date: '2026-12-18', topic: 'File System Implementation' },
        ],
        {
          0: ['stu-01', 'stu-06'],
          2: ['stu-01', 'stu-04'],
          4: ['stu-06'],
          5: ['stu-01'],
        },
        {
          3: ['stu-01', 'stu-02'],
        }
      ),
      ...buildSessions(
        'crs-eng105',
        STUDENT_IDS,
        'Dr. Imran Javed',
        [
          { date: '2026-11-27', topic: 'Executive Summary Structure' },
          { date: '2026-12-04', topic: 'Problem Statements & Objectives' },
          { date: '2026-12-11', topic: 'Citation Standards & Referencing' },
          { date: '2026-12-18', topic: 'Peer Review & Final Presentations' },
        ],
        {
          1: ['stu-06'],
        },
        {
          2: ['stu-02'],
        }
      ),
    ],
    materials: [
      {
        id: 'mat-1',
        courseId: 'crs-cs201',
        title: 'Lecture 14: Shortest Paths & Dijkstra',
        type: MaterialType.SLIDES,
        description: 'Worked graph walkthroughs, complexity proofs, and priority queue pseudocode.',
        uploadedAt: '2026-12-16',
        uploadedBy: 'Dr. Kamran Siddiqui',
        sizeLabel: '2.4 MB PDF',
      },
      {
        id: 'mat-2',
        courseId: 'crs-cs201',
        title: 'Lab 08: Implementing Min-Heaps',
        type: MaterialType.LAB,
        description: 'Starter test harness and edge-case checklist for heapify and extract-min.',
        uploadedAt: '2026-12-11',
        uploadedBy: 'Dr. Kamran Siddiqui',
        sizeLabel: '640 KB ZIP',
      },
      {
        id: 'mat-3',
        courseId: 'crs-cs204',
        title: 'Week 13 Notes: ACID & Serializability',
        type: MaterialType.NOTES,
        description: 'Conflict graphs, two-phase locking protocols, and isolation level trade-offs.',
        uploadedAt: '2026-12-15',
        uploadedBy: 'Dr. Kamran Siddiqui',
        sizeLabel: '1.1 MB PDF',
      },
      {
        id: 'mat-4',
        courseId: 'crs-cs208',
        title: 'Virtual Memory Cheat Sheet',
        type: MaterialType.NOTES,
        description: 'TLB hit-rate equations, multi-level page tables, and LRU approximation notes.',
        uploadedAt: '2026-12-12',
        uploadedBy: 'Prof. Sarah Jenkins',
        sizeLabel: '890 KB PDF',
      },
      {
        id: 'mat-5',
        courseId: 'crs-eng105',
        title: 'Project Documentation Rubric',
        type: MaterialType.SYLLABUS,
        description: 'Formatting guide, clarity criteria, and presentation timing expectations.',
        uploadedAt: '2026-12-05',
        uploadedBy: 'Dr. Imran Javed',
        sizeLabel: '410 KB PDF',
      },
    ],
    assignments: [
      {
        id: 'asg-1',
        courseId: 'crs-cs201',
        title: 'Assignment 4: Campus Route Finder',
        instructions:
          'Implement Dijkstra shortest path on the provided 40-node campus graph and submit your source report explaining runtime complexity.',
        dueDate: '2026-12-23',
        maxMarks: 15,
        createdBy: 'Dr. Kamran Siddiqui',
        createdAt: '2026-12-12',
      },
      {
        id: 'asg-2',
        courseId: 'crs-cs204',
        title: 'Assignment 3: Schema Normalization Report',
        instructions:
          'Decompose the legacy registration spreadsheet into BCNF tables with functional dependency diagrams and sample SQL DDL.',
        dueDate: '2026-12-21',
        maxMarks: 15,
        createdBy: 'Dr. Kamran Siddiqui',
        createdAt: '2026-12-08',
      },
      {
        id: 'asg-3',
        courseId: 'crs-cs208',
        title: 'Lab Assignment: Page Replacement Simulator',
        instructions:
          'Compare FIFO, LRU, and Optimal replacement fault counts across three memory reference strings.',
        dueDate: '2026-12-26',
        maxMarks: 20,
        createdBy: 'Prof. Sarah Jenkins',
        createdAt: '2026-12-14',
      },
      {
        id: 'asg-4',
        courseId: 'crs-eng105',
        title: 'Final Project Documentation Submission',
        instructions:
          'Upload your finalized PDF documentation including problem statement, architecture diagram, and references.',
        dueDate: '2026-12-19',
        maxMarks: 25,
        createdBy: 'Dr. Imran Javed',
        createdAt: '2026-12-01',
      },
    ],
    submissions: [
      {
        id: 'sub-1',
        assignmentId: 'asg-2',
        studentId: 'stu-01',
        fileName: 'Amina_Tariq_BCNF_Report.pdf',
        notes: 'Includes ER diagram and verification queries.',
        submittedAt: '2026-12-17T16:40:00Z',
        status: 'Graded',
        score: 14,
        feedback: 'Clear functional dependencies and clean DDL constraints.',
      },
      {
        id: 'sub-2',
        assignmentId: 'asg-4',
        studentId: 'stu-01',
        fileName: 'UniConnect_Documentation_Final.pdf',
        notes: 'Updated references and offline-first diagram on page 8.',
        submittedAt: '2026-12-18T19:15:00Z',
        status: 'Submitted',
      },
      {
        id: 'sub-3',
        assignmentId: 'asg-1',
        studentId: 'stu-03',
        fileName: 'Hira_Mansoor_RouteFinder.zip',
        notes: 'Tested with both adjacency list and min-heap.',
        submittedAt: '2026-12-18T11:05:00Z',
        status: 'Submitted',
      },
      {
        id: 'sub-4',
        assignmentId: 'asg-2',
        studentId: 'stu-02',
        fileName: 'Bilal_Hassan_DB_Norm.pdf',
        notes: 'Submitted before lab review.',
        submittedAt: '2026-12-18T09:30:00Z',
        status: 'Submitted',
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        title: 'Final Examination Schedule — Fall Semester 2026',
        body: 'The official final exam timetable for all undergraduate CS and Humanities courses is now finalized. Exams begin Monday, January 4, 2027. Students must bring their university ID card and arrive 15 minutes before start time.',
        category: AnnouncementCategory.EXAM,
        scope: 'university',
        authorId: 'adm-01',
        authorName: 'Nadia Farooq',
        authorRole: UserRole.ADMIN,
        createdAt: '2026-12-18T09:00:00Z',
        pinned: true,
      },
      {
        id: 'ann-2',
        title: 'CS-204 Lab Session Moved to Room 208',
        body: 'Thursday’s Database Systems lab session has been shifted to Academic Block 2, Room 208 due to workstation maintenance in CS Lab 1. Please save your SQL scripts before logging off.',
        category: AnnouncementCategory.SCHEDULE,
        scope: 'course',
        courseId: 'crs-cs204',
        authorId: 'ins-01',
        authorName: 'Dr. Kamran Siddiqui',
        authorRole: UserRole.INSTRUCTOR,
        createdAt: '2026-12-17T15:10:00Z',
        pinned: false,
      },
      {
        id: 'ann-3',
        title: 'Minimum 75% Attendance Policy Reminder',
        body: 'Students whose attendance falls below 75% in any course before December 30 should meet their course instructor and submit medical or official documentation through the academic registry.',
        category: AnnouncementCategory.GENERAL,
        scope: 'department',
        department: 'Computer Science',
        authorId: 'adm-01',
        authorName: 'Nadia Farooq',
        authorRole: UserRole.ADMIN,
        createdAt: '2026-12-15T10:30:00Z',
        pinned: false,
      },
      {
        id: 'ann-4',
        title: 'Assignment 4 Submission Deadline Extended',
        body: 'To allow extra testing time for the graph priority-queue component, the CS-201 Assignment 4 deadline has been moved from December 20 to December 23 at 11:59 PM.',
        category: AnnouncementCategory.DEADLINE,
        scope: 'course',
        courseId: 'crs-cs201',
        authorId: 'ins-01',
        authorName: 'Dr. Kamran Siddiqui',
        authorRole: UserRole.INSTRUCTOR,
        createdAt: '2026-12-14T13:45:00Z',
        pinned: false,
      },
    ],
    messageThreads: [
      {
        id: 'thr-1',
        studentId: 'stu-01',
        instructorId: 'ins-01',
        courseId: 'crs-cs201',
        subject: 'Question on Dijkstra tie-breaking in Assignment 4',
        topic: MessageTopic.ASSIGNMENT,
        updatedAt: '2026-12-19T14:15:00Z',
        readByStudent: false,
        readByInstructor: true,
        messages: [
          {
            id: 'msg-1',
            senderId: 'stu-01',
            senderName: 'Amina Tariq',
            senderRole: UserRole.STUDENT,
            body: 'Assalam-o-Alaikum Dr. Siddiqui, when two paths have the exact same total weight in the campus graph, should we break ties alphabetically by node ID?',
            sentAt: '2026-12-19T10:20:00Z',
          },
          {
            id: 'msg-2',
            senderId: 'ins-01',
            senderName: 'Dr. Kamran Siddiqui',
            senderRole: UserRole.INSTRUCTOR,
            body: 'Yes, breaking ties lexicographically by node ID keeps output deterministic for grading. Please also mention that assumption in your complexity report.',
            sentAt: '2026-12-19T14:15:00Z',
          },
        ],
      },
      {
        id: 'thr-2',
        studentId: 'stu-01',
        instructorId: 'ins-02',
        courseId: 'crs-cs208',
        subject: 'Medical note for Dec 9 Operating Systems lecture',
        topic: MessageTopic.ATTENDANCE,
        updatedAt: '2026-12-18T11:40:00Z',
        readByStudent: true,
        readByInstructor: false,
        messages: [
          {
            id: 'msg-3',
            senderId: 'stu-01',
            senderName: 'Amina Tariq',
            senderRole: UserRole.STUDENT,
            body: 'Hello Prof. Jenkins, I missed the December 9 lecture due to a fever. I have the clinic slip ready—could I drop it off during your Wednesday office hours?',
            sentAt: '2026-12-18T11:40:00Z',
          },
        ],
      },
      {
        id: 'thr-3',
        studentId: 'stu-02',
        instructorId: 'ins-01',
        courseId: 'crs-cs204',
        subject: 'Midterm Question 3 marking clarification',
        topic: MessageTopic.MARKS,
        updatedAt: '2026-12-17T16:05:00Z',
        readByStudent: true,
        readByInstructor: false,
        messages: [
          {
            id: 'msg-4',
            senderId: 'stu-02',
            senderName: 'Bilal Hassan',
            senderRole: UserRole.STUDENT,
            body: 'Sir, could you review part (b) of Question 3 on my database midterm? I used a valid BCNF decomposition but received partial credit.',
            sentAt: '2026-12-17T16:05:00Z',
          },
        ],
      },
    ],
    auditLogs: [
      {
        id: 'aud-1',
        timestamp: '2026-12-18T11:30:00Z',
        actorId: 'ins-01',
        actorName: 'Dr. Kamran Siddiqui',
        actorRole: UserRole.INSTRUCTOR,
        action: 'Attendance Recorded',
        target: 'CS-201 · Section A',
        details: 'Saved attendance for 8 students (Dynamic Programming Foundations).',
      },
      {
        id: 'aud-2',
        timestamp: '2026-12-18T09:00:00Z',
        actorId: 'adm-01',
        actorName: 'Nadia Farooq',
        actorRole: UserRole.ADMIN,
        action: 'Announcement Published',
        target: 'University-Wide',
        details: 'Published pinned notice: Final Examination Schedule — Fall Semester 2026.',
      },
      {
        id: 'aud-3',
        timestamp: '2026-12-16T14:20:00Z',
        actorId: 'ins-01',
        actorName: 'Dr. Kamran Siddiqui',
        actorRole: UserRole.INSTRUCTOR,
        action: 'Marks Published',
        target: 'CS-201 · Section A',
        details: 'Published final semester marks for 8 enrolled students.',
      },
      {
        id: 'aud-4',
        timestamp: '2026-12-14T16:05:00Z',
        actorId: 'ins-02',
        actorName: 'Prof. Sarah Jenkins',
        actorRole: UserRole.INSTRUCTOR,
        action: 'Material Uploaded',
        target: 'CS-208 · Section B',
        details: 'Added Virtual Memory Cheat Sheet (890 KB PDF).',
      },
      {
        id: 'aud-5',
        timestamp: '2026-12-10T08:45:00Z',
        actorId: 'adm-01',
        actorName: 'Nadia Farooq',
        actorRole: UserRole.ADMIN,
        action: 'User Verified',
        target: 'CS-2026-041 · Amina Tariq',
        details: 'Activated student portal access for Fall Semester 2026.',
      },
    ],
    modules: createDefaultModules(),
  };
}

export function createCrestviewDatabase(): UniversityDatabase {
  const STUDENT_IDS = ['cit-stu-01', 'cit-stu-02', 'cit-stu-03', 'cit-stu-04'];
  return {
    university: CRESTVIEW_PROFILE,
    users: [
      {
        id: 'cit-stu-01',
        identifier: 'SE-2026-101',
        password: 'demo',
        name: 'Hamza Raza',
        email: 'hamza.raza@crestview.edu',
        role: UserRole.STUDENT,
        department: 'Software Engineering',
        program: 'B.S. Software Engineering',
        semester: 4,
        active: true,
      },
      {
        id: 'cit-stu-02',
        identifier: 'SE-2026-102',
        password: 'demo',
        name: 'Elena Morales',
        email: 'elena.morales@crestview.edu',
        role: UserRole.STUDENT,
        department: 'Software Engineering',
        program: 'B.S. Software Engineering',
        semester: 4,
        active: true,
      },
      {
        id: 'cit-stu-03',
        identifier: 'SE-2026-103',
        password: 'demo',
        name: 'Tariq Mahmood',
        email: 'tariq.mahmood@crestview.edu',
        role: UserRole.STUDENT,
        department: 'Software Engineering',
        program: 'B.S. Software Engineering',
        semester: 4,
        active: true,
      },
      {
        id: 'cit-stu-04',
        identifier: 'SE-2026-104',
        password: 'demo',
        name: 'Priya Nair',
        email: 'priya.nair@crestview.edu',
        role: UserRole.STUDENT,
        department: 'Software Engineering',
        program: 'B.S. Software Engineering',
        semester: 4,
        active: true,
      },
      {
        id: 'cit-ins-01',
        identifier: 'CIT-FAC-21',
        password: 'demo',
        name: 'Dr. Hassan Qadir',
        email: 'h.qadir@crestview.edu',
        role: UserRole.INSTRUCTOR,
        department: 'Software Engineering',
        title: 'Associate Professor',
        active: true,
      },
      {
        id: 'cit-adm-01',
        identifier: 'CIT-ADM-01',
        password: 'demo',
        name: 'Rachel Bennett',
        email: 'r.bennett@crestview.edu',
        role: UserRole.ADMIN,
        department: 'Office of Academic Affairs',
        title: 'Dean of Records',
        active: true,
      },
    ],
    courses: [
      {
        id: 'cit-crs-se301',
        code: 'SE-301',
        title: 'Software Architecture & Design',
        section: 'Section A',
        creditHours: 3,
        instructorId: 'cit-ins-01',
        schedule: 'Mon / Wed · 10:00 – 11:30',
        room: 'Innovation Wing · Room 305',
        department: 'Software Engineering',
        enrolledStudentIds: STUDENT_IDS,
      },
      {
        id: 'cit-crs-se304',
        code: 'SE-304',
        title: 'Mobile Application Engineering',
        section: 'Section A',
        creditHours: 4,
        instructorId: 'cit-ins-01',
        schedule: 'Tue / Thu · 14:00 – 15:30',
        room: 'Mobile Lab 2',
        department: 'Software Engineering',
        enrolledStudentIds: STUDENT_IDS,
      },
    ],
    marks: [
      ...buildMarks('cit-crs-se301', 'Dr. Hassan Qadir', true, [
        ['cit-stu-01', 13, 14, 25, 34],
        ['cit-stu-02', 14, 15, 27, 36],
        ['cit-stu-03', 11, 12, 22, 29],
        ['cit-stu-04', 14, 13, 26, 35],
      ]),
      ...buildMarks('cit-crs-se304', 'Dr. Hassan Qadir', false, [
        ['cit-stu-01', 12, 13, 24, 33],
        ['cit-stu-02', 15, 14, 28, 37],
        ['cit-stu-03', 10, 11, 20, 27],
        ['cit-stu-04', 13, 14, 26, 34],
      ]),
    ],
    attendanceSessions: [
      ...buildSessions(
        'cit-crs-se301',
        STUDENT_IDS,
        'Dr. Hassan Qadir',
        [
          { date: '2026-12-08', topic: 'Layered vs Microkernel Architectures' },
          { date: '2026-12-10', topic: 'REST API Contracts & Versioning' },
          { date: '2026-12-15', topic: 'Offline-First Sync Patterns' },
          { date: '2026-12-17', topic: 'Security & Multi-Tenant Isolation' },
        ],
        {
          2: ['cit-stu-03'],
        },
        {
          1: ['cit-stu-01'],
        }
      ),
      ...buildSessions(
        'cit-crs-se304',
        STUDENT_IDS,
        'Dr. Hassan Qadir',
        [
          { date: '2026-12-09', topic: 'State Management & Local Persistence' },
          { date: '2026-12-16', topic: 'Push Notifications & Accessibility' },
        ],
        {
          0: ['cit-stu-03'],
        }
      ),
    ],
    materials: [
      {
        id: 'cit-mat-1',
        courseId: 'cit-crs-se301',
        title: 'Week 12: Multi-Tenant API Isolation',
        type: MaterialType.SLIDES,
        description: 'Routing strategies and database separation patterns for university systems.',
        uploadedAt: '2026-12-17',
        uploadedBy: 'Dr. Hassan Qadir',
        sizeLabel: '1.9 MB PDF',
      },
    ],
    assignments: [
      {
        id: 'cit-asg-1',
        courseId: 'cit-crs-se301',
        title: 'Architecture Review: Connector Design',
        instructions: 'Submit a 3-page document proposing a standard REST connector for legacy campus portals.',
        dueDate: '2026-12-27',
        maxMarks: 20,
        createdBy: 'Dr. Hassan Qadir',
        createdAt: '2026-12-14',
      },
    ],
    submissions: [],
    announcements: [
      {
        id: 'cit-ann-1',
        title: 'Welcome to Crestview UniConnect Testing',
        body: 'This isolated tenant verifies that Crestview students and faculty only see Crestview records, separate from every other participating university.',
        category: AnnouncementCategory.GENERAL,
        scope: 'university',
        authorId: 'cit-adm-01',
        authorName: 'Rachel Bennett',
        authorRole: UserRole.ADMIN,
        createdAt: '2026-12-18T12:00:00Z',
        pinned: true,
      },
    ],
    messageThreads: [
      {
        id: 'cit-thr-1',
        studentId: 'cit-stu-01',
        instructorId: 'cit-ins-01',
        courseId: 'cit-crs-se301',
        subject: 'Connector payload format for Architecture Review',
        topic: MessageTopic.ASSIGNMENT,
        updatedAt: '2026-12-19T09:15:00Z',
        readByStudent: true,
        readByInstructor: false,
        messages: [
          {
            id: 'cit-msg-1',
            senderId: 'cit-stu-01',
            senderName: 'Hamza Raza',
            senderRole: UserRole.STUDENT,
            body: 'Hi Dr. Qadir, should our connector design document include authentication token refresh sequences?',
            sentAt: '2026-12-19T09:15:00Z',
          },
        ],
      },
    ],
    auditLogs: [
      {
        id: 'cit-aud-1',
        timestamp: '2026-12-18T12:00:00Z',
        actorId: 'cit-adm-01',
        actorName: 'Rachel Bennett',
        actorRole: UserRole.ADMIN,
        action: 'University Onboarded',
        target: 'Crestview Institute of Technology',
        details: 'Initialized isolated tenant database on UniConnect testing directory.',
      },
    ],
    modules: createDefaultModules(),
  };
}

export interface NewUniversityInput {
  name: string;
  shortName: string;
  domain: string;
  serverEndpoint: string;
  department: string;
  term: string;
  campus: string;
  connectorMode: 'Connector to existing system' | 'Fully hosted on UniConnect';
  accentColor: string;
  adminName: string;
  adminIdentifier: string;
  instructorName?: string;
  studentName?: string;
}

export function createNewUniversityDatabase(input: NewUniversityInput): UniversityDatabase {
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const id = `${slug || 'uni'}-${Date.now().toString(36).slice(-4)}`;
  const codePrefix = input.shortName.trim().toUpperCase().slice(0, 5) || 'UNI';
  const cleanDomain = input.domain.trim().toLowerCase() || `${slug || 'campus'}.edu`;
  const nowIso = new Date().toISOString();

  const profile: UniversityProfile = {
    id,
    name: input.name.trim(),
    shortName: codePrefix,
    domain: cleanDomain,
    serverEndpoint:
      input.serverEndpoint.trim() || `https://api.${cleanDomain}/uniconnect`,
    department: input.department.trim() || 'Academic Affairs',
    term: input.term.trim() || 'Fall Semester 2026',
    campus: input.campus.trim() || 'Main Campus',
    connectorMode: input.connectorMode,
    accentColor: input.accentColor || '#1E3A5F',
    createdAt: nowIso,
  };

  const adminId = `${id}-adm-01`;
  const insId = `${id}-ins-01`;
  const stuId = `${id}-stu-01`;
  const courseId = `${id}-crs-101`;

  const adminName = input.adminName.trim() || 'University Administrator';
  const adminIdentifier = input.adminIdentifier.trim().toUpperCase() || `${codePrefix}-ADM-01`;
  const instructorName = input.instructorName?.trim() || 'Dr. Samina Akhtar';
  const studentName = input.studentName?.trim() || 'Zaid Ali';

  return {
    university: profile,
    users: [
      {
        id: stuId,
        identifier: `${codePrefix}-2026-001`,
        password: 'demo',
        name: studentName,
        email: `student@${cleanDomain}`,
        role: UserRole.STUDENT,
        department: profile.department,
        program: `B.S. ${profile.department}`,
        semester: 1,
        active: true,
      },
      {
        id: insId,
        identifier: `${codePrefix}-FAC-01`,
        password: 'demo',
        name: instructorName,
        email: `faculty@${cleanDomain}`,
        role: UserRole.INSTRUCTOR,
        department: profile.department,
        title: 'Faculty Instructor',
        active: true,
      },
      {
        id: adminId,
        identifier: adminIdentifier,
        password: 'demo',
        name: adminName,
        email: `admin@${cleanDomain}`,
        role: UserRole.ADMIN,
        department: 'Academic Registry',
        title: 'University Administrator',
        active: true,
      },
    ],
    courses: [
      {
        id: courseId,
        code: `${codePrefix}-101`,
        title: `Foundations of ${profile.department}`,
        section: 'Section A',
        creditHours: 3,
        instructorId: insId,
        schedule: 'Mon / Wed · 10:00 – 11:30',
        room: `${profile.campus} · Room 101`,
        department: profile.department,
        enrolledStudentIds: [stuId],
      },
    ],
    marks: [
      {
        id: `mrk-${courseId}-${stuId}`,
        courseId,
        studentId: stuId,
        quiz: 12,
        assignment: 13,
        midterm: 24,
        final: 32,
        published: true,
        updatedAt: nowIso,
        updatedBy: instructorName,
      },
    ],
    attendanceSessions: [
      {
        id: `att-${courseId}-1`,
        courseId,
        date: nowIso.slice(0, 10),
        topic: 'Course Orientation & Syllabus',
        records: { [stuId]: AttendanceStatus.PRESENT },
        recordedBy: instructorName,
        updatedAt: nowIso,
      },
    ],
    materials: [
      {
        id: `mat-${courseId}-1`,
        courseId,
        title: `${codePrefix}-101 Syllabus & Testing Guide`,
        type: MaterialType.SYLLABUS,
        description: `Starter course handbook prepared for ${profile.name} testing.`,
        uploadedAt: nowIso.slice(0, 10),
        uploadedBy: instructorName,
        sizeLabel: '520 KB PDF',
      },
    ],
    assignments: [],
    submissions: [],
    announcements: [
      {
        id: `ann-${id}-welcome`,
        title: `${profile.name} connected to UniConnect`,
        body: `This university tenant is live in the testing environment using ${profile.connectorMode}. All student, instructor, and audit records stay strictly isolated under ${profile.serverEndpoint}.`,
        category: AnnouncementCategory.GENERAL,
        scope: 'university',
        authorId: adminId,
        authorName: adminName,
        authorRole: UserRole.ADMIN,
        createdAt: nowIso,
        pinned: true,
      },
    ],
    messageThreads: [],
    auditLogs: [
      {
        id: `aud-${id}-init`,
        timestamp: nowIso,
        actorId: adminId,
        actorName: adminName,
        actorRole: UserRole.ADMIN,
        action: 'University Registered',
        target: profile.name,
        details: `Added to UniConnect directory via ${profile.connectorMode} (${profile.serverEndpoint}).`,
      },
    ],
    modules: createDefaultModules(),
  };
}

export function createInitialDirectory(): UniversityProfile[] {
  return [BEACONFIELD_PROFILE, CRESTVIEW_PROFILE];
}

export function createSeedDatabaseByUniversityId(uniId: string): UniversityDatabase {
  if (uniId === CRESTVIEW_PROFILE.id) return createCrestviewDatabase();
  return createBeaconfieldDatabase();
}

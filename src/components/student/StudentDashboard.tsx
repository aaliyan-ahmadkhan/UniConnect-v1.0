import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { AppView, ModuleKey } from '../../types/uniconnect';
import {
  computeStudentCourseAttendance,
  formatShortDate,
  getLetterGrade,
  getTotalMarks,
} from '../../utils/academic';

export function StudentDashboard({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { db, currentUser, isModuleEnabled, readAnnouncementIds, unreadMessagesCount } =
    useUniConnect();

  if (!currentUser) return null;

  const enrolledCourses = db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser.id));

  // Published marks only for official student GPA
  const publishedMarks = db.marks.filter(
    (m) => m.studentId === currentUser.id && m.published
  );

  let weightedGpaSum = 0;
  let totalCredits = 0;
  for (const m of publishedMarks) {
    const course = enrolledCourses.find((c) => c.id === m.courseId);
    if (!course) continue;
    const { gpa } = getLetterGrade(getTotalMarks(m));
    weightedGpaSum += gpa * course.creditHours;
    totalCredits += course.creditHours;
  }
  const currentGpa = totalCredits > 0 ? (weightedGpaSum / totalCredits).toFixed(2) : '—';

  const attendanceRows = enrolledCourses.map((c) => ({
    course: c,
    stats: computeStudentCourseAttendance(db.attendanceSessions, c.id, currentUser.id),
  }));

  const overallTotal = attendanceRows.reduce((sum, r) => sum + r.stats.total, 0);
  const overallWeighted = attendanceRows.reduce(
    (sum, r) => sum + r.stats.present + r.stats.late * 0.75,
    0
  );
  const overallAttendance = overallTotal > 0 ? Math.round((overallWeighted / overallTotal) * 100) : 100;
  const lowAttendanceCourses = attendanceRows.filter((r) => r.stats.isLow);

  const upcomingAssignments = db.assignments
    .filter((a) => enrolledCourses.some((c) => c.id === a.courseId))
    .map((a) => ({
      assignment: a,
      course: enrolledCourses.find((c) => c.id === a.courseId)!,
      submission: db.submissions.find(
        (s) => s.assignmentId === a.id && s.studentId === currentUser.id
      ),
    }))
    .sort((a, b) => a.assignment.dueDate.localeCompare(b.assignment.dueDate));

  const pendingAssignmentsCount = upcomingAssignments.filter((u) => !u.submission).length;

  const visibleAnnouncements = db.announcements
    .filter(
      (a) =>
        a.scope === 'university' ||
        (a.scope === 'department' && a.department === currentUser.department) ||
        (a.scope === 'course' && enrolledCourses.some((c) => c.id === a.courseId))
    )
    .slice(0, 3);

  const unreadCount = db.announcements.filter((a) => !readAnnouncementIds.includes(a.id)).length;

  return (
    <div className="space-y-8">
      {/* Greeting header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B7280]">
            {currentUser.program} · Semester {currentUser.semester} ·{' '}
            <span className="font-mono">{currentUser.identifier}</span>
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-[#6B7280]">{db.university.term}</p>
          {isModuleEnabled(ModuleKey.MESSAGES) && (
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
            >
              Contact Teacher{unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ''}
            </button>
          )}
        </div>
      </div>

      {/* Low attendance alert when applicable */}
      {isModuleEnabled(ModuleKey.ATTENDANCE) && lowAttendanceCourses.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#991B1B]">
                Low attendance warning in {lowAttendanceCourses.map((l) => l.course.code).join(', ')}
              </p>
              <p className="text-xs text-[#991B1B]/85 mt-0.5">
                Attendance is below the 75% university requirement. Review your session log or speak with your instructor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="text-xs font-semibold text-[#991B1B] underline hover:text-[#7F1D1D] whitespace-nowrap cursor-pointer self-start sm:self-center"
          >
            View attendance
          </button>
        </div>
      )}

      {/* Key metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => isModuleEnabled(ModuleKey.MARKS) && onNavigate('marks')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Semester GPA</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {currentGpa}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {publishedMarks.length} of {enrolledCourses.length} published
          </p>
        </button>

        <button
          type="button"
          onClick={() => isModuleEnabled(ModuleKey.ATTENDANCE) && onNavigate('attendance')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Overall Attendance</p>
          <p
            className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
              overallAttendance < 75 ? 'text-[#B91C1C]' : 'text-[#111827]'
            }`}
          >
            {overallAttendance}%
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {lowAttendanceCourses.length > 0
              ? `${lowAttendanceCourses.length} course below 75%`
              : 'All courses on track'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => isModuleEnabled(ModuleKey.COURSES) && onNavigate('courses')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Pending Assignments</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {pendingAssignmentsCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {enrolledCourses.length} enrolled courses
          </p>
        </button>

        <button
          type="button"
          onClick={() => isModuleEnabled(ModuleKey.ANNOUNCEMENTS) && onNavigate('announcements')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Unread Notices</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {unreadCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {visibleAnnouncements.length} recent official posts
          </p>
        </button>
      </div>

      {/* Main split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Course overview table */}
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#111827]">Enrolled Courses</h3>
            {isModuleEnabled(ModuleKey.MARKS) && (
              <button
                type="button"
                onClick={() => onNavigate('marks')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>Full marks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                  <th className="px-6 py-3">Course</th>
                  <th className="px-4 py-3 text-right">Attendance</th>
                  <th className="px-6 py-3 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {enrolledCourses.map((course) => {
                  const att = computeStudentCourseAttendance(
                    db.attendanceSessions,
                    course.id,
                    currentUser.id
                  );
                  const mark = db.marks.find(
                    (m) => m.courseId === course.id && m.studentId === currentUser.id
                  );
                  const total = mark && mark.published ? getTotalMarks(mark) : null;
                  const grade = total !== null ? getLetterGrade(total).letter : 'Pending';
                  return (
                    <tr key={course.id} className="hover:bg-[#F9FAFB] transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-[#111827]">{course.title}</div>
                        <div className="text-xs text-[#6B7280] mt-0.5">
                          <span className="font-mono">{course.code}</span> · {course.section} ·{' '}
                          {course.creditHours} credits
                        </div>
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono tabular-nums font-medium ${
                          att.isLow ? 'text-[#B91C1C]' : 'text-[#111827]'
                        }`}
                      >
                        {att.percentage}%
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#111827]">
                        {total !== null ? `${grade} (${total})` : 'Draft'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right rail: deadlines + notices */}
        <div className="lg:col-span-5 space-y-6">
          {isModuleEnabled(ModuleKey.ASSIGNMENTS) && (
            <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111827]">Upcoming Deadlines</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open courses
                </button>
              </div>
              <ul className="divide-y divide-[#E4E7EC]">
                {upcomingAssignments.slice(0, 4).map(({ assignment, course, submission }) => (
                  <li key={assignment.id} className="px-6 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#111827] truncate">
                          {assignment.title}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          <span className="font-mono">{course.code}</span> · Due{' '}
                          <span className="tabular-nums">{formatShortDate(assignment.dueDate)}</span>
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          submission ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {submission ? submission.status : 'Due'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {isModuleEnabled(ModuleKey.ANNOUNCEMENTS) && (
            <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111827]">Latest Notices</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('announcements')}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
                >
                  View all
                </button>
              </div>
              <ul className="divide-y divide-[#E4E7EC]">
                {visibleAnnouncements.map((notice) => {
                  const isUnread = !readAnnouncementIds.includes(notice.id);
                  return (
                    <li key={notice.id} className="px-6 py-3.5">
                      <p className="text-xs text-[#6B7280]">
                        {notice.category} · {formatShortDate(notice.createdAt)}
                        {isUnread ? ' · Unread' : ''}
                      </p>
                      <p
                        className={`mt-1 text-sm text-[#111827] ${
                          isUnread ? 'font-semibold' : 'font-medium'
                        }`}
                      >
                        {notice.title}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

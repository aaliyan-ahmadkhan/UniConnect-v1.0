import { ArrowRight } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { AppView, ModuleKey } from '../../types/uniconnect';
import { computeStudentCourseAttendance, formatDateTime } from '../../utils/academic';

export function InstructorDashboard({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { db, currentUser, isModuleEnabled, pendingSync } = useUniConnect();

  if (!currentUser) return null;

  const myCourses = db.courses.filter((c) => c.instructorId === currentUser.id);
  const myCourseIds = new Set(myCourses.map((c) => c.id));

  const uniqueStudents = new Set<string>();
  myCourses.forEach((c) => c.enrolledStudentIds.forEach((sid) => uniqueStudents.add(sid)));

  // Class average attendance across instructor courses
  let totalAttPct = 0;
  let attCount = 0;
  let lowAttStudents = 0;
  for (const c of myCourses) {
    for (const sid of c.enrolledStudentIds) {
      const s = computeStudentCourseAttendance(db.attendanceSessions, c.id, sid);
      if (s.total > 0) {
        totalAttPct += s.percentage;
        attCount += 1;
        if (s.isLow) lowAttStudents += 1;
      }
    }
  }
  const avgAttendance = attCount > 0 ? Math.round(totalAttPct / attCount) : 100;

  const myAssignments = db.assignments.filter((a) => myCourseIds.has(a.courseId));
  const pendingReview = db.submissions.filter(
    (s) =>
      myAssignments.some((a) => a.id === s.assignmentId) && s.status === 'Submitted'
  ).length;

  const draftCourses = myCourses.filter((c) =>
    db.marks.some((m) => m.courseId === c.id && !m.published)
  ).length;

  const recentAudits = db.auditLogs
    .filter((a) => a.actorId === currentUser.id)
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B7280]">
            {currentUser.title} · {currentUser.department} ·{' '}
            <span className="font-mono">{currentUser.identifier}</span>
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            {currentUser.name}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {isModuleEnabled(ModuleKey.ATTENDANCE) && (
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              Take Attendance
            </button>
          )}
          {isModuleEnabled(ModuleKey.MARKS) && (
            <button
              type="button"
              onClick={() => onNavigate('marks')}
              className="px-4 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-[#111827] text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              Enter Marks
            </button>
          )}
        </div>
      </div>

      {pendingSync.length > 0 && (
        <div className="px-5 py-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]">
          {pendingSync.length} offline edit{pendingSync.length === 1 ? '' : 's'} queued on this device. They will sync automatically when the university server reconnects.
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Assigned Courses</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {myCourses.length}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {uniqueStudents.size} enrolled students
          </p>
        </div>

        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Class Avg Attendance</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {avgAttendance}%
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {lowAttStudents} below 75% alert
          </p>
        </div>

        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Marks in Draft</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {draftCourses}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280]">
            {draftCourses > 0 ? 'Ready for review & publish' : 'All courses published'}
          </p>
        </div>

        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Submissions to Grade</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {pendingReview}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            Across {myAssignments.length} active assignments
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Assigned courses table */}
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC]">
            <h3 className="text-base font-semibold text-[#111827]">Your Courses</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                  <th className="px-6 py-3">Course</th>
                  <th className="px-4 py-3 text-right">Students</th>
                  <th className="px-4 py-3 text-right">Marks Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {myCourses.map((course) => {
                  const isPublished = db.marks
                    .filter((m) => m.courseId === course.id)
                    .every((m) => m.published);
                  return (
                    <tr key={course.id} className="hover:bg-[#F9FAFB] transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-[#111827]">{course.title}</div>
                        <div className="text-xs text-[#6B7280] mt-0.5">
                          <span className="font-mono">{course.code}</span> · {course.section} ·{' '}
                          {course.schedule}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#374151]">
                        {course.enrolledStudentIds.length}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right text-xs font-medium ${
                          isPublished ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate('marks')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <span>Manage</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent instructor audit activity */}
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC]">
            <h3 className="text-base font-semibold text-[#111827]">Your Recent Activity</h3>
          </div>
          {recentAudits.length === 0 ? (
            <p className="px-6 py-8 text-sm text-[#6B7280]">No recent actions logged yet.</p>
          ) : (
            <ul className="divide-y divide-[#E4E7EC]">
              {recentAudits.map((entry) => (
                <li key={entry.id} className="px-6 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                    <span className="font-medium text-[#374151]">{entry.action}</span>
                    <span className="tabular-nums">{formatDateTime(entry.timestamp)}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    {entry.target} — {entry.details}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

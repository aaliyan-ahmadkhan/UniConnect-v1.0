import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { AttendanceStatus } from '../../types/uniconnect';
import {
  computeStudentCourseAttendance,
  formatDateTime,
  formatShortDate,
} from '../../utils/academic';

const STATUS_STYLE: Record<AttendanceStatus, { label: string; className: string }> = {
  [AttendanceStatus.PRESENT]: { label: 'Present', className: 'text-[#15803D]' },
  [AttendanceStatus.LATE]: { label: 'Late', className: 'text-[#B45309]' },
  [AttendanceStatus.ABSENT]: { label: 'Absent', className: 'text-[#B91C1C]' },
};

export function StudentAttendance() {
  const { db, currentUser, lastSyncedAt } = useUniConnect();
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');

  if (!currentUser) return null;

  const enrolledCourses = db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser.id));

  const courseSummaries = enrolledCourses.map((course) => ({
    course,
    stats: computeStudentCourseAttendance(db.attendanceSessions, course.id, currentUser.id),
  }));

  const sessionHistory = db.attendanceSessions
    .filter((s) => {
      if (s.records[currentUser.id] === undefined) return false;
      if (selectedCourseId === 'all') {
        return enrolledCourses.some((c) => c.id === s.courseId);
      }
      return s.courseId === selectedCourseId;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Attendance</h2>
        <p className="mt-1 text-sm text-[#4B5563]">
          University minimum requirement is 75%. Cached locally · Last updated{' '}
          <span className="font-mono text-xs tabular-nums">{formatDateTime(lastSyncedAt)}</span>.
        </p>
      </div>

      {/* Per-course breakdown */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {courseSummaries.map(({ course, stats }) => (
          <button
            key={course.id}
            type="button"
            onClick={() =>
              setSelectedCourseId((prev) => (prev === course.id ? 'all' : course.id))
            }
            className={`text-left p-5 bg-[#FFFFFF] border rounded-xl transition-colors cursor-pointer ${
              selectedCourseId === course.id
                ? 'border-[#1E3A5F] ring-1 ring-[#1E3A5F]/20'
                : 'border-[#E4E7EC] hover:border-[#98A2B3]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-[#6B7280]">{course.code}</span>
              {stats.isLow && (
                <AlertTriangle
                  className="w-3.5 h-3.5 text-[#B91C1C] shrink-0"
                  aria-label="Below 75% requirement"
                />
              )}
            </div>
            <p className="mt-1 text-sm font-semibold text-[#111827] truncate">{course.title}</p>
            <p
              className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${
                stats.isLow ? 'text-[#B91C1C]' : 'text-[#111827]'
              }`}
            >
              {stats.percentage}%
            </p>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#F2F4F7] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  stats.isLow ? 'bg-[#DC2626]' : 'bg-[#1E3A5F]'
                }`}
                style={{ width: `${Math.min(100, stats.percentage)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#6B7280] tabular-nums">
              {stats.present} P · {stats.late} L · {stats.absent} A of {stats.total}
            </p>
          </button>
        ))}
      </div>

      {/* Filter bar + session log */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#111827]">Session History</h3>
          <div className="flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-lg overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSelectedCourseId('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedCourseId === 'all'
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              All Courses
            </button>
            {enrolledCourses.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCourseId(c.id)}
                className={`px-3 py-1.5 text-xs font-medium font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCourseId === c.id
                    ? 'bg-[#FFFFFF] text-[#111827] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {c.code}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">Date</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Lecture Topic</th>
                <th className="px-6 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {sessionHistory.map((session) => {
                const course = enrolledCourses.find((c) => c.id === session.courseId);
                const status = session.records[currentUser.id];
                const meta = STATUS_STYLE[status];
                return (
                  <tr key={session.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-[#374151] whitespace-nowrap">
                      {formatShortDate(session.date)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#4B5563] whitespace-nowrap">
                      {course?.code ?? session.courseId}
                    </td>
                    <td className="px-4 py-3.5 text-[#111827]">{session.topic}</td>
                    <td className={`px-6 py-3.5 text-right font-medium text-xs ${meta.className}`}>
                      {meta.label}
                    </td>
                  </tr>
                );
              })}
              {sessionHistory.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-sm text-[#6B7280]">
                    No attendance sessions recorded for this selection yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

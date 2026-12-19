import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { AttendanceStatus } from '../../types/uniconnect';
import { formatShortDate } from '../../utils/academic';

export function InstructorAttendance() {
  const { db, currentUser, isOffline, saveAttendanceSession } = useUniConnect();

  const myCourses = db.courses.filter((c) => c.instructorId === currentUser?.id);
  const [courseId, setCourseId] = useState<string>(myCourses[0]?.id ?? '');
  const [date, setDate] = useState<string>('2026-12-19');
  const [topic, setTopic] = useState<string>('Dynamic Programming Practice');
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});

  const activeCourse = myCourses.find((c) => c.id === courseId) ?? myCourses[0];
  const students = activeCourse
    ? db.users.filter((u) => activeCourse.enrolledStudentIds.includes(u.id))
    : [];

  // Load existing session for chosen course + date or default all Present
  useEffect(() => {
    if (!activeCourse) return;
    const existing = db.attendanceSessions.find(
      (s) => s.courseId === activeCourse.id && s.date === date
    );
    if (existing) {
      setTopic(existing.topic);
      setRecords(existing.records);
    } else {
      const defaults: Record<string, AttendanceStatus> = {};
      for (const sid of activeCourse.enrolledStudentIds) {
        defaults[sid] = AttendanceStatus.PRESENT;
      }
      setRecords(defaults);
    }
  }, [activeCourse, date, db.attendanceSessions]);

  if (!activeCourse) {
    return (
      <div className="p-10 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl text-center text-sm text-[#6B7280]">
        No courses are assigned to your account.
      </div>
    );
  }

  const recentSessions = db.attendanceSessions
    .filter((s) => s.courseId === activeCourse.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of students) next[st.id] = AttendanceStatus.PRESENT;
    setRecords(next);
  };

  const handleSave = () => {
    saveAttendanceSession(activeCourse.id, date, topic, records);
  };

  const counts = {
    present: Object.values(records).filter((v) => v === AttendanceStatus.PRESENT).length,
    late: Object.values(records).filter((v) => v === AttendanceStatus.LATE).length,
    absent: Object.values(records).filter((v) => v === AttendanceStatus.ABSENT).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Take Attendance</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Mark roll call for your assigned courses. Saves offline automatically when the server is down.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          <span>{isOffline ? 'Save Offline to Queue' : 'Save Attendance'}</span>
        </button>
      </div>

      {/* Controls */}
      <section className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Course</label>
          <select
            value={activeCourse.id}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
          >
            {myCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Lecture Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Lecture Topic</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Graph Traversal Review"
            className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>
      </section>

      {/* Roster */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#4B5563] tabular-nums">
            <span className="font-semibold text-[#111827]">{students.length} students</span> ·{' '}
            <span className="text-[#15803D]">{counts.present} Present</span> ·{' '}
            <span className="text-[#B45309]">{counts.late} Late</span> ·{' '}
            <span className="text-[#B91C1C]">{counts.absent} Absent</span>
          </div>
          <button
            type="button"
            onClick={markAllPresent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Mark all present</span>
          </button>
        </div>

        <div className="divide-y divide-[#E4E7EC]">
          {students.map((student) => {
            const current = records[student.id] ?? AttendanceStatus.PRESENT;
            return (
              <div
                key={student.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAFB]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#111827]">{student.name}</p>
                  <p className="text-xs font-mono text-[#6B7280]">{student.identifier}</p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-lg w-fit">
                  {[
                    { value: AttendanceStatus.PRESENT, label: 'Present', activeClass: 'bg-[#15803D] text-white' },
                    { value: AttendanceStatus.LATE, label: 'Late', activeClass: 'bg-[#B45309] text-white' },
                    { value: AttendanceStatus.ABSENT, label: 'Absent', activeClass: 'bg-[#B91C1C] text-white' },
                  ].map((opt) => {
                    const active = current === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatus(student.id, opt.value)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? opt.activeClass
                            : 'text-[#4B5563] hover:text-[#111827]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Previous sessions */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E7EC]">
          <h3 className="text-base font-semibold text-[#111827]">
            Recorded Sessions — {activeCourse.code}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">Date</th>
                <th className="px-4 py-3">Topic</th>
                <th className="px-4 py-3 text-right">Present</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {recentSessions.map((s) => {
                const total = Object.keys(s.records).length;
                const present = Object.values(s.records).filter(
                  (v) => v === AttendanceStatus.PRESENT
                ).length;
                return (
                  <tr key={s.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-[#374151] whitespace-nowrap">
                      {formatShortDate(s.date)}
                    </td>
                    <td className="px-4 py-3 text-[#111827]">{s.topic}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#374151]">
                      {present}/{total}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDate(s.date)}
                        className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

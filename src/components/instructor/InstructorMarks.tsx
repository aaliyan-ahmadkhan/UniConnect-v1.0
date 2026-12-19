import { useEffect, useState } from 'react';
import { Save, Send } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { getLetterGrade, getTotalMarks, MARK_LIMITS } from '../../utils/academic';

interface EditableMark {
  studentId: string;
  quiz: number;
  assignment: number;
  midterm: number;
  final: number;
}

function clamp(value: number, max: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(max, value));
}

export function InstructorMarks() {
  const { db, currentUser, isOffline, saveCourseMarks } = useUniConnect();

  const myCourses = db.courses.filter((c) => c.instructorId === currentUser?.id);
  const [courseId, setCourseId] = useState<string>(myCourses[0]?.id ?? '');
  const [rows, setRows] = useState<EditableMark[]>([]);
  const [reason, setReason] = useState('');

  const activeCourse = myCourses.find((c) => c.id === courseId) ?? myCourses[0];

  useEffect(() => {
    if (!activeCourse) return;
    const nextRows: EditableMark[] = activeCourse.enrolledStudentIds.map((sid) => {
      const existing = db.marks.find(
        (m) => m.courseId === activeCourse.id && m.studentId === sid
      );
      return {
        studentId: sid,
        quiz: existing?.quiz ?? 0,
        assignment: existing?.assignment ?? 0,
        midterm: existing?.midterm ?? 0,
        final: existing?.final ?? 0,
      };
    });
    setRows(nextRows);
    setReason('');
  }, [activeCourse, db.marks]);

  if (!activeCourse) {
    return (
      <div className="p-10 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl text-center text-sm text-[#6B7280]">
        No courses are assigned to your account.
      </div>
    );
  }

  const isPublished = db.marks
    .filter((m) => m.courseId === activeCourse.id)
    .every((m) => m.published);

  const updateField = (
    studentId: string,
    field: keyof Omit<EditableMark, 'studentId'>,
    raw: string
  ) => {
    const val = clamp(Number(raw), MARK_LIMITS[field]);
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, [field]: val } : r))
    );
  };

  const handleSave = (publish: boolean) => {
    const auditReason =
      reason.trim() ||
      (isPublished
        ? 'Post-publication adjustment by instructor'
        : publish
          ? 'Initial publication of semester marks'
          : 'Routine draft update');
    saveCourseMarks(activeCourse.id, rows, publish, auditReason);
    setReason('');
  };

  const classAverage =
    rows.length > 0
      ? (rows.reduce((sum, r) => sum + getTotalMarks(r), 0) / rows.length).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Enter & Publish Marks</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Every saved edit is recorded in the university audit trail with timestamp and author.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isOffline ? 'Queue Draft' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isOffline ? 'Queue Publish' : 'Publish Marks'}</span>
          </button>
        </div>
      </div>

      {/* Course selector & audit note */}
      <section className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl grid lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-5">
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Course</label>
          <select
            value={activeCourse.id}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
          >
            {myCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title} ({c.section})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-5">
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">
            Audit Reason {isPublished ? '(recommended for published edits)' : '(optional)'}
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Recheck correction for midterm question 3"
            className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>

        <div className="lg:col-span-2 text-left lg:text-right">
          <p className="text-xs text-[#6B7280]">Status · Average</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-[#111827]">
            <span className={isPublished ? 'text-[#15803D]' : 'text-[#B45309]'}>
              {isPublished ? 'Published' : 'Draft'}
            </span>{' '}
            · <span className="font-mono">{classAverage}</span>
          </p>
        </div>
      </section>

      {/* Spreadsheet table */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">Student</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Quiz / {MARK_LIMITS.quiz}</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">
                  Assignment / {MARK_LIMITS.assignment}
                </th>
                <th className="px-3 py-3 text-right whitespace-nowrap">
                  Midterm / {MARK_LIMITS.midterm}
                </th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Final / {MARK_LIMITS.final}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Total</th>
                <th className="px-6 py-3 text-right whitespace-nowrap">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {rows.map((row) => {
                const student = db.users.find((u) => u.id === row.studentId);
                const total = getTotalMarks(row);
                const grade = getLetterGrade(total);
                return (
                  <tr key={row.studentId} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3">
                      <p className="font-medium text-[#111827] whitespace-nowrap">
                        {student?.name ?? row.studentId}
                      </p>
                      <p className="text-xs font-mono text-[#6B7280]">{student?.identifier}</p>
                    </td>
                    {(['quiz', 'assignment', 'midterm', 'final'] as const).map((field) => (
                      <td key={field} className="px-3 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={MARK_LIMITS[field]}
                          value={row[field]}
                          onChange={(e) => updateField(row.studentId, field, e.target.value)}
                          className="w-20 px-2.5 py-1.5 text-right font-mono text-sm tabular-nums border border-[#D0D5DD] rounded-md bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
                          aria-label={`${student?.name} ${field} marks`}
                        />
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#111827]">
                      {total}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-semibold text-[#1E3A5F]">
                      {grade.letter}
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

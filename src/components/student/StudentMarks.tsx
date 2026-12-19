import { Download } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import {
  downloadCsv,
  formatDateTime,
  getLetterGrade,
  getTotalMarks,
  MARK_LIMITS,
} from '../../utils/academic';

export function StudentMarks() {
  const { db, currentUser, lastSyncedAt } = useUniConnect();

  if (!currentUser) return null;

  const enrolledCourses = db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser.id));

  const rows = enrolledCourses.map((course) => {
    const mark = db.marks.find(
      (m) => m.courseId === course.id && m.studentId === currentUser.id
    );
    const published = Boolean(mark?.published);
    const total = mark ? getTotalMarks(mark) : 0;
    const grade = getLetterGrade(total);
    return { course, mark, published, total, grade };
  });

  const publishedRows = rows.filter((r) => r.published && r.mark);
  const totalCredits = publishedRows.reduce((sum, r) => sum + r.course.creditHours, 0);
  const weightedSum = publishedRows.reduce(
    (sum, r) => sum + r.grade.gpa * r.course.creditHours,
    0
  );
  const termGpa = totalCredits > 0 ? (weightedSum / totalCredits).toFixed(2) : '—';

  const handleExport = () => {
    downloadCsv(
      `${currentUser.identifier}_marks.csv`,
      ['Code', 'Course', 'Credits', 'Quiz (15)', 'Assignment (15)', 'Midterm (30)', 'Final (40)', 'Total (100)', 'Grade', 'Status'],
      rows.map((r) => [
        r.course.code,
        r.course.title,
        r.course.creditHours,
        r.published && r.mark ? r.mark.quiz : 'Pending',
        r.published && r.mark ? r.mark.assignment : 'Pending',
        r.published && r.mark ? r.mark.midterm : 'Pending',
        r.published && r.mark ? r.mark.final : 'Pending',
        r.published && r.mark ? r.total : 'Pending',
        r.published && r.mark ? r.grade.letter : 'Pending',
        r.published ? 'Published' : 'Awaiting Publication',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Marks & Results</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Read-only official record for {db.university.term}. Last saved locally{' '}
            <span className="font-mono text-xs tabular-nums">{formatDateTime(lastSyncedAt)}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-sm font-medium text-[#111827] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Published Term GPA</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {termGpa}
          </p>
          <p className="mt-1 text-xs text-[#6B7280] tabular-nums">4.00 grading scale</p>
        </div>
        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Published Courses</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {publishedRows.length}/{rows.length}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Draft grades remain hidden until published
          </p>
        </div>
        <div className="p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl">
          <p className="text-xs font-medium text-[#6B7280]">Graded Credit Hours</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {totalCredits}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {enrolledCourses.reduce((s, c) => s + c.creditHours, 0)} total enrolled
          </p>
        </div>
      </div>

      {/* Marks table */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">Course</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Quiz ({MARK_LIMITS.quiz})</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  Assignment ({MARK_LIMITS.assignment})
                </th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  Midterm ({MARK_LIMITS.midterm})
                </th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Final ({MARK_LIMITS.final})</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Total (100)</th>
                <th className="px-6 py-3 text-right whitespace-nowrap">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {rows.map(({ course, mark, published, total, grade }) => (
                <tr key={course.id} className="hover:bg-[#F9FAFB] transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-[#111827]">{course.title}</div>
                    <div className="text-xs text-[#6B7280] mt-0.5">
                      <span className="font-mono">{course.code}</span> · {course.creditHours} credits
                      {!published ? ' · Awaiting publication' : ''}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums text-[#374151]">
                    {published && mark ? mark.quiz : '—'}
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums text-[#374151]">
                    {published && mark ? mark.assignment : '—'}
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums text-[#374151]">
                    {published && mark ? mark.midterm : '—'}
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums text-[#374151]">
                    {published && mark ? mark.final : '—'}
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums font-semibold text-[#111827]">
                    {published && mark ? total : '—'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono tabular-nums">
                    {published && mark ? (
                      <span className="font-semibold text-[#1E3A5F]">{grade.letter}</span>
                    ) : (
                      <span className="text-xs font-sans text-[#6B7280]">Pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-[#6B7280]">
        Students cannot edit marks. If you notice a discrepancy, contact your course instructor so any correction is logged in the university audit trail.
      </p>
    </div>
  );
}

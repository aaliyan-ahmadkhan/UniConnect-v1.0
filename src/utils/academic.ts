import { AttendanceSession, AttendanceStatus, CourseMark } from '../types/uniconnect';

export const MARK_LIMITS = {
  quiz: 15,
  assignment: 15,
  midterm: 30,
  final: 40,
  total: 100,
} as const;

export function getTotalMarks(mark: Pick<CourseMark, 'quiz' | 'assignment' | 'midterm' | 'final'>): number {
  return Number((mark.quiz + mark.assignment + mark.midterm + mark.final).toFixed(1));
}

export interface GradeResult {
  letter: string;
  gpa: number;
  standing: 'Excellent' | 'Good' | 'Satisfactory' | 'Pass' | 'Fail';
}

export function getLetterGrade(total: number): GradeResult {
  if (total >= 86) return { letter: 'A', gpa: 4.0, standing: 'Excellent' };
  if (total >= 80) return { letter: 'A-', gpa: 3.7, standing: 'Excellent' };
  if (total >= 75) return { letter: 'B+', gpa: 3.3, standing: 'Good' };
  if (total >= 70) return { letter: 'B', gpa: 3.0, standing: 'Good' };
  if (total >= 65) return { letter: 'B-', gpa: 2.7, standing: 'Satisfactory' };
  if (total >= 60) return { letter: 'C+', gpa: 2.3, standing: 'Satisfactory' };
  if (total >= 55) return { letter: 'C', gpa: 2.0, standing: 'Pass' };
  if (total >= 50) return { letter: 'D', gpa: 1.0, standing: 'Pass' };
  return { letter: 'F', gpa: 0.0, standing: 'Fail' };
}

export interface AttendanceStats {
  total: number;
  present: number;
  late: number;
  absent: number;
  percentage: number;
  isLow: boolean;
}

export function computeStudentCourseAttendance(
  sessions: AttendanceSession[],
  courseId: string,
  studentId: string
): AttendanceStats {
  const courseSessions = sessions.filter(
    (s) => s.courseId === courseId && s.records[studentId] !== undefined
  );
  const total = courseSessions.length;
  let present = 0;
  let late = 0;
  let absent = 0;

  for (const s of courseSessions) {
    const status = s.records[studentId];
    if (status === AttendanceStatus.PRESENT) present += 1;
    else if (status === AttendanceStatus.LATE) late += 1;
    else if (status === AttendanceStatus.ABSENT) absent += 1;
  }

  // Late counts as 0.75 presence for percentage calculation
  const percentage = total > 0 ? Math.round(((present + late * 0.75) / total) * 100) : 100;
  return {
    total,
    present,
    late,
    absent,
    percentage,
    isLow: total > 0 && percentage < 75,
  };
}

export function formatShortDate(isoOrDate: string): string {
  const parsed = new Date(isoOrDate.length === 10 ? `${isoOrDate}T00:00:00` : isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

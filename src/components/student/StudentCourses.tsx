import { FormEvent, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Upload, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { Assignment, ModuleKey } from '../../types/uniconnect';
import { formatDateTime, formatShortDate } from '../../utils/academic';

export function StudentCourses() {
  const { db, currentUser, isModuleEnabled, submitAssignment } = useUniConnect();
  const enrolledCourses = db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser?.id ?? ''));
  const [selectedCourseId, setSelectedCourseId] = useState<string>(enrolledCourses[0]?.id ?? '');
  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [fileName, setFileName] = useState('');
  const [notes, setNotes] = useState('');
  const [openedMaterialTitle, setOpenedMaterialTitle] = useState<string | null>(null);

  if (!currentUser) return null;

  const activeCourse = enrolledCourses.find((c) => c.id === selectedCourseId) ?? enrolledCourses[0];
  if (!activeCourse) {
    return (
      <div className="p-10 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl text-center text-sm text-[#6B7280]">
        You are not enrolled in any courses yet.
      </div>
    );
  }

  const instructor = db.users.find((u) => u.id === activeCourse.instructorId);
  const materials = db.materials.filter((m) => m.courseId === activeCourse.id);
  const assignments = db.assignments
    .filter((a) => a.courseId === activeCourse.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const openSubmitModal = (asg: Assignment) => {
    const existing = db.submissions.find(
      (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
    );
    setActiveAssignment(asg);
    setFileName(existing?.fileName ?? `${currentUser.name.replace(/\s+/g, '_')}_${asg.courseId}.pdf`);
    setNotes(existing?.notes ?? '');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeAssignment || !fileName.trim()) return;
    submitAssignment(activeAssignment.id, fileName, notes);
    setActiveAssignment(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Courses & Assignments</h2>
        <p className="mt-1 text-sm text-[#4B5563]">
          Lecture materials, lab guides, and assignment submissions in one place.
        </p>
      </div>

      {/* Course switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {enrolledCourses.map((course) => {
          const active = course.id === activeCourse.id;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedCourseId(course.id)}
              className={`px-4 py-2.5 rounded-lg border text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                  : 'bg-[#FFFFFF] border-[#E4E7EC] text-[#111827] hover:bg-[#F7F8FA]'
              }`}
            >
              <span className="font-mono text-xs font-semibold">{course.code}</span>
              <span className="mx-2 opacity-40" aria-hidden="true">·</span>
              <span className="text-xs font-medium">{course.title}</span>
            </button>
          );
        })}
      </div>

      {/* Selected course header */}
      <section className="p-6 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B7280]">
            <span className="font-mono">{activeCourse.code}</span> · {activeCourse.section} ·{' '}
            {activeCourse.creditHours} credit hours
          </p>
          <h3 className="mt-1 text-xl font-bold text-[#111827]">{activeCourse.title}</h3>
          <p className="mt-1 text-sm text-[#4B5563]">
            {instructor?.name ?? 'Faculty'} · {activeCourse.schedule} · {activeCourse.room}
          </p>
        </div>
        <BookOpen className="w-8 h-8 text-[#1E3A5F]/25 hidden sm:block shrink-0" />
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Course materials */}
        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC]">
            <h4 className="text-base font-semibold text-[#111827]">Course Materials</h4>
          </div>
          {materials.length === 0 ? (
            <p className="px-6 py-8 text-sm text-[#6B7280]">
              No materials uploaded for this course yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4E7EC]">
              {materials.map((mat) => (
                <li key={mat.id} className="px-6 py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#6B7280]">
                      {mat.type} · {mat.sizeLabel} · {formatShortDate(mat.uploadedAt)}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">{mat.title}</p>
                    <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">{mat.description}</p>
                    {openedMaterialTitle === mat.id && (
                      <p className="mt-2 text-xs text-[#15803D] font-medium">
                        Preview opened in local offline reader (sample prototype file).
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenedMaterialTitle((prev) => (prev === mat.id ? null : mat.id))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{openedMaterialTitle === mat.id ? 'Hide' : 'Open'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Assignments */}
        {isModuleEnabled(ModuleKey.ASSIGNMENTS) && (
          <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC]">
              <h4 className="text-base font-semibold text-[#111827]">Assignments</h4>
            </div>
            {assignments.length === 0 ? (
              <p className="px-6 py-8 text-sm text-[#6B7280]">
                No assignments posted for this course yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E7EC]">
                {assignments.map((asg) => {
                  const sub = db.submissions.find(
                    (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
                  );
                  return (
                    <li key={asg.id} className="px-6 py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-[#6B7280] tabular-nums">
                            Due {formatShortDate(asg.dueDate)} · {asg.maxMarks} marks
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-[#111827]">{asg.title}</p>
                        </div>
                        <span
                          className={`text-xs font-medium shrink-0 ${
                            sub?.status === 'Graded'
                              ? 'text-[#1E3A5F]'
                              : sub
                                ? 'text-[#15803D]'
                                : 'text-[#B45309]'
                          }`}
                        >
                          {sub?.status === 'Graded'
                            ? `${sub.score}/${asg.maxMarks}`
                            : sub
                              ? 'Submitted'
                              : 'Not submitted'}
                        </span>
                      </div>
                      <p className="text-xs text-[#4B5563] leading-relaxed">{asg.instructions}</p>

                      {sub && (
                        <div className="text-xs text-[#4B5563] bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg px-3.5 py-2.5">
                          <div className="flex items-center gap-1.5 font-medium text-[#111827]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                            <span className="font-mono">{sub.fileName}</span>
                          </div>
                          <p className="mt-0.5 text-[#6B7280] tabular-nums">
                            Submitted {formatDateTime(sub.submittedAt)}
                          </p>
                          {sub.feedback && (
                            <p className="mt-1.5 text-[#111827]">Feedback: {sub.feedback}</p>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => openSubmitModal(asg)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{sub ? 'Update Submission' : 'Submit Assignment'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>

      {/* Submission modal */}
      {activeAssignment && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 id="submit-modal-title" className="text-base font-semibold text-[#111827]">
                Submit Assignment
              </h3>
              <button
                type="button"
                onClick={() => setActiveAssignment(null)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-[#111827]">{activeAssignment.title}</p>
                <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                  Due {formatShortDate(activeAssignment.dueDate)} · {activeAssignment.maxMarks} marks
                </p>
              </div>
              <div>
                <label
                  htmlFor="submission-file"
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  Submission File Name
                </label>
                <input
                  id="submission-file"
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>
              <div>
                <label
                  htmlFor="submission-notes"
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  Notes for Instructor (optional)
                </label>
                <textarea
                  id="submission-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Include any assumptions or links..."
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium cursor-pointer"
                >
                  Save Submission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

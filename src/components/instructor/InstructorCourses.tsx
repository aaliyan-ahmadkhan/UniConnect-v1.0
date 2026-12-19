import { FormEvent, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { MaterialType } from '../../types/uniconnect';
import { formatDateTime, formatShortDate } from '../../utils/academic';

export function InstructorCourses() {
  const { db, currentUser, addCourseMaterial, createAssignment, gradeSubmission } =
    useUniConnect();

  const myCourses = db.courses.filter((c) => c.instructorId === currentUser?.id);
  const [courseId, setCourseId] = useState<string>(myCourses[0]?.id ?? '');
  const [modalMode, setModalMode] = useState<'material' | 'assignment' | null>(null);

  // Material form
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState<MaterialType>(MaterialType.SLIDES);
  const [matDesc, setMatDesc] = useState('');
  const [matSize, setMatSize] = useState('1.8 MB PDF');

  // Assignment form
  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgDue, setAsgDue] = useState('2026-12-28');
  const [asgMax, setAsgMax] = useState(15);

  // Quick grading drafts keyed by submission ID
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});

  const activeCourse = myCourses.find((c) => c.id === courseId) ?? myCourses[0];
  if (!activeCourse) {
    return (
      <div className="p-10 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl text-center text-sm text-[#6B7280]">
        No courses assigned.
      </div>
    );
  }

  const materials = db.materials.filter((m) => m.courseId === activeCourse.id);
  const assignments = db.assignments.filter((a) => a.courseId === activeCourse.id);
  const submissions = db.submissions.filter((s) =>
    assignments.some((a) => a.id === s.assignmentId)
  );

  const handleAddMaterial = (e: FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim()) return;
    addCourseMaterial(activeCourse.id, matTitle, matType, matDesc, matSize);
    setMatTitle('');
    setMatDesc('');
    setModalMode(null);
  };

  const handleCreateAssignment = (e: FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim()) return;
    createAssignment(activeCourse.id, asgTitle, asgInstructions, asgDue, asgMax);
    setAsgTitle('');
    setAsgInstructions('');
    setModalMode(null);
  };

  const submitGrade = (submissionId: string, maxMarks: number) => {
    const draft = gradeDrafts[submissionId];
    if (!draft) return;
    const score = Math.max(0, Math.min(maxMarks, Number(draft.score) || 0));
    gradeSubmission(submissionId, score, draft.feedback);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            Materials & Assignments
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Upload lecture resources, create deadlines, and grade student submissions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setModalMode('material')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Material</span>
          </button>
          <button
            type="button"
            onClick={() => setModalMode('assignment')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Assignment</span>
          </button>
        </div>
      </div>

      {/* Course switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {myCourses.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCourseId(c.id)}
            className={`px-4 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              c.id === activeCourse.id
                ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                : 'bg-[#FFFFFF] border-[#E4E7EC] text-[#111827] hover:bg-[#F7F8FA]'
            }`}
          >
            <span className="font-mono font-semibold">{c.code}</span> · {c.title}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Materials */}
        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC]">
            <h3 className="text-base font-semibold text-[#111827]">
              Uploaded Materials ({materials.length})
            </h3>
          </div>
          {materials.length === 0 ? (
            <p className="px-6 py-8 text-sm text-[#6B7280]">No materials yet.</p>
          ) : (
            <ul className="divide-y divide-[#E4E7EC]">
              {materials.map((m) => (
                <li key={m.id} className="px-6 py-4">
                  <p className="text-xs text-[#6B7280]">
                    {m.type} · {m.sizeLabel} · {formatShortDate(m.uploadedAt)}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#111827]">{m.title}</p>
                  <p className="mt-1 text-xs text-[#4B5563]">{m.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Assignments */}
        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC]">
            <h3 className="text-base font-semibold text-[#111827]">
              Assignments ({assignments.length})
            </h3>
          </div>
          {assignments.length === 0 ? (
            <p className="px-6 py-8 text-sm text-[#6B7280]">No assignments yet.</p>
          ) : (
            <ul className="divide-y divide-[#E4E7EC]">
              {assignments.map((a) => {
                const subCount = db.submissions.filter((s) => s.assignmentId === a.id).length;
                return (
                  <li key={a.id} className="px-6 py-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                      <span className="tabular-nums">Due {formatShortDate(a.dueDate)}</span>
                      <span className="tabular-nums">
                        {subCount}/{activeCourse.enrolledStudentIds.length} submitted
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">{a.title}</p>
                    <p className="mt-1 text-xs text-[#4B5563]">{a.instructions}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Submissions grading table */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E7EC]">
          <h3 className="text-base font-semibold text-[#111827]">Student Submissions</h3>
        </div>
        {submissions.length === 0 ? (
          <p className="px-6 py-8 text-sm text-[#6B7280]">
            No student submissions received for {activeCourse.code} yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E4E7EC]">
            {submissions.map((sub) => {
              const student = db.users.find((u) => u.id === sub.studentId);
              const asg = assignments.find((a) => a.id === sub.assignmentId);
              const maxMarks = asg?.maxMarks ?? 15;
              const draft = gradeDrafts[sub.id] ?? {
                score: sub.score !== undefined ? String(sub.score) : '',
                feedback: sub.feedback ?? '',
              };
              return (
                <div
                  key={sub.id}
                  className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827]">
                      {student?.name} ·{' '}
                      <span className="font-mono text-xs font-normal text-[#6B7280]">
                        {student?.identifier}
                      </span>
                    </p>
                    <p className="text-xs text-[#4B5563] mt-0.5">
                      {asg?.title} · <span className="font-mono">{sub.fileName}</span>
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                      Submitted {formatDateTime(sub.submittedAt)}
                      {sub.status === 'Graded' ? ` · Graded ${sub.score}/${maxMarks}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={maxMarks}
                      placeholder={`/${maxMarks}`}
                      value={draft.score}
                      onChange={(e) =>
                        setGradeDrafts((prev) => ({
                          ...prev,
                          [sub.id]: { ...draft, score: e.target.value },
                        }))
                      }
                      className="w-20 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-[#D0D5DD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Short feedback"
                      value={draft.feedback}
                      onChange={(e) =>
                        setGradeDrafts((prev) => ({
                          ...prev,
                          [sub.id]: { ...draft, feedback: e.target.value },
                        }))
                      }
                      className="w-48 px-3 py-1.5 text-sm border border-[#D0D5DD] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => submitGrade(sub.id, maxMarks)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Save Grade
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modals */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">
                {modalMode === 'material' ? 'Upload Course Material' : 'Create Assignment'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'material' ? (
              <form onSubmit={handleAddMaterial} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Title</label>
                  <input
                    type="text"
                    required
                    value={matTitle}
                    onChange={(e) => setMatTitle(e.target.value)}
                    placeholder="e.g. Lecture 15: Dynamic Programming"
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-[#111827] mb-1.5">Type</label>
                    <select
                      value={matType}
                      onChange={(e) => setMatType(e.target.value as MaterialType)}
                      className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF]"
                    >
                      {Object.values(MaterialType).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#111827] mb-1.5">
                      File Size
                    </label>
                    <input
                      type="text"
                      value={matSize}
                      onChange={(e) => setMatSize(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Summary
                  </label>
                  <textarea
                    rows={3}
                    value={matDesc}
                    onChange={(e) => setMatDesc(e.target.value)}
                    placeholder="Brief description of what is covered..."
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium cursor-pointer"
                  >
                    Upload
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateAssignment} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Title</label>
                  <input
                    type="text"
                    required
                    value={asgTitle}
                    onChange={(e) => setAsgTitle(e.target.value)}
                    placeholder="e.g. Assignment 5: Memoization Lab"
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-[#111827] mb-1.5">
                      Due Date
                    </label>
                    <input
                      type="date"
                      required
                      value={asgDue}
                      onChange={(e) => setAsgDue(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#111827] mb-1.5">
                      Max Marks
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={asgMax}
                      onChange={(e) => setAsgMax(Number(e.target.value) || 10)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D0D5DD] rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Instructions
                  </label>
                  <textarea
                    rows={3}
                    value={asgInstructions}
                    onChange={(e) => setAsgInstructions(e.target.value)}
                    placeholder="Submission format and requirements..."
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium cursor-pointer"
                  >
                    Publish
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

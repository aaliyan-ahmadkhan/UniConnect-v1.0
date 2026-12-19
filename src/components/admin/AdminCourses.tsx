import { FormEvent, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { UserRole } from '../../types/uniconnect';

export function AdminCourses() {
  const { db, createCourse } = useUniConnect();
  const instructors = db.users.filter((u) => u.role === UserRole.INSTRUCTOR);

  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [section, setSection] = useState('Section A');
  const [creditHours, setCreditHours] = useState(3);
  const [instructorId, setInstructorId] = useState(instructors[0]?.id ?? '');
  const [schedule, setSchedule] = useState('Tue / Thu · 14:00 – 15:30');
  const [room, setRoom] = useState('Academic Block 2 · Room 105');
  const [department, setDepartment] = useState('Computer Science');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) return;
    createCourse({
      code,
      title,
      section,
      creditHours,
      instructorId,
      schedule,
      room,
      department,
    });
    setCode('');
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Courses & Sections</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Configure active courses, assign faculty instructors, and track section enrollment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Course</span>
        </button>
      </div>

      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">Course</th>
                <th className="px-4 py-3">Instructor</th>
                <th className="px-4 py-3">Schedule & Room</th>
                <th className="px-4 py-3 text-right">Credits</th>
                <th className="px-6 py-3 text-right">Enrolled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {db.courses.map((c) => {
                const instructor = db.users.find((u) => u.id === c.instructorId);
                return (
                  <tr key={c.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-4">
                      <p className="font-medium text-[#111827]">{c.title}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        <span className="font-mono">{c.code}</span> · {c.section} · {c.department}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-sm text-[#374151]">
                      {instructor?.name ?? 'Unassigned'}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#4B5563]">
                      <div>{c.schedule}</div>
                      <div className="text-[#6B7280] mt-0.5">{c.room}</div>
                    </td>
                    <td className="px-4 py-4 text-right font-mono tabular-nums text-[#374151]">
                      {c.creditHours}
                    </td>
                    <td className="px-6 py-4 text-right font-mono tabular-nums text-[#111827]">
                      {c.enrolledStudentIds.length}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">Add Course & Section</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Code</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CS-302"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Section</label>
                  <input
                    type="text"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Computer Networks"
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Instructor
                  </label>
                  <select
                    value={instructorId}
                    onChange={(e) => setInstructorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF]"
                  >
                    {instructors.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Credits</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={creditHours}
                    onChange={(e) => setCreditHours(Number(e.target.value) || 3)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Room</label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Schedule</label>
                <input
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium cursor-pointer"
                >
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

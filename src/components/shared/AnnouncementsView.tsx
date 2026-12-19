import { FormEvent, useState } from 'react';
import { Check, Pin, Plus, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { AnnouncementCategory, UserRole } from '../../types/uniconnect';
import { formatDateTime } from '../../utils/academic';

export function AnnouncementsView() {
  const {
    db,
    currentUser,
    readAnnouncementIds,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    postAnnouncement,
  } = useUniConnect();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  const canPost =
    currentUser?.role === UserRole.ADMIN || currentUser?.role === UserRole.INSTRUCTOR;

  const instructorCourses = db.courses.filter((c) => c.instructorId === currentUser?.id);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>(AnnouncementCategory.GENERAL);
  const [scope, setScope] = useState<'university' | 'department' | 'course'>(
    currentUser?.role === UserRole.ADMIN ? 'university' : 'course'
  );
  const [courseId, setCourseId] = useState<string>(instructorCourses[0]?.id ?? db.courses[0]?.id ?? '');
  const [pinned, setPinned] = useState(false);

  if (!currentUser) return null;

  const studentCourses = db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser.id));

  const visibleAnnouncements = db.announcements
    .filter((a) => {
      if (currentUser.role === UserRole.STUDENT) {
        return (
          a.scope === 'university' ||
          (a.scope === 'department' && a.department === currentUser.department) ||
          (a.scope === 'course' && studentCourses.some((c) => c.id === a.courseId))
        );
      }
      return true;
    })
    .filter((a) => categoryFilter === 'all' || a.category === categoryFilter)
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    postAnnouncement({
      title,
      body,
      category,
      scope: currentUser.role === UserRole.INSTRUCTOR ? 'course' : scope,
      courseId:
        currentUser.role === UserRole.INSTRUCTOR || scope === 'course' ? courseId : undefined,
      pinned: currentUser.role === UserRole.ADMIN ? pinned : false,
    });
    setTitle('');
    setBody('');
    setPinned(false);
    setComposerOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            Official Announcements
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Verified university, department, and course notices replacing unofficial chat groups.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {currentUser.role === UserRole.STUDENT && (
            <button
              type="button"
              onClick={markAllAnnouncementsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}
          {canPost && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Post Notice</span>
            </button>
          )}
        </div>
      </div>

      {/* Category filter tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-lg w-fit max-w-full overflow-x-auto">
        {['all', ...Object.values(AnnouncementCategory)].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-[#FFFFFF] text-[#111827] shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            {cat === 'all' ? 'All Notices' : cat}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="space-y-4">
        {visibleAnnouncements.map((notice) => {
          const isUnread = !readAnnouncementIds.includes(notice.id);
          const course = notice.courseId
            ? db.courses.find((c) => c.id === notice.courseId)
            : undefined;
          const scopeLabel =
            notice.scope === 'university'
              ? 'University-Wide'
              : notice.scope === 'department'
                ? `${notice.department ?? 'Department'}`
                : `${course?.code ?? 'Course'} · ${course?.section ?? ''}`.trim();

          return (
            <article
              key={notice.id}
              onClick={() => markAnnouncementRead(notice.id)}
              className={`p-6 bg-[#FFFFFF] border rounded-xl transition-colors cursor-pointer ${
                isUnread && currentUser.role === UserRole.STUDENT
                  ? 'border-[#1E3A5F]/40'
                  : 'border-[#E4E7EC]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {notice.pinned && (
                    <span className="inline-flex items-center gap-1 font-medium text-[#1E3A5F]">
                      <Pin className="w-3 h-3" />
                      Pinned
                    </span>
                  )}
                  {notice.pinned && <span aria-hidden="true">·</span>}
                  <span className="font-medium text-[#374151]">{notice.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{scopeLabel}</span>
                  {isUnread && currentUser.role === UserRole.STUDENT && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#1E3A5F]">Unread</span>
                    </>
                  )}
                </div>
                <span className="tabular-nums">{formatDateTime(notice.createdAt)}</span>
              </div>
              <h3 className="mt-2.5 text-lg font-semibold text-[#111827]">{notice.title}</h3>
              <p className="mt-2 text-sm text-[#374151] leading-relaxed max-w-3xl">{notice.body}</p>
              <p className="mt-4 pt-3 border-t border-[#F2F4F7] text-xs text-[#6B7280]">
                Posted by {notice.authorName} ·{' '}
                {notice.authorRole === UserRole.ADMIN ? 'Administration' : 'Instructor'}
              </p>
            </article>
          );
        })}

        {visibleAnnouncements.length === 0 && (
          <div className="p-10 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl text-center text-sm text-[#6B7280]">
            No announcements match this category.
          </div>
        )}
      </div>

      {/* Composer modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-composer-title"
        >
          <div className="w-full max-w-lg bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 id="notice-composer-title" className="text-base font-semibold text-[#111827]">
                Publish Official Notice
              </h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePublish} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lab Session Rescheduled"
                  required
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
                  >
                    {Object.values(AnnouncementCategory).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {currentUser.role === UserRole.ADMIN ? (
                  <div>
                    <label className="block text-sm font-medium text-[#111827] mb-1.5">
                      Audience Scope
                    </label>
                    <select
                      value={scope}
                      onChange={(e) =>
                        setScope(e.target.value as 'university' | 'department' | 'course')
                      }
                      className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
                    >
                      <option value="university">University-Wide</option>
                      <option value="department">Department</option>
                      <option value="course">Specific Course</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-[#111827] mb-1.5">
                      Course
                    </label>
                    <select
                      value={courseId}
                      onChange={(e) => setCourseId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
                    >
                      {instructorCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} · {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {currentUser.role === UserRole.ADMIN && scope === 'course' && (
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Course</label>
                  <select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
                  >
                    {db.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Message</label>
                <textarea
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write clear, official details for students and staff..."
                  required
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>

              {currentUser.role === UserRole.ADMIN && (
                <label className="inline-flex items-center gap-2 text-sm text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="rounded border-[#D0D5DD]"
                  />
                  <span>Pin this notice to the top of the feed</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium cursor-pointer"
                >
                  Publish Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

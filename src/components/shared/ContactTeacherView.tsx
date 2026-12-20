import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Mail, MessageSquare, Plus, Send, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { MessageTopic, UserRole } from '../../types/uniconnect';
import { formatDateTime } from '../../utils/academic';

export function ContactTeacherView() {
  const {
    db,
    currentUser,
    activeUniversity,
    startMessageThread,
    replyToMessageThread,
    markThreadRead,
  } = useUniConnect();

  const isStudent = currentUser?.role === UserRole.STUDENT;

  const enrolledCourses = useMemo(
    () =>
      currentUser
        ? db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser.id))
        : [],
    [currentUser, db.courses]
  );

  // Relevant threads for this user only
  const myThreads = useMemo(() => {
    if (!currentUser) return [];
    return db.messageThreads
      .filter((t) =>
        isStudent ? t.studentId === currentUser.id : t.instructorId === currentUser.id
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [currentUser, db.messageThreads, isStudent]);

  const [selectedThreadId, setSelectedThreadId] = useState<string>(myThreads[0]?.id ?? '');
  const [replyText, setReplyText] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  // New message state (Student only)
  const [newCourseId, setNewCourseId] = useState<string>(enrolledCourses[0]?.id ?? '');
  const [newTopic, setNewTopic] = useState<MessageTopic>(MessageTopic.QUESTION);
  const [newSubject, setNewSubject] = useState('');
  const [newBody, setNewBody] = useState('');

  useEffect(() => {
    if (myThreads.length > 0 && !myThreads.some((t) => t.id === selectedThreadId)) {
      setSelectedThreadId(myThreads[0].id);
    }
  }, [myThreads, selectedThreadId]);

  useEffect(() => {
    if (selectedThreadId) {
      markThreadRead(selectedThreadId);
    }
  }, [markThreadRead, selectedThreadId]);

  if (!currentUser) return null;

  const activeThread = myThreads.find((t) => t.id === selectedThreadId) ?? null;

  // Build teacher directory for student quick-contact cards
  const teacherDirectory = enrolledCourses
    .map((course) => {
      const instructor = db.users.find((u) => u.id === course.instructorId);
      return instructor ? { course, instructor } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const openComposerForCourse = (courseId: string) => {
    setNewCourseId(courseId);
    setComposerOpen(true);
  };

  const handleStartThread = (e: FormEvent) => {
    e.preventDefault();
    const course = enrolledCourses.find((c) => c.id === newCourseId) ?? enrolledCourses[0];
    if (!course || !newSubject.trim() || !newBody.trim()) return;
    startMessageThread({
      courseId: course.id,
      instructorId: course.instructorId,
      subject: newSubject,
      topic: newTopic,
      body: newBody,
    });
    setNewSubject('');
    setNewBody('');
    setComposerOpen(false);
  };

  const handleReply = (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    replyToMessageThread(activeThread.id, replyText);
    setReplyText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            {isStudent ? 'Contact Teacher' : 'Student Messages'}
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            {isStudent
              ? 'Send official course questions, attendance notes, or mark review requests directly to your instructors.'
              : 'Review and reply to academic inquiries from students enrolled in your courses.'}
          </p>
        </div>
        {isStudent && enrolledCourses.length > 0 && (
          <button
            type="button"
            onClick={() => openComposerForCourse(enrolledCourses[0].id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
            style={{ backgroundColor: activeUniversity.accentColor }}
          >
            <Plus className="w-4 h-4" />
            <span>New Message</span>
          </button>
        )}
      </div>

      {/* Student teacher directory strip */}
      {isStudent && teacherDirectory.length > 0 && (
        <section>
          <p className="text-xs font-medium text-[#6B7280] mb-3">Your Course Instructors</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {teacherDirectory.map(({ course, instructor }) => (
              <div
                key={course.id}
                className="p-4 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="font-mono text-xs text-[#6B7280]">{course.code}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#111827]">{instructor.name}</p>
                  <p className="text-xs text-[#4B5563] mt-0.5 truncate">{course.title}</p>
                  <p className="text-xs text-[#6B7280] mt-2 inline-flex items-center gap-1.5 truncate max-w-full">
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="truncate">{instructor.email}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openComposerForCourse(course.id)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] transition-colors cursor-pointer"
                >
                  Message Instructor
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Conversations split pane */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Thread list */}
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E4E7EC] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111827]">
              Conversations ({myThreads.length})
            </h3>
          </div>
          {myThreads.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B7280] flex-1 flex flex-col items-center justify-center gap-2">
              <MessageSquare className="w-6 h-6 text-[#D0D5DD]" />
              <p>No messages yet.</p>
              {isStudent && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="mt-1 text-xs font-medium underline cursor-pointer"
                  style={{ color: activeUniversity.accentColor }}
                >
                  Start your first conversation
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E7EC] overflow-y-auto max-h-[520px]">
              {myThreads.map((thread) => {
                const course = db.courses.find((c) => c.id === thread.courseId);
                const otherUser = db.users.find(
                  (u) => u.id === (isStudent ? thread.instructorId : thread.studentId)
                );
                const isUnread = isStudent ? !thread.readByStudent : !thread.readByInstructor;
                const active = thread.id === activeThread?.id;
                const lastMsg = thread.messages[thread.messages.length - 1];

                return (
                  <li key={thread.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedThreadId(thread.id)}
                      className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                        active ? 'bg-[#F3F6FA]' : 'bg-[#FFFFFF] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                        <span className="truncate">
                          <span className="font-mono">{course?.code}</span> · {otherUser?.name}
                        </span>
                        <span className="tabular-nums shrink-0">
                          {isUnread ? 'Unread' : formatDateTime(thread.updatedAt).split(',')[0]}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-sm text-[#111827] truncate ${
                          isUnread ? 'font-bold' : 'font-medium'
                        }`}
                      >
                        {thread.subject}
                      </p>
                      {lastMsg && (
                        <p className="mt-0.5 text-xs text-[#6B7280] truncate">{lastMsg.body}</p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Active conversation detail */}
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col min-h-[420px]">
          {activeThread ? (
            <>
              <div className="px-6 py-4 border-b border-[#E4E7EC]">
                <p className="text-xs text-[#6B7280]">
                  {activeThread.topic} ·{' '}
                  <span className="font-mono">
                    {db.courses.find((c) => c.id === activeThread.courseId)?.code}
                  </span>{' '}
                  ·{' '}
                  {
                    db.users.find(
                      (u) =>
                        u.id === (isStudent ? activeThread.instructorId : activeThread.studentId)
                    )?.name
                  }
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#111827]">
                  {activeThread.subject}
                </h3>
              </div>

              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[400px] bg-[#F9FAFB]">
                {activeThread.messages.map((msg) => {
                  const mine = msg.senderId === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="text-xs text-[#6B7280] mb-1">
                        {mine ? 'You' : msg.senderName} ·{' '}
                        <span className="tabular-nums">{formatDateTime(msg.sentAt)}</span>
                      </div>
                      <div
                        className={`max-w-[85%] px-4 py-3 rounded-xl text-sm leading-relaxed border ${
                          mine
                            ? 'text-white border-transparent'
                            : 'bg-[#FFFFFF] text-[#111827] border-[#E4E7EC]'
                        }`}
                        style={mine ? { backgroundColor: activeUniversity.accentColor } : undefined}
                      >
                        {msg.body}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleReply}
                className="p-4 border-t border-[#E4E7EC] bg-[#FFFFFF] flex items-end gap-3"
              >
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply..."
                  required
                  className="flex-1 px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg resize-none focus:outline-none focus:border-[#1E3A5F]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  style={{ backgroundColor: activeUniversity.accentColor }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Reply</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 p-10 flex items-center justify-center text-sm text-[#6B7280]">
              Select a conversation to read messages or send a reply.
            </div>
          )}
        </section>
      </div>

      {/* New message modal (Student) */}
      {composerOpen && isStudent && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-teacher-modal-title"
        >
          <div className="w-full max-w-lg bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 id="contact-teacher-modal-title" className="text-base font-semibold text-[#111827]">
                Contact Course Teacher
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
            <form onSubmit={handleStartThread} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Course & Teacher
                  </label>
                  <select
                    value={newCourseId}
                    onChange={(e) => setNewCourseId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF]"
                  >
                    {teacherDirectory.map(({ course, instructor }) => (
                      <option key={course.id} value={course.id}>
                        {course.code} — {instructor.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Topic</label>
                  <select
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value as MessageTopic)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF]"
                  >
                    {Object.values(MessageTopic).map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Subject</label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g. Clarification on lecture slide 12"
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Message</label>
                <textarea
                  rows={4}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Write your question clearly..."
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-white text-sm font-medium cursor-pointer"
                  style={{ backgroundColor: activeUniversity.accentColor }}
                >
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

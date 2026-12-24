import { FormEvent, useEffect, useMemo, useState } from 'react';
import { LifeBuoy, Plus, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import {
  HelpDeskTicket,
  TicketCategory,
  TicketStatus,
  UserRole,
} from '../../types/uniconnect';
import { formatDateTime } from '../../utils/academic';

const CATEGORIES = Object.values(TicketCategory);
const STATUSES = Object.values(TicketStatus);

const STATUS_COLOR: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: 'text-[#B45309]',
  [TicketStatus.IN_REVIEW]: 'text-[#1E3A5F]',
  [TicketStatus.RESOLVED]: 'text-[#15803D]',
};

export function HelpDeskView() {
  const {
    db,
    currentUser,
    activeCampus,
    submitHelpDeskTicket,
    respondToHelpDeskTicket,
  } = useUniConnect();

  const isAdmin = currentUser?.role === UserRole.ADMIN;

  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');

  // File ticket modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [category, setCategory] = useState<TicketCategory>(TicketCategory.PORTAL);
  const [priority, setPriority] = useState<'Normal' | 'High'>('Normal');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  // Admin response editor state
  const [replyStatus, setReplyStatus] = useState<TicketStatus>(TicketStatus.IN_REVIEW);
  const [replyText, setReplyText] = useState('');

  const visibleTickets = useMemo(() => {
    if (!currentUser) return [];
    const scoped = isAdmin
      ? db.helpDeskTickets
      : db.helpDeskTickets.filter((t) => t.authorId === currentUser.id);
    return scoped
      .filter((t) => statusFilter === 'all' || t.status === statusFilter)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [currentUser, db.helpDeskTickets, isAdmin, statusFilter]);

  useEffect(() => {
    if (visibleTickets.length > 0 && !visibleTickets.some((t) => t.id === selectedTicketId)) {
      setSelectedTicketId(visibleTickets[0].id);
    } else if (visibleTickets.length === 0) {
      setSelectedTicketId('');
    }
  }, [selectedTicketId, visibleTickets]);

  const activeTicket: HelpDeskTicket | null =
    visibleTickets.find((t) => t.id === selectedTicketId) ?? null;

  useEffect(() => {
    if (activeTicket) {
      setReplyStatus(activeTicket.status);
      setReplyText(activeTicket.adminResponse ?? '');
    }
  }, [activeTicket]);

  if (!currentUser) return null;

  const counts = {
    all: isAdmin
      ? db.helpDeskTickets.length
      : db.helpDeskTickets.filter((t) => t.authorId === currentUser.id).length,
    open: (isAdmin
      ? db.helpDeskTickets
      : db.helpDeskTickets.filter((t) => t.authorId === currentUser.id)
    ).filter((t) => t.status === TicketStatus.OPEN).length,
    inReview: (isAdmin
      ? db.helpDeskTickets
      : db.helpDeskTickets.filter((t) => t.authorId === currentUser.id)
    ).filter((t) => t.status === TicketStatus.IN_REVIEW).length,
    resolved: (isAdmin
      ? db.helpDeskTickets
      : db.helpDeskTickets.filter((t) => t.authorId === currentUser.id)
    ).filter((t) => t.status === TicketStatus.RESOLVED).length,
  };

  const handleSubmitTicket = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    submitHelpDeskTicket({ category, priority, subject, description });
    setSubject('');
    setDescription('');
    setPriority('Normal');
    setCategory(TicketCategory.PORTAL);
    setComposerOpen(false);
    setStatusFilter('all');
  };

  const handleAdminUpdate = (e: FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    respondToHelpDeskTicket(activeTicket.id, replyStatus, replyText);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Help Desk</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            {isAdmin
              ? `Review and respond to academic queries and complaints submitted on ${activeCampus.name}.`
              : `File queries or complaints with ${activeCampus.name} administration and track status updates.`}
          </p>
        </div>
        {!isAdmin && (
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
            style={{ backgroundColor: activeCampus.accentColor }}
          >
            <Plus className="w-4 h-4" />
            <span>File Complaint / Query</span>
          </button>
        )}
      </div>

      {/* Status filter bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E7EC] pb-3">
        {(
          [
            { key: 'all', label: `All (${counts.all})` },
            { key: TicketStatus.OPEN, label: `Open (${counts.open})` },
            { key: TicketStatus.IN_REVIEW, label: `In Review (${counts.inReview})` },
            { key: TicketStatus.RESOLVED, label: `Resolved (${counts.resolved})` },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-[#EFF4F9] text-[#111827]'
                  : 'text-[#4B5563] hover:bg-[#FFFFFF]'
              }`}
              style={active ? { color: activeCampus.accentColor } : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Master-detail layout */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Ticket list */}
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          {visibleTickets.length === 0 ? (
            <div className="p-8 text-center">
              <LifeBuoy className="w-7 h-7 text-[#9CA3AF] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#111827]">No tickets found</p>
              <p className="text-xs text-[#6B7280] mt-1">
                {isAdmin
                  ? 'No complaints or queries match this filter on this campus.'
                  : 'Use "File Complaint / Query" to submit an issue to administration.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#F2F4F7]">
              {visibleTickets.map((ticket) => {
                const selected = ticket.id === activeTicket?.id;
                return (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTicketId(ticket.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        selected ? 'bg-[#EFF4F9]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#111827]">
                          {ticket.ticketNumber}
                        </span>
                        <span className={`font-semibold ${STATUS_COLOR[ticket.status]}`}>
                          {ticket.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[#111827] line-clamp-1">
                        {ticket.subject}
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280] truncate">
                        {ticket.category} · {ticket.priority}
                        {isAdmin ? ` · ${ticket.authorName}` : ''}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Ticket detail */}
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl p-6">
          {!activeTicket ? (
            <p className="text-sm text-[#6B7280]">Select a ticket to view its details.</p>
          ) : (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#F2F4F7]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#4B5563]">
                    {activeTicket.ticketNumber} · {activeTicket.category} · {activeTicket.priority}{' '}
                    Priority
                  </span>
                  <span className={`text-xs font-semibold ${STATUS_COLOR[activeTicket.status]}`}>
                    {activeTicket.status}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-[#111827]">{activeTicket.subject}</h3>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Filed by <span className="font-medium text-[#374151]">{activeTicket.authorName}</span>{' '}
                  (<span className="font-mono">{activeTicket.authorIdentifier}</span>,{' '}
                  {activeTicket.authorRole}) · {formatDateTime(activeTicket.createdAt)}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#6B7280] mb-1.5">Description</h4>
                <p className="text-sm text-[#1F2937] leading-relaxed whitespace-pre-wrap">
                  {activeTicket.description}
                </p>
              </div>

              {activeTicket.adminResponse && !isAdmin && (
                <div className="pt-4 border-t border-[#F2F4F7]">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] mb-1.5">
                    <span className="font-semibold text-[#111827]">
                      Administration Response ({activeTicket.respondedBy ?? 'Admin'})
                    </span>
                    {activeTicket.respondedAt && (
                      <span className="font-mono tabular-nums">
                        {formatDateTime(activeTicket.respondedAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#1F2937] leading-relaxed whitespace-pre-wrap bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg p-3.5">
                    {activeTicket.adminResponse}
                  </p>
                </div>
              )}

              {!activeTicket.adminResponse && !isAdmin && (
                <div className="pt-4 border-t border-[#F2F4F7] text-xs text-[#6B7280]">
                  Waiting for response from {activeCampus.name} administration.
                </div>
              )}

              {isAdmin && (
                <form
                  onSubmit={handleAdminUpdate}
                  className="pt-4 border-t border-[#F2F4F7] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="text-xs font-semibold text-[#111827]">
                      Update Ticket & Response
                    </h4>
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value as TicketStatus)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write an official response to the student or instructor..."
                    className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-lg text-[#111827]"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#6B7280]">
                      Changes are recorded in the campus Audit Log.
                    </span>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                      style={{ backgroundColor: activeCampus.accentColor }}
                    >
                      Save Update
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      </div>

      {/* File Ticket modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4">
          <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111827]">
                File Complaint / Query
              </h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F7F8FA] cursor-pointer"
                aria-label="Close help desk form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitTicket} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TicketCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'Normal' | 'High')}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of your issue"
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg text-[#111827]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide details such as course code, date, or room number."
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg text-[#111827]"
                  required
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-xs font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: activeCampus.accentColor }}
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

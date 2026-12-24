import { ArrowRight } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { AppView, UserRole } from '../../types/uniconnect';
import { formatDateTime } from '../../utils/academic';

export function AdminDashboard({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const { db, universityName, campuses, activeCampus, currentUser, isOffline, pendingSync } =
    useUniConnect();

  if (!currentUser) return null;

  const studentCount = db.users.filter((u) => u.role === UserRole.STUDENT).length;
  const instructorCount = db.users.filter((u) => u.role === UserRole.INSTRUCTOR).length;
  const activeUsers = db.users.filter((u) => u.active).length;
  const enabledModules = db.modules.filter((m) => m.enabled).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B7280]">
            {currentUser.title} · {universityName} · {activeCampus.name} ·{' '}
            <span className="font-mono">{currentUser.identifier}</span>
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Administration Console
          </h2>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onNavigate('campuses')}
            className="px-4 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-[#111827] text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Campuses ({campuses.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('announcements')}
            className="px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: activeCampus.accentColor }}
          >
            Send Notice
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Students Enrolled</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {studentCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {activeUsers} of {db.users.length} accounts active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('manage-courses')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Courses & Sections</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {db.courses.length}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280] tabular-nums">
            {instructorCount} assigned instructors
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('modules')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Active Modules</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {enabledModules}/{db.modules.length}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280]">
            Controlled live for all roles
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('audit')}
          className="text-left p-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#6B7280]">Audit Events</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827] tabular-nums">
            {db.auditLogs.length}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7280]">
            {isOffline ? `Offline · ${pendingSync.length} queued` : 'Server connected'}
          </p>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Recent audit trail */}
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#111827]">Recent Audit Trail</h3>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
            >
              <span>Full log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ul className="divide-y divide-[#E4E7EC]">
            {db.auditLogs.slice(0, 6).map((log) => (
              <li key={log.id} className="px-6 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
                  <span>
                    <strong className="font-medium text-[#111827]">{log.action}</strong> ·{' '}
                    {log.actorName} ({log.actorRole})
                  </span>
                  <span className="font-mono tabular-nums">{formatDateTime(log.timestamp)}</span>
                </div>
                <p className="mt-1 text-xs text-[#4B5563]">
                  {log.target} — {log.details}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Enabled modules overview */}
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#111827]">Module Status</h3>
            <button
              type="button"
              onClick={() => onNavigate('modules')}
              className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
            >
              Configure
            </button>
          </div>
          <ul className="divide-y divide-[#E4E7EC]">
            {db.modules.map((mod) => (
              <li key={mod.key} className="px-6 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#111827]">{mod.label}</p>
                  <p className="text-xs text-[#6B7280] truncate">{mod.description}</p>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    mod.enabled ? 'text-[#15803D]' : 'text-[#6B7280]'
                  }`}
                >
                  {mod.enabled ? 'Enabled' : 'Disabled'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { UserRole } from '../../types/uniconnect';
import { downloadCsv, formatDateTime } from '../../utils/academic';

export function AdminAuditLog() {
  const { db } = useUniConnect();
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [query, setQuery] = useState('');

  const filtered = db.auditLogs
    .filter((entry) => roleFilter === 'all' || entry.actorRole === roleFilter)
    .filter((entry) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });

  const handleExport = () => {
    downloadCsv(
      `uniconnect_${db.campus.shortName.toLowerCase()}_audit_log.csv`,
      ['Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Details'],
      filtered.map((e) => [e.timestamp, e.actorName, e.actorRole, e.action, e.target, e.details])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Audit Logs</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Immutable trail of mark edits, attendance updates, publications, and configuration changes.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-lg w-fit">
          {[
            { id: 'all' as const, label: 'All Roles' },
            { id: UserRole.STUDENT, label: 'Student' },
            { id: UserRole.INSTRUCTOR, label: 'Instructor' },
            { id: UserRole.ADMIN, label: 'Admin' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                roleFilter === tab.id
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter actions, actors, courses..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>
      </div>

      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-6 py-3">Target & Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-[#4B5563] whitespace-nowrap">
                    {formatDateTime(entry.timestamp)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <p className="text-sm font-medium text-[#111827]">{entry.actorName}</p>
                    <p className="text-xs capitalize text-[#6B7280]">{entry.actorRole}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-[#1E3A5F] whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="px-6 py-3.5">
                    <p className="text-xs font-medium text-[#111827]">{entry.target}</p>
                    <p className="text-xs text-[#4B5563] mt-0.5">{entry.details}</p>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-sm text-[#6B7280]">
                    No audit records match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

import { FormEvent, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { UserRole } from '../../types/uniconnect';

export function AdminUsers() {
  const { db, currentUser, addUser, toggleUserActive } = useUniConnect();
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [department, setDepartment] = useState('Computer Science');
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = db.users
    .filter((u) => roleFilter === 'all' || u.role === roleFilter)
    .filter((u) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.identifier.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
      );
    });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = addUser({
      name,
      identifier,
      email: email || `${identifier.toLowerCase()}@${db.campus.domain}`,
      password: 'demo',
      role,
      department,
      program: role === UserRole.STUDENT ? `B.S. ${department}` : undefined,
      semester: role === UserRole.STUDENT ? 1 : undefined,
      title:
        role === UserRole.INSTRUCTOR
          ? 'Lecturer'
          : role === UserRole.ADMIN
            ? 'Registry Officer'
            : undefined,
    });
    if (!result.ok) {
      setFormError(result.error ?? 'Could not add user.');
      return;
    }
    setName('');
    setIdentifier('');
    setEmail('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Users & Roles</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Manage {db.campus.universityName} ({db.campus.name}) accounts. New accounts start with password{' '}
            <span className="font-mono text-[#111827]">demo</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-lg w-fit">
          {[
            { id: 'all' as const, label: 'All' },
            { id: UserRole.STUDENT, label: 'Students' },
            { id: UserRole.INSTRUCTOR, label: 'Instructors' },
            { id: UserRole.ADMIN, label: 'Admins' },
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

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or ID..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>
      </div>

      {/* Users table */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs font-medium text-[#6B7280]">
                <th className="px-6 py-3">User</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filtered.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#111827]">{u.name}</p>
                      <p className="text-xs text-[#6B7280]">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#374151] whitespace-nowrap">
                      {u.identifier}
                    </td>
                    <td className="px-4 py-3.5 capitalize text-xs text-[#374151]">{u.role}</td>
                    <td className="px-4 py-3.5 text-xs text-[#4B5563]">{u.department}</td>
                    <td
                      className={`px-4 py-3.5 text-xs font-medium ${
                        u.active ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {u.active ? 'Active' : 'Suspended'}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {isSelf ? (
                        <span className="text-xs text-[#98A2B3]">Current</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleUserActive(u.id)}
                          className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {u.active ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add User Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">Add University Account</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Usman Riaz"
                  className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Roll No / Staff ID
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="CS-2026-049"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF]"
                  >
                    <option value={UserRole.STUDENT}>Student</option>
                    <option value={UserRole.INSTRUCTOR}>Instructor</option>
                    <option value={UserRole.ADMIN}>Administrator</option>
                  </select>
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
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111827] mb-1.5">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@beaconfield.edu"
                    className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg"
                  />
                </div>
              </div>
              {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}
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
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

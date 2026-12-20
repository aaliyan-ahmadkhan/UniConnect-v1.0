import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Building2, Plus, ShieldCheck, WifiOff } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { UserRole } from '../types/uniconnect';
import { AddUniversityModal } from './AddUniversityModal';
import { BrandMark } from './BrandMark';

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const {
    universities,
    activeUniversity,
    selectUniversity,
    db,
    login,
    isOffline,
  } = useUniConnect();

  const [addUniOpen, setAddUniOpen] = useState(false);

  const sampleStudent = db.users.find((u) => u.role === UserRole.STUDENT);
  const sampleInstructor = db.users.find((u) => u.role === UserRole.INSTRUCTOR);
  const sampleAdmin = db.users.find((u) => u.role === UserRole.ADMIN);

  const quickAccounts = [
    sampleStudent && {
      role: UserRole.STUDENT,
      label: 'Student',
      name: sampleStudent.name,
      identifier: sampleStudent.identifier,
      detail: 'Marks, attendance, courses & contact teacher',
    },
    sampleInstructor && {
      role: UserRole.INSTRUCTOR,
      label: 'Instructor',
      name: sampleInstructor.name,
      identifier: sampleInstructor.identifier,
      detail: 'Attendance, marks, materials & student messages',
    },
    sampleAdmin && {
      role: UserRole.ADMIN,
      label: 'Administrator',
      name: sampleAdmin.name,
      identifier: sampleAdmin.identifier,
      detail: 'Users, courses, modules, universities & audits',
    },
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  const [identifier, setIdentifier] = useState(sampleStudent?.identifier ?? '');
  const [password, setPassword] = useState('demo');
  const [error, setError] = useState<string | null>(null);

  // Sync default roll number whenever switching universities
  useEffect(() => {
    const firstStu = db.users.find((u) => u.role === UserRole.STUDENT);
    setIdentifier(firstStu?.identifier ?? db.users[0]?.identifier ?? '');
    setPassword('demo');
    setError(null);
  }, [activeUniversity.id, db.users]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = login(identifier, password);
    if (!result.ok) {
      setError(result.error ?? 'Unable to sign in.');
      return;
    }
    onSuccess();
  };

  const quickLogin = (id: string) => {
    setIdentifier(id);
    setPassword('demo');
    setError(null);
    const result = login(id, 'demo');
    if (result.ok) onSuccess();
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      <div className="flex-1 grid lg:grid-cols-12 items-stretch">
        {/* Left editorial multi-university column */}
        <div
          className="lg:col-span-6 text-white px-8 py-12 lg:px-14 lg:py-16 flex flex-col justify-between transition-colors duration-300"
          style={{ backgroundColor: activeUniversity.accentColor }}
        >
          <div>
            <div className="flex items-center gap-3">
              <div className="bg-white/15 p-1.5 rounded-lg">
                <BrandMark size={30} color={activeUniversity.accentColor} />
              </div>
              <span className="font-display text-xl font-bold tracking-tight">UniConnect</span>
            </div>

            <div className="mt-14 lg:mt-20 max-w-lg">
              <p className="text-sm text-white/80">
                {activeUniversity.name} · {activeUniversity.term}
              </p>
              <h1 className="mt-3 text-[clamp(2rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-white">
                One platform built for every university.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-white/80 max-w-md">
                Choose your university, sign in with your roll number or staff ID, and open your role-specific workspace. Each university keeps its records strictly isolated on its own server endpoint.
              </p>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-white/15 grid sm:grid-cols-3 gap-6 max-w-xl">
            <div>
              <Building2 className="w-4 h-4 text-white/85 mb-2.5" />
              <p className="text-sm font-semibold text-white">Multi-university</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                {universities.length} universities registered. Add new campuses without changing code.
              </p>
            </div>
            <div>
              <WifiOff className="w-4 h-4 text-white/85 mb-2.5" />
              <p className="text-sm font-semibold text-white">Offline-first</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                Cached marks, attendance, and messages stay readable during outages.
              </p>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-white/85 mb-2.5" />
              <p className="text-sm font-semibold text-white">Isolated records</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                A user from one university can never see another university’s data.
              </p>
            </div>
          </div>
        </div>

        {/* Right sign-in panel */}
        <div className="lg:col-span-6 px-6 py-10 lg:px-14 lg:py-14 flex flex-col justify-center bg-[#FFFFFF]">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-6">
              <p className="text-xs font-medium text-[#6B7280]">
                UniConnect Testing Environment · {activeUniversity.campus}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
                Select university & sign in
              </h2>
            </div>

            {/* University selector + Add University button */}
            <div className="mb-6">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="uni-select"
                  className="text-sm font-medium text-[#111827]"
                >
                  University ({universities.length})
                </label>
                <button
                  type="button"
                  onClick={() => setAddUniOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap"
                  style={{ color: activeUniversity.accentColor }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add University</span>
                </button>
              </div>
              <select
                id="uni-select"
                value={activeUniversity.id}
                onChange={(e) => selectUniversity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-medium bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] focus:outline-none focus:border-[#1E3A5F]"
              >
                {universities.map((uni) => (
                  <option key={uni.id} value={uni.id}>
                    {uni.name} ({uni.shortName})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-[#6B7280] flex items-center gap-1.5 truncate">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {activeUniversity.connectorMode} ·{' '}
                  <span className="font-mono">{activeUniversity.domain}</span>
                </span>
              </p>
            </div>

            {isOffline && (
              <div className="mb-5 px-4 py-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]">
                Outage testing mode is active. Sign-in checks the cached directory.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  Roll Number or Staff ID
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter ID"
                  required
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>

              {error && (
                <p className="text-sm text-[#B91C1C]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-medium transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: activeUniversity.accentColor }}
              >
                <span>Sign In to {activeUniversity.shortName}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Direct 1-click test accounts for the selected university */}
            <div className="mt-8 pt-6 border-t border-[#E4E7EC]">
              <p className="text-xs font-medium text-[#6B7280] mb-3">
                Test accounts for {activeUniversity.name} (password:{' '}
                <span className="font-mono text-[#111827]">demo</span>)
              </p>
              <div className="divide-y divide-[#E4E7EC] border border-[#E4E7EC] rounded-lg overflow-hidden">
                {quickAccounts.map((acct) => (
                  <button
                    key={acct.identifier}
                    type="button"
                    onClick={() => quickLogin(acct.identifier)}
                    className="w-full text-left px-4 py-3 bg-[#FFFFFF] hover:bg-[#F7F8FA] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-[#111827]">{acct.label}</span>
                        <span className="text-[#98A2B3]" aria-hidden="true">·</span>
                        <span className="font-mono text-xs text-[#4B5563]">{acct.identifier}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B7280] truncate">
                        {acct.name} — {acct.detail}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <AddUniversityModal
        open={addUniOpen}
        onClose={() => setAddUniOpen(false)}
      />
    </div>
  );
}

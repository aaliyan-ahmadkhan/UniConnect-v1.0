import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Building2, ShieldCheck, WifiOff } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { UserRole } from '../types/uniconnect';
import { BrandMark } from './BrandMark';

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const {
    universityName,
    campuses,
    activeCampus,
    selectCampus,
    db,
    login,
    isOffline,
  } = useUniConnect();

  const sampleStudent = db.users.find((u) => u.role === UserRole.STUDENT);
  const sampleTeacher = db.users.find((u) => u.role === UserRole.INSTRUCTOR);
  const sampleAdmin = db.users.find((u) => u.role === UserRole.ADMIN);

  const quickAccounts = [
    sampleStudent && {
      role: UserRole.STUDENT,
      label: 'Student',
      name: sampleStudent.name,
      identifier: sampleStudent.identifier,
      detail: 'Marks, GPA, attendance, courses, schedule & help desk',
    },
    sampleTeacher && {
      role: UserRole.INSTRUCTOR,
      label: 'Teacher',
      name: sampleTeacher.name,
      identifier: sampleTeacher.identifier,
      detail: 'Roll call, marks, assignments, room booking & messages',
    },
    sampleAdmin && {
      role: UserRole.ADMIN,
      label: 'Administrator',
      name: sampleAdmin.name,
      identifier: sampleAdmin.identifier,
      detail: 'Campuses, users, modules, help desk & audit logs',
    },
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  const [identifier, setIdentifier] = useState(sampleStudent?.identifier ?? '');
  const [password, setPassword] = useState('demo');
  const [error, setError] = useState<string | null>(null);

  // Sync default roll number when switching between Main and City campuses
  useEffect(() => {
    const firstStu = db.users.find((u) => u.role === UserRole.STUDENT);
    setIdentifier(firstStu?.identifier ?? db.users[0]?.identifier ?? '');
    setPassword('demo');
    setError(null);
  }, [activeCampus.id, db.users]);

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
        {/* Left editorial presentation panel */}
        <div
          className="lg:col-span-6 text-white px-8 py-12 lg:px-14 lg:py-16 flex flex-col justify-between transition-colors duration-300"
          style={{ backgroundColor: activeCampus.accentColor }}
        >
          <div>
            <div className="flex items-center gap-3">
              <div className="bg-white/15 p-1.5 rounded-lg">
                <BrandMark size={30} color={activeCampus.accentColor} />
              </div>
              <span className="font-display text-xl font-bold tracking-tight">UniConnect</span>
            </div>

            <div className="mt-14 lg:mt-20 max-w-lg">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/75">
                {universityName} · {activeCampus.name}
              </p>
              <h1 className="mt-3 text-[clamp(2rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-white">
                Separate campuses. One connected university.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-white/80 max-w-md">
                A proposed academic portal that brings all campuses of a university together in one application—combining marks, attendance, courses, room scheduling, teacher messaging, and a help desk.
              </p>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-white/15 grid sm:grid-cols-3 gap-6 max-w-xl">
            <div>
              <Building2 className="w-4 h-4 text-white/85 mb-2.5" />
              <p className="text-sm font-semibold text-white">Multiple campuses</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                Main Campus and City Campus stay isolated inside one unified portal.
              </p>
            </div>
            <div>
              <WifiOff className="w-4 h-4 text-white/85 mb-2.5" />
              <p className="text-sm font-semibold text-white">Keeps working offline</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                Saved data stays visible and new entries sync automatically when internet returns.
              </p>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-white/85 mb-2.5" />
              <p className="text-sm font-semibold text-white">Tracked &amp; controlled</p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                Per-campus module switches and audit logs show who acted, when, and why.
              </p>
            </div>
          </div>
        </div>

        {/* Right sign-in panel */}
        <div className="lg:col-span-6 px-6 py-10 lg:px-14 lg:py-14 flex flex-col justify-center bg-[#FFFFFF]">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-6">
              <p className="text-xs font-medium text-[#6B7280]">
                {universityName} · Demo Application
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
                Select campus &amp; sign in
              </h2>
            </div>

            {/* Main Campus / City Campus selector */}
            <div className="mb-6">
              <p className="text-sm font-medium text-[#111827] mb-2">Campus</p>
              <div className="grid grid-cols-2 gap-2">
                {campuses.map((campus) => {
                  const selected = campus.id === activeCampus.id;
                  return (
                    <button
                      key={campus.id}
                      type="button"
                      onClick={() => selectCampus(campus.id)}
                      className={`px-4 py-3 rounded-lg text-left transition-colors cursor-pointer border ${
                        selected
                          ? 'text-white border-transparent'
                          : 'bg-[#F2F4F7] border-[#E4E7EC] text-[#111827] hover:bg-[#E5E7EB]'
                      }`}
                      style={selected ? { backgroundColor: campus.accentColor } : undefined}
                    >
                      <span className="block text-sm font-semibold leading-tight">
                        {campus.name}
                      </span>
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          selected ? 'text-white/80' : 'text-[#6B7280]'
                        }`}
                      >
                        {campus.id === 'main' ? 'Primary campus' : 'Second campus'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-[#6B7280] flex items-center gap-1.5 truncate">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {activeCampus.department} · {activeCampus.address}
                </span>
              </p>
            </div>

            {isOffline && (
              <div className="mb-5 px-4 py-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]">
                Outage testing mode is active. Sign-in checks the cached campus directory.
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
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#4A1F3D]"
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
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#4A1F3D]"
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
                style={{ backgroundColor: activeCampus.accentColor }}
              >
                <span>Sign In to {activeCampus.name}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick 1-click demo accounts for the selected campus */}
            <div className="mt-8 pt-6 border-t border-[#E4E7EC]">
              <p className="text-xs font-medium text-[#6B7280] mb-3">
                Demo accounts for {activeCampus.name} (password:{' '}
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
    </div>
  );
}

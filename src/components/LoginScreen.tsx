import { FormEvent, useState } from 'react';
import { ArrowRight, BookOpen, ShieldCheck, WifiOff } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { UserRole } from '../types/uniconnect';
import { BrandMark } from './BrandMark';

const DEMO_ACCOUNTS = [
  {
    role: UserRole.STUDENT,
    label: 'Student',
    name: 'Amina Tariq',
    identifier: 'CS-2026-041',
    detail: 'View marks, attendance & submit work',
  },
  {
    role: UserRole.INSTRUCTOR,
    label: 'Instructor',
    name: 'Dr. Kamran Siddiqui',
    identifier: 'FAC-CS-108',
    detail: 'Take attendance, enter marks & post notices',
  },
  {
    role: UserRole.ADMIN,
    label: 'Administrator',
    name: 'Nadia Farooq',
    identifier: 'ADM-001',
    detail: 'Manage users, courses, modules & audits',
  },
];

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const { db, login, isOffline } = useUniConnect();
  const [identifier, setIdentifier] = useState('CS-2026-041');
  const [password, setPassword] = useState('demo');
  const [error, setError] = useState<string | null>(null);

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
        {/* Left editorial university column */}
        <div className="lg:col-span-6 bg-[#1E3A5F] text-white px-8 py-12 lg:px-14 lg:py-16 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-1.5 rounded-lg">
                <BrandMark size={30} />
              </div>
              <span className="font-display text-xl font-bold tracking-tight">UniConnect</span>
            </div>

            <div className="mt-14 lg:mt-20 max-w-lg">
              <p className="text-sm text-white/75">
                {db.university.name} · {db.university.term}
              </p>
              <h1 className="mt-3 text-[clamp(2rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-white">
                One workspace for marks, classroom, and campus notices.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-white/80 max-w-md">
                Sign in with your university roll number or staff ID to open your role-specific portal. Built offline-first so key academic records stay accessible even during server outages.
              </p>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-white/15 grid sm:grid-cols-3 gap-6 max-w-xl">
            <div>
              <BookOpen className="w-4 h-4 text-white/80 mb-2.5" />
              <p className="text-sm font-semibold text-white">Unified portal</p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                Replaces separate mark portals, classroom sites, and chat groups.
              </p>
            </div>
            <div>
              <WifiOff className="w-4 h-4 text-white/80 mb-2.5" />
              <p className="text-sm font-semibold text-white">Offline-first</p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                Cached marks and attendance open anytime with sync-on-reconnect.
              </p>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-white/80 mb-2.5" />
              <p className="text-sm font-semibold text-white">Role-based access</p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                Separate views for students, instructors, and administrators.
              </p>
            </div>
          </div>
        </div>

        {/* Right sign-in panel */}
        <div className="lg:col-span-6 px-6 py-12 lg:px-14 lg:py-16 flex flex-col justify-center bg-[#FFFFFF]">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-8">
              <p className="text-xs font-medium text-[#6B7280]">
                {db.university.department} · Single-University Prototype
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                Enter your roll number or staff ID. All sample accounts use password{' '}
                <span className="font-mono text-[#111827] font-medium">demo</span>.
              </p>
            </div>

            {isOffline && (
              <div className="mb-6 px-4 py-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]">
                Server outage simulation is active. Sign-in verifies against the cached directory.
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
                  placeholder="e.g. CS-2026-041"
                  required
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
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
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
                />
              </div>

              {error && (
                <p className="text-sm text-[#B91C1C]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Direct 1-click role switcher for prototype demonstration */}
            <div className="mt-10 pt-8 border-t border-[#E4E7EC]">
              <p className="text-xs font-medium text-[#6B7280] mb-3">
                Quick prototype sign-in (one click)
              </p>
              <div className="divide-y divide-[#E4E7EC] border border-[#E4E7EC] rounded-lg overflow-hidden">
                {DEMO_ACCOUNTS.map((acct) => (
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

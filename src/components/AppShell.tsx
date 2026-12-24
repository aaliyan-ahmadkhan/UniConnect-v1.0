import { ReactNode, useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { AppView, ModuleKey, UserRole } from '../types/uniconnect';
import { formatDateTime } from '../utils/academic';
import { BrandMark } from './BrandMark';

interface NavItem {
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
  moduleKey?: ModuleKey;
  badge?: number;
}

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  children: ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.STUDENT]: 'Student',
  [UserRole.INSTRUCTOR]: 'Teacher',
  [UserRole.ADMIN]: 'Administrator',
};

export function AppShell({ activeView, onNavigate, children }: AppShellProps) {
  const {
    db,
    universityName,
    campuses,
    activeCampus,
    currentUser,
    isOffline,
    isSyncing,
    lastSyncedAt,
    pendingSync,
    readAnnouncementIds,
    unreadMessagesCount,
    openTicketsCount,
    toggleOffline,
    syncNow,
    logout,
    resetTestData,
    isModuleEnabled,
  } = useUniConnect();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) return null;

  const unreadCount = db.announcements.filter((a) => !readAnnouncementIds.includes(a.id)).length;

  const buildNavItems = (): NavItem[] => {
    if (currentUser.role === UserRole.STUDENT) {
      const items: NavItem[] = [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
        { id: 'marks', label: 'Marks & Results', icon: GraduationCap, moduleKey: ModuleKey.MARKS },
        { id: 'attendance', label: 'Attendance', icon: CalendarCheck, moduleKey: ModuleKey.ATTENDANCE },
        { id: 'courses', label: 'Courses & Work', icon: BookOpen, moduleKey: ModuleKey.COURSES },
        { id: 'schedule', label: 'Class Schedule', icon: CalendarDays, moduleKey: ModuleKey.SCHEDULE },
        {
          id: 'messages',
          label: 'Contact Teacher',
          icon: MessageSquare,
          moduleKey: ModuleKey.MESSAGES,
          badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
        },
        {
          id: 'announcements',
          label: 'Announcements',
          icon: Bell,
          moduleKey: ModuleKey.ANNOUNCEMENTS,
          badge: unreadCount > 0 ? unreadCount : undefined,
        },
        { id: 'helpdesk', label: 'Help Desk', icon: LifeBuoy, moduleKey: ModuleKey.HELPDESK },
      ];
      return items.filter((item) => !item.moduleKey || isModuleEnabled(item.moduleKey));
    }

    if (currentUser.role === UserRole.INSTRUCTOR) {
      const items: NavItem[] = [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
        { id: 'attendance', label: 'Take Attendance', icon: CalendarCheck, moduleKey: ModuleKey.ATTENDANCE },
        { id: 'marks', label: 'Enter Marks', icon: GraduationCap, moduleKey: ModuleKey.MARKS },
        { id: 'courses', label: 'Materials & Work', icon: BookOpen, moduleKey: ModuleKey.COURSES },
        { id: 'schedule', label: 'Class Schedule', icon: CalendarDays, moduleKey: ModuleKey.SCHEDULE },
        {
          id: 'messages',
          label: 'Student Messages',
          icon: MessageSquare,
          moduleKey: ModuleKey.MESSAGES,
          badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
        },
        { id: 'announcements', label: 'Announcements', icon: Bell, moduleKey: ModuleKey.ANNOUNCEMENTS },
        { id: 'helpdesk', label: 'Help Desk', icon: LifeBuoy, moduleKey: ModuleKey.HELPDESK },
      ];
      return items.filter((item) => !item.moduleKey || isModuleEnabled(item.moduleKey));
    }

    return [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      {
        id: 'campuses',
        label: 'Campuses',
        icon: Building2,
        badge: campuses.length,
      },
      { id: 'users', label: 'Users & Roles', icon: Users },
      { id: 'manage-courses', label: 'Courses & Sections', icon: BookOpen },
      { id: 'schedule', label: 'Class Schedule', icon: CalendarDays },
      { id: 'modules', label: 'Campus Modules', icon: SlidersHorizontal },
      { id: 'announcements', label: 'Announcements', icon: Bell },
      {
        id: 'helpdesk',
        label: 'Help Desk',
        icon: LifeBuoy,
        badge: openTicketsCount > 0 ? openTicketsCount : undefined,
      },
      { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
    ];
  };

  const navItems = buildNavItems();
  const activeItem = navItems.find((i) => i.id === activeView) ?? navItems[0];

  const handleSelectNav = (id: AppView) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E4E7EC]">
      {/* Brand header */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#E4E7EC] shrink-0">
        <button
          type="button"
          onClick={() => handleSelectNav('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer min-w-0"
        >
          <BrandMark size={30} color={activeCampus.accentColor} />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#111827] leading-tight truncate">
              {universityName}
            </div>
            <div className="text-xs text-[#6B7280] leading-tight truncate">
              {activeCampus.name} · UniConnect
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#6B7280] hover:bg-[#F2F4F7]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role navigation */}
      <nav className="flex-1 px-3 py-5 overflow-y-auto" aria-label="Primary navigation">
        <p className="px-3 mb-2 text-xs font-medium text-[#6B7280]">
          {ROLE_LABELS[currentUser.role]} Workspace
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#EFF4F9] text-[#111827]'
                      : 'text-[#4B5563] hover:bg-[#F7F8FA] hover:text-[#111827]'
                  }`}
                  style={active ? { color: activeCampus.accentColor } : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className="font-mono tabular-nums text-xs font-semibold"
                      style={{ color: activeCampus.accentColor }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Offline-first connection tester */}
        <div className="mt-8 px-3 pt-5 border-t border-[#E4E7EC]">
          <p className="text-xs font-medium text-[#6B7280] mb-2.5">
            Offline-First Connection
          </p>
          <button
            type="button"
            onClick={toggleOffline}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              isOffline
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7]'
                : 'bg-[#F7F8FA] border-[#E4E7EC] text-[#111827] hover:bg-[#EFF4F9]'
            }`}
          >
            <span className="flex items-center gap-2">
              {isOffline ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Wifi className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
              )}
              <span className="whitespace-nowrap">
                {isOffline ? 'Outage Active' : 'Server Online'}
              </span>
            </span>
            <span className="text-[11px] underline opacity-80 whitespace-nowrap">
              {isOffline ? 'Reconnect' : 'Test outage'}
            </span>
          </button>

          <div className="mt-2.5 text-xs text-[#6B7280] space-y-1">
            <p className="tabular-nums">Last updated: {formatDateTime(lastSyncedAt)}</p>
            {pendingSync.length > 0 && (
              <p className="text-[#92400E] font-medium tabular-nums">
                {pendingSync.length} pending offline change{pendingSync.length === 1 ? '' : 's'}
              </p>
            )}
          </div>
        </div>
      </nav>

      {/* Signed-in user & logout */}
      <div className="p-4 border-t border-[#E4E7EC] shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#111827] truncate">{currentUser.name}</p>
            <p className="text-xs font-mono text-[#6B7280] truncate">{currentUser.identifier}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out and switch campus or role"
            className="p-2 rounded-lg text-[#4B5563] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors cursor-pointer shrink-0"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={resetTestData}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs text-[#6B7280] hover:text-[#111827] hover:bg-[#F7F8FA] rounded-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset test data</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF] border-b border-[#E4E7EC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#4B5563] hover:bg-[#F7F8FA]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#6B7280] whitespace-nowrap shrink-0">
                {activeCampus.name} · {ROLE_LABELS[currentUser.role]}
              </span>
              <span className="hidden sm:inline text-[#D0D5DD]" aria-hidden="true">/</span>
              <h1 className="font-display text-base font-bold text-[#111827] truncate">
                {activeItem?.label ?? 'Overview'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={syncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : 'Sync'}</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-medium transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: activeCampus.accentColor }}
            >
              <span>Switch / Sign Out</span>
            </button>
          </div>
        </header>

        {/* Offline banner */}
        {isOffline && (
          <div className="bg-[#FFFBEB] border-b border-[#FDE68A] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E]">
            <div className="flex items-center gap-2">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>
                <strong>{activeCampus.name} server unreachable.</strong> Showing saved offline records · Last updated{' '}
                <span className="font-mono tabular-nums">{formatDateTime(lastSyncedAt)}</span>.
                {pendingSync.length > 0 &&
                  ` ${pendingSync.length} local change${pendingSync.length === 1 ? '' : 's'} queued.`}
              </span>
            </div>
            <button
              type="button"
              onClick={toggleOffline}
              className="font-semibold underline hover:text-[#78350F] cursor-pointer whitespace-nowrap"
            >
              Restore server connection
            </button>
          </div>
        )}

        {/* Active workspace */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </main>

        {/* Quiet footer note */}
        <footer className="border-t border-[#E4E7EC] px-4 sm:px-6 lg:px-8 py-4 text-xs text-[#6B7280] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            UniConnect Demo Portal · {universityName} · {activeCampus.name}
          </span>
          <span>Offline-first local cache active</span>
        </footer>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { LoginScreen } from './components/LoginScreen';
import { ToastStack } from './components/ToastStack';
import { AdminAuditLog } from './components/admin/AdminAuditLog';
import { AdminCampuses } from './components/admin/AdminCampuses';
import { AdminCourses } from './components/admin/AdminCourses';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminModules } from './components/admin/AdminModules';
import { AdminUsers } from './components/admin/AdminUsers';
import { InstructorAttendance } from './components/instructor/InstructorAttendance';
import { InstructorCourses } from './components/instructor/InstructorCourses';
import { InstructorDashboard } from './components/instructor/InstructorDashboard';
import { InstructorMarks } from './components/instructor/InstructorMarks';
import { AnnouncementsView } from './components/shared/AnnouncementsView';
import { ContactTeacherView } from './components/shared/ContactTeacherView';
import { HelpDeskView } from './components/shared/HelpDeskView';
import { ScheduleView } from './components/shared/ScheduleView';
import { StudentAttendance } from './components/student/StudentAttendance';
import { StudentCourses } from './components/student/StudentCourses';
import { StudentDashboard } from './components/student/StudentDashboard';
import { StudentMarks } from './components/student/StudentMarks';
import { UniConnectProvider, useUniConnect } from './context/UniConnectContext';
import { AppView, ModuleKey, UserRole } from './types/uniconnect';

function WorkspaceRouter() {
  const { currentUser, isModuleEnabled } = useUniConnect();
  const [activeView, setActiveView] = useState<AppView>('dashboard');

  // Reset to dashboard when switching users or campuses
  useEffect(() => {
    setActiveView('dashboard');
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser || currentUser.role === UserRole.ADMIN) return;
    if (activeView === 'marks' && !isModuleEnabled(ModuleKey.MARKS)) setActiveView('dashboard');
    if (activeView === 'attendance' && !isModuleEnabled(ModuleKey.ATTENDANCE)) {
      setActiveView('dashboard');
    }
    if (activeView === 'courses' && !isModuleEnabled(ModuleKey.COURSES)) setActiveView('dashboard');
    if (activeView === 'messages' && !isModuleEnabled(ModuleKey.MESSAGES)) {
      setActiveView('dashboard');
    }
    if (activeView === 'announcements' && !isModuleEnabled(ModuleKey.ANNOUNCEMENTS)) {
      setActiveView('dashboard');
    }
    if (activeView === 'schedule' && !isModuleEnabled(ModuleKey.SCHEDULE)) {
      setActiveView('dashboard');
    }
    if (activeView === 'helpdesk' && !isModuleEnabled(ModuleKey.HELPDESK)) {
      setActiveView('dashboard');
    }
  }, [activeView, currentUser, isModuleEnabled]);

  if (!currentUser) {
    return (
      <>
        <LoginScreen onSuccess={() => setActiveView('dashboard')} />
        <ToastStack />
      </>
    );
  }

  const renderView = () => {
    if (currentUser.role === UserRole.STUDENT) {
      switch (activeView) {
        case 'marks':
          return <StudentMarks />;
        case 'attendance':
          return <StudentAttendance />;
        case 'courses':
          return <StudentCourses />;
        case 'schedule':
          return <ScheduleView />;
        case 'messages':
          return <ContactTeacherView />;
        case 'helpdesk':
          return <HelpDeskView />;
        case 'announcements':
          return <AnnouncementsView />;
        default:
          return <StudentDashboard onNavigate={setActiveView} />;
      }
    }

    if (currentUser.role === UserRole.INSTRUCTOR) {
      switch (activeView) {
        case 'marks':
          return <InstructorMarks />;
        case 'attendance':
          return <InstructorAttendance />;
        case 'courses':
          return <InstructorCourses />;
        case 'schedule':
          return <ScheduleView />;
        case 'messages':
          return <ContactTeacherView />;
        case 'helpdesk':
          return <HelpDeskView />;
        case 'announcements':
          return <AnnouncementsView />;
        default:
          return <InstructorDashboard onNavigate={setActiveView} />;
      }
    }

    switch (activeView) {
      case 'campuses':
        return <AdminCampuses />;
      case 'users':
        return <AdminUsers />;
      case 'manage-courses':
        return <AdminCourses />;
      case 'schedule':
        return <ScheduleView />;
      case 'modules':
        return <AdminModules />;
      case 'announcements':
        return <AnnouncementsView />;
      case 'helpdesk':
        return <HelpDeskView />;
      case 'audit':
        return <AdminAuditLog />;
      default:
        return <AdminDashboard onNavigate={setActiveView} />;
    }
  };

  return (
    <>
      <AppShell activeView={activeView} onNavigate={setActiveView}>
        {renderView()}
      </AppShell>
      <ToastStack />
    </>
  );
}

export default function App() {
  return (
    <UniConnectProvider>
      <WorkspaceRouter />
    </UniConnectProvider>
  );
}

import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useTrackerData } from './hooks/useTrackerData';
import { supabase } from './lib/supabase';
import type { Achievement } from './types/database';
import { AppShell } from './components/layout/AppShell';
import { CelebrationModal } from './components/ui/CelebrationModal';
import { LoginPage } from './pages/LoginPage';

const StudentDashboard = lazy(() =>
  import('./pages/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const ProfessorDashboard = lazy(() =>
  import('./pages/ProfessorDashboard').then((m) => ({ default: m.ProfessorDashboard }))
);
const SyllabusPage = lazy(() =>
  import('./pages/SyllabusPage').then((m) => ({ default: m.SyllabusPage }))
);
const SessionDetailPage = lazy(() =>
  import('./pages/SessionDetailPage').then((m) => ({ default: m.SessionDetailPage }))
);
const PracticalsPage = lazy(() =>
  import('./pages/PracticalsPage').then((m) => ({ default: m.PracticalsPage }))
);
const DailyLogPage = lazy(() =>
  import('./pages/DailyLogPage').then((m) => ({ default: m.DailyLogPage }))
);
const WeeklyMemoriesPage = lazy(() =>
  import('./pages/WeeklyMemoriesPage').then((m) => ({ default: m.WeeklyMemoriesPage }))
);
const ConservatoryPage = lazy(() =>
  import('./pages/ConservatoryPage').then((m) => ({ default: m.ConservatoryPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const TasksPage = lazy(() =>
  import('./pages/TasksPage').then((m) => ({ default: m.TasksPage }))
);
const FeedbackPage = lazy(() =>
  import('./pages/FeedbackPage').then((m) => ({ default: m.FeedbackPage }))
);
const ProfileSettingsPage = lazy(() =>
  import('./pages/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage }))
);

function AuthenticatedApp() {
  const { role } = useAuth();
  const { data, loading, error, refresh } = useTrackerData();
  const [manualCelebration, setManualCelebration] = useState<Achievement | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14100D] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            Opening Academic Journal...
          </p>
          <p className="text-xs text-[#D5C9B4]">
            Loading verified syllabus, practical records, and private evidence metadata.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#14100D] flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-2xl bg-[#3F1F22] border border-[#D49A9A] text-[#F6C8CA] space-y-3">
          <h2 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">Unable to Load Tracker</h2>
          <p className="text-sm">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="px-4 py-2 rounded-xl bg-[#1C3329] border border-[#C9A45C]/60 text-[#F5EFE4] text-xs font-medium"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const uncelebrated =
    role === 'student'
      ? data.achievements.find((a) => a.celebrated_at === null) ?? null
      : null;

  const activeCelebration = manualCelebration ?? uncelebrated;

  const handleAcknowledgeCelebration = async (achievementId: string) => {
    setManualCelebration(null);
    if (supabase && role === 'student' && uncelebrated?.id === achievementId) {
      await supabase
        .from('achievements')
        .update({ celebrated_at: new Date().toISOString() })
        .eq('id', achievementId);
      await refresh();
    }
  };

  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="p-8 text-center font-serif-academic text-xl text-[#D5C9B4]">
            Loading section...
          </div>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              role === 'professor' ? (
                <ProfessorDashboard data={data} />
              ) : (
                <StudentDashboard data={data} />
              )
            }
          />
          <Route path="/syllabus" element={<SyllabusPage data={data} />} />
          <Route
            path="/sessions/:sessionNumber"
            element={<SessionDetailPage data={data} onRefresh={refresh} />}
          />
          <Route
            path="/practicals"
            element={<PracticalsPage data={data} onRefresh={refresh} />}
          />
          <Route path="/logs" element={<DailyLogPage data={data} onRefresh={refresh} />} />
          <Route path="/tasks" element={<TasksPage data={data} onRefresh={refresh} />} />
          <Route path="/feedback" element={<FeedbackPage data={data} onRefresh={refresh} />} />
          <Route
            path="/memories"
            element={<WeeklyMemoriesPage data={data} onRefresh={refresh} />}
          />
          {role === 'student' && (
            <Route
              path="/conservatory"
              element={
                <ConservatoryPage
                  data={data}
                  onRefresh={refresh}
                  onReplayCelebration={(ach) => setManualCelebration(ach)}
                />
              }
            />
          )}
          <Route path="/analytics" element={<AnalyticsPage data={data} />} />
          <Route
            path="/profile"
            element={<ProfileSettingsPage data={data} onRefresh={refresh} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <CelebrationModal
        achievement={activeCelebration}
        onAcknowledge={handleAcknowledgeCelebration}
      />
    </AppShell>
  );
}

function AppRouter() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14100D] flex items-center justify-center p-6">
        <p className="font-serif-academic text-2xl text-[#F5EFE4]">
          Verifying academic session...
        </p>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={profile ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/*"
        element={profile ? <AuthenticatedApp /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

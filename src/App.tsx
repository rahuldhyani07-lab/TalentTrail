import { useEffect, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { CandidateProfileView } from './components/CandidateProfileView';
import { CandidatesView } from './components/CandidatesView';
import { HomeLaunchpad } from './components/HomeLaunchpad';
import { InterviewsView } from './components/InterviewsView';
import { LayoutShell } from './components/LayoutShell';
import { PipelineKanbanView } from './components/PipelineKanbanView';
import { ReportsView } from './components/ReportsView';
import { RequisitionsView } from './components/RequisitionsView';
import { TestCasesView } from './components/TestCasesView';
import { ToastContainer } from './components/ToastContainer';
import { useAtsStore } from './store/useAtsStore';
import { NavSection } from './types/ats';

const THEME_STORAGE_KEY = 'talenttrail_theme';

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export default function App() {
  const {
    user,
    authLoading,
    dataLoading,
    fatalError,
    requisitions,
    candidates,
    interviews,
    interviewers,
    toasts,
    dismissToast,
    signInWithGoogle,
    signOutUser,
    saveRequisition,
    toggleRequisitionStatus,
    addCandidate,
    moveCandidateStage,
    scheduleInterview,
    recordInterviewFeedback,
    resetDemoData,
  } = useAtsStore();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadInitialTheme());
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );

  // Sync `.dark` class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Surface any async Firestore permission/connection failure to ErrorBoundary
  if (fatalError) {
    throw fatalError;
  }

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6F7] text-sm font-medium text-[#556B82] dark:bg-[#0E151D] dark:text-slate-300">
        Checking authentication...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        onSignIn={signInWithGoogle}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  const handleNavigate = (nav: NavSection) => {
    setSelectedCandidateId(null);
    setActiveNav(nav);
  };

  const handleSelectCandidate = (candidateId: string) => {
    setSelectedCandidateId(candidateId);
    setActiveNav('candidates');
  };

  const selectedCandidate = selectedCandidateId
    ? candidates.find((c) => c.id === selectedCandidateId)
    : undefined;

  const selectedRequisition = selectedCandidate
    ? requisitions.find((r) => r.id === selectedCandidate.requisitionId)
    : undefined;

  return (
    <>
      <LayoutShell
        activeNav={activeNav}
        onNavigate={handleNavigate}
        onResetDemo={() => {
          setSelectedCandidateId(null);
          void resetDemoData();
        }}
        user={user}
        onSignOut={() => {
          setSelectedCandidateId(null);
          void signOutUser();
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        {dataLoading ? (
          <div className="space-y-5">
            <div className="h-8 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-32 animate-pulse rounded-lg border border-[#D9E0E6] bg-white dark:border-slate-800 dark:bg-[#16202A]"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-lg border border-[#D9E0E6] bg-white dark:border-slate-800 dark:bg-[#16202A]" />
          </div>
        ) : (
          <>
            {activeNav === 'home' && (
              <HomeLaunchpad
                requisitions={requisitions}
                candidates={candidates}
                interviews={interviews}
                interviewers={interviewers}
                onNavigate={handleNavigate}
                onSelectCandidate={handleSelectCandidate}
              />
            )}

            {activeNav === 'requisitions' && (
              <RequisitionsView
                requisitions={requisitions}
                candidates={candidates}
                onSaveRequisition={saveRequisition}
                onToggleStatus={toggleRequisitionStatus}
              />
            )}

            {activeNav === 'candidates' &&
              (selectedCandidate ? (
                <CandidateProfileView
                  candidate={selectedCandidate}
                  requisition={selectedRequisition}
                  interviews={interviews}
                  interviewers={interviewers}
                  onBack={() => setSelectedCandidateId(null)}
                  onMoveStage={moveCandidateStage}
                  onGoToInterviews={() => handleNavigate('interviews')}
                />
              ) : (
                <CandidatesView
                  candidates={candidates}
                  requisitions={requisitions}
                  onAddCandidate={addCandidate}
                  onSelectCandidate={handleSelectCandidate}
                />
              ))}

            {activeNav === 'pipeline' && (
              <PipelineKanbanView
                candidates={candidates}
                requisitions={requisitions}
                onMoveStage={moveCandidateStage}
                onSelectCandidate={handleSelectCandidate}
              />
            )}

            {activeNav === 'interviews' && (
              <InterviewsView
                candidates={candidates}
                requisitions={requisitions}
                interviews={interviews}
                interviewers={interviewers}
                onScheduleInterview={scheduleInterview}
                onRecordFeedback={recordInterviewFeedback}
                onSelectCandidate={handleSelectCandidate}
              />
            )}

            {activeNav === 'reports' && (
              <ReportsView candidates={candidates} requisitions={requisitions} />
            )}

            {activeNav === 'tests' && (
              <TestCasesView candidates={candidates} interviews={interviews} />
            )}
          </>
        )}
      </LayoutShell>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

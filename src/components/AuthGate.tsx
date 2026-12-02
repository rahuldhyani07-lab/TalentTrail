import { useState } from 'react';
import { AlertCircle, Moon, Sun } from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function AuthGate({ onSignIn, theme, onToggleTheme }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google Sign-In failed. Please try again.';
      setAuthError(msg);
      setSigningIn(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F7] text-[#1D2D3E] dark:bg-[#0E151D] dark:text-slate-100">
      {/* Top Shell Bar */}
      <header className="flex h-14 items-center justify-between bg-[#22303E] px-6 text-white shadow-sm dark:bg-[#0B1219] dark:border-b dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#0A6ED1] text-sm font-bold text-white">
            TT
          </span>
          <span className="text-base font-bold tracking-tight">TalentTrail</span>
          <span aria-hidden="true" className="hidden h-4 w-px bg-white/20 sm:inline-block" />
          <span className="hidden text-xs font-medium text-slate-300 sm:inline-block">
            Orane Talent Acquisition
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </header>

      {/* Sign-In Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <section className="w-full max-w-md rounded-lg border border-[#D9E0E6] bg-white p-8 shadow-sm dark:border-slate-700/80 dark:bg-[#16202A]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0A6ED1] text-base font-bold text-white">
              TT
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
                Sign in to TalentTrail
              </h1>
              <p className="text-xs text-[#556B82] dark:text-slate-400">
                Orane Recruitment Workspace
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#556B82] dark:text-slate-300">
            Authenticate with your Google account to access your cloud-persisted Firestore recruiting workspace with synthetic requisitions, candidates, Kanban pipeline, and analytics.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-md border border-[#DC2626] bg-red-50 px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-red-500/60 dark:bg-red-950/50 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626] dark:text-red-400" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={signingIn}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-md bg-[#0A6ED1] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#085CAF] disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <p className="mt-4 text-center text-xs text-[#556B82] dark:text-slate-400">
            Your workspace is automatically initialized with synthetic demo data upon first login.
          </p>
        </section>
      </main>

      <footer className="border-t border-[#D9E0E6] bg-white px-4 py-3 text-center text-xs text-[#556B82] dark:border-slate-800 dark:bg-[#16202A] dark:text-slate-400">
        Simulated prototype for academic purposes. Synthetic data. Not affiliated with SAP.
      </footer>
    </div>
  );
}

import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  BarChart3,
  Briefcase,
  CalendarClock,
  FlaskConical,
  Home,
  Kanban,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavSection } from '../types/ats';

interface LayoutShellProps {
  activeNav: NavSection;
  onNavigate: (nav: NavSection) => void;
  onResetDemo: () => void;
  user: User;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'qa';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home, group: 'main' },
  { id: 'requisitions', label: 'Requisitions', icon: Briefcase, group: 'main' },
  { id: 'candidates', label: 'Candidates', icon: Users, group: 'main' },
  { id: 'pipeline', label: 'Pipeline', icon: Kanban, group: 'main' },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock, group: 'main' },
  { id: 'reports', label: 'Reports', icon: BarChart3, group: 'main' },
  { id: 'tests', label: 'Test Cases', icon: FlaskConical, group: 'qa' },
];

export function LayoutShell({
  activeNav,
  onNavigate,
  onResetDemo,
  user,
  onSignOut,
  theme,
  onToggleTheme,
  children,
}: LayoutShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const handleNavClick = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const displayName = user.displayName || user.email || 'Orane Recruiter';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'OR';

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F7] text-[#1D2D3E] dark:bg-[#0E151D] dark:text-slate-100">
      {/* Dark SAP Fiori Shell Bar */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 bg-[#22303E] px-4 text-white shadow-sm dark:border-b dark:border-slate-800 dark:bg-[#0B1219] sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-200 hover:bg-white/10 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[#0A6ED1] text-sm font-bold tracking-tight text-white">
              TT
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              TalentTrail
            </span>
          </button>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-white/20 sm:inline-block"
          />
          <span className="hidden text-xs font-medium text-slate-300 whitespace-nowrap sm:inline-block">
            Orane Talent Acquisition
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset demo data</span>
            <span className="sm:hidden">Reset</span>
          </button>

          <div className="flex items-center gap-2.5 pl-1">
            {user.photoURL && !avatarFailed ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-8 w-8 rounded-full object-cover ring-1 ring-white/30"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0A6ED1] text-xs font-semibold text-white ring-1 ring-white/30"
              >
                {initials}
              </div>
            )}
            <div className="hidden text-right md:block">
              <p className="max-w-[140px] truncate text-xs font-semibold leading-tight text-white">
                {displayName}
              </p>
              <p className="max-w-[140px] truncate text-[11px] leading-tight text-slate-300">
                {user.email || 'Orane Recruitment'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-transparent px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 hover:text-white whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="no-print fixed inset-0 z-20 bg-black/50 lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* Left Sidebar Navigation */}
        <aside
          aria-label="Primary Navigation"
          className={`no-print fixed inset-y-0 left-0 top-14 z-20 flex w-60 shrink-0 flex-col justify-between border-r border-[#D9E0E6] bg-white transition-transform duration-150 dark:border-slate-800 dark:bg-[#16202A] lg:static lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <nav className="flex flex-col gap-1 p-3">
            {NAV_ITEMS.filter((i) => i.group === 'main').map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EBF5FF] font-semibold text-[#0A6ED1] dark:bg-blue-950/60 dark:text-blue-400'
                      : 'text-[#1D2D3E] hover:bg-[#F5F6F7] dark:text-slate-200 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-[#0A6ED1] dark:text-blue-400'
                        : 'text-[#556B82] dark:text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="my-2 border-t border-[#D9E0E6] dark:border-slate-800" />

            {NAV_ITEMS.filter((i) => i.group === 'qa').map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EBF5FF] font-semibold text-[#0A6ED1] dark:bg-blue-950/60 dark:text-blue-400'
                      : 'text-[#1D2D3E] hover:bg-[#F5F6F7] dark:text-slate-200 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-[#0A6ED1] dark:text-blue-400'
                        : 'text-[#556B82] dark:text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-[#D9E0E6] p-4 text-xs text-[#556B82] dark:border-slate-800 dark:text-slate-400">
            <p className="font-medium text-[#1D2D3E] dark:text-slate-200">
              Orane Workspace
            </p>
            <p className="mt-0.5">Cloud-synced via Firebase Firestore.</p>
          </div>
        </aside>

        {/* Main Content Area + Mandatory Footer on Every Screen */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="print-full-width flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1360px]">{children}</div>
          </main>

          <footer className="border-t border-[#D9E0E6] bg-white px-4 py-3 text-center text-xs text-[#556B82] dark:border-slate-800 dark:bg-[#16202A] dark:text-slate-400 sm:px-6">
            Simulated prototype for academic purposes. Synthetic data. Not affiliated with SAP.
          </footer>
        </div>
      </div>
    </div>
  );
}

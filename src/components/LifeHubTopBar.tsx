import { Eye, EyeOff, Lock, Moon, Sun, Wallet } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { LifeAspect } from '../types/finance';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const LIFE_ASPECT_TABS: {
  id: LifeAspect;
  label: string;
  phaseLabel: string;
}[] = [
  { id: 'overview', label: 'Overview', phaseLabel: 'Hub' },
  { id: 'tasks', label: 'To-Do', phaseLabel: 'Tasks' },
  { id: 'finance', label: 'Finance', phaseLabel: 'Meridian · Live' },
  { id: 'health', label: 'Health', phaseLabel: 'Vitality' },
  { id: 'nutrition', label: 'Nutrition', phaseLabel: 'Fuel' },
  { id: 'fitness', label: 'Fitness', phaseLabel: 'Training' },
  { id: 'learning', label: 'Learning', phaseLabel: 'Growth' },
  { id: 'habits', label: 'Habits', phaseLabel: 'Routines' },
];

export function LifeHubTopBar() {
  const {
    activeAspect,
    setActiveAspect,
    setActivePage,
    theme,
    toggleTheme,
    state,
    togglePrivacyMask,
    hasLockConfigured,
    lockApp,
  } = useFinance();
  const { profile } = useLife();

  const isDark = theme === 'dark';
  const isMasked = state.settings.privacyMasked;
  const initials = getInitials(profile.fullName);

  const handleSelectAspect = (aspect: LifeAspect) => {
    setActiveAspect(aspect);
    if (aspect === 'finance') {
      setActivePage('dashboard');
    }
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-1">
      {/* Main Floating Rounded Pill Header (mirrors attached screenshot in Finance palette) */}
      <div className="bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] rounded-full px-3.5 sm:px-5 py-2 shadow-[0_6px_24px_rgba(20,21,31,0.04)] flex items-center justify-between gap-3 transition-colors duration-200">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelectAspect('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-full py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5]"
          aria-label="Go to Life Hub Overview"
        >
          <span className="w-8 h-8 rounded-full bg-[#5B3DF5] flex items-center justify-center text-[#D6F53C] shrink-0">
            <Wallet size={16} aria-hidden="true" />
          </span>
          <span className="text-[16px] sm:text-[17px] font-bold tracking-tight text-[#5B3DF5] dark:text-[#A996FF] whitespace-nowrap">
            Meridian Life
          </span>
        </button>

        {/* Zone 2: Desktop Segmented Floating Pill Tab Track */}
        <nav
          aria-label="Life areas"
          className="hidden lg:flex items-center gap-0.5 bg-[#EFEBFD]/85 dark:bg-[#222436] p-1 rounded-full border border-[#E4E0F7]/70 dark:border-[#2C2E42] min-w-0"
        >
          {LIFE_ASPECT_TABS.map((tab) => {
            const isActive = activeAspect === tab.id;
            const isFinance = tab.id === 'finance';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectAspect(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3.5 py-1.5 rounded-full text-[13px] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] ${
                  isActive
                    ? isFinance
                      ? 'bg-[#5B3DF5] text-white font-semibold shadow-xs'
                      : 'bg-white dark:bg-[#171823] text-[#14151F] dark:text-[#F4F4F8] font-semibold shadow-xs'
                    : isFinance
                    ? 'text-[#5B3DF5] dark:text-[#D6F53C] font-semibold hover:bg-white/70 dark:hover:bg-[#171823]/70'
                    : 'text-[#6A6C7A] dark:text-[#A0A3B5] font-medium hover:text-[#14151F] dark:hover:text-[#F4F4F8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Right Quick Controls + User Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeAspect !== 'finance' && (
            <>
              <button
                type="button"
                onClick={togglePrivacyMask}
                aria-label={isMasked ? 'Show amounts' : 'Hide amounts'}
                title={isMasked ? 'Show amounts' : 'Mask amounts'}
                className={`flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] ${
                  isMasked
                    ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                    : 'bg-[#F7F7FB] dark:bg-[#1E202E] border-[#ECECF4] dark:border-[#27293B] text-[#14151F] dark:text-[#F4F4F8]'
                }`}
              >
                {isMasked ? (
                  <EyeOff size={15} aria-hidden="true" />
                ) : (
                  <Eye size={15} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light mode' : 'Dark mode'}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] text-[#14151F] dark:text-[#D6F53C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5]"
              >
                {isDark ? (
                  <Sun size={15} aria-hidden="true" />
                ) : (
                  <Moon size={15} aria-hidden="true" />
                )}
              </button>

              {hasLockConfigured && (
                <button
                  type="button"
                  onClick={lockApp}
                  aria-label="Lock app"
                  title="Lock app"
                  className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] text-[#14151F] dark:text-[#F4F4F8] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5]"
                >
                  <Lock size={15} aria-hidden="true" />
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => handleSelectAspect('profile')}
            aria-current={activeAspect === 'profile' ? 'page' : undefined}
            className={`flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] ${
              activeAspect === 'profile'
                ? 'bg-[#EFEBFD] dark:bg-[#28224A] ring-1 ring-[#5B3DF5]/30'
                : 'hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E]'
            }`}
            aria-label="Open personal profile"
            title="Open your personal profile"
          >
            <span className="w-8 h-8 rounded-full bg-[#5B3DF5] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <span className="hidden sm:flex flex-col text-left leading-tight">
              <span className="text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] whitespace-nowrap">
                {profile.fullName}
              </span>
              <span className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5] whitespace-nowrap">
                {profile.tagline || 'Personal Hub'}
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Scrollable Segmented Tab Bar (< 1024px) */}
      <nav
        aria-label="Life areas mobile"
        className="lg:hidden mt-2.5 flex items-center gap-1 bg-[#EFEBFD]/90 dark:bg-[#222436] p-1 rounded-full border border-[#E4E0F7]/80 dark:border-[#2C2E42] overflow-x-auto"
      >
        {LIFE_ASPECT_TABS.map((tab) => {
          const isActive = activeAspect === tab.id;
          const isFinance = tab.id === 'finance';
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectAspect(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3.5 py-2 rounded-full text-xs transition-all whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer ${
                isActive
                  ? isFinance
                    ? 'bg-[#5B3DF5] text-white font-semibold shadow-xs'
                    : 'bg-white dark:bg-[#171823] text-[#14151F] dark:text-[#F4F4F8] font-semibold shadow-xs'
                  : isFinance
                  ? 'text-[#5B3DF5] dark:text-[#D6F53C] font-semibold'
                  : 'text-[#6A6C7A] dark:text-[#A0A3B5] font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

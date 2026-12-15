import {
  Calendar,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { NavPage } from '../types/finance';
import { formatCycleLabel, formatDisplayDate } from '../utils/calculations';

const PAGE_SUBTITLES: Record<NavPage, string> = {
  dashboard: 'Your Kenyan shillings overview, pay cycle, and balances.',
  history: 'Search, filter, import, or edit every transaction.',
  budget: 'Pay-cycle budgets, daily transport tracking, and spending alerts.',
  accounts: 'M-Pesa, banks, investments, debts, and money owed to you.',
  investments: 'Portfolio overview across Kenyan and international investments.',
  goals: 'Emergency fund and steady-pace savings targets.',
  tax: 'KRA PIN, PAYE summary, tax reliefs, and SHA insurance.',
  advisor: 'Ask Friday AI to allocate extra income and plan your fastest route to financial freedom.',
};

export function Header() {
  const {
    state,
    activePage,
    selectedCycleId,
    setSelectedCycleId,
    activeCycleBounds,
    updateCycleDates,
    setIsSettingsOpen,
    theme,
    toggleTheme,
    togglePrivacyMask,
    hasLockConfigured,
    lockApp,
    isOnline,
    user,
  } = useFinance();

  const [cycleEditorOpen, setCycleEditorOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(activeCycleBounds.start);
  const [draftEnd, setDraftEnd] = useState(activeCycleBounds.end);
  const [draftUnconfirmed, setDraftUnconfirmed] = useState(activeCycleBounds.unconfirmed);

  const isDark = theme === 'dark';
  const isMasked = state.settings.privacyMasked;

  const openCycleEditor = () => {
    setDraftStart(activeCycleBounds.start);
    setDraftEnd(activeCycleBounds.end);
    setDraftUnconfirmed(activeCycleBounds.unconfirmed);
    setCycleEditorOpen(true);
  };

  const saveCycleDates = (e: React.FormEvent) => {
    e.preventDefault();
    updateCycleDates(draftStart, draftEnd, draftUnconfirmed);
    setCycleEditorOpen(false);
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#14151F] dark:text-[#F4F4F8] leading-tight">
              Hi, Patrick
            </h1>
            {!isOnline && (
              <span className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                · Offline mode (auto-sync ready)
              </span>
            )}
            {isOnline && user && (
              <span className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
                · Synced
              </span>
            )}
          </div>
          <p className="text-sm text-[#6A6C7A] dark:text-[#A0A3B5] mt-0.5">
            {PAGE_SUBTITLES[activePage]}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          {/* Pay cycle selector + edit */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
            <div className="relative flex items-center min-w-0 max-w-full">
              <Calendar
                size={15}
                className="absolute left-3.5 text-[#5B3DF5] dark:text-[#A996FF] pointer-events-none"
                aria-hidden="true"
              />
              <select
                aria-label="Select pay cycle"
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="appearance-none bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] hover:border-[#D6D6E7] dark:hover:border-[#3A3D58] rounded-full pl-9 pr-8 py-2.5 text-xs sm:text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] max-w-[220px] sm:max-w-none truncate"
              >
                {state.paychecks.map((p) => (
                  <option key={p.cycleId} value={p.cycleId}>
                    {formatCycleLabel(p, state.settings)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="absolute right-3 text-[#6A6C7A] dark:text-[#A0A3B5] pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={openCycleEditor}
              className="px-3 py-2.5 rounded-full bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] hover:border-[#5B3DF5] text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF] transition-colors cursor-pointer whitespace-nowrap"
              title="Edit pay cycle start and close dates"
            >
              {activeCycleBounds.unconfirmed ? 'Close TBC' : 'Cycle dates'}
            </button>
          </div>

          {/* One-tap privacy mask */}
          <button
            type="button"
            onClick={togglePrivacyMask}
            aria-label={isMasked ? 'Show amounts' : 'Hide amounts'}
            title={isMasked ? 'Show balances and amounts' : 'Mask balances (••••)'}
            className={`flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] ${
              isMasked
                ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                : 'bg-white dark:bg-[#171823] border-[#ECECF4] dark:border-[#27293B] text-[#14151F] dark:text-[#F4F4F8]'
            }`}
          >
            {isMasked ? (
              <EyeOff size={17} aria-hidden="true" />
            ) : (
              <Eye size={17} aria-hidden="true" />
            )}
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] text-[#14151F] dark:text-[#D6F53C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5]"
          >
            {isDark ? (
              <Sun size={17} aria-hidden="true" />
            ) : (
              <Moon size={17} aria-hidden="true" />
            )}
          </button>

          {/* Lock now button if lock configured */}
          {hasLockConfigured && (
            <button
              type="button"
              onClick={lockApp}
              aria-label="Lock Meridian"
              title="Lock Meridian"
              className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] text-[#14151F] dark:text-[#F4F4F8] hover:border-[#5B3DF5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5]"
            >
              <Lock size={16} aria-hidden="true" />
            </button>
          )}

          {/* Mobile settings trigger */}
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Open security and settings"
            className="min-[960px]:hidden flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] text-[#6A6C7A] dark:text-[#A0A3B5]"
          >
            <Settings size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Cycle Dates Modal */}
      <AnimatePresence>
        {cycleEditorOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cycle-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#14151F]/40 dark:bg-black/60"
              onClick={() => setCycleEditorOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#171823] rounded-t-[24px] sm:rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 id="cycle-modal-title" className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                  Pay cycle dates
                </h2>
                <button
                  type="button"
                  onClick={() => setCycleEditorOpen(false)}
                  aria-label="Close cycle editor"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E]"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mb-4">
                Cycles run from payday to payday. Set the start date and confirm the closing date when known.
              </p>

              <form onSubmit={saveCycleDates} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cycle-start" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                      Cycle start
                    </label>
                    <input
                      id="cycle-start"
                      type="date"
                      required
                      value={draftStart}
                      onChange={(e) => setDraftStart(e.target.value)}
                      className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cycle-end" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                      Cycle end
                    </label>
                    <input
                      id="cycle-end"
                      type="date"
                      required
                      value={draftEnd}
                      onChange={(e) => setDraftEnd(e.target.value)}
                      className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                </div>

                {/* Quick December 2026 presets (18 Dec or 22 Dec) */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftEnd('2026-12-18');
                      setDraftUnconfirmed(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] hover:bg-[#EFEBFD] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                  >
                    Confirm 18 Dec 2026
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftEnd('2026-12-22');
                      setDraftUnconfirmed(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] hover:bg-[#EFEBFD] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                  >
                    Confirm 22 Dec 2026
                  </button>
                </div>

                <label className="flex items-center gap-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftUnconfirmed}
                    onChange={(e) => setDraftUnconfirmed(e.target.checked)}
                    className="w-4 h-4 accent-[#5B3DF5]"
                  />
                  <span>Closing date to be confirmed ({formatDisplayDate(draftEnd)})</span>
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCycleEditorOpen(false)}
                    className="px-4 py-2.5 rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] text-sm font-semibold text-[#14151F] cursor-pointer"
                  >
                    Save cycle
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

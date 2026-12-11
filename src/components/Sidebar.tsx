import {
  ArrowLeftRight,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  PieChart,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { NavPage } from '../types/finance';
import { PWAInstallButton } from './PWAInstallButton';

const NAV_ITEMS: {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'history', label: 'History', icon: ArrowLeftRight },
  { id: 'budget', label: 'Budget', icon: PieChart },
  { id: 'accounts', label: 'Accounts', icon: CreditCard },
  { id: 'investments', label: 'Investments', icon: TrendingUp },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'tax', label: 'Tax & SHA', icon: ShieldCheck },
  { id: 'advisor', label: 'Freedom AI', icon: Sparkles },
];

export function Sidebar() {
  const {
    activePage,
    setActivePage,
    openAddTransaction,
    setIsSettingsOpen,
    setIsSmsModalOpen,
    setIsImportModalOpen,
  } = useFinance();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateMobile = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Left Sidebar (>= 960px) */}
      <aside
        aria-label="Primary navigation"
        className="hidden min-[960px]:flex flex-col justify-between w-[248px] shrink-0 bg-white dark:bg-[#171823] border-r border-[#ECECF4] dark:border-[#27293B] min-h-screen sticky top-0 h-screen px-4 py-6 transition-colors duration-200 overflow-y-auto"
      >
        <div>
          {/* Logo */}
          <div className="flex items-center gap-2.5 px-3 mb-7">
            <div className="w-9 h-9 rounded-full bg-[#5B3DF5] flex items-center justify-center text-[#D6F53C] shrink-0">
              <Wallet size={18} aria-hidden="true" />
            </div>
            <span className="text-[19px] font-bold tracking-tight text-[#14151F] dark:text-[#F4F4F8] whitespace-nowrap">
              Meridian
            </span>
          </div>

          {/* Nav items */}
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#171823] cursor-pointer ${
                    isActive
                      ? 'bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF] font-semibold'
                      : 'text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E]'
                  }`}
                >
                  <Icon size={17} className="shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Automation Actions */}
          <div className="mt-5 pt-4 border-t border-[#ECECF4] dark:border-[#27293B] space-y-1">
            <button
              type="button"
              onClick={() => setIsSmsModalOpen(true)}
              className="flex items-center gap-3 w-full px-4 py-2.5 rounded-full text-sm font-medium text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquareText size={17} className="shrink-0" aria-hidden="true" />
              <span>Paste SMS</span>
            </button>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center gap-3 w-full px-4 py-2.5 rounded-full text-sm font-medium text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet size={17} className="shrink-0" aria-hidden="true" />
              <span>Import statement</span>
            </button>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="flex flex-col gap-2.5 pt-4 border-t border-[#ECECF4] dark:border-[#27293B]">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-3 w-full px-4 py-2.5 rounded-full text-sm font-medium text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] cursor-pointer"
          >
            <ShieldCheck size={17} className="shrink-0" aria-hidden="true" />
            <span>Security & sync</span>
          </button>

          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            className="flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] active:scale-[0.99] text-[#14151F] font-semibold text-sm transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5]"
          >
            <Plus size={18} strokeWidth={2.4} aria-hidden="true" />
            <span>Add transaction</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation (< 960px) */}
      <nav
        aria-label="Mobile navigation"
        className="min-[960px]:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#171823]/95 backdrop-blur-md border-t border-[#ECECF4] dark:border-[#27293B] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] transition-colors duration-200"
      >
        <div className="flex items-center justify-around max-w-xl mx-auto">
          {[NAV_ITEMS[0], NAV_ITEMS[1]].map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateMobile(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-2xl min-w-[54px] min-h-[44px] text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#5B3DF5] dark:text-[#A996FF] bg-[#EFEBFD] dark:bg-[#28224A]'
                    : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            aria-label="Add transaction"
            className="flex items-center justify-center w-11 h-11 rounded-full bg-[#D6F53C] text-[#14151F] shadow-sm hover:bg-[#cceb2e] active:scale-95 transition-all shrink-0"
          >
            <Plus size={20} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigateMobile('budget')}
            aria-current={activePage === 'budget' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-2xl min-w-[54px] min-h-[44px] text-[11px] font-medium transition-colors ${
              activePage === 'budget'
                ? 'text-[#5B3DF5] dark:text-[#A996FF] bg-[#EFEBFD] dark:bg-[#28224A]'
                : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
            }`}
          >
            <PieChart size={18} aria-hidden="true" />
            <span>Budget</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open more pages"
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-2xl min-w-[54px] min-h-[44px] text-[11px] font-medium transition-colors ${
              ['accounts', 'investments', 'goals', 'tax', 'advisor'].includes(activePage)
                ? 'text-[#5B3DF5] dark:text-[#A996FF] bg-[#EFEBFD] dark:bg-[#28224A]'
                : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
            }`}
          >
            <Menu size={18} aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Pages Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div
            className="min-[960px]:hidden fixed inset-0 z-50 flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="More Meridian sections"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#14151F]/40 dark:bg-black/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-h-[85dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#171823] rounded-t-[24px] border-t border-[#ECECF4] dark:border-[#27293B] p-5 pb-[calc(2rem+env(safe-area-inset-bottom))]"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                  Meridian Sections
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E]"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.slice(3).map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateMobile(item.id)}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-[16px] text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF]'
                          : 'bg-[#F7F7FB] dark:bg-[#1E202E] text-[#14151F] dark:text-[#F4F4F8]'
                      }`}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsSmsModalOpen(true);
                  }}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-[16px] bg-[#F7F7FB] dark:bg-[#1E202E] text-[#14151F] dark:text-[#F4F4F8] text-sm font-semibold"
                >
                  <MessageSquareText size={17} aria-hidden="true" />
                  <span>Paste SMS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsImportModalOpen(true);
                  }}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-[16px] bg-[#F7F7FB] dark:bg-[#1E202E] text-[#14151F] dark:text-[#F4F4F8] text-sm font-semibold"
                >
                  <FileSpreadsheet size={17} aria-hidden="true" />
                  <span>Import CSV/PDF</span>
                </button>
                <PWAInstallButton
                  variant="tile"
                  onAction={() => setMobileMenuOpen(false)}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LockScreen } from './components/LockScreen';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SmsImportModal } from './components/SmsImportModal';
import { StatementImportModal } from './components/StatementImportModal';
import { TransactionModal } from './components/TransactionModal';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AccountsPage } from './pages/AccountsPage';
import { BudgetPage } from './pages/BudgetPage';
import { DashboardPage } from './pages/DashboardPage';
import { GoalsPage } from './pages/GoalsPage';
import { HistoryPage } from './pages/HistoryPage';
import { InvestmentsPage } from './pages/InvestmentsPage';
import { TaxPage } from './pages/TaxPage';
import { AdvisorPage } from './pages/AdvisorPage';

function AppShell() {
  const {
    activePage,
    isLocked,
    isSmsModalOpen,
    isImportModalOpen,
    isSettingsOpen,
    txModal,
  } = useFinance();

  const overlayOpen =
    isLocked ||
    isSmsModalOpen ||
    isImportModalOpen ||
    isSettingsOpen ||
    txModal.isOpen;

  useEffect(() => {
    document.documentElement.style.overflow = overlayOpen ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [overlayOpen]);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'history':
        return <HistoryPage />;
      case 'budget':
        return <BudgetPage />;
      case 'accounts':
        return <AccountsPage />;
      case 'investments':
        return <InvestmentsPage />;
      case 'goals':
        return <GoalsPage />;
      case 'tax':
        return <TaxPage />;
      case 'advisor':
        return <AdvisorPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div
      className={`min-h-[100dvh] overflow-x-clip text-[#14151F] dark:text-[#F4F4F8] flex flex-col min-[960px]:flex-row transition-colors duration-200 ${
        activePage === 'investments'
          ? 'bg-[#EDF4EE] dark:bg-[#14151F]'
          : 'bg-[#F7F7FB] dark:bg-[#11121B]'
      }`}
    >
      <Sidebar />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] min-[960px]:pb-10">
        <div className="max-w-[1340px] mx-auto">
          <Header />
          {renderPage()}
        </div>
      </main>

      <TransactionModal />
      <SmsImportModal />
      <StatementImportModal />
      <SettingsModal />
      {isLocked && <LockScreen />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FinanceProvider>
        <AppShell />
      </FinanceProvider>
    </ErrorBoundary>
  );
}

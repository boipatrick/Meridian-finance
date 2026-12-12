import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LifeHubTopBar } from './components/LifeHubTopBar';
import { LockScreen } from './components/LockScreen';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SmsImportModal } from './components/SmsImportModal';
import { StatementImportModal } from './components/StatementImportModal';
import { TransactionModal } from './components/TransactionModal';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { LifeProvider } from './context/LifeContext';
import { AccountsPage } from './pages/AccountsPage';
import { AdvisorPage } from './pages/AdvisorPage';
import { BudgetPage } from './pages/BudgetPage';
import { DashboardPage } from './pages/DashboardPage';
import { GoalsPage } from './pages/GoalsPage';
import { HistoryPage } from './pages/HistoryPage';
import { InvestmentsPage } from './pages/InvestmentsPage';
import { LifeOverviewPage } from './pages/LifeOverviewPage';
import { LifePillarPage } from './pages/LifePillarPage';
import { ProfilePage } from './pages/ProfilePage';
import { TasksPage } from './pages/TasksPage';
import { TaxPage } from './pages/TaxPage';

function AppShell() {
  const {
    activeAspect,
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
      className={`min-h-[100dvh] overflow-x-clip text-[#14151F] dark:text-[#F4F4F8] flex flex-col transition-colors duration-200 ${
        activeAspect === 'finance' && activePage === 'investments'
          ? 'bg-[#EDF4EE] dark:bg-[#14151F]'
          : 'bg-[#F7F7FB] dark:bg-[#11121B]'
      }`}
    >
      <LifeHubTopBar />

      {activeAspect === 'overview' && (
        <main className="flex-1 min-w-0">
          <LifeOverviewPage />
        </main>
      )}

      {activeAspect === 'tasks' && (
        <main className="flex-1 min-w-0">
          <TasksPage />
        </main>
      )}

      {activeAspect === 'finance' && (
        <div className="flex-1 min-w-0 flex flex-col min-[960px]:flex-row">
          <Sidebar />

          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] min-[960px]:pb-10">
            <div className="max-w-[1340px] mx-auto">
              <Header />
              {renderPage()}
            </div>
          </main>
        </div>
      )}

      {activeAspect === 'profile' && (
        <main className="flex-1 min-w-0">
          <ProfilePage />
        </main>
      )}

      {activeAspect !== 'overview' &&
        activeAspect !== 'tasks' &&
        activeAspect !== 'finance' &&
        activeAspect !== 'profile' && (
          <main className="flex-1 min-w-0">
            <LifePillarPage aspect={activeAspect} />
          </main>
        )}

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
        <LifeProvider>
          <AppShell />
        </LifeProvider>
      </FinanceProvider>
    </ErrorBoundary>
  );
}

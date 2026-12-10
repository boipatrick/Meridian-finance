import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  History,
  KeyRound,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Shield,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatDisplayDate } from '../utils/calculations';
import {
  buildOtpAuthUri,
  generateTotpSecret,
  isWebAuthnSupported,
  sanitizeCsvCell,
} from '../utils/security';

export function SettingsModal() {
  const {
    state,
    user,
    syncStatus,
    isSettingsOpen,
    setIsSettingsOpen,
    theme,
    setTheme,
    togglePrivacyMask,
    signInWithGoogle,
    signOutCurrent,
    signOutAllDevices,
    setupPin,
    setupTotp,
    disableTotp,
    enrollPasskey,
    verifyPinForExport,
    logActivity,
    updateSettings,
    resetAllData,
  } = useFinance();

  const [tab, setTab] = useState<'general' | 'security' | 'sync' | 'activity'>('security');

  // PIN setup state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMessage, setPinMessage] = useState('');

  // TOTP setup state
  const [pendingSecret, setPendingSecret] = useState('');
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [totpMessage, setTotpMessage] = useState('');
  const [copiedUri, setCopiedUri] = useState(false);

  // Passkey feedback
  const [passkeyMsg, setPasskeyMsg] = useState('');

  // Export CSV PIN verification
  const [showExportPinPrompt, setShowExportPinPrompt] = useState(false);
  const [exportPinInput, setExportPinInput] = useState('');
  const [exportError, setExportError] = useState('');

  // Reset confirmation
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isSettingsOpen) return null;

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMessage('');
    if (!/^\d{4,8}$/.test(newPin)) {
      setPinMessage('PIN must be 4 to 8 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinMessage('PINs do not match.');
      return;
    }
    await setupPin(newPin);
    setNewPin('');
    setConfirmPin('');
    setPinMessage('App PIN saved. Inactivity lock is now active.');
  };

  const handleStartTotp = () => {
    setPendingSecret(generateTotpSecret());
    setTotpVerifyCode('');
    setTotpMessage('');
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await setupTotp(pendingSecret, totpVerifyCode);
    if (ok) {
      setPendingSecret('');
      setTotpVerifyCode('');
      setTotpMessage('Authenticator app enabled.');
    } else {
      setTotpMessage('Code did not match. Ensure device clock is synced.');
    }
  };

  const handleEnrollPasskey = async () => {
    setPasskeyMsg('');
    try {
      await enrollPasskey();
      setPasskeyMsg('Passkey / Biometrics registered for quick unlock.');
    } catch (err) {
      setPasskeyMsg(err instanceof Error ? err.message : 'Could not register passkey.');
    }
  };

  const triggerCsvDownload = () => {
    const accountMap = new Map(state.accounts.map((a) => [a.id, a.name]));
    const catMap = new Map(state.categories.map((c) => [c.id, c.name]));

    const header = [
      'Date',
      'Type',
      'Amount (KES)',
      'Account',
      'Category',
      'Payment Method',
      'M-Pesa Code',
      'Note',
    ];
    const rows = state.transactions.map((t) => [
      sanitizeCsvCell(t.date),
      sanitizeCsvCell(t.type),
      sanitizeCsvCell(t.amount.toFixed(2)),
      sanitizeCsvCell(accountMap.get(t.accountId) || t.accountId),
      sanitizeCsvCell(catMap.get(t.categoryId) || t.categoryId),
      sanitizeCsvCell(t.paymentMethod),
      sanitizeCsvCell(t.mpesaCode || ''),
      sanitizeCsvCell(t.note),
    ]);

    const csv = [header.map(sanitizeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meridian-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    logActivity('export_csv', `Exported ${state.transactions.length} transactions to CSV`);
    setShowExportPinPrompt(false);
    setExportPinInput('');
    setExportError('');
  };

  const handleExportClick = () => {
    if (state.settings.pinHash) {
      setShowExportPinPrompt(true);
      setExportError('');
    } else {
      triggerCsvDownload();
    }
  };

  const handleConfirmExportPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await verifyPinForExport(exportPinInput);
    if (!ok) {
      setExportError('Incorrect PIN. Export cancelled.');
      return;
    }
    triggerCsvDownload();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14151F]/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full sm:max-w-[580px] max-h-[90dvh] flex flex-col bg-white dark:bg-[#1C1D2B] rounded-t-[24px] sm:rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#ECECF4] dark:border-[#27293B]">
          <div>
            <h2
              id="settings-modal-title"
              className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]"
            >
              Security, Sync &amp; Preferences
            </h2>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              Protect Patrick&apos;s data, configure cloud sync, and manage backups
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            aria-label="Close settings"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="flex gap-1.5 px-5 sm:px-6 pt-3 pb-2 border-b border-[#ECECF4] dark:border-[#27293B] overflow-x-auto overscroll-x-contain shrink-0">
          {[
            { id: 'security', label: 'App Lock & 2FA', icon: Shield },
            { id: 'sync', label: 'Cloud Sync', icon: Cloud },
            { id: 'general', label: 'Appearance & Export', icon: Sun },
            { id: 'activity', label: 'Activity Log', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#ECE8FE] dark:bg-[#2E2660] text-[#5B3DF5] dark:text-[#A594FF]'
                    : 'text-[#6A6C7A] dark:text-[#A0A3B5] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
          {tab === 'security' && (
            <>
              {/* App PIN */}
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#5B3DF5]" />
                    <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      App PIN Lock
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    {state.settings.pinHash ? 'Configured' : 'Not set'}
                  </span>
                </div>
                <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                  Locks Meridian automatically after inactivity when a PIN, Passkey, or Authenticator is set.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="inactivity-timeout-select"
                      className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1"
                    >
                      Inactivity lock timeout
                    </label>
                    <select
                      id="inactivity-timeout-select"
                      value={state.settings.inactivityLockMinutes ?? 1}
                      onChange={(e) =>
                        updateSettings({ inactivityLockMinutes: Number(e.target.value) })
                      }
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8]"
                    >
                      <option value={1}>1 minute (default)</option>
                      <option value={2}>2 minutes</option>
                      <option value={5}>5 minutes</option>
                      <option value={10}>10 minutes</option>
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={0}>Off (manual lock only)</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs text-[#14151F] dark:text-[#F4F4F8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(state.settings.lockOnBackground)}
                        onChange={(e) =>
                          updateSettings({ lockOnBackground: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#5B3DF5]"
                      />
                      <span>Lock immediately when switching tabs</span>
                    </label>
                  </div>
                </div>
                <form onSubmit={handleSavePin} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="New PIN (4-8 digits)"
                    className="rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value)}
                    placeholder="Confirm PIN"
                    className="rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold hover:bg-[#4A2CE0] cursor-pointer"
                  >
                    {state.settings.pinHash ? 'Update PIN' : 'Set PIN'}
                  </button>
                </form>
                {pinMessage && (
                  <p className="text-xs text-[#5B3DF5] dark:text-[#A594FF] font-medium">
                    {pinMessage}
                  </p>
                )}
              </div>

              {/* Passkey / Biometrics */}
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-4 h-4 text-[#5B3DF5]" />
                    <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      Biometrics / Passkey (WebAuthn)
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    {state.settings.webauthnCredentialId ? 'Registered' : 'Not registered'}
                  </span>
                </div>
                <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                  Use Face ID, Touch ID, Windows Hello, or Android biometrics to unlock Meridian on this device.
                </p>
                <button
                  type="button"
                  disabled={!isWebAuthnSupported()}
                  onClick={handleEnrollPasskey}
                  className="px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 disabled:opacity-50 cursor-pointer"
                >
                  {state.settings.webauthnCredentialId
                    ? 'Re-register Passkey'
                    : 'Register device biometrics'}
                </button>
                {passkeyMsg && (
                  <p className="text-xs text-[#5B3DF5] dark:text-[#A594FF] font-medium">
                    {passkeyMsg}
                  </p>
                )}
              </div>

              {/* Authenticator App (TOTP) */}
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#5B3DF5]" />
                    <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      Authenticator App (2FA)
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    {state.settings.totpEnabled ? 'Active' : 'Off'}
                  </span>
                </div>

                {!state.settings.totpEnabled && !pendingSecret && (
                  <button
                    type="button"
                    onClick={handleStartTotp}
                    className="px-4 py-2 rounded-full bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:bg-[#ECE8FE] cursor-pointer"
                  >
                    Set up Authenticator app
                  </button>
                )}

                {pendingSecret && (
                  <form onSubmit={handleVerifyTotp} className="space-y-2.5">
                    <div className="p-3 rounded-[12px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#2E3044] text-xs space-y-1.5">
                      <p className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                        Add this key to Google Authenticator, Authy, or 1Password:
                      </p>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 rounded-lg">
                        <span className="truncate">{pendingSecret}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              buildOtpAuthUri(pendingSecret, 'Patrick')
                            );
                            setCopiedUri(true);
                            setTimeout(() => setCopiedUri(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 text-[#5B3DF5] shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedUri ? 'Copied URI' : 'Copy URI'}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={totpVerifyCode}
                        onChange={(e) => setTotpVerifyCode(e.target.value)}
                        placeholder="6-digit code"
                        className="flex-1 rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer"
                      >
                        Verify &amp; enable
                      </button>
                    </div>
                  </form>
                )}

                {state.settings.totpEnabled && (
                  <button
                    type="button"
                    onClick={disableTotp}
                    className="text-xs font-semibold text-[#C2410C] hover:underline cursor-pointer"
                  >
                    Disable Authenticator 2FA
                  </button>
                )}

                {totpMessage && (
                  <p className="text-xs font-medium text-[#5B3DF5] dark:text-[#A594FF]">
                    {totpMessage}
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'sync' && (
            <div className="space-y-4">
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Encrypted Cloud Sync
                  </h3>
                  <span className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF] capitalize">
                    {syncStatus}
                  </span>
                </div>

                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-[#15803D] dark:text-[#4ADE80]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Signed in as <strong>{user.email}</strong>
                      </span>
                    </div>
                    <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                      Your accounts, budgets, transactions, debts, and tax notes sync automatically between phone and laptop with offline cache support.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={signOutCurrent}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign out this device
                      </button>
                      <button
                        type="button"
                        onClick={signOutAllDevices}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF4EF] dark:bg-[#3A1E15] text-xs font-semibold text-[#C2410C] dark:text-[#FCA582] cursor-pointer"
                      >
                        Sign out all devices
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                      Meridian currently stores your data locally in your browser. Sign in with Google to enable real-time encrypted sync across your phone and laptop.
                    </p>
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B3DF5] text-white text-xs font-bold hover:bg-[#4A2CE0] cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      Sign in with Google
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'general' && (
            <div className="space-y-4">
              {/* Theme */}
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Appearance
                  </h3>
                  <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Switch between light and dark theme
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      theme === 'light'
                        ? 'bg-[#5B3DF5] text-white'
                        : 'bg-white dark:bg-[#1C1D2B] text-[#6A6C7A]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-[#5B3DF5] text-white'
                        : 'bg-white dark:bg-[#1C1D2B] text-[#6A6C7A]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Dark
                  </button>
                </div>
              </div>

              {/* Privacy Mask */}
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Privacy Mask
                  </h3>
                  <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Hide balances and figures with •••• in public spaces
                  </p>
                </div>
                <button
                  type="button"
                  onClick={togglePrivacyMask}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                >
                  {state.settings.privacyMasked ? (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Show amounts
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hide amounts
                    </>
                  )}
                </button>
              </div>

              {/* CSV Export */}
              <div className="p-4 rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      Export Transactions (CSV)
                    </h3>
                    <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                      {state.settings.pinHash
                        ? 'Requires your App PIN before downloading'
                        : 'Download a spreadsheet-safe backup of all transactions'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportClick}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>

                {showExportPinPrompt && (
                  <form onSubmit={handleConfirmExportPin} className="flex items-center gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      autoFocus
                      value={exportPinInput}
                      onChange={(e) => setExportPinInput(e.target.value)}
                      placeholder="Enter App PIN to confirm export"
                      className="flex-1 rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer"
                    >
                      Verify
                    </button>
                  </form>
                )}
                {exportError && (
                  <p className="text-xs text-[#C2410C] font-medium">{exportError}</p>
                )}
              </div>

              {/* Reset Data */}
              <div className="p-4 rounded-[18px] bg-[#FFF9F6] dark:bg-[#261916] border border-[#FAD4C5] dark:border-[#6B3322] flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#C2410C] dark:text-[#FCA582]">
                    Reset Starter Data
                  </h3>
                  <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Restore Patrick&apos;s initial accounts, debts, and cycle settings
                  </p>
                </div>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#1C1D2B] border border-[#FAD4C5] text-xs font-semibold text-[#C2410C] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                      setConfirmReset(false);
                      setIsSettingsOpen(false);
                    }}
                    className="px-3.5 py-2 rounded-full bg-[#E2552E] text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm reset
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'activity' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Recent sign-ins, unlocks, locks, and exports across your devices.
              </p>
              {state.activityLogs.length === 0 ? (
                <div className="p-6 text-center rounded-[18px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                  No security events recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B] border border-[#ECECF4] dark:border-[#27293B] rounded-[18px]">
                  {state.activityLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                          {log.detail}
                        </p>
                        <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                          {log.deviceLabel}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(log.timestamp.slice(0, 10))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

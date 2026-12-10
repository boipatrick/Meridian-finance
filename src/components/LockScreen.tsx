import React, { useState } from 'react';
import { Fingerprint, KeyRound, Lock, LogOut, ShieldCheck, Wallet } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

export function LockScreen() {
  const {
    state,
    user,
    unlockWithPin,
    unlockWithTotp,
    unlockWithPasskey,
    signOutCurrent,
  } = useFinance();

  const hasPin = Boolean(state.settings.pinHash);
  const hasTotp = state.settings.totpEnabled;
  const hasPasskey = Boolean(state.settings.webauthnCredentialId);

  const [mode, setMode] = useState<'pin' | 'totp'>(hasPin ? 'pin' : 'totp');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const ok =
        mode === 'pin' ? await unlockWithPin(input) : await unlockWithTotp(input);
      if (!ok) {
        setError(
          mode === 'pin'
            ? 'Incorrect PIN. Please try again.'
            : 'Invalid 6-digit authenticator code.'
        );
      } else {
        setInput('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePasskey = async () => {
    setError('');
    setBusy(true);
    try {
      const ok = await unlockWithPasskey();
      if (!ok) setError('Biometric / Passkey verification failed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Passkey prompt cancelled.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#F7F7FB] dark:bg-[#11121B] p-4">
      <div className="w-full max-w-[400px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] rounded-[24px] p-6 sm:p-8 shadow-xl text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#5B3DF5] text-white flex items-center justify-center mb-4">
          <Wallet className="w-7 h-7" />
        </div>

        <h1 className="text-xl font-bold text-[#14151F] dark:text-[#F4F4F8]">
          Meridian is locked
        </h1>
        <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mt-1 mb-6">
          Verify your identity to access Patrick&apos;s finances
        </p>

        {hasPasskey && (
          <button
            type="button"
            onClick={handlePasskey}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#D6F53C] text-[#14151F] font-bold text-sm hover:brightness-95 mb-4 cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" />
            Unlock with Passkey / Biometrics
          </button>
        )}

        {(hasPin || hasTotp) && (
          <form onSubmit={handleSubmit} className="space-y-3 text-left">
            {hasPin && hasTotp && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('pin');
                    setInput('');
                    setError('');
                  }}
                  className={`py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    mode === 'pin'
                      ? 'bg-[#5B3DF5] text-white'
                      : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                  }`}
                >
                  App PIN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('totp');
                    setInput('');
                    setError('');
                  }}
                  className={`py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    mode === 'totp'
                      ? 'bg-[#5B3DF5] text-white'
                      : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                  }`}
                >
                  Authenticator
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                {mode === 'pin' ? 'Enter your PIN' : 'Enter 6-digit Authenticator code'}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6A6C7A]">
                  {mode === 'pin' ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                </span>
                <input
                  type={mode === 'pin' ? 'password' : 'text'}
                  inputMode="numeric"
                  autoFocus
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={mode === 'pin' ? '••••' : '123456'}
                  className="w-full rounded-[14px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] pl-10 pr-4 py-2.5 text-sm font-semibold tracking-widest text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-[#C2410C] dark:text-[#FCA582]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#5B3DF5] text-white text-sm font-semibold hover:bg-[#4A2CE0] disabled:opacity-50 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              Unlock Meridian
            </button>
          </form>
        )}

        {user && (
          <button
            type="button"
            onClick={signOutCurrent}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6A6C7A] hover:text-[#14151F] dark:hover:text-[#F4F4F8] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out ({user.email})
          </button>
        )}
      </div>
    </div>
  );
}

import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'compact' | 'tile';
  onAction?: () => void;
}

export function PWAInstallButton({
  variant = 'sidebar',
  onAction,
}: PWAInstallButtonProps) {
  const {
    isStandalone,
    isInstalled,
    canInstallNative,
    canShowIOSGuide,
    promptInstall,
  } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  if (isStandalone || isInstalled) return null;
  if (!canInstallNative && !canShowIOSGuide) return null;

  const handleClick = async () => {
    if (canInstallNative) {
      await promptInstall();
      onAction?.();
    } else if (canShowIOSGuide) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleClick}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-full text-sm font-medium text-[#5B3DF5] dark:text-[#A996FF] bg-[#EFEBFD]/70 dark:bg-[#28224A]/80 hover:bg-[#EFEBFD] dark:hover:bg-[#31295C] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] cursor-pointer"
        >
          <Download size={17} className="shrink-0" aria-hidden="true" />
          <span>Install Meridian</span>
        </button>
      )}

      {variant === 'tile' && (
        <button
          type="button"
          onClick={handleClick}
          className="col-span-2 flex items-center justify-center gap-2.5 px-4 py-3 rounded-[16px] bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF] text-sm font-semibold cursor-pointer"
        >
          <Download size={17} aria-hidden="true" />
          <span>Install Meridian on phone</span>
        </button>
      )}

      {variant === 'compact' && (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF] text-xs font-semibold hover:brightness-95 transition-all cursor-pointer"
        >
          <Smartphone size={13} aria-hidden="true" />
          <span>Install app for Share Sheet</span>
        </button>
      )}

      {showIOSModal && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#14151F]/50 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full sm:max-w-[420px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#1C1D2B] rounded-t-[24px] sm:rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3
                id="ios-install-title"
                className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]"
              >
                Install Meridian on iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                aria-label="Close install instructions"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B] cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-[#6A6C7A] dark:text-[#A0A3B5] mb-4">
              Add Meridian to your Home Screen for full-screen offline access:
            </p>
            <ol className="space-y-3 text-sm text-[#14151F] dark:text-[#F4F4F8]">
              <li className="flex items-center gap-3 p-3 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F]">
                <Share size={18} className="text-[#5B3DF5] shrink-0" aria-hidden="true" />
                <span>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar
                </span>
              </li>
              <li className="flex items-center gap-3 p-3 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F]">
                <PlusSquare size={18} className="text-[#5B3DF5] shrink-0" aria-hidden="true" />
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="mt-5 w-full py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

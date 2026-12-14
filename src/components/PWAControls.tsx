import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../lib/usePWAInstall.ts';

export const PWAInstallButton: React.FC<{ tone?: 'dark' | 'red' }> = ({ tone = 'dark' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const btnClass =
    tone === 'dark'
      ? 'border-[#EDD9B5]/40 text-[#F7F4EC] bg-[#102836] hover:border-[#EDD9B5] hover:bg-[#153547]'
      : 'border-[#EDD9B5] text-[#081822] bg-[#EDD9B5] hover:bg-[#F7F4EC] hover:text-[#081822]';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnClass}`}
      >
        <Download className="h-3.5 w-3.5" />
        Install Scanner PWA
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnClass}`}
        >
          <Download className="h-3.5 w-3.5" />
          Install on iOS
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081822]/85 p-4">
            <div className="w-full max-w-sm rounded-[22px] border border-[#EDD9B5]/40 bg-[#102836] p-6 text-[#F7F4EC] pm-shadow-black">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Install Scanner on iPad / iPhone</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="rounded-full p-1 hover:bg-[#153547]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#9DB3BF]">
                <li>1. Tap the Share icon in the Safari bar.</li>
                <li>2. Choose Add to Home Screen for full-screen counter mode.</li>
              </ol>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#102836] px-4 py-2 text-xs font-semibold text-[#EDD9B5] pm-shadow-black">
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline mode — cached view active</span>
    </div>
  );
};

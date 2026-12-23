import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#1C1712]/35 bg-[#89A377] px-3 py-1.5 text-xs font-bold text-[#1C1712] hover:bg-[#7A9468] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Install CareerCanvas as an offline app"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE2E8] bg-white px-3 py-1.5 text-xs font-medium text-[#141B24] hover:bg-[#F4F6F8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#0E7C86]" />
          Add to Home
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-bold text-[#1C1712] font-display">
                  Install CareerCanvas on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-md p-1 text-[#3A352D] hover:bg-[#F5F2EC] hover:text-[#1C1712] cursor-pointer"
                  aria-label="Close instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#3A352D] list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[#1C1712]">Share</strong> icon in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#1C1712]">Add to Home Screen</strong>.
                </li>
                <li>
                  Confirm <strong className="text-[#1C1712]">Add</strong> to use CareerCanvas like a native app.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-tactile mt-5 w-full rounded-xl border-[#1C1712]/40 bg-[#FBD271] py-2 text-sm font-bold text-[#1C1712] hover:bg-[#F5C452] transition-colors cursor-pointer"
              >
                Got it
              </button>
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
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#D4DAA8] bg-[#E8EBCB] px-3.5 py-2 text-xs font-medium text-[#3E461F] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Changes continue saving locally.</span>
    </div>
  );
};

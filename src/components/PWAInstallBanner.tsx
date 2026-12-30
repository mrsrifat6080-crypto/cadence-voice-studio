import { useState } from "react";
import { Download, Share, WifiOff, X } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "../hooks/usePWAInstall";

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <div className="mx-auto mt-3 max-w-[1440px] px-4 sm:px-8">
        <div className="liquid-glass flex items-center justify-between gap-3 rounded-full px-4 py-2 text-xs text-[#0F172A]">
          <div className="flex min-w-0 items-center gap-2">
            <Download className="h-3.5 w-3.5 shrink-0 text-[#D93829]" aria-hidden="true" />
            <p className="truncate font-medium">
              {isIOS
                ? "Install Cadence on your iPhone home screen"
                : "Install Cadence as a mobile app for quick studio access"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
              className="liquid-dark-btn whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-[#D93829]"
            >
              {isInstallable ? "Install App" : "How to Install"}
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss install banner"
              className="rounded-full p-1 text-[#475569] transition-colors hover:bg-white/60 hover:text-[#0F172A]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-md"
        >
          <div className="liquid-glass-elevated w-full max-w-sm rounded-[28px] p-6">
            <h2
              id="ios-install-title"
              className="font-display text-lg font-semibold text-[#0F172A]"
            >
              Install on iPhone or iPad
            </h2>
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#475569]">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#0F172A]">1.</span>
                <span>
                  Tap the <Share className="mx-0.5 inline h-3.5 w-3.5 text-[#0F172A]" aria-hidden="true" />{" "}
                  <strong className="text-[#0F172A]">Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#0F172A]">2.</span>
                <span>
                  Scroll down and tap <strong className="text-[#0F172A]">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#0F172A]">3.</span>
                <span>
                  Tap <strong className="text-[#0F172A]">Add</strong> to launch Cadence full screen.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="liquid-dark-btn mt-5 w-full rounded-full py-2.5 text-sm font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-center gap-2 rounded-full border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-xs font-medium text-[#92400E] shadow-[0_12px_28px_-10px_rgba(146,64,14,0.2)] backdrop-blur-xl"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>You're offline — saved takes remain playable locally.</span>
    </div>
  );
}

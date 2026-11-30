import React, { useState } from 'react';
import { X, Download, Smartphone, Monitor, CheckCircle2, WifiOff } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({ isOpen, onClose }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [platform, setPlatform] = useState<'android' | 'ios' | 'desktop'>(
    isIOS ? 'ios' : isAndroid ? 'android' : 'desktop'
  );
  const [installedJustNow, setInstalledJustNow] = useState(false);

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    const ok = await install();
    if (ok) setInstalledJustNow(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-emerald-600" />
            <h2 id="pwa-modal-title" className="text-lg font-bold text-slate-900">
              Install QuoteSnap App (PWA)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {(isInstalled || installedJustNow) && (
            <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3.5 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              <span>QuoteSnap is running in standalone app mode on your device.</span>
            </div>
          )}

          {isInstallable && !isInstalled && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">One-Click Native Install Ready</p>
                <p className="text-xs text-slate-600">
                  Add QuoteSnap directly to your home screen or desktop dock for offline access.
                </p>
              </div>
              <button
                type="button"
                onClick={handleNativeInstall}
                className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap shrink-0"
              >
                Install Now
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setPlatform('android')}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                platform === 'android'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Android (Chrome)
            </button>
            <button
              type="button"
              onClick={() => setPlatform('ios')}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                platform === 'ios'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              iPhone (Safari)
            </button>
            <button
              type="button"
              onClick={() => setPlatform('desktop')}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                platform === 'desktop'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Desktop
            </button>
          </div>

          {platform === 'android' && (
            <ol className="space-y-3 text-sm text-slate-700">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Open QuoteSnap in <strong>Google Chrome</strong> on your Android phone.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Tap the <strong>More (&vellip;)</strong> menu in the top-right address bar.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Select <strong>Install app</strong> or <strong>Add to Home screen</strong> and confirm.</span>
              </li>
            </ol>
          )}

          {platform === 'ios' && (
            <ol className="space-y-3 text-sm text-slate-700">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Open QuoteSnap in <strong>Safari</strong> on your iPhone or iPad.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom toolbar.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</span>
              </li>
            </ol>
          )}

          {platform === 'desktop' && (
            <ol className="space-y-3 text-sm text-slate-700">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Open QuoteSnap in <strong>Chrome</strong>, <strong>Edge</strong>, or <strong>Brave</strong> on Windows, macOS, or Linux.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Click the <strong>Install QuoteSnap</strong> icon in the right side of the browser address bar.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Launch QuoteSnap anytime as a standalone desktop app with cached offline currency rates.</span>
              </li>
            </ol>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              {platform === 'desktop' ? (
                <Monitor className="w-4 h-4" />
              ) : (
                <Smartphone className="w-4 h-4" />
              )}
              Standalone PWA · Service Worker Active
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg no-print">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Cached app shell & exchange rates active</span>
    </div>
  );
};

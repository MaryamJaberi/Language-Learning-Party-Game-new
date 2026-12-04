import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, X, ShieldAlert } from 'lucide-react';
import { Language } from '../types';
import { isRtlLang } from '../ui';
import { tx } from '../i18n/runtime';
import {
  VersionCheckResult,
  checkAppVersion,
  dismissOptionalUpdate,
  isUpdateDismissed,
} from '../src/services/versionCheckService';

interface Props {
  language: Language;
  /** Optional precomputed result (useful for testing or SSR) */
  forcedResult?: VersionCheckResult | null;
}

export const UpdateGate: React.FC<Props> = ({ language, forcedResult }) => {
  const [result, setResult] = useState<VersionCheckResult | null>(forcedResult ?? null);
  const [dismissed, setDismissed] = useState(false);
  const isRTL = isRtlLang(language);

  useEffect(() => {
    if (forcedResult !== undefined) {
      setResult(forcedResult);
      setDismissed(
        forcedResult?.status === 'optional_update'
          ? isUpdateDismissed(forcedResult.latestVersion)
          : false
      );
      return;
    }

    let alive = true;
    checkAppVersion().then((res) => {
      if (!alive || !res) return;
      setResult(res);
      if (res.status === 'optional_update') {
        setDismissed(isUpdateDismissed(res.latestVersion));
      }
    });
    return () => {
      alive = false;
    };
  }, [forcedResult]);

  if (!result || result.status === 'up_to_date') return null;

  const isAndroidWebView =
    typeof window !== 'undefined' &&
    Boolean((window as any).AndroidTTS || /Android/i.test(navigator.userAgent || ''));

  const handleUpdateAction = () => {
    if (isAndroidWebView && result.storeUrl) {
      window.open(result.storeUrl, '_blank', 'noopener,noreferrer');
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  // 1. BLOCKING FORCE UPDATE SCREEN (below min_version)
  if (result.status === 'force_update') {
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        data-testid="force-update-screen"
        dir={isRTL ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-[10000] bg-[var(--bg)]/95 backdrop-blur-md flex items-center justify-center p-5 font-ui"
      >
        <div className="w-full max-w-sm bg-[var(--panel)] border-2 border-[var(--lapis)] rounded-[28px] p-6 text-center shadow-2xl space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>

          <h2 className="text-lg sm:text-xl font-black text-[var(--ink)] font-display">
            {tx(isRTL, 'به‌روزرسانی اجباری برنامه', 'Update Required')}
          </h2>

          <p className="text-xs sm:text-sm text-[var(--mute)] leading-relaxed">
            {isRTL
              ? result.messageFa ||
                `نسخهٔ فعلی شما (${result.currentVersion}) قدیمی است. برای ادامهٔ بازی لطفاً به نسخهٔ ${result.latestVersion} به‌روزرسانی کنید.`
              : result.messageEn ||
                `Your version (${result.currentVersion}) is no longer supported. Please update to version ${result.latestVersion} to continue playing.`}
          </p>

          <button
            type="button"
            data-testid="force-update-btn"
            onClick={handleUpdateAction}
            className="w-full py-3.5 px-5 rounded-2xl bg-[var(--lapis)] text-[var(--on-lapis)] font-extrabold text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer"
          >
            {isAndroidWebView ? <Download size={18} /> : <RefreshCw size={18} />}
            <span>{tx(isRTL, 'به‌روزرسانی به نسخهٔ جدید', 'Update Now')}</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. DISMISSIBLE OPTIONAL UPDATE BANNER (below latest_version only)
  if (dismissed) return null;

  return (
    <div
      role="status"
      data-testid="optional-update-banner"
      dir={isRTL ? 'rtl' : 'ltr'}
      className="w-full bg-[var(--lapis-soft)] border-b border-[var(--lapis)]/30 px-3 py-2.5 flex items-center justify-between gap-2 text-xs font-ui shrink-0 z-40"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Download size={16} className="text-[var(--lapis)] shrink-0" />
        <span className="font-bold text-[var(--ink)] truncate">
          {isRTL
            ? result.messageFa || `نسخهٔ جدید (${result.latestVersion}) آماده است!`
            : result.messageEn || `New version (${result.latestVersion}) is available!`}
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          data-testid="optional-update-btn"
          onClick={handleUpdateAction}
          className="px-3 py-1 rounded-full bg-[var(--lapis)] text-[var(--on-lapis)] font-bold text-[11px] cursor-pointer"
        >
          {tx(isRTL, 'به‌روزرسانی', 'Update')}
        </button>
        <button
          type="button"
          data-testid="dismiss-update-banner-btn"
          aria-label={tx(isRTL, 'بستن اعلان به‌روزرسانی', 'Dismiss update banner')}
          onClick={() => {
            dismissOptionalUpdate(result.latestVersion);
            setDismissed(true);
          }}
          className="p-1 rounded-full text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
};

export default UpdateGate;

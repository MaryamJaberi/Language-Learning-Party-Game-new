import React, { useState, useEffect } from 'react';
import { Language, LeaderboardEntry, PersonalRecords, GameHistoryEntry } from '../types';
import { getPersonalRecords, fetchLeaderboard } from '../contentEngine';
import { getLeitnerState, getDueLeitnerCards } from '../leitnerBoxService';
import { 
  auth, 
  signInWithGoogle, 
  logOut, 
  fetchUserMatchHistory, 
  isMobileDevice,
  isSamsungBrowser,
  isStandalonePWA,
  isInAppBrowser,
  getLocalPlayerProfile,
  saveLocalPlayerProfile,
  LocalPlayerProfile 
} from '../firebase';
import { deleteUserAccountAndData } from '../accountDeletion';
import { AvatarPickerModal } from './AvatarPickerModal';
import { ContentStorageSettings } from './ContentStorageSettings';
import { AppearanceSettingsPanel } from './AppearanceSettingsPanel';
import { EmailAuthForm } from './EmailAuthForm';
import { PixelAvatar, AvatarId } from './PixelAvatars';
import { User } from 'firebase/auth';
import { sound } from '../soundManager';
import { usePWAInstall } from '../usePWAInstall';
import { isRtlLang } from '../ui';
import { downloadFileWithBlob } from '../utils/downloadHelper';
import { isAdminUser } from '../constants';
import AdminInsightsPanel from './AdminInsightsPanel';
import { resetPlayerProgress } from '../src/engine/adaptive/storage';
import { 
  Trophy, 
  Flame, 
  Zap, 
  Timer, 
  CheckCircle2, 
  User as UserIcon, 
  LogOut, 
  Download, 
  Smartphone, 
  Apple,
  X, 
  RefreshCw, 
  Sparkles,
  ShieldCheck,
  History,
  Users,
  AlertCircle,
  Loader2,
  Trash2,
  FileDown,
  Lock,
  ExternalLink,
  ShieldAlert,
  Box,
  MapPin,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Edit2,
  HardDrive,
  Palette,
  Share2
} from 'lucide-react';
import { tx, txt, langName } from '../i18n/runtime';

export type ProfileTab = 'history' | 'appearance' | 'records' | 'leitner' | 'leaderboard' | 'storage' | 'install' | 'downloads' | 'privacy';

interface Props {
  language: Language;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onAuthChange?: (user: User | null) => void;
  onOpenInstallModal?: () => void;
  onOpenAdminMeetupMap?: () => void;
  initialTab?: ProfileTab;
  onOpenLeitner?: () => void;
}

export const UserProfileModal: React.FC<Props> = ({
  language,
  isOpen,
  onClose,
  currentUser,
  onAuthChange,
  onOpenInstallModal,
  onOpenAdminMeetupMap,
  initialTab = 'history',
  onOpenLeitner
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => { setAvatarFailed(false); }, [currentUser?.photoURL]);
  const [leitnerState, setLeitnerState] = useState(getLeitnerState());
  const [records, setRecords] = useState<PersonalRecords>(getPersonalRecords());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isDirectSigningIn, setIsDirectSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [localProfile, setLocalProfile] = useState<LocalPlayerProfile>(getLocalPlayerProfile());
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editingNameValue, setEditingNameValue] = useState(localProfile.name);
  const [showMobileHelp, setShowMobileHelp] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [inviteToast, setInviteToast] = useState<string | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  // History state
  const [localHistory, setLocalHistory] = useState<GameHistoryEntry[]>([]);
  const [cloudHistory, setCloudHistory] = useState<GameHistoryEntry[]>([]);
  const [historySource, setHistorySource] = useState<'all' | 'local' | 'cloud'>('all');
  const [isLoadingCloudHistory, setIsLoadingCloudHistory] = useState(false);
  const [isHapticsOn, setIsHapticsOn] = useState<boolean>(sound.isHaptics());

  useEffect(() => {
    setIsHapticsOn(sound.isHaptics());
    const unsub = sound.addHapticListener((val) => {
      setIsHapticsOn(val);
    });
    return unsub;
  }, []);

  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isRTL = isRtlLang(language);

  // Tab auto-centering & smooth navigation refs
  const tabsContainerRef = React.useRef<HTMLDivElement>(null);
  const tabButtonsRef = React.useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (isOpen && tabButtonsRef.current[activeTab]) {
      tabButtonsRef.current[activeTab]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest'
      });
    }
  }, [activeTab, isOpen]);

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabsContainerRef.current) {
      const offset = direction === 'left' ? -150 : 150;
      tabsContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const loadLocalHistory = () => {
    try {
      const primary = localStorage.getItem('dor_history');
      const legacy = localStorage.getItem('dor_game_history');
      const listA = primary ? JSON.parse(primary) : [];
      const listB = legacy ? JSON.parse(legacy) : [];
      const seen = new Set<string>();
      const merged = [...(Array.isArray(listA) ? listA : []), ...(Array.isArray(listB) ? listB : [])].filter((item: any) => {
        const key = String(item?.id || item?.date || JSON.stringify(item));
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setLocalHistory(merged);
    } catch {
      setLocalHistory([]);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      setRecords(getPersonalRecords());
      setLeitnerState(getLeitnerState());
      const p = getLocalPlayerProfile();
      setLocalProfile(p);
      setEditingNameValue(p.name);
      loadLocalHistory();
      loadLeaderboard();
      if (currentUser) {
        loadCloudHistory(currentUser.uid);
      }
    }
  }, [isOpen, initialTab, currentUser]);

  const loadLeaderboard = async () => {
    setIsLoadingLeaderboard(true);
    try {
      const data = await fetchLeaderboard();
      setLeaderboard(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingLeaderboard(false);
    }
  };

  const loadCloudHistory = async (uid: string) => {
    setIsLoadingCloudHistory(true);
    try {
      const matches = await fetchUserMatchHistory(uid);
      setCloudHistory(matches);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingCloudHistory(false);
    }
  };

  if (!isOpen) return null;

  const handleGoogleLogin = async (mode: 'auto' | 'redirect' = 'auto') => {
    sound.playClick();
    if (mode === 'redirect') {
      setIsDirectSigningIn(true);
    } else {
      setIsSigningIn(true);
    }
    setLoginError(null);
    try {
      const user = await signInWithGoogle({ mode });
      if (user) {
        if (onAuthChange) onAuthChange(user);
        loadCloudHistory(user.uid);
        sound.playSuccess();
      }
    } catch (err: any) {
      console.error('Login error:', err);
      const code = err?.code;
      if (code === 'auth/popup-blocked') {
        setLoginError(
          tx(isRTL, 'پنجره ورود توسط مرورگر مسدود شد. لطفاً از دکمه «ورود مستقیم بدون پاپ‌آپ (ویژه سامسونگ و موبایل)» در زیر استفاده کنید.', 'Popup blocked by browser. Please tap the "Direct Login (No Popup)" button below.')
        );
      } else if (code === 'auth/network-request-failed') {
        setLoginError(
          tx(isRTL, 'ارتباط با سرور احراز هویت گوگل برقرار نشد. لطفاً وضعیت اینترنت یا فیلترشکن خود را بررسی نمایید.', 'Could not connect to Google. Please check your internet or VPN.')
        );
      } else if (code === 'auth/unauthorized-domain') {
        setLoginError(
          tx(isRTL, 'دامنه فعلی هنوز در لیست مجاز کنسول گوگل تعریف نشده است.', 'Current domain is not authorized in Google OAuth.')
        );
      } else {
        setLoginError(
          isRTL 
            ? (err?.message || 'خطا در فرآیند ورود. لطفاً از روش «ورود مستقیم» امتحان کنید.')
            : (err?.message || 'Authentication error. Please try Direct Login.')
        );
      }
    } finally {
      setIsSigningIn(false);
      setIsDirectSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    sound.playClick();
    try {
      await logOut();
      if (onAuthChange) onAuthChange(null);
      setCloudHistory([]);
      sound.playSuccess();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleDeleteAccount = async () => {
    sound.playClick();
    setIsDeletingAccount(true);
    try {
      const { leftovers } = await deleteUserAccountAndData(currentUser?.uid);
      if (onAuthChange) onAuthChange(null);
      setCloudHistory([]);
      setDeleteConfirmOpen(false);
      setDeleteSuccessMsg(
        leftovers.length === 0
          ? tx(isRTL, 'حساب کاربری و کلیه داده‌های شما با موفقیت حذف گردید.', 'Your account and data were permanently deleted.')
          : tx(isRTL, 'حساب شما حذف شد، ولی بخشی از داده‌های عمومی (امتیاز، دورهمی یا اتاق) پاک نشد. از صفحهٔ حریم خصوصی درخواست حذف آن را بفرستید.', 'Your account was deleted, but some public data (scores, meetups or rooms) could not be removed. Please request its deletion from the privacy page.')
      );
      sound.playSuccess();
      // Reload so nothing still held in memory is written back to this device
      setTimeout(() => window.location.reload(), leftovers.length === 0 ? 4000 : 9000);
    } catch (err) {
      console.error('Delete account error:', err);
      setDeleteSuccessMsg(tx(isRTL, 'خطا در حذف حساب. لطفاً یک‌بار خارج شده، دوباره وارد شوید و مجدداً تلاش کنید.', 'Failed to delete account. Please re-authenticate and try again.'));
      setTimeout(() => setDeleteSuccessMsg(null), 5000);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleExportData = () => {
    try {
      const dataToExport = {
        app: 'DOŪR (دور)',
        packageId: 'com.solonovate.dour',
        exportDate: new Date().toISOString(),
        user: currentUser ? {
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName,
        } : 'guest',
        personalRecords: records,
        matchHistory: localHistory,
        cloudMatchesCount: cloudHistory.length,
      };
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dour-user-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportMsg(tx(isRTL, 'فایل حاوی تمام داده‌های شما با موفقیت ذخیره شد.', 'Your data was exported successfully.'));
      setTimeout(() => setExportMsg(null), 3000);
    } catch (e) {
      console.error('Export error:', e);
    }
  };

  const allHistory = (() => {
    if (historySource === 'local') return localHistory;
    if (historySource === 'cloud') return cloudHistory;
    const combined = [...localHistory];
    cloudHistory.forEach(ch => {
      if (!combined.some(lh => lh.id === ch.id)) {
        combined.push(ch);
      }
    });
    return combined;
  })();

  const isAdmin = isAdminUser(currentUser?.email);

  const baseTabs: { id: ProfileTab; label: string; icon: React.FC<{ size?: number; className?: string; strokeWidth?: number }> }[] = [
    { id: 'history', label: tx(isRTL, 'تاریخچه بازی‌ها', 'Match History'), icon: History },
    { id: 'appearance', label: tx(isRTL, 'ظاهر و رنگ', 'Appearance'), icon: Palette },
    { id: 'records', label: tx(isRTL, 'رکوردهای من', 'My Records'), icon: Sparkles },
    { id: 'leitner', label: tx(isRTL, 'جعبه لایتنر', 'Leitner'), icon: Box },
    { id: 'leaderboard', label: tx(isRTL, 'رده‌بندی', 'Ranks'), icon: Trophy },
    { id: 'storage', label: tx(isRTL, 'آفلاین و حافظه', 'Offline & storage'), icon: HardDrive },
    { id: 'install', label: tx(isRTL, 'نصب روی گوشی', 'Install App'), icon: Smartphone },
    ...(isAdmin ? [{ id: 'downloads' as ProfileTab, label: tx(isRTL, 'دانلودها (مدیر)', 'Downloads (Admin)'), icon: Download }] : []),
    { id: 'privacy', label: tx(isRTL, 'حریم خصوصی', 'Privacy'), icon: ShieldCheck },
  ];

  const tabList = baseTabs;

  return (
    <div 
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0E1530]/65 backdrop-blur-sm animate-fade-in font-ui"
      dir={((isRTL ? 'rtl' : 'ltr'))}
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg max-h-[92dvh] flex flex-col bg-[var(--panel)] text-[var(--ink)] border border-[var(--line)] rounded-[24px] shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Material Design 3 Dialog Header (Compact) */}
        <div className="bg-[var(--panel)] px-4 sm:px-5 pt-4 pb-3 border-b border-[var(--line)] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {currentUser?.photoURL && !avatarFailed ? (
                <img 
                  src={currentUser.photoURL} 
                  alt="Avatar" 
                  onError={() => setAvatarFailed(true)}
                  className="w-11 h-11 rounded-full border border-[var(--line)] shadow-xs object-cover shrink-0" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIsAvatarPickerOpen(true);
                  }}
                  className="relative w-12 h-12 rounded-full bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center group cursor-pointer focus:outline-none shrink-0"
                  title={tx(isRTL, 'انتخاب آواتار دلخواه', 'Choose Cute Avatar')}
                >
                  <PixelAvatar id={localProfile.avatarId} size={44} className="rounded-full shadow-xs group-hover:scale-105 transition-transform" />
                  <span className="absolute -bottom-0.5 -end-0.5 w-5 h-5 rounded-full bg-[var(--lapis)] text-white text-[10px] flex items-center justify-center border-2 border-[var(--panel)] shadow-xs group-hover:scale-110">
                    <Edit2 size={10} />
                  </span>
                </button>
              )}
              
              <div className="text-start">
                <div className="flex items-center gap-2 flex-wrap">
                  {isEditingName ? (
                    <div className="flex items-center gap-1.5 py-0.5">
                      <input
                        type="text"
                        value={editingNameValue}
                        onChange={(e) => setEditingNameValue(e.target.value)}
                        maxLength={16}
                        className="h-7 px-2 rounded-lg bg-[var(--bg)] border border-[var(--line)] text-xs font-black text-[var(--ink)] focus:border-[var(--lapis)] outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = editingNameValue.trim() || tx(isRTL, 'بازیکن ۱', 'Player 1');
                          const updated = { ...localProfile, name: trimmed };
                          setLocalProfile(updated);
                          saveLocalPlayerProfile(updated);
                          setIsEditingName(false);
                          setDeleteSuccessMsg(tx(isRTL, 'نام پروفایل ذخیره شد ✓', 'Profile name saved ✓'));
                          window.setTimeout(() => setDeleteSuccessMsg(null), 2400);
                          sound.playSuccess();
                        }}
                        className="h-7 px-2.5 rounded-lg bg-[var(--lapis)] text-white text-[11px] font-bold shadow-xs cursor-pointer"
                      >
                        {tx(isRTL, 'ثبت', 'Save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNameValue(localProfile.name);
                          setIsEditingName(false);
                        }}
                        className="h-7 px-2 rounded-lg text-xs text-[var(--mute)] hover:bg-[var(--bg)] cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-base sm:text-lg font-bold text-[var(--ink)] font-display tracking-tight leading-snug">
                        {currentUser?.displayName || localProfile.name}
                      </h2>
                      {!currentUser && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNameValue(localProfile.name);
                            setIsEditingName(true);
                          }}
                          className="text-[11px] text-[var(--lapis)] hover:underline font-bold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Edit2 size={11} />
                          <span>{tx(isRTL, 'ویرایش نام', 'Edit name')}</span>
                        </button>
                      )}
                      {isAdmin && (
                        <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <span>{tx(isRTL, 'مدیر کل', 'Admin')}</span>
                        </span>
                      )}
                      {currentUser && !isAdmin && (
                        <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                          {tx(isRTL, 'متصل به گوگل', 'Google Connected')}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <p className="text-xs text-[var(--mute)] font-normal mt-0.5">
                  {currentUser?.email || (tx(isRTL, 'پروفایل محلی دستگاه (ذخیره آفلاین رکوردهای بازی)', 'Local profile (Saved offline on device)'))}
                </p>
              </div>
            </div>

            <button 
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              aria-label={tx(isRTL, 'بستن', 'Close')}
              title={tx(isRTL, 'بستن', 'Close')}
            >
              <X size={20} strokeWidth={2} />
            </button>
          </div>

          {/* Actionable Error Banner if login fails */}
          {loginError && (
            <div className="mt-3 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start justify-between gap-2 animate-fade-in">
              <div className="flex items-start gap-2 flex-1">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="text-start leading-relaxed font-semibold">
                  {loginError}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoginError(null)}
                className="text-rose-600 hover:text-rose-800 p-0.5"
                aria-label={tx(isRTL, 'رد کردن', 'Dismiss')}
                title={tx(isRTL, 'رد کردن', 'Dismiss')}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Cloud Auth Bar & Haptics Control */}
          <div className="mt-2.5 pt-2.5 border-t border-[var(--line)] text-xs space-y-2">
            {/* 1-Tap Invite Friends & Family (Moved cleanly into Profile) */}
            <div>
              <button
                type="button"
                data-testid="profile-invite-friends-btn"
                onClick={async () => {
                  sound.playClick();
                  const shareUrl = 'https://maryamjaberi.github.io/Language-Learning-Party-Game/';
                  const shareText = tx(
                    isRTL,
                    `من با اپ رایگان «دور» خیلی راحت و شاد دارم زبان یاد می‌گیرم (از الفبا تا مکالمه با تلفظ فارسی و بازی)! تو هم بیا با هم تمرین کنیم 🌟\n${shareUrl}`,
                    `I'm learning languages playfully with DOŪR (alphabet to conversation, slow audio & games)! Come practice with me 🌟\n${shareUrl}`
                  );
                  try {
                    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                      await navigator.share({
                        title: tx(isRTL, 'دور: بازی یادگیری زبان', 'DOŪR: Language Learning Game'),
                        text: shareText,
                        url: shareUrl,
                      });
                      return;
                    }
                  } catch {}
                  try {
                    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(shareText);
                    }
                  } catch {}
                  setInviteToast(
                    tx(isRTL, 'لینک دعوت کپی شد ✓ — بفرست در واتساپ یا تلگرام برای خانواده و دوستان!', 'Invite link copied ✓ — Share on WhatsApp or Telegram!')
                  );
                  window.setTimeout(() => setInviteToast(null), 3500);
                }}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--turq-soft)]/60 hover:bg-[var(--turq-soft)] border border-[var(--turq)]/35 text-xs font-black text-[var(--ink)] flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
              >
                <Share2 size={14} className="text-[var(--turq)] shrink-0" />
                <span>{tx(isRTL, 'دعوت از دوستان و خانواده (واتساپ / تلگرام)', 'Invite Friends & Family')}</span>
              </button>
              {inviteToast && (
                <p role="status" className="text-[11px] font-bold text-[var(--turq)] text-center mt-1 animate-fade-in">
                  {inviteToast}
                </p>
              )}
            </div>
            {currentUser ? (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={handleSignOut}
                    className="flex items-center gap-1.5 h-8 px-3 rounded-full text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-xs font-semibold transition-all active:scale-95 cursor-pointer"
                  >
                    <LogOut size={13} strokeWidth={2} />
                    <span>{tx(isRTL, 'خروج از حساب', 'Sign Out')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isHapticsOn;
                      sound.setHapticsEnabled(next);
                      setIsHapticsOn(next);
                      if (next) sound.hapticFeedback('success');
                    }}
                    className={`flex items-center gap-1.5 h-8 px-3 rounded-full border text-[11px] font-semibold transition-all cursor-pointer ${
                      isHapticsOn
                        ? 'bg-[var(--lapis-soft)] border-[var(--lapis)]/30 text-[var(--lapis)]'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)]'
                    }`}
                    title={tx(isRTL, 'ویبره لمسی گوشی', 'Mobile haptic vibration feedback')}
                  >
                    <Smartphone size={13} />
                    <span>{isHapticsOn ? tx(isRTL, 'ویبره: روشن', 'Haptics: ON') : tx(isRTL, 'ویبره: خاموش', 'Haptics: OFF')}</span>
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  <ShieldCheck size={15} className="text-emerald-500" />
                  <span>{tx(isRTL, 'همگام با کلود', 'Cloud Synced')}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Notice for In-App browser users (Telegram, Instagram, Eitaa) */}
                {isInAppBrowser() && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] leading-relaxed flex items-start gap-2">
                    <AlertCircle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      {tx(isRTL, 'توجه: مرورگر داخلی پیام‌رسان‌ها (مثل تلگرام یا اینستاگرام) ورود با گوگل را مسدود می‌کند. از منوی سه‌نقطه بالای صفحه گزینه «باز کردن در مرورگر اصلی (Chrome / Samsung)» را انتخاب کنید یا بدون ورود بازی کنید.', 'Notice: In-app browsers (Telegram, Instagram) block Google OAuth. Please open this page in Chrome or Samsung Internet, or continue with your local profile.')}
                    </span>
                  </div>
                )}

                {/* Clean Guest Auth Controls (44px touch targets, zero clutter) */}
                <div className="space-y-2">
                  <button 
                    type="button"
                    onClick={() => handleGoogleLogin('auto')}
                    disabled={isSigningIn || isDirectSigningIn}
                    className="w-full flex items-center justify-center gap-2 min-h-[44px] h-11 px-4 rounded-xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-xs font-extrabold shadow-xs transition-all active:scale-98 cursor-pointer disabled:opacity-60"
                  >
                    {isSigningIn ? (
                      <Loader2 size={15} className="animate-spin text-white" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                      </svg>
                    )}
                    <span>{isSigningIn ? (tx(isRTL, 'در حال اتصال...', 'Signing in...')) : (tx(isRTL, 'ورود با حساب گوگل', 'Sign in with Google'))}</span>
                  </button>

                  {/* ورود با ایمیل و رمز — گوگل اجباری نیست */}
                  <EmailAuthForm
                    isRTL={isRTL}
                    onSignedIn={(user) => {
                      if (onAuthChange) onAuthChange(user);
                      loadCloudHistory(user.uid);
                      sound.playSuccess();
                    }}
                  />
                </div>

                {/* Subtle Mobile Help Link (houses redirect fallback cleanly) */}
                <div className="pt-0.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMobileHelp(!showMobileHelp)}
                    className="text-[11px] text-[var(--mute)] hover:text-[var(--lapis)] flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <HelpCircle size={13} />
                    <span>{tx(isRTL, 'مشکل ورود در موبایل؟', 'Login issue on mobile?')}</span>
                    {showMobileHelp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                  <div className="flex items-center gap-1 text-[11px] text-[var(--mute)]">
                    <ShieldCheck size={13} className="text-emerald-500" />
                    <span>{tx(isRTL, 'ذخیره محلی فعال', 'Saved locally')}</span>
                  </div>
                </div>

                {showMobileHelp && (
                  <div className="p-3 rounded-2xl bg-[var(--bg)] border border-[var(--line)] text-[11px] text-[var(--mute)] space-y-2 leading-relaxed animate-fade-in text-start">
                    <p>{tx(isRTL, 'در مرورگرهای موبایل که پاپ‌آپ را مسدود می‌کنند، از دکمه ورود مستقیم زیر استفاده کنید:', 'If your mobile browser blocks popups, use direct login below:')}</p>
                    <button
                      type="button"
                      onClick={() => handleGoogleLogin('redirect')}
                      disabled={isSigningIn || isDirectSigningIn}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--panel)] hover:bg-[var(--lapis-soft)] border border-[var(--line)] text-[var(--ink)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isDirectSigningIn ? <Loader2 size={14} className="animate-spin" /> : <Smartphone size={14} />}
                      <span>{isDirectSigningIn ? tx(isRTL, 'انتقال به گوگل...', 'Redirecting...') : tx(isRTL, 'ورود مستقیم گوگل (بدون پاپ‌آپ)', 'Direct Google Login (No Popup)')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Material Design 3 Primary Tabs (Fits cleanly on 390px mobile without clipping) */}
        <div className="grid grid-cols-3 border-b border-[var(--line)] bg-[var(--panel)] px-1.5 sm:px-4 shrink-0">
          {tabList.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  sound.playClick();
                  setActiveTab(tab.id);
                }}
                className={`relative flex items-center justify-center gap-1 px-1.5 py-2.5 min-h-[42px] text-[11px] sm:text-xs transition-colors cursor-pointer rounded-t-xl min-w-0 ${
                  isActive
                    ? 'font-bold text-[var(--lapis-on-soft)] bg-blue-50/40 dark:bg-blue-950/20'
                    : 'font-medium text-[var(--mute)] hover:text-[var(--ink)] hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon size={14} strokeWidth={isActive ? 2.2 : 1.8} className={`shrink-0 ${isActive ? 'text-[var(--lapis-on-soft)]' : 'text-[var(--mute)]'}`} />
                <span className="truncate">{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 inset-x-2 h-[3px] bg-[var(--lapis)] dark:bg-blue-400 rounded-t-full transition-all" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Contents Scroll Area */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5 font-ui">
          
          {/* TAB: APPEARANCE & ACCESSIBILITY */}
          {activeTab === 'appearance' && (
            <AppearanceSettingsPanel isRTL={isRTL} />
          )}

          {/* TAB 1: MATCH HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              {currentUser && (
                <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-800/60 p-1 rounded-full border border-[var(--line)] text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setHistorySource('all')}
                    className={`flex-1 py-1.5 px-3 rounded-full transition-all ${historySource === 'all' ? 'bg-[var(--panel)] text-[var(--ink)] shadow-xs font-bold' : 'text-[var(--mute)]'}`}
                  >
                    {tx(isRTL, 'همه', 'All')} ({allHistory.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistorySource('local')}
                    className={`flex-1 py-1.5 px-3 rounded-full transition-all ${historySource === 'local' ? 'bg-[var(--panel)] text-[var(--ink)] shadow-xs font-bold' : 'text-[var(--mute)]'}`}
                  >
                    {tx(isRTL, 'حافظه دستگاه', 'Local')} ({localHistory.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistorySource('cloud')}
                    className={`flex-1 py-1.5 px-3 rounded-full transition-all ${historySource === 'cloud' ? 'bg-[var(--panel)] text-[var(--ink)] shadow-xs font-bold' : 'text-[var(--mute)]'}`}
                  >
                    {tx(isRTL, 'کلود', 'Cloud')} ({cloudHistory.length})
                  </button>
                </div>
              )}

              {allHistory.length === 0 ? (
                <div className="py-6 px-5 text-center rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-2.5">
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[var(--lapis)] dark:text-blue-400 flex items-center justify-center mx-auto shadow-xs">
                    <History size={22} strokeWidth={2} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[var(--ink)]">
                      {tx(isRTL, 'هنوز بازی‌ای ثبت نشده است', 'No matches played yet')}
                    </h3>
                    <p className="text-xs text-[var(--mute)] leading-relaxed font-normal max-w-xs mx-auto">
                      {tx(isRTL, 'پس از پایان اولین مسابقه دورهمی یا انفرادی، جزئیات امتیازها و برندگان در این قسمت ثبت می‌شود.', 'After finishing your first party or solo game, match scores and winners will be saved here.')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {allHistory.map((item, idx) => (
                    <div 
                      key={item.id || idx}
                      className="p-3.5 rounded-[20px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-2 text-start transition-shadow hover:shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                          <Trophy size={15} className="text-amber-500" />
                          <span>{item.winnerColor === 'TIE' ? (tx(isRTL, 'مساوی', 'Tie')) : (txt(isRTL, 'تیم برنده: {1}', 'Winner: {0}', [item.winnerColor, item.winnerNames?.join(' و ') || item.winnerColor]))}</span>
                        </div>
                        <span className="text-[11px] text-[var(--mute)] font-medium">
                          {item.date}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--mute)] pt-2 border-t border-[var(--line)]">
                        <div className="flex items-center gap-1.5">
                          <Users size={14} className="text-[var(--turq)]" />
                          <span className="truncate max-w-[220px] text-[var(--ink)] font-medium">{item.players?.join(', ') || '-'}</span>
                        </div>
                        {item.totalScore !== undefined && (
                          <span className="font-bold text-[var(--lapis)] font-mono text-xs">
                            {item.totalScore} {tx(isRTL, 'امتیاز', 'PTS')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PERSONAL RECORDS */}
          {activeTab === 'records' && (
            <div className="space-y-3.5">
              <div className="p-4 rounded-[22px] bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 flex items-center justify-between">
                <div className="text-start">
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider block">
                    {tx(isRTL, 'بهترین رکورد ثبت‌شده شما', 'Your Personal Best')}
                  </span>
                  <div className="text-2xl font-bold text-[var(--ink)] font-display mt-0.5">
                    {records.highestScore ?? 0} <span className="text-xs text-amber-600 font-bold">{tx(isRTL, 'امتیاز', 'PTS')}</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center border border-amber-500/30 shadow-xs">
                  <Trophy size={24} strokeWidth={2} />
                </div>
              </div>

              {/* 4-Stat Grid in M3 styling */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Max Streak */}
                <div className="p-3.5 rounded-[20px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] text-start space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                    <Flame size={15} strokeWidth={2} />
                    <span>{tx(isRTL, 'بیشترین زنجیره', 'Max Streak')}</span>
                  </div>
                  <div className="text-xl font-bold text-[var(--ink)] font-display">
                    {records.maxStreak ?? 0} <span className="text-xs font-normal text-[var(--mute)]">{tx(isRTL, 'کارت', 'cards')}</span>
                  </div>
                </div>

                {/* Fastest Answer */}
                <div className="p-3.5 rounded-[20px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] text-start space-y-1">
                  <div className="flex items-center gap-1.5 text-[var(--turq)] text-xs font-semibold">
                    <Timer size={15} strokeWidth={2} />
                    <span>{tx(isRTL, 'سریع‌ترین پاسخ', 'Fastest')}</span>
                  </div>
                  <div className="text-xl font-bold text-[var(--ink)] font-display">
                    {records.fastestAnswerSeconds < 99 ? records.fastestAnswerSeconds : '--'} <span className="text-xs font-normal text-[var(--mute)]">{tx(isRTL, 'ثانیه', 'sec')}</span>
                  </div>
                </div>

                {/* Total Cards Guessed */}
                <div className="p-3.5 rounded-[20px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] text-start space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-semibold">
                    <CheckCircle2 size={15} strokeWidth={2} />
                    <span>{tx(isRTL, 'کلمات موفق', 'Correct Words')}</span>
                  </div>
                  <div className="text-xl font-bold text-[var(--ink)] font-display">
                    {records.totalCardsGuessed ?? 0}
                  </div>
                </div>

                {/* Total Points */}
                <div className="p-3.5 rounded-[20px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] text-start space-y-1">
                  <div className="flex items-center gap-1.5 text-[var(--lapis)] dark:text-blue-400 text-xs font-semibold">
                    <Zap size={15} strokeWidth={2} />
                    <span>{tx(isRTL, 'مجموع امتیازها', 'Total Score')}</span>
                  </div>
                  <div className="text-xl font-bold text-[var(--ink)] font-display">
                    {records.totalPoints ?? 0}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LEITNER 5-BOX SPACED REPETITION (Single Player Only) */}
          {activeTab === 'leitner' && (
            <div className="space-y-3 text-start">
              <div className="p-3.5 rounded-[22px] bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
                      <Box size={18} strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--ink)] truncate">
                        {tx(isRTL, 'جعبه لایتنر ۳ خانه', '3-Box Leitner (Spaced Repetition)')}
                      </h3>
                      <p className="text-[11px] text-[var(--mute)] truncate">
                        {tx(isRTL, 'مرور هوشمند با فاصله‌های ۱، ۳ و ۷ روزه', 'Smart spaced repetition (1, 3 & 7 days)')}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-500/15 px-2.5 py-1 rounded-full border border-amber-500/20 shrink-0 inline-flex items-center gap-1">
                    <Flame size={13} className="text-amber-500" />
                    <span>{leitnerState.consecutiveStreak} {tx(isRTL, 'روز استریک', 'streak')}</span>
                  </span>
                </div>

                {/* Leitner Stats Row */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-[14px] bg-[var(--panel)] border border-[var(--line)]">
                    <span className="text-base font-bold text-amber-600 block">
                      {getDueLeitnerCards(leitnerState).length}
                    </span>
                    <span className="text-[11px] text-[var(--mute)] font-medium">
                      {tx(isRTL, 'آماده امروز', 'Due Today')}
                    </span>
                  </div>
                  <div className="p-2 rounded-[14px] bg-[var(--panel)] border border-[var(--line)]">
                    <span className="text-base font-bold text-emerald-600 block">
                      {leitnerState.totalCardsMastered}
                    </span>
                    <span className="text-[11px] text-[var(--mute)] font-medium">
                      {tx(isRTL, 'مسلط شده', 'Mastered')}
                    </span>
                  </div>
                  <div className="p-2 rounded-[14px] bg-[var(--panel)] border border-[var(--line)]">
                    <span className="text-base font-bold text-[var(--ink)] block">
                      {leitnerState.cards.length}
                    </span>
                    <span className="text-[11px] text-[var(--mute)] font-medium">
                      {tx(isRTL, 'کل کارت‌ها', 'Total Cards')}
                    </span>
                  </div>
                </div>

                {/* 3-Boxes Distribution Visualizer */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[var(--mute)]">
                    <span>{tx(isRTL, 'توزیع کارت‌ها در ۳ خانه لایتنر:', '3 Leitner Boxes:')}</span>
                    <span>{tx(isRTL, '۱ • ۳ • ۷ روز', '1 • 3 • 7 days')}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    {[0, 1, 2].map(bIdx => {
                      const count = leitnerState.cards.filter(c => c.boxIndex === bIdx).length;
                      return (
                        <div 
                          key={`box-${bIdx}`}
                          className={`p-1.5 rounded-[12px] border text-center transition-all ${
                            bIdx === 2
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600'
                              : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)]'
                          }`}
                        >
                          <span className="text-[10px] font-medium text-[var(--mute)] block">
                            {txt(isRTL, 'خانه {0}', 'Box {0}', [bIdx + 1])}
                          </span>
                          <span className="text-xs font-bold">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Launch Leitner CTA Button */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playStartGame();
                    onClose();
                    onOpenLeitner?.();
                  }}
                  className="w-full h-11 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-105 text-white font-bold text-xs rounded-full shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98 transition-all"
                >
                  <Sparkles size={16} />
                  <span>{tx(isRTL, 'ورود به جعبه لایتنر و مرور کارت‌های امروز', 'Start Today\'s Leitner Practice')}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: LIVE LEADERBOARD */}
          {activeTab === 'leaderboard' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--mute)] font-semibold pb-1">
                <span>{tx(isRTL, 'برترین بازیکنان جهان و محلی', 'Top Global Players')}</span>
                <button
                  type="button"
                  onClick={loadLeaderboard}
                  disabled={isLoadingLeaderboard}
                  className="flex items-center gap-1.5 text-[var(--lapis)] hover:underline font-semibold cursor-pointer"
                >
                  <RefreshCw size={13} className={isLoadingLeaderboard ? 'animate-spin' : ''} />
                  <span>{tx(isRTL, 'تازه‌سازی', 'Refresh')}</span>
                </button>
              </div>

              {isLoadingLeaderboard && leaderboard.length === 0 ? (
                <div className="py-10 text-center text-[var(--mute)] text-xs font-medium flex flex-col items-center gap-2">
                  <RefreshCw size={22} className="animate-spin text-[var(--lapis)]" />
                  <span>{tx(isRTL, 'در حال دریافت رتبه‌ها...', 'Loading ranks...')}</span>
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="py-10 px-6 text-center rounded-[24px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-3">
                  <div className="w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mx-auto shadow-xs">
                    <Trophy size={24} strokeWidth={2} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[var(--ink)]">
                      {tx(isRTL, 'هنوز رکوردی ثبت نشده است', 'No leaderboard records yet')}
                    </h3>
                    <p className="text-xs text-[var(--mute)] leading-relaxed font-normal max-w-xs mx-auto">
                      {tx(isRTL, 'با انجام بازی در حالت تک‌نفره یا دورهمی می‌توانید اولین رکورد را در جدول برترین‌ها به نام خود ثبت کنید.', 'Play single-player or group games to record your high score on the leaderboard!')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {leaderboard.map((entry, index) => {
                    const isTop3 = index < 3;
                    const medalBg = index === 0 ? '#F5B52E' : index === 1 ? '#94A3B8' : index === 2 ? '#F97316' : null;

                    return (
                      <div 
                        key={entry.id || index}
                        className={`flex items-center justify-between p-3 rounded-[18px] border border-[var(--line)] transition-all ${
                          index === 0 
                            ? 'bg-amber-50/40 dark:bg-amber-950/20 shadow-xs' 
                            : 'bg-slate-50/80 dark:bg-slate-900/40'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 text-start">
                          <div 
                            className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs ${
                              index === 0 ? 'text-[var(--on-saffron)]' : 'text-white'
                            }`}
                            style={{ 
                              backgroundColor: medalBg || 'var(--mute)'
                            }}
                          >
                            {index + 1}
                          </div>

                          <div className="truncate">
                            <span className="font-bold text-xs text-[var(--ink)] block truncate">
                              {entry.displayName || (tx(isRTL, 'بازیکن', 'Player'))}
                            </span>
                            <span className="text-[11px] text-[var(--mute)] font-medium">
                              {entry.language}
                            </span>
                          </div>
                        </div>

                        <div className="text-end font-mono font-bold text-xs text-[var(--lapis)]">
                          {entry.score} <span className="text-[10px] text-[var(--mute)]">{tx(isRTL, 'امتیاز', 'PTS')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: DOWNLOADS & PACKAGES - Admin Only */}
          {activeTab === 'storage' && (
            <ContentStorageSettings isRTL={isRTL} currentUser={currentUser} />
          )}

          {activeTab === 'downloads' && isAdmin && (
            <div className="space-y-3.5 text-start">
              <AdminInsightsPanel isRTL={isRTL} />
              <div className="p-4 rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
                      <Download size={20} strokeWidth={2} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--ink)]">
                        {tx(isRTL, 'دانلود مستقیم فایل AAB (مخصوص گوگل پلی)', 'Download Google Play AAB (.aab)')}
                      </h4>
                      <span className="text-xs text-[var(--mute)] font-medium">
                        {tx(isRTL, 'آخرین نسخه از GitHub Releases • کمتر از ۱ مگابایت', 'Latest build from GitHub Releases • under 1 MB')}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    {tx(isRTL, 'آماده انتشار', 'Play Store Ready')}
                  </span>
                </div>

                <div className="text-xs text-[var(--mute)] space-y-0.5 font-mono bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                  <div><strong>Package:</strong> <code className="text-[var(--lapis)]">com.solonovate.dour</code></div>
                  <div><strong>Version:</strong> {tx(isRTL, 'شمارهٔ نسخه خودکار در هر ساخت', 'auto-incremented on every build')} • Min SDK: 24 (Android 7.0+) • Target SDK: 36</div>
                </div>

                <button
                  type="button"
                  disabled={downloadingFile === 'dor-zaban-google-play.aab'}
                  onClick={async () => {
                    sound.playClick();
                    // آخرین نسخهٔ ساخته‌شده در GitHub Actions (گردش‌کار android-release)
                    window.open('https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/releases/latest/download/dor-zaban.aab', '_blank', 'noopener');
                  }}
                  className="w-full h-11 bg-[var(--lapis)] hover:bg-[#1a38a0] text-white rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-98 transition-all cursor-pointer disabled:opacity-75"
                >
                  {downloadingFile === 'dor-zaban-google-play.aab' ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{tx(isRTL, 'در حال دریافت فایل AAB...', 'Downloading AAB...')}</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} strokeWidth={2} />
                      <span>{tx(isRTL, 'دانلود آخرین بستهٔ AAB برای گوگل پلی', 'Download latest Google Play AAB')}</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center text-[11px] font-semibold text-[var(--lapis)] hover:underline pt-0.5"
                >
                  {tx(isRTL, 'مشاهده صفحهٔ آخرین انتشار در GitHub Releases ↗', 'View latest release on GitHub Releases ↗')}
                </a>
              </div>

              {/* Direct APK Card */}
              <div className="p-4 rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center shrink-0">
                      <Smartphone size={20} strokeWidth={2} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--ink)]">
                        {tx(isRTL, 'دانلود مستقیم فایل APK اندروید', 'Direct Android APK Installer')}
                      </h4>
                      <span className="text-xs text-[var(--mute)] font-medium">
                        {tx(isRTL, 'نصب مستقیم روی گوشی برای تست • کمتر از ۱ مگابایت', 'Direct install for testing • under 1 MB')}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={downloadingFile === 'dor-zaban-v1.0.apk'}
                  onClick={async () => {
                    sound.playClick();
                    window.open('https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/releases/latest/download/dor-zaban.apk', '_blank', 'noopener');
                  }}
                  className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-98 transition-all cursor-pointer disabled:opacity-75"
                >
                  {downloadingFile === 'dor-zaban-v1.0.apk' ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{tx(isRTL, 'در حال دریافت فایل APK...', 'Downloading APK...')}</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} strokeWidth={2} />
                      <span>{tx(isRTL, 'دانلود آخرین APK برای تست', 'Download latest test APK')}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Public Google Maps Meetups & Venues Card */}
              <div className="p-4 rounded-[22px] bg-gradient-to-r from-teal-500/10 to-blue-500/10 border border-[var(--turq)]/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-[var(--turq)]/20 text-[var(--turq)] flex items-center justify-center shrink-0">
                      <MapPin size={20} strokeWidth={2} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--ink)]">
                        {tx(isRTL, 'نقشه دورهمی‌های حضوری اطراف (Google Maps)', 'Nearby In-Person Meetups Map')}
                      </h4>
                      <span className="text-xs text-[var(--mute)] font-medium">
                        {tx(isRTL, 'دورهمی‌های عمومی در کافه‌ها، کتابخانه‌ها و پارک‌ها', 'Public meetups at cafés, libraries & parks')}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--mute)] leading-relaxed font-normal">
                  {tx(isRTL, 'دورهمی‌های حضوری بازی «دور» در مکان‌های عمومی نزدیک خود را ببینید، به آن‌ها بپیوندید یا دورهمی جدید بسازید.', 'Browse in-person Dour meetups at public venues near you, join a session, or host your own.')}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (onOpenAdminMeetupMap) {
                      onOpenAdminMeetupMap();
                    }
                  }}
                  className="w-full h-11 bg-gradient-to-r from-[var(--turq)] to-[var(--lapis)] text-white rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-98 transition-all cursor-pointer"
                >
                  <MapPin size={16} strokeWidth={2} />
                  <span>{tx(isRTL, 'مشاهده نقشه و دورهمی‌های اطراف', 'Open Map & Nearby Meetups')}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: DATA SAFETY & PRIVACY */}
          {activeTab === 'privacy' && (
            <div className="space-y-3.5 text-start">
              {deleteSuccessMsg && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>{deleteSuccessMsg}</span>
                </div>
              )}
              {exportMsg && (
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-blue-600 shrink-0" />
                  <span>{exportMsg}</span>
                </div>
              )}

              {/* Data Safety Summary Card */}
              <div className="p-4 rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                  <ShieldCheck size={18} className="text-[var(--turq)]" />
                  <span>{tx(isRTL, 'شفافیت داده‌ها و امنیت گوگل‌پلی', 'Google Play Data Safety')}</span>
                </div>

                <div className="space-y-2 text-xs text-[var(--mute)] leading-relaxed">
                  <div className="flex items-start gap-2.5 bg-[var(--panel)] p-2.5 rounded-[16px] border border-[var(--line)]">
                    <Lock size={15} className="text-[var(--lapis)] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[var(--ink)] block font-semibold">{tx(isRTL, 'رمزنگاری کامل داده‌ها (HTTPS/TLS)', 'Encryption in Transit')}</strong>
                      {tx(isRTL, 'کلیه ارتباطات شبکه رمزگذاری شده و با استانداردهای فایربیس گوگل محافظت می‌شوند.', 'All data transferred between your device and Google cloud is encrypted.')}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[var(--panel)] p-2.5 rounded-[16px] border border-[var(--line)]">
                    <ShieldCheck size={15} className="text-[var(--turq)] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[var(--ink)] block font-semibold">{tx(isRTL, 'پردازش صوتی محلی (بدون ضبط صدا)', 'On-Device Audio Only')}</strong>
                      {tx(isRTL, 'میکروفون تنها برای تشخیص زنده تلفظ روی گوشی استفاده شده و هیچ صدایی در سرور ذخیره نمی‌شود. تشخیص صوت توسط سرویس گفتار مرورگر پردازش می‌شود و به اتصال اینترنت نیاز دارد.', 'Microphone audio is processed in real-time. No audio is recorded or stored on servers. Speech recognition is processed by the browser\'s speech service and needs internet.')}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[var(--panel)] p-2.5 rounded-[16px] border border-[var(--line)]">
                    <CheckCircle2 size={15} className="text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[var(--ink)] block font-semibold">{tx(isRTL, 'عدم فروش یا اشتراک داده', 'No 3rd-Party Data Selling')}</strong>
                      {tx(isRTL, 'اطلاعات شما با هیچ شبکه تبلیغاتی یا بازاریابی به اشتراک گذاشته نمی‌شود.', 'Your data is never sold, shared, or monetized with advertising networks.')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Data Export */}
              <div className="p-3.5 rounded-[20px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[var(--ink)]">
                    {tx(isRTL, 'استخراج و دانلود داده‌های من', 'Export My Data')}
                  </h4>
                  <p className="text-[11px] text-[var(--mute)]">
                    {tx(isRTL, 'دریافت نسخه JSON از سوابق و رکوردهای شما', 'Download JSON copy of your records & stats')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportData}
                  className="h-9 px-3.5 bg-[var(--panel)] hover:bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer"
                >
                  <FileDown size={14} />
                  <span>{tx(isRTL, 'دانلود داده‌ها', 'Export')}</span>
                </button>
              </div>

              {/* Reset Adaptive Learning Progress (Epic D2) */}
              <div className="p-4 rounded-[22px] bg-[var(--panel)] border border-[var(--line)] shadow-xs space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                  <RotateCcw size={16} className="text-[var(--turq)]" />
                  <span>{tx(isRTL, 'بازنشانی پیشرفت یادگیری و سطح تطبیقی', 'Reset Learning Progress & Adaptive State')}</span>
                </div>
                <p className="text-xs text-[var(--mute)] leading-relaxed">
                  {tx(isRTL, 'اگر می‌خواهید توانایی تخمینی شما و سختی کلمات از نو محاسبه شوند، می‌توانید پیشرفت یادگیری خود را بازنشانی کنید.', 'Reset your estimated ability and card memory calibration to start learning afresh.')}
                </p>

                {resetSuccessMessage ? (
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400 text-emerald-800 dark:text-emerald-300 text-xs font-bold text-center">
                    {resetSuccessMessage}
                  </div>
                ) : !isResetConfirmOpen ? (
                  <button
                    type="button"
                    onClick={() => setIsResetConfirmOpen(true)}
                    className="w-full h-10 bg-[var(--bg)] hover:bg-[var(--line)] text-[var(--ink)] border border-[var(--line)] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-98"
                  >
                    <RotateCcw size={14} className="text-[var(--turq)]" />
                    <span>{tx(isRTL, 'بازنشانی پیشرفت یادگیری من', 'Reset My Learning Progress')}</span>
                  </button>
                ) : (
                  <div className="p-3 bg-[var(--bg)] rounded-xl border border-amber-400 space-y-2">
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      {tx(isRTL, 'آیا از بازنشانی پیشرفت یادگیری مطمئن هستید؟ مدل توانایی و تاریخچه مرور کلمات بازنشانی خواهد شد.', 'Are you sure you want to reset your learning model and card review history?')}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const playerId = (typeof localStorage !== 'undefined' && localStorage.getItem('dor_device_id')) || 'single_player_user';
                          await resetPlayerProgress(playerId);
                          setResetSuccessMessage(tx(isRTL, 'پیشرفت یادگیری با موفقیت بازنشانی شد.', 'Learning progress successfully reset.'));
                          setIsResetConfirmOpen(false);
                          setTimeout(() => setResetSuccessMessage(null), 3000);
                        }}
                        className="flex-1 h-9 bg-amber-500 hover:bg-amber-600 text-white rounded-full text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RotateCcw size={14} />
                        <span>{tx(isRTL, 'بله، بازنشانی شود', 'Yes, Reset')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsResetConfirmOpen(false)}
                        className="px-4 h-9 bg-slate-200 dark:bg-zinc-800 text-[var(--ink)] rounded-full text-xs font-bold cursor-pointer"
                      >
                        {tx(isRTL, 'انصراف', 'Cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Account Deletion */}
              {currentUser ? (
                <div className="p-4 rounded-[22px] bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-400">
                    <ShieldAlert size={16} />
                    <span>{tx(isRTL, 'حذف دائمی حساب کاربری و داده‌ها', 'Permanent Account & Data Deletion')}</span>
                  </div>
                  <p className="text-xs text-rose-600/90 dark:text-rose-400/80 leading-relaxed font-normal">
                    {tx(isRTL, 'طبق قوانین گوگل‌پلی، شما در هر زمان می‌توانید حساب کاربری و تمامی سوابق خود را برای همیشه حذف نمایید.', 'Per Google Play policy, you can permanently delete your account and all associated cloud data at any time.')}
                  </p>

                  {!deleteConfirmOpen ? (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmOpen(true)}
                      className="w-full h-10 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                    >
                      <Trash2 size={15} />
                      <span>{tx(isRTL, 'درخواست حذف دائمی حساب', 'Delete Account & All Data')}</span>
                    </button>
                  ) : (
                    <div className="p-3 bg-white dark:bg-zinc-900 rounded-[16px] border border-rose-300 space-y-2.5">
                      <p className="text-xs font-bold text-rose-700">
                        {tx(isRTL, 'آیا کاملاً مطمئن هستید؟ این عمل غیرقابل بازگشت است و تمام رکوردهای ابری شما پاک خواهند شد.', 'Are you sure? This action is permanent and cannot be undone.')}
                      </p>
                      <p className="text-xs text-rose-600/90 dark:text-rose-400/80 leading-relaxed">
                        {tx(isRTL, 'اگر با همین حساب «دور» (تیک‌تاک) یا «میز خدا» (مافیا) هم بازی می‌کنید، اول داده‌هایتان را آنجا حذف کنید؛ حساب ورود این بازی‌ها یکی است.', 'If you also play Dour (Tik-Tak) or Miz Khoda (Mafia) with this account, delete your data there first: these games share one sign-in.')}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isDeletingAccount}
                          onClick={handleDeleteAccount}
                          className="flex-1 h-9 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                        >
                          {isDeletingAccount ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                          <span>{tx(isRTL, 'بله، حذف قطعی', 'Yes, Delete Permanently')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmOpen(false)}
                          className="px-4 h-9 bg-slate-100 dark:bg-zinc-800 text-[var(--ink)] rounded-full text-xs font-bold cursor-pointer"
                        >
                          {tx(isRTL, 'انصراف', 'Cancel')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-[18px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] text-center text-xs text-[var(--mute)]">
                  {tx(isRTL, 'شما به عنوان کاربر مهمان بازی می‌کنید و حسابی در سرور ثبت نشده است.', 'You are currently playing as a guest with no cloud account.')}
                </div>
              )}

              <div className="pt-1 text-center">
                <a
                  href="./privacy.html#delete-account"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[var(--lapis)] hover:underline inline-flex items-center gap-1 font-semibold"
                >
                  <span>{tx(isRTL, 'مشاهده شرایط حذف از وب و سیاست کامل حریم خصوصی', 'Web Data Deletion Form & Full Privacy Policy')}</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>
          )}

          {/* TAB: INSTALL ON MOBILE (PWA) - Full native inline tab, no nested popup */}
          {activeTab === 'install' && (
            <div className="space-y-3.5 text-start">
              {/* Install Status Header Card */}
              <div className="p-4 rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
                      <Smartphone size={20} strokeWidth={2} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--ink)]">
                        {tx(isRTL, 'نصب مستقیم روی گوشی (Android & iOS)', 'Install App on Mobile (PWA)')}
                      </h4>
                      <span className="text-xs text-[var(--mute)] font-medium">
                        {tx(isRTL, 'آفلاین، تمام‌صفحه و با سرعت فوق‌العاده', 'Offline, fast & standalone fullscreen')}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                    {isInstalled ? (tx(isRTL, 'نصب شده ✓', 'Installed ✓')) : (tx(isRTL, 'آماده نصب', 'Ready'))}
                  </span>
                </div>

                <p className="text-xs text-[var(--mute)] leading-relaxed font-normal">
                  {tx(isRTL, 'با نصب این وب‌اپلیکیشن روی گوشی خود، بازی به شکل یک اپلیکیشن بومی مستقل، تمام‌صفحه و بدون نوار آدرس مرورگر اجرا می‌شود.', 'Install this application directly on your home screen for standalone fullscreen launch and smooth offline play.')}
                </p>

                {isInstalled ? (
                  <div className="p-3 bg-[var(--panel)] border border-[var(--line)] text-emerald-600 rounded-[14px] flex items-center justify-center gap-2 font-bold text-xs shadow-xs">
                    <CheckCircle2 size={18} />
                    <span>{tx(isRTL, 'اپلیکیشن با موفقیت روی این دستگاه نصب شده است!', 'App is already installed on this device!')}</span>
                  </div>
                ) : (
                  <div>
                    {isInstallable && (
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playClick();
                          await install();
                        }}
                        className="w-full h-11 rounded-full bg-[var(--vermilion)] hover:bg-[#c94b2a] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 shadow-sm"
                      >
                        <Zap size={16} />
                        <span>{tx(isRTL, 'نصب مستقیم با یک کلیک', 'Instant 1-Click Install')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Android Chrome Instructions */}
              <div className="p-4 rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-2.5">
                <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-2">
                  <Sparkles size={16} className="text-[var(--vermilion)]" />
                  <span>{tx(isRTL, 'راهنمای نصب در مرورگر کروم اندروید (Chrome):', 'How to install in Chrome (Android):')}</span>
                </div>
                <div className="space-y-2 text-xs text-[var(--mute)] font-medium">
                  <div className="flex items-start gap-2 bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--bg)] text-[var(--ink)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">۱</span>
                    <span>{tx(isRTL, 'در بالای مرورگر روی منوی سه نقطه (⋮) ضربه بزنید.', 'Tap the 3-dot menu (⋮) in Chrome.')}</span>
                  </div>
                  <div className="flex items-start gap-2 bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--bg)] text-[var(--ink)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">۲</span>
                    <span>{tx(isRTL, 'گزینه «نصب برنامه» (Install app) یا «افزودن به صفحه اصلی» را بزنید.', 'Select "Install app" or "Add to Home screen".')}</span>
                  </div>
                  <div className="flex items-start gap-2 bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--bg)] text-[var(--ink)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">۳</span>
                    <span>{tx(isRTL, 'تایید کنید تا آیکون اپ به صفحه خانگی موبایل اضافه شود.', 'Confirm to add the app icon to your phone screen.')}</span>
                  </div>
                </div>
              </div>

              {/* iOS Safari Instructions */}
              <div className="p-4 rounded-[22px] bg-slate-50/80 dark:bg-slate-900/40 border border-[var(--line)] space-y-2.5">
                <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-2">
                  <Apple size={16} className="text-[var(--ink)]" />
                  <span>{tx(isRTL, 'راهنمای نصب در مرورگر سافاری آیفون (iOS):', 'How to install in Safari (iOS):')}</span>
                </div>
                <div className="space-y-2 text-xs text-[var(--mute)] font-medium">
                  <div className="flex items-start gap-2 bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--bg)] text-[var(--ink)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">۱</span>
                    <span>{tx(isRTL, 'در نوار پایین سافاری دکمه اشتراک‌گذاری (Share ⎋) را بزنید.', 'Tap the Share icon (⎋) in the bottom bar.')}</span>
                  </div>
                  <div className="flex items-start gap-2 bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--bg)] text-[var(--ink)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">۲</span>
                    <span>{tx(isRTL, 'گزینه «Add to Home Screen» (افزودن به صفحه اصلی) را انتخاب کنید.', 'Scroll and select "Add to Home Screen".')}</span>
                  </div>
                  <div className="flex items-start gap-2 bg-[var(--panel)] p-2.5 rounded-[14px] border border-[var(--line)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--bg)] text-[var(--ink)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">۳</span>
                    <span>{tx(isRTL, 'در بالا سمت راست روی Add ضربه بزنید.', 'Tap "Add" in the top-right corner.')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Material Design 3 Dialog Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-[var(--panel)] border-t border-[var(--line)] flex items-center justify-between text-xs">
          <a
            href="./privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--mute)] hover:text-[var(--ink)] flex items-center gap-1.5 font-medium transition-colors"
          >
            <ShieldCheck size={16} />
            <span>{tx(isRTL, 'حریم خصوصی', 'Privacy Policy')}</span>
          </a>
          <button 
            type="button"
            onClick={onClose}
            aria-label={tx(isRTL, 'بازگشت', 'Back')}
            className="px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[var(--ink)] text-xs font-semibold transition-all active:scale-95 cursor-pointer"
          >
            {tx(isRTL, 'بازگشت', 'Close')}
          </button>
        </div>

      </div>

      {/* Cute Avatar Picker Modal for Local Profile */}
      <AvatarPickerModal
        isOpen={isAvatarPickerOpen}
        onClose={() => setIsAvatarPickerOpen(false)}
        selectedAvatarId={localProfile.avatarId as AvatarId}
        onSelectAvatar={(avId) => {
          const updated = { ...localProfile, avatarId: avId };
          setLocalProfile(updated);
          saveLocalPlayerProfile(updated);
          sound.playSuccess();
        }}
        playerName={localProfile.name}
        language={language}
      />
    </div>
  );
};

export default UserProfileModal;

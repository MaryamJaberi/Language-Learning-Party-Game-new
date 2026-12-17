import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { TRANSLATIONS, NATIVE_LANGUAGE_NAMES } from '../translations';
import { TeamMascot } from '../components/Mascots';
import { sound } from '../soundManager';
import { auth, signInWithGoogle, logOut } from '../firebase';
import { User, onAuthStateChanged } from 'firebase/auth';
import InstallPromptModal from '../components/InstallPromptModal';
import { FlagIcon } from '../components/FlagIcon';
import { SUPPORTED_LANGUAGES } from '../constants';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { UserProfileModal } from '../components/lazyModals';
import { SoundHeaderButton } from '../components/SoundHeaderButton';
import ArcadeBackground from '../components/ArcadeBackground';
import {
  claimDailyChest,
  getLeagueMeta,
  getLifecyclePrompt,
  getRetentionProfile,
  updateNotificationPref,
  type RetentionProfile,
} from '../src/services/retentionService';
import { Bell, BellOff, Gift } from 'lucide-react';
import { BookOpenText, 
  Gamepad2, 
  Trophy, 
  BookOpen, 
  Sparkles, 
  Zap, 
  LogIn, 
  LogOut as LogOutIcon, 
  Globe, 
  CheckCircle,
  CloudCheck,
  Smartphone,
  Download,
  Mic,
  GraduationCap,
  History,
  Lock,
  X,
  ChevronRight,
  ChevronLeft,
  Users,
  User as UserIcon,
  ChevronDown,
  Award,
  Swords,
  Box,
  Bot,
  MapPin,
  Sun,
  Moon
} from 'lucide-react';
import { tUI, isRtlLang } from '../ui';
import {
  getThemePreferences,
  resolveThemeMode,
  toggleLightDarkMode,
  subscribeThemePreferences
} from '../themeManager';
import { GameSettings } from '../types';
import { CEFR_LEVELS, isAdminUser } from '../constants';
import { AICoachChatModal } from '../components/lazyModals';
import { MeetupMapModal } from '../components/lazyModals';
import { tx, txt } from '../i18n/runtime';

interface Props {
  language: Language;
  settings?: GameSettings;
  onUpdateSettings?: (s: GameSettings) => void;
  onLanguageChange: (l: Language) => void;
  onNext: () => void;
  onQuickStart?: () => void;
  onOpenBlitz?: () => void;
  onOpenSinglePlayer: () => void;
  onOpenDuel?: () => void;
  onOpenOnline: () => void;
  onOpenLeitner?: () => void;
  onOpenHistory: () => void;
  onOpenLeaderboard?: () => void;
  onOpenHelp?: () => void;
  onOpenDictionary?: () => void;
  onResumeSession?: () => void;
  onDiscardSession?: () => void;
}

const IntroScreen: React.FC<Props> = ({ 
  language, 
  settings,
  onUpdateSettings,
  onLanguageChange, 
  onNext, 
  onQuickStart,
  onOpenBlitz,
  onOpenSinglePlayer,
  onOpenDuel,
  onOpenOnline,
  onOpenLeitner,
  onOpenHistory, 
  onOpenHelp,
  onOpenDictionary,
  onResumeSession,
  onDiscardSession
}) => {
  const t = tUI(language);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [mascotBounce, setMascotBounce] = useState(false);
  const [partyEmote, setPartyEmote] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [retProfile, setRetProfile] = useState<RetentionProfile>(() => getRetentionProfile());
  const [chestToast, setChestToast] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => { setAvatarFailed(false); }, [user?.photoURL]);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [isGameModeModalOpen, setIsGameModeModalOpen] = useState(false);
  const [isHistoryLoginModalOpen, setIsHistoryLoginModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<'records' | 'leaderboard'>('records');
  const [isAdminMeetupMapOpen, setIsAdminMeetupMapOpen] = useState(false);
  const [isAICoachOpen, setIsAICoachOpen] = useState(false);
  const [isPartyChoiceModalOpen, setIsPartyChoiceModalOpen] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveThemeMode(getThemePreferences().mode)
  );

  useEffect(() => {
    return subscribeThemePreferences((_prefs, resolved) => {
      setResolvedTheme(resolved);
    });
  }, []);

  // Check for restorable game session saved in localStorage
  const [savedSession, setSavedSession] = useState<{ round: number; maxRounds: number; timestamp: number } | null>(() => {
    try {
      const raw = localStorage.getItem('dour_active_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.timestamp && (Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000)) {
        return {
          round: parsed.currentRound || 1,
          maxRounds: parsed.settings?.roundsCount || 3,
          timestamp: parsed.timestamp
        };
      }
    } catch {}
    return null;
  });

  // Animated gentle guide invitation nudge
  const [hasSeenGuideNudge, setHasSeenGuideNudge] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dor_guide_nudge_seen') === 'true';
    } catch {
      return false;
    }
  });

  const handleOpenHelpWithNudge = () => {
    sound.playClick();
    setHasSeenGuideNudge(true);
    try {
      localStorage.setItem('dor_guide_nudge_seen', 'true');
    } catch {}
    onOpenHelp?.();
  };

  const currentLangInfo = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];
  const currentCefr = (settings?.cefrLevel && settings.cefrLevel !== 'all') ? settings.cefrLevel : 'A1';
  const activeCefrInfo = CEFR_LEVELS.find(l => l.id === currentCefr) || CEFR_LEVELS[0];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Listen for PWA beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Check if running in standalone PWA mode
    if (typeof window !== 'undefined') {
      const isStandaloneMedia = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
      if (isStandaloneMedia || (navigator as any)?.standalone) {
        setIsAppInstalled(true);
      }
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const isRTL = isRtlLang(language);

  const handleMascotClick = () => {
    sound.playCorrect();
    setMascotBounce(true);
    setTimeout(() => setMascotBounce(false), 400);
  };

  const handleGoogleAuth = async () => {
    sound.playClick();
    if (user) {
      await logOut();
    } else {
      setIsAuthLoading(true);
      try {
        await signInWithGoogle();
      } catch (e) {
        console.error(e);
      } finally {
        setIsAuthLoading(false);
      }
    }
  };

  const handleOpenInstall = () => {
    sound.playClick();
    setIsInstallModalOpen(true);
  };

  const handleHistoryClick = () => {
    sound.playClick();
    setProfileInitialTab('history');
    setIsProfileModalOpen(true);
  };

  const handleLoginForHistory = async (mode: 'auto' | 'redirect' = 'auto') => {
    setIsAuthLoading(true);
    try {
      const loggedUser = await signInWithGoogle({ mode });
      if (loggedUser) {
        setIsHistoryLoginModalOpen(false);
        onOpenHistory();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAuthLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md sm:max-w-lg md:max-w-xl mx-auto h-full min-h-0 flex-1 flex flex-col items-center justify-between p-3.5 sm:p-4 text-center select-none overflow-y-auto overscroll-contain bg-[var(--bg)] text-[var(--ink)] font-ui relative" dir={((isRTL ? 'rtl' : 'ltr'))}>
      {/* Retro Arcade Ambient Background (Exclusive to Intro Page) */}
      <ArcadeBackground />
      
      {/* Top Bar: Material 3 Top App Bar (44x44dp Touch Targets, Symmetrical Spacing) */}
      <div className="w-full max-w-sm sm:max-w-md flex items-center justify-between px-1 mb-3 shrink-0 gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Language button: Flag icon (Unified Circular Action) */}
          <button
            id="header-language-btn"
            data-testid="header-language-btn"
            type="button"
            onClick={() => {
              sound.playClick();
              setIsLanguageModalOpen(true);
            }}
            className="w-11 h-11 flex items-center justify-center bg-[var(--panel)] hover:bg-[var(--lapis-soft)] rounded-full border border-[var(--line)] shadow-xs text-xs font-bold text-[var(--ink)] active:scale-95 transition-all cursor-pointer shrink-0"
            title={`${t.changeLanguage} (${currentLangInfo.nativeName || currentLangInfo.name})`}
            aria-label={t.changeLanguage || (tx(isRTL, 'تغییر زبان', 'Change Language'))}
          >
            <FlagIcon language={language} size={22} />
          </button>

          {/* Quick Day / Night Theme Toggle */}
          <button
            id="header-theme-btn"
            data-testid="header-theme-btn"
            type="button"
            onClick={() => {
              sound.playClick();
              const next = toggleLightDarkMode();
              setResolvedTheme(resolveThemeMode(next.mode));
            }}
            className="w-11 h-11 flex items-center justify-center bg-[var(--panel)] hover:bg-[var(--lapis-soft)] rounded-full border border-[var(--line)] shadow-xs text-[var(--ink)] active:scale-95 transition-all cursor-pointer shrink-0"
            title={
              resolvedTheme === 'dark'
                ? tx(isRTL, 'تغییر به حالت روز', 'Switch to Light Mode')
                : tx(isRTL, 'تغییر به حالت شب', 'Switch to Dark Mode')
            }
            aria-label={
              resolvedTheme === 'dark'
                ? tx(isRTL, 'تغییر به حالت روز', 'Switch to Light Mode')
                : tx(isRTL, 'تغییر به حالت شب', 'Switch to Dark Mode')
            }
          >
            {resolvedTheme === 'dark' ? (
              <Sun size={19} className="text-[var(--saffron)]" />
            ) : (
              <Moon size={19} className="text-[var(--lapis)]" />
            )}
          </button>
        </div>

        {/* Top Controls: Sound, Help, AI Coach, Map & Profile (Unified 44x44dp Circular Chrome) */}
        <div className="flex items-center gap-2">
          {/* Sound Mute / Unmute Button */}
          <SoundHeaderButton variant="icon-only" language={language} className="w-11 h-11 p-0 justify-center rounded-full border border-[var(--line)] bg-[var(--panel)] hover:bg-[var(--lapis-soft)] shadow-xs active:scale-95 transition-all" />

          {/* Help / Guide button */}
          <button
            id="header-guide-btn"
            onClick={handleOpenHelpWithNudge}
            aria-label={t.guide || (tx(isRTL, 'راهنما', 'Guide'))}
            className="w-11 h-11 flex items-center justify-center bg-[var(--panel)] hover:bg-[var(--lapis-soft)] text-[var(--ink)] border border-[var(--line)] rounded-full shadow-xs active:scale-95 transition-all cursor-pointer relative"
            title={t.gameRules || (tx(isRTL, 'راهنمای بازی', 'Game Rules'))}
          >
            <BookOpen size={20} className={!hasSeenGuideNudge ? 'text-[var(--lapis)]' : ''} />
            {!hasSeenGuideNudge && (
              <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-[var(--saffron)] border-2 border-[var(--panel)]" />
            )}
          </button>

          {/* AI Coach & Referee Button (Gemini AI) */}
          <button
            id="header-ai-coach-btn"
            onClick={() => {
              sound.playClick();
              setIsAICoachOpen(true);
            }}
            aria-label={tx(isRTL, 'مربی و داور هوشمند دور (Gemini AI)', 'Turn AI Coach & Game Referee (Gemini AI)')}
            className="w-11 h-11 flex items-center justify-center bg-[var(--panel)] hover:bg-[var(--lapis-soft)] text-[var(--saffron)] border border-[var(--line)] rounded-full shadow-xs active:scale-95 transition-all cursor-pointer relative"
            title={tx(isRTL, 'مربی هوشمند و داور بازی دور (Gemini AI)', 'Turn AI Coach & Game Referee (Gemini AI)')}
          >
            <Bot size={20} className="text-[var(--saffron)]" />
          </button>

          {/* User Profile button (Hosts History, Records & Leaderboard) */}
          <button
            id="header-profile-btn"
            onClick={handleHistoryClick}
            aria-label={t.userProfileTitle || (tx(isRTL, 'پروفایل کاربری', 'User Profile'))}
            className="w-11 h-11 flex items-center justify-center bg-[var(--panel)] hover:bg-[var(--lapis-soft)] text-[var(--ink)] border border-[var(--line)] rounded-full shadow-xs active:scale-95 transition-all cursor-pointer relative"
            title={t.userProfileTitle || (tx(isRTL, 'پروفایل کاربری', 'User Profile'))}
          >
            {user?.photoURL && !avatarFailed ? (
              <img
                src={user.photoURL}
                alt="avatar"
                onError={() => setAvatarFailed(true)}
                className="w-7 h-7 rounded-full border border-[var(--line)] object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UserIcon size={20} />
            )}
            {/* Small status dot if logged in */}
            {user && (
              <span className="absolute top-1 end-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[var(--panel)]" />
            )}
          </button>
        </div>
      </div>

      {/* Friendly, Calm Guide Invitation Nudge */}
      {!hasSeenGuideNudge && (
        <div 
          onClick={handleOpenHelpWithNudge}
          className="w-full max-w-sm sm:max-w-md mx-auto mb-2.5 p-2.5 rounded-2xl bg-[var(--panel)] border border-[var(--line)] hover:border-[var(--lapis)] shadow-xs flex items-center justify-between gap-2.5 cursor-pointer transition-all active:scale-[0.98] group animate-fade-in"
        >
          <div className="flex items-center gap-2.5 min-w-0 text-start">
            <div className="w-8 h-8 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
              <BookOpen size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-[var(--ink)] flex items-center gap-1.5 truncate">
                <span>{tx(isRTL, 'با ۴ سبک جذاب بازی «دور» آشنا شوید!', 'Discover the 4 exciting game modes!')}</span>
              </div>
              <div className="text-[10px] text-[var(--mute)] font-medium truncate">
                {tx(isRTL, 'دورهمی تیمی • دوئل دونفره • چالش تک‌نفره • جعبه لایتنر', 'Team Party • 2P Duel • Single-Player • Leitner Box')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[10px] bg-[var(--lapis)] text-white font-black px-2.5 py-1 rounded-lg shadow-2xs group-hover:brightness-110 flex items-center gap-1">
              <span>{tx(isRTL, 'راهنما', 'Guide')}</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setHasSeenGuideNudge(true);
                try {
                  localStorage.setItem('dor_guide_nudge_seen', 'true');
                } catch {}
              }}
              className="p-1 rounded-full text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--line)]/50 cursor-pointer"
              aria-label={t.dismiss || (tx(isRTL, 'رد کردن', 'Dismiss'))}
              title={t.dismiss || (tx(isRTL, 'رد کردن', 'Dismiss'))}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Hero Modern Card Area (Material Design 3 Surface Container) — mt-auto here and mb-auto on the modes keep hero and modes together, centred, instead of two islands with a big gap */}
      <div className="relative w-full max-w-sm sm:max-w-md mx-auto mt-auto shrink-0">
        <div className="bg-[var(--panel)] border border-[var(--line)] p-5 sm:p-6 text-center flex flex-col justify-center min-h-[170px] sm:min-h-[185px] rounded-[24px] shadow-sm transition-all">
          {/* Interactive Mascot & Hero Title */}
          <div className="py-1 flex flex-col items-center">
            {/* Mascot Character with bouncy party feel */}
            <div 
              onClick={handleMascotClick}
              className="cursor-pointer transition-transform hover:scale-105 active:scale-95 inline-block relative mb-2.5 select-none"
              title={tx(isRTL, 'برای شادی بزن روی کاراکتر!', 'Tap mascot for party cheer!')}
            >
              <TeamMascot color="BLUE" size={60} className={mascotBounce ? 'animate-bounce' : ''} />
              {partyEmote && (
                <span className="absolute -top-3 -right-2 text-2xl animate-ping select-none">{partyEmote}</span>
              )}
            </div>

            <h1 className="text-4xl sm:text-5xl font-black text-[var(--ink)] leading-none tracking-tight font-display mb-1.5">
              {t.title || 'دور'}
            </h1>
            <h2 className="text-sm sm:text-base font-bold text-[var(--lapis)] leading-snug font-display max-w-xs mx-auto">
              {t.subtitle || (tx(isRTL, 'هیجان حدس کلمات و یادگیری زبان', 'Word Guessing Party Game'))}
            </h2>
          </div>
        </div>
      </div>

      {/* 3 EQUAL-VALUE GAME MODES (سه حالت بازی هم‌ارزش) */}
      <div className="w-full max-w-sm sm:max-w-md space-y-2.5 mt-4 mb-auto shrink-0 font-ui">
        {/* RECOVERY BANNER: Resume previous active session */}
        {savedSession && (
          <div className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-amber-500/15 border border-amber-500/35 text-start space-y-2 animate-fade-in shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History size={16} className="text-amber-600 shrink-0" />
                <span className="text-xs sm:text-sm font-black text-[var(--ink)]">
                  {(t.resumePrevMatch || (tx(isRTL, 'ادامه بازی قبلی ({round}/{total})', 'Resume Previous Match ({round}/{total})')))
                    .replace('{round}', String(savedSession.round))
                    .replace('{total}', String(savedSession.maxRounds))}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('dour_active_session');
                  } catch {}
                  setSavedSession(null);
                  onDiscardSession?.();
                }}
                className="text-xs font-bold text-[var(--mute)] hover:text-rose-500 p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center"
                title={t.startFreshBtn || (tx(isRTL, 'شروع از نو', 'Discard'))}
              >
                <X size={15} />
              </button>
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onResumeSession?.();
                }}
                className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-98 transition-all"
              >
                <span>{t.resumeMatchBtn || (tx(isRTL, 'ادامه بازی', 'Resume Match'))}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('dour_active_session');
                  } catch {}
                  setSavedSession(null);
                  onDiscardSession?.();
                }}
                className="min-h-[44px] py-2 px-3 rounded-xl bg-[var(--panel)] hover:bg-[var(--line)] border border-[var(--line)] text-[var(--mute)] font-bold text-xs cursor-pointer flex items-center justify-center"
              >
                <span>{t.startFreshBtn || (tx(isRTL, 'شروع از نو', 'Start Fresh'))}</span>
              </button>
            </div>
          </div>
        )}

        {/* SOLO-FIRST HERO: Retention Progress, Daily Quests, Micro-Word Notifications & Dead-Time Instant Play */}
        <div
          data-testid="intro-retention-strip"
          className="w-full rounded-2xl border border-[var(--lapis)]/25 bg-[var(--panel)] p-3 shadow-xs space-y-2.5 text-start"
        >
          {(() => {
            const lifecycleMsg = getLifecyclePrompt(retProfile, isRTL);
            const league = getLeagueMeta(retProfile.trophies || 0);
            const dq = retProfile.dailyQuests;
            const allQuestsDone = Boolean(dq && dq.quests.every((q) => q.progress >= q.target));
            const notifOn = Boolean(retProfile.notificationPref?.enabled);

            const handleToggleNotifications = () => {
              sound.playClick();
              const nextEnabled = !notifOn;
              const sampleMicroWords = [
                { title: tx(isRTL, '💡 کلمهٔ امروز: Een glas thee', '💡 Word of the Day: Een glas thee'), body: tx(isRTL, 'یک استکان چای — لمس کن تا تلفظش را بشنوی', 'A glass of tea — tap to practice!') },
                { title: tx(isRTL, '💡 نکتهٔ سریع: Centraal Station', '💡 Quick Tip: Centraal Station'), body: tx(isRTL, 'ایستگاه مرکزی قطار — ۶۰ ثانیه تمرین؟', 'Central Station — 60s practice?') },
                { title: tx(isRTL, '💡 عبارت روز: Tot morgen!', '💡 Daily Phrase: Tot morgen!'), body: tx(isRTL, 'تا فردا! — استریکت را زنده نگه دار', 'See you tomorrow! Keep your streak alive') },
              ];
              const updated = updateNotificationPref({ enabled: nextEnabled }, sampleMicroWords, isRTL);
              setRetProfile(updated);
              setChestToast(
                nextEnabled
                  ? tx(isRTL, '🔔 نوتیف کلمهٔ روز (۳ بار در روز) و نجات استریک فعال شد!', '🔔 Daily micro-words (3x/day) & streak rescue enabled!')
                  : tx(isRTL, 'نوتیفیکیشن روزانه خاموش شد.', 'Daily reminders turned off.')
              );
              window.setTimeout(() => setChestToast(null), 3200);
            };

            const handleClaimChest = () => {
              sound.playWinner();
              const { claimed, profile: nextP } = claimDailyChest();
              if (claimed) {
                setRetProfile(nextP);
                setChestToast(tx(isRTL, '🎁 صندوقچه باز شد! +۱ فریز استریک ❄️ و +۴۰ کاپ 🏆', '🎁 Chest opened! +1 Streak Freeze ❄️ & +40 Trophies 🏆'));
                window.setTimeout(() => setChestToast(null), 3500);
              }
            };

            return (
              <>
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--saffron-soft)] text-[var(--ink)] text-[11px] font-black">
                      <span>🔥</span>
                      <span>{tx(isRTL, `${retProfile.dailyStreak} روز`, `${retProfile.dailyStreak}d`)}</span>
                    </span>
                    <span
                      title={tx(isRTL, 'فریز استریک: اگر یک روز یادت رفت، استریکت را نجات می‌دهد', 'Streak Freeze protects a missed day')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-black"
                    >
                      <span>❄️</span>
                      <span>{retProfile.streakFreezes ?? 1}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--turq-soft)] text-[var(--ink)] text-[11px] font-black">
                      <span>{league.icon}</span>
                      <span>{retProfile.trophies ?? 0}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid="intro-notif-toggle-btn"
                    onClick={handleToggleNotifications}
                    title={tx(isRTL, 'ارسال روزانه ۲–۳ کلمه و یادآور استریک در نوتیفیکیشن', 'Daily 2–3 micro-words & streak rescue notifications')}
                    className={`min-h-[30px] px-2.5 py-1 rounded-full border text-[10.5px] font-black flex items-center gap-1 cursor-pointer active:scale-95 transition-all ${
                      notifOn
                        ? 'bg-[var(--lapis)] border-[var(--lapis)] text-white'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {notifOn ? <Bell size={12} /> : <BellOff size={12} />}
                    <span>{notifOn ? tx(isRTL, 'کلمهٔ روز فعال', 'Daily Tips On') : tx(isRTL, 'نوتیف کلمهٔ روز', 'Daily Tips')}</span>
                  </button>
                </div>

                {/* Instant Dead-Time Action Buttons (Solo 15s + 60s Instant Blitz) */}
                <div className="grid grid-cols-2 gap-2">
                  {onQuickStart && (
                    <button
                      type="button"
                      data-testid="intro-quick-start-btn"
                      onClick={() => {
                        sound.playStartGame();
                        onQuickStart();
                      }}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-xs font-black flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                    >
                      <Sparkles size={14} />
                      <span>{tx(isRTL, 'شروع فوری (۱۵ ثانیه)', 'Quick Play (15s)')}</span>
                    </button>
                  )}
                  {onOpenBlitz && (
                    <button
                      type="button"
                      data-testid="intro-blitz-btn"
                      onClick={() => {
                        sound.playStartGame();
                        onOpenBlitz();
                      }}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-[var(--saffron)] hover:brightness-105 text-[var(--on-saffron)] text-xs font-black flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                    >
                      <Zap size={14} />
                      <span>{tx(isRTL, 'دوئل ۶۰ ثانیه‌ای ⚡', '60s Blitz ⚡')}</span>
                    </button>
                  )}
                </div>

                {/* 3 Daily Quests Mini Progress */}
                {dq && (
                  <div className="space-y-1 pt-0.5" data-testid="intro-daily-quests">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-black text-[var(--mute)]">
                        {tx(isRTL, 'مأموریت‌های امروز', "Today's Quests")}
                      </span>
                      {allQuestsDone && !dq.chestClaimed && (
                        <button
                          type="button"
                          data-testid="claim-daily-chest-btn"
                          onClick={handleClaimChest}
                          className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1 animate-pulse cursor-pointer"
                        >
                          <Gift size={11} />
                          <span>{tx(isRTL, 'باز کردن صندوقچه 🎁', 'Claim Chest 🎁')}</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {dq.quests.map((q) => {
                        const done = q.progress >= q.target;
                        return (
                          <div
                            key={q.id}
                            className={`rounded-lg border px-1.5 py-1 text-[10px] font-bold leading-tight ${
                              done
                                ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)]'
                            }`}
                          >
                            <div className="truncate">{tx(isRTL, q.titleFa, q.titleEn)}</div>
                            <div className="text-[9.5px] font-black mt-0.5">
                              {done ? '✓' : `${q.progress}/${q.target}`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-[var(--mute)] font-bold leading-snug">
                  {chestToast || lifecycleMsg}
                </p>
              </>
            );
          })()}
        </div>

        {/* SOLO LEARNING SECTION (Priority #1) */}
        <div
          id="intro-single-player-btn"
          role="button"
          tabIndex={0}
          aria-label={t.soloChallengeTitle || (tx(isRTL, 'چالش انفرادی و یادگیری', 'Solo Challenge'))}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sound.playClick(); onOpenSinglePlayer(); } }}
          onClick={() => {
            sound.playClick();
            onOpenSinglePlayer();
          }}
          className="group relative w-full min-h-[66px] p-3.5 sm:p-4 rounded-2xl bg-[var(--panel)] hover:bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--turq)] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-2.5 text-start"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[var(--turq-soft)] text-[var(--turq)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <GraduationCap size={22} />
            </div>
            <span className="text-base sm:text-lg font-black text-[var(--ink)] leading-tight truncate">
              {t.soloChallengeTitle || (tx(isRTL, 'چالش انفرادی و یادگیری', 'Solo Challenge'))}
            </span>
          </div>

          <div className="text-[var(--mute)] group-hover:text-[var(--turq)] transition-colors flex items-center justify-center shrink-0">
            {isRTL ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </div>
        </div>

        {/* دیکشنری تصویری */}
        {onOpenDictionary && (
          <button
            type="button"
            id="intro-dictionary-btn"
            onClick={() => {
              sound.playClick();
              onOpenDictionary();
            }}
            className="group w-full min-h-[60px] px-3.5 py-3 rounded-2xl bg-[var(--panel)]/85 hover:bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--lapis)] shadow-xs transition-all cursor-pointer flex items-center justify-between gap-2.5 text-start"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
                <BookOpenText size={19} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-black text-[var(--ink)] leading-tight truncate">{tx(isRTL, 'دیکشنری تصویری', 'Picture dictionary')}</span>
                <span className="block text-[11px] text-[var(--mute)] font-medium leading-tight truncate">{tx(isRTL, 'واژه‌ها، جمله‌ها و گفت‌وگوها با تلفظ آهسته', 'Words, sentences & dialogues with slow audio')}</span>
              </span>
            </span>
            <span className="text-[var(--mute)] group-hover:text-[var(--lapis)] shrink-0">{isRTL ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</span>
          </button>
        )}

        {/* GROUP & PARTY SECTION (Includes Nearby Meetups Map!) */}
        <div className="w-full pt-1 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-black text-[var(--mute)]">
              {tx(isRTL, 'بازی دورهمی و چندنفره', 'Party & Multiplayer')}
            </span>
            <button
              type="button"
              id="party-meetup-map-btn"
              data-testid="party-meetup-map-btn"
              onClick={() => {
                sound.playClick();
                setIsAdminMeetupMapOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--turq-soft)] text-[var(--turq)] border border-[var(--turq)]/30 text-[10.5px] font-black cursor-pointer active:scale-95 transition-all"
            >
              <MapPin size={12} />
              <span>{tx(isRTL, 'نقشهٔ دورهمی‌های اطراف', 'Nearby Meetups Map')}</span>
            </button>
          </div>

          <div
            id="intro-party-btn"
            role="button"
            tabIndex={0}
            aria-label={t.startNewGame || (tx(isRTL, 'شروع بازی دورهمی', 'Start New Game'))}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sound.playStartGame(); onNext(); } }}
            onClick={() => {
              sound.playStartGame();
              onNext();
            }}
            className="group relative w-full min-h-[60px] p-3.5 rounded-2xl bg-[var(--panel)] hover:bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--lapis)] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-2.5 text-start"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Users size={20} />
              </div>
              <span className="text-sm sm:text-base font-black text-[var(--ink)] leading-tight truncate">
                {t.startNewGame || (tx(isRTL, 'شروع بازی دورهمی', 'Start New Game'))}
              </span>
            </div>

            <div className="text-[var(--mute)] group-hover:text-[var(--lapis)] transition-colors flex items-center justify-center shrink-0">
              {isRTL ? <ChevronLeft size={19} /> : <ChevronRight size={19} />}
            </div>
          </div>

          <div
            id="intro-duel-btn"
            role="button"
            tabIndex={0}
            aria-label={t.duelModeTitle || (tx(isRTL, 'دوئل سرعتی دونفره', '1v1 Speed Duel'))}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sound.playClick(); onOpenDuel?.(); } }}
            onClick={() => {
              sound.playClick();
              onOpenDuel?.();
            }}
            className="group relative w-full min-h-[60px] p-3.5 rounded-2xl bg-[var(--panel)] hover:bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--vermilion)] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-2.5 text-start"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--vermilion-soft)] text-[var(--vermilion)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Swords size={20} />
              </div>
              <span className="text-sm sm:text-base font-black text-[var(--ink)] leading-tight truncate">
                {t.duelModeTitle || (tx(isRTL, 'دوئل سرعتی دونفره', '1v1 Speed Duel'))}
              </span>
            </div>

            <div className="text-[var(--mute)] group-hover:text-[var(--vermilion)] transition-colors flex items-center justify-center shrink-0">
              {isRTL ? <ChevronLeft size={19} /> : <ChevronRight size={19} />}
            </div>
          </div>
        </div>

        {/* Legal, Privacy Policy & Styled Version Badge */}
        <div className="flex items-center justify-center gap-2.5 pt-1.5 text-xs text-[var(--mute)] font-medium">
          <button
            type="button"
            onClick={() => {
              setProfileInitialTab('privacy');
              setIsProfileModalOpen(true);
            }}
            className="hover:text-[var(--ink)] underline underline-offset-4 transition-colors cursor-pointer py-1 px-1.5"
          >
            {t.privacyPolicy || (tx(isRTL, 'حریم خصوصی', 'Privacy Policy'))}
          </button>
          <span>•</span>
          <a
            href="./privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--ink)] underline underline-offset-4 transition-colors cursor-pointer py-1 px-1.5"
          >
            {t.webPolicy || (tx(isRTL, 'نسخه وب', 'Web Policy'))}
          </a>
          <span>•</span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setProfileInitialTab('privacy');
              setIsProfileModalOpen(true);
            }}
            title={tx(isRTL, 'نسخه ۱.۲.۰ — طراحی رفتار، شروع فوری ۱۵ ثانیه‌ای، مرور پایان دور و گزینه‌های هوشمند', 'v1.2.0 — Behavioral retention, 15s quick-start, post-round review & smart distractors')}
            className="px-2 py-0.5 rounded-full bg-[var(--panel)] border border-[var(--line)] text-[10.5px] font-mono font-bold text-[var(--mute)] hover:text-[var(--lapis)] hover:border-[var(--lapis)] transition-colors cursor-pointer"
          >
            {tx(isRTL, 'نسخه ۱.۲.۰', 'v1.2.0')}
          </button>
        </div>
      </div>

      {/* Install Prompt & Guide Modal */}
      <InstallPromptModal
        language={language}
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onInstalled={() => setIsAppInstalled(true)}
        currentUser={user}
      />

      {/* User Profile, Personal Records & Leaderboard Modal */}
      <UserProfileModal
        language={language}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={user}
        onAuthChange={(u) => setUser(u)}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        initialTab={profileInitialTab}
        onOpenLeitner={onOpenLeitner}
        onOpenAdminMeetupMap={() => {
          setIsProfileModalOpen(false);
          setIsAdminMeetupMapOpen(true);
        }}
      />

      {/* Full 38+ Language Picker Modal */}
      <LanguagePickerModal
        isOpen={isLanguageModalOpen}
        onClose={() => setIsLanguageModalOpen(false)}
        selectedLanguage={language}
        onSelectLanguage={(lang) => {
          onLanguageChange(lang);
          setIsLanguageModalOpen(false);
        }}
        mode="single"
        title={t.languageSelectTitle || (tx(isRTL, 'انتخاب زبان برنامه و بازی', 'Select App & Game Language'))}
        subtitle={t.all38Languages || (tx(isRTL, 'پشتیبانی از بیش از ۳۵ زبان دنیا', 'Over 35 supported languages'))}
        isRTL={isRTL}
      />

      {/* Game Mode Selection Modal */}
      {isGameModeModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-ui"
          dir={((isRTL ? 'rtl' : 'ltr'))}
          onClick={() => setIsGameModeModalOpen(false)}
        >
          <div 
            className="w-full max-w-md bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-[var(--shadow)] overflow-hidden text-[var(--ink)] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[var(--panel)] p-4 flex items-center justify-between border-b border-[var(--line)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--saffron)] text-[var(--ink)] flex items-center justify-center font-bold shadow-[var(--shadow-sm)] border border-[var(--line)]">
                  <Gamepad2 size={20} />
                </div>
                <div className="text-start">
                  <h2 className="text-base sm:text-lg font-bold font-display tracking-tight text-[var(--ink)]">
                    {t.chooseGameMode || (tx(isRTL, 'نوع بازی را انتخاب کنید', 'Choose Game Mode'))}
                  </h2>
                  <p className="text-[11px] text-[var(--mute)] font-medium">
                    {t.selectChallengeMode || (tx(isRTL, 'حالت مسابقه مورد نظر خود را آغاز نمایید', 'Select your preferred challenge mode'))}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                aria-label={t.close || (tx(isRTL, 'بستن', 'Close'))}
                title={t.close || (tx(isRTL, 'بستن', 'Close'))}
                onClick={() => {
                  sound.playClick();
                  setIsGameModeModalOpen(false);
                }}
                className="w-8 h-8 rounded-full bg-[var(--bg)] hover:bg-[var(--panel)] border border-[var(--line)] text-[var(--ink)] flex items-center justify-center transition-transform active:scale-95"
              >
                <X size={16} />
              </button>
            </div>

            {/* Mode Cards */}
            <div className="p-3.5 space-y-2.5 max-h-[75vh] overflow-y-auto">
              
              {/* Option 1: Pass & Play / Local Party */}
              <div 
                onClick={() => {
                  sound.playStartGame();
                  setIsGameModeModalOpen(false);
                  onNext();
                }}
                className="p-3 bg-[var(--bg)] hover:bg-[var(--panel)] border border-[var(--line)] rounded-[18px] cursor-pointer transition-all active:scale-[0.98] shadow-[var(--shadow-sm)] flex flex-col gap-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[var(--saffron)] text-[var(--ink)] flex items-center justify-center font-bold">
                      <Users size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink)]">
                        {t.localPartyMode || (tx(isRTL, '۱. بازی دورهمی تیمی', '1. Team Party Game'))}
                      </h3>
                      <span className="text-[10px] text-[var(--teal)] font-bold">
                        {t.localPartyDesc || (tx(isRTL, '۲ تا ۸ بازیکن • مسابقه تیمی دورهمی', '2 to 8 players • Team match'))}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-[var(--saffron)] text-[var(--ink)] px-2.5 py-1 rounded-xl shadow-[var(--shadow-sm)] border border-[var(--line)]">
                    {t.start || (tx(isRTL, 'شروع ➔', 'Start ➔'))}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--mute)] font-medium leading-relaxed text-start">
                  {t.localPartySub || (tx(isRTL, 'مسابقه جذاب تیمی! تایمر زنگ‌دار، چرخ شانس موضوعات و کارت‌های واژگان برای دورهمی‌های پرشور دوستانه و خانوادگی.', 'Energetic team match! Buzzer timer, category wheel, and vocabulary cards for friends and family gatherings.'))}
                </p>
              </div>

              {/* Option 2: Single Player Comprehensive Study & Practice */}
              <div 
                onClick={() => {
                  sound.playClick();
                  setIsGameModeModalOpen(false);
                  onOpenSinglePlayer();
                }}
                className="p-3 bg-[var(--bg)] hover:bg-[var(--panel)] border border-[var(--line)] rounded-[18px] cursor-pointer transition-all active:scale-[0.98] shadow-[var(--shadow-sm)] flex flex-col gap-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[var(--vermilion)] text-white flex items-center justify-center font-bold">
                      <GraduationCap size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink)]">
                        {t.singlePlayer || (tx(isRTL, '۲. یادگیری و تمرین تک‌نفره', '2. Solo Study & Practice'))}
                      </h3>
                      <span className="text-[10px] text-[var(--teal)] font-bold">
                        {t.singlePlayerSub || (tx(isRTL, 'فلش‌کارت، تستی، تایپ، تلفظ صوتی و لایتنر', 'Flashcards, Quiz, Typing, Voice & Leitner'))}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-[var(--vermilion)] text-white px-2.5 py-1 rounded-xl shadow-[var(--shadow-sm)]">
                    {t.start || (tx(isRTL, 'شروع ➔', 'Start ➔'))}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--mute)] font-medium leading-relaxed text-start">
                  {t.singlePlayerDetail || (tx(isRTL, 'پکیج کامل یادگیری زبان: آزمون‌های ۴ گزینه‌ای، املا و تایپ، سنجش تلفظ با گفتار، مرور با جعبه لایتنر و ثبت رکورد در لیدربرد.', 'Complete learning suite: 4-choice quizzes, spelling & typing, speech pronunciation scoring, Leitner spaced repetition, and leaderboard records.'))}
                </p>
              </div>

              {/* Option 3: Online Multiplayer */}
              <div 
                onClick={() => {
                  sound.playClick();
                  setIsGameModeModalOpen(false);
                  onOpenOnline();
                }}
                className="p-3 bg-[var(--bg)] hover:bg-[var(--panel)] border border-[var(--line)] rounded-[18px] cursor-pointer transition-all active:scale-[0.98] shadow-[var(--shadow-sm)] flex flex-col gap-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[var(--teal)] text-white flex items-center justify-center font-bold">
                      <Globe size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink)]">
                        {t.onlineMultiplayer || (tx(isRTL, '۳. بازی آنلاین چندنفره (از راه دور)', '3. Online Multiplayer (Remote Rooms)'))}
                      </h3>
                      <span className="text-[10px] text-[var(--mute)] font-bold">
                        {t.onlineMultiplayerDesc || (tx(isRTL, 'اتاق‌های مجازی • کد دعوت ۶ رقمی', 'Virtual rooms • 6-digit invite code'))}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-[var(--teal)] text-white px-2.5 py-1 rounded-xl shadow-[var(--shadow-sm)]">
                    {t.joinGameBtn || (tx(isRTL, 'ورود ➔', 'Join ➔'))}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--mute)] font-medium leading-relaxed text-start">
                  {t.onlineMultiplayerSub || (tx(isRTL, 'از هر فاصله‌ای با دوستان خود بازی کنید! ساخت اتاق اختصاصی یا ورود با کد دعوت جهت مسابقه آنلاین تیمی.', 'Play with friends from anywhere! Host a custom room or join via invite code for real-time multiplayer.'))}
                </p>
              </div>

              {/* Option 4: Two-Player 1v1 Duel (Local & Online Match) */}
              <div 
                onClick={() => {
                  sound.playClick();
                  setIsGameModeModalOpen(false);
                  onOpenDuel?.();
                }}
                className="p-3 bg-gradient-to-br from-blue-50/60 to-red-50/60 dark:from-blue-950/20 dark:to-red-950/20 hover:bg-[var(--panel)] border-2 border-dashed border-[#2347C5]/40 rounded-[18px] cursor-pointer transition-all active:scale-[0.98] shadow-[var(--shadow-sm)] flex flex-col gap-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2347C5] to-[#E0533C] text-white flex items-center justify-center font-bold">
                      <Swords size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink)]">
                        {tx(isRTL, '۴. دوئل دونفره (حضوری یا مچ آنلاین)', '4. 1v1 Duel (Local & Online Match)')}
                      </h3>
                      <span className="text-[10px] text-[#E0533C] font-bold">
                        {tx(isRTL, 'مسابقه همزمان دو نفره • حضوری یا آنلاین', 'Head-to-head reflex race • Local or online')}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-[#E0533C] text-white px-2.5 py-1 rounded-xl shadow-[var(--shadow-sm)]">
                    {tx(isRTL, 'دوئل', 'Duel')}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--mute)] font-medium leading-relaxed text-start">
                  {tx(isRTL, 'مسابقه سرعتی دو نفره به صورت حضوری یا مچ آنلاین اینترنتی! پاسخ سریع‌تر به واژگان، طناب‌کشی امتیازی و راند نهایی.', 'Fast-paced 1v1 duel playable locally or via online matchmaking! Fastest reflex to tap the correct target word wins the round.')}
                </p>
              </div>

            </div>

            {/* Footer */}
            <div className="p-3 bg-[var(--panel)] border-t border-[var(--line)] text-center">
              <button
                type="button"
                onClick={() => setIsGameModeModalOpen(false)}
                className="text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] transition-colors"
              >
                {t.close || (tx(isRTL, 'بستن پنجره', 'Close'))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Login Required Modal */}
      {isHistoryLoginModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-ui"
          dir={((isRTL ? 'rtl' : 'ltr'))}
          onClick={() => setIsHistoryLoginModalOpen(false)}
        >
          <div 
            className="w-full max-w-sm bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-[var(--shadow)] overflow-hidden text-[var(--ink)]"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[var(--panel)] p-4 text-center border-b border-[var(--line)]">
              <div className="w-12 h-12 rounded-2xl bg-[var(--saffron)] text-[var(--ink)] flex items-center justify-center mx-auto mb-2 shadow-[var(--shadow-sm)] border border-[var(--line)]">
                <History size={24} />
              </div>
              <h3 className="text-base font-bold text-[var(--ink)]">
                {t.signInForHistory || (tx(isRTL, 'ورود به حساب برای مشاهده تاریخچه', 'Sign in to access Game History'))}
              </h3>
            </div>

            <div className="p-4 space-y-3 text-center">
              <p className="text-xs text-[var(--mute)] font-medium leading-relaxed">
                {t.signInHistoryDesc || (tx(isRTL, 'سوابق مسابقات، امتیازات تیمی، کلمات یادگرفته‌شده و رکوردهای شما به صورت ابری ذخیره می‌شوند. برای مشاهده تاریخچه و ادامه، با حساب گوگل خود وارد شوید.', 'Your match logs, scores, learned vocabulary, and records are saved to the cloud. Please sign in with your Google account to access your history.'))}
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleLoginForHistory('auto')}
                  disabled={isAuthLoading}
                  className="w-full py-2.5 bg-[var(--teal)] hover:bg-[#18837a] text-white font-bold text-sm rounded-[14px] shadow-[var(--shadow-sm)] active:translate-y-0.5 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogIn size={16} />
                  <span>{isAuthLoading ? (t.connecting || 'Connecting...') : (t.signInWithGoogle || 'Sign in with Google')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoginForHistory('redirect')}
                  disabled={isAuthLoading}
                  className="w-full py-2.5 bg-[var(--lapis)] hover:brightness-105 text-white font-bold text-xs rounded-[14px] shadow-xs active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  title="مخصوص گوشی‌های سامسونگ S23+ و مرورگرهایی که پاپ‌آپ را مسدود می‌کنند"
                >
                  <Smartphone size={15} />
                  <span>{tx(isRTL, 'ورود مستقیم بدون پاپ‌آپ (مخصوص سامسونگ)', 'Direct Mobile Sign-in (No Popup)')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsHistoryLoginModalOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-[var(--ink)] font-bold text-xs rounded-[12px] hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <span>{tx(isRTL, 'مشاهده تاریخچه محلی این دستگاه (آفلاین)', 'View Local Device History (Offline)')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsHistoryLoginModalOpen(false)}
                className="w-full py-1.5 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                {t.cancel || (tx(isRTL, 'انصراف', 'Cancel'))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Party Mode Choice Modal: Pass & Play vs Online Room */}
      {isPartyChoiceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-ui"
          dir={((isRTL ? 'rtl' : 'ltr'))}
          onClick={() => setIsPartyChoiceModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-2xl p-5 space-y-4 text-[var(--ink)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center font-bold">
                  <Users size={20} />
                </div>
                <div className="text-start">
                  <h3 className="font-bold text-base text-[var(--ink)]">
                    {tx(isRTL, 'انتخاب سبک دورهمی گروهی', 'Choose Group Party Style')}
                  </h3>
                  <p className="text-[11px] text-[var(--mute)] font-medium">
                    {tx(isRTL, 'حضوری دور یک میز یا آنلاین از راه دور؟', 'Local or Remote Room?')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPartyChoiceModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] transition-colors"
                aria-label="بستن"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playStartGame();
                  setIsPartyChoiceModalOpen(false);
                  onNext();
                }}
                className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-[var(--lapis)] to-[#1b3ca8] text-white flex items-center justify-between hover:brightness-105 active:scale-98 transition-all shadow-xs text-start cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
                    <Sparkles size={20} className="text-[var(--saffron)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm leading-tight">
                      {tx(isRTL, 'بازی دورهمی حضوری (یک گوشی)', 'Pass & Play (1 Phone)')}
                    </h4>
                    <p className="text-[11px] text-white/80 font-normal mt-0.5">
                      {tx(isRTL, '۴ تا ۸ بازیکن دور هم، دست به دست کردن گوشی', 'Pass phone around table')}
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} className={((isRTL ? 'rotate-180' : ''))} />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsPartyChoiceModalOpen(false);
                  onOpenOnline();
                }}
                className="w-full p-3.5 rounded-2xl bg-[var(--bg)] hover:bg-[var(--line)]/50 border border-[var(--line)] text-[var(--ink)] flex items-center justify-between active:scale-98 transition-all shadow-2xs text-start cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-[var(--turq)] flex items-center justify-center shrink-0">
                    <Globe size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm leading-tight text-[var(--ink)]">
                      {tx(isRTL, 'اتاق آنلاین تیمی (از راه دور)', 'Online Room (Multi-Device)')}
                    </h4>
                    <p className="text-[11px] text-[var(--mute)] font-normal mt-0.5">
                      {tx(isRTL, 'ورود با کد اتاق مشترک روی چند گوشی', 'Join shared room via code')}
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} className={((isRTL ? 'rotate-180' : ''))} />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsPartyChoiceModalOpen(false);
                  setIsAdminMeetupMapOpen(true);
                }}
                className="w-full p-3.5 rounded-2xl bg-[var(--bg)] hover:bg-[var(--line)]/50 border border-[var(--line)] text-[var(--ink)] flex items-center justify-between active:scale-98 transition-all shadow-2xs text-start cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center shrink-0">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm leading-tight text-[var(--ink)]">
                      {tx(isRTL, 'یافتن دورهمی‌های اطراف (نقشه)', 'Find Nearby Meetups (Map)')}
                    </h4>
                    <p className="text-[11px] text-[var(--mute)] font-normal mt-0.5">
                      {tx(isRTL, 'دورهمی‌های حضوری در کافه‌ها، کتابخانه‌ها و پارک‌ها', 'In-person meetups at public cafés, libraries & parks')}
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} className={((isRTL ? 'rotate-180' : ''))} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Public Nearby Meetups Map Modal */}
      <MeetupMapModal
        isOpen={isAdminMeetupMapOpen}
        onClose={() => setIsAdminMeetupMapOpen(false)}
        language={language}
        isRTL={isRTL}
        defaultTargetLanguage={settings?.targetLanguages?.[0] || settings?.targetLanguage || 'en'}
        defaultCefrLevel={settings?.cefrLevel || 'A1'}
      />

      {/* AI Language Coach & Referee Chatbot (Gemini AI) */}
      <AICoachChatModal
        isOpen={isAICoachOpen}
        onClose={() => setIsAICoachOpen(false)}
        learningLanguage={settings?.targetLanguages?.[0] || 'English'}
        guideLanguage={language}
        uiLanguage={language}
        isRTL={isRTL}
      />
    </div>
  );
};

export default IntroScreen;

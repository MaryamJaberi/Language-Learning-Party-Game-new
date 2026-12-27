import React, { Component, useState, useEffect, useCallback, useRef } from 'react';
import { 
  Language,
  CEFRLevel,
  GameSettings, 
  GameStatus, 
  GameHistoryEntry, 
  Team, 
  Player, 
  TeamColor, 
  LanguageCard, 
  PlayedCardRecord, 
  OnlineRoomState,
  SinglePlayerSettings,
  SinglePlayerSessionReport,
  OnlineDuelRoom
} from './types';
import { buildSessionCardPool } from './cardsData';
import { preloadLanguageDecks, loadDecksIfNeeded, resetPhraseBankCache } from './phraseBank';
import { resetCardImageCache } from './components/CardImage';
import { checkAndSyncRemoteContent } from './src/services/remoteContentService';
import UpdateGate from './components/UpdateGate';
import { getContentMode, downloadLanguagesForOffline, removeLegacyCaches } from './contentStore';
import { getUniqueCardsForSession } from './contentEngine';
import IntroScreen from './screens/IntroScreen';
import LanguageSelectScreen from './screens/LanguageSelectScreen';
import SetupScreen from './screens/SetupScreen';
import CategoryScreen from './screens/CategoryScreen';
import PlayerNameScreen from './screens/PlayerNameScreen';
import SeatingConfirmScreen from './screens/SeatingConfirmScreen';
import GameplayScreen from './screens/GameplayScreen';
const HistoryScreen = React.lazy(() => import('./screens/HistoryScreen'));
const HelpScreen = React.lazy(() => import('./screens/HelpScreen'));
const OnlineLobbyScreen = React.lazy(() => import('./screens/OnlineLobbyScreen'));
const OnlineGameplayScreen = React.lazy(() => import('./screens/OnlineGameplayScreen'));
import SinglePlayerScreen from './screens/SinglePlayerScreen';
const SinglePlayerReportScreen = React.lazy(() => import('./screens/SinglePlayerReportScreen'));
const DuelScreen = React.lazy(() => import('./screens/DuelScreen'));
const OnlineDuelScreen = React.lazy(() => import('./screens/OnlineDuelScreen'));
const LeitnerScreen = React.lazy(() => import('./screens/LeitnerScreen').then((m) => ({ default: m.LeitnerScreen })));
const PictureDictionaryScreen = React.lazy(() => import('./screens/PictureDictionaryScreen'));
import ArcadeBackground from './components/ArcadeBackground';
import SinglePlayerSetupModal from './components/SinglePlayerSetupModal';
import PlacementTestModal, { hasCompletedPlacement } from './components/PlacementTestModal';
import { DuelSetupModal, DuelSettings } from './components/DuelSetupModal';
const LeaderboardModal = React.lazy(() => import('./components/LeaderboardModal'));
import OfflineIndicator from './components/OfflineIndicator';
import FeedbackOverlay from './components/FeedbackOverlay';
import { feedbackDirector } from './feedbackDirector';
import { sound } from './soundManager';
import { buildMistakeReviewSession } from './mistakeReviewService';
import { auth, saveMatchToCloud, syncSettingsToCloud, initAuthRedirectHandler } from './firebase';
import { createOnlineDuelRoom, joinOnlineDuelRoom, findOnlineDuelMatch } from './onlineRoomService';
import { onAuthStateChanged } from 'firebase/auth';
import { migrateGuestWeakCardsToCloud } from './contentEngine';
import { mergeDeviceHistoryToAccount, recordCardsSeen } from './src/engine/antiRepetition';
import { getRandomCharacters } from './characters';
import { isRtlLang } from './ui';
import { setUiLanguage } from './i18n/runtime';
import { PLAYER_AVATARS, DEFAULT_SETTINGS } from './constants';
import { tx, txt } from './i18n/runtime';
import { mixPatternCardsIntoSession } from './patterns';
import { initThemeSystem } from './themeManager';
import { recordCompletedRound } from './src/services/retentionService';
import { initTelemetryLifecycle, trackEvent } from './src/services/telemetryService';
import { reportBug } from './src/services/bugInventoryService';
import BlitzDuelModal from './components/BlitzDuelModal';

const PENDING_SCREEN_KEY = 'dor_pending_screen_after_reload';

type ScreenType = 'INTRO' | 'LANGUAGE_SELECT' | 'CATEGORIES' | 'SETUP' | 'PLAYERS' | 'SEATING_CONFIRM' | 'GAME' | 'HISTORY' | 'HELP' | 'ONLINE_LOBBY' | 'ONLINE_GAME' | 'SINGLE_PLAYER' | 'SINGLE_REPORT' | 'DUEL_GAME' | 'ONLINE_DUEL' | 'LEITNER' | 'DICTIONARY';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  isRTL: boolean;
  currentScreen: ScreenType;
  onResetHome: () => void;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
  declare readonly props: Readonly<ErrorBoundaryProps>;
  declare setState: (next: { hasError: boolean }) => void;
  state: { hasError: boolean } = { hasError: false };
  constructor(props: ErrorBoundaryProps) {
    super(props);
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown, errorInfo?: { componentStack?: string }) {
    const msg = String((error as any)?.message || error || 'Unknown render error');
    const stack = String((error as any)?.stack || errorInfo?.componentStack || '');
    const isChunkError = /chunk|dynamically imported module|loading css|importing a module script failed/i.test(msg);

    // Always record into the Web + Android Bug Inventory so no crash goes unseen
    reportBug({
      source: isChunkError ? 'chunk_load' : 'react_boundary',
      screen: this.props.currentScreen,
      message: msg,
      stack,
    });

    // Auto-recover once if a stale PWA chunk failed to fetch after a new deploy,
    // AND preserve the target screen so the user lands on Dictionary/Leitner instead of bouncing to Home!
    if (isChunkError) {
      try {
        const key = 'dor_chunk_reload_once';
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          if (this.props.currentScreen && this.props.currentScreen !== 'INTRO') {
            sessionStorage.setItem(PENDING_SCREEN_KEY, this.props.currentScreen);
          }
          window.location.reload();
        }
      } catch {}
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4 bg-[var(--bg)] text-[var(--ink)] font-ui" dir={this.props.isRTL ? 'rtl' : 'ltr'}>
          <div className="p-5 rounded-2xl bg-[var(--panel)] border border-[var(--line)] max-w-sm w-full space-y-3 shadow-sm">
            <h2 className="text-base font-black">{this.props.isRTL ? 'بروزرسانی نسخهٔ جدید آماده است' : 'A fresh update is ready'}</h2>
            <p className="text-xs text-[var(--mute)] leading-relaxed">
              {this.props.isRTL
                ? 'برای بارگذاری کامل صفحه، یک‌بار بازخوانی کنید یا به صفحه اول برگردید.'
                : 'Tap reload to load the latest version or return home.'}
            </p>
            <div className="flex gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-black cursor-pointer"
              >
                {this.props.isRTL ? 'بارگذاری مجدد' : 'Reload'}
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onResetHome();
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] text-xs font-bold cursor-pointer"
              >
                {this.props.isRTL ? 'صفحه اول' : 'Home'}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function isIranianAndroidStore(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const storeParam = params.get('store');
    if (storeParam === 'bazaar' || storeParam === 'myket') return true;
    const bridge = (window as any).AndroidStoreBridge;
    const channel = bridge && typeof bridge.getStoreChannel === 'function' ? bridge.getStoreChannel() : '';
    if (channel === 'bazaar' || channel === 'myket') {
      return true;
    }
  } catch { /* ignore */ }
  return false;
}

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>(() => {
    try {
      const pending = sessionStorage.getItem(PENDING_SCREEN_KEY) as ScreenType | null;
      if (pending) {
        sessionStorage.removeItem(PENDING_SCREEN_KEY);
        if (['DICTIONARY', 'LEITNER', 'HELP', 'HISTORY', 'INTRO'].includes(pending)) {
          return pending;
        }
      }
    } catch {}
    return 'INTRO';
  });
  const [prevScreen, setPrevScreen] = useState<ScreenType>('INTRO');
  const [activeHelpSection, setActiveHelpSection] = useState<string>('intro');
  const [settings, setSettings] = useState<GameSettings>(() => {
    if (isIranianAndroidStore()) {
      return {
        ...DEFAULT_SETTINGS,
        language: 'fa',
        nativeLanguage: 'fa',
        targetLanguages: ['en'],
      };
    }
    return DEFAULT_SETTINGS;
  });
  // زبان برنامه برای tx()/txt() — پیش از رندر فرزندان، در همین رندر تنظیم می‌شود
  setUiLanguage(settings.language);
  const [history, setHistory] = useState<GameHistoryEntry[]>([]);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    initThemeSystem();
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    // Clear one-shot chunk reload guard once app renders stably so future deploys can also recover
    const clearGuardTimer = window.setTimeout(() => {
      try { sessionStorage.removeItem('dor_chunk_reload_once'); } catch {}
    }, 5000);
    // Bridge hook for Android MainActivity WebView errors -> Bug Inventory
    (window as any).__dourReportNativeBug = (message: string, stack = '') => {
      reportBug({ source: 'android_webview', screen: 'ANDROID_WEBVIEW', message, stack });
    };
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuota);
      window.clearTimeout(clearGuardTimer);
    };
  }, []);

  // 2-Player Shared Screen Duel State
  const [isDuelSetupOpen, setIsDuelSetupOpen] = useState(false);
  const [duelSettings, setDuelSettings] = useState<DuelSettings | null>(null);
  const [duelCards, setDuelCards] = useState<LanguageCard[]>([]);

  // Online 2-Phones Duel State
  const [onlineDuelRoom, setOnlineDuelRoom] = useState<OnlineDuelRoom | null>(null);
  const [onlineDuelMyRole, setOnlineDuelMyRole] = useState<'p1' | 'p2'>('p1');

  // Single-Player State
  const [isSingleSetupOpen, setIsSingleSetupOpen] = useState(false);
  const [isBlitzOpen, setIsBlitzOpen] = useState(false);
  const [blitzCards, setBlitzCards] = useState<LanguageCard[]>([]);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [singlePlayerSettings, setSinglePlayerSettings] = useState<SinglePlayerSettings>({
    targetLanguage: 'en',
    nativeLanguage: 'fa',
    cefrLevel: 'A1',
    displayMode: 'translate_to_target',
    questionCount: 10,
    timeLimitSeconds: 0,
    autoPlayAudio: true,
    selectedCategories: DEFAULT_SETTINGS.selectedCategories
  });
  const [singlePlayerCards, setSinglePlayerCards] = useState<LanguageCard[]>([]);
  const [singlePlayerReport, setSinglePlayerReport] = useState<SinglePlayerSessionReport | null>(null);

  // Online Multiplayer Room State
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomState | null>(null);
  const [onlinePlayerId, setOnlinePlayerId] = useState<number>(0);
  const [initialRoomCode, setInitialRoomCode] = useState<string>('');

  // Check URL query parameters for ?room=CODE or ?duel=CODE
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      const duelParam = params.get('duel');
      if (roomParam) {
        setInitialRoomCode(roomParam.trim().toUpperCase());
        setCurrentScreen('ONLINE_LOBBY');
      } else if (duelParam) {
        void handleStartOnlineDuel(duelParam.trim().toUpperCase());
      }
    }
  }, []);

  // Lazy load deck data for ALL active languages (native + every target language)
  useEffect(() => {
    const targets = Array.isArray(settings.targetLanguages) && settings.targetLanguages.length > 0
      ? settings.targetLanguages
      : [settings.targetLanguage || 'en'];
    const native = settings.nativeLanguage || settings.language || 'fa';
    const allLangs = Array.from(new Set([native, ...targets]));
    preloadLanguageDecks(allLangs).catch(() => {});
    // در حالت «کاملاً آفلاین» هر زبان تازه‌ای که انتخاب شود کامل روی گوشی ذخیره می‌شود
    if (getContentMode() === 'offline') downloadLanguagesForOffline(allLangs).catch(() => {});
  }, [settings.targetLanguages, settings.targetLanguage, settings.nativeLanguage, settings.language]);

  // کش قدیمی Service Worker که کارت‌ها را بدون اجازهٔ کاربر نگه می‌داشت پاک می‌شود
  useEffect(() => { removeLegacyCaches().catch(() => {}); }, []);

  // Sync document root direction and language
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const isRTL = isRtlLang(settings.language);
      document.documentElement.dir = ((isRTL ? 'rtl' : 'ltr'));
      document.documentElement.lang = settings.language;
    }
  }, [settings.language]);

  // Lightweight privacy-safe telemetry (Web + Android: Play / Bazaar / Myket)
  useEffect(() => {
    initTelemetryLifecycle(settings.language);
  }, []);

  useEffect(() => {
    trackEvent('screen_view', {
      screen: String(screen),
      uiLang: settings.language,
      targetLang: settings.targetLanguages?.[0],
      cefrLevel: settings.cefrLevel,
    });
  }, [screen, settings.language, settings.targetLanguages, settings.cefrLevel]);

  // Game Feel Screen Shake Subscription
  const [shakeStyle, setShakeStyle] = useState<React.CSSProperties>({});
  useEffect(() => {
    const unsub = feedbackDirector.subscribe(() => {
      const s = feedbackDirector.currentShake;
      if (s.active) {
        setShakeStyle({
          transform: `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`,
          transition: 'transform 60ms cubic-bezier(0.16, 1, 0.3, 1)'
        });
      } else {
        setShakeStyle({
          transform: undefined,
          transition: undefined
        });
      }
    });
    return () => unsub();
  }, []);

  // Gameplay State
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.Setup);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentRound, setCurrentRound] = useState(1);
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [roundTimer, setRoundTimer] = useState(0);
  
  // SESSION LANGUAGE CARD POOL
  const [sessionCardPool, setSessionCardPool] = useState<LanguageCard[]>([]);
  const [poolPointer, setPoolPointer] = useState(0);
  const [currentCard, setCurrentCard] = useState<LanguageCard | null>(null);
  const [swapCooldown, setSwapCooldown] = useState(20000);
  const [isPoolExhausted, setIsPoolExhausted] = useState(false);
  const [playedCards, setPlayedCards] = useState<PlayedCardRecord[]>([]);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const savedSettings = localStorage.getItem('dor_settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        let uiLang = parsed?.language || 'fa';
        if (uiLang === 'en-US') uiLang = 'en';
        const isEnglish = uiLang === 'en' || parsed?.nativeLanguage === 'en' || parsed?.nativeLanguage === 'en-US';
        const nativeLang = parsed?.nativeLanguage === 'fa' ? 'fa' : (isEnglish ? 'en' : (parsed?.nativeLanguage || uiLang || 'fa'));
        const isEnglishNative = nativeLang === 'en' || nativeLang === 'en-US';
        
        // Normalize player names: if native language is English, ensure no leftover Persian names
        let loadedNames: string[] = Array.isArray(parsed?.playerNames) ? parsed.playerNames : [];
        const hasPersianNames = loadedNames.some(name => typeof name === 'string' && /[\u0600-\u06FF]/.test(name));
        if (isEnglishNative && (hasPersianNames || loadedNames.length === 0)) {
          loadedNames = getRandomCharacters('en', 8);
        }

        // Target languages
        let targets = Array.isArray(parsed?.targetLanguages) && parsed.targetLanguages.length > 0 
          ? parsed.targetLanguages 
          : (isEnglishNative ? ['es', 'nl'] : ['en-US', 'nl']);
        if (isEnglishNative) {
          targets = targets.filter((t: string) => t !== 'en' && t !== 'en-US');
          if (targets.length === 0) targets = ['es', 'nl'];
        }

        // Validate numbers and enums against corrupted or outdated data
        const validRounds = [3, 4, 5, 6, 7, 8, 9, 10];
        const rounds = validRounds.includes(Number(parsed?.roundsCount)) ? Number(parsed.roundsCount) : 5;
        const parsedDuration = Number(parsed?.roundDuration);
        const duration = !isNaN(parsedDuration) && parsedDuration >= 5 && parsedDuration <= 600 ? parsedDuration : 60;
        const playerCount = [4, 6, 8].includes(Number(parsed?.playerCount)) ? (Number(parsed.playerCount) as 4 | 6 | 8) : 4;
        const cardGameMode = ['mixed', 'reverse', 'standard'].includes(parsed?.cardGameMode) ? parsed.cardGameMode : 'mixed';

        setSettings(prev => ({ 
          ...prev, 
          ...parsed,
          roundsCount: rounds,
          roundDuration: duration,
          playerCount,
          cardGameMode,
          nativeLanguage: nativeLang,
          language: uiLang,
          targetLanguages: targets,
          selectedCategories: Array.isArray(parsed?.selectedCategories) && parsed.selectedCategories.length > 0 
            ? parsed.selectedCategories 
            : (prev.selectedCategories || ["CAT_EVERYDAY", "CAT_RESTAURANT", "CAT_FOOD", "CAT_TRAVEL", "CAT_SHOPPING", "CAT_WORK", "CAT_SMALLTALK"]),
          playerNames: loadedNames.length >= 8 ? loadedNames : getRandomCharacters(isEnglishNative ? 'en-US' : nativeLang, 8)
        }));
      } catch (e) {
        // Fallback
      }
    }
    const savedHistory = localStorage.getItem('dor_history');
    if (savedHistory) {
      try {
        const parsedHistory = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory)) setHistory(parsedHistory);
      } catch (e) {
        // Fallback
      }
    }
  }, []);

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    initAuthRedirectHandler().catch(err => {
      console.warn('initAuthRedirectHandler error:', err);
    });
    // Check remote content version on every app open & refresh offline cache when newer
    const langs = [
      settingsRef.current.language,
      settingsRef.current.nativeLanguage,
      ...(settingsRef.current.targetLanguages || []),
    ].filter((l): l is Language => Boolean(l));
    checkAndSyncRemoteContent(langs, () => {
      resetPhraseBankCache();
      resetCardImageCache();
      preloadLanguageDecks(langs).catch(() => {});
    }).catch(() => {});
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        syncSettingsToCloud(user.uid, settingsRef.current).catch(console.error);
        migrateGuestWeakCardsToCloud(user.uid).catch(console.error);
        mergeDeviceHistoryToAccount(user.uid).catch(console.error);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const isSoundOn = settings.soundEnabled ?? true;
    // Background music is removed globally; only UI SFX and pronunciation TTS play
    sound.setBgmAllowed(false);
    sound.setSoundEnabled(isSoundOn);
    sound.setBgmDucking(false);
    sound.stopBGM();
  }, [settings.soundEnabled, currentScreen]);

  const [appToast, setAppToast] = useState<string | null>(null);
  const appToastTimerRef = useRef<number | null>(null);
  const showAppToast = (msg: string) => {
    setAppToast(msg);
    if (appToastTimerRef.current) window.clearTimeout(appToastTimerRef.current);
    appToastTimerRef.current = window.setTimeout(() => setAppToast(null), 4500);
  };

  useEffect(() => {
    if (typeof sound?.addMuteListener === 'function') {
      const unsub = sound.addMuteListener((muted) => {
        setSettings(prev => {
          const next = { ...prev, soundEnabled: !muted };
          try { localStorage.setItem('dor_settings', JSON.stringify(next)); } catch {}
          return next;
        });
      });
      return unsub;
    }
  }, []);

  const saveSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
    localStorage.setItem('dor_settings', JSON.stringify(newSettings));
    if (auth.currentUser) {
      syncSettingsToCloud(auth.currentUser.uid, newSettings).catch(console.error);
    }
  };

  const handleGlobalLanguageChange = (newLang: Language) => {
    setUiLanguage(newLang);
    const isRTL = isRtlLang(newLang);
    if (typeof document !== 'undefined') {
      document.documentElement.dir = ((isRTL ? 'rtl' : 'ltr'));
      document.documentElement.lang = newLang;
    }

    const newNative = newLang;
    const newPlayerNames = getRandomCharacters(newNative, settings.playerCount || 8);
    
    // Ensure targets do not include the player's native language
    let targets = (settings.targetLanguages || []).filter(t => t !== newLang && !(newLang.startsWith('en') && t.startsWith('en')));
    if (targets.length === 0) {
      if (newLang === 'fa' || newLang === 'ar' || newLang === 'tr') {
        targets = ['en', 'de'];
      } else if (newLang === 'en' || newLang === 'en-US') {
        targets = ['es', 'fr'];
      } else {
        targets = ['en', 'es'];
      }
    }

    const updatedSettings: GameSettings = {
      ...settings,
      language: newLang,
      nativeLanguage: newNative,
      playerNames: newPlayerNames,
      targetLanguages: targets
    };

    saveSettings(updatedSettings);

    // Also update single player settings
    setSinglePlayerSettings(prev => {
      let singleTarget = prev.targetLanguage;
      if (singleTarget === newLang || (newLang.startsWith('en') && singleTarget.startsWith('en'))) {
        singleTarget = newLang.startsWith('en') ? 'es' : 'en';
      }
      return {
        ...prev,
        nativeLanguage: newNative,
        targetLanguage: singleTarget
      };
    });
  };

  /**
   * Card Selection from shuffled session pool
   */
  const poolPointerRef = useRef(poolPointer);
  poolPointerRef.current = poolPointer;
  const getNextWord = useCallback((): boolean => {
    const currentPtr = poolPointerRef.current;
    if (currentPtr >= sessionCardPool.length) {
      // No cards left: finish the match. Callers must not set another status after `false`.
      setIsPoolExhausted(true);
      setGameStatus(prev => prev === GameStatus.WinnerScreen ? prev : GameStatus.GameEnded);
      return false;
    }

    const card = sessionCardPool[currentPtr];
    if (card) {
      setCurrentCard(card);
      recordCardsSeen([card.id]);
    }

    setSwapCooldown(20000);
    poolPointerRef.current = currentPtr + 1;
    setPoolPointer(currentPtr + 1);
    return true;
  }, [sessionCardPool]);

  /**
   * Re-queue missed card so it repeats for players to master it (70/30 Pedagogical Rule)
   */
  const handleRequeueCard = useCallback((card: LanguageCard) => {
    setSessionCardPool(prev => [...prev, card]);
  }, []);

  /**
   * Prepares Teams, Seating, and Multi-Language Card Pool, then shows SEATING_CONFIRM
   */
  const prepareGameSeating = async () => {
    const partyNative = settings.nativeLanguage || settings.language || 'fa';
    const decksPending = loadDecksIfNeeded([partyNative, 'en', ...(settings.targetLanguages || [])]);
    if (decksPending) await decksPending;
    const teamColors = [TeamColor.Blue, TeamColor.Red, TeamColor.Green, TeamColor.Yellow];
    const teamCount = settings.playerCount / 2;
    const initialRoundMs = settings.roundDuration * 1000;

    // Team 1: (P1, P_opposite), Team 2: (P2, P_opposite), etc.
    const initialTeams: Team[] = Array.from({ length: teamCount }).map((_, i) => ({
      id: i,
      color: teamColors[i],
      timeRemaining: initialRoundMs,
      isEliminated: false,
      playerIds: [i, i + teamCount],
      score: 0,
      comboStreak: 0
    }));

    const effectiveNative = settings.nativeLanguage || settings.language || 'en-US';
    const isEnNative = effectiveNative === 'en-US' || effectiveNative === 'en';
    const randomCartoonDefaults = getRandomCharacters(effectiveNative, settings.playerCount);
    
    const initialPlayers: Player[] = Array.from({ length: settings.playerCount }).map((_, i) => {
      const teamId = i % teamCount;
      const customName = settings.playerNames?.[i]?.trim();
      const defaultName = customName && customName.length > 0 
        ? customName 
        : (randomCartoonDefaults[i] || (effectiveNative === 'fa' ? `بازیکن ${i + 1}` : `Player ${i + 1}`));
      const avatar = settings.playerAvatars?.[i] || PLAYER_AVATARS[i % PLAYER_AVATARS.length];
      return {
        id: i,
        name: defaultName,
        avatar: avatar,
        teamId: teamId,
        teamColor: teamColors[teamId]
      };
    });

    // Build the Multi-Language balanced card pool from user selections
    let activeTargets = settings.targetLanguages || ['nl', 'es'];
    activeTargets = activeTargets.filter(t => t !== effectiveNative && !(isEnNative && (t === 'en' || t === 'en-US')));
    if (activeTargets.length === 0) {
      activeTargets = isEnNative ? ['es', 'fr'] : ['en', 'es'];
    }

    // بازی‌های الگو به صورت خودکار و رندوم بر اساس دقیقاً همان سطح CEFR با کارت‌های معمول ترکیب می‌شوند
    const effectiveGroupLevel = (settings.cefrLevel && settings.cefrLevel !== 'all') ? settings.cefrLevel : 'A1';
    const regularGroupPool = buildSessionCardPool(
      activeTargets,
      settings.selectedCategories,
      effectiveGroupLevel,
      effectiveNative,
      settings.cardGameMode || 'mixed'
    );
    const pool = mixPatternCardsIntoSession(
      activeTargets,
      effectiveNative,
      effectiveGroupLevel,
      regularGroupPool
    );
    setSessionCardPool(pool);
    setPoolPointer(0);
    setIsPoolExhausted(false);
    setPlayedCards([]);
    
    setTeams(initialTeams);
    setPlayers(initialPlayers);
    setCurrentRound(1);
    setActivePlayerIndex(0);
    setRoundTimer(settings.roundDuration * 1000);

    if (pool.length > 0) {
      setCurrentCard(pool[0]);
      recordCardsSeen([pool[0].id]);
      setPoolPointer(1);
    }

    setGameStatus(GameStatus.SeatingConfirm);
    setCurrentScreen('SEATING_CONFIRM');
  };

  /**
   * Start Round 1 after Seating Confirmation
   */
  const startConfirmedGame = () => {
    setGameStatus(GameStatus.ActiveTurn);
    setCurrentScreen('GAME');
  };

  const handleResume = () => {
    if (!getNextWord()) return;
    setGameStatus(prev => prev === GameStatus.WinnerScreen || prev === GameStatus.GameEnded ? prev : GameStatus.ActiveTurn);
  };

  const helpPausedTurnRef = useRef(false);
  const openHelp = (section: string) => {
    setActiveHelpSection(section);
    // Only pause (and later auto-resume) a turn that was actually running.
    // Opening help from Paused / RoundEnded / PassPhone must return to that same state.
    helpPausedTurnRef.current = currentScreen === 'GAME' && gameStatus === GameStatus.ActiveTurn;
    if (helpPausedTurnRef.current) setGameStatus(GameStatus.Paused);
    setPrevScreen(currentScreen);
    setCurrentScreen('HELP');
  };

  const closeHelp = () => {
    setCurrentScreen(prevScreen);
    if (prevScreen === 'GAME' && helpPausedTurnRef.current) {
      handleResume();
    }
    helpPausedTurnRef.current = false;
  };

  // Rock-solid delta timer loop for ACTIVE_TURN (50ms interval, no drift)
  const lastTickRef = useRef<number>(Date.now());
  useEffect(() => {
    if (gameStatus === GameStatus.ActiveTurn) {
      lastTickRef.current = Date.now();
      timerRef.current = window.setInterval(() => {
        const now = Date.now();
        const delta = Math.min(500, Math.max(10, now - lastTickRef.current));
        lastTickRef.current = now;

        setRoundTimer(prev => {
          if (prev <= delta) {
            setGameStatus(GameStatus.RoundEnded);
            return 0;
          }
          return prev - delta;
        });

        const activePlayer = players[activePlayerIndex];
        if (activePlayer) {
          setTeams(prev => prev.map(t => {
            if (t.id === activePlayer.teamId && !t.isEliminated) {
              const newTime = Math.max(0, t.timeRemaining - delta);
              return { ...t, timeRemaining: newTime };
            }
            return t;
          }));
        }

        setSwapCooldown(prev => Math.max(0, prev - delta));
      }, 50);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameStatus, activePlayerIndex, players]);

  // Auto-pause when tab is hidden or app switched (Interrupt & resume safety)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && gameStatus === GameStatus.ActiveTurn) {
        setGameStatus(GameStatus.Paused);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [gameStatus]);

  // Session Persistence: save active game state to localStorage for refresh recovery.
  // The payload holds the whole card pool, so it is written on real events and every 2s while
  // the clock runs, not on each 50ms timer tick.
  const persistActiveSessionRef = useRef<() => void>(() => {});
  persistActiveSessionRef.current = () => {
    try {
      localStorage.setItem('dour_active_session', JSON.stringify({
        timestamp: Date.now(),
        settings,
        teams,
        players,
        currentRound,
        activePlayerIndex,
        roundTimer,
        sessionCardPool,
        poolPointer,
        currentCard,
        playedCards
      }));
    } catch (e) {
      // ignore
    }
  };
  const isRestorableGame = currentScreen === 'GAME' && [
    GameStatus.ActiveTurn, GameStatus.Paused, GameStatus.BetweenRounds, GameStatus.PassPhone, GameStatus.RoundEnded
  ].includes(gameStatus);
  useEffect(() => {
    if (!isRestorableGame) return;
    const save = () => persistActiveSessionRef.current();
    save();
    window.addEventListener('pagehide', save);
    const interval = gameStatus === GameStatus.ActiveTurn ? window.setInterval(save, 2000) : null;
    return () => {
      window.removeEventListener('pagehide', save);
      if (interval !== null) clearInterval(interval);
    };
  }, [isRestorableGame, gameStatus, players, currentRound, activePlayerIndex, sessionCardPool, poolPointer, currentCard, playedCards, settings]);

  const handleResumeActiveSession = () => {
    try {
      const raw = localStorage.getItem('dour_active_session');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed) {
        if (parsed.settings) setSettings(parsed.settings);
        if (parsed.teams) setTeams(parsed.teams);
        if (parsed.players) setPlayers(parsed.players);
        if (parsed.currentRound) setCurrentRound(parsed.currentRound);
        if (typeof parsed.activePlayerIndex === 'number') setActivePlayerIndex(parsed.activePlayerIndex);
        if (typeof parsed.roundTimer === 'number') setRoundTimer(parsed.roundTimer);
        if (parsed.sessionCardPool) setSessionCardPool(parsed.sessionCardPool);
        if (typeof parsed.poolPointer === 'number') setPoolPointer(parsed.poolPointer);
        if (parsed.currentCard) setCurrentCard(parsed.currentCard);
        if (parsed.playedCards) setPlayedCards(parsed.playedCards);
        // Start paused so team timer doesn't run during load
        setGameStatus(GameStatus.Paused);
        setCurrentScreen('GAME');
      }
    } catch (e) {
      console.error('Failed to restore active session:', e);
    }
  };

  const handleDiscardActiveSession = () => {
    try {
      localStorage.removeItem('dour_active_session');
    } catch (e) {}
  };

  // Record Game to Local & Firebase History
  const handleGameFinish = (entry: GameHistoryEntry) => {
    handleDiscardActiveSession();
    const updated = [entry, ...history];
    setHistory(updated);
    try {
      localStorage.setItem('dor_history', JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save match history on this device:', e);
    }
    if (auth.currentUser) {
      saveMatchToCloud(auth.currentUser.uid, entry, settings).catch(console.error);
    }
  };

  const handleExitGame = () => {
    handleDiscardActiveSession();
    setGameStatus(GameStatus.Setup);
    setCurrentScreen('INTRO');
  };

  const handleExitToHome = () => {
    handleDiscardActiveSession();
    setGameStatus(GameStatus.Setup);
    setCurrentScreen('INTRO');
  };

  const handleExitToSetup = () => {
    handleDiscardActiveSession();
    setGameStatus(GameStatus.Setup);
    setCurrentScreen('SETUP');
  };

  const handleSinglePlayerExitToSetup = () => {
    setCurrentScreen('INTRO');
    setIsSingleSetupOpen(true);
  };

  const handleDuelExitToSetup = () => {
    setCurrentScreen('INTRO');
    setIsDuelSetupOpen(true);
  };

  const handleUpdatePlayer = (index: number, newName: string, newAvatar: string) => {
    setPlayers(prev => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], name: newName, avatar: newAvatar };
      }
      return copy;
    });
    setSettings(prev => {
      const names = [...(prev.playerNames || [])];
      const avatars = [...(prev.playerAvatars || [])];
      names[index] = newName;
      avatars[index] = newAvatar;
      const updated = { ...prev, playerNames: names, playerAvatars: avatars };
      localStorage.setItem('dor_settings', JSON.stringify(updated));
      return updated;
    });
  };

  const handleRandomizePlayers = () => {
    const effectiveNative = settings.nativeLanguage || settings.language || 'fa';
    const names = getRandomCharacters(effectiveNative, settings.playerCount);
    const shuffledAvatars = [...PLAYER_AVATARS, '🦄', '🐙', '👾', '🤖', '🧙‍♂️', '🦸', '🥷', '👑'].sort(() => Math.random() - 0.5);
    setPlayers(prev => prev.map((p, i) => ({
      ...p,
      name: names[i] || (effectiveNative === 'fa' ? `بازیکن ${i + 1}` : `Player ${i + 1}`),
      avatar: shuffledAvatars[i % shuffledAvatars.length]
    })));
    setSettings(prev => {
      const updated = {
        ...prev,
        playerNames: names,
        playerAvatars: shuffledAvatars.slice(0, settings.playerCount)
      };
      localStorage.setItem('dor_settings', JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('dor_history');
  };

  // Single Player Flow
  const handleOpenSinglePlayer = () => {
    const effectiveNative = settings.nativeLanguage || settings.language || 'fa';
    let preferredTarget = settings.targetLanguages?.[0];
    if (!preferredTarget || preferredTarget === effectiveNative || (effectiveNative.startsWith('en') && preferredTarget.startsWith('en'))) {
      preferredTarget = effectiveNative.startsWith('en') ? 'es' : 'en-US';
    }

    setSinglePlayerSettings(prev => ({
      ...prev,
      targetLanguage: prev.targetLanguage && prev.targetLanguage !== effectiveNative ? prev.targetLanguage : preferredTarget,
      nativeLanguage: effectiveNative,
      selectedCategories: settings.selectedCategories
    }));
    setIsSingleSetupOpen(true);
  };

  const handleStartSinglePlayer = async (config: SinglePlayerSettings, customCards?: LanguageCard[]) => {
    setIsSingleSetupOpen(false);
    const effectiveNative = config.nativeLanguage || settings.nativeLanguage || settings.language || 'fa';
    // کارت‌های زبانِ انتخاب‌شده باید پیش از ساختن جلسه بارگذاری شده باشند
    const decksPending = loadDecksIfNeeded([config.targetLanguage, effectiveNative, 'en']);
    if (decksPending) await decksPending;
    const effectiveConfig = {
      ...config,
      nativeLanguage: effectiveNative
    };
    const cards = customCards && customCards.length > 0
      ? customCards
      : mixPatternCardsIntoSession(
          [effectiveConfig.targetLanguage],
          effectiveNative,
          effectiveConfig.cefrLevel,
          getUniqueCardsForSession(
            effectiveConfig.targetLanguage,
            effectiveNative,
            effectiveConfig.cefrLevel,
            effectiveConfig.selectedCategories,
            effectiveConfig.questionCount,
            true
          ),
          effectiveConfig.questionCount
        );
    setSinglePlayerCards(cards);
    setSinglePlayerSettings(effectiveConfig);
    setCurrentScreen('SINGLE_PLAYER');
  };

  const handlePracticeMistakes = () => {
    const { cards: reviewCards, targetLanguage, nativeLanguage } = buildMistakeReviewSession();
    if (reviewCards.length === 0) return;
    setIsSingleSetupOpen(false);
    const reviewConfig: SinglePlayerSettings = {
      ...singlePlayerSettings,
      targetLanguage,
      nativeLanguage,
      questionCount: reviewCards.length,
      displayMode: 'translate_to_target'
    };
    handleStartSinglePlayer(reviewConfig, reviewCards);
  };

  const handleSinglePlayerFinish = (report: SinglePlayerSessionReport) => {
    try {
      const weakIds = new Set((report.weakCards || []).map((w) => w.id));
      const correctCards = (report.results || [])
        .map((r) => r.card)
        .filter((c) => c && !weakIds.has(c.id));
      recordCompletedRound({
        score: report.totalScore || 0,
        weakCards: report.weakCards || [],
        correctCards,
        mode: 'solo',
      });
    } catch {
      // keep report navigation resilient
    }
    setSinglePlayerReport(report);
    setCurrentScreen('SINGLE_REPORT');
  };

  const [isPlacementOpen, setIsPlacementOpen] = useState(false);
  const [placementIsFirstTime, setPlacementIsFirstTime] = useState(false);
  const [placementPostAction, setPlacementPostAction] = useState<'practice' | 'leitner'>('practice');

  /** Quick-Start Activation (<15s): 1-click launch with smart saved defaults (prompts placement test on first run) */
  const launchQuickStartWithLevel = (levelOverride?: CEFRLevel) => {
    const targetLang = settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'nl';
    const nativeLang = settings.nativeLanguage || settings.language || (isRtlLang(settings.language) ? 'fa' : 'en');
    const level =
      levelOverride ||
      (settings.cefrLevel && settings.cefrLevel !== 'all'
        ? settings.cefrLevel
        : singlePlayerSettings.cefrLevel || 'A1');
    handleStartSinglePlayer({
      ...singlePlayerSettings,
      targetLanguage: targetLang,
      nativeLanguage: nativeLang,
      cefrLevel: level,
      questionCount: 10,
      displayMode: singlePlayerSettings.displayMode || 'translate_to_target',
    });
  };

  const handleQuickStart = () => {
    const targetLang = settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'nl';
    if (!hasCompletedPlacement(targetLang)) {
      setPlacementPostAction('practice');
      setPlacementIsFirstTime(true);
      setIsPlacementOpen(true);
      return;
    }
    launchQuickStartWithLevel();
  };

  const handleOpenLeitnerFromHome = () => {
    const targetLang = settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'nl';
    if (!hasCompletedPlacement(targetLang)) {
      setPlacementPostAction('leitner');
      setPlacementIsFirstTime(true);
      setIsPlacementOpen(true);
      return;
    }
    setCurrentScreen('LEITNER');
  };

  /** 60-Second Instant Blitz Duel ("Dead-Time" Quick Match) */
  const handleOpenBlitz = async () => {
    const targetLang = settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'nl';
    const nativeLang = settings.nativeLanguage || settings.language || (isRtlLang(settings.language) ? 'fa' : 'en');
    const level =
      settings.cefrLevel && settings.cefrLevel !== 'all'
        ? settings.cefrLevel
        : singlePlayerSettings.cefrLevel || 'A1';
    const decksPending = loadDecksIfNeeded([targetLang, nativeLang, 'en']);
    if (decksPending) await decksPending;
    const pool = getUniqueCardsForSession(targetLang, nativeLang, level, settings.selectedCategories, 14, false);
    const fallbackPool =
      pool.length > 0
        ? pool
        : buildSessionCardPool([targetLang], settings.selectedCategories, level, nativeLang, 'standard').slice(0, 14);
    setBlitzCards(fallbackPool);
    setIsBlitzOpen(true);
  };

  const handlePracticeWeakCards = (weakCards: LanguageCard[]) => {
    setSinglePlayerCards(weakCards);
    setSinglePlayerSettings(prev => ({
      ...prev,
      nativeLanguage: prev.nativeLanguage || settings.nativeLanguage || settings.language || 'fa'
    }));
    setCurrentScreen('SINGLE_PLAYER');
  };

  const handleOpenDuel = () => {
    sound.playClick();
    setIsDuelSetupOpen(true);
  };

  const handleStartDuel = async (duelSet: DuelSettings) => {
    setDuelSettings(duelSet);
    setIsDuelSetupOpen(false);
    const effectiveNative = duelSet.nativeLanguage || settings.nativeLanguage || settings.language || 'fa';
    const decksPending = loadDecksIfNeeded([duelSet.targetLanguage, effectiveNative, 'en']);
    if (decksPending) await decksPending;
    const duelRegularCards = getUniqueCardsForSession(
      duelSet.targetLanguage,
      effectiveNative,
      duelSet.cefrLevel,
      settings.selectedCategories,
      Math.max(duelSet.winningScore * 4, 30),
      false
    );
    const cards = mixPatternCardsIntoSession(
      [duelSet.targetLanguage],
      effectiveNative,
      duelSet.cefrLevel,
      duelRegularCards
    );
    setDuelCards(cards.length > 0 ? cards : buildSessionCardPool(
      [duelSet.targetLanguage],
      settings.selectedCategories,
      duelSet.cefrLevel,
      effectiveNative,
      'standard'
    ));
    setCurrentScreen('DUEL_GAME');
  };

  const handleStartOnlineDuel = async (roomCode?: string) => {
    try {
      if (roomCode === '__matchmake__') {
        const targetLang = settings.targetLanguages?.[0] || 'nl';
        const effectiveNative = settings.nativeLanguage || settings.language || (isRtlLang(settings.language) ? 'fa' : 'en');
        const decksPending = loadDecksIfNeeded([targetLang, effectiveNative, 'en']);
        if (decksPending) await decksPending;
        const onlineDuelLevel = (settings.cefrLevel && settings.cefrLevel !== 'all') ? settings.cefrLevel : 'A1';
        const match = await findOnlineDuelMatch(
          settings.playerName || (tx(isRtlLang(settings.language), 'بازیکن ۱', 'Player 1')),
          '🕹️',
          targetLang,
          effectiveNative,
          onlineDuelLevel,
          5
        );
        setOnlineDuelRoom(match.room);
        setOnlineDuelMyRole(match.myPlayerRole);
        setCurrentScreen('ONLINE_DUEL');
      } else if (roomCode) {
        const joinResult = await joinOnlineDuelRoom(
          roomCode,
          settings.playerName || (tx(isRtlLang(settings.language), 'بازیکن ۲', 'Player 2')),
          '👾'
        );
        if ('error' in joinResult) {
          showAppToast(joinResult.error);
          return;
        }
        setOnlineDuelRoom(joinResult.room);
        setOnlineDuelMyRole(joinResult.myPlayerRole);
        setCurrentScreen('ONLINE_DUEL');
      } else {
        const targetLang = settings.targetLanguages?.[0] || 'nl';
        const effectiveNative = settings.nativeLanguage || settings.language || (isRtlLang(settings.language) ? 'fa' : 'en');
        const decksPending = loadDecksIfNeeded([targetLang, effectiveNative, 'en']);
        if (decksPending) await decksPending;
        // دوئل آنلاین: میزبان کارت‌ها را بر اساس سطح انتخابی می‌سازد و بازی‌های الگو هم‌سطح را رندوم مخلوط می‌کند
        const hostDuelLevel = (settings.cefrLevel && settings.cefrLevel !== 'all') ? settings.cefrLevel : 'A1';
        const hostRegularCards = getUniqueCardsForSession(
          targetLang,
          effectiveNative,
          hostDuelLevel,
          settings.selectedCategories,
          30,
          false
        );
        const cards = mixPatternCardsIntoSession(
          [targetLang],
          effectiveNative,
          hostDuelLevel,
          hostRegularCards
        );
        const pool = cards.length > 0 ? cards : buildSessionCardPool(
          [targetLang],
          settings.selectedCategories,
          hostDuelLevel,
          effectiveNative,
          'standard'
        );

        const room = await createOnlineDuelRoom(
          settings.playerName || (tx(isRtlLang(settings.language), 'میزبان', 'Host')),
          '🕹️',
          targetLang,
          effectiveNative,
          hostDuelLevel,
          5,
          pool,
          true
        );
        setOnlineDuelRoom(room);
        setOnlineDuelMyRole('p1');
        setCurrentScreen('ONLINE_DUEL');
      }
    } catch (e: any) {
      console.error('Error starting online duel:', e);
      showAppToast(tx(isRtlLang(settings.language), 'ارتباط با سرور آنلاین برقرار نشد. اینترنت خود را بررسی کنید و دوباره تلاش کنید.', 'Could not connect to the online room. Please check your connection and try again.'));
    }
  };

  // Android hardware/gesture back button navigation support via History API
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    const isSubView =
      currentScreen !== 'INTRO' ||
      isSingleSetupOpen ||
      isDuelSetupOpen ||
      isLeaderboardOpen ||
      isPlacementOpen ||
      isBlitzOpen;
    if (isSubView && window.history.state?.dourScreen !== currentScreen) {
      try {
        window.history.pushState({ dourScreen: currentScreen }, '');
      } catch {
        // ignore history errors in sandboxed iframes
      }
    }
  }, [currentScreen, isSingleSetupOpen, isDuelSetupOpen, isLeaderboardOpen, isPlacementOpen, isBlitzOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (isSingleSetupOpen) { setIsSingleSetupOpen(false); return; }
      if (isDuelSetupOpen) { setIsDuelSetupOpen(false); return; }
      if (isLeaderboardOpen) { setIsLeaderboardOpen(false); return; }
      if (isPlacementOpen) { setIsPlacementOpen(false); return; }
      if (isBlitzOpen) { setIsBlitzOpen(false); return; }
      if (currentScreen === 'HELP') { closeHelp(); return; }
      if (isRestorableGame) {
        // An accidental back gesture must not lose a running party game: home offers "resume"
        persistActiveSessionRef.current();
        setGameStatus(GameStatus.Setup);
        setCurrentScreen('INTRO');
        return;
      }
      if (['GAME', 'SINGLE_PLAYER', 'DUEL_GAME', 'ONLINE_GAME', 'ONLINE_DUEL'].includes(currentScreen)) {
        handleExitToHome();
        return;
      }
      if (currentScreen !== 'INTRO') {
        setCurrentScreen('INTRO');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentScreen, isSingleSetupOpen, isDuelSetupOpen, isLeaderboardOpen, isPlacementOpen, isBlitzOpen, isRestorableGame]);

  return (
    <main 
      className="w-full max-w-lg sm:max-w-xl md:max-w-2xl mx-auto flex flex-col relative bg-[var(--bg)] text-[var(--ink)] min-h-0 flex-1 overflow-x-hidden overflow-y-auto" 
      style={{ 
        height: '100%', 
        maxHeight: '100dvh',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        ...shakeStyle
      }}
    >
      <AppErrorBoundary isRTL={isRtlLang(settings.language)} currentScreen={currentScreen} onResetHome={() => setCurrentScreen('INTRO')}>
      <React.Suspense
        fallback={
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-[var(--mute)] font-ui">
            <div className="w-8 h-8 rounded-full border-3 border-[var(--lapis)] border-t-transparent animate-spin" />
            <span className="text-xs font-bold">{tx(isRtlLang(settings.language), 'در حال بارگذاری...', 'Loading...')}</span>
          </div>
        }
      >
      {/* Decoupled Game Feel & Juice Feedback Overlay (Layers 1, 2, 3) */}
      <FeedbackOverlay />

      {/* Global Retro Arcade Ambient Background */}
      <ArcadeBackground />
      
      {/* Google Maps API Quota Exceeded Banner (Demo Key Handling) */}
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-[200] w-full bg-amber-100 border-b border-amber-300 text-amber-950 px-3 py-2 text-xs font-medium flex items-center justify-between gap-2 shadow-sm"
          dir="ltr"
        >
          <span className="leading-snug">
            Google Maps API quota exceeded for this free key. Please try again later, or see the{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-bold hover:text-amber-800"
            >
              Google Maps AI Studio documentation
            </a>{' '}
            to switch to your own Google Cloud project key.
          </span>
          <button
            type="button"
            onClick={() => setGmpQuotaExceeded(false)}
            aria-label="Dismiss quota notice"
            className="px-2 py-0.5 rounded bg-amber-200/80 hover:bg-amber-300 text-amber-950 font-bold cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Remote Version Gate (Force Update / Optional Update Banner) */}
      <UpdateGate language={settings.language} />

      {/* 60-Second Instant Blitz Duel Modal */}
      <BlitzDuelModal
        isOpen={isBlitzOpen}
        onClose={() => setIsBlitzOpen(false)}
        cards={blitzCards}
        targetLanguage={settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'nl'}
        nativeLanguage={settings.nativeLanguage || settings.language || 'fa'}
        cefrLevel={(settings.cefrLevel && settings.cefrLevel !== 'all' ? settings.cefrLevel : singlePlayerSettings.cefrLevel || 'A1') as CEFRLevel}
        isRTL={isRtlLang(settings.language)}
        onPlayAgain={() => {
          setIsBlitzOpen(false);
          setTimeout(() => { handleOpenBlitz(); }, 50);
        }}
      />

      {/* Offline PWA Connectivity Indicator */}
      <OfflineIndicator language={settings.language} />

      {/* 1. INTRO SCREEN */}
      {currentScreen === 'INTRO' && (
        <IntroScreen
          language={settings.language}
          settings={settings}
          onUpdateSettings={saveSettings}
          onLanguageChange={handleGlobalLanguageChange}
          onNext={() => setCurrentScreen('SETUP')}
          onQuickStart={handleQuickStart}
          onOpenBlitz={handleOpenBlitz}
          onOpenPlacementTest={() => {
            setPlacementPostAction('practice');
            setPlacementIsFirstTime(false);
            setIsPlacementOpen(true);
          }}
          onOpenSinglePlayer={handleOpenSinglePlayer}
          onOpenDuel={handleOpenDuel}
          onOpenOnline={() => setCurrentScreen('ONLINE_LOBBY')}
          onOpenHistory={() => setCurrentScreen('HISTORY')}
          onOpenHelp={() => openHelp('intro')}
          onOpenLeitner={handleOpenLeitnerFromHome}
          onOpenDictionary={() => setCurrentScreen('DICTIONARY')}
          onResumeSession={handleResumeActiveSession}
          onDiscardSession={handleDiscardActiveSession}
        />
      )}

      {/* 1.5 ONLINE MULTIPLAYER LOBBY */}
      {currentScreen === 'ONLINE_LOBBY' && (
        <OnlineLobbyScreen
          language={settings.language}
          initialSettings={settings}
          initialRoomCode={initialRoomCode}
          onStartGame={(room, myPlayerId) => {
            setOnlineRoom(room);
            setOnlinePlayerId(myPlayerId);
            setCurrentScreen('ONLINE_GAME');
          }}
          onStartDuelGame={(room, myRole) => {
            setOnlineDuelRoom(room);
            setOnlineDuelMyRole(myRole);
            setCurrentScreen('ONLINE_DUEL');
          }}
          onBack={() => setCurrentScreen('SETUP')}
        />
      )}

      {/* 1.6 ONLINE GAMEPLAY SCREEN */}
      {currentScreen === 'ONLINE_GAME' && onlineRoom && (
        <OnlineGameplayScreen
          initialRoom={onlineRoom}
          myPlayerId={onlinePlayerId}
          language={settings.language}
          onExit={() => {
            setOnlineRoom(null);
            setCurrentScreen('INTRO');
          }}
          onExitHome={() => {
            setOnlineRoom(null);
            setCurrentScreen('INTRO');
          }}
          onExitSetup={() => {
            setOnlineRoom(null);
            setCurrentScreen('ONLINE_LOBBY');
          }}
          onOpenHelp={() => openHelp('rules')}
        />
      )}

      {/* 2. LANGUAGE SELECT SCREEN (Optional fallback / deep link) */}
      {currentScreen === 'LANGUAGE_SELECT' && (
        <LanguageSelectScreen
          settings={settings}
          onSave={saveSettings}
          onNext={() => setCurrentScreen('SETUP')}
          onBack={() => setCurrentScreen('INTRO')}
          onOpenHelp={() => openHelp('languageSelect')}
        />
      )}

      {/* 3. CATEGORY SELECT SCREEN (Optional fallback / deep link) */}
      {currentScreen === 'CATEGORIES' && (
        <CategoryScreen
          settings={settings}
          onSave={saveSettings}
          onNext={() => setCurrentScreen('SETUP')}
          onBack={() => setCurrentScreen('SETUP')}
          onOpenHelp={() => openHelp('categories')}
        />
      )}

      {/* 4. SETUP SCREEN (Unified fast setup: Languages, CEFR, Players, Topics, Duration) */}
      {currentScreen === 'SETUP' && (
        <SetupScreen
          settings={settings}
          onSave={saveSettings}
          onNext={prepareGameSeating}
          onBack={() => setCurrentScreen('INTRO')}
          onOpenHelp={() => openHelp('rules')}
          onOpenOnline={() => setCurrentScreen('ONLINE_LOBBY')}
        />
      )}

      {/* 5. PLAYER NAMES SCREEN (Optional fallback / deep link) */}
      {currentScreen === 'PLAYERS' && (
        <PlayerNameScreen
          settings={settings}
          onSave={saveSettings}
          onStart={prepareGameSeating}
          onBack={() => setCurrentScreen('SETUP')}
          onOpenHelp={() => openHelp('setup')}
        />
      )}

      {/* 6. SEATING CONFIRM SCREEN */}
      {currentScreen === 'SEATING_CONFIRM' && (
        <SeatingConfirmScreen
          players={players}
          teams={teams}
          settings={settings}
          onConfirm={startConfirmedGame}
          onBack={handleExitToSetup}
          onExitHome={handleExitToHome}
          onExitSetup={handleExitToSetup}
          onUpdatePlayer={handleUpdatePlayer}
          onRandomizePlayers={handleRandomizePlayers}
          onOpenHelp={() => openHelp('rules')}
        />
      )}

      {/* 7. GAMEPLAY SCREEN */}
      {currentScreen === 'GAME' && (
        <GameplayScreen
          settings={settings}
          onUpdateSettings={saveSettings}
          gameStatus={gameStatus}
          setGameStatus={setGameStatus}
          teams={teams}
          setTeams={setTeams}
          players={players}
          currentRound={currentRound}
          setCurrentRound={setCurrentRound}
          activePlayerIndex={activePlayerIndex}
          setActivePlayerIndex={setActivePlayerIndex}
          roundTimer={roundTimer}
          setRoundTimer={setRoundTimer}
          currentCard={currentCard}
          setCurrentCard={setCurrentCard}
          swapCooldown={swapCooldown}
          onGetNextWord={getNextWord}
          onResume={handleResume}
          isPoolExhausted={isPoolExhausted}
          onFinish={handleGameFinish}
          onExit={handleExitToHome}
          onExitHome={handleExitToHome}
          onExitSetup={handleExitToSetup}
          onOpenHelp={() => openHelp('rules')}
          playedCards={playedCards}
          setPlayedCards={setPlayedCards}
          onRequeueCard={handleRequeueCard}
          onOpenLeitner={() => setCurrentScreen('LEITNER')}
        />
      )}

      {/* 8. HISTORY SCREEN */}
      {currentScreen === 'HISTORY' && (
        <HistoryScreen
          history={history}
          onBack={() => setCurrentScreen('INTRO')}
          language={settings.language}
        />
      )}

      {/* 9. HELP SCREEN */}
      {currentScreen === 'HELP' && (
        <HelpScreen
          language={settings.language}
          initialSection={activeHelpSection}
          onClose={closeHelp}
          onLanguageChange={handleGlobalLanguageChange}
        />
      )}

      {/* 10. SINGLE-PLAYER FLASHCARDS & VOICE CHALLENGE */}
      {currentScreen === 'SINGLE_PLAYER' && (
        <SinglePlayerScreen
          key={`${singlePlayerSettings.displayMode}-${singlePlayerSettings.targetLanguage}-${singlePlayerCards.length}`}
          initialCards={singlePlayerCards}
          initialSettings={singlePlayerSettings}
          uiLanguage={settings.language}
          onFinish={handleSinglePlayerFinish}
          onExit={handleExitToHome}
          onExitHome={handleExitToHome}
          onExitSetup={handleSinglePlayerExitToSetup}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        />
      )}

      {/* 11. SINGLE-PLAYER REPORT & ANALYTICS */}
      {currentScreen === 'SINGLE_REPORT' && singlePlayerReport && (
        <SinglePlayerReportScreen
          report={singlePlayerReport}
          uiLanguage={settings.language}
          language={settings.language}
          onPlayAgain={() => handleStartSinglePlayer(singlePlayerSettings)}
          onPracticeWeakCards={handlePracticeWeakCards}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
          onExit={() => setCurrentScreen('INTRO')}
          onOpenSettings={handleSinglePlayerExitToSetup}
        />
      )}

      {/* 12. TWO-PLAYER HEAD-TO-HEAD SHARED SCREEN DUEL */}
      {currentScreen === 'DUEL_GAME' && duelSettings && (
        <DuelScreen
          settings={duelSettings}
          cards={duelCards}
          uiLanguage={settings.language}
          onExit={handleExitToHome}
          onExitHome={handleExitToHome}
          onExitSetup={handleDuelExitToSetup}
          isRTL={isRtlLang(settings.language)}
        />
      )}

      {/* 13. TWO-PLAYER REAL-TIME ONLINE DUEL ACROSS 2 PHONES */}
      {currentScreen === 'ONLINE_DUEL' && onlineDuelRoom && (
        <OnlineDuelScreen
          initialRoom={onlineDuelRoom}
          myRole={onlineDuelMyRole}
          uiLanguage={settings.language}
          onExit={() => {
            setOnlineDuelRoom(null);
            setCurrentScreen('INTRO');
          }}
          onExitHome={() => {
            setOnlineDuelRoom(null);
            setCurrentScreen('INTRO');
          }}
          onExitSetup={() => {
            setOnlineDuelRoom(null);
            setCurrentScreen('INTRO');
            setIsDuelSetupOpen(true);
          }}
          onOpenHelp={() => openHelp('rules')}
          isRTL={isRtlLang(settings.language)}
        />
      )}

      {/* دیکشنری تصویری */}
      {currentScreen === 'DICTIONARY' && (
        <PictureDictionaryScreen
          language={settings.language}
          isRTL={isRtlLang(settings.language)}
          targetLanguage={settings.targetLanguages?.[0]}
          nativeLanguage={settings.nativeLanguage}
          onExit={() => setCurrentScreen('INTRO')}
        />
      )}

      {/* 14. LEITNER SPACED REPETITION SCREEN */}
      {currentScreen === 'LEITNER' && (
        <LeitnerScreen
          language={settings.language}
          targetLanguage={(settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'en') as Language}
          nativeLanguage={(settings.nativeLanguage || settings.language || (isRtlLang(settings.language) ? 'fa' : 'en')) as Language}
          cefrLevel={(settings.cefrLevel && settings.cefrLevel !== 'all' ? settings.cefrLevel : singlePlayerSettings.cefrLevel || 'A1') as CEFRLevel}
          onExit={() => setCurrentScreen('INTRO')}
          isRTL={isRtlLang(settings.language)}
        />
      )}

      {/* MODALS */}
      <SinglePlayerSetupModal
        isOpen={isSingleSetupOpen}
        language={settings.language}
        initialSettings={singlePlayerSettings}
        onClose={() => setIsSingleSetupOpen(false)}
        onSettingsChange={(nextSolo) => {
          setSinglePlayerSettings(nextSolo);
          saveSettings({
            ...settings,
            targetLanguages: [nextSolo.targetLanguage],
            nativeLanguage: nextSolo.nativeLanguage,
            cefrLevel: nextSolo.cefrLevel
          });
        }}
        onStart={handleStartSinglePlayer}
        onPracticeMistakes={handlePracticeMistakes}
        onOpenLeitner={() => {
          setIsSingleSetupOpen(false);
          setCurrentScreen('LEITNER');
        }}
        onOpenPlacementTest={() => {
          setIsSingleSetupOpen(false);
          setPlacementPostAction('practice');
          setPlacementIsFirstTime(false);
          setIsPlacementOpen(true);
        }}
      />

      <PlacementTestModal
        isOpen={isPlacementOpen}
        uiLanguage={settings.language}
        targetLanguage={(settings.targetLanguages?.[0] || singlePlayerSettings.targetLanguage || 'nl') as Language}
        nativeLanguage={(settings.nativeLanguage || settings.language || (isRtlLang(settings.language) ? 'fa' : 'en')) as Language}
        isFirstTimePrompt={placementIsFirstTime}
        onClose={() => setIsPlacementOpen(false)}
        onChangeTargetLanguage={(newLang) => {
          saveSettings({ ...settings, targetLanguages: [newLang] });
          setSinglePlayerSettings(prev => ({ ...prev, targetLanguage: newLang }));
        }}
        onComplete={(recommendedLevel, startPracticeNow) => {
          setIsPlacementOpen(false);
          saveSettings({ ...settings, cefrLevel: recommendedLevel });
          setSinglePlayerSettings(prev => ({ ...prev, cefrLevel: recommendedLevel }));
          if (placementPostAction === 'leitner') {
            setCurrentScreen('LEITNER');
          } else if (startPracticeNow) {
            launchQuickStartWithLevel(recommendedLevel);
          }
        }}
        onSkipToPractice={() => {
          setIsPlacementOpen(false);
          if (placementPostAction === 'leitner') {
            setCurrentScreen('LEITNER');
          } else {
            launchQuickStartWithLevel();
          }
        }}
      />

      <DuelSetupModal
        isOpen={isDuelSetupOpen}
        onClose={() => setIsDuelSetupOpen(false)}
        onStartDuel={handleStartDuel}
        onStartOnlineDuel={handleStartOnlineDuel}
        currentLanguage={settings.targetLanguages?.[0] || 'nl'}
        uiLanguage={settings.language}
        nativeLanguage={settings.nativeLanguage}
        isRTL={isRtlLang(settings.language)}
      />

      {isLeaderboardOpen && <LeaderboardModal
        isOpen={isLeaderboardOpen}
        language={settings.language}
        onClose={() => setIsLeaderboardOpen(false)}
      />}

      {appToast && (
        <div
          role="alert"
          data-testid="app-error-toast"
          dir={isRtlLang(settings.language) ? 'rtl' : 'ltr'}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-2rem)] max-w-sm bg-[var(--panel)] border border-[var(--vermilion)]/50 text-[var(--ink)] rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3 animate-fade-in"
        >
          <span className="text-xs font-bold leading-relaxed">{appToast}</span>
          <button
            type="button"
            onClick={() => setAppToast(null)}
            aria-label={tx(isRtlLang(settings.language), 'بستن', 'Close')}
            className="w-8 h-8 rounded-full bg-[var(--bg)] border border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center shrink-0 text-xs font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      </React.Suspense>
      </AppErrorBoundary>
    </main>
  );
};

export default App;

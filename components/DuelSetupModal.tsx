import React, { useState, useEffect, useMemo } from 'react';
import { Swords, X, Play, RotateCw, Users, Sparkles, Trophy, Smartphone, Wifi, Globe, KeyRound, ChevronDown, Search, Check, Plus } from 'lucide-react';
import { Language, CEFRLevel } from '../types';
import { SUPPORTED_LANGUAGES, ARCADE_AVATARS, ARCADE_CHARACTERS, CEFR_LEVELS, getCefrText, isPracticeReady } from '../constants';
import { sound } from '../soundManager';
import { toPersianDigits } from '../ui';
import { tx, txt, uiDigits, langName } from '../i18n/runtime';

export interface DuelSettings {
  player1Name: string;
  player1Avatar: string;
  player2Name: string;
  player2Avatar: string;
  targetLanguage: Language;
  nativeLanguage?: Language;
  cefrLevel: CEFRLevel;
  winningScore: number;
  faceToFaceRotation: boolean;
  sabotageEnabled: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onStartDuel: (settings: DuelSettings) => void;
  onStartOnlineDuel?: (roomCode?: string) => void;
  currentLanguage: Language;
  uiLanguage?: Language;
  /** زبان مادری از تنظیمات؛ اگر نباشد از زبان برنامه حدس زده می‌شود */
  nativeLanguage?: Language;
  isRTL?: boolean;
}

export const DuelSetupModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onStartDuel,
  onStartOnlineDuel,
  currentLanguage,
  uiLanguage = 'fa',
  nativeLanguage,
  isRTL = true
}) => {
  const isEn = uiLanguage === 'en' || uiLanguage === 'en-US' || !isRTL;
  const duelNative: Language = nativeLanguage || (isEn ? 'en' : 'fa');
  const defaultP1 = tx(!isEn, 'بازیکن ۱ (آبی)', 'Player 1 (Blue)');
  const defaultP2 = tx(!isEn, 'بازیکن ۲ (قرمز)', 'Player 2 (Red)');

  // Device Mode: 'single_phone' (Shared Screen) vs 'two_phones' (Online 2 Phones)
  const [deviceMode, setDeviceMode] = useState<'single_phone' | 'two_phones'>('single_phone');
  const [onlineRoomCodeInput, setOnlineRoomCodeInput] = useState<string>('');

  const [player1Name, setPlayer1Name] = useState(defaultP1);
  const [player2Name, setPlayer2Name] = useState(defaultP2);
  const [targetLanguage, setTargetLanguage] = useState<Language>(currentLanguage || 'nl');
  const [isLangPickerOpen, setIsLangPickerOpen] = useState(false);
  const [searchLang, setSearchLang] = useState('');
  const [cefrLevel, setCefrLevel] = useState<CEFRLevel>('A1');
  const [winningScore, setWinningScore] = useState<number>(5);

  // Synchronize player names and target language when language or open state changes
  useEffect(() => {
    if (isOpen) {
      if (currentLanguage) {
        setTargetLanguage(currentLanguage);
      }
      if (!player1Name || player1Name === 'بازیکن ۱ (آبی)' || player1Name === 'Player 1 (Blue)') {
        setPlayer1Name(defaultP1);
      }
      if (!player2Name || player2Name === 'بازیکن ۲ (قرمز)' || player2Name === 'Player 2 (Red)') {
        setPlayer2Name(defaultP2);
      }
    }
  }, [isOpen, isRTL, isEn, defaultP1, defaultP2, currentLanguage]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isLangPickerOpen) {
          setIsLangPickerOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLangPickerOpen, onClose]);

  if (!isOpen) return null;

  const handleStart = () => {
    sound.playStartGame();
    onStartDuel({
      player1Name: player1Name.trim() || tx(!isEn, 'بازیکن ۱', 'Player 1'),
      player1Avatar: '',
      player2Name: player2Name.trim() || tx(!isEn, 'بازیکن ۲', 'Player 2'),
      player2Avatar: '',
      targetLanguage,
      nativeLanguage: duelNative,
      cefrLevel,
      winningScore,
      faceToFaceRotation: true,
      sabotageEnabled: false
    });
  };

  return (
    <div 
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0E1530]/65 backdrop-blur-sm animate-fade-in font-ui"
      dir={((isRTL ? 'rtl' : 'ltr'))}
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-2xl overflow-hidden text-[var(--ink)] flex flex-col max-h-[92dvh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Unified Modal Header */}
        <div className="bg-[var(--panel)] px-4 py-3 flex items-center justify-between border-b border-[var(--line)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--vermilion-soft)] text-[var(--vermilion)] flex items-center justify-center shrink-0">
              <Swords size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[var(--ink)] leading-tight truncate">
                {tx(isRTL, 'دوئل سرعتی دونفره ⚔️', '1v1 Speed Duel')}
              </h2>
              <span className="text-[11px] font-medium text-[var(--mute)] block truncate">
                {tx(isRTL, 'مسابقه سرعتی دونفره (حضوری یا آنلاین اینترنتی)', 'Head-to-head duel (Local or Online Match)')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label={tx(isRTL, 'بستن', 'Close')}
            className="w-10 h-10 rounded-full bg-[var(--bg)] hover:bg-[var(--line)] border border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
          {/* DEVICE MODE SELECTOR (1 Phone vs 2 Phones) */}
          <div className="bg-[var(--bg)] p-1 rounded-2xl border border-[var(--line)] grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => { sound.playClick(); setDeviceMode('single_phone'); }}
              className={`py-2 px-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                deviceMode === 'single_phone'
                  ? 'bg-[var(--lapis)] text-white shadow-xs'
                  : 'text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
            >
              <Smartphone size={15} />
              <span>{tx(isRTL, 'حضوری (۱ گوشی)', 'Local (1 Phone)')}</span>
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setDeviceMode('two_phones'); }}
              className={`py-2 px-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                deviceMode === 'two_phones'
                  ? 'bg-gradient-to-r from-[#2347C5] to-[#E0533C] text-white shadow-xs'
                  : 'text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
            >
              <Globe size={15} />
              <span>{tx(isRTL, '🌐 آنلاین (۲ گوشی)', 'Online (2 Phones)')}</span>
            </button>
          </div>

          {/* TWO PHONES (ONLINE 1v1 DUEL) SECTION */}
          {deviceMode === 'two_phones' && (
            <div className="p-3.5 bg-gradient-to-br from-blue-50/80 to-red-50/80 dark:from-blue-950/30 dark:to-red-950/30 border-2 border-[var(--lapis)]/40 rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <Globe size={16} className="text-[var(--lapis)]" />
                <h4 className="text-xs font-black text-[var(--ink)]">
                  {tx(isRTL, 'مسابقه زنده دونفره روی دو گوشی جداگانه', 'Live 1v1 Duel on 2 Separate Phones')}
                </h4>
              </div>
              <p className="text-[11px] text-[var(--mute)] leading-relaxed">
                {tx(isRTL, 'هر بازیکن روی گوشی خودش بازی می‌کند؛ کارت‌ها و پاسخ‌ها هم‌زمان و زنده در هر دو گوشی همگام می‌شوند!', 'Each player plays on their own device. Cards, reflexes, and scores sync in real-time!')}
              </p>

              <div className="space-y-2 pt-1">
                {/* Quick 1v1 Matchmaking */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                    onStartOnlineDuel?.('__matchmake__');
                  }}
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-[#2347C5] to-[#E0533C] hover:brightness-105 text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Swords size={15} />
                  <span>{tx(isRTL, 'مچ‌یابی آنلاین دونفره (سریع)', 'Find 1v1 Online Duel Match')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                    onStartOnlineDuel?.();
                  }}
                  className="w-full py-2.5 px-3 bg-[var(--lapis)] hover:bg-[#1a38a0] text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Wifi size={14} />
                  <span>{tx(isRTL, '👑 ایجاد اتاق دوئل آنلاین (میزبان)', 'Host Online Duel Room')}</span>
                </button>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={onlineRoomCodeInput}
                    onChange={e => setOnlineRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder={tx(isRTL, 'کد اتاق حریف (مثلاً D28)', 'Room Code (e.g. D28)')}
                    className="flex-1 text-xs font-black px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-[var(--ink)] outline-none uppercase"
                  />
                  <button
                    type="button"
                    disabled={!onlineRoomCodeInput.trim()}
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      onStartOnlineDuel?.(onlineRoomCodeInput.trim());
                    }}
                    className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <KeyRound size={14} />
                    <span>{tx(isRTL, 'ورود', 'Join')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Players Card Configuration (Only for local single-phone 1v1 mode) */}
          {deviceMode === 'single_phone' && (
          <div className="grid grid-cols-2 gap-3" data-testid="duel-local-players">
            {/* Player 1 (Blue) */}
            <div className="p-3 bg-[var(--lapis-soft)]/50 border-2 border-[var(--lapis)]/40 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[var(--lapis-on-soft)]">
                  {tx(isRTL, 'بازیکن ۱ (پایین / آبی)', 'Player 1 (Bottom / Blue)')}
                </span>
                <span className="w-5 h-5 rounded-md bg-[var(--lapis)] text-[var(--on-lapis)] text-[10px] font-black flex items-center justify-center">
                  #{uiDigits(isRTL, 1)}
                </span>
              </div>
              <input
                type="text"
                value={player1Name}
                onChange={e => setPlayer1Name(e.target.value)}
                maxLength={16}
                className="w-full text-xs font-bold px-2.5 py-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-[var(--ink)] outline-none focus:border-[var(--lapis)]"
                placeholder={tx(isRTL, 'نام بازیکن ۱', 'Player 1')}
              />
            </div>

            {/* Player 2 (Red) */}
            <div className="p-3 bg-[var(--vermilion-soft)]/60 border-2 border-[var(--vermilion)]/40 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[var(--vermilion)]">
                  {tx(isRTL, 'بازیکن ۲ (بالا / قرمز)', 'Player 2 (Top / Red)')}
                </span>
                <span className="w-5 h-5 rounded-md bg-[var(--vermilion)] text-white text-[10px] font-black flex items-center justify-center">
                  #{uiDigits(isRTL, 2)}
                </span>
              </div>
              <input
                type="text"
                value={player2Name}
                onChange={e => setPlayer2Name(e.target.value)}
                maxLength={16}
                className="w-full text-xs font-bold px-2.5 py-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-[var(--ink)] outline-none focus:border-[var(--vermilion)]"
                placeholder={tx(isRTL, 'نام بازیکن ۲', 'Player 2')}
              />
            </div>
          </div>
          )}

          {/* Match Score Target */}
          <div className="bg-[var(--bg)] p-3 rounded-2xl border border-[var(--line)] space-y-2">
            <div className="flex items-center text-xs font-bold">
              <span className="flex items-center gap-1.5 text-[var(--ink)]">
                <Trophy size={14} className="text-[var(--saffron)]" />
                <span>{tx(isRTL, 'شرط پیروزی مسابقه (امتیاز هدف):', 'Winning Score Target:')}</span>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[3, 5, 7, 10].map(sc => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => { sound.playClick(); setWinningScore(sc); }}
                  className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    winningScore === sc
                      ? 'bg-[var(--teal)] text-white shadow-xs'
                      : 'bg-[var(--panel)] text-[var(--ink)] border border-[var(--line)] hover:bg-[var(--bg)]'
                  }`}
                >
                  {uiDigits(isRTL, sc)} {tx(isRTL, 'امتیاز', 'pts')}
                </button>
              ))}
            </div>
          </div>

          {/* Language Selection with Inline Removable Chip */}
          <div className="bg-[var(--bg)] p-3 rounded-2xl border border-[var(--line)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                <Globe size={14} className="text-[var(--lapis)]" />
                <span>{tx(isRTL, 'زبان رقابت دوئل:', 'Duel Language:')}</span>
              </span>
              <span className="text-[11px] font-bold text-[var(--lapis)]">
                {targetLanguage ? (tx(isRTL, '۱ زبان فعال', '1 active')) : ''}
              </span>
            </div>

            {/* Trigger Button with Removable Chip */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setIsLangPickerOpen(prev => !prev);
              }}
              className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--line)] hover:border-[var(--lapis)] flex items-center justify-between transition-colors shadow-xs gap-2"
              aria-expanded={isLangPickerOpen}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {targetLanguage ? (
                  (() => {
                    const lInfo = SUPPORTED_LANGUAGES.find(l => l.code === targetLanguage) || SUPPORTED_LANGUAGES[0];
                    return (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--lapis)] text-white text-xs font-bold shadow-xs max-w-full">
                        <span>{lInfo.flag}</span>
                        <span className="whitespace-nowrap truncate">
                          {langName(lInfo, isRTL)}
                        </span>
                        {!isRTL && (
                          <span className="text-[10px] opacity-80 whitespace-nowrap truncate font-mono uppercase">
                            ({lInfo.code})
                          </span>
                        )}
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label={txt(isRTL, 'حذف {0}', 'Remove {0}', [lInfo.name])}
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playClick();
                            setTargetLanguage('' as any);
                            setIsLangPickerOpen(true);
                          }}
                          className="w-5 h-5 rounded-full bg-white/20 hover:bg-white/40 active:scale-90 flex items-center justify-center shrink-0 cursor-pointer transition-transform ml-0.5 rtl:ml-0 rtl:mr-0.5"
                        >
                          <X size={11} strokeWidth={2.5} />
                        </span>
                      </span>
                    );
                  })()
                ) : (
                  <span className="text-xs font-bold text-[var(--mute)] flex items-center gap-1.5">
                    <Plus size={14} className="text-[var(--lapis)]" />
                    <span>{tx(isRTL, 'انتخاب زبان رقابت...', 'Choose language...')}</span>
                  </span>
                )}
              </div>
              <ChevronDown size={16} className={`text-[var(--mute)] transition-transform duration-200 shrink-0 ${isLangPickerOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {isLangPickerOpen && (
              <div className="p-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] shadow-sm space-y-2 animate-fade-in">
                <div className="relative">
                  <input
                    type="text"
                    value={searchLang}
                    onChange={e => setSearchLang(e.target.value)}
                    placeholder={tx(isRTL, 'جستجوی زبان...', 'Search languages...')}
                    className="w-full h-9 px-2.5 text-xs rounded-lg bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] placeholder-[var(--mute)] outline-none focus:border-[var(--lapis)] rtl:pr-7 ltr:pl-7"
                  />
                  <Search size={13} className="absolute top-1/2 -translate-y-1/2 text-[var(--mute)] pointer-events-none rtl:right-2 ltr:left-2" />
                  {searchLang && (
                    <button
                      type="button"
                      onClick={() => setSearchLang('')}
                      className="absolute top-1/2 -translate-y-1/2 text-[var(--mute)] hover:text-[var(--ink)] p-0.5 rtl:left-1.5 ltr:right-1.5"
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>

                <div className="max-h-44 overflow-y-auto space-y-1 no-scrollbar overscroll-contain">
                  {SUPPORTED_LANGUAGES.filter(l => isPracticeReady(l.code)).filter(l => {
                    const q = searchLang.trim().toLowerCase();
                    if (!q) return true;
                    return l.name.toLowerCase().includes(q) ||
                           l.persianName.toLowerCase().includes(q) ||
                           l.code.toLowerCase().includes(q);
                  }).map(l => {
                    const isSelected = targetLanguage === l.code;
                    return (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setTargetLanguage(l.code);
                          setIsLangPickerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-bold transition-all min-h-[40px] ${
                          isSelected
                            ? 'bg-[var(--lapis)] text-white shadow-xs'
                            : 'hover:bg-[var(--bg)] text-[var(--ink)]'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span>{l.flag}</span>
                          <span>{langName(l, isRTL)}</span>
                          {!isRTL && (
                            <span className={`text-[10px] uppercase font-mono ${isSelected ? 'opacity-80' : 'text-[var(--mute)]'}`}>
                              ({l.code})
                            </span>
                          )}
                        </span>
                        {isSelected && <Check size={13} strokeWidth={3} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Unified Single-Row Horizontal Scroll CEFR Level Strip */}
          <div className="bg-[var(--bg)] p-3 rounded-2xl border border-[var(--line)] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--ink)]">
                {tx(isRTL, 'سطح تسلط و دشواری (CEFR):', 'Proficiency Level (CEFR):')}
              </span>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-[var(--lapis-soft)] text-[var(--lapis-on-soft)]">
                <bdi dir="ltr">{cefrLevel === 'all' ? 'A1' : cefrLevel}</bdi>
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 -mx-0.5 px-0.5 flex-nowrap" role="radiogroup" aria-label={tx(isRTL, 'سطح دشواری', 'Proficiency Level')}>
              {CEFR_LEVELS.map(lvl => {
                const isSelected = (cefrLevel === 'all' ? 'A1' : cefrLevel) === lvl.id;
                const subText = getCefrText(lvl.name, uiLanguage) || lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    title={subText}
                    onClick={() => {
                      sound.playToggle();
                      setCefrLevel(lvl.id as CEFRLevel);
                    }}
                    className={`min-w-[50px] shrink-0 min-h-[42px] py-2 px-3 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                      isSelected
                        ? 'bg-[var(--lapis)] text-[var(--on-lapis)] shadow-xs font-black'
                        : 'bg-[var(--panel)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--lapis)]/40 font-bold'
                    }`}
                  >
                    <bdi dir="ltr" className="text-xs leading-none whitespace-nowrap">{lvl.code}</bdi>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Unified Full-Width Primary CTA Footer */}
        <div className="p-3.5 bg-[var(--panel)] border-t border-[var(--line)] shrink-0">
          <button
            type="button"
            disabled={deviceMode === 'single_phone' && !targetLanguage}
            onClick={() => {
              if (deviceMode === 'two_phones') {
                sound.playClick();
                onClose();
                onStartOnlineDuel?.(onlineRoomCodeInput.trim() || undefined);
              } else {
                handleStart();
              }
            }}
            className="disabled:opacity-50 disabled:cursor-not-allowed w-full min-h-[46px] py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-sm font-extrabold flex items-center justify-center gap-2 shadow-md active:scale-98 transition-all cursor-pointer"
          >
            {deviceMode === 'two_phones' ? (
              <>
                <Globe size={18} />
                <span>{tx(isRTL, 'شروع دوئل آنلاین', 'Start Online Duel')}</span>
              </>
            ) : (
              <>
                <Play size={18} fill="currentColor" />
                <span>{tx(isRTL, 'شروع مسابقه دوئل', 'Start Duel Match')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

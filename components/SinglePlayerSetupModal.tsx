import React, { useState, useEffect } from 'react';
import { 
  Language, 
  CEFRLevel, 
  SinglePlayerSettings, 
  SinglePlayerDisplayMode 
} from '../types';
import { SUPPORTED_LANGUAGES, CEFR_LEVELS, getCefrText, isPracticeReady, PRACTICE_READY_LANGUAGES } from '../constants';
import { FlagIcon } from './FlagIcon';
import { LanguagePickerModal } from './LanguagePickerModal';
import { sound } from '../soundManager';
import { tUI, isRtlLang, isPersianLang } from '../ui';
import { getSavedMistakes } from '../mistakeReviewService';
import { 
  X, 
  Play, 
  Headphones, 
  FileText, 
  Sparkles, 
  Clock, 
  Layers, 
  Volume2,
  Globe,
  Languages,
  ArrowRightLeft,
  RotateCcw,
  AlertCircle,
  Box,
  Target,
  Zap,
  VolumeX
} from 'lucide-react';
import { tx, txt, langName } from '../i18n/runtime';

interface Props {
  isOpen: boolean;
  language: Language;
  initialSettings: SinglePlayerSettings;
  onClose: () => void;
  onStart: (settings: SinglePlayerSettings) => void;
  onPracticeMistakes?: () => void;
  onOpenLeitner?: () => void;
}

const SinglePlayerSetupModal: React.FC<Props> = ({
  isOpen,
  language,
  initialSettings,
  onClose,
  onStart,
  onPracticeMistakes,
  onOpenLeitner
}) => {
  const t = tUI(language);
  const isRTL = isRtlLang(language);
  const isFa = isPersianLang(language);

  const [settings, setSettings] = useState<SinglePlayerSettings>(initialSettings);
  const [noMicMode, setNoMicMode] = useState<boolean>(() => {
    try { return localStorage.getItem('dor_no_mic_mode') === 'true'; } catch { return false; }
  });
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(
    initialSettings.cefrLevel && initialSettings.cefrLevel !== 'all' ? initialSettings.cefrLevel : 'A1'
  );
  const [pickerMode, setPickerMode] = useState<'target' | 'native' | null>(null);

  useEffect(() => {
    if (isOpen) {
      const validLvl = initialSettings.cefrLevel && initialSettings.cefrLevel !== 'all' ? initialSettings.cefrLevel : 'A1';
      setSettings({ ...initialSettings, cefrLevel: validLvl });
      setSelectedLevel(validLvl);
    }
  }, [isOpen, initialSettings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pickerMode) {
          setPickerMode(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pickerMode, onClose]);

  if (!isOpen) return null;

  const currentTargetLangInfo = SUPPORTED_LANGUAGES.find(l => l.code === settings.targetLanguage) || SUPPORTED_LANGUAGES[0];
  const currentNativeLangInfo = SUPPORTED_LANGUAGES.find(l => l.code === settings.nativeLanguage) || SUPPORTED_LANGUAGES[0];

  const unmasteredCount = getSavedMistakes().filter(m => !m.mastered).length;
  const langsReady = isPracticeReady(settings.targetLanguage) && isPracticeReady(settings.nativeLanguage);

  const handleStart = () => {
    const levelToUse = selectedLevel && selectedLevel !== 'all' ? selectedLevel : 'A1';
    sound.playStartGame();
    onStart({
      ...settings,
      cefrLevel: levelToUse
    });
  };

  return (
    <>
    <div 
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0E1530]/65 backdrop-blur-sm animate-fade-in font-ui"
      dir={((isRTL ? 'rtl' : 'ltr'))}
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-2xl overflow-hidden text-[var(--ink)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Unified Modal Header */}
        <div className="bg-[var(--panel)] px-4 py-3 text-[var(--ink)] flex items-center justify-between border-b border-[var(--line)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
              <Sparkles size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black tracking-tight font-display truncate">{t.singlePlayer}</h2>
              <p className="text-[11px] text-[var(--mute)] font-medium truncate">{tx(isRTL, 'فلش‌کارت انفرادی و چالش گفتار', 'Flashcard & Voice Challenge')}</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="w-10 h-10 rounded-full bg-[var(--bg)] hover:bg-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] border border-[var(--line)] flex items-center justify-center transition-all cursor-pointer shrink-0"
            aria-label={t.close || (tx(isRTL, 'بستن', 'Close'))}
            title={t.close || (tx(isRTL, 'بستن', 'Close'))}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-[var(--ink)]">

          {/* Quick Practice Mistakes Banner */}
          {unmasteredCount > 0 && onPracticeMistakes && (
            <div className="p-2.5 bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-rose-500/10 border border-rose-500/30 rounded-2xl space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-600 flex items-center gap-1.5">
                  <RotateCcw size={14} />
                  <span>{txt(isRTL, 'بانک اشتباهات: {0} کارت', 'Mistakes Bank: {0} cards', [unmasteredCount])}</span>
                </span>
                <span className="text-[10px] bg-rose-500/20 text-rose-600 px-2 py-0.5 rounded-full font-bold">
                  {tx(isRTL, 'نیاز به دوره', 'Review')}
                </span>
              </div>
              <p className="text-[10.5px] text-[var(--mute)] leading-relaxed">
                {tx(isRTL, 'کارت‌هایی که قبلاً اشتباه پاسخ داده‌اید، به همراه سؤالات مشابه آماده دوره هستند.', 'Cards you missed are ready with parallel grammar variants.')}
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playStartGame();
                  onPracticeMistakes();
                }}
                className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 transition-transform"
              >
                <Sparkles size={14} />
                <span>{tx(isRTL, 'دوره این اشتباهات + سؤالات مشابه', 'Practice Mistakes & Variants')}</span>
              </button>
            </div>
          )}

          {/* Quick Leitner Box Spaced Repetition Card */}
          {onOpenLeitner && (
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Box size={16} />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-black text-amber-700 dark:text-amber-400 block truncate">
                    {tx(isRTL, 'جعبه لایتنر ۵ خانه (مرور روزانه)', '5-Box Leitner Daily Review')}
                  </span>
                  <span className="text-[10px] text-[var(--mute)] block truncate">
                    {tx(isRTL, 'جلوگیری از فراموشی با فواصل زمانی', 'Spaced repetition practice')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playStartGame();
                  onClose();
                  onOpenLeitner();
                }}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black rounded-xl shrink-0 shadow-xs active:scale-95 transition-transform cursor-pointer"
              >
                <span>{tx(isRTL, 'ورود', 'Enter')}</span>
              </button>
            </div>
          )}
          
          {/* 1. Streamlined Clean Language Selection Pair */}
          <div className="space-y-2 p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded-2xl">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--ink)]">
              <span className="flex items-center gap-1.5">
                <Globe size={13} className="text-[var(--lapis)]" />
                <span>{tx(isRTL, 'انتخاب زبان‌ها:', 'Languages:')}</span>
              </span>
              <span className="text-[10px] text-[var(--mute)] font-medium">
                {tx(isRTL, '۳۸ زبان بین‌المللی', '38 Languages')}
              </span>
            </div>

            <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-2">
              {/* Target Language Card */}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPickerMode('target');
                }}
                className="p-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--line)]/40 border border-[var(--line)] text-start shadow-xs active:scale-98 transition-all cursor-pointer min-w-0"
              >
                <div className="text-[9.5px] text-[var(--mute)] font-bold mb-1 flex items-center justify-between">
                  <span>{tx(isRTL, 'زبان تمرین (هدف)', 'Target')}</span>
                  <span className="text-[9px] text-[var(--lapis)]">▾</span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center shrink-0">
                    <FlagIcon language={settings.targetLanguage} size={15} />
                  </div>
                  <span className="font-extrabold text-xs text-[var(--ink)] truncate">
                    {tx(isRTL, currentTargetLangInfo.persianName || currentTargetLangInfo.nativeName.split(' ')[0], currentTargetLangInfo.nativeName.split(' ')[0])}
                  </span>
                </div>
              </button>

              {/* Quick Swap Languages */}
              <button
                type="button"
                onClick={() => {
                  sound.playToggle();
                  setSettings(s => ({
                    ...s,
                    targetLanguage: s.nativeLanguage,
                    nativeLanguage: s.targetLanguage
                  }));
                }}
                className="w-10 h-10 rounded-full bg-[var(--panel)] border border-[var(--line)] hover:border-[var(--lapis)] text-[var(--ink)] flex items-center justify-center shadow-2xs active:scale-90 transition-all cursor-pointer shrink-0"
                title={tx(isRTL, 'جابجایی زبان‌ها', 'Swap languages')}
                aria-label={tx(isRTL, 'جابجایی زبان‌ها', 'Swap languages')}
              >
                <ArrowRightLeft size={15} className="text-[var(--mute)]" />
              </button>

              {/* Native / Reference Language Card */}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPickerMode('native');
                }}
                className="p-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--line)]/40 border border-[var(--line)] text-start shadow-xs active:scale-98 transition-all cursor-pointer min-w-0"
              >
                <div className="text-[9.5px] text-[var(--mute)] font-bold mb-1 flex items-center justify-between">
                  <span>{tx(isRTL, 'زبان راهنما (مبدأ)', 'Guide')}</span>
                  <span className="text-[9px] text-[var(--turq)]">▾</span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center shrink-0">
                    <FlagIcon language={settings.nativeLanguage} size={15} />
                  </div>
                  <span className="font-extrabold text-xs text-[var(--ink)] truncate">
                    {tx(isRTL, currentNativeLangInfo.persianName || currentNativeLangInfo.nativeName.split(' ')[0], currentNativeLangInfo.nativeName.split(' ')[0])}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Practice Style Dropdown */}
          <div className="space-y-1 p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded-2xl">
            <label htmlFor="sp-style-select" className="text-[11px] font-bold text-[var(--ink)] flex items-center gap-1">
              <Languages size={12} className="text-[var(--lapis)]" />
              <span>{tx(isRTL, 'سبک تمرین:', 'Practice Style:')}</span>
            </label>
            <select
              id="sp-style-select"
              value={settings.displayMode}
              onChange={(e) => {
                sound.playToggle();
                setSettings(s => ({ ...s, displayMode: e.target.value as any }));
              }}
              className="w-full bg-[var(--panel)] text-[var(--ink)] border border-[var(--line)] rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none focus:border-[var(--lapis)] cursor-pointer"
            >
              <option value="translate_to_target">{txt(isRTL, 'ترجمه به {3} ({1} ← {2})', 'Translate to {0} ({1} → {2})', [langName(currentTargetLangInfo, isRTL), currentNativeLangInfo.code.toUpperCase(), currentTargetLangInfo.code.toUpperCase(), currentTargetLangInfo.persianName])}</option>
              <option value="translate_to_native">{txt(isRTL, 'ترجمه به {3} ({1} ← {2})', 'Translate to {0} ({1} → {2})', [langName(currentNativeLangInfo, isRTL), currentTargetLangInfo.code.toUpperCase(), currentNativeLangInfo.code.toUpperCase(), currentNativeLangInfo.persianName])}</option>
              <option value="text_and_audio">{tx(isRTL, 'روخوانی و تمرین تلفظ', 'Reading & Pronunciation')}</option>
              <option value="audio_only">{tx(isRTL, 'چالش شنیداری (فقط صدا)', 'Listening Challenge (Audio Only)')}</option>
            </select>
          </div>

          {/* 4. CEFR Difficulty Level Grid - 5 real levels (A1 to C1) */}
          <div className="space-y-1.5 p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded-2xl">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-[var(--ink)] flex items-center gap-1.5">
                <Layers size={13} className="text-[var(--turq)]" />
                <span>{tx(isRTL, 'انتخاب سطح دشواری (CEFR):', 'Select Level (CEFR):')}</span>
              </label>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-[var(--lapis-soft)] text-[var(--lapis)]">
                <bdi dir="ltr">{selectedLevel}</bdi>
              </span>
            </div>

            {(() => {
              const bands: { key: string; fa: string; en: string; ids: string[] }[] = [
                { key: 'A', fa: 'پایه', en: 'Basic', ids: ['Pre-A1', 'A0+', 'A1', 'A1+', 'A2', 'A2+'] },
                { key: 'B', fa: 'میانی', en: 'Independent', ids: ['B1', 'B1+', 'B2', 'B2+'] },
                { key: 'C', fa: 'پیشرفته', en: 'Proficient', ids: ['C1', 'C1+', 'C2'] },
              ];
              const selectedInfo = CEFR_LEVELS.find(l => l.id === selectedLevel);
              return (
                <div className="space-y-1.5 pt-0.5">
                  {bands.map(band => {
                    const levels = band.ids
                      .map(id => CEFR_LEVELS.find(l => l.id === id))
                      .filter((l): l is NonNullable<typeof l> => !!l);
                    if (!levels.length) return null;
                    return (
                      <div key={band.key} className="flex items-center gap-1.5">
                        <span className="w-12 shrink-0 text-[10px] font-bold text-[var(--mute)] leading-tight">
                          {tx(isRTL, band.fa, band.en)}
                        </span>
                        <div className="flex-1 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                          {levels.map(lvl => {
                            const isSelected = selectedLevel === lvl.id;
                            return (
                              <button
                                key={lvl.id}
                                data-testid={`single-level-${lvl.id}`}
                                type="button"
                                aria-pressed={isSelected}
                                title={getCefrText(lvl.name, language) || lvl.id}
                                onClick={() => {
                                  sound.playToggle();
                                  setSelectedLevel(lvl.id);
                                  setSettings(s => ({ ...s, cefrLevel: lvl.id }));
                                }}
                                className={`min-h-[42px] px-1 rounded-xl border text-center text-xs font-black whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
                                  isSelected
                                    ? 'bg-[var(--lapis)] text-white border-[var(--lapis)] shadow-xs'
                                    : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--lapis)]/50'
                                }`}
                              >
                                <bdi dir="ltr">{lvl.code}</bdi>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {selectedInfo && (
                    <div className="mt-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--line)]">
                      <div className="text-xs font-black text-[var(--lapis)]">
                        {getCefrText(selectedInfo.name, language) || selectedInfo.id}
                      </div>
                      {selectedInfo.desc && (
                        <div className="text-[11px] text-[var(--mute)] leading-relaxed mt-0.5">
                          {getCefrText(selectedInfo.desc, language)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* 5. Match Format: Total Match Time vs Card Count */}
          <div className="space-y-2 p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded-2xl">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--ink)]">
              <span className="flex items-center gap-1.5">
                <Clock size={13} className="text-[var(--saffron)]" />
                <span>{tx(isRTL, 'قالب تمرین و زمان:', 'Match Format & Time:')}</span>
              </span>
              <span className="text-[10px] text-[var(--mute)] font-medium">
                {settings.matchMode === 'timed_match' ? (tx(isRTL, 'مسابقه لیدربرد', 'Leaderboard Match')) : (tx(isRTL, 'تمرین آزاد', 'Free Practice'))}
              </span>
            </div>

            {/* Match Mode Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--panel)] border border-[var(--line)] rounded-xl text-center">
              <button
                type="button"
                onClick={() => {
                  sound.playToggle();
                  setSettings(s => ({
                    ...s,
                    matchMode: 'timed_match',
                    totalMatchSeconds: s.totalMatchSeconds || 60,
                    questionCount: 30
                  }));
                }}
                className={`min-h-[38px] py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  settings.matchMode === 'timed_match'
                    ? 'bg-[var(--lapis)] text-[var(--on-lapis)] shadow-xs'
                    : 'text-[var(--mute)] hover:text-[var(--ink)]'
                }`}
              >
                <Zap size={13} />
                <span>{tx(isRTL, 'مسابقه زمان کل', 'Timed Match')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playToggle();
                  setSettings(s => ({
                    ...s,
                    matchMode: 'card_count',
                    totalMatchSeconds: 0,
                    timeLimitSeconds: 0,
                    questionCount: s.questionCount > 20 ? 10 : s.questionCount
                  }));
                }}
                className={`min-h-[38px] py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  settings.matchMode !== 'timed_match'
                    ? 'bg-[var(--lapis)] text-[var(--on-lapis)] shadow-xs'
                    : 'text-[var(--mute)] hover:text-[var(--ink)]'
                }`}
              >
                <Layers size={13} />
                <span>{tx(isRTL, 'تعداد کارت ثابت', 'Fixed Cards')}</span>
              </button>
            </div>

            {/* Total Time Options for Timed Match */}
            {settings.matchMode === 'timed_match' ? (
              <div className="space-y-1 pt-0.5">
                <div className="text-[10px] text-[var(--mute)] font-bold">
                  {tx(isRTL, 'زمان کل مسابقه:', 'Total match duration:')}
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {[30, 60, 90, 120].map(sec => {
                    const isSelected = (settings.totalMatchSeconds || 60) === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          sound.playToggle();
                          setSettings(s => ({
                            ...s,
                            totalMatchSeconds: sec,
                            timeLimitSeconds: sec
                          }));
                        }}
                        className={`min-h-[38px] py-1.5 rounded-xl border font-black text-xs transition-all cursor-pointer active:scale-95 ${
                          isSelected
                            ? 'bg-[var(--lapis)] text-[var(--on-lapis)] border-[var(--lapis)] shadow-xs'
                            : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)] hover:bg-[var(--bg)]'
                        }`}
                      >
                        {sec} {tx(isRTL, 'ثانیه', 's')}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Fixed Card Count Options */
              <div className="space-y-1 pt-0.5">
                <div className="text-[10px] text-[var(--mute)] font-bold">
                  {tx(isRTL, 'تعداد کارت‌های این جلسه:', 'Number of cards:')}
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {[5, 10, 15, 20].map(cnt => {
                    const isSelected = settings.questionCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          sound.playToggle();
                          setSettings(s => ({ ...s, questionCount: cnt }));
                        }}
                        className={`min-h-[38px] py-1.5 rounded-xl border font-bold text-xs transition-all cursor-pointer active:scale-95 ${
                          isSelected 
                            ? 'bg-[var(--lapis)] text-[var(--on-lapis)] border-[var(--lapis)] shadow-xs' 
                            : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)] hover:bg-[var(--bg)]'
                        }`}
                      >
                        {cnt} {tx(isRTL, 'کارت', 'cards')}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 6. Silent / No-Mic Commuter Mode */}
          <div className="p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded-2xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[var(--panel)] border border-[var(--line)] flex items-center justify-center text-[var(--lapis-on-soft)] shrink-0">
                <VolumeX size={15} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--ink)] truncate">
                  {tx(isRTL, 'حالت بی‌صدا (بدون میکروفن)', 'Silent Mode (No Mic)')}
                </div>
                <div className="text-[10.5px] text-[var(--mute)] truncate">
                  {tx(isRTL, 'مناسب مترو و محیط‌های شلوغ', 'Great for commutes & quiet places')}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={noMicMode}
              data-testid="setup-no-mic-toggle"
              onClick={() => {
                sound.playToggle();
                const next = !noMicMode;
                setNoMicMode(next);
                try { localStorage.setItem('dor_no_mic_mode', String(next)); } catch {}
              }}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer shrink-0 ${
                noMicMode
                  ? 'bg-[var(--lapis)] text-[var(--on-lapis)] border-[var(--lapis)]'
                  : 'bg-[var(--panel)] text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              {noMicMode ? tx(isRTL, 'روشن', 'ON') : tx(isRTL, 'خاموش', 'OFF')}
            </button>
          </div>
        </div>

        {/* Start Button */}
        <div className="p-3 bg-[var(--panel)] border-t border-[var(--line)] shrink-0">
          {!langsReady && (
            <p className="text-[11px] font-bold text-[var(--vermilion)] text-center mb-2">
              {txt(isRTL, 'کارت‌های {1} هنوز آماده نیست؛ زبان دیگری انتخاب کن.', 'Cards for {0} are not ready yet; pick another language.', [langName(!isPracticeReady(settings.targetLanguage) ? currentTargetLangInfo : currentNativeLangInfo, isRTL), !isPracticeReady(settings.targetLanguage) ? currentTargetLangInfo.persianName : currentNativeLangInfo.persianName])}
            </p>
          )}
          <button
            type="button"
            onClick={handleStart}
            disabled={!langsReady}
            className="disabled:opacity-50 disabled:cursor-not-allowed w-full min-h-[46px] py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] font-extrabold text-sm shadow-md active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play size={16} fill="currentColor" />
            <span>{tx(isRTL, 'شروع تمرین هوشمند', 'Start Practice')}</span>
          </button>
        </div>
      </div>
    </div>

    {/* Full Searchable Language Picker Modal */}
    {pickerMode && (
      <LanguagePickerModal
        isOpen={true}
        onClose={() => setPickerMode(null)}
        selectedLanguage={pickerMode === 'target' ? settings.targetLanguage : settings.nativeLanguage}
        onSelectLanguage={(lang) => {
          if (pickerMode === 'target') {
            setSettings(s => ({ ...s, targetLanguage: lang }));
          } else {
            setSettings(s => ({ ...s, nativeLanguage: lang }));
          }
          setPickerMode(null);
        }}
        mode="single"
        practiceOnly
        title={pickerMode === 'target' 
          ? (tx(isRTL, 'انتخاب زبان هدف تمرین', 'Select Target Practice Language'))
          : (tx(isRTL, 'انتخاب زبان مادری و راهنما', 'Select Native Language'))}
        subtitle={txt(isRTL, '{1} زبان آمادهٔ تمرین · بقیه به‌زودی', '{0} languages ready · more coming soon', [PRACTICE_READY_LANGUAGES.length, PRACTICE_READY_LANGUAGES.length.toLocaleString('fa-IR')])}
        isRTL={isRTL}
      />
    )}
    </>
  );
};

export default SinglePlayerSetupModal;

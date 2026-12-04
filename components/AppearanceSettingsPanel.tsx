import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  Monitor,
  Check,
  Eye,
  Brain,
  Palette,
  RotateCcw,
} from 'lucide-react';
import {
  ACCESSIBILITY_THEMES,
  AccessibilityTheme,
  AccessibilityThemeMeta,
  ThemeMode,
  ThemePreferences,
  getThemePreferences,
  resolveThemeMode,
  saveThemePreferences,
  resetThemePreferences,
  subscribeThemePreferences,
} from '../themeManager';
import { sound } from '../soundManager';
import { tx } from '../i18n/runtime';

interface Props {
  isRTL: boolean;
}

export const AppearanceSettingsPanel: React.FC<Props> = ({ isRTL }) => {
  const [prefs, setPrefs] = useState<ThemePreferences>(() => getThemePreferences());
  const [resolved, setResolved] = useState<'light' | 'dark'>(() =>
    resolveThemeMode(getThemePreferences().mode)
  );

  useEffect(() => {
    const sync = () => {
      const current = getThemePreferences();
      setPrefs(current);
      setResolved(resolveThemeMode(current.mode));
    };
    sync();
    return subscribeThemePreferences((nextPrefs, nextResolved) => {
      setPrefs(nextPrefs);
      setResolved(nextResolved);
    });
  }, []);

  const handleModeChange = (mode: ThemeMode) => {
    sound.playClick();
    const next = saveThemePreferences({ mode });
    setPrefs(next);
    setResolved(resolveThemeMode(next.mode));
  };

  const handleA11yChange = (a11yTheme: AccessibilityTheme) => {
    sound.playClick();
    const next = saveThemePreferences({ a11yTheme });
    setPrefs(next);
    setResolved(resolveThemeMode(next.mode));
  };

  const handleReset = () => {
    sound.playClick();
    const next = resetThemePreferences();
    setPrefs(next);
    setResolved(resolveThemeMode(next.mode));
  };

  const modeOptions: {
    id: ThemeMode;
    label: string;
    icon: React.FC<{ size?: number; className?: string }>;
  }[] = [
    { id: 'light', label: tx(isRTL, 'حالت روز', 'Light'), icon: Sun },
    { id: 'dark', label: tx(isRTL, 'حالت شب', 'Dark'), icon: Moon },
    { id: 'system', label: tx(isRTL, 'خودکار سیستم', 'System'), icon: Monitor },
  ];

  const standardAndCognitive = ACCESSIBILITY_THEMES.filter(
    (t) => t.group === 'standard' || t.group === 'cognitive'
  );
  const colorblindThemes = ACCESSIBILITY_THEMES.filter((t) => t.group === 'colorblind');

  const isCustomized = prefs.mode !== 'system' || prefs.a11yTheme !== 'default';

  const renderThemeCard = (theme: AccessibilityThemeMeta) => {
    const isSelected = prefs.a11yTheme === theme.id;
    const swatches = resolved === 'dark' ? theme.swatchesDark : theme.swatchesLight;

    return (
      <button
        key={theme.id}
        type="button"
        role="radio"
        aria-checked={isSelected}
        data-testid={`a11y-theme-${theme.id}`}
        onClick={() => handleA11yChange(theme.id)}
        className={`w-full text-start p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
          isSelected
            ? 'bg-[var(--lapis-soft)] border-[var(--lapis)] shadow-xs'
            : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--lapis)]/50'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs sm:text-sm font-extrabold text-[var(--ink)]">
              {tx(isRTL, theme.titleFa, theme.titleEn)}
            </span>
            {isSelected && (
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--lapis)] text-[var(--on-lapis)]">
                <Check size={11} strokeWidth={3} />
                <span>{tx(isRTL, 'فعال', 'Active')}</span>
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-[var(--mute)] leading-relaxed">
            {tx(isRTL, theme.descFa, theme.descEn)}
          </p>
          {/* Palette preview swatches */}
          <div className="flex items-center gap-1.5 pt-1" aria-hidden="true">
            {swatches.map((hex, idx) => (
              <span
                key={`${theme.id}-swatch-${idx}`}
                className="w-4 h-4 rounded-full border border-[var(--line)] shadow-2xs shrink-0"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4 text-start" data-testid="appearance-settings-panel">
      {/* 1. Light / Dark / System Mode */}
      <div className="p-4 rounded-[22px] bg-[var(--bg)]/60 border border-[var(--line)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
              <Palette size={17} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[var(--ink)]">
                {tx(isRTL, 'حالت نمایش (روز و شب)', 'Display Mode (Light & Dark)')}
              </h3>
              <p className="text-[11px] text-[var(--mute)]">
                {prefs.mode === 'system'
                  ? tx(
                      isRTL,
                      `هماهنگ با تنظیمات دستگاه (الان: ${resolved === 'dark' ? 'حالت شب' : 'حالت روز'})`,
                      `Follows device setting (Now: ${resolved === 'dark' ? 'Dark' : 'Light'})`
                    )
                  : tx(
                      isRTL,
                      'انتخاب دستی شما در همه صفحه‌ها ذخیره می‌شود.',
                      'Your manual choice is saved across all screens.'
                    )}
              </p>
            </div>
          </div>
          {isCustomized && (
            <button
              type="button"
              onClick={handleReset}
              data-testid="theme-reset-btn"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold border border-[var(--line)] bg-[var(--panel)] text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer shrink-0"
              title={tx(isRTL, 'بازگشت به تنظیمات پیش‌فرض', 'Reset to defaults')}
            >
              <RotateCcw size={12} />
              <span>{tx(isRTL, 'پیش‌فرض', 'Reset')}</span>
            </button>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label={tx(isRTL, 'انتخاب حالت روز یا شب', 'Select light or dark mode')}
          className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--panel)] border border-[var(--line)]"
        >
          {modeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = prefs.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`theme-mode-${opt.id}`}
                onClick={() => handleModeChange(opt.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[44px] ${
                  active
                    ? 'bg-[var(--lapis)] text-[var(--on-lapis)] shadow-xs'
                    : 'text-[var(--ink)] hover:bg-[var(--bg)]'
                }`}
              >
                <Icon size={15} />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview Mini Card */}
      <div className="p-3.5 rounded-[20px] bg-[var(--panel)] border border-[var(--line)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[var(--mute)]">
            {tx(isRTL, 'پیش‌نمایش زنده رابط کاربری', 'Live UI Preview')}
          </span>
          <div className="flex items-center gap-1.5" aria-label={tx(isRTL, 'رنگ تیم‌ها', 'Team colors')}>
            <span className="w-3.5 h-3.5 rounded-full border border-[var(--line)]" style={{ backgroundColor: 'var(--team-blue)' }} />
            <span className="w-3.5 h-3.5 rounded-full border border-[var(--line)]" style={{ backgroundColor: 'var(--team-red)' }} />
            <span className="w-3.5 h-3.5 rounded-full border border-[var(--line)]" style={{ backgroundColor: 'var(--team-green)' }} />
            <span className="w-3.5 h-3.5 rounded-full border border-[var(--line)]" style={{ backgroundColor: 'var(--team-yellow)' }} />
          </div>
        </div>
        <p className="text-xs sm:text-sm font-bold text-[var(--ink)] leading-relaxed">
          {tx(
            isRTL,
            'با انتخاب هر تم، خوانایی متن، کنتراست دکمه‌ها و رنگ‌های بازی بلافاصله تنظیم می‌شود.',
            'Text readability, button contrast, and game colors adapt immediately.'
          )}
        </p>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-full bg-[var(--lapis)] text-[var(--on-lapis)]">
            {tx(isRTL, 'اصلی', 'Primary')}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[var(--turq)] text-white">
            {tx(isRTL, 'درست ✓', 'Correct ✓')}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[var(--saffron)] text-[var(--on-saffron)]">
            {tx(isRTL, 'تقریباً', 'Almost')}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[var(--danger)] text-white">
            {tx(isRTL, 'رد کردن', 'Skip')}
          </span>
        </div>
      </div>

      {/* 2. Cognitive & Reading Accessibility (Standard, Dyslexia, ADHD) */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <Brain size={15} className="text-[var(--lapis)]" />
          <h4 className="text-xs font-extrabold text-[var(--ink)]">
            {tx(isRTL, 'تم‌های خوانایی و تمرکز (دیسلکسیا و ADHD)', 'Reading & Focus Themes (Dyslexia & ADHD)')}
          </h4>
        </div>
        <div
          role="radiogroup"
          aria-label={tx(isRTL, 'تم‌های خوانایی و تمرکز', 'Reading and focus themes')}
          className="space-y-2"
        >
          {standardAndCognitive.map(renderThemeCard)}
        </div>
      </div>

      {/* 3. Color Vision / Colorblindness Themes */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <Eye size={15} className="text-[var(--lapis)]" />
          <h4 className="text-xs font-extrabold text-[var(--ink)]">
            {tx(isRTL, 'تم‌های کوررنگی و کنتراست بالا', 'Color Vision & High-Contrast Themes')}
          </h4>
        </div>
        <div
          role="radiogroup"
          aria-label={tx(isRTL, 'تم‌های کوررنگی', 'Color vision themes')}
          className="space-y-2"
        >
          {colorblindThemes.map(renderThemeCard)}
        </div>
      </div>
    </div>
  );
};

export default AppearanceSettingsPanel;

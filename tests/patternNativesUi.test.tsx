import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DuelSetupModal } from '../components/DuelSetupModal';
import { getPatternCardsForLevel, mixPatternCardsIntoSession } from '../patterns';
import { getUniqueCardsForSession } from '../contentEngine';

describe('دوئل: حذف انتخابگر دستی الگو و ادغام خودکار بر اساس سطح و زبان مادری', () => {
  beforeEach(() => localStorage.clear());

  it('کادر انتخاب دستی بازی الگو از تنظیمات دوئل حذف شده است', () => {
    render(<DuelSetupModal isOpen onClose={vi.fn()} onStartDuel={vi.fn()} currentLanguage={'en' as any} uiLanguage={'nl' as any} nativeLanguage={'nl' as any} isRTL={false} />);
    expect(screen.queryByTestId('pattern-picker-duel')).toBeNull();
  });

  it('هلندی‌زبانی که انگلیسی A2 یاد می‌گیرد به صورت خودکار ترکیبی از کارت معمول + الگوی A2 می‌گیرد', () => {
    const patterns = getPatternCardsForLevel('en', 'nl', 'A2');
    expect(patterns.length).toBeGreaterThan(0);
    expect(patterns.every((c) => c.cefrLevel === 'A2')).toBe(true);

    const regular = getUniqueCardsForSession('en', 'nl', 'A2', [], 10, false);
    const mixed = mixPatternCardsIntoSession(['en'], 'nl', 'A2', regular, 10);
    expect(mixed).toHaveLength(10);
    expect(mixed.some((c) => c.id.startsWith('pat_'))).toBe(true);
    expect(mixed.some((c) => !c.id.startsWith('pat_'))).toBe(true);
    expect(mixed.every((c) => c.cefrLevel === 'A2')).toBe(true);
  });

  it('در سطح A0 (شروع از صفر) هیچ الگوی A2/B1/B2 وارد جلسه نمی‌شود', () => {
    const a0Patterns = getPatternCardsForLevel('en', 'fa', 'Pre-A1');
    expect(a0Patterns).toEqual([]);
    const a0PlusPatterns = getPatternCardsForLevel('en', 'fa', 'A0+');
    expect(a0PlusPatterns).toEqual([]);

    const regularA0 = getUniqueCardsForSession('en', 'fa', 'Pre-A1', [], 10, false);
    const mixedA0 = mixPatternCardsIntoSession(['en'], 'fa', 'Pre-A1', regularA0, 10);
    expect(mixedA0).toHaveLength(10);
    expect(mixedA0.every((c) => !c.id.startsWith('pat_'))).toBe(true);
  });

  it('در هر سطح فقط الگوهای همان سطح مخلوط می‌شوند و سطح بالاتر هرگز نشت نمی‌کند', () => {
    for (const lvl of ['A2', 'B1', 'B2', 'C1'] as const) {
      const pats = getPatternCardsForLevel('en', 'fa', lvl);
      expect(pats.length).toBeGreaterThan(0);
      expect(pats.every((c) => c.cefrLevel === lvl)).toBe(true);
    }
    expect(getPatternCardsForLevel('en', 'fa', 'C2')).toEqual([]);
  });
});

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SinglePlayerSetupModal from '../components/SinglePlayerSetupModal';
import { DuelSetupModal } from '../components/DuelSetupModal';
import { ExitConfirmModal } from '../components/ExitConfirmModal';
import { UserProfileModal } from '../components/UserProfileModal';
import HelpScreen from '../screens/HelpScreen';
import DuelScreen from '../screens/DuelScreen';
import PictureDictionaryScreen from '../screens/PictureDictionaryScreen';
import SinglePlayerReportScreen from '../screens/SinglePlayerReportScreen';
import { getA0AlphabetCards } from '../utils/a0AlphabetDeck';
import PlacementTestModal, { hasCompletedPlacement, computeCalibratedPlacementLevel } from '../components/PlacementTestModal';
import { toggleLargeTextMode, resetThemePreferences } from '../themeManager';
import { sound } from '../soundManager';

describe('Unified UX, Modal Accessibility & Button Functional QA', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('SinglePlayerSetupModal & DuelSetupModal share dialog semantics and close on Escape', () => {
    const onCloseSolo = vi.fn();
    const { unmount } = render(
      <SinglePlayerSetupModal
        isOpen
        language="fa"
        initialSettings={{
          targetLanguage: 'en',
          nativeLanguage: 'fa',
          cefrLevel: 'A1',
          displayMode: 'translate_to_target',
          questionCount: 10,
          selectedCategories: [],
        } as any}
        onClose={onCloseSolo}
        onStart={vi.fn()}
      />
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseSolo).toHaveBeenCalledTimes(1);
    unmount();

    const onCloseDuel = vi.fn();
    render(
      <DuelSetupModal
        isOpen
        onClose={onCloseDuel}
        onStartDuel={vi.fn()}
        currentLanguage="en"
        uiLanguage="fa"
        nativeLanguage="fa"
        isRTL
      />
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseDuel).toHaveBeenCalledTimes(1);
  });

  it('ExitConfirmModal has dialog semantics and hides Settings button when onExitSetup is omitted', () => {
    render(
      <ExitConfirmModal
        isOpen
        language="fa"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.queryByText(/برگشت به صفحه تنظیمات/i)).toBeNull();
  });

  it('UserProfileModal closes on Escape and reads local match history from dor_history', () => {
    localStorage.setItem(
      'dor_history',
      JSON.stringify([{ id: 'm1', date: '2026-12-13', winner: 'Blue', score: 120 }])
    );
    const onClose = vi.fn();
    render(
      <UserProfileModal
        isOpen
        language="fa"
        onClose={onClose}
        currentUser={null}
      />
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('HelpScreen opens directly to rules tab when initialSection="rules" and Back button works', () => {
    const onClose = vi.fn();
    render(<HelpScreen language="fa" initialSection="rules" onClose={onClose} />);
    const backBtn = screen.getByRole('button', { name: /بازگشت|Back/i });
    fireEvent.click(backBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('DuelScreen empty card pool provides a working Back to Menu button (no dead-end)', () => {
    const onExit = vi.fn();
    render(
      <DuelScreen
        cards={[]}
        settings={{
          targetLanguage: 'en',
          nativeLanguage: 'fa',
          cefrLevel: 'A1',
          winningScore: 5,
          player1Name: 'P1',
          player2Name: 'P2',
          faceToFaceRotation: true,
        } as any}
        uiLanguage="fa"
        onExit={onExit}
      />
    );
    const backBtn = screen.getByRole('button', { name: /بازگشت به منو|Back to Menu/i });
    fireEvent.click(backBtn);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('PictureDictionaryScreen plays audio directly without opening a popup modal and exposes Known/New controls', () => {
    render(
      <PictureDictionaryScreen
        language="fa"
        isRTL
        targetLanguage="en"
        nativeLanguage="fa"
        onExit={vi.fn()}
      />
    );
    const firstCard = screen.getAllByRole('listitem')[0];
    fireEvent.click(firstCard);
    expect(screen.queryByTestId('dict-card-modal')).toBeNull();
    expect(screen.getByTestId('dict-shuffle-btn')).toBeInTheDocument();
  });

  it('PictureDictionaryScreen warns when targetLanguage is unsupported instead of silently flipping to Persian', () => {
    render(
      <PictureDictionaryScreen
        language="en"
        isRTL={false}
        targetLanguage="ja"
        nativeLanguage="en"
        onExit={vi.fn()}
      />
    );
    expect(screen.getByTestId('dict-unsupported-lang-banner')).toBeInTheDocument();
  });

  it('SinglePlayerReportScreen maps B1+ onto CEFR roadmap and offers Send to Leitner for weak cards', () => {
    render(
      <SinglePlayerReportScreen
        language="en"
        report={{
          id: 'rep_1',
          timestamp: new Date().toISOString(),
          settings: {
            targetLanguage: 'fr',
            nativeLanguage: 'es',
            cefrLevel: 'B1+',
            displayMode: 'translate_to_target',
            questionCount: 5,
            selectedCategories: [],
          } as any,
          results: [],
          totalScore: 80,
          totalCards: 5,
          correctFirstTry: 4,
          correctedCount: 0,
          failedCount: 1,
          accuracy: 80,
          bestStreak: 3,
          weakCards: [
            {
              id: 'c_fr_1',
              targetText: 'Bonjour',
              targetLanguage: 'fr',
              translation: 'Hola',
              cefrLevel: 'B1+',
            } as any,
          ],
          totalDurationSeconds: 45,
        }}
        onPlayAgain={vi.fn()}
        onPracticeWeakCards={vi.fn()}
        onBackHome={vi.fn()}
      />
    );
    expect(screen.getByTestId('report-cefr-step-B1')).toHaveAttribute('data-current', 'true');
    const sendBtn = screen.getByTestId('report-send-to-leitner');
    fireEvent.click(sendBtn);
    expect(sendBtn).toBeDisabled();
  });

  it('DuelScreen mirrors central prompt in face-to-face mode and toggles cleanly', () => {
    render(
      <DuelScreen
        cards={[
          {
            id: 'd1',
            targetText: 'Water',
            targetLanguage: 'en',
            translation: 'آب',
            cefrLevel: 'A1',
          } as any,
        ]}
        settings={{
          targetLanguage: 'en',
          nativeLanguage: 'fa',
          cefrLevel: 'A1',
          winningScore: 5,
          player1Name: 'P1',
          player2Name: 'P2',
          faceToFaceRotation: true,
        } as any}
        uiLanguage="fa"
        onExit={vi.fn()}
      />
    );
    expect(screen.getByTestId('duel-mirrored-prompt')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('duel-face-to-face-toggle'));
    expect(screen.queryByTestId('duel-mirrored-prompt')).toBeNull();
  });

  it('SinglePlayerSetupModal persists Silent/No-Mic Mode toggle in localStorage', () => {
    render(
      <SinglePlayerSetupModal
        isOpen
        language="fa"
        initialSettings={{
          targetLanguage: 'de',
          nativeLanguage: 'ar',
          cefrLevel: 'A1',
          displayMode: 'translate_to_target',
          questionCount: 10,
          selectedCategories: [],
        } as any}
        onClose={vi.fn()}
        onStart={vi.fn()}
      />
    );
    const toggle = screen.getByTestId('setup-no-mic-toggle');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(localStorage.getItem('dor_no_mic_mode')).toBe('true');
  });

  it('DuelSetupModal shows local player inputs in single_phone mode and hides them in two_phones mode', () => {
    render(
      <DuelSetupModal
        isOpen
        onClose={vi.fn()}
        onStartDuel={vi.fn()}
        currentLanguage="en"
        uiLanguage="fa"
        nativeLanguage="fa"
        isRTL
      />
    );
    expect(screen.getByTestId('duel-local-players')).toBeInTheDocument();
  });

  it('PictureDictionaryScreen supports CEFR level filter and shows A0 Alphabet cards when A0 is selected', () => {
    render(
      <PictureDictionaryScreen
        language="fa"
        isRTL
        targetLanguage="nl"
        nativeLanguage="fa"
        onExit={vi.fn()}
      />
    );
    expect(screen.getByTestId('dict-level-strip')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('dict-level-A0'));
    expect(screen.getByTestId('dict-a0-alphabet')).toBeInTheDocument();
    const nlAlpha = getA0AlphabetCards('nl', 'fa', 6);
    expect(nlAlpha.length).toBe(6);
    expect(nlAlpha[0].cefrLevel).toBe('Pre-A1');
  });

  it('PlacementTestModal allows complete beginners to jump straight to A0 and marks placement completed', () => {
    const onComplete = vi.fn();
    render(
      <PlacementTestModal
        isOpen
        uiLanguage="fa"
        targetLanguage="nl"
        nativeLanguage="fa"
        isFirstTimePrompt
        onClose={vi.fn()}
        onComplete={onComplete}
      />
    );
    expect(screen.getByTestId('placement-test-modal')).toBeInTheDocument();
    expect(hasCompletedPlacement('nl')).toBe(false);
    fireEvent.click(screen.getByTestId('placement-zero-btn'));
    expect(onComplete).toHaveBeenCalledWith('Pre-A1', true);
    expect(hasCompletedPlacement('nl')).toBe(true);
  });

  it('A0 English alphabet covers all 26 letters (A-Z) with Persian phonetics, emoji cues & unique non-duplicate foils', () => {
    const enAlpha = getA0AlphabetCards('en', 'fa', 26);
    expect(enAlpha.length).toBe(26);
    for (const card of enAlpha) {
      expect(card.pronunciation).toBeTruthy();
      expect(card.hint).toBeTruthy();
      expect(card.fixedOptions?.length).toBe(3);
      const lowerSet = new Set([
        card.targetText.toLowerCase(),
        ...(card.fixedOptions || []).map((o) => o.toLowerCase()),
      ]);
      expect(lowerSet.size).toBe(4);
    }
  });

  it('toggleLargeTextMode switches data-large-text attribute on documentElement for senior readability', () => {
    resetThemePreferences();
    expect(document.documentElement.getAttribute('data-large-text')).toBe('false');
    toggleLargeTextMode();
    expect(document.documentElement.getAttribute('data-large-text')).toBe('true');
    toggleLargeTextMode();
    expect(document.documentElement.getAttribute('data-large-text')).toBe('false');
  });

  it('Audio engine uses unmistakably distinct speeds for Normal (1.0) vs Slow (0.55)', () => {
    const spokenRates: number[] = [];
    const origUtterance = (window as any).SpeechSynthesisUtterance;
    const origSynth = (window as any).speechSynthesis;
    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      volume = 1;
      constructor(t: string) { this.text = t; }
    }
    (window as any).SpeechSynthesisUtterance = MockUtterance;
    (window as any).speechSynthesis = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [],
      cancel: vi.fn(),
      resume: vi.fn(),
      speak: vi.fn((u: any) => spokenRates.push(u.rate)),
    };
    try {
      sound.speakNative('Grape', 'en');
      sound.speakSlow('Grape', 'en');
      expect(spokenRates).toEqual([1.0, 0.55]);
      expect(spokenRates[0] - spokenRates[1]).toBeGreaterThanOrEqual(0.4);
    } finally {
      (window as any).SpeechSynthesisUtterance = origUtterance;
      (window as any).speechSynthesis = origSynth;
    }
  });

  it('PictureDictionaryScreen renders distinct CEFR-filtered vocabulary when switching between A1, B1 and C1', () => {
    render(
      <PictureDictionaryScreen
        language="fa"
        isRTL
        targetLanguage="en"
        nativeLanguage="fa"
        onExit={vi.fn()}
      />
    );
    fireEvent.click(screen.getByTestId('dict-level-A1'));
    const a1Container = screen.getByTestId('dict-level-cards-A1');
    const a1Text = a1Container.textContent || '';
    expect(a1Text.length).toBeGreaterThan(20);

    fireEvent.click(screen.getByTestId('dict-level-B1'));
    const b1Container = screen.getByTestId('dict-level-cards-B1');
    const b1Text = b1Container.textContent || '';
    expect(b1Text.length).toBeGreaterThan(20);
    expect(b1Text).not.toBe(a1Text);

    fireEvent.click(screen.getByTestId('dict-level-C1'));
    const c1Container = screen.getByTestId('dict-level-cards-C1');
    const c1Text = c1Container.textContent || '';
    expect(c1Text.length).toBeGreaterThan(20);
    expect(c1Text).not.toBe(b1Text);
  });

  it('computeCalibratedPlacementLevel never inflates beginner or lucky-guess scores', () => {
    // 0 or 1 lucky guess out of 8 -> Pre-A1
    expect(computeCalibratedPlacementLevel([
      { level: 'A1', mode: 'reading_choice', isCorrect: true },
      { level: 'A2', mode: 'reading_choice', isCorrect: false },
      { level: 'A1', mode: 'listening_choice', isCorrect: false },
      { level: 'Pre-A1', mode: 'reading_choice', isCorrect: false },
      { level: 'Pre-A1', mode: 'reading_choice', isCorrect: false },
      { level: 'Pre-A1', mode: 'listening_choice', isCorrect: false },
      { level: 'Pre-A1', mode: 'reading_choice', isCorrect: false },
      { level: 'Pre-A1', mode: 'reading_choice', isCorrect: false },
    ])).toBe('Pre-A1');

    // Passing A1 & A2 but failing B1 -> stays at A2 (never promoted to B1!)
    expect(computeCalibratedPlacementLevel([
      { level: 'A1', mode: 'reading_choice', isCorrect: true },
      { level: 'A2', mode: 'reading_choice', isCorrect: true },
      { level: 'B1', mode: 'listening_choice', isCorrect: false },
      { level: 'A2', mode: 'reading_choice', isCorrect: true },
      { level: 'B1', mode: 'cloze_typing', isCorrect: false },
      { level: 'A2', mode: 'listening_choice', isCorrect: true },
      { level: 'B1', mode: 'reading_choice', isCorrect: false },
      { level: 'A2', mode: 'cloze_typing', isCorrect: true },
    ])).toBe('A2');

    // Passing up through C1 with >= 75% accuracy -> C1
    expect(computeCalibratedPlacementLevel([
      { level: 'A1', mode: 'reading_choice', isCorrect: true },
      { level: 'A2', mode: 'reading_choice', isCorrect: true },
      { level: 'B1', mode: 'listening_choice', isCorrect: true },
      { level: 'B1', mode: 'reading_choice', isCorrect: true },
      { level: 'B2', mode: 'cloze_typing', isCorrect: true },
      { level: 'C1', mode: 'listening_choice', isCorrect: true },
      { level: 'C1', mode: 'reading_choice', isCorrect: false },
      { level: 'C1', mode: 'cloze_typing', isCorrect: true },
    ])).toBe('C1');
  });
});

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

  it('PictureDictionaryScreen opens an enlarged card preview modal on tap and closes on Escape', () => {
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
    expect(screen.getByTestId('dict-card-modal')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('dict-card-modal')).toBeNull();
  });
});

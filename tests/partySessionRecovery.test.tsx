import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import { DEFAULT_SETTINGS } from '../constants';
import { GameStatus, TeamColor } from '../types';

const card = (id: string) => ({
  id, targetText: `t-${id}`, translation: `n-${id}`, targetLanguage: 'nl', nativeLanguage: 'en',
  topic: 'CAT_EVERYDAY', cefrLevel: 'A1', contentType: 'Vocabulary', learningMode: 'Translate',
  difficulty: 'easy', points: 1, prompt: '',
});

function saveSession(poolPointer: number) {
  const settings = { ...DEFAULT_SETTINGS, language: 'en', nativeLanguage: 'en', targetLanguages: ['nl'], roundsCount: 3, passPhoneScreenEnabled: false };
  localStorage.setItem('dor_settings', JSON.stringify(settings));
  const colors = [TeamColor.Blue, TeamColor.Red];
  localStorage.setItem('dour_active_session', JSON.stringify({
    timestamp: Date.now(), settings, currentRound: 2, activePlayerIndex: 0, roundTimer: 50000,
    teams: colors.map((color, id) => ({ id, color, timeRemaining: 50000, isEliminated: false, playerIds: [id, id + 2], score: 3, comboStreak: 0 })),
    players: [0, 1, 2, 3].map(id => ({ id, name: `P${id}`, avatar: '🙂', teamId: id % 2, teamColor: colors[id % 2] })),
    sessionCardPool: [card('a'), card('b')], poolPointer, currentCard: card('a'), playedCards: [],
  }));
}

describe('running party game', () => {
  beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it('survives the back button and can be resumed from home', async () => {
    saveSession(1);
    render(<App />);
    fireEvent.click(await screen.findByText('Resume Match'));
    await waitFor(() => expect(screen.queryByText('Resume Match')).toBeNull());
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(await screen.findByText('Resume Match')).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('dour_active_session')!);
    expect(saved.currentRound).toBe(2);
    expect(saved.teams[0].score).toBe(3);
  });

  it('is not written to storage on every timer tick', async () => {
    saveSession(1);
    render(<App />);
    fireEvent.click(await screen.findByText('Resume Match'));
    const resume = await screen.findByRole('button', { name: /Resume Game/ });
    const spy = vi.spyOn(localStorage, 'setItem');
    fireEvent.click(resume);
    for (let i = 0; i < 20; i++) await act(async () => { await new Promise(r => setTimeout(r, 50)); });
    const writes = spy.mock.calls.filter(([k]) => k === 'dour_active_session').length;
    expect(writes).toBeGreaterThan(0);
    expect(writes).toBeLessThan(5);
  });

  it('ends the match when no cards are left', async () => {
    saveSession(2);
    render(<App />);
    fireEvent.click(await screen.findByText('Resume Match'));
    fireEvent.click(await screen.findByRole('button', { name: /Resume Game/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Correct!' }));
    expect(await screen.findByText('Podium', {}, { timeout: 4000 })).toBeTruthy();
    expect(localStorage.getItem('dour_active_session')).toBeNull();
    expect(JSON.parse(localStorage.getItem('dor_history')!)).toHaveLength(1);
  });
});

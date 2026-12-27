import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SHORT_STORIES, getStoriesForLevel, type StoryLevel, type StoryLang } from '../src/data/shortStoriesData';
import { getA0LetterGroups } from '../utils/a0AlphabetDeck';
import { sound } from '../soundManager';

describe('Short Stories Data (A0–C1)', () => {
  const levels: StoryLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
  const langs: StoryLang[] = ['en', 'fa', 'nl', 'de'];

  it('provides at least 2 complete stories for every CEFR level (A0 through C1)', () => {
    for (const lvl of levels) {
      const list = getStoriesForLevel(lvl);
      expect(list.length, `Level ${lvl} should have >= 2 stories`).toBeGreaterThanOrEqual(2);
      for (const story of list) {
        expect(story.level).toBe(lvl);
        expect(story.sentences.length).toBeGreaterThanOrEqual(5);
        expect(story.keyWords.length).toBeGreaterThanOrEqual(3);
        expect(story.question.options.length).toBe(3);
        expect(story.question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(story.question.correctIndex).toBeLessThan(story.question.options.length);
        for (const l of langs) {
          expect(story.title[l].trim().length).toBeGreaterThan(0);
          expect(story.question.prompt[l].trim().length).toBeGreaterThan(0);
          for (const s of story.sentences) {
            expect(s[l].trim().length).toBeGreaterThan(0);
          }
          for (const kw of story.keyWords) {
            expect(kw[l].trim().length).toBeGreaterThan(0);
          }
        }
      }
    }
    expect(getStoriesForLevel('all').length).toBe(SHORT_STORIES.length);
  });
});

describe('A0 Multi-Word Alphabet Examples', () => {
  it('provides 3+ distinct example words for every English letter A–Z', () => {
    const groups = getA0LetterGroups('en', 'fa');
    expect(groups.length).toBe(26);
    for (const g of groups) {
      expect(g.examples.length, `Letter ${g.letter} should have >= 3 examples`).toBeGreaterThanOrEqual(3);
      const uniqueWords = new Set(g.examples.map((e) => e.word.toLowerCase()));
      expect(uniqueWords.size).toBe(g.examples.length);
    }
    const letterA = groups.find((g) => g.letter === 'A a');
    expect(letterA?.examples.map((e) => e.word)).toEqual(expect.arrayContaining(['Apple', 'Cake', 'Arm', 'Ant']));
  });

  it('provides multiple example words per letter for Dutch and German', () => {
    const nl = getA0LetterGroups('nl', 'fa');
    const de = getA0LetterGroups('de', 'fa');
    expect(nl.every((g) => g.examples.length >= 2)).toBe(true);
    expect(de.every((g) => g.examples.length >= 2)).toBe(true);
  });
});

describe('Slow ("شمرده") vs Normal TTS Speed', () => {
  const spoken: Array<{ text: string; rate: number; voiceName?: string; localService?: boolean }> = [];
  let origSpeechSynthesis: any;
  let origUtterance: any;

  beforeEach(() => {
    spoken.length = 0;
    origSpeechSynthesis = (window as any).speechSynthesis;
    origUtterance = (window as any).SpeechSynthesisUtterance;

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: any = null;
      onstart: any = null;
      onend: any = null;
      onerror: any = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    (window as any).SpeechSynthesisUtterance = MockUtterance;
    (globalThis as any).SpeechSynthesisUtterance = MockUtterance;

    const fakeVoices = [
      { name: 'Google UK English Female', lang: 'en-GB', localService: false },
      { name: 'Microsoft George Local', lang: 'en-GB', localService: true },
    ];
    (window as any).speechSynthesis = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => fakeVoices,
      cancel: vi.fn(),
      resume: vi.fn(),
      speak: vi.fn((u: any) => {
        spoken.push({
          text: u.text,
          rate: u.rate,
          voiceName: u.voice?.name,
          localService: u.voice?.localService,
        });
        u.onstart?.();
        u.onend?.();
      }),
    };
  });

  afterEach(() => {
    sound.stopSpeech();
    (window as any).speechSynthesis = origSpeechSynthesis;
    (window as any).SpeechSynthesisUtterance = origUtterance;
    (globalThis as any).SpeechSynthesisUtterance = origUtterance;
  });

  it('uses distinctly slower rate (0.45 vs 1.0) and prefers a local OS voice for speakSlow', () => {
    sound.speakNative('Apple', 'en');
    const normalCall = spoken[spoken.length - 1];
    expect(normalCall.rate).toBeCloseTo(1.0, 2);

    sound.speakSlow('Apple', 'en');
    const slowCall = spoken[spoken.length - 1];
    expect(slowCall.rate).toBeCloseTo(0.45, 2);
    expect(slowCall.rate).toBeLessThan(normalCall.rate * 0.6);
    expect(slowCall.localService).toBe(true);
  });

  it('articulates multi-word sentences into slower chunks in speakSlow', async () => {
    vi.useFakeTimers();
    try {
      sound.speakSlow('Good morning Sara', 'en');
      // First chunk fires immediately
      expect(spoken.length).toBe(1);
      expect(spoken[0].text).toBe('Good');
      expect(spoken[0].rate).toBeCloseTo(0.45, 2);

      // Advance timers to play remaining articulated chunks
      await vi.advanceTimersByTimeAsync(1000);
      expect(spoken.map((s) => s.text)).toEqual(['Good', 'morning', 'Sara']);
      expect(spoken.every((s) => s.rate <= 0.5)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

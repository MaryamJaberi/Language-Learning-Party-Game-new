import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { topicCategory } from '../src/visual/topicCategories';
import { groupPictures } from '../components/SentencePictures';

const TEA = [
  { by: 'rosa', id: 'c_do_you_like_tea', t: { en: 'Do you like tea?', nl: 'Hou je van thee?', fa: 'چای دوست داری؟' } },
  { by: 'yusuf', id: 'c_yes_i_like_tea', t: { en: 'Yes, I like tea.', nl: 'Ja, ik hou van thee.' } },
];
vi.mock('../contentStore', () => ({
  getContentBaseUrl: () => '/',
  resolveCardImageUrl: (f: string) => `/data/card-images/${f}`,
  fetchContentJSON: async (p: string) => {
    if (p.includes('card-images/manifest')) {
      return {
        d_apple: { file: 'd_apple.webp' },
        c_do_you_like_tea: { file: 'c_do_you_like_tea.webp', w: 720, h: 480, cat: 'CAT_SOCIAL', dialogue: TEA },
        c_yes_i_like_tea: { file: 'c_do_you_like_tea.webp', w: 720, h: 480, cat: 'CAT_SOCIAL', dialogue: TEA },
        c_where_is_the_station: { file: 'c_where_is_the_station.webp' },
        c_the_apple_is_red: { file: 'c_the_apple_is_red.webp', cat: 'CAT_FOOD' },
      };
    }
    if (p.includes('decks/meta')) {
      return [
        { conceptId: 'c_do_you_like_tea', topic: 'Food & Drink' },
        { conceptId: 'c_yes_i_like_tea', topic: 'Food & Drink' },
        { conceptId: 'c_where_is_the_station', topic: 'Directions' },
      ];
    }
    if (p.includes('decks/nl')) return { c_do_you_like_tea: { text: 'Hou je van thee?' }, c_yes_i_like_tea: { text: 'Ja, ik hou van thee.' }, c_where_is_the_station: { text: 'Waar is het station?' }, c_the_apple_is_red: { text: 'De appel is rood.' } };
    if (p.includes('decks/fa')) return { c_do_you_like_tea: { text: 'چای دوست داری؟' } };
    return {};
  },
}));

describe('دسته‌های موضوعی', () => {
  it('موضوع خام و دسته‌های قدیمی به دسته‌های بازی می‌روند', () => {
    expect(topicCategory('Food & Drink')).toBe('CAT_FOOD');
    expect(topicCategory('Directions')).toBe('CAT_CITY');
    expect(topicCategory('CAT_ANIMALS')).toBe('CAT_NATURE');
    expect(topicCategory('Modals (should)')).toBe('CAT_SMALLTALK');
    expect(topicCategory('چیز ناشناخته')).toBe('CAT_EVERYDAY');
  });

  it('کارت‌های یک گفت‌وگو زیر یک تصویر می‌آیند و دیکشنری واژه‌ها کنار گذاشته می‌شود', () => {
    const pics = groupPictures(
      { d_apple: { file: 'd_apple.webp' }, c_yes_i_like_tea: { file: 'c_do_you_like_tea.webp' }, c_do_you_like_tea: { file: 'c_do_you_like_tea.webp' } },
      { c_do_you_like_tea: 'Food & Drink' },
    );
    expect(pics).toHaveLength(1);
    expect(pics[0].cards).toEqual(['c_do_you_like_tea', 'c_yes_i_like_tea']);
    expect(pics[0].cat).toBe('CAT_FOOD');
  });
});

describe('دیکشنری تصویری: جمله‌ها و گفت‌وگوها', () => {
  it('دستهٔ صحنه (cat) بر موضوع خام مقدم است', () => {
    const pics = groupPictures({ c_x: { file: 'c_x.webp', cat: 'CAT_HEALTH' } }, { c_x: 'Food & Drink' });
    expect(pics[0].cat).toBe('CAT_HEALTH');
  });

  it('بخش جمله‌ها تصویرهای بی‌گفت‌وگو را با دسته‌های موضوعی نشان می‌دهد', async () => {
    const { default: PictureDictionaryScreen } = await import('../screens/PictureDictionaryScreen');
    render(<PictureDictionaryScreen language="fa" isRTL targetLanguage="nl" nativeLanguage="fa" onExit={vi.fn()} />);
    fireEvent.click(screen.getByTestId('dict-mode-sentences'));
    expect(await screen.findByTestId('sentence-pic-c_the_apple_is_red')).toBeTruthy();
    expect(screen.queryByTestId('sentence-pic-c_do_you_like_tea')).toBeNull();
    fireEvent.click(screen.getAllByRole('tab').find((t) => /شهری/.test(t.textContent || ''))!);
    expect(await screen.findByTestId('sentence-pic-c_where_is_the_station')).toBeTruthy();
  });

  it('بخش گفت‌وگوها خط‌ها را با گوینده و ترجمه، در دستهٔ صحنه نشان می‌دهد', async () => {
    const { default: PictureDictionaryScreen } = await import('../screens/PictureDictionaryScreen');
    render(<PictureDictionaryScreen language="fa" isRTL targetLanguage="nl" nativeLanguage="fa" onExit={vi.fn()} />);
    fireEvent.click(screen.getByTestId('dict-mode-dialogues'));
    const pic = await screen.findByTestId('sentence-pic-c_do_you_like_tea');
    expect(pic.textContent).toContain('Rosa');
    expect(pic.textContent).toContain('Hou je van thee?');
    expect(pic.textContent).toContain('Ja, ik hou van thee.');
    expect(pic.textContent).toContain('چای دوست داری؟');
    expect(screen.getAllByRole('tab').some((t) => /مهمانی/.test(t.textContent || '') && t.getAttribute('aria-selected') === 'true')).toBe(true);
    expect(screen.queryByTestId('sentence-pic-c_the_apple_is_red')).toBeNull();
  });
});

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

// کارت گفت‌وگو: سه کارت بازی یک تصویر و یک گفت‌وگو دارند
const dialogue = [
  { by: 'rosa', id: 'c_how_much', t: { en: 'How much does it cost?', nl: 'Hoeveel kost het?' } },
  { by: 'omid', t: { en: 'Five euros.', nl: 'Vijf euro.' } },
  { by: 'rosa', id: 'c_card', t: { en: 'Can I pay by card?', nl: 'Kan ik pinnen?' } },
];
vi.mock('../contentStore', () => ({
  getContentBaseUrl: () => '/',
  resolveCardImageUrl: (f: string) => `/data/card-images/${f}`,
  fetchContentJSON: async (p: string) => {
    if (p.includes('card-images/manifest')) {
      return {
        c_how_much: { file: 'c_how_much.webp', dialogue },
        c_card: { file: 'c_how_much.webp', dialogue },
        c_half: { file: 'c_half.webp', dialogue: [dialogue[0], { by: 'omid', t: { en: 'Five euros.' } }] },
      };
    }
    return {};
  },
}));

import CardImage from '../components/CardImage';

describe('گفت‌وگوی زیر تصویر کارت', () => {
  it('خط‌های دیگر را به زبان کارت نشان می‌دهد و خط خود کارت را خالی می‌گذارد', async () => {
    render(<CardImage card={{ conceptId: 'c_card', targetLanguage: 'nl', targetText: 'Kan ik pinnen?' }} />);
    const box = await screen.findByTestId('card-dialogue');
    expect(box.textContent).toContain('Hoeveel kost het?');
    expect(box.textContent).toContain('Vijf euro.');
    expect(box.textContent).not.toContain('Kan ik pinnen?');
    expect(box.textContent).toContain('Omid');
  });

  it('en-GB از متن en استفاده می‌کند', async () => {
    render(<CardImage card={{ conceptId: 'c_how_much', targetLanguage: 'en-GB', targetText: 'How much does it cost?' }} />);
    const box = await screen.findByTestId('card-dialogue');
    expect(box.textContent).toContain('Can I pay by card?');
    expect(box.textContent).not.toContain('How much does it cost?');
  });

  it('اگر ترجمهٔ یک خط نباشد، گفت‌وگو نشان داده نمی‌شود', async () => {
    const { container } = render(<CardImage card={{ conceptId: 'c_half', targetLanguage: 'nl', targetText: 'x' }} />);
    await waitFor(() => expect(container.querySelector('img.card-image')).not.toBeNull());
    expect(screen.queryByTestId('card-dialogue')).toBeNull();
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectPlatformInfo,
  getLocalTelemetrySummary,
  submitProductFeedback,
  trackEvent,
} from '../src/services/telemetryService';

describe('Telemetry & Product Feedback Service (Web + Android)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    delete (window as any).AndroidStore;
    delete (window as any).AndroidTTS;
  });

  it('detects web vs Android store channels (play / bazaar / myket)', () => {
    expect(detectPlatformInfo()).toEqual({ platform: 'web', storeChannel: 'web' });

    (window as any).AndroidStore = { getStoreChannel: () => 'bazaar' };
    expect(detectPlatformInfo()).toEqual({ platform: 'android', storeChannel: 'bazaar' });

    (window as any).AndroidStore = { getStoreChannel: () => 'myket' };
    expect(detectPlatformInfo()).toEqual({ platform: 'android', storeChannel: 'myket' });

    (window as any).AndroidStore = { getStoreChannel: () => 'play' };
    expect(detectPlatformInfo()).toEqual({ platform: 'android', storeChannel: 'play' });
  });

  it('records screen views, story events, and user feedback locally with sanitized metadata', async () => {
    trackEvent('screen_view', { screen: 'PICTURE_DICTIONARY', targetLang: 'en', cefrLevel: 'B1' });
    trackEvent('story_complete', {
      screen: 'SHORT_STORY',
      targetLang: 'en',
      cefrLevel: 'B1',
      meta: { storyId: 'story_b1_groupchat', correct: true },
    });

    await submitProductFeedback({
      context: 'story:story_b1_groupchat',
      rating: 5,
      comment: 'عالی بود، اسلنگ‌ها خیلی واقعی بودن!',
      targetLang: 'en',
      cefrLevel: 'B1',
    });

    const summary = getLocalTelemetrySummary();
    expect(summary.events.length).toBe(3);
    expect(summary.events[0].event).toBe('screen_view');
    expect(summary.events[1].event).toBe('story_complete');
    expect(summary.events[2].event).toBe('user_feedback');
    expect(summary.feedback.length).toBe(1);
    expect(summary.feedback[0].rating).toBe(5);
    expect(summary.feedback[0].context).toBe('story:story_b1_groupchat');
  });

  it('generates valid Claude-synced content-gaps.json and story-briefs.json artifacts', () => {
    const gapsPath = path.join(process.cwd(), 'data', 'content-gaps.json');
    const briefsPath = path.join(process.cwd(), 'data', 'card-images', 'story-briefs.json');
    expect(fs.existsSync(gapsPath)).toBe(true);
    expect(fs.existsSync(briefsPath)).toBe(true);

    const gaps = JSON.parse(fs.readFileSync(gapsPath, 'utf8'));
    const briefs = JSON.parse(fs.readFileSync(briefsPath, 'utf8'));
    expect(gaps.summary.totalShortStories).toBeGreaterThanOrEqual(14);
    expect(briefs.queue.length).toBe(gaps.summary.totalShortStories);
    expect(briefs.queue.some((q: any) => q.id === 'story_b1_groupchat')).toBe(true);
  });
});

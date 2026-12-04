import { db } from '../../firebase';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import {
  clearSavedContent,
  downloadLanguagesForOffline,
  fetchContentJSON,
  getContentMode,
  setRemoteContentConfig,
} from '../../contentStore';
import { LanguageCard } from '../../types';

export const CONTENT_VERSION_KEY = 'dour_content_version';
export const REMOTE_EXTRA_CARDS_KEY = 'dour_remote_extra_cards';

export interface ContentManifest {
  content_version: string;
  updated_at?: string;
  content_base_url?: string;
  images_base_url?: string;
  decks_version?: string;
  images_version?: string;
  extra_cards_enabled?: boolean;
}

export interface ContentSyncResult {
  checked: boolean;
  updated: boolean;
  previousVersion: string | null;
  currentVersion: string | null;
  source: 'firestore' | 'static' | 'offline';
  extraCardsCount: number;
}

export function getLocalContentVersion(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(CONTENT_VERSION_KEY);
  } catch {
    return null;
  }
}

export function getCachedRemoteExtraCards(): LanguageCard[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMOTE_EXTRA_CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LanguageCard[]) : [];
  } catch {
    return [];
  }
}

/**
 * Fetches the authoritative content manifest:
 * 1. Primary: Firestore `settings/content_manifest` (server-driven, zero code deploy)
 * 2. Fallback: static `data/content-manifest.json`
 */
export async function fetchRemoteContentManifest(): Promise<{
  manifest: ContentManifest | null;
  source: 'firestore' | 'static' | 'offline';
}> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { manifest: null, source: 'offline' };
  }

  try {
    const ref = doc(db, 'settings', 'content_manifest');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Partial<ContentManifest>;
      if (data && typeof data.content_version === 'string' && data.content_version.trim()) {
        return {
          manifest: {
            content_version: data.content_version.trim(),
            updated_at: data.updated_at,
            content_base_url: data.content_base_url,
            images_base_url: data.images_base_url,
            decks_version: data.decks_version,
            images_version: data.images_version,
            extra_cards_enabled: data.extra_cards_enabled !== false,
          },
          source: 'firestore',
        };
      }
    }
  } catch (err) {
    console.warn('Firestore content_manifest check skipped (falling back to static):', err);
  }

  try {
    const staticManifest = await fetchContentJSON<ContentManifest>('data/content-manifest.json');
    if (staticManifest && typeof staticManifest.content_version === 'string') {
      return { manifest: staticManifest, source: 'static' };
    }
  } catch {
    // Offline or no static manifest yet
  }

  return { manifest: null, source: 'offline' };
}

async function syncExtraCardsFromFirestore(): Promise<LanguageCard[]> {
  try {
    const snap = await getDocs(collection(db, 'cards'));
    const cards: LanguageCard[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Partial<LanguageCard> & { active?: boolean };
      if (d.active === false) return;
      if (d.targetText && d.translation && d.targetLanguage && d.cefrLevel) {
        cards.push({
          id: d.id || `remote_${docSnap.id}`,
          nativeLanguage: d.nativeLanguage,
          targetLanguage: d.targetLanguage,
          cefrLevel: d.cefrLevel,
          topic: d.topic || 'CAT_EVERYDAY',
          contentType: d.contentType || 'Phrase',
          learningMode: d.learningMode || 'Speak',
          prompt: d.prompt || '',
          targetText: d.targetText,
          translation: d.translation,
          hint: d.hint,
          grammarPoint: d.grammarPoint,
          pronunciation: d.pronunciation,
          difficulty: d.difficulty || 'medium',
          points: typeof d.points === 'number' ? d.points : 1,
          isCreative: d.isCreative,
          scenarioRole: d.scenarioRole,
          conceptId: (d as any).conceptId,
        } as LanguageCard);
      }
    });

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(REMOTE_EXTRA_CARDS_KEY, JSON.stringify(cards));
      } catch {
        // ignore storage quota
      }
    }
    return cards;
  } catch (err) {
    console.warn('Could not fetch remote extra cards from Firestore:', err);
    return getCachedRemoteExtraCards();
  }
}

/**
 * Called on every app open:
 * Checks remote `content_version`. If newer than cached version:
 * - Updates remote storage URLs (Firebase Storage / CDN)
 * - Refreshes cached decks + image manifest for offline play
 * - Syncs any live Firestore `cards/` additions
 * - Invokes optional cache-reset callbacks so in-memory decks reload immediately
 */
export async function checkAndSyncRemoteContent(
  activeLanguages: string[],
  onContentUpdated?: () => void
): Promise<ContentSyncResult> {
  const previousVersion = getLocalContentVersion();
  const { manifest, source } = await fetchRemoteContentManifest();

  if (!manifest) {
    return {
      checked: false,
      updated: false,
      previousVersion,
      currentVersion: previousVersion,
      source,
      extraCardsCount: getCachedRemoteExtraCards().length,
    };
  }

  // Always apply latest remote URL config if provided
  if (manifest.content_base_url || manifest.images_base_url) {
    setRemoteContentConfig({
      contentBaseUrl: manifest.content_base_url,
      imagesBaseUrl: manifest.images_base_url,
      version: manifest.content_version,
    });
  }

  const isNewer = manifest.content_version !== previousVersion;
  let extraCards = getCachedRemoteExtraCards();

  if (isNewer) {
    const mode = getContentMode();
    if (mode !== 'online') {
      // Clear stale cached JSONs and re-cache active languages for seamless offline use
      await clearSavedContent().catch(() => {});
      const langsToWarm = Array.from(new Set(activeLanguages.filter(Boolean)));
      if (langsToWarm.length > 0) {
        await downloadLanguagesForOffline(langsToWarm).catch(() => {});
      }
      // Also warm card-images manifest
      await fetchContentJSON('data/card-images/manifest.json').catch(() => {});
    }

    if (manifest.extra_cards_enabled && source === 'firestore') {
      extraCards = await syncExtraCardsFromFirestore();
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CONTENT_VERSION_KEY, manifest.content_version);
      } catch {
        // ignore
      }
    }

    onContentUpdated?.();
  }

  return {
    checked: true,
    updated: isNewer,
    previousVersion,
    currentVersion: manifest.content_version,
    source,
    extraCardsCount: extraCards.length,
  };
}

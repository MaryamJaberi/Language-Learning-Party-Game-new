import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import * as firestore from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';

const h = vi.hoisted(() => ({
  user: { uid: 'me', providerData: [{ providerId: 'password' }] } as any,
  deleteHostedRooms: vi.fn()
}));
vi.mock('../firebase', () => ({ auth: { currentUser: h.user }, db: {}, googleProvider: {} }));
vi.mock('../roomIdentity', () => ({ deleteHostedRooms: h.deleteHostedRooms }));

import { deleteUserAccountAndData } from '../accountDeletion';

/** localStorage مرورگر کلیدها را با Object.keys نشان می‌دهد؛ نسخهٔ ساختگی setup این‌طور نیست. */
class BrowserLikeStorage {
  [key: string]: any;
  getItem(k: string) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
  setItem(k: string, v: string) { this[k] = v; }
  removeItem(k: string) { delete this[k]; }
}

const deletedPaths = () => vi.mocked(firestore.deleteDoc).mock.calls.map(([ref]) => (ref as any).path);

describe('deleteUserAccountAndData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('localStorage', new BrowserLikeStorage());
    h.deleteHostedRooms.mockResolvedValue(undefined);
    vi.mocked(firestore.collection).mockImplementation(((_db: any, ...parts: string[]) => ({ path: parts.join('/') })) as any);
    vi.mocked(firestore.where).mockImplementation(((field: string, op: string, value: string) => ({ field, op, value })) as any);
    vi.mocked(firestore.query).mockImplementation(((col: any, filter: any) => ({ ...col, filter })) as any);
    vi.mocked(firestore.getDocs).mockImplementation((async (q: any) => ({
      docs: [{ id: 'x1', data: () => ({ participants: ['other', 'me'] }) }],
      q
    })) as any);
    vi.mocked(firestore.deleteDoc).mockResolvedValue(undefined);
    vi.mocked(deleteUser).mockResolvedValue(undefined);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('removes every cloud record of the user, then the account', async () => {
    expect(await deleteUserAccountAndData('me')).toEqual({ leftovers: [] });
    expect(deletedPaths()).toEqual([
      'users/me/matches/x1',
      'users/me/weak_cards/x1',
      'users/me/mistakes/x1',
      'users/me/seen_history/x1',
      'leaderboard/x1',
      'matchmaking/x1',
      'meetups/x1',
      'users/me'
    ]);
    expect(firestore.where).toHaveBeenCalledWith('creatorUid', '==', 'me');
    expect(vi.mocked(firestore.updateDoc).mock.calls[0][1]).toMatchObject({ participants: ['other'] });
    expect(h.deleteHostedRooms).toHaveBeenCalledWith('me');
    expect(deleteUser).toHaveBeenCalledTimes(1);
  });

  it('clears personal data on the device but not other games or display preferences', async () => {
    const personal = ['dor_leitner_box_state', 'dour_seen_history_v2', 'dour_retention_profile_v1', 'dour_device_id', 'dor_placement_done_nl', 'dor.engine.v1.me.nl'];
    const kept = ['dour_theme_prefs', 'dour_db_stats_v2', 'dor_sound_muted'];
    [...personal, ...kept].forEach(k => localStorage.setItem(k, '1'));
    await deleteUserAccountAndData('me');
    expect(Object.keys(localStorage).sort()).toEqual([...kept].sort());
  });

  it('reports what the server refused to delete', async () => {
    h.deleteHostedRooms.mockRejectedValue({ code: 'permission-denied' });
    expect(await deleteUserAccountAndData('me')).toEqual({ leftovers: ['rooms'] });
    expect(deleteUser).toHaveBeenCalled();
  });

  it('keeps the account when the network fails, so the user can retry', async () => {
    h.deleteHostedRooms.mockRejectedValue({ code: 'unavailable' });
    await expect(deleteUserAccountAndData('me')).rejects.toMatchObject({ code: 'unavailable' });
    expect(deleteUser).not.toHaveBeenCalled();
  });
});

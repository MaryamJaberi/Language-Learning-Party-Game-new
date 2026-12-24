/**
 * حذف کامل حساب: دادهٔ ابری، خود حساب، و دادهٔ بازی روی همین دستگاه.
 */
import { deleteUser, reauthenticateWithPopup, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { deleteHostedRooms } from './roomIdentity';
import { clearAllAdaptiveData } from './src/engine/adaptive/storage';

export interface AccountDeletionResult {
  /** بخش‌هایی که سرور اجازهٔ حذفشان را نداد؛ خالی یعنی همه پاک شد. */
  leftovers: string[];
}

const USER_SUBCOLLECTIONS = ['matches', 'weak_cards', 'mistakes', 'seen_history'];

/**
 * کلیدهای دادهٔ شخصی بازی. تنظیم‌های ظاهری (تم، صدا، لرزش) و کش محتوا اینجا نیستند.
 * با پیشوند پاک نمی‌کنیم، چون بازی‌های دیگر همین دامنه هم کلیدهای `dor_` و `dour_` دارند.
 */
export const PERSONAL_STORAGE_KEYS = [
  'dor_history',
  'dor_game_history',
  'dor_personal_records',
  'dor_settings',
  'dor_weak_cards',
  'dor_mistakes_bank',
  'dor_seen_cards',
  'dor_learned_cards',
  'dor_local_leaderboard',
  'dor_device_id',
  'dor_player_name',
  'dor_single_player_name',
  'dor_leitner_box_state',
  'dor_leitner_state',
  'dor_training_wheels_config_v1',
  'dor_sentence_puzzle_v1',
  'dor_pattern_games_v1',
  'dor_aid_measure_v1',
  'dor_aid_log_v1',
  'dor_adaptive_events_v1',
  'dour_local_profile',
  'dour_match_history',
  'dour_personal_records',
  'dour_game_settings',
  'dour_device_id',
  'dour_active_session',
  'dour_seen_history_v2',
  'dour_retention_profile_v1',
  'dour_dict_seen_v1',
  'dour_dict_mastery_v1'
];
const PERSONAL_STORAGE_PREFIXES = ['dor_placement_done_'];

export const clearPersonalDeviceData = async (): Promise<void> => {
  try {
    PERSONAL_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
    Object.keys(localStorage)
      .filter(key => PERSONAL_STORAGE_PREFIXES.some(prefix => key.startsWith(prefix)))
      .forEach(key => localStorage.removeItem(key));
    await clearAllAdaptiveData();
  } catch (e) {
    console.warn('Local storage clear notice:', e);
  }
};

const deleteOwnDocs = async (name: string, ownerField: string, uid: string): Promise<void> => {
  const snap = await getDocs(query(collection(db, name), where(ownerField, '==', uid)));
  await Promise.all(snap.docs.map(d => deleteDoc(doc(db, name, d.id))));
};

const leaveJoinedMeetups = async (uid: string): Promise<void> => {
  const snap = await getDocs(query(collection(db, 'meetups'), where('participants', 'array-contains', uid)));
  await Promise.all(
    snap.docs.map(d =>
      updateDoc(doc(db, 'meetups', d.id), {
        participants: ((d.data().participants || []) as string[]).filter(p => p !== uid),
        [`participantNames.${uid}`]: deleteField(),
        updatedAt: new Date().toISOString()
      })
    )
  );
};

const deleteCloudData = async (uid: string): Promise<string[]> => {
  const steps: [string, () => Promise<void>][] = [
    ...USER_SUBCOLLECTIONS.map((sub): [string, () => Promise<void>] => [
      sub,
      async () => {
        const snap = await getDocs(collection(db, 'users', uid, sub));
        await Promise.all(snap.docs.map(d => deleteDoc(doc(db, 'users', uid, sub, d.id))));
      }
    ]),
    ['leaderboard', () => deleteOwnDocs('leaderboard', 'uid', uid)],
    ['matchmaking', () => deleteOwnDocs('matchmaking', 'uid', uid)],
    // Own meetups first, so only meetups created by others are left to leave
    ['meetups', () => deleteOwnDocs('meetups', 'creatorUid', uid)],
    ['joined_meetups', () => leaveJoinedMeetups(uid)],
    ['rooms', () => deleteHostedRooms(uid)],
    ['profile', () => deleteDoc(doc(db, 'users', uid))]
  ];

  const leftovers: string[] = [];
  for (const [name, run] of steps) {
    try {
      await run();
    } catch (err: any) {
      // A network failure must stop here: once the account is gone, the user cannot retry
      if (err?.code !== 'permission-denied') throw err;
      console.warn(`Cleanup notice for ${name}:`, err);
      leftovers.push(name);
    }
  }
  return leftovers;
};

const deleteAuthUser = async (user: User): Promise<void> => {
  try {
    await deleteUser(user);
  } catch (authErr: any) {
    const isGoogle = user.providerData?.some(p => p.providerId === 'google.com');
    if (authErr?.code !== 'auth/requires-recent-login' || !isGoogle) throw authErr;
    await reauthenticateWithPopup(user, googleProvider);
    await deleteUser(user);
  }
};

/** Permanently delete the user's account and data (Google Play policy). */
export const deleteUserAccountAndData = async (userId?: string): Promise<AccountDeletionResult> => {
  const currentUser = auth.currentUser;
  const uid = userId || currentUser?.uid;
  if (!uid) return { leftovers: [] };

  const leftovers = await deleteCloudData(uid);
  if (currentUser && currentUser.uid === uid) await deleteAuthUser(currentUser);
  await clearPersonalDeviceData();
  return { leftovers };
};

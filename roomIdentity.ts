/**
 * هویت بازیکن در اتاق‌های آنلاین.
 *
 * قاعدهٔ `rooms` در firestore.rules فقط به عضوهای همان اتاق اجازهٔ تغییر می‌دهد، پس هر بازیکن،
 * مهمان یا واردشده، به یک شناسهٔ Firebase نیاز دارد. این شناسه یک ورود ناشناس (Anonymous) در یک
 * نمونهٔ جداگانهٔ Firebase است تا بقیهٔ برنامه مهمان را «واردشده» نبیند و نام حساب به اتاق وصل نشود.
 *
 * اگر ورود ناشناس در کنسول فعال نباشد یا شبکه پاسخ ندهد، همان اتصال اصلی برنامه به کار می‌رود.
 */
import { getApps, initializeApp } from 'firebase/app';
import { Auth, deleteUser, getAuth, signInAnonymously, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  getDocs,
  getFirestore,
  query,
  where
} from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';
import { auth, db as mainDb } from './firebase';

const ROOM_APP_NAME = 'dour-rooms';
const SIGN_IN_TIMEOUT_MS = 8000;

/** خطاهایی که یعنی ورود ناشناس در کنسول خاموش است؛ تلاش دوباره در همین جلسه فایده ندارد. */
const DISABLED_CODES = ['auth/operation-not-allowed', 'auth/admin-restricted-operation'];

export interface RoomSession {
  db: Firestore;
  /** شناسهٔ Firebase بازیکن، یا null وقتی هیچ ورودی در دسترس نیست. */
  uid: string | null;
}

let anonymousSession: { db: Firestore; auth: Auth; user: User } | null = null;
let pendingSignIn: Promise<void> | null = null;
let anonymousDisabled = false;

const signInToRooms = async (): Promise<void> => {
  const roomApp =
    getApps().find(a => a.name === ROOM_APP_NAME) || initializeApp(firebaseConfig, ROOM_APP_NAME);
  const roomAuth = getAuth(roomApp);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const credential = await Promise.race([
      signInAnonymously(roomAuth),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('room sign-in timeout')), SIGN_IN_TIMEOUT_MS);
      })
    ]);
    anonymousSession = {
      db: getFirestore(roomApp, firebaseConfig.firestoreDatabaseId || '(default)'),
      auth: roomAuth,
      user: credential.user
    };
  } finally {
    clearTimeout(timer);
  }
};

const currentSession = (): RoomSession =>
  anonymousSession
    ? { db: anonymousSession.db, uid: anonymousSession.user.uid }
    : { db: mainDb, uid: auth.currentUser?.uid || null };

/** اتصال و شناسه‌ای که نوشتن در اتاق‌ها باید با آن انجام شود. */
export const getRoomSession = async (): Promise<RoomSession> => {
  if (!anonymousSession && !anonymousDisabled) {
    pendingSignIn = pendingSignIn || signInToRooms();
    try {
      await pendingSignIn;
    } catch (err: any) {
      if (DISABLED_CODES.includes(err?.code)) anonymousDisabled = true;
      console.warn('Room sign-in notice:', err?.code || err?.message || err);
    } finally {
      pendingSignIn = null;
    }
  }
  return currentSession();
};

/** نسخهٔ هم‌زمان برای گوش دادن به اتاق؛ خواندن اتاق برای همه باز است. */
export const getRoomDb = (): Firestore => currentSession().db;

/**
 * اتاق‌هایی را که این بازیکن میزبانشان است پاک می‌کند و بعد شناسهٔ ناشناس او را هم حذف می‌کند.
 * خطا را بالا می‌فرستد تا حذف حساب بداند چیزی مانده است.
 */
export const deleteHostedRooms = async (accountUid?: string): Promise<void> => {
  const roomSession = await getRoomSession();
  const owners: RoomSession[] = [roomSession];
  if (accountUid && accountUid !== roomSession.uid) owners.push({ db: mainDb, uid: accountUid });

  for (const owner of owners) {
    if (!owner.uid) continue;
    const snap = await getDocs(query(collection(owner.db, 'rooms'), where('hostUid', '==', owner.uid)));
    await Promise.all(snap.docs.map(d => deleteDoc(doc(owner.db, 'rooms', d.id))));
  }

  if (anonymousSession) {
    const { auth: roomAuth, user } = anonymousSession;
    anonymousSession = null;
    try {
      await deleteUser(user);
    } catch (err) {
      // An old session cannot be deleted without a fresh sign-in; drop it from this device instead
      console.warn('Room identity cleanup notice:', err);
      await signOut(roomAuth);
    }
  }
};

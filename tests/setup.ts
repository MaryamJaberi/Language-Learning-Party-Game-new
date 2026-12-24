import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Web Audio API
class AudioContextMock {
  state = 'running';
  resume() {
    return Promise.resolve();
  }
  suspend() {
    return Promise.resolve();
  }
  createOscillator() {
    return {
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      frequency: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), value: 440 },
      type: 'sine',
    };
  }
  createGain() {
    return {
      connect: vi.fn(),
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), value: 1 },
    };
  }
  get destination() {
    return {};
  }
  get currentTime() {
    return 0;
  }
  close() {
    return Promise.resolve();
  }
}

// @ts-ignore
window.AudioContext = AudioContextMock;
// @ts-ignore
window.webkitAudioContext = AudioContextMock;

// Mock Navigator vibrate
if (typeof navigator !== 'undefined') {
  // @ts-ignore
  navigator.vibrate = vi.fn();
}

// Mock scrollIntoView
if (typeof window !== 'undefined' && window.HTMLElement) {
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
}

// Mock matchMedia
if (typeof window !== 'undefined') {
  window.matchMedia = window.matchMedia || function (query: string) {
    return {
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as any;
  };
}

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock Firebase Auth & Firestore SDKs
vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(),
  getApps: vi.fn(() => [{}]),
  getApp: vi.fn(() => ({})),
}));

class MockGoogleAuthProvider {
  setCustomParameters = vi.fn();
}

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({
    currentUser: null,
    onAuthStateChanged: vi.fn((cb) => {
      cb(null);
      return vi.fn();
    }),
  })),
  GoogleAuthProvider: MockGoogleAuthProvider,
  signInWithPopup: vi.fn().mockResolvedValue({ user: null }),
  signInWithRedirect: vi.fn().mockResolvedValue(undefined),
  getRedirectResult: vi.fn().mockResolvedValue({ user: null }),
  signOut: vi.fn().mockResolvedValue(undefined),
  deleteUser: vi.fn().mockResolvedValue(undefined),
  reauthenticateWithPopup: vi.fn().mockResolvedValue(undefined),
  // مثل پروژه‌ای که ورود ناشناس در آن فعال نیست
  signInAnonymously: vi.fn().mockRejectedValue({ code: 'auth/operation-not-allowed' }),
  createUserWithEmailAndPassword: vi.fn().mockResolvedValue({ user: { uid: 'email_u1', email: 'test@example.com' } }),
  signInWithEmailAndPassword: vi.fn().mockResolvedValue({ user: { uid: 'email_u1', email: 'test@example.com' } }),
  sendPasswordResetEmail: vi.fn().mockResolvedValue(undefined),
  updateProfile: vi.fn().mockResolvedValue(undefined),
  onAuthStateChanged: vi.fn((auth, callback) => {
    callback(null);
    return vi.fn();
  }),
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  doc: vi.fn((_db, ...segments) => ({ path: segments.join('/') })),
  setDoc: vi.fn().mockResolvedValue(undefined),
  updateDoc: vi.fn().mockResolvedValue(undefined),
  deleteDoc: vi.fn().mockResolvedValue(undefined),
  getDoc: vi.fn().mockResolvedValue({ exists: () => false, data: () => ({}) }),
  getDocFromServer: vi.fn().mockResolvedValue({ exists: () => false, data: () => ({}) }),
  collection: vi.fn((_db, name) => ({ name })),
  getDocs: vi.fn().mockResolvedValue({ docs: [], forEach: vi.fn() }),
  onSnapshot: vi.fn((_q, onNext) => {
    if (typeof onNext === 'function') {
      onNext({ forEach: vi.fn() });
    }
    return vi.fn();
  }),
  query: vi.fn((...args) => args),
  where: vi.fn(),
  arrayUnion: vi.fn((...values) => ({ arrayUnion: values })),
  deleteField: vi.fn(() => 'DELETE_FIELD'),
  orderBy: vi.fn(),
  limit: vi.fn(),
  serverTimestamp: vi.fn(),
}));

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../firebase', () => ({ auth: { currentUser: { uid: 'account' } }, db: { name: 'main' } }));

const load = async () => {
  vi.resetModules();
  const fbAuth = await import('firebase/auth');
  const firestore = await import('firebase/firestore');
  vi.mocked(firestore.getFirestore).mockReturnValue({ name: 'rooms' } as any);
  return { identity: await import('../roomIdentity'), signIn: vi.mocked(fbAuth.signInAnonymously) };
};

describe('room identity', () => {
  beforeEach(() => vi.clearAllMocks());

  it('uses one separate anonymous identity for all room writes', async () => {
    const { identity, signIn } = await load();
    signIn.mockResolvedValue({ user: { uid: 'anon' } } as any);
    const [a, b] = await Promise.all([identity.getRoomSession(), identity.getRoomSession()]);
    expect(a).toEqual({ db: { name: 'rooms' }, uid: 'anon' });
    expect(b).toEqual(a);
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(identity.getRoomDb()).toEqual({ name: 'rooms' });
  });

  it('falls back to the main connection when anonymous sign-in is disabled, and does not ask again', async () => {
    const { identity, signIn } = await load();
    signIn.mockRejectedValue({ code: 'auth/operation-not-allowed' });
    expect(await identity.getRoomSession()).toEqual({ db: { name: 'main' }, uid: 'account' });
    await identity.getRoomSession();
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it('tries again after a network failure', async () => {
    const { identity, signIn } = await load();
    signIn.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
    signIn.mockResolvedValueOnce({ user: { uid: 'anon' } } as any);
    expect((await identity.getRoomSession()).uid).toBe('account');
    expect((await identity.getRoomSession()).uid).toBe('anon');
  });
});

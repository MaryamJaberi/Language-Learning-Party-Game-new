import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { assertFails, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import fs from 'fs';

/**
 * سرویس واقعی اتاق‌ها روی قاعده‌های واقعی: مهمان می‌سازد، می‌پیوندد و بازی می‌کند؛ غریبه نمی‌تواند تغییر دهد.
 *   firebase emulators:exec "npm run test:rules"
 */
vi.unmock('firebase/app');
vi.unmock('firebase/firestore');

const session = vi.hoisted(() => ({ db: null as any, uid: '' }));
vi.mock('../roomIdentity', () => ({
  getRoomSession: async () => ({ db: session.db, uid: session.uid }),
  getRoomDb: () => session.db
}));

import * as rooms from '../onlineRoomService';
import { DEFAULT_SETTINGS } from '../constants';

const hasEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

describe.skipIf(!hasEmulator)('Online room service under the real rules (Emulator)', () => {
  let testEnv: RulesTestEnvironment;

  const playAs = (uid: string) => {
    session.uid = uid;
    session.db = testEnv
      .authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous', identities: {} } })
      .firestore();
    localStorage.setItem('dor_device_id', `dev_${uid}`);
  };

  const readRoom = async (id: string) => (await session.db.doc(`rooms/${id}`).get()).data();

  beforeAll(async () => {
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(':');
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-dour-online-rooms',
      firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host, port: Number(port) }
    });
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  test('party: create, join, change team, play, react and finish', async () => {
    playAs('host');
    const { roomId, roomCode } = await rooms.createOnlineRoom('میزبان', DEFAULT_SETTINGS);

    playAs('friend');
    const { playerId } = await rooms.joinOnlineRoom(roomCode, 'دوست');
    await rooms.switchPlayerTeam(roomId, playerId, 0);
    await rooms.updatePlayerNameInRoom(roomId, playerId, 'دوست تازه');
    await rooms.sendReactionToRoom(roomId, 'دوست', '🎉');

    playAs('host');
    await rooms.addAiTeammatesToPartyRoom(roomId, 4);
    await rooms.startOnlineGame(roomId);
    const room = await readRoom(roomId);
    await rooms.recordOnlineCardAction(roomId, true, room.currentCard, 'میزبان', room.teams[0].color, 5);
    await rooms.syncRoomTimer(roomId, 1000, room.teams);

    playAs('stranger');
    await assertFails(rooms.syncRoomTimer(roomId, 0, []));
    await assertFails(rooms.advanceOnlineTurn(roomId, 0, 1, true));

    playAs('friend');
    await rooms.advanceOnlineTurn(roomId, 0, 1, true);
    const finished = await readRoom(roomId);
    expect(finished.status).toBe('game_over');
    expect(finished.participantUids).toEqual(['host', 'friend']);
    expect(finished.players).toHaveLength(4);
  }, 30000);

  test('duel: quick match, answers, sabotage and rematch', async () => {
    const cards = [{ id: 'c1' }, { id: 'c2' }] as any;
    playAs('p1');
    const first = await rooms.findOnlineDuelMatch('یک', '🦊', 'nl', 'fa', 'A1', 5, cards);
    expect(first.isNewRoom).toBe(true);

    playAs('p2');
    const second = await rooms.findOnlineDuelMatch('دو', '🦁', 'nl', 'fa', 'A1', 5, cards);
    expect(second).toMatchObject({ isNewRoom: false, myPlayerRole: 'p2' });
    const { roomId } = second.room;
    expect(roomId).toBe(first.room.roomId);

    await rooms.submitOnlineDuelAnswer(roomId, 'p2', true, 900);
    await rooms.triggerOnlineDuelSabotage(roomId, 'p2');
    playAs('p1');
    await rooms.rematchOnlineDuel(roomId);

    playAs('stranger');
    await assertFails(rooms.rematchOnlineDuel(roomId));
    expect((await readRoom(roomId)).participantUids).toEqual(['p1', 'p2']);
    // Let the service's delayed writes finish before the environment closes
    await new Promise(r => setTimeout(r, 1500));
  }, 30000);
});

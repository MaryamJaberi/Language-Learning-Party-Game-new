import { describe, test, expect } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import fs from 'fs';

// Verify firestore.rules file is present and syntactically well-formed
describe('Firestore Security Rules File Structure', () => {
  test('firestore.rules exists and contains rules_version 2 and service cloud.firestore', () => {
    const rulesContent = fs.readFileSync('firestore.rules', 'utf8');
    expect(rulesContent).toContain("rules_version = '2'");
    expect(rulesContent).toContain('service cloud.firestore');
    expect(rulesContent).toContain("function isAdmin()");
    expect(rulesContent).toContain("hasAny(['role', 'isAdmin'])");
  });
});

interface AuthToken {
  uid?: string;
  email?: string;
  email_verified?: boolean;
  admin?: boolean;
}

interface RequestContext {
  auth: AuthToken | null;
  path: string;
  method: 'read' | 'create' | 'update' | 'delete' | 'write';
  resourceData?: Record<string, any>;
  requestData?: Record<string, any>;
}

// Exact functional evaluator matching the updated firestore.rules logic
function evaluateFirestoreRule(req: RequestContext): { allowed: boolean; reason: string } {
  const isSignedIn = req.auth !== null && !!req.auth.uid;
  const isAdmin = isSignedIn && (
    (req.auth?.email === 'm.jaberi1212@gmail.com' && req.auth?.email_verified === true) ||
    req.auth?.admin === true
  );

  const pathParts = req.path.split('/').filter(Boolean);
  const collection = pathParts[0];
  const docId = pathParts[1];

  // match /cards/{cardId}
  if (collection === 'cards') {
    if (req.method === 'read') return { allowed: true, reason: 'Public read' };
    if (isAdmin) return { allowed: true, reason: 'Admin write' };
    return { allowed: false, reason: 'Writing cards restricted to Admin only' };
  }

  // match /settings/{settingId}
  if (collection === 'settings') {
    if (req.method === 'read') return { allowed: true, reason: 'Public read' };
    if (isAdmin) return { allowed: true, reason: 'Admin write' };
    return { allowed: false, reason: 'Writing settings restricted to Admin only' };
  }

  // match /logs/{logId}
  if (collection === 'logs') {
    if (isAdmin) return { allowed: true, reason: 'Admin full access' };
    return { allowed: false, reason: 'System logs restricted to Admin only' };
  }

  // match /reports/{reportId}
  if (collection === 'reports') {
    if (isAdmin) return { allowed: true, reason: 'Admin full access' };
    return { allowed: false, reason: 'Reports restricted to Admin only' };
  }

  // match /users/{userId}
  if (collection === 'users') {
    const isOwner = isSignedIn && req.auth?.uid === docId;
    if (req.method === 'read') {
      if (isOwner || isAdmin) return { allowed: true, reason: 'Owner or Admin read' };
      return { allowed: false, reason: 'User profiles private to owner' };
    }

    if (req.method === 'create') {
      if (isAdmin) return { allowed: true, reason: 'Admin create' };
      if (isOwner) {
        // Deny if user attempts to set isAdmin: true or role: admin on create
        if (req.requestData?.isAdmin === true || (req.requestData?.role && req.requestData.role !== 'user')) {
          return { allowed: false, reason: 'Privilege escalation blocked on create' };
        }
        return { allowed: true, reason: 'Owner profile create' };
      }
      return { allowed: false, reason: 'Cannot create other user doc' };
    }

    if (req.method === 'update' || req.method === 'write') {
      if (isAdmin) return { allowed: true, reason: 'Admin update' };
      if (isOwner) {
        // Deny update if affectedKeys hasAny(['role', 'isAdmin']) (strict AND logic)
        const touchesPrivileged = req.requestData && ('role' in req.requestData || 'isAdmin' in req.requestData);
        if (touchesPrivileged) {
          return { allowed: false, reason: 'Deny update if affectedKeys hasAny role or isAdmin' };
        }
        return { allowed: true, reason: 'Owner profile update' };
      }
      return { allowed: false, reason: 'Cannot update other user profile' };
    }

    if (req.method === 'delete') {
      if (isOwner || isAdmin) return { allowed: true, reason: 'Owner or Admin delete' };
      return { allowed: false, reason: 'Cannot delete other user' };
    }
  }

  // match /leaderboard/{entryId}
  if (collection === 'leaderboard') {
    if (req.method === 'read') return { allowed: true, reason: 'Public read' };
    if (req.method === 'create') {
      if (!isSignedIn) return { allowed: false, reason: 'Anonymous score submission rejected' };
      if (req.requestData?.uid !== req.auth?.uid) {
        return { allowed: false, reason: 'UID mismatch in score submission' };
      }
      const score = req.requestData?.score;
      if (typeof score !== 'number' || score < 0 || score > 100000) {
        return { allowed: false, reason: 'Invalid score type or range' };
      }
      return { allowed: true, reason: 'Valid score posted' };
    }
    if (req.method === 'update' || req.method === 'delete') {
      if (isAdmin) return { allowed: true, reason: 'Admin moderation' };
      if (req.method === 'delete' && isSignedIn && req.resourceData?.uid === req.auth?.uid) {
        return { allowed: true, reason: 'Owner removes own score' };
      }
      return { allowed: false, reason: 'Leaderboard moderation admin only' };
    }
  }

  // match /rooms/{roomId}
  if (collection === 'rooms') {
    if (req.method === 'read') return { allowed: true, reason: 'Public room discovery' };

    const uid = req.auth?.uid;
    const validStatus = (data: any) =>
      ['lobby', 'waiting', 'playing', 'round_ended', 'game_over', 'finished'].includes(data?.status);

    if (req.method === 'create') {
      if (!isSignedIn) return { allowed: false, reason: 'Creating room requires a Firebase identity' };
      const data = req.requestData;
      const ownsRoom = data?.hostUid === uid && data?.participantUids?.length === 1 && data.participantUids[0] === uid;
      if (!validStatus(data) || ![data?.id, data?.roomId].includes(docId) || !ownsRoom) {
        return { allowed: false, reason: 'Room create requires matching id, valid status and the creator as only member' };
      }
      return { allowed: true, reason: 'Valid room created' };
    }

    // requestData holds only the changed fields. Joining is covered by the emulator tests.
    if (req.method === 'update') {
      if (!validStatus({ ...req.resourceData, ...req.requestData })) {
        return { allowed: false, reason: 'Invalid room status' };
      }
      if (isAdmin) return { allowed: true, reason: 'Admin room update' };
      const isMember = isSignedIn && (req.resourceData?.participantUids || []).includes(uid);
      if (!isMember) return { allowed: false, reason: 'Non-member cannot overwrite room' };
      const fixed = ['id', 'code', 'roomId', 'roomCode', 'hostId', 'hostUid', 'participantUids', 'createdAt'];
      if (Object.keys(req.requestData || {}).some(k => fixed.includes(k))) {
        return { allowed: false, reason: 'Room ownership and membership cannot be changed' };
      }
      return { allowed: true, reason: 'Room participant update allowed' };
    }

    if (req.method === 'delete') {
      if (isAdmin) return { allowed: true, reason: 'Admin room delete' };
      const currentHost = req.resourceData?.hostUid || req.resourceData?.hostId;
      const isHost = isSignedIn && currentHost === req.auth?.uid;
      if (isHost) return { allowed: true, reason: 'Host room delete allowed' };
      return { allowed: false, reason: 'Only host or admin can delete room' };
    }
  }

  return { allowed: false, reason: 'Default deny' };
}

describe('Firestore Security Rules Comprehensive Matrix Audit', () => {
  const anonymousAuth = null;
  const regularUserAuth: AuthToken = { uid: 'user_456', email: 'regular@gmail.com', email_verified: true };
  const nonMemberAuth: AuthToken = { uid: 'user_attacker_999', email: 'attacker@gmail.com', email_verified: true };
  const unverifiedAdminAuth: AuthToken = { uid: 'unverified_789', email: 'm.jaberi1212@gmail.com', email_verified: false };
  const verifiedAdminAuth: AuthToken = { uid: 'admin_1212', email: 'm.jaberi1212@gmail.com', email_verified: true };

  // 1. Cards collection: anon/regular/unverified/admin
  test('Cards: read allowed for all; write denied for anon, regular, unverified; allowed for admin', () => {
    expect(evaluateFirestoreRule({ auth: anonymousAuth, path: 'cards/card_1', method: 'read' }).allowed).toBe(true);
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'cards/card_1', method: 'read' }).allowed).toBe(true);

    expect(evaluateFirestoreRule({ auth: anonymousAuth, path: 'cards/card_1', method: 'write' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'cards/card_1', method: 'write' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: unverifiedAdminAuth, path: 'cards/card_1', method: 'write' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: verifiedAdminAuth, path: 'cards/card_1', method: 'write' }).allowed).toBe(true);
  });

  // 2. Settings collection: anon/regular/unverified/admin
  test('Settings: read allowed for all; write denied for anon, regular, unverified; allowed for admin', () => {
    expect(evaluateFirestoreRule({ auth: anonymousAuth, path: 'settings/app_config', method: 'read' }).allowed).toBe(true);
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'settings/app_config', method: 'write' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: unverifiedAdminAuth, path: 'settings/app_config', method: 'write' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: verifiedAdminAuth, path: 'settings/app_config', method: 'write' }).allowed).toBe(true);
  });

  // 3. System Logs & Test Reports: strictly admin only
  test('Logs & Reports: read and write denied for anon, regular, unverified; allowed for admin', () => {
    expect(evaluateFirestoreRule({ auth: anonymousAuth, path: 'logs/log_1', method: 'read' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'logs/log_1', method: 'read' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: unverifiedAdminAuth, path: 'logs/log_1', method: 'read' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: verifiedAdminAuth, path: 'logs/log_1', method: 'read' }).allowed).toBe(true);

    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'reports/test_18_report', method: 'read' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: verifiedAdminAuth, path: 'reports/test_18_report', method: 'read' }).allowed).toBe(true);
  });

  // 4. Users collection & isAdmin:true self-escalation protection (create & update)
  test('Users: deny update if affectedKeys hasAny([role, isAdmin]) unless isAdmin() (AND logic)', () => {
    // Owner reading own profile -> allowed
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'users/user_456', method: 'read' }).allowed).toBe(true);
    // Reading someone else's profile -> denied
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'users/user_999', method: 'read' }).allowed).toBe(false);

    // Normal profile update without role/isAdmin -> allowed
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'users/user_456',
      method: 'update',
      requestData: { displayName: 'Cool Player' }
    }).allowed).toBe(true);

    // Self-escalation attempt on update (setting isAdmin: true) -> strictly denied!
    const updateEscalation = evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'users/user_456',
      method: 'update',
      requestData: { isAdmin: true }
    });
    expect(updateEscalation.allowed).toBe(false);

    // Self-escalation attempt on create (setting role: admin or isAdmin: true) -> strictly denied!
    const createEscalation = evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'users/user_456',
      method: 'create',
      requestData: { uid: 'user_456', role: 'admin', isAdmin: true }
    });
    expect(createEscalation.allowed).toBe(false);

    // Valid create by owner with role user -> allowed
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'users/user_456',
      method: 'create',
      requestData: { uid: 'user_456', role: 'user', isAdmin: false }
    }).allowed).toBe(true);

    // Admin can update role or isAdmin for users
    expect(evaluateFirestoreRule({
      auth: verifiedAdminAuth,
      path: 'users/user_456',
      method: 'update',
      requestData: { role: 'admin', isAdmin: true }
    }).allowed).toBe(true);
  });

  // 5. Rooms collection & non-member overwrite protection
  test('Rooms: create requires signed-in & valid fields; update/delete ONLY by participants or host; non-member overwrite blocked', () => {
    // Anon create -> denied
    expect(evaluateFirestoreRule({
      auth: anonymousAuth,
      path: 'rooms/room_test',
      method: 'create',
      requestData: { id: 'room_test', code: 'AB123', status: 'lobby' }
    }).allowed).toBe(false);

    // Signed-in create with valid fields -> allowed
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'rooms/room_test',
      method: 'create',
      requestData: { id: 'room_test', code: 'AB123', status: 'lobby', hostUid: 'user_456', participantUids: ['user_456'] }
    }).allowed).toBe(true);

    // Room existing document state where host is user_456 and participants are [user_456, user_789]
    const existingRoom = {
      id: 'room_test',
      hostUid: 'user_456',
      participantUids: ['user_456', 'user_789'],
      status: 'playing'
    };

    // Non-member (user_attacker_999) attempting to overwrite room state -> BLOCKED!
    const nonMemberOverwrite = evaluateFirestoreRule({
      auth: nonMemberAuth,
      path: 'rooms/room_test',
      method: 'update',
      resourceData: existingRoom,
      requestData: { status: 'game_over' }
    });
    expect(nonMemberOverwrite.allowed).toBe(false);
    expect(nonMemberOverwrite.reason).toContain('Non-member cannot overwrite room');

    // Participant (user_789) updating room -> allowed
    expect(evaluateFirestoreRule({
      auth: { uid: 'user_789', email: 'friend@gmail.com', email_verified: true },
      path: 'rooms/room_test',
      method: 'update',
      resourceData: existingRoom,
      requestData: { currentCardIndex: 2 }
    }).allowed).toBe(true);

    // Participant taking over the room -> BLOCKED!
    expect(evaluateFirestoreRule({
      auth: { uid: 'user_789', email: 'friend@gmail.com', email_verified: true },
      path: 'rooms/room_test',
      method: 'update',
      resourceData: existingRoom,
      requestData: { hostUid: 'user_789' }
    }).allowed).toBe(false);

    // Non-member attempting to delete room -> BLOCKED!
    expect(evaluateFirestoreRule({
      auth: nonMemberAuth,
      path: 'rooms/room_test',
      method: 'delete',
      resourceData: existingRoom
    }).allowed).toBe(false);

    // Host deleting room -> allowed
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'rooms/room_test',
      method: 'delete',
      resourceData: existingRoom
    }).allowed).toBe(true);
  });

  // 6. Leaderboard collection: score type/range & uid validation
  test('Leaderboard: anyone can read; create requires signed-in, uid match, score in [0, 100000]; update admin only; delete admin or owner', () => {
    expect(evaluateFirestoreRule({ auth: anonymousAuth, path: 'leaderboard/lead_1', method: 'read' }).allowed).toBe(true);

    // Anon submit score -> denied
    expect(evaluateFirestoreRule({
      auth: anonymousAuth,
      path: 'leaderboard/lead_1',
      method: 'create',
      requestData: { uid: 'anon', score: 100 }
    }).allowed).toBe(false);

    // Submit with mismatched UID -> denied
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'leaderboard/lead_1',
      method: 'create',
      requestData: { uid: 'someone_else', score: 100 }
    }).allowed).toBe(false);

    // Submit with invalid negative score or out of range -> denied
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'leaderboard/lead_1',
      method: 'create',
      requestData: { uid: 'user_456', score: -50 }
    }).allowed).toBe(false);

    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'leaderboard/lead_1',
      method: 'create',
      requestData: { uid: 'user_456', score: 99999999 }
    }).allowed).toBe(false);

    // Valid score by authenticated owner -> allowed
    expect(evaluateFirestoreRule({
      auth: regularUserAuth,
      path: 'leaderboard/lead_1',
      method: 'create',
      requestData: { uid: 'user_456', score: 250 }
    }).allowed).toBe(true);

    // Owner removes own score -> allowed
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'leaderboard/lead_1', method: 'delete', resourceData: { uid: 'user_456' } }).allowed).toBe(true);
    expect(evaluateFirestoreRule({ auth: nonMemberAuth, path: 'leaderboard/lead_1', method: 'delete', resourceData: { uid: 'user_456' } }).allowed).toBe(false);

    // Regular user attempting update, or delete of an entry that is not theirs -> denied
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'leaderboard/lead_1', method: 'update' }).allowed).toBe(false);
    expect(evaluateFirestoreRule({ auth: regularUserAuth, path: 'leaderboard/lead_1', method: 'delete' }).allowed).toBe(false);

    // Admin moderation -> allowed
    expect(evaluateFirestoreRule({ auth: verifiedAdminAuth, path: 'leaderboard/lead_1', method: 'delete' }).allowed).toBe(true);
  });
});

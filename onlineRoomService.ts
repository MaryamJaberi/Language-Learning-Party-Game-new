import { preloadLanguageDecks } from './phraseBank';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  onSnapshot, 
  collection, 
  query, 
  where, 
  getDocs,
  arrayUnion
} from 'firebase/firestore';
import { getRoomDb, getRoomSession } from './roomIdentity';
import { 
  OnlineRoomState, 
  OnlinePlayer, 
  GameSettings, 
  TeamColor, 
  Team, 
  LanguageCard, 
  PlayedCardRecord, 
  RoomReaction,
  OnlineDuelRoom,
  OnlineDuelPlayer,
  Language,
  CEFRLevel
} from './types';
import { buildSessionCardPool } from './cardsData';
import { getRandomCharacters } from './characters';
import { getUniqueCardsForSession } from './contentEngine';
import { mixPatternCardsIntoSession } from './patterns';

/**
 * Get or generate a persistent local device ID for the player
 */
export const getDeviceId = (): string => {
  let id = localStorage.getItem('dor_device_id');
  if (!id) {
    id = 'dev_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
    localStorage.setItem('dor_device_id', id);
  }
  return id;
};

/**
 * Generate a memorable 4-6 char room code (e.g. DOUR-829 or 7421)
 */
export const generateRoomCode = (): string => {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  let code = '';
  for (let i = 0; i < 2; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  for (let i = 0; i < 3; i++) {
    code += digits.charAt(Math.floor(Math.random() * digits.length));
  }
  return code;
};

/**
 * Create a new multiplayer room hosted by the user
 */
export const createOnlineRoom = async (
  hostName: string, 
  settings: GameSettings,
  voiceProvider: 'meet' | 'discord' | 'jitsi' | 'custom' = 'jitsi',
  customVoiceLink?: string,
  isPublicMatchmaking: boolean = false
): Promise<{ roomId: string; roomCode: string; playerId: number }> => {
  const { db, uid } = await getRoomSession();
  // Never reuse a code that already belongs to another room
  let roomCode = generateRoomCode();
  for (let i = 0; i < 5 && (await getDoc(doc(db, 'rooms', `room_${roomCode.toLowerCase()}`))).exists(); i++) {
    roomCode = generateRoomCode();
  }
  const roomId = `room_${roomCode.toLowerCase()}`;
  const deviceId = getDeviceId();

  const jitsiLink = `https://meet.jit.si/DourParty_${roomCode}`;
  const resolvedVoiceLink = customVoiceLink?.trim() 
    ? customVoiceLink.trim() 
    : voiceProvider === 'jitsi' 
      ? jitsiLink 
      : voiceProvider === 'meet' 
        ? 'https://meet.google.com/new' 
        : 'https://discord.com';

  const hostPlayer: OnlinePlayer = {
    id: 0,
    name: hostName.trim() || 'میزبان بازی',
    teamId: 0,
    teamColor: TeamColor.Blue,
    isHost: true,
    isReady: true,
    deviceId,
    joinedAt: Date.now()
  };

  const initialTeams: Team[] = [
    { id: 0, color: TeamColor.Blue, timeRemaining: settings.roundDuration * 1000, isEliminated: false, playerIds: [0], score: 0, comboStreak: 0 },
    { id: 1, color: TeamColor.Red, timeRemaining: settings.roundDuration * 1000, isEliminated: false, playerIds: [], score: 0, comboStreak: 0 }
  ];

  if (settings.playerCount >= 6) {
    initialTeams.push({ id: 2, color: TeamColor.Green, timeRemaining: settings.roundDuration * 1000, isEliminated: false, playerIds: [], score: 0, comboStreak: 0 });
  }
  if (settings.playerCount >= 8) {
    initialTeams.push({ id: 3, color: TeamColor.Yellow, timeRemaining: settings.roundDuration * 1000, isEliminated: false, playerIds: [], score: 0, comboStreak: 0 });
  }

  const currentUid = uid || deviceId;
  const roomState: OnlineRoomState = {
    id: roomId,
    code: roomCode,
    hostId: deviceId,
    hostUid: currentUid,
    participantUids: [currentUid],
    hostName: hostPlayer.name,
    status: 'lobby',
    currentRound: 1,
    activePlayerIndex: 0,
    settings,
    teams: initialTeams,
    players: [hostPlayer],
    currentCard: null,
    roundTimer: settings.roundDuration * 1000,
    isTimerRunning: false,
    playedCards: [],
    voiceProvider,
    voiceLink: resolvedVoiceLink,
    reactions: [],
    isPublicMatchmaking,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const roomRef = doc(db, 'rooms', roomId);
  const cleanRoomState = JSON.parse(JSON.stringify(roomState));
  await setDoc(roomRef, cleanRoomState);

  return { roomId, roomCode, playerId: 0 };
};

/**
 * Join an existing room with code
 */
export const joinOnlineRoom = async (
  roomCodeInput: string,
  playerNameInput: string
): Promise<{ roomId: string; room: OnlineRoomState; playerId: number }> => {
  const { db, uid } = await getRoomSession();
  const codeClean = roomCodeInput.trim().toUpperCase();
  const roomId = `room_${codeClean.toLowerCase()}`;
  const deviceId = getDeviceId();

  const roomRef = doc(db, 'rooms', roomId);
  const roomSnap = await getDoc(roomRef);

  if (!roomSnap.exists()) {
    throw new Error('اتاق پیدا نشد! لطفا کد اتاق را بررسی کنید.');
  }

  const room = roomSnap.data() as OnlineRoomState;

  // Check if this device is already in the room
  const existingPlayerIndex = room.players.findIndex(p => p.deviceId === deviceId);
  if (existingPlayerIndex !== -1) {
    // Already joined, update name if changed
    const updatedPlayers = [...room.players];
    if (playerNameInput.trim()) {
      updatedPlayers[existingPlayerIndex].name = playerNameInput.trim();
      await updateDoc(roomRef, {
        players: updatedPlayers,
        updatedAt: new Date().toISOString()
      });
    }
    return { roomId, room, playerId: updatedPlayers[existingPlayerIndex].id };
  }

  // If game already finished or full
  if (room.status === 'game_over') {
    throw new Error('این بازی به پایان رسیده است.');
  }

  // Assign team with fewest players
  const teamColors = [TeamColor.Blue, TeamColor.Red, TeamColor.Green, TeamColor.Yellow];
  const maxTeams = Math.max(2, Math.floor(room.settings.playerCount / 2));
  
  // Count players per team
  const teamCounts = Array.from({ length: maxTeams }).map((_, idx) => {
    return room.players.filter(p => p.teamId === idx).length;
  });

  // Find index of min team
  let targetTeamId = 0;
  let minCount = Infinity;
  teamCounts.forEach((count, idx) => {
    if (count < minCount) {
      minCount = count;
      targetTeamId = idx;
    }
  });

  const nextId = room.players.length > 0 ? Math.max(...room.players.map(p => p.id)) + 1 : 0;
  const newPlayer: OnlinePlayer = {
    id: nextId,
    name: playerNameInput.trim() || `بازیکن ${nextId + 1}`,
    teamId: targetTeamId,
    teamColor: teamColors[targetTeamId],
    isHost: false,
    isReady: true,
    deviceId,
    joinedAt: Date.now()
  };

  // Update teams playerIds
  const updatedTeams = room.teams.map(t => {
    if (t.id === targetTeamId) {
      return { ...t, playerIds: [...(t.playerIds || []), nextId] };
    }
    return t;
  });

  const updatedPlayers = [...room.players, newPlayer];

  await updateDoc(roomRef, {
    players: updatedPlayers,
    teams: updatedTeams,
    participantUids: arrayUnion(uid || deviceId),
    updatedAt: new Date().toISOString()
  });

  return { roomId, room: { ...room, players: updatedPlayers, teams: updatedTeams }, playerId: nextId };
};

/**
 * Update player's display name inside an existing game room
 */
export const updatePlayerNameInRoom = async (
  roomId: string,
  playerId: number,
  newName: string
): Promise<void> => {
  const { db } = await getRoomSession();
  const cleanName = newName.trim();
  if (!cleanName) return;
  const roomRef = doc(db, 'rooms', roomId);
  const roomSnap = await getDoc(roomRef);
  if (!roomSnap.exists()) return;
  const room = roomSnap.data() as OnlineRoomState;
  const updatedPlayers = room.players.map(p => 
    p.id === playerId ? { ...p, name: cleanName } : p
  );
  await updateDoc(roomRef, {
    players: updatedPlayers,
    updatedAt: new Date().toISOString()
  });
};

/**
 * Subscribe in real-time to room state changes
 */
export const subscribeToRoom = (
  roomId: string,
  onUpdate: (room: OnlineRoomState | null) => void,
  onError?: (err: Error) => void
) => {
  const roomRef = doc(getRoomDb(), 'rooms', roomId);
  return onSnapshot(
    roomRef,
    (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data() as OnlineRoomState);
      } else {
        onUpdate(null);
      }
    },
    (err) => {
      console.error('Room snapshot error:', err);
      if (onError) onError(err);
    }
  );
};

/**
 * Switch team in lobby
 */
export const switchPlayerTeam = async (
  roomId: string, 
  playerId: number, 
  newTeamId: number
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as OnlineRoomState;
  const teamColors = [TeamColor.Blue, TeamColor.Red, TeamColor.Green, TeamColor.Yellow];

  const updatedPlayers = room.players.map(p => {
    if (p.id === playerId) {
      return { ...p, teamId: newTeamId, teamColor: teamColors[newTeamId] || TeamColor.Blue };
    }
    return p;
  });

  const updatedTeams = room.teams.map(t => {
    const pIds = updatedPlayers.filter(p => p.teamId === t.id).map(p => p.id);
    return { ...t, playerIds: pIds };
  });

  await updateDoc(roomRef, {
    players: updatedPlayers,
    teams: updatedTeams,
    updatedAt: new Date().toISOString()
  });
};

/**
 * Host starts the online game
 */
export const startOnlineGame = async (roomId: string) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as OnlineRoomState;

  await preloadLanguageDecks(Array.from(new Set([...(room.settings.targetLanguages || ['en-US', 'nl']), room.settings.nativeLanguage || 'fa', 'en'])));
  // Build full card pool
  // اتاق آنلاین: کارت‌های معمول + بازی‌های الگو هم‌سطح به صورت خودکار و رندوم ترکیب می‌شوند
  const roomTargets = room.settings.targetLanguages || ['en-US', 'nl'];
  const roomNative = room.settings.nativeLanguage || room.settings.language || 'fa';
  const roomLevel = room.settings.cefrLevel || 'A1';
  const regularRoomPool = buildSessionCardPool(
    roomTargets,
    room.settings.selectedCategories,
    roomLevel,
    roomNative,
    room.settings.cardGameMode || 'mixed'
  );
  // Firestore rejects undefined, and optional card fields are often undefined
  const pool: LanguageCard[] = JSON.parse(
    JSON.stringify(mixPatternCardsIntoSession(roomTargets, roomNative, roomLevel, regularRoomPool))
  );

  const firstCard = pool.length > 0 ? pool[0] : null;

  // Set initial team durations
  const initialRoundMs = (room.settings.roundDuration || 60) * 1000;
  const initializedTeams = room.teams.map(t => ({
    ...t,
    timeRemaining: initialRoundMs,
    score: 0,
    comboStreak: 0,
    isEliminated: false
  }));

  await updateDoc(roomRef, {
    status: 'playing',
    currentRound: 1,
    activePlayerIndex: 0,
    cardPool: pool,
    cardPoolIndex: 1,
    currentCard: firstCard,
    roundTimer: initialRoundMs,
    isTimerRunning: true,
    teams: initializedTeams,
    playedCards: [],
    updatedAt: new Date().toISOString()
  });
};

/**
 * Process a correct guess or pass in remote gameplay
 */
export const recordOnlineCardAction = async (
  roomId: string,
  isCorrect: boolean,
  card: LanguageCard,
  answeringPlayerName: string,
  answeringTeamColor: TeamColor,
  timeSpentSeconds: number
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as OnlineRoomState;
  const pool = room.cardPool || [];
  const nextIdx = (room.cardPoolIndex || 1);
  const nextCard = nextIdx < pool.length ? pool[nextIdx] : null;

  const pointsEarned = isCorrect ? (card.points || 1) * (card.isGolden ? 2 : 1) : 0;

  const record: PlayedCardRecord = {
    card,
    guessedCorrectly: isCorrect,
    answeringPlayerName,
    answeringTeamColor,
    timeSpentSeconds,
    wasSpeedBonus: timeSpentSeconds < 10,
    pointsEarned,
    usedHint: false
  };

  // Update team score & combo
  const updatedTeams = room.teams.map(t => {
    if (t.color === answeringTeamColor) {
      const newScore = (t.score || 0) + pointsEarned;
      const newCombo = isCorrect ? (t.comboStreak || 0) + 1 : 0;
      return { ...t, score: newScore, comboStreak: newCombo };
    }
    return t;
  });

  const updatedPlayedCards = [...(room.playedCards || []), record];

  await updateDoc(roomRef, {
    currentCard: nextCard,
    cardPoolIndex: nextIdx + 1,
    teams: updatedTeams,
    playedCards: updatedPlayedCards,
    updatedAt: new Date().toISOString()
  });
};

/**
 * End turn or advance round
 */
export const advanceOnlineTurn = async (
  roomId: string,
  nextPlayerIdx: number,
  nextRound: number,
  isGameOver: boolean = false
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as OnlineRoomState;
  const roundMs = (room.settings.roundDuration || 60) * 1000;

  if (isGameOver) {
    await updateDoc(roomRef, {
      status: 'game_over',
      isTimerRunning: false,
      updatedAt: new Date().toISOString()
    });
    return;
  }

  const pool = room.cardPool || [];
  const nextIdx = room.cardPoolIndex || 0;
  const nextCard = nextIdx < pool.length ? pool[nextIdx] : null;

  await updateDoc(roomRef, {
    status: 'playing',
    currentRound: nextRound,
    activePlayerIndex: nextPlayerIdx,
    roundTimer: roundMs,
    isTimerRunning: true,
    currentCard: nextCard,
    cardPoolIndex: nextIdx + 1,
    updatedAt: new Date().toISOString()
  });
};

/**
 * Send real-time emoji reaction to room
 */
export const sendReactionToRoom = async (
  roomId: string,
  sender: string,
  emoji: string
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const reaction: RoomReaction = {
    id: Math.random().toString(36).substring(2, 9),
    sender,
    emoji,
    timestamp: Date.now()
  };

  await updateDoc(roomRef, {
    reactions: arrayUnion(reaction),
    updatedAt: new Date().toISOString()
  });
};

/**
 * Sync timer from host
 */
export const syncRoomTimer = async (
  roomId: string,
  roundTimer: number,
  teams: Team[]
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  await updateDoc(roomRef, {
    roundTimer,
    teams,
    updatedAt: new Date().toISOString()
  });
};

// ========================================================
// 1v1 REAL-TIME ONLINE DUEL ACROSS 2 SEPARATE PHONES
// ========================================================

/**
 * Host creates a 1v1 Duel Room for play across 2 separate phones
 */
export const createOnlineDuelRoom = async (
  hostName: string,
  hostAvatar: string,
  targetLanguage: Language,
  nativeLanguage: Language,
  cefrLevel: CEFRLevel,
  winningScore: number,
  cards: LanguageCard[],
  sabotageEnabled: boolean = true,
  isPublicMatchmaking: boolean = false
): Promise<OnlineDuelRoom> => {
  const { db, uid } = await getRoomSession();
  const roomId = 'duel_' + Math.random().toString(36).substring(2, 9);
  const roomCode = generateRoomCode();
  const hostId = getDeviceId();

  const duelRoom: OnlineDuelRoom = {
    roomId,
    roomCode,
    hostUid: uid || hostId,
    participantUids: [uid || hostId],
    status: 'waiting',
    targetLanguage,
    nativeLanguage,
    cefrLevel,
    winningScore,
    sabotageEnabled,
    isPublicMatchmaking,
    player1: {
      id: hostId,
      name: hostName || 'Player 1',
      avatar: hostAvatar || '🦊',
      score: 0,
      streak: 0,
      sabotageUsed: false,
      isLocked: false
    },
    cards,
    cardIndex: 0,
    roundWinner: null,
    reactionDiffMs: null,
    matchWinner: null,
    sabotageTarget: null,
    updatedAt: new Date().toISOString()
  };

  const cleanDuelRoom = JSON.parse(JSON.stringify(duelRoom));
  await setDoc(doc(db, 'rooms', roomId), cleanDuelRoom);
  return cleanDuelRoom;
};

/**
 * Guest joins the 1v1 Duel Room from their phone using the 4-6 char code
 */
export const joinOnlineDuelRoom = async (
  roomCode: string,
  guestName: string,
  guestAvatar: string
): Promise<{ room: OnlineDuelRoom; myPlayerRole: 'p1' | 'p2' } | { error: string }> => {
  const { db, uid } = await getRoomSession();
  const cleanCode = roomCode.trim().toUpperCase();
  const q = query(collection(db, 'rooms'), where('roomCode', '==', cleanCode));
  const snap = await getDocs(q);

  if (snap.empty) {
    return { error: 'اتاقی با این کد یافت نشد. لطفاً کد را بررسی کنید.' };
  }

  const roomDoc = snap.docs[0];
  const room = roomDoc.data() as OnlineDuelRoom;
  const myId = getDeviceId();

  if (room.player1.id === myId) {
    return { room, myPlayerRole: 'p1' };
  }

  if (room.player2 && room.player2.id === myId) {
    return { room, myPlayerRole: 'p2' };
  }

  if (room.player2 && room.player2.id !== myId) {
    return { error: 'این اتاق تکمیل شده است (ظرفیت دوئل ۲ نفر است).' };
  }

  const player2: OnlineDuelPlayer = {
    id: myId,
    name: guestName || 'Player 2',
    avatar: guestAvatar || '🦁',
    score: 0,
    streak: 0,
    sabotageUsed: false,
    isLocked: false
  };

  const updatedRoom: OnlineDuelRoom = {
    ...room,
    player2,
    status: 'playing',
    updatedAt: new Date().toISOString()
  };

  await updateDoc(doc(db, 'rooms', room.roomId), {
    player2,
    status: 'playing',
    participantUids: arrayUnion(uid || myId),
    updatedAt: new Date().toISOString()
  });

  return { room: updatedRoom, myPlayerRole: 'p2' };
};

/**
 * Submit an answer in real-time in the Online Duel
 */
export const submitOnlineDuelAnswer = async (
  roomId: string,
  playerRole: 'p1' | 'p2',
  isCorrect: boolean,
  reactionMs: number
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as OnlineDuelRoom;
  if (room.status !== 'playing' || room.roundWinner || room.matchWinner) return;

  const now = Date.now();

  if (!isCorrect) {
    // Lock out the failing player for 1400ms
    const updatePayload: any = { updatedAt: new Date().toISOString() };
    if (playerRole === 'p1') {
      updatePayload['player1.isLocked'] = true;
    } else {
      updatePayload['player2.isLocked'] = true;
    }
    await updateDoc(roomRef, updatePayload);
    setTimeout(async () => {
      try {
        const unlockPayload: any = { updatedAt: new Date().toISOString() };
        if (playerRole === 'p1') unlockPayload['player1.isLocked'] = false;
        else unlockPayload['player2.isLocked'] = false;
        await updateDoc(roomRef, unlockPayload);
      } catch (e) {}
    }, 1400);
    return;
  }

  // CORRECT ANSWER!
  const isP1 = playerRole === 'p1';
  const player = isP1 ? room.player1 : room.player2;
  if (!player) return;

  const newStreak = player.streak + 1;
  const addedPoints = newStreak >= 2 ? 2 : 1;
  const newScore = player.score + addedPoints;
  const isMatchWon = newScore >= room.winningScore;

  const updatePayload: any = {
    roundWinner: playerRole,
    reactionDiffMs: reactionMs,
    matchWinner: isMatchWon ? playerRole : null,
    status: isMatchWon ? 'finished' : 'playing',
    updatedAt: new Date().toISOString()
  };

  if (isP1) {
    updatePayload['player1.score'] = newScore;
    updatePayload['player1.streak'] = newStreak;
    if (room.player2) updatePayload['player2.streak'] = 0;
  } else {
    updatePayload['player2.score'] = newScore;
    updatePayload['player2.streak'] = newStreak;
    updatePayload['player1.streak'] = 0;
  }

  await updateDoc(roomRef, updatePayload);

  // Advance to next card after 1.3s if match not over
  if (!isMatchWon) {
    setTimeout(async () => {
      try {
        const latestSnap = await getDoc(roomRef);
        if (latestSnap.exists()) {
          const latest = latestSnap.data() as OnlineDuelRoom;
          if (latest.status === 'playing') {
            await updateDoc(roomRef, {
              cardIndex: latest.cardIndex + 1,
              roundWinner: null,
              reactionDiffMs: null,
              updatedAt: new Date().toISOString()
            });
          }
        }
      } catch (e) {}
    }, 1300);
  }
};

/**
 * Trigger online sabotage shock against opponent
 */
export const triggerOnlineDuelSabotage = async (
  roomId: string,
  byPlayerRole: 'p1' | 'p2'
) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data() as OnlineDuelRoom;
  if (!room.sabotageEnabled) return;

  const targetRole = byPlayerRole === 'p1' ? 'p2' : 'p1';
  const updatePayload: any = {
    sabotageTarget: targetRole,
    updatedAt: new Date().toISOString()
  };

  if (byPlayerRole === 'p1') {
    if (room.player1.sabotageUsed) return;
    updatePayload['player1.sabotageUsed'] = true;
  } else {
    if (room.player2?.sabotageUsed) return;
    updatePayload['player2.sabotageUsed'] = true;
  }

  await updateDoc(roomRef, updatePayload);

  // Clear dizzy shock after 1200ms
  setTimeout(async () => {
    try {
      await updateDoc(roomRef, {
        sabotageTarget: null,
        updatedAt: new Date().toISOString()
      });
    } catch (e) {}
  }, 1200);
};

/**
 * Rematch an online duel
 */
export const rematchOnlineDuel = async (roomId: string) => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  await updateDoc(roomRef, {
    status: 'playing',
    'player1.score': 0,
    'player1.streak': 0,
    'player1.sabotageUsed': false,
    'player1.isLocked': false,
    'player2.score': 0,
    'player2.streak': 0,
    'player2.sabotageUsed': false,
    'player2.isLocked': false,
    cardIndex: 0,
    roundWinner: null,
    matchWinner: null,
    reactionDiffMs: null,
    sabotageTarget: null,
    updatedAt: new Date().toISOString()
  });
};

/**
 * Subscribe in real-time to a 1v1 Online Duel Room
 */
export const subscribeToOnlineDuelRoom = (
  roomId: string,
  onUpdate: (room: OnlineDuelRoom | null) => void,
  onError?: (err: Error) => void
) => {
  const roomRef = doc(getRoomDb(), 'rooms', roomId);
  return onSnapshot(
    roomRef,
    (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data() as OnlineDuelRoom);
      } else {
        onUpdate(null);
      }
    },
    (error) => {
      onError?.(error);
    }
  );
};

/**
 * -------------------------------------------------------------
 * QUICK PUBLIC MATCHMAKING: 1v1 DUEL (مچ‌یابی آنلاین دونفره)
 * -------------------------------------------------------------
 * Searches for an open waiting duel room with public matchmaking enabled.
 * If found, joins immediately as player 2.
 * If not found, creates a new public waiting duel room as host (player 1).
 */
export const findOnlineDuelMatch = async (
  playerName: string,
  playerAvatar: string = '🕹️',
  targetLanguage: Language = 'nl',
  nativeLanguage: Language = 'fa',
  cefrLevel: CEFRLevel = 'A1',
  winningScore: number = 5,
  cards?: LanguageCard[]
): Promise<{ room: OnlineDuelRoom; myPlayerRole: 'p1' | 'p2'; isNewRoom: boolean }> => {
  const { db } = await getRoomSession();
  const myId = getDeviceId();

  try {
    const q = query(
      collection(db, 'rooms'),
      where('status', '==', 'waiting')
    );
    const snap = await getDocs(q);

    for (const docSnap of snap.docs) {
      const data = docSnap.data() as OnlineDuelRoom;
      // Must be an active 1v1 duel room waiting for opponent
      if (
        data.roomId && 
        data.player1 && 
        !data.player2 && 
        data.player1.id !== myId &&
        data.participantUids?.length &&
        (data.isPublicMatchmaking !== false)
      ) {
        try {
          const joinResult = await joinOnlineDuelRoom(data.roomCode, playerName, playerAvatar);
          if (!('error' in joinResult)) {
            return { room: joinResult.room, myPlayerRole: 'p2', isNewRoom: false };
          }
        } catch (joinErr) {
          // Someone else took the seat or the room is stale: try the next one
          console.warn('Duel room could not be joined:', joinErr);
        }
      }
    }
  } catch (err) {
    console.warn('Matchmaking duel query error, creating new room:', err);
  }

  // No open room found, create a new public waiting room as host
  const duelCards = cards && cards.length > 0 
    ? cards 
    : getUniqueCardsForSession(targetLanguage, nativeLanguage, cefrLevel, [], Math.max(winningScore * 4, 30), true);

  const newRoom = await createOnlineDuelRoom(
    playerName,
    playerAvatar,
    targetLanguage,
    nativeLanguage,
    cefrLevel,
    winningScore,
    duelCards,
    true,
    true // isPublicMatchmaking = true
  );

  return { room: newRoom, myPlayerRole: 'p1', isNewRoom: true };
};

/**
 * -------------------------------------------------------------
 * QUICK PUBLIC MATCHMAKING: MULTIPLAYER PARTY (مچ‌یابی گروهی)
 * -------------------------------------------------------------
 * Searches for an open public multiplayer lobby with available slots.
 * If found, joins the room immediately.
 * If not found, creates a new public party room as host.
 */
export const findOnlineMultiplayerMatch = async (
  playerName: string,
  settings: GameSettings
): Promise<{ roomId: string; room: OnlineRoomState; playerId: number; isHost: boolean }> => {
  const { db } = await getRoomSession();
  const myId = getDeviceId();
  const maxPlayers = settings.playerCount || 4;

  try {
    const q = query(
      collection(db, 'rooms'),
      where('status', '==', 'lobby')
    );
    const snap = await getDocs(q);

    for (const docSnap of snap.docs) {
      const data = docSnap.data() as OnlineRoomState;
      if (
        data.id && 
        Array.isArray(data.players) && 
        data.participantUids?.length &&
        data.players.length < (data.settings?.playerCount || maxPlayers) &&
        (data.isPublicMatchmaking !== false)
      ) {
        const alreadyIn = data.players.some(p => p.deviceId === myId);
        if (!alreadyIn) {
          try {
            const joinRes = await joinOnlineRoom(data.code, playerName);
            return { roomId: joinRes.roomId, room: joinRes.room, playerId: joinRes.playerId, isHost: false };
          } catch (joinErr) {
            // Someone else took the seat or the room is stale: try the next one
            console.warn('Party room could not be joined:', joinErr);
          }
        } else {
          const existingPlayer = data.players.find(p => p.deviceId === myId);
          return { roomId: data.id, room: data, playerId: existingPlayer?.id || 0, isHost: data.hostId === myId };
        }
      }
    }
  } catch (err) {
    console.warn('Multiplayer matchmaking query error, creating new room:', err);
  }

  // Create new public multiplayer room
  const { roomId, roomCode, playerId } = await createOnlineRoom(playerName, settings, 'jitsi', undefined, true);
  const createdSnap = await getDoc(doc(db, 'rooms', roomId));
  const createdRoom = (createdSnap.exists() ? createdSnap.data() : {
    id: roomId,
    code: roomCode,
    hostId: myId,
    hostName: playerName,
    status: 'lobby',
    currentRound: 1,
    activePlayerIndex: 0,
    settings,
    teams: [],
    players: [],
    currentCard: null,
    roundTimer: settings.roundDuration * 1000,
    isTimerRunning: false,
    playedCards: []
  }) as OnlineRoomState;

  return { roomId, room: createdRoom, playerId, isHost: true };
};

/**
 * Automatically injects an AI challenger into a waiting duel room
 * so the player is never left stranded in queue.
 */
export const spawnDuelAiChallenger = async (
  roomId: string,
  aiName: string = 'رقیب هوشمند (AI)'
): Promise<void> => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const data = snap.data();
  if (data.status !== 'waiting' || data.player2) return;

  await updateDoc(roomRef, {
    status: 'playing',
    isAiChallenger: true,
    player2: {
      id: 'ai_challenger_bot',
      name: aiName,
      avatar: 'robot_avatar',
      score: 0,
      streak: 0,
      deviceId: 'ai_bot_device_id',
      isAi: true
    }
  });
};

/**
 * Automatically populates a party lobby with simulated AI teammates
 * to reach the required player count for immediate gameplay.
 */
export const addAiTeammatesToPartyRoom = async (
  roomId: string,
  targetCount: number = 4
): Promise<void> => {
  const { db } = await getRoomSession();
  const roomRef = doc(db, 'rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const data = snap.data() as OnlineRoomState;
  const currentCount = data.players.length;
  if (currentCount >= targetCount) return;

  const needed = targetCount - currentCount;
  const newPlayers = [...data.players];
  const aiNames = ['سارا (هوش مصنوعی)', 'سامان (هوش مصنوعی)', 'رویا (هوش مصنوعی)', 'کیان (هوش مصنوعی)'];

  for (let i = 0; i < needed; i++) {
    const aiId = newPlayers.length;
    const teamId = aiId % data.teams.length;
    const aiName = aiNames[i % aiNames.length];

    newPlayers.push({
      id: aiId,
      name: aiName,
      teamColor: data.teams[teamId].color,
      teamId,
      deviceId: `ai_device_${aiId}`,
      isHost: false,
      isReady: true,
      isAi: true
    });

    if (data.teams[teamId]) {
      data.teams[teamId].playerIds.push(aiId);
    }
  }

  await updateDoc(roomRef, {
    players: newPlayers,
    teams: data.teams,
    hasAiPlayers: true
  });
};




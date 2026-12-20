import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  ChatMessage,
  MapConfig,
  OnlinePlayerSummary,
  OnlineRoomSummary,
  RemoteUnitData,
  SpeedMultiplier,
  TargetMode,
  UnitId,
} from './types';

const PLAYER_COLORS = ['#38bdf8', '#22c55e', '#f59e0b', '#ec4899', '#a855f7', '#2dd4bf'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_PRESENCE_STALE_MS = 90_000;
const LOBBY_MOVE_THROTTLE_MS = 1_100;
const ROOM_MOVE_THROTTLE_MS = 350;
const MATCH_STATE_THROTTLE_MS = 1_200;
const LOBBY_HEARTBEAT_MS = 25_000;

export interface FirestoreRoomDoc {
  code: string;
  name: string;
  hostId: string;
  hostName: string;
  mapId: MapConfig['id'];
  endlessMode: boolean;
  status: 'waiting' | 'playing' | 'closed';
  maxPlayers: number;
  playerIds: string[];
  playerCount: number;
  wave: number;
  speedMultiplier: SpeedMultiplier;
  baseHp: number;
  score: number;
  kills: number;
}

export interface FirestoreMultiplayerCallbacks {
  onStatus?: (connected: boolean) => void;
  onPlayers?: (players: OnlinePlayerSummary[]) => void;
  onRooms?: (rooms: OnlineRoomSummary[]) => void;
  onChatHistory?: (messages: ChatMessage[]) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onRoomJoined?: (room: OnlineRoomSummary, units: RemoteUnitData[], wave: number, speedMultiplier: SpeedMultiplier) => void;
  onRoomUpdate?: (room: OnlineRoomSummary) => void;
  onRoomLeft?: () => void;
  onRoomError?: (error: string) => void;
  onMatchStarted?: (room: OnlineRoomSummary, mapId: MapConfig['id'], endlessMode: boolean) => void;
  onPlayerMoved?: (id: string, x: number, z: number, yaw: number, roomCode: string | null) => void;
  onUnitPlaced?: (unit: RemoteUnitData) => void;
  onUnitUpgraded?: (uid: string, level: number, totalInvested: number) => void;
  onUnitTargeted?: (uid: string, targetMode: TargetMode) => void;
  onUnitSold?: (uid: string) => void;
  onUnitSkill?: (uid: string, targetX: number, targetZ: number, skillIndex: number) => void;
  onWaveStarted?: (wave: number, byName: string) => void;
  onSpeedChanged?: (speedMultiplier: SpeedMultiplier) => void;
  onCommanderPulse?: (playerId: string, x: number, z: number) => void;
  onSyncStats?: (stats: { wave: number; baseHp: number; score: number; kills: number }) => void;
}

function pickColorForUid(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) | 0;
  }
  return PLAYER_COLORS[Math.abs(hash) % PLAYER_COLORS.length];
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function sanitizeName(raw: string, fallback = 'Commander'): string {
  const cleaned = raw.trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `id_${Date.now()}`;
}

export class FirestoreMultiplayerService {
  private callbacks: FirestoreMultiplayerCallbacks;
  private user: User | null = null;
  private playerName = 'Commander';
  private playerColor = '#38bdf8';
  private currentRoomCode: string | null = null;
  private currentRoomStatus: 'waiting' | 'playing' | 'closed' = 'waiting';
  private currentRoomHostId: string | null = null;
  private connected = false;

  private lobbyPlayers = new Map<string, OnlinePlayerSummary>();
  private roomPlayers = new Map<string, { id: string; name: string; color: string; ready: boolean; x: number; z: number; yaw: number }>();
  private unitSnapshots = new Map<string, RemoteUnitData>();
  private seenEventIds = new Set<string>();
  private initialEventsLoaded = false;

  private unsubPresence: Unsubscribe | null = null;
  private unsubRooms: Unsubscribe | null = null;
  private unsubChat: Unsubscribe | null = null;
  private unsubRoomDoc: Unsubscribe | null = null;
  private unsubRoomPlayers: Unsubscribe | null = null;
  private unsubRoomUnits: Unsubscribe | null = null;
  private unsubRoomEvents: Unsubscribe | null = null;
  private heartbeatTimer: number | null = null;

  private lastLobbyMoveAt = 0;
  private lastRoomMoveAt = 0;
  private lastStatsSyncAt = 0;
  private lastSpeedMultiplier: SpeedMultiplier = 1;
  private lastPos = { x: 0, z: 0, yaw: 0 };
  private disposed = false;

  constructor(callbacks: FirestoreMultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public get isConnected(): boolean {
    return this.connected;
  }

  public get activeRoomCode(): string | null {
    return this.currentRoomCode;
  }

  public get localPlayerId(): string | null {
    return this.user?.uid ?? null;
  }

  public setPlayerName(name: string) {
    this.playerName = sanitizeName(name);
    if (this.user && this.connected) {
      void this.writePresence(this.lastPos.x, this.lastPos.z, this.lastPos.yaw, true);
      if (this.currentRoomCode) {
        void updateDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode, 'players', this.user.uid), {
          name: this.playerName,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
  }

  public start(user: User, playerName: string) {
    if (this.disposed) return;
    if (this.user?.uid === user.uid && this.connected) {
      this.setPlayerName(playerName);
      return;
    }

    this.stopListeners();
    this.user = user;
    this.playerName = sanitizeName(playerName || user.displayName || 'Commander');
    this.playerColor = pickColorForUid(user.uid);
    this.connected = true;
    this.callbacks.onStatus?.(true);

    // 1) Publish initial presence (safe, non-blocking)
    void this.writePresence(this.lastPos.x, this.lastPos.z, this.lastPos.yaw, true);

    // 2) Keep presence alive periodically while tab is open
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.user || this.disposed) return;
      void this.writePresence(this.lastPos.x, this.lastPos.z, this.lastPos.yaw, true);
    }, LOBBY_HEARTBEAT_MS);

    // 3) Listen to online players in lobby (bounded limit 30)
    const presenceQuery = query(collection(db, 'lobby_presence'), limit(30));
    this.unsubPresence = onSnapshot(
      presenceQuery,
      (snap) => {
        const now = Date.now();
        const nextMap = new Map<string, OnlinePlayerSummary>();
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const lastMs = typeof d.updatedAtMs === 'number' ? d.updatedAtMs : now;
          if (docSnap.id !== user.uid && now - lastMs > ROOM_PRESENCE_STALE_MS) {
            return;
          }
          nextMap.set(docSnap.id, {
            id: docSnap.id,
            name: typeof d.name === 'string' ? d.name : 'Commander',
            color: typeof d.color === 'string' ? d.color : pickColorForUid(docSnap.id),
            x: typeof d.x === 'number' ? d.x : 0,
            z: typeof d.z === 'number' ? d.z : 0,
            yaw: typeof d.yaw === 'number' ? d.yaw : 0,
            roomCode: typeof d.roomCode === 'string' ? d.roomCode : null,
          });
        });
        this.lobbyPlayers = nextMap;
        this.callbacks.onPlayers?.(Array.from(nextMap.values()));
      },
      (err) => {
        console.warn('Firestore lobby_presence listener error:', err.message);
      },
    );

    // 4) Listen to open multiplayer rooms (bounded limit 25)
    const roomsQuery = query(
      collection(db, 'multiplayer_rooms'),
      where('status', 'in', ['waiting', 'playing']),
      limit(25),
    );
    this.unsubRooms = onSnapshot(
      roomsQuery,
      (snap) => {
        const rooms: OnlineRoomSummary[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as FirestoreRoomDoc;
          const playerIds = Array.isArray(d.playerIds) ? d.playerIds : [];
          if (playerIds.length === 0) return;
          rooms.push(this.toRoomSummary(d));
        });
        this.callbacks.onRooms?.(rooms);
      },
      (err) => {
        console.warn('Firestore multiplayer_rooms listener error:', err.message);
      },
    );

    // 5) Listen to global lobby chat (bounded limit 30)
    const chatQuery = query(collection(db, 'lobby_chat'), orderBy('ts', 'desc'), limit(30));
    this.unsubChat = onSnapshot(
      chatQuery,
      (snap) => {
        const items: ChatMessage[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          items.push({
            id: docSnap.id,
            senderName: typeof d.senderName === 'string' ? d.senderName : 'Commander',
            senderColor: typeof d.senderColor === 'string' ? d.senderColor : '#38bdf8',
            text: typeof d.text === 'string' ? d.text : '',
            ts: typeof d.ts === 'number' ? d.ts : Date.now(),
          });
        });
        items.reverse();
        this.callbacks.onChatHistory?.(items);
      },
      (err) => {
        console.warn('Firestore lobby_chat listener error:', err.message);
      },
    );
  }

  private toRoomSummary(d: FirestoreRoomDoc): OnlineRoomSummary {
    const playerIds = Array.isArray(d.playerIds) ? d.playerIds : [];
    const players = playerIds.map((pid) => {
      const rp = this.roomPlayers.get(pid);
      if (rp && this.currentRoomCode === d.code) {
        return { id: rp.id, name: rp.name, color: rp.color, ready: rp.ready };
      }
      const lp = this.lobbyPlayers.get(pid);
      if (lp) {
        return { id: lp.id, name: lp.name, color: lp.color, ready: true };
      }
      return {
        id: pid,
        name: pid === d.hostId ? d.hostName : `Player ${pid.slice(0, 4).toUpperCase()}`,
        color: pickColorForUid(pid),
        ready: true,
      };
    });

    return {
      code: d.code,
      name: d.name,
      hostId: d.hostId,
      hostName: d.hostName,
      mapId: d.mapId,
      endlessMode: Boolean(d.endlessMode),
      status: d.status === 'playing' ? 'playing' : 'waiting',
      players,
      maxPlayers: typeof d.maxPlayers === 'number' ? d.maxPlayers : 4,
    };
  }

  private async writePresence(x: number, z: number, yaw: number, force = false) {
    if (!this.user) return;
    const now = Date.now();
    if (!force && now - this.lastLobbyMoveAt < LOBBY_MOVE_THROTTLE_MS) return;
    this.lastLobbyMoveAt = now;
    try {
      await setDoc(doc(db, 'lobby_presence', this.user.uid), {
        ownerUid: this.user.uid,
        name: this.playerName,
        color: this.playerColor,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        yaw: Number(yaw.toFixed(2)),
        roomCode: this.currentRoomCode ?? '',
        updatedAtMs: now,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore transient presence write failures
    }
  }

  public sendMove(x: number, z: number, yaw: number) {
    const dx = Math.abs(x - this.lastPos.x);
    const dz = Math.abs(z - this.lastPos.z);
    const dyaw = Math.abs(yaw - this.lastPos.yaw);
    if (dx < 0.12 && dz < 0.12 && dyaw < 0.18) return;
    this.lastPos = { x, z, yaw };

    if (!this.user) return;

    if (this.currentRoomCode) {
      const now = Date.now();
      if (now - this.lastRoomMoveAt < ROOM_MOVE_THROTTLE_MS) return;
      this.lastRoomMoveAt = now;
      void updateDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode, 'players', this.user.uid), {
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        yaw: Number(yaw.toFixed(2)),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    } else {
      void this.writePresence(x, z, yaw, false);
    }
  }

  public async createRoom(roomName: string, mapId: MapConfig['id'], endlessMode = false) {
    if (!this.user) {
      this.callbacks.onRoomError?.('Bạn cần đăng nhập Google trước khi tạo phòng.');
      return;
    }
    const uid = this.user.uid;
    const cleanName = (roomName || `Phòng của ${this.playerName}`).trim().slice(0, 32);
    const effectiveEndless =
      mapId === 'nightmare_realm' ||
      mapId === 'christmas_wonderland' ||
      mapId === 'minecraft_overworld'
        ? false
        : Boolean(endlessMode);

    if (this.currentRoomCode) {
      await this.leaveRoom();
    }

    let createdCode: string | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateRoomCode();
      const roomRef = doc(db, 'multiplayer_rooms', candidate);
      const playerRef = doc(db, 'multiplayer_rooms', candidate, 'players', uid);
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          if (snap.exists() && snap.data()?.status !== 'closed') {
            throw new Error('COLLISION');
          }
          tx.set(roomRef, {
            code: candidate,
            name: cleanName,
            hostId: uid,
            hostName: this.playerName,
            mapId,
            endlessMode: effectiveEndless,
            status: 'waiting',
            maxPlayers: 4,
            playerIds: [uid],
            playerCount: 1,
            wave: 1,
            speedMultiplier: 1,
            baseHp: 100,
            score: 0,
            kills: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.set(playerRef, {
            ownerUid: uid,
            name: this.playerName,
            color: this.playerColor,
            ready: true,
            x: 0,
            z: 0,
            yaw: 0,
            score: 0,
            kills: 0,
            updatedAt: serverTimestamp(),
          });
        });
        createdCode = candidate;
        break;
      } catch (err) {
        if (err instanceof Error && err.message === 'COLLISION') {
          continue;
        }
        this.callbacks.onRoomError?.(
          err instanceof Error ? `Không thể tạo phòng: ${err.message}` : 'Không thể tạo phòng online.',
        );
        return;
      }
    }

    if (!createdCode) {
      this.callbacks.onRoomError?.('Không tạo được mã phòng duy nhất, vui lòng thử lại.');
      return;
    }

    this.attachRoom(createdCode, true);
    void this.writePresence(this.lastPos.x, this.lastPos.z, this.lastPos.yaw, true);
  }

  public async joinRoom(rawCode: string) {
    if (!this.user) {
      this.callbacks.onRoomError?.('Bạn cần đăng nhập Google trước khi vào phòng.');
      return;
    }
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!code) {
      this.callbacks.onRoomError?.('Mã phòng không hợp lệ.');
      return;
    }

    if (this.currentRoomCode === code) return;
    if (this.currentRoomCode) {
      await this.leaveRoom();
    }

    const uid = this.user.uid;
    const roomRef = doc(db, 'multiplayer_rooms', code);
    const playerRef = doc(db, 'multiplayer_rooms', code, 'players', uid);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) {
          throw new Error('Không tìm thấy phòng với mã này.');
        }
        const d = snap.data() as FirestoreRoomDoc;
        if (d.status === 'closed') {
          throw new Error('Phòng này đã đóng.');
        }
        const currentIds = Array.isArray(d.playerIds) ? [...d.playerIds] : [];
        if (!currentIds.includes(uid)) {
          if (currentIds.length >= (d.maxPlayers || 4)) {
            throw new Error('Phòng đã đầy người chơi.');
          }
          currentIds.push(uid);
        }
        tx.update(roomRef, {
          playerIds: currentIds,
          playerCount: currentIds.length,
          updatedAt: serverTimestamp(),
        });
        tx.set(playerRef, {
          ownerUid: uid,
          name: this.playerName,
          color: this.playerColor,
          ready: true,
          x: 0,
          z: 0,
          yaw: 0,
          score: 0,
          kills: 0,
          updatedAt: serverTimestamp(),
        });
      });

      this.attachRoom(code, true);
      void this.writePresence(this.lastPos.x, this.lastPos.z, this.lastPos.yaw, true);
    } catch (err) {
      this.callbacks.onRoomError?.(
        err instanceof Error ? err.message : 'Không thể vào phòng.',
      );
    }
  }

  /** One-click multiplayer: join an open waiting room automatically, or create one if none exist. */
  public async quickMatch(mapId: MapConfig['id'], endlessMode = false) {
    if (!this.user) {
      this.callbacks.onRoomError?.('Bạn cần đăng nhập Google trước khi chơi online.');
      return;
    }
    const uid = this.user.uid;
    try {
      const q = query(
        collection(db, 'multiplayer_rooms'),
        where('status', '==', 'waiting'),
        limit(20),
      );
      const snap = await getDocs(q);
      const candidates: FirestoreRoomDoc[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as FirestoreRoomDoc;
        const ids = Array.isArray(d.playerIds) ? d.playerIds : [];
        if (ids.length > 0 && ids.length < (d.maxPlayers || 4) && !ids.includes(uid)) {
          candidates.push(d);
        }
      });
      // Prefer rooms matching the selected map first
      candidates.sort((a, b) => Number(b.mapId === mapId) - Number(a.mapId === mapId));

      for (const room of candidates) {
        await this.joinRoom(room.code);
        if (this.currentRoomCode === room.code) {
          return;
        }
      }
      await this.createRoom(`Phòng Nhanh ${this.playerName}`, mapId, endlessMode);
    } catch (err) {
      this.callbacks.onRoomError?.(
        err instanceof Error ? err.message : 'Không thể ghép phòng nhanh.',
      );
    }
  }

  public async leaveRoom() {
    const code = this.currentRoomCode;
    const uid = this.user?.uid;
    this.detachRoomListeners();
    this.currentRoomCode = null;
    this.currentRoomHostId = null;
    this.currentRoomStatus = 'waiting';
    this.callbacks.onRoomLeft?.();

    if (!code || !uid) return;
    void this.writePresence(this.lastPos.x, this.lastPos.z, this.lastPos.yaw, true);

    const roomRef = doc(db, 'multiplayer_rooms', code);
    const playerRef = doc(db, 'multiplayer_rooms', code, 'players', uid);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const d = snap.data() as FirestoreRoomDoc;
        const nextIds = (Array.isArray(d.playerIds) ? d.playerIds : []).filter((id) => id !== uid);
        if (nextIds.length === 0) {
          tx.update(roomRef, {
            playerIds: [],
            playerCount: 0,
            status: 'closed',
            updatedAt: serverTimestamp(),
          });
        } else {
          const nextHost = d.hostId === uid ? nextIds[0] : d.hostId;
          tx.update(roomRef, {
            playerIds: nextIds,
            playerCount: nextIds.length,
            hostId: nextHost,
            hostName: nextHost === d.hostId ? d.hostName : this.lobbyPlayers.get(nextHost)?.name || 'Commander',
            updatedAt: serverTimestamp(),
          });
        }
        tx.delete(playerRef);
      });
    } catch {
      // Ignore cleanup errors on exit
    }
  }

  public async startRoomMatch() {
    const code = this.currentRoomCode;
    const uid = this.user?.uid;
    if (!code || !uid) return;

    const roomRef = doc(db, 'multiplayer_rooms', code);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) throw new Error('Phòng không còn tồn tại.');
        const d = snap.data() as FirestoreRoomDoc;
        if (d.hostId !== uid) {
          throw new Error('Chỉ chủ phòng mới có thể bắt đầu trận đấu.');
        }
        if (d.status !== 'waiting') return;
        tx.update(roomRef, {
          status: 'playing',
          wave: 1,
          updatedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      this.callbacks.onRoomError?.(
        err instanceof Error ? err.message : 'Không thể bắt đầu trận đấu.',
      );
    }
  }

  private attachRoom(code: string, emitInitialJoined: boolean) {
    this.detachRoomListeners();
    this.currentRoomCode = code;
    this.unitSnapshots.clear();
    this.roomPlayers.clear();
    this.seenEventIds.clear();
    this.initialEventsLoaded = false;

    let initialEmitDone = !emitInitialJoined;

    // 1) Room state doc
    this.unsubRoomDoc = onSnapshot(
      doc(db, 'multiplayer_rooms', code),
      (snap) => {
        if (!snap.exists()) {
          this.detachRoomListeners();
          this.currentRoomCode = null;
          this.callbacks.onRoomLeft?.();
          return;
        }
        const d = snap.data() as FirestoreRoomDoc;
        if (d.status === 'closed') {
          this.detachRoomListeners();
          this.currentRoomCode = null;
          this.callbacks.onRoomLeft?.();
          return;
        }

        const prevStatus = this.currentRoomStatus;
        this.currentRoomStatus = d.status;
        this.currentRoomHostId = d.hostId;
        const summary = this.toRoomSummary(d);

        if (!initialEmitDone) {
          initialEmitDone = true;
          this.lastSpeedMultiplier = d.speedMultiplier || 1;
          this.callbacks.onRoomJoined?.(
            summary,
            Array.from(this.unitSnapshots.values()),
            d.wave || 1,
            d.speedMultiplier || 1,
          );
        } else {
          this.callbacks.onRoomUpdate?.(summary);
          if (prevStatus === 'waiting' && d.status === 'playing') {
            this.callbacks.onMatchStarted?.(summary, d.mapId, Boolean(d.endlessMode));
          }
        }

        if (
          typeof d.speedMultiplier === 'number' &&
          d.status === 'playing' &&
          d.speedMultiplier !== this.lastSpeedMultiplier
        ) {
          this.lastSpeedMultiplier = d.speedMultiplier;
          this.callbacks.onSpeedChanged?.(d.speedMultiplier);
        }
        if (this.user && d.hostId !== this.user.uid && d.status === 'playing') {
          this.callbacks.onSyncStats?.({
            wave: d.wave || 1,
            baseHp: typeof d.baseHp === 'number' ? d.baseHp : 100,
            score: typeof d.score === 'number' ? d.score : 0,
            kills: typeof d.kills === 'number' ? d.kills : 0,
          });
        }
      },
      (err) => {
        console.warn('Firestore room doc error:', err.message);
      },
    );

    // 2) Room players subcollection
    this.unsubRoomPlayers = onSnapshot(
      collection(db, 'multiplayer_rooms', code, 'players'),
      (snap) => {
        snap.docChanges().forEach((change) => {
          const d = change.doc.data();
          const pid = change.doc.id;
          if (change.type === 'removed') {
            this.roomPlayers.delete(pid);
          } else {
            const pData = {
              id: pid,
              name: typeof d.name === 'string' ? d.name : 'Commander',
              color: typeof d.color === 'string' ? d.color : pickColorForUid(pid),
              ready: d.ready !== false,
              x: typeof d.x === 'number' ? d.x : 0,
              z: typeof d.z === 'number' ? d.z : 0,
              yaw: typeof d.yaw === 'number' ? d.yaw : 0,
            };
            this.roomPlayers.set(pid, pData);
            if (this.user && pid !== this.user.uid) {
              this.callbacks.onPlayerMoved?.(pid, pData.x, pData.z, pData.yaw, code);
            }
          }
        });
      },
      () => {},
    );

    // 3) Room units subcollection (real-time unit sync)
    this.unsubRoomUnits = onSnapshot(
      collection(db, 'multiplayer_rooms', code, 'units'),
      (snap) => {
        snap.docChanges().forEach((change) => {
          const uid = change.doc.id;
          if (change.type === 'removed') {
            const existed = this.unitSnapshots.delete(uid);
            if (existed) {
              this.callbacks.onUnitSold?.(uid);
            }
            return;
          }
          const d = change.doc.data();
          const unit: RemoteUnitData = {
            uid,
            unitId: d.unitId as UnitId,
            ownerId: String(d.ownerId || ''),
            ownerName: String(d.ownerName || 'Teammate'),
            x: typeof d.x === 'number' ? d.x : 0,
            z: typeof d.z === 'number' ? d.z : 0,
            level: typeof d.level === 'number' ? d.level : 1,
            totalInvested: typeof d.totalInvested === 'number' ? d.totalInvested : 0,
            targetMode: (d.targetMode === 'strongest' || d.targetMode === 'closest'
              ? d.targetMode
              : 'first') as TargetMode,
            attackCooldownSec:
              typeof d.attackCooldownSec === 'number' && d.attackCooldownSec > 0
                ? d.attackCooldownSec
                : null,
          };
          const prev = this.unitSnapshots.get(uid);
          this.unitSnapshots.set(uid, unit);

          // Do not echo own brand-new actions unnecessarily; ThreeEngine handles duplicates safely
          const isOwnAction = this.user && unit.ownerId === this.user.uid;
          if (change.type === 'added') {
            if (!isOwnAction || initialEmitDone) {
              this.callbacks.onUnitPlaced?.(unit);
            }
          } else if (change.type === 'modified') {
            if (!prev || prev.level !== unit.level || prev.totalInvested !== unit.totalInvested) {
              this.callbacks.onUnitUpgraded?.(uid, unit.level, unit.totalInvested);
            }
            if (!prev || prev.targetMode !== unit.targetMode) {
              this.callbacks.onUnitTargeted?.(uid, unit.targetMode);
            }
          }
        });
      },
      () => {},
    );

    // 4) Room events subcollection (wave starts, skills, commander pulse, room chat)
    const eventsQuery = query(
      collection(db, 'multiplayer_rooms', code, 'events'),
      orderBy('ts', 'desc'),
      limit(25),
    );
    this.unsubRoomEvents = onSnapshot(
      eventsQuery,
      (snap) => {
        if (!this.initialEventsLoaded) {
          snap.forEach((docSnap) => this.seenEventIds.add(docSnap.id));
          this.initialEventsLoaded = true;
          return;
        }
        snap.docChanges().forEach((change) => {
          if (change.type !== 'added') return;
          const eid = change.doc.id;
          if (this.seenEventIds.has(eid)) return;
          this.seenEventIds.add(eid);
          const d = change.doc.data();
          const senderId = String(d.senderId || '');
          const isSelf = this.user && senderId === this.user.uid;

          if (d.type === 'wave_start' && !isSelf) {
            this.callbacks.onWaveStarted?.(
              typeof d.wave === 'number' ? d.wave : 1,
              String(d.senderName || 'Teammate'),
            );
          } else if (d.type === 'unit_skill' && !isSelf) {
            this.callbacks.onUnitSkill?.(
              String(d.unitUid || ''),
              typeof d.targetX === 'number' ? d.targetX : 0,
              typeof d.targetZ === 'number' ? d.targetZ : 0,
              typeof d.skillIndex === 'number' ? d.skillIndex : 0,
            );
          } else if (d.type === 'commander_pulse' && !isSelf) {
            this.callbacks.onCommanderPulse?.(
              senderId,
              typeof d.targetX === 'number' ? d.targetX : 0,
              typeof d.targetZ === 'number' ? d.targetZ : 0,
            );
          } else if (d.type === 'chat') {
            this.callbacks.onChatMessage?.({
              id: eid,
              senderName: String(d.senderName || 'Commander'),
              senderColor: String(d.senderColor || '#38bdf8'),
              text: String(d.text || ''),
              ts: typeof d.ts === 'number' ? d.ts : Date.now(),
            });
          }
        });
      },
      () => {},
    );
  }

  public async sendUnitPlace(unit: {
    uid: string;
    unitId: UnitId;
    x: number;
    z: number;
    level?: number;
    totalInvested: number;
    attackCooldownSec?: number | null;
  }) {
    if (!this.currentRoomCode || !this.user) return;
    const safeUid = sanitizeId(unit.uid);
    try {
      await setDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode, 'units', safeUid), {
        uid: safeUid,
        unitId: unit.unitId,
        ownerId: this.user.uid,
        ownerName: this.playerName,
        x: Number(unit.x.toFixed(2)),
        z: Number(unit.z.toFixed(2)),
        level: Math.max(1, Math.floor(unit.level || 1)),
        totalInvested: Math.max(0, Math.floor(unit.totalInvested)),
        targetMode: 'first',
        attackCooldownSec:
          typeof unit.attackCooldownSec === 'number' && unit.attackCooldownSec > 0
            ? unit.attackCooldownSec
            : 0,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore transient errors
    }
  }

  public async sendUnitUpgrade(uid: string, level: number, totalInvested: number) {
    if (!this.currentRoomCode || !this.user) return;
    const ref = doc(db, 'multiplayer_rooms', this.currentRoomCode, 'units', sanitizeId(uid));
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const prev = snap.data();
        const nextLevel = Math.max(Number(prev.level || 1), Math.floor(level));
        const nextInvested = Math.max(Number(prev.totalInvested || 0), Math.floor(totalInvested));
        tx.update(ref, {
          level: nextLevel,
          totalInvested: nextInvested,
          updatedAt: serverTimestamp(),
        });
      });
    } catch {
      // ignore conflict / deleted unit
    }
  }

  public async sendUnitTarget(uid: string, targetMode: TargetMode) {
    if (!this.currentRoomCode || !this.user) return;
    const ref = doc(db, 'multiplayer_rooms', this.currentRoomCode, 'units', sanitizeId(uid));
    try {
      await updateDoc(ref, {
        targetMode,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore deleted unit
    }
  }

  public async sendUnitSell(uid: string) {
    if (!this.currentRoomCode || !this.user) return;
    try {
      await deleteDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode, 'units', sanitizeId(uid)));
    } catch {
      // ignore already deleted
    }
  }

  public async sendWaveStart(wave: number) {
    if (!this.currentRoomCode || !this.user) return;
    const code = this.currentRoomCode;
    const roomRef = doc(db, 'multiplayer_rooms', code);
    try {
      let advanced = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const curWave = Number(snap.data().wave || 0);
        if (wave > curWave || curWave <= 1) {
          tx.update(roomRef, { wave: Math.max(1, Math.floor(wave)), updatedAt: serverTimestamp() });
          advanced = true;
        }
      });
      if (advanced) {
        await this.pushRoomEvent('wave_start', { wave: Math.max(1, Math.floor(wave)) });
      }
    } catch {
      // ignore
    }
  }

  public async sendSpeedToggle(speedMultiplier: SpeedMultiplier) {
    if (!this.currentRoomCode || !this.user) return;
    try {
      await updateDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode), {
        speedMultiplier,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  public async sendUnitSkill(uid: string, targetX: number, targetZ: number, skillIndex = 0) {
    if (!this.currentRoomCode || !this.user) return;
    await this.pushRoomEvent('unit_skill', {
      unitUid: sanitizeId(uid),
      targetX: Number(targetX.toFixed(2)),
      targetZ: Number(targetZ.toFixed(2)),
      skillIndex: Math.max(0, Math.floor(skillIndex)),
    });
  }

  public async sendPulse() {
    if (!this.currentRoomCode || !this.user) return;
    await this.pushRoomEvent('commander_pulse', {
      targetX: Number(this.lastPos.x.toFixed(2)),
      targetZ: Number(this.lastPos.z.toFixed(2)),
    });
  }

  public async syncMatchStats(stats: { wave: number; baseHp: number; score: number; kills: number }) {
    if (!this.currentRoomCode || !this.user) return;
    if (this.currentRoomHostId && this.currentRoomHostId !== this.user.uid) return;
    const now = Date.now();
    if (now - this.lastStatsSyncAt < MATCH_STATE_THROTTLE_MS) return;
    this.lastStatsSyncAt = now;
    try {
      await updateDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode), {
        wave: Math.max(1, Math.floor(stats.wave)),
        baseHp: Math.max(0, Math.floor(stats.baseHp)),
        score: Math.max(0, Math.floor(stats.score)),
        kills: Math.max(0, Math.floor(stats.kills)),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  public async sendChat(text: string) {
    const clean = text.trim().slice(0, 180);
    if (!clean || !this.user) return;
    if (this.currentRoomCode) {
      await this.pushRoomEvent('chat', { text: clean });
      return;
    }
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'lobby_chat', msgId), {
        msgId,
        senderId: this.user.uid,
        senderName: this.playerName,
        senderColor: this.playerColor,
        text: clean,
        ts: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  private async pushRoomEvent(
    type: 'wave_start' | 'unit_skill' | 'commander_pulse' | 'chat',
    extra: {
      wave?: number;
      unitUid?: string;
      targetX?: number;
      targetZ?: number;
      skillIndex?: number;
      text?: string;
    },
  ) {
    if (!this.currentRoomCode || !this.user) return;
    const eventId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.seenEventIds.add(eventId);
    try {
      await setDoc(doc(db, 'multiplayer_rooms', this.currentRoomCode, 'events', eventId), {
        eventId,
        type,
        senderId: this.user.uid,
        senderName: this.playerName,
        senderColor: this.playerColor,
        wave: extra.wave ?? 0,
        unitUid: extra.unitUid ?? '',
        targetX: extra.targetX ?? 0,
        targetZ: extra.targetZ ?? 0,
        skillIndex: extra.skillIndex ?? 0,
        text: extra.text ?? '',
        ts: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  public async checkRoomExists(rawCode: string): Promise<boolean> {
    const code = rawCode.trim().toUpperCase();
    if (!code) return false;
    const snap = await getDoc(doc(db, 'multiplayer_rooms', code));
    return snap.exists() && snap.data()?.status !== 'closed';
  }

  private detachRoomListeners() {
    this.unsubRoomDoc?.();
    this.unsubRoomPlayers?.();
    this.unsubRoomUnits?.();
    this.unsubRoomEvents?.();
    this.unsubRoomDoc = null;
    this.unsubRoomPlayers = null;
    this.unsubRoomUnits = null;
    this.unsubRoomEvents = null;
    this.roomPlayers.clear();
    this.unitSnapshots.clear();
    this.seenEventIds.clear();
    this.initialEventsLoaded = false;
  }

  private stopListeners() {
    this.detachRoomListeners();
    this.unsubPresence?.();
    this.unsubRooms?.();
    this.unsubChat?.();
    this.unsubPresence = null;
    this.unsubRooms = null;
    this.unsubChat = null;
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  public dispose() {
    this.disposed = true;
    const uid = this.user?.uid;
    if (this.currentRoomCode) {
      void this.leaveRoom();
    }
    this.stopListeners();
    this.connected = false;
    this.callbacks.onStatus?.(false);
    if (uid) {
      void deleteDoc(doc(db, 'lobby_presence', uid)).catch(() => {});
    }
  }
}

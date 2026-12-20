import crypto from 'crypto';
import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { getUnitMaxLevel } from './src/game/catalog';
import { GlobalAnnouncementTheme, MailUnitAttachment, MapConfig, SpeedMultiplier, SpellId, UnitId } from './src/game/types';
import { verifyFirebaseIdToken } from './server/firebaseAuth';
import { TradeError, TradeStore, TradeStoreEvent } from './server/tradeStore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const PLAYER_COLORS = ['#38bdf8', '#22c55e', '#f59e0b', '#ec4899', '#a855f7', '#2dd4bf'];
const DEFAULT_ADMIN_EMAILS = ['truongsinhdieudeccvcpro5@gmail.com', 'emzailongdieuhai@gmail.com'];
const ADMIN_EMAIL_SET = new Set(
  [
    ...DEFAULT_ADMIN_EMAILS,
    ...String(process.env.ADMIN_GOOGLE_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ].map((e) => e.toLowerCase()),
);

function isVerifiedAdminEmail(email?: string, emailVerified?: boolean): boolean {
  return Boolean(emailVerified && email && ADMIN_EMAIL_SET.has(email.trim().toLowerCase()));
}

interface ClientSession {
  id: string;
  sessionToken: string;
  email: string;
  emailVerified: boolean;
  name: string;
  color: string;
  ip: string;
  device: string;
  x: number;
  z: number;
  yaw: number;
  roomCode: string | null;
  ws: WebSocket;
}

interface RoomUnit {
  uid: string;
  unitId: string;
  ownerId: string;
  ownerName: string;
  x: number;
  z: number;
  level: number;
  totalInvested: number;
  targetMode: 'first' | 'strongest' | 'closest';
  attackCooldownSec?: number | null;
}

interface RoomState {
  code: string;
  name: string;
  hostId: string;
  mapId: MapConfig['id'];
  endlessMode: boolean;
  status: 'waiting' | 'playing';
  maxPlayers: number;
  playerIds: string[];
  units: Map<string, RoomUnit>;
  wave: number;
  speedMultiplier: SpeedMultiplier;
}

interface ChatMsg {
  id: string;
  senderName: string;
  senderColor: string;
  text: string;
  ts: number;
}

interface AuthedRequest extends Request {
  playerId?: string;
}

const clients = new Map<string, ClientSession>();
const tokenToPlayerId = new Map<string, string>();
const rooms = new Map<string, RoomState>();
const chatHistory: ChatMsg[] = [];
let nextIdSeq = 1;

function sendJson(ws: WebSocket, data: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function sendToPlayers(playerIds: string[] | 'ALL', data: unknown) {
  const payload = JSON.stringify(data);
  if (playerIds === 'ALL') {
    for (const c of clients.values()) {
      if (c.ws.readyState === WebSocket.OPEN) {
        c.ws.send(payload);
      }
    }
    return;
  }
  for (const pid of playerIds) {
    const c = clients.get(pid);
    if (c && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

const tradeStore = new TradeStore((events: TradeStoreEvent[]) => {
  for (const item of events) {
    sendToPlayers(item.targetPlayerIds, item.event);
  }
});

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function broadcastAll(data: unknown, excludeId?: string) {
  const payload = JSON.stringify(data);
  for (const [id, c] of clients) {
    if (id !== excludeId && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function broadcastRoom(room: RoomState, data: unknown, excludeId?: string) {
  const payload = JSON.stringify(data);
  for (const pid of room.playerIds) {
    if (pid === excludeId) continue;
    const c = clients.get(pid);
    if (c && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function serializeRoom(room: RoomState) {
  const host = clients.get(room.hostId);
  return {
    code: room.code,
    name: room.name,
    hostId: room.hostId,
    hostName: host?.name || 'Chỉ Huy',
    mapId: room.mapId,
    endlessMode: room.endlessMode,
    status: room.status,
    maxPlayers: room.maxPlayers,
    players: room.playerIds
      .map((pid) => clients.get(pid))
      .filter((c): c is ClientSession => Boolean(c))
      .map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        ready: true,
      })),
  };
}

function serializeAllPlayers() {
  return Array.from(clients.values()).map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color,
    x: c.x,
    z: c.z,
    yaw: c.yaw,
    roomCode: c.roomCode,
  }));
}

function serializeAllRooms() {
  return Array.from(rooms.values()).map(serializeRoom);
}

function leaveCurrentRoom(client: ClientSession) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  room.playerIds = room.playerIds.filter((pid) => pid !== client.id);
  if (room.playerIds.length === 0) {
    rooms.delete(room.code);
  } else {
    if (room.hostId === client.id) {
      room.hostId = room.playerIds[0];
    }
    broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
  }
  broadcastAll({ type: 'rooms:list', rooms: serializeAllRooms() });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const playerId = token ? tokenToPlayerId.get(token) : undefined;
  if (!playerId) {
    res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã ngắt kết nối.' });
    return;
  }
  const banCheck = tradeStore.isPlayerOrIpBanned(playerId, req.ip);
  if (banCheck.banned) {
    res.status(403).json({ error: banCheck.reason || 'Tài khoản đã bị khóa.' });
    return;
  }
  req.playerId = playerId;
  next();
}

function requireAdminSession(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const pid = req.playerId!;
    const clientSess = clients.get(pid);
    if (!clientSess || !isVerifiedAdminEmail(clientSess.email, clientSess.emailVerified)) {
      res.status(403).json({
        error: 'Chỉ tài khoản email Admin được phép truy cập Admin Panel.',
        code: 'ADMIN_FORBIDDEN',
      });
      return;
    }
    const adminToken = String(req.headers['x-admin-token'] || '').trim();
    if (!adminToken) {
      res.status(403).json({ error: 'Yêu cầu quyền Admin.', code: 'ADMIN_FORBIDDEN' });
      return;
    }
    tradeStore.verifyAdminToken(pid, adminToken);
    next();
  } catch (err) {
    handleApiError(res, err);
  }
}

function handleApiError(res: Response, err: unknown) {
  if (err instanceof TradeError) {
    res.status(err.statusCode).json({ error: err.message, code: err.code });
    return;
  }
  const message = err instanceof Error ? err.message : 'Lỗi máy chủ nội bộ.';
  res.status(500).json({ error: message, code: 'INTERNAL_ERROR' });
}

function parseMapId(raw: unknown): MapConfig['id'] {
  if (raw === 'christmas_wonderland') return 'nightmare_realm';
  if (
    raw === 'reactor_yard' ||
    raw === 'hell_abyss' ||
    raw === 'nightmare_realm' ||
    raw === 'minecraft_overworld'
  ) {
    return raw;
  }
  return 'city_avenue';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, players: clients.size, rooms: rooms.size });
  });

  // --- Wallet, Inventory & Gameplay Progression APIs ---

  app.get('/api/wallet', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    res.json({
      wallet: tradeStore.getWallet(pid),
      inventory: tradeStore.getPlayerInventory(pid),
      totalUnits: tradeStore.getPlayerUnitCount(pid),
    });
  });

  app.get('/api/inventory', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const limit = Number(req.query.limit || 200);
    res.json({
      inventory: tradeStore.getPlayerInventory(pid, limit),
      totalUnits: tradeStore.getPlayerUnitCount(pid),
    });
  });

  app.post('/api/player/hydrate', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const result = await tradeStore.hydratePlayerFromCloudSave(pid, req.body || {});
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gameplay/sync-units', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const ownedUnits = (req.body?.ownedUnits || {}) as Record<string, number>;
      const inventory = await tradeStore.syncInitialUnitsFromClient(pid, ownedUnits);
      res.json({ inventory, wallet: tradeStore.getWallet(pid) });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Server-authoritative Coin Random roll (replaces untrusted client gacha math)
  app.post('/api/coins/random', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const count = req.body?.count === 5 ? 5 : 1;
      const idempotencyKey = String(req.body?.idempotencyKey || '');
      const result = await tradeStore.rollCoinsRandom(pid, count, idempotencyKey);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Server-authoritative Gem Random roll (Dj Tv Man 0.1%)
  app.post('/api/gems/random', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const count = req.body?.count === 5 ? 5 : 1;
      const idempotencyKey = String(req.body?.idempotencyKey || '');
      const result = await tradeStore.rollGemsRandom(pid, count, idempotencyKey);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gameplay/gacha-grant', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const unitIds = Array.isArray(req.body?.unitIds) ? (req.body.unitIds as UnitId[]).slice(0, 5) : [];
      const created = await tradeStore.grantGachaUnits(pid, unitIds);
      res.json({ created, inventory: tradeStore.getPlayerInventory(pid) });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gameplay/match-start', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const mapId = parseMapId(req.body?.mapId);
    const endlessMode = Boolean(req.body?.endlessMode);
    const matchToken = tradeStore.startMatchTicket(pid, mapId, endlessMode);
    res.json({ matchToken, mapId, endlessMode });
  });

  app.post('/api/gameplay/wave-checkpoint', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const matchToken = String(req.body?.matchToken || '');
      const waveReached = Number(req.body?.waveReached || 0);
      const waveCoins = Number(req.body?.waveCoins || 0);
      const endlessMode = Boolean(req.body?.endlessMode);
      const result = await tradeStore.reportWaveCheckpoint(
        pid,
        matchToken,
        waveReached,
        waveCoins,
        endlessMode,
      );
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gameplay/match-complete', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const matchToken = String(req.body?.matchToken || '');
      const won = Boolean(req.body?.won);
      const waveReached = Number(req.body?.waveReached || 0);
      const unbankedCoins = Number(req.body?.unbankedCoins || 0);
      const result = await tradeStore.completeMatchTicket(
        pid,
        matchToken,
        won,
        waveReached,
        unbankedCoins,
      );
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/world/status', requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json({
      weather: tradeStore.getActiveWeather(),
      announcement: tradeStore.getActiveAnnouncement(),
    });
  });

  app.post('/api/gameplay/weather-boss-kill', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const result = await tradeStore.claimWeatherBossReward(
        req.playerId!,
        String(req.body?.weatherEventId || ''),
      );
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/spells/buy', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const spellId = String(req.body?.spellId || '') as SpellId;
      const wallet = await tradeStore.buySpell(pid, spellId);
      res.json({ wallet });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/spells/consume', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const spellId = String(req.body?.spellId || '') as SpellId;
      const wallet = await tradeStore.consumeSpell(pid, spellId);
      res.json({ wallet });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // --- Unit Catalog, Per-Player Index (#001...), Gems Wallet & Audit Logs APIs ---

  app.get('/api/units/catalog', requireAuth, (req: AuthedRequest, res: Response) => {
    const units = tradeStore.queryCatalog({
      rarity: typeof req.query.rarity === 'string' ? req.query.rarity : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      eventTag: typeof req.query.event_tag === 'string' ? req.query.event_tag : undefined,
      metaTier: typeof req.query.meta_tier === 'string' ? req.query.meta_tier : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    res.json({ total: units.length, units });
  });

  app.get('/api/units/inventory', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const levelRaw = req.query.level ? Number(req.query.level) : undefined;
    const sortByRaw = String(req.query.sort_by || 'index');
    const sortBy =
      sortByRaw === 'rarity' || sortByRaw === 'level' || sortByRaw === 'value' ? sortByRaw : 'index';
    const sortDir = req.query.sort_dir === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Math.floor(Number(req.query.page || 1)));
    const limit = Math.min(200, Math.max(1, Math.floor(Number(req.query.limit || 120))));

    const all = tradeStore.queryPlayerUnits(pid, {
      index: typeof req.query.index === 'string' ? req.query.index : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      rarity: typeof req.query.rarity === 'string' ? req.query.rarity : undefined,
      level: Number.isFinite(levelRaw) ? levelRaw : undefined,
      eventTag: typeof req.query.event_tag === 'string' ? req.query.event_tag : undefined,
      metaTier: typeof req.query.meta_tier === 'string' ? req.query.meta_tier : undefined,
      sortBy,
      sortDir,
    });
    const total = all.length;
    const start = (page - 1) * limit;
    const items = all.slice(start, start + limit);
    res.json({ total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), items });
  });

  app.post('/api/units/recruit', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const unitId = String(req.body?.unitId || '') as UnitId;
      const result = await tradeStore.recruitCatalogUnit(pid, unitId);
      res.status(201).json({
        ...result,
        inventory: tradeStore.getPlayerInventory(pid),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/units/:instanceId/upgrade', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const result = await tradeStore.upgradePlayerUnit(pid, req.params.instanceId);
      res.json({
        ...result,
        inventory: tradeStore.getPlayerInventory(pid),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/gems/wallet', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    res.json({ wallet: tradeStore.getWallet(pid) });
  });

  app.post('/api/gems/daily-checkin', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const result = await tradeStore.claimDailyCheckin(pid);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gems/debit', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const amount = req.body?.amount;
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'Chi tiêu Gems';
      const wallet = await tradeStore.debitGems(pid, amount, reason);
      res.json({ wallet });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/logs', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const catRaw = String(req.query.category || 'ALL').toUpperCase();
      const category =
        catRaw === 'UNIT' ||
        catRaw === 'GEMS' ||
        catRaw === 'COINS' ||
        catRaw === 'CANDY' ||
        catRaw === 'ADMIN' ||
        catRaw === 'MAIL'
          ? catRaw
          : 'ALL';
      const from = req.query.from ? Number(req.query.from) : undefined;
      const to = req.query.to ? Number(req.query.to) : undefined;

      const data = tradeStore.getAuditLogs(pid, {
        page: Number(req.query.page || 1),
        limit: Number(req.query.limit || 10),
        category,
        action: typeof req.query.action === 'string' ? req.query.action : undefined,
        eventTag: typeof req.query.event_tag === 'string' ? req.query.event_tag : undefined,
        from: Number.isFinite(from) ? from : undefined,
        to: Number.isFinite(to) ? to : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
      });
      res.json(data);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/logs/:logId', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const record = tradeStore.getAuditLogDetail(pid, req.params.logId);
    if (!record) {
      res.status(404).json({ error: 'Không tìm thấy bản ghi nhật ký.' });
      return;
    }
    res.json({ record });
  });

  // --- Mailbox System APIs ---

  app.get('/api/mailbox', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);
    res.json(tradeStore.getMailbox(pid, page, limit));
  });

  app.post('/api/mailbox/claim-all', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const result = await tradeStore.claimAllMails(pid);
      res.json({
        ...result,
        inventory: tradeStore.getPlayerInventory(pid),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/mailbox/:mailId/read', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const mail = tradeStore.markMailRead(req.playerId!, req.params.mailId);
      res.json({ mail });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/mailbox/:mailId/claim', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const result = await tradeStore.claimMail(pid, req.params.mailId);
      res.json({
        ...result,
        inventory: tradeStore.getPlayerInventory(pid),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // --- Global Endless Leaderboard API ---

  app.get('/api/leaderboard', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const seasonId = typeof req.query.season === 'string' ? req.query.season : undefined;
      const limit = Number(req.query.limit || 50);
      res.json(tradeStore.getLeaderboard(pid, { seasonId, limit }));
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/leaderboard/wealth', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const rawCat = String(req.query.category || 'coins').toLowerCase();
      const category = rawCat === 'gems' ? 'gems' : rawCat === 'candy' ? 'candy' : 'coins';
      const limit = Number(req.query.limit || 50);
      res.json(tradeStore.getWealthLeaderboard(pid, category, limit));
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // --- Hidden Admin Panel APIs (Verified by SHA-256 hash + short-lived Admin Token) ---

  app.post('/api/admin/activate', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const clientSess = clients.get(pid);
    if (!clientSess || !isVerifiedAdminEmail(clientSess.email, clientSess.emailVerified)) {
      res.status(403).json({ error: 'Chỉ tài khoản email Admin được phép kích hoạt Admin Panel.' });
      return;
    }
    const cmd = typeof req.body?.command === 'string' ? req.body.command : '';
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const device = String(req.headers['user-agent'] || 'unknown');
    const result = tradeStore.tryUnlockAdmin(pid, cmd, ip, device);
    if (!result.ok) {
      res.status(result.rateLimited ? 429 : 403).json({ error: result.error });
      return;
    }
    res.json({ session: result.session });
  });

  app.get('/api/admin/players', requireAuth, requireAdminSession, (_req: AuthedRequest, res: Response) => {
    const onlineIds = new Set(clients.keys());
    res.json({ players: tradeStore.adminListPlayers(onlineIds) });
  });

  app.get(
    '/api/admin/players/:targetId/inventory',
    requireAuth,
    requireAdminSession,
    (req: AuthedRequest, res: Response) => {
      const targetId = req.params.targetId;
      const page = Math.max(1, Math.floor(Number(req.query.page || 1)));
      const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit || 40))));
      const all = tradeStore.queryPlayerUnits(targetId, {
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        index: typeof req.query.index === 'string' ? req.query.index : undefined,
        sortBy: 'index',
        sortDir: 'desc',
      });
      const total = all.length;
      const start = (page - 1) * limit;
      res.json({
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        items: all.slice(start, start + limit),
      });
    },
  );

  app.get(
    '/api/admin/players/:targetId/logs',
    requireAuth,
    requireAdminSession,
    (req: AuthedRequest, res: Response) => {
      const targetId = req.params.targetId;
      const page = Math.max(1, Math.floor(Number(req.query.page || 1)));
      const limit = Math.min(50, Math.max(1, Math.floor(Number(req.query.limit || 20))));
      const catRaw = String(req.query.category || 'ALL').toUpperCase();
      const category =
        catRaw === 'UNIT' ||
        catRaw === 'GEMS' ||
        catRaw === 'COINS' ||
        catRaw === 'CANDY' ||
        catRaw === 'ADMIN' ||
        catRaw === 'MAIL'
          ? catRaw
          : 'ALL';
      res.json(tradeStore.getAuditLogs(targetId, { page, limit, category }));
    },
  );

  app.post('/api/admin/give-unit', requireAuth, requireAdminSession, async (req: AuthedRequest, res: Response) => {
    try {
      const result = await tradeStore.adminGiveUnits(req.playerId!, {
        targetPlayerId: String(req.body?.targetPlayerId || ''),
        unitId: String(req.body?.unitId || '') as UnitId,
        quantity: Number(req.body?.quantity || 1),
        level: req.body?.level !== undefined ? Number(req.body.level) : 1,
        attackCooldownSec:
          req.body?.attackCooldownSec !== undefined && req.body?.attackCooldownSec !== null && req.body?.attackCooldownSec !== ''
            ? Number(req.body.attackCooldownSec)
            : null,
        reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
      });
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/give-gems', requireAuth, requireAdminSession, async (req: AuthedRequest, res: Response) => {
    try {
      const result = await tradeStore.adminGiveGems(req.playerId!, {
        targetPlayerId: String(req.body?.targetPlayerId || ''),
        amount: Number(req.body?.amount || 0),
        reason: typeof req.body?.reason === 'string' ? req.body.reason : 'Admin điều chỉnh Gems',
      });
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/give-money', requireAuth, requireAdminSession, (req: AuthedRequest, res: Response) => {
    try {
      const result = tradeStore.adminGiveBattleMoney(req.playerId!, {
        targetPlayerId: String(req.body?.targetPlayerId || ''),
        amount: Number(req.body?.amount || 0),
        reason: typeof req.body?.reason === 'string' ? req.body.reason : 'Admin cấp Tiền Trận',
      });
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.delete('/api/admin/units/:instanceId', requireAuth, requireAdminSession, async (req: AuthedRequest, res: Response) => {
    try {
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'Admin thu hồi Unit';
      const result = await tradeStore.adminRevokeUnit(req.playerId!, req.params.instanceId, reason);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/players/:targetId/moderate', requireAuth, requireAdminSession, (req: AuthedRequest, res: Response) => {
    try {
      const actionRaw = String(req.body?.action || 'kick');
      const action = actionRaw === 'ban' ? 'ban' : actionRaw === 'unban' ? 'unban' : 'kick';
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
      const result = tradeStore.adminModeratePlayer(req.playerId!, req.params.targetId, action, reason);
      if (action === 'kick' || action === 'ban') {
        const targetSess = clients.get(result.playerId);
        if (targetSess) {
          leaveCurrentRoom(targetSess);
          tokenToPlayerId.delete(targetSess.sessionToken);
          targetSess.ws.close(1008, reason || action);
        }
      }
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/mail/send', requireAuth, requireAdminSession, (req: AuthedRequest, res: Response) => {
    try {
      const recipientId = req.body?.recipientId === 'ALL' ? 'ALL' : String(req.body?.recipientId || '');
      const units = Array.isArray(req.body?.units) ? (req.body.units as MailUnitAttachment[]) : [];
      const result = tradeStore.sendAdminMail(req.playerId!, {
        recipientId,
        title: String(req.body?.title || ''),
        body: String(req.body?.body || ''),
        gems: Number(req.body?.gems || 0),
        coins: Number(req.body?.coins || 0),
        units,
        expireHours: req.body?.expireHours !== undefined ? Number(req.body.expireHours) : 168,
      });
      res.status(201).json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/leaderboard/reset-season', requireAuth, requireAdminSession, (req: AuthedRequest, res: Response) => {
    try {
      const newSeasonName = typeof req.body?.seasonName === 'string' ? req.body.seasonName : undefined;
      const result = tradeStore.adminResetLeaderboardSeason(req.playerId!, newSeasonName);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/weather', requireAuth, requireAdminSession, (req: AuthedRequest, res: Response) => {
    try {
      const action = String(req.body?.action || 'set');
      if (action === 'clear' || !req.body?.weatherId) {
        tradeStore.adminClearWeather(req.playerId!);
        res.json({ weather: null });
        return;
      }
      const weather = tradeStore.adminSetWeather(req.playerId!, {
        weatherId: String(req.body.weatherId),
        durationMinutes: req.body?.durationMinutes !== undefined ? Number(req.body.durationMinutes) : 15,
        durationSeconds: req.body?.durationSeconds !== undefined ? Number(req.body.durationSeconds) : undefined,
      });
      res.json({ weather });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/admin/announcement', requireAuth, requireAdminSession, (req: AuthedRequest, res: Response) => {
    try {
      const action = String(req.body?.action || 'send');
      if (action === 'clear') {
        tradeStore.adminClearAnnouncement(req.playerId!);
        res.json({ announcement: null });
        return;
      }
      const announcement = tradeStore.adminSendAnnouncement(req.playerId!, {
        title: typeof req.body?.title === 'string' ? req.body.title : undefined,
        message: String(req.body?.message || ''),
        theme: (typeof req.body?.theme === 'string' ? req.body.theme : 'gold') as GlobalAnnouncementTheme,
        durationSeconds: req.body?.durationSeconds !== undefined ? Number(req.body.durationSeconds) : 30,
      });
      res.json({ announcement });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // --- Trade REST APIs ---

  app.post('/api/trades/invite', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const targetQuery = String(req.body?.target || '').trim();
      const online = Array.from(clients.values()).map((c) => ({ id: c.id, name: c.name }));
      const resolved = tradeStore.resolveTargetPlayer(targetQuery, online);
      if (!resolved) {
        res.status(404).json({
          error: `Không tìm thấy người chơi "${targetQuery}" đang online.`,
          code: 'TARGET_NOT_FOUND',
        });
        return;
      }
      const trade = await tradeStore.createInvite(pid, resolved.id);
      res.status(201).json({ trade });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trades/:id/respond', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const accept = Boolean(req.body?.accept);
      const trade = await tradeStore.respondInvite(req.params.id, pid, accept);
      res.json({ trade });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/trades/history', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 8);
      const statusRaw = String(req.query.status || 'ALL').toUpperCase();
      const status =
        statusRaw === 'SUCCESS' ||
        statusRaw === 'CANCELLED' ||
        statusRaw === 'EXPIRED' ||
        statusRaw === 'FAILED'
          ? statusRaw
          : 'ALL';
      const partner = typeof req.query.partner === 'string' ? req.query.partner : undefined;
      const hasGems = req.query.hasGems === 'true' || req.query.hasGems === '1';
      const from = req.query.from ? Number(req.query.from) : undefined;
      const to = req.query.to ? Number(req.query.to) : undefined;

      const data = tradeStore.getHistory(pid, {
        page,
        limit,
        status,
        partner,
        hasGems,
        from: Number.isFinite(from) ? from : undefined,
        to: Number.isFinite(to) ? to : undefined,
      });
      res.json(data);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/trades/history/:tradeId', requireAuth, (req: AuthedRequest, res: Response) => {
    const pid = req.playerId!;
    const record = tradeStore.getHistoryDetail(pid, req.params.tradeId);
    if (!record) {
      res.status(404).json({ error: 'Không tìm thấy bản ghi giao dịch.' });
      return;
    }
    res.json({ record });
  });

  app.get('/api/trades/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const trade = tradeStore.getTradeSnapshot(req.params.id, req.playerId!);
      res.json({ trade });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trades/:id/items', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const action = req.body?.action === 'remove' ? 'remove' : 'add';
      const instanceId = String(req.body?.instanceId || '');
      const trade = await tradeStore.modifyItem(req.params.id, req.playerId!, action, instanceId);
      res.json({
        trade,
        inventory: tradeStore.getPlayerInventory(req.playerId!),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trades/:id/gems', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const result = await tradeStore.setGems(req.params.id, req.playerId!, req.body?.amount);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trades/:id/lock', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const locked = Boolean(req.body?.locked);
      const trade = await tradeStore.setLock(req.params.id, req.playerId!, locked);
      res.json({ trade });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trades/:id/confirm', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const trade = await tradeStore.confirmTrade(req.params.id, req.playerId!);
      res.json({
        trade,
        wallet: tradeStore.getWallet(req.playerId!),
        inventory: tradeStore.getPlayerInventory(req.playerId!),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trades/:id/cancel', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const reason =
        typeof req.body?.reason === 'string' && req.body.reason.trim()
          ? req.body.reason.trim().slice(0, 120)
          : 'Người chơi đã hủy giao dịch.';
      const trade = await tradeStore.cancelTrade(req.params.id, req.playerId!, reason);
      res.json({
        trade,
        wallet: tradeStore.getWallet(req.playerId!),
        inventory: tradeStore.getPlayerInventory(req.playerId!),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // --- Christmas Event APIs ---

  app.get('/christmas/candy/balance', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      res.json(tradeStore.getCandyBalance(req.playerId!));
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/christmas/candy/add', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const requestId = String(req.body?.request_id || req.body?.idempotencyKey || '').trim();
      const matchToken = typeof req.body?.matchToken === 'string' ? req.body.matchToken.trim() : undefined;
      const adminToken = String(req.headers['x-admin-token'] || '').trim();
      const amount = Number(req.body?.amount ?? 0);

      let verifiedAdminId: string | undefined;
      if (adminToken) {
        const clientSess = clients.get(pid);
        if (!clientSess || !isVerifiedAdminEmail(clientSess.email, clientSess.emailVerified)) {
          res.status(403).json({
            error: 'Chỉ tài khoản email Admin được phép sử dụng quyền Admin.',
            code: 'ADMIN_FORBIDDEN',
          });
          return;
        }
        tradeStore.verifyAdminToken(pid, adminToken);
        verifiedAdminId = pid;
      }

      // Prevent untrusted clients from arbitrarily minting positive Candy without matchToken or admin session
      if (!matchToken && !verifiedAdminId && amount > 0) {
        res.status(403).json({
          error: 'Cần matchToken trận Christmas hợp lệ hoặc quyền Admin để cộng Candy.',
          code: 'UNAUTHORIZED_CANDY_CREDIT',
        });
        return;
      }

      const targetId =
        verifiedAdminId && typeof req.body?.targetPlayerId === 'string' && req.body.targetPlayerId.trim()
          ? req.body.targetPlayerId.trim()
          : pid;

      const result = await tradeStore.adjustCandy(targetId, {
        amount,
        source: String(req.body?.source || 'wave_christmas'),
        requestId,
        matchToken,
        won: Boolean(req.body?.won),
        waveReached: Number(req.body?.waveReached || 0),
        adminId: verifiedAdminId,
      });
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/christmas/roll', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const rawCrate = String(req.body?.crateType || 'shadow');
      const crateType =
        rawCrate === 'abyss' || rawCrate === 'krampus' || rawCrate === 'snow' || rawCrate === 'shadow'
          ? rawCrate
          : 'shadow';
      const count = req.body?.count === 5 ? 5 : 1;
      const requestId = String(req.body?.request_id || req.body?.idempotencyKey || '');
      const result = await tradeStore.rollChristmasUnit(pid, crateType, count, requestId);
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/christmas/roll/history', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const limit = Number(req.query.limit || 30);
      res.json({
        items: tradeStore.getChristmasRollHistory(pid, limit),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/christmas/leaderboard', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const limit = Number(req.query.limit || 50);
      res.json({
        entries: tradeStore.getChristmasLeaderboard(limit),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/christmas/pass/claim', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const tier = Number(req.body?.tier || 0);
      const result = await tradeStore.claimChristmasPassTier(pid, tier);
      res.json({
        ...result,
        inventory: tradeStore.getPlayerInventory(pid),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/christmas/shop/buy', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const pid = req.playerId!;
      const unitId = String(req.body?.unitId || '') as UnitId;
      const currency = req.body?.currency === 'gems' ? 'gems' : 'candy';
      const result = await tradeStore.purchaseChristmasShopUnit(pid, unitId, currency);
      res.json({
        ...result,
        inventory: tradeStore.getPlayerInventory(pid),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Periodic timeout sweep for PENDING (30s) and ACTIVE/LOCKED (60s) trades
  setInterval(() => {
    void tradeStore.sweepExpiredTrades();
  }, 4000);

  wss.on('connection', (ws, req) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : '') ||
      req.socket.remoteAddress ||
      'unknown';
    const clientDevice = String(req.headers['user-agent'] || 'unknown').slice(0, 100);

    const ipBan = tradeStore.isPlayerOrIpBanned('', clientIp);
    if (ipBan.banned) {
      sendJson(ws, {
        type: 'player:moderated',
        playerId: '',
        action: 'ban',
        reason: ipBan.reason || 'Địa chỉ mạng này đã bị Admin khóa.',
      });
      ws.close(1008, 'Banned IP');
      return;
    }

    let session: ClientSession | null = null;
    let authenticating = false;

    const authTimeout = setTimeout(() => {
      if (!session && ws.readyState === WebSocket.OPEN) {
        sendJson(ws, { type: 'auth:error', error: 'Hết thời gian xác thực tài khoản Google.' });
        ws.close(1008, 'Auth timeout');
      }
    }, 15000);

    ws.on('message', async (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'player:auth') {
        if (session || authenticating) return;
        authenticating = true;
        try {
          const idToken = typeof msg.idToken === 'string' ? msg.idToken.trim() : '';
          const verified = await verifyFirebaseIdToken(idToken);
          if (ws.readyState !== WebSocket.OPEN) return;

          const uid = verified.uid;
          const uidBan = tradeStore.isPlayerOrIpBanned(uid, clientIp);
          if (uidBan.banned) {
            sendJson(ws, {
              type: 'player:moderated',
              playerId: uid,
              action: 'ban',
              reason: uidBan.reason || 'Tài khoản này đã bị Admin khóa.',
            });
            ws.close(1008, 'Banned account');
            return;
          }

          // Replace stale socket if the same Google account reconnected
          const existingSession = clients.get(uid);
          if (existingSession && existingSession.ws !== ws) {
            leaveCurrentRoom(existingSession);
            tokenToPlayerId.delete(existingSession.sessionToken);
            clients.delete(uid);
            try {
              existingSession.ws.close(4000, 'Session replaced');
            } catch {
              // ignore
            }
          }

          const requestedName = typeof msg.name === 'string' ? msg.name.trim().slice(0, 24) : '';
          const displayName = requestedName || verified.name || `Chỉ Huy #${nextIdSeq + 100}`;
          const sessionToken = crypto.randomBytes(24).toString('hex');
          const color = existingSession?.color || PLAYER_COLORS[nextIdSeq++ % PLAYER_COLORS.length];
          const normalizedEmail = verified.email.trim().toLowerCase();

          const newSession: ClientSession = {
            id: uid,
            sessionToken,
            email: normalizedEmail,
            emailVerified: verified.emailVerified,
            name: displayName,
            color,
            ip: clientIp,
            device: clientDevice,
            x: existingSession?.x ?? (Math.random() - 0.5) * 8,
            z: existingSession?.z ?? 3 + Math.random() * 4,
            yaw: existingSession?.yaw ?? 0,
            roomCode: null,
            ws,
          };
          session = newSession;
          clearTimeout(authTimeout);

          clients.set(uid, newSession);
          tokenToPlayerId.set(sessionToken, uid);

          const wallet = tradeStore.registerPlayer(uid, displayName, clientIp, clientDevice);
          const inventory = tradeStore.getPlayerInventory(uid);
          const mailbox = tradeStore.getMailbox(uid, 1, 1);
          const adminSession = isVerifiedAdminEmail(normalizedEmail, verified.emailVerified)
            ? tradeStore.grantEmailAdminSession(uid, normalizedEmail, clientIp, clientDevice)
            : (() => {
                tradeStore.revokeAdminSessionsForPlayer(uid);
                return null;
              })();

          sendJson(ws, {
            type: 'welcome',
            playerId: uid,
            sessionToken,
            color,
            wallet,
            inventory,
            unreadMailCount: mailbox.unreadCount,
            adminSession,
            activeWeather: tradeStore.getActiveWeather(),
            activeAnnouncement: tradeStore.getActiveAnnouncement(),
            players: serializeAllPlayers(),
            rooms: serializeAllRooms(),
            chatHistory: chatHistory.slice(-20),
          });

          broadcastAll(
            {
              type: 'player:joined',
              player: {
                id: newSession.id,
                name: newSession.name,
                color: newSession.color,
                x: newSession.x,
                z: newSession.z,
                yaw: newSession.yaw,
                roomCode: null,
              },
            },
            uid,
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Xác thực Google thất bại.';
          sendJson(ws, { type: 'auth:error', error: message });
          ws.close(1008, 'Unauthorized');
        } finally {
          authenticating = false;
        }
        return;
      }

      if (!session) return;

      if (type === 'player:hello') {
        const name = typeof msg.name === 'string' ? msg.name.trim().slice(0, 24) : '';
        if (name) {
          session.name = name;
          tradeStore.updatePlayerName(session.id, name);
          broadcastAll({
            type: 'player:updated',
            player: {
              id: session.id,
              name: session.name,
              color: session.color,
              x: session.x,
              z: session.z,
              yaw: session.yaw,
              roomCode: session.roomCode,
            },
          });
        }
      } else if (type === 'player:move') {
        const x = Number(msg.x);
        const z = Number(msg.z);
        const yaw = Number(msg.yaw);
        if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(yaw)) return;
        session.x = Math.max(-35, Math.min(35, x));
        session.z = Math.max(-35, Math.min(35, z));
        session.yaw = yaw;

        if (session.roomCode) {
          const room = rooms.get(session.roomCode);
          if (room && room.status === 'playing') {
            broadcastRoom(
              room,
              { type: 'player:moved', id: session.id, x: session.x, z: session.z, yaw: session.yaw, roomCode: room.code },
              session.id,
            );
            return;
          }
        }
        broadcastAll(
          { type: 'player:moved', id: session.id, x: session.x, z: session.z, yaw: session.yaw, roomCode: session.roomCode },
          session.id,
        );
      } else if (type === 'chat:send') {
        const rawText = typeof msg.text === 'string' ? msg.text.trim() : '';
        if (!rawText) return;

        // Slash commands are NEVER recorded in chatHistory and NEVER broadcast to other players!
        if (rawText.startsWith('/')) {
          if (!isVerifiedAdminEmail(session.email, session.emailVerified)) {
            sendJson(ws, {
              type: 'chat:system_private',
              text: 'Chỉ tài khoản email Admin mới có thể dùng lệnh hệ thống.',
            });
            return;
          }
          const unlockRes = tradeStore.tryUnlockAdmin(
            session.id,
            rawText,
            session.ip,
            session.device,
          );
          if (unlockRes.ok) {
            sendJson(ws, { type: 'admin:unlocked', session: unlockRes.session });
          } else {
            sendJson(ws, {
              type: 'chat:system_private',
              text: unlockRes.error,
            });
          }
          return;
        }

        const text = rawText.slice(0, 120);
        const chatItem: ChatMsg = {
          id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName: session.name,
          senderColor: session.color,
          text,
          ts: Date.now(),
        };
        chatHistory.push(chatItem);
        if (chatHistory.length > 40) chatHistory.shift();
        broadcastAll({ type: 'chat:msg', message: chatItem });
      } else if (type === 'room:create') {
        leaveCurrentRoom(session);
        const mapId = parseMapId(msg.mapId);
        const endlessMode = Boolean(msg.endlessMode);
        const roomName =
          typeof msg.name === 'string' && msg.name.trim().length > 0
            ? msg.name.trim().slice(0, 26)
            : `Phòng của ${session.name}`;
        const code = makeRoomCode();
        const room: RoomState = {
          code,
          name: roomName,
          hostId: session.id,
          mapId,
          endlessMode,
          status: 'waiting',
          maxPlayers: 4,
          playerIds: [session.id],
          units: new Map(),
          wave: 0,
          speedMultiplier: 1,
        };
        rooms.set(code, room);
        session.roomCode = code;

        sendJson(ws, { type: 'room:joined', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: serializeAllRooms() });
      } else if (type === 'room:join') {
        const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', error: 'Không tìm thấy mã phòng này!' });
          return;
        }
        if (room.playerIds.length >= room.maxPlayers) {
          sendJson(ws, { type: 'room:error', error: 'Phòng đã đầy (4/4 người)!' });
          return;
        }
        leaveCurrentRoom(session);
        room.playerIds.push(session.id);
        session.roomCode = code;

        sendJson(ws, {
          type: 'room:joined',
          room: serializeRoom(room),
          units: Array.from(room.units.values()),
          wave: room.wave,
          endlessMode: room.endlessMode,
          speedMultiplier: room.speedMultiplier,
        });
        broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) }, session.id);
        broadcastAll({ type: 'rooms:list', rooms: serializeAllRooms() });
      } else if (type === 'room:leave') {
        leaveCurrentRoom(session);
        sendJson(ws, { type: 'room:left' });
      } else if (type === 'room:start') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room || room.hostId !== session.id) return;
        room.status = 'playing';
        room.units.clear();
        room.wave = 0;
        room.speedMultiplier = 1;
        broadcastRoom(room, {
          type: 'match:started',
          room: serializeRoom(room),
          mapId: room.mapId,
          endlessMode: room.endlessMode,
        });
        broadcastAll({ type: 'rooms:list', rooms: serializeAllRooms() });
      } else if (type === 'match:unit_place') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room || room.status !== 'playing') return;
        const unit = msg.unit as RoomUnit | undefined;
        if (!unit || !unit.uid || room.units.has(unit.uid)) return;
        const maxAllowed = Math.max(100, getUnitMaxLevel(unit.unitId as UnitId));
        const safeUnit: RoomUnit = {
          uid: String(unit.uid),
          unitId: String(unit.unitId),
          ownerId: session.id,
          ownerName: session.name,
          x: Number(unit.x),
          z: Number(unit.z),
          level: Math.max(1, Math.min(maxAllowed, Number(unit.level) || 1)),
          totalInvested: Number(unit.totalInvested) || 100,
          targetMode: 'first',
          attackCooldownSec:
            unit.attackCooldownSec && Number.isFinite(Number(unit.attackCooldownSec))
              ? Number(unit.attackCooldownSec)
              : null,
        };
        room.units.set(safeUnit.uid, safeUnit);
        broadcastRoom(room, { type: 'match:unit_placed', unit: safeUnit }, session.id);
      } else if (type === 'match:unit_upgrade') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room) return;
        const uid = String(msg.uid || '');
        const existing = room.units.get(uid);
        if (!existing) return;
        const unitMax = getUnitMaxLevel(existing.unitId as UnitId);
        if (existing.level >= unitMax) return;
        existing.level = Math.min(unitMax, Number(msg.level) || existing.level + 1);
        existing.totalInvested = Number(msg.totalInvested) || existing.totalInvested;
        broadcastRoom(
          room,
          {
            type: 'match:unit_upgraded',
            uid,
            level: existing.level,
            totalInvested: existing.totalInvested,
          },
          session.id,
        );
      } else if (type === 'match:unit_target') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room) return;
        const uid = String(msg.uid || '');
        const existing = room.units.get(uid);
        if (!existing) return;
        const mode = msg.targetMode;
        if (mode === 'first' || mode === 'strongest' || mode === 'closest') {
          existing.targetMode = mode;
          broadcastRoom(room, { type: 'match:unit_targeted', uid, targetMode: mode }, session.id);
        }
      } else if (type === 'match:unit_sell') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room) return;
        const uid = String(msg.uid || '');
        if (!room.units.has(uid)) return;
        room.units.delete(uid);
        broadcastRoom(room, { type: 'match:unit_sold', uid }, session.id);
      } else if (type === 'match:wave_start') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room) return;
        const waveNumber = Number(msg.wave) || room.wave + 1;
        const maxWave =
          room.mapId === 'minecraft_overworld'
            ? 20
            : room.mapId === 'nightmare_realm' || room.mapId === 'christmas_wonderland'
              ? 50
              : 10;
        if (waveNumber > room.wave && (room.endlessMode || waveNumber <= maxWave)) {
          room.wave = waveNumber;
          broadcastRoom(room, { type: 'match:wave_started', wave: waveNumber, byName: session.name }, session.id);
        }
      } else if (type === 'match:speed_toggle') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room) return;
        const raw = Number(msg.speedMultiplier);
        room.speedMultiplier = raw === 2 || raw === 3 || raw === 4 || raw === 5 ? raw : 1;
        broadcastRoom(room, { type: 'match:speed_changed', speedMultiplier: room.speedMultiplier }, session.id);
      } else if (type === 'match:pulse') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room) return;
        broadcastRoom(room, { type: 'match:commander_pulse', playerId: session.id, x: session.x, z: session.z }, session.id);
      } else if (type === 'match:unit_skill') {
        if (!session.roomCode) return;
        const room = rooms.get(session.roomCode);
        if (!room || room.status !== 'playing') return;
        const uid = String(msg.uid || '');
        const existing = room.units.get(uid);
        if (!existing) return;
        const tx = Number(msg.targetX);
        const tz = Number(msg.targetZ);
        if (!Number.isFinite(tx) || !Number.isFinite(tz)) return;
        const skillIndexRaw = Number(msg.skillIndex);
        const skillIndex =
          Number.isInteger(skillIndexRaw) && skillIndexRaw >= 0 && skillIndexRaw <= 10
            ? skillIndexRaw
            : 0;
        broadcastRoom(
          room,
          {
            type: 'match:unit_skill',
            uid,
            targetX: Math.max(-25, Math.min(25, tx)),
            targetZ: Math.max(-20, Math.min(20, tz)),
            skillIndex,
          },
          session.id,
        );
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (!session) return;
      const current = clients.get(session.id);
      if (current && current.ws === ws) {
        void tradeStore.handlePlayerDisconnect(session.id);
        leaveCurrentRoom(session);
        tokenToPlayerId.delete(session.sessionToken);
        clients.delete(session.id);
        broadcastAll({ type: 'player:left', id: session.id });
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Toilet Defense 3D server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import crypto from 'crypto';
import {
  CHRISTMAS_CRATES,
  CHRISTMAS_PARTIAL_CANDY_PER_WAVE,
  CHRISTMAS_PASS_TIERS,
  CHRISTMAS_SHOP_ITEMS,
  CHRISTMAS_TOTAL_WAVES,
  CHRISTMAS_WIN_CANDY,
  DAILY_CHECKIN_GEMS,
  DAILY_GEMS_CAP,
  GACHA_COST_MULTI,
  GACHA_COST_SINGLE,
  GEM_GACHA_COST_MULTI,
  GEM_GACHA_COST_SINGLE,
  getEndlessMilestoneForWave,
  getUnitMaxLevel,
  getUnitStatsAtLevel,
  getUnitUpgradeGemCost,
  getWeatherDef,
  HELL_MAP_WIN_GEMS,
  MAX_UNIT_LEVEL,
  NIGHTMARE_CRATES,
  NIGHTMARE_PARTIAL_SHARDS_PER_WAVE,
  NIGHTMARE_PASS_TIERS,
  NIGHTMARE_SHOP_ITEMS,
  NIGHTMARE_TOTAL_WAVES,
  NIGHTMARE_WIN_SHARDS,
  RARITY_META,
  rollChristmasCrateUnit,
  rollGachaUnit,
  rollGemRandomUnit,
  rollNightmareCrateUnit,
  SPELLS,
  UNIT_LIST,
  UNITS,
} from '../src/game/catalog';
import {
  ActiveWeatherState,
  AdminPlayerOverview,
  AdminSessionInfo,
  AuditLogCategory,
  AuditLogPage,
  AuditLogRecord,
  CandyLogRecord,
  CandyWalletSnapshot,
  ChristmasCrateType,
  ChristmasLeaderboardEntry,
  ChristmasPassState,
  ChristmasRollRecord,
  ChristmasRollResponse,
  CoinRandomResponse,
  GachaResultItem,
  GemRandomResponse,
  GlobalAnnouncement,
  GlobalAnnouncementTheme,
  InventoryItemRecord,
  LeaderboardEntry,
  LeaderboardResponse,
  MailPage,
  MailRecord,
  MailStatus,
  MailUnitAttachment,
  MapConfig,
  MetaTier,
  Rarity,
  SpellId,
  TradeActionLog,
  TradeHistoryPage,
  TradeHistoryRecord,
  TradeHistoryStatus,
  TradeSessionSnapshot,
  TradeSideState,
  TradeStatus,
  UnitCatalogStatus,
  UnitDef,
  UnitId,
  WalletSnapshot,
  WealthLeaderboardCategory,
  WealthLeaderboardEntry,
  WealthLeaderboardResponse,
  WeatherDef,
  WeatherId,
} from '../src/game/types';

export const TRADE_CONFIG = {
  MAX_GEMS_PER_TRADE: 1_000_000,
  MAX_SLOTS_PER_SIDE: 10,
  INVITE_TIMEOUT_MS: 30_000,
  ACTIVE_TIMEOUT_MS: 60_000,
  TRADE_FEE_RATE: 0.05, // 5% fee on Gems received
} as const;

export const INITIAL_PLAYER_COINS = 500;

// SHA-256 hex digest of the hidden admin chat command (plaintext is never stored in code).
const DEFAULT_ADMIN_SECRET_CMD_HASH =
  '4ea0fa1bdc34c7a047613fc62a881cb6c92b086d54e4f0852fa693438aab8e4c';

export type TradeStoreEvent = {
  targetPlayerIds: string[] | 'ALL';
  event:
    | { type: 'trade:invited'; trade: TradeSessionSnapshot }
    | { type: 'trade:state'; trade: TradeSessionSnapshot }
    | { type: 'trade:closed'; trade: TradeSessionSnapshot; reason: string }
    | { type: 'wallet:updated'; playerId: string; wallet: WalletSnapshot }
    | { type: 'inventory:updated'; playerId: string; totalUnits: number }
    | { type: 'mail:received'; mail: MailRecord }
    | { type: 'leaderboard:updated'; seasonId: string; entries: LeaderboardEntry[] }
    | { type: 'player:moderated'; playerId: string; action: 'kick' | 'ban' | 'unban'; reason: string }
    | { type: 'admin:add_money'; playerId: string; amount: number; reason: string }
    | { type: 'weather:updated'; weather: ActiveWeatherState | null }
    | { type: 'announcement:global'; announcement: GlobalAnnouncement | null };
};

interface InternalWallet {
  playerId: string;
  coins: number;
  candy: number;
  totalCandyEarned: number;
  totalCandySpent: number;
  christmasBestWave: number;
  christmasWins: number;
  christmasUpdatedAt: number;
  christmasPassPoints: number;
  christmasClaimedTiers: Set<number>;
  christmasPurchasedShop: Set<UnitId>;
  gemsAvailable: number;
  gemsFrozen: number;
  dailyEarned: number;
  dailyCap: number;
  dailyCheckinClaimed: boolean;
  nextUnitIndex: number;
  version: number;
  spells: Record<SpellId, number>;
}

interface InternalSide {
  playerId: string;
  playerName: string;
  itemInstanceIds: string[];
  gems: number;
  locked: boolean;
  confirmed: boolean;
}

interface InternalTrade {
  id: string;
  status: TradeStatus;
  sideA: InternalSide;
  sideB: InternalSide;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
  failureReason: string | null;
  logs: TradeActionLog[];
}

interface MatchTicket {
  token: string;
  playerId: string;
  mapId: MapConfig['id'];
  endlessMode: boolean;
  lastRewardedWave: number;
  createdAt: number;
  consumed: boolean;
}

interface InternalAdminSession {
  adminToken: string;
  playerId: string;
  playerName: string;
  role: 'SUPER_ADMIN';
  ip: string;
  device: string;
  activatedAt: number;
  expiresAt: number;
}

interface RateLimitBucket {
  failures: number;
  windowStart: number;
  blockedUntil: number;
}

interface PlayerMeta {
  id: string;
  name: string;
  ip: string;
  device: string;
  role: 'PLAYER' | 'SUPER_ADMIN';
  banned: boolean;
  banReason: string | null;
  bestWave: number;
  bestWaveAt: number;
  joinedAt: number;
}

interface InternalLeaderboardRecord {
  playerId: string;
  playerName: string;
  bestWave: number;
  achievedAt: number;
  mapId: MapConfig['id'];
  seasonId: string;
}

interface BroadcastMailTemplate {
  templateId: string;
  senderName: string;
  title: string;
  body: string;
  gems: number;
  coins: number;
  units: MailUnitAttachment[];
  createdAt: number;
  expireAt: number;
  deliveredTo: Set<string>;
}

interface ArchivedSeason {
  id: string;
  name: string;
  archivedAt: number;
  entries: LeaderboardEntry[];
}

export class TradeError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'TRADE_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function formatUnitIndex(indexNum: number): string {
  return `#${String(indexNum).padStart(3, '0')}`;
}

export function parseUnitIndexQuery(raw: string): number | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export class TradeStore {
  private wallets = new Map<string, InternalWallet>();
  private inventory = new Map<string, InventoryItemRecord>();
  private trades = new Map<string, InternalTrade>();
  private history: TradeHistoryRecord[] = [];
  private auditLogs: AuditLogRecord[] = [];
  private playerNames = new Map<string, string>();
  private playerMeta = new Map<string, PlayerMeta>();
  private bannedIps = new Set<string>();
  private matchTickets = new Map<string, MatchTicket>();
  private syncedUnitsOnce = new Set<string>();
  private hydratedFromCloud = new Set<string>();

  // Coin & Gem Random idempotency caches: `${playerId}:${key}` -> response
  private coinRandomCache = new Map<string, CoinRandomResponse>();
  private gemRandomCache = new Map<string, GemRandomResponse>();

  // Christmas Event storage & idempotency caches
  private candyLogs: CandyLogRecord[] = [];
  private christmasRollHistory: ChristmasRollRecord[] = [];
  private christmasRollCache = new Map<string, ChristmasRollResponse>();
  private candyAdjustCache = new Map<
    string,
    {
      candyWallet: CandyWalletSnapshot;
      wallet: WalletSnapshot;
      amountDelta: number;
      deduplicated: boolean;
    }
  >();

  // Hidden Admin auth & rate limit state
  private adminSessions = new Map<string, InternalAdminSession>();
  private adminRateLimits = new Map<string, RateLimitBucket>();

  // Mailbox storage
  private mails = new Map<string, MailRecord>();
  private broadcastMailTemplates: BroadcastMailTemplate[] = [];

  // Seasonal Leaderboard storage
  private seasonSeq = 1;
  private currentSeasonId = 'season_1';
  private currentSeasonName = 'Mùa 1 — Khởi Nguyên Endless';
  private currentLeaderboard = new Map<string, InternalLeaderboardRecord>();
  private archivedSeasons: ArchivedSeason[] = [];

  // Server-wide Weather & Global Announcement state
  private activeWeather: ActiveWeatherState | null = null;
  private recentBossWeathers = new Map<string, WeatherDef>();
  private weatherBossClaims = new Map<string, Set<string>>();
  private activeAnnouncement: GlobalAnnouncement | null = null;

  // Secondary Anti-Dupe Invariant Caches (cross-checked against primary inventory Map)
  private ownerIndexCache = new Map<string, Set<number>>();
  private itemOwnerCache = new Map<string, string>();

  // Per-player async mutex queue to guarantee ACID isolation & zero race conditions
  private playerLocks = new Map<string, Promise<void>>();

  private emitEvents: (events: TradeStoreEvent[]) => void;

  constructor(onEvents: (events: TradeStoreEvent[]) => void) {
    this.emitEvents = onEvents;
  }

  // --- Concurrency / Row-Level Mutex Locking ---

  private async withPlayerLock<T>(playerId: string, fn: () => T | Promise<T>): Promise<T> {
    return this.withPlayersLock([playerId], fn);
  }

  /**
   * Acquires locks in deterministic lexicographical order (min -> max)
   * to strictly prevent deadlocks when two players mutate shared state concurrently.
   */
  private async withPlayersLock<T>(playerIds: string[], fn: () => T | Promise<T>): Promise<T> {
    const uniqueSorted = Array.from(new Set(playerIds)).sort();
    const releases: (() => void)[] = [];

    for (const pid of uniqueSorted) {
      const prev = this.playerLocks.get(pid) || Promise.resolve();
      let releaseCurrent!: () => void;
      const next = new Promise<void>((resolve) => {
        releaseCurrent = resolve;
      });
      this.playerLocks.set(pid, prev.then(() => next));
      await prev;
      releases.push(releaseCurrent);
    }

    try {
      return await fn();
    } finally {
      for (const release of releases.reverse()) {
        release();
      }
    }
  }

  // --- Audit Log & Anti-Dupe Verification ---

  private pushAuditLog(entry: Omit<AuditLogRecord, 'id' | 'timestamp' | 'playerName'>) {
    const record: AuditLogRecord = {
      id: `log_${crypto.randomBytes(6).toString('hex')}`,
      timestamp: Date.now(),
      playerName: this.playerNames.get(entry.playerId) || entry.playerId,
      ...entry,
    };
    this.auditLogs.unshift(record);
    if (this.auditLogs.length > 2000) {
      this.auditLogs.pop();
    }
  }

  private getOwnerIndexSet(playerId: string): Set<number> {
    let set = this.ownerIndexCache.get(playerId);
    if (!set) {
      set = new Set<number>();
      this.ownerIndexCache.set(playerId, set);
    }
    return set;
  }

  private assertAntiDupeInvariant(playerId: string) {
    const indexSet = this.getOwnerIndexSet(playerId);
    const seenNums = new Set<number>();
    let dbCount = 0;

    for (const item of this.inventory.values()) {
      if (item.ownerId !== playerId) continue;
      dbCount += 1;
      if (seenNums.has(item.unitIndexNum)) {
        throw new TradeError(
          `Phát hiện trùng lặp Index ${item.unitIndex} trong kho ${playerId}!`,
          500,
          'DUPLICATE_INDEX_DETECTED',
        );
      }
      seenNums.add(item.unitIndexNum);
      if (this.itemOwnerCache.get(item.instanceId) !== playerId) {
        throw new TradeError(
          `Sai lệch cache sở hữu vật phẩm ${item.instanceId}.`,
          500,
          'OWNERSHIP_CACHE_MISMATCH',
        );
      }
    }

    if (seenNums.size !== indexSet.size || dbCount !== indexSet.size) {
      throw new TradeError(
        `Phát hiện bất đồng bộ số lượng Unit/Index của ${playerId}.`,
        500,
        'ANTI_DUPE_INVARIANT_FAILED',
      );
    }
    for (const num of seenNums) {
      if (!indexSet.has(num)) {
        throw new TradeError(
          `Index #${num} không khớp cache kiểm tra dupe.`,
          500,
          'INDEX_CACHE_MISMATCH',
        );
      }
    }
  }

  // --- Player & Inventory Registration ---

  public registerPlayer(
    playerId: string,
    playerName: string,
    ip = 'unknown',
    device = 'unknown',
  ): WalletSnapshot {
    this.playerNames.set(playerId, playerName);
    let meta = this.playerMeta.get(playerId);
    if (!meta) {
      meta = {
        id: playerId,
        name: playerName,
        ip,
        device,
        role: 'PLAYER',
        banned: false,
        banReason: null,
        bestWave: 0,
        bestWaveAt: 0,
        joinedAt: Date.now(),
      };
      this.playerMeta.set(playerId, meta);
    } else {
      meta.name = playerName;
      if (ip !== 'unknown') meta.ip = ip;
      if (device !== 'unknown') meta.device = device;
    }

    let wallet = this.wallets.get(playerId);
    if (!wallet) {
      wallet = {
        playerId,
        coins: INITIAL_PLAYER_COINS,
        candy: 0,
        totalCandyEarned: 0,
        totalCandySpent: 0,
        christmasBestWave: 0,
        christmasWins: 0,
        christmasUpdatedAt: Date.now(),
        christmasPassPoints: 0,
        christmasClaimedTiers: new Set<number>(),
        christmasPurchasedShop: new Set<UnitId>(),
        gemsAvailable: 0,
        gemsFrozen: 0,
        dailyEarned: 0,
        dailyCap: DAILY_GEMS_CAP,
        dailyCheckinClaimed: false,
        nextUnitIndex: 1,
        version: 1,
        spells: {
          meteor_strike: 0,
          time_freeze: 0,
          cash_boost: 0,
          heal_citadel: 0,
        },
      };
      this.wallets.set(playerId, wallet);
      this.ownerIndexCache.set(playerId, new Set<number>());
      this.seedStarterInventory(playerId);
    }

    // Deliver any active broadcast ('ALL') mails not yet received by this player
    const now = Date.now();
    for (const tpl of this.broadcastMailTemplates) {
      if (tpl.expireAt > now && !tpl.deliveredTo.has(playerId)) {
        tpl.deliveredTo.add(playerId);
        this.createSingleMailInternal(playerId, tpl);
      }
    }

    return this.toWalletSnapshot(wallet);
  }

  public async hydratePlayerFromCloudSave(
    playerId: string,
    save: {
      playerName?: string;
      coins?: number;
      gemsAvailable?: number;
      candyBalance?: number;
      totalCandyEarned?: number;
      totalCandySpent?: number;
      dailyEarned?: number;
      dailyCheckinClaimed?: boolean;
      nextUnitIndex?: number;
      bestWave?: number;
      selectedMapId?: MapConfig['id'];
      christmasBestWave?: number;
      christmasWins?: number;
      christmasPassPoints?: number;
      christmasClaimedTiers?: number[];
      christmasPurchasedShop?: UnitId[];
      spells?: Partial<Record<SpellId, number>>;
      forceRestore?: boolean;
      units?: Array<{
        instanceId: string;
        unitId: UnitId;
        unitIndex?: string;
        unitIndexNum: number;
        originOwnerId?: string;
        originIndex?: string;
        level: number;
        attackCooldownSec?: number | null;
        bound?: boolean;
        acquiredAt?: number;
      }>;
    },
  ): Promise<{
    wallet: WalletSnapshot;
    inventory: InventoryItemRecord[];
    candyWallet: CandyWalletSnapshot;
    passState: ChristmasPassState;
    hydrated: boolean;
  }> {
    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const alreadyActive = this.hydratedFromCloud.has(playerId) || wallet.version > 1;
      if (alreadyActive && !save.forceRestore) {
        return {
          wallet: this.toWalletSnapshot(wallet),
          inventory: this.getPlayerInventory(playerId),
          candyWallet: this.toCandyWalletSnapshot(wallet),
          passState: this.toChristmasPassState(wallet),
          hydrated: false,
        };
      }

      this.hydratedFromCloud.add(playerId);
      this.syncedUnitsOnce.add(playerId);

      const cleanName = typeof save.playerName === 'string' ? save.playerName.trim().slice(0, 24) : '';
      if (cleanName) {
        this.updatePlayerName(playerId, cleanName);
      }

      const toInt = (v: unknown, min = 0) => Math.max(min, Math.floor(Number(v) || 0));
      wallet.coins = toInt(save.coins, 0);
      wallet.gemsAvailable = toInt(save.gemsAvailable, 0);
      wallet.candy = toInt(save.candyBalance, 0);
      wallet.totalCandyEarned = toInt(save.totalCandyEarned, 0);
      wallet.totalCandySpent = toInt(save.totalCandySpent, 0);
      wallet.dailyEarned = toInt(save.dailyEarned, 0);
      wallet.dailyCheckinClaimed = Boolean(save.dailyCheckinClaimed);
      wallet.christmasBestWave = toInt(save.christmasBestWave, 0);
      wallet.christmasWins = toInt(save.christmasWins, 0);
      wallet.christmasPassPoints = toInt(save.christmasPassPoints, 0);
      wallet.christmasClaimedTiers = new Set(
        Array.isArray(save.christmasClaimedTiers)
          ? save.christmasClaimedTiers.map((n) => toInt(n, 1)).slice(0, 20)
          : [],
      );
      wallet.christmasPurchasedShop = new Set(
        Array.isArray(save.christmasPurchasedShop)
          ? save.christmasPurchasedShop.filter((uid): uid is UnitId => uid in UNITS).slice(0, 20)
          : [],
      );
      wallet.spells = {
        meteor_strike: toInt(save.spells?.meteor_strike, 0),
        time_freeze: toInt(save.spells?.time_freeze, 0),
        cash_boost: toInt(save.spells?.cash_boost, 0),
        heal_citadel: toInt(save.spells?.heal_citadel, 0),
      };

      const meta = this.playerMeta.get(playerId);
      const restoredBestWave = typeof save.bestWave === 'number' ? toInt(save.bestWave, 0) : 0;
      if (meta && restoredBestWave > 0) {
        meta.bestWave = Math.max(meta.bestWave, restoredBestWave);
        if (!meta.bestWaveAt) meta.bestWaveAt = Date.now();
      }
      if (restoredBestWave > 0) {
        const existingLb = this.currentLeaderboard.get(playerId);
        if (!existingLb || restoredBestWave > existingLb.bestWave) {
          this.currentLeaderboard.set(playerId, {
            playerId,
            playerName: cleanName || this.playerNames.get(playerId) || playerId,
            bestWave: restoredBestWave,
            achievedAt: existingLb?.achievedAt || Date.now(),
            mapId: save.selectedMapId || existingLb?.mapId || 'city_avenue',
            seasonId: this.currentSeasonId,
          });
        }
      }

      // Replace freshly-seeded starter items with persisted cloud unit instances
      const indexSet = this.getOwnerIndexSet(playerId);
      for (const [iid, it] of Array.from(this.inventory.entries())) {
        if (it.ownerId === playerId) {
          this.inventory.delete(iid);
          this.itemOwnerCache.delete(iid);
        }
      }
      indexSet.clear();

      let maxIndexNum = 0;
      const savedUnits = Array.isArray(save.units) ? save.units.slice(0, 20000) : [];
      for (const raw of savedUnits) {
        if (!raw || !(raw.unitId in UNITS)) continue;
        const unitId = raw.unitId;
        const def = UNITS[unitId];
        const instanceId = String(raw.instanceId || '').trim().slice(0, 64);
        if (!instanceId || this.inventory.has(instanceId)) continue;

        let indexNum = toInt(raw.unitIndexNum, 1);
        while (indexSet.has(indexNum)) {
          indexNum += 1;
        }
        maxIndexNum = Math.max(maxIndexNum, indexNum);

        const unitMax = getUnitMaxLevel(unitId);
        const clampedLevel = Math.max(1, Math.min(Math.max(1000, unitMax), toInt(raw.level, 1)));
        const stats = getUnitStatsAtLevel(unitId, clampedLevel, Math.max(clampedLevel, unitMax));
        const defaultCd = Number((1 / Math.max(0.05, stats.fireRate)).toFixed(3));
        const rawCd = Number(raw.attackCooldownSec);
        const computedCd =
          Number.isFinite(rawCd) && rawCd > 0 && rawCd <= 3600
            ? Number(rawCd.toFixed(3))
            : defaultCd;
        const computedRate = Number((1 / computedCd).toFixed(2));
        const unitIndex = formatUnitIndex(indexNum);

        const item: InventoryItemRecord = {
          instanceId,
          ownerId: playerId,
          unitIndex,
          unitIndexNum: indexNum,
          originOwnerId: String(raw.originOwnerId || playerId).slice(0, 128) || playerId,
          originIndex: String(raw.originIndex || unitIndex).slice(0, 16) || unitIndex,
          unitId,
          name: def.name,
          rarity: def.rarity,
          metaTier: def.metaTier,
          level: clampedLevel,
          damage: stats.damage,
          range: stats.range,
          attackSpeed: computedRate,
          attackCooldownSec: computedCd,
          isCustomAttackSpeed: Math.abs(computedCd - defaultCd) > 0.01,
          ability: def.ability,
          quantity: 1,
          estimatedValue: stats.estimatedValue,
          bound: Boolean(raw.bound) || !def.isTradeable,
          status: def.status,
          eventTag: def.eventTag,
          lockedByTradeId: null,
          acquiredAt: toInt(raw.acquiredAt, 0) || Date.now(),
          expiresAt: null,
        };

        this.inventory.set(instanceId, item);
        indexSet.add(indexNum);
        this.itemOwnerCache.set(instanceId, playerId);
      }

      wallet.nextUnitIndex = Math.max(toInt(save.nextUnitIndex, 1), maxIndexNum + 1);
      if (indexSet.size === 0) {
        this.seedStarterInventory(playerId);
      }
      wallet.version += 1;
      this.assertAntiDupeInvariant(playerId);

      return {
        wallet: this.toWalletSnapshot(wallet),
        inventory: this.getPlayerInventory(playerId),
        candyWallet: this.toCandyWalletSnapshot(wallet),
        passState: this.toChristmasPassState(wallet),
        hydrated: true,
      };
    });
  }

  public isPlayerOrIpBanned(playerId: string, ip?: string): { banned: boolean; reason: string | null } {
    const meta = this.playerMeta.get(playerId);
    if (meta?.banned) {
      return { banned: true, reason: meta.banReason || 'Tài khoản đã bị Admin khóa.' };
    }
    const adminSess = playerId ? this.adminSessions.get(playerId) : undefined;
    if (adminSess && adminSess.expiresAt > Date.now()) {
      return { banned: false, reason: null };
    }
    if (ip && this.bannedIps.has(ip)) {
      return { banned: true, reason: 'Địa chỉ mạng này đã bị Admin chặn.' };
    }
    return { banned: false, reason: null };
  }

  public updatePlayerName(playerId: string, playerName: string) {
    this.playerNames.set(playerId, playerName);
    const meta = this.playerMeta.get(playerId);
    if (meta) meta.name = playerName;
    const lb = this.currentLeaderboard.get(playerId);
    if (lb) lb.playerName = playerName;
  }

  private seedStarterInventory(playerId: string) {
    this.mintUnitForPlayer(
      playerId,
      'cameraman_basic',
      true,
      1,
      'Unit khởi đầu (Khóa theo tài khoản)',
    );
    this.mintUnitForPlayer(playerId, 'speakerman_mini', false, 1, 'Trang bị tân thủ');
    this.mintUnitForPlayer(playerId, 'tv_man', false, 1, 'Trang bị tân thủ');
    // St. Patrick 2024 collector souvenir (status = 'event', tradeable only)
    this.mintUnitForPlayer(
      playerId,
      'leprechaun_cameraman',
      false,
      1,
      'Quà kỷ niệm St. Patrick 2024 (Chỉ trao đổi qua Trade)',
    );
  }

  private mintUnitForPlayer(
    ownerId: string,
    unitId: UnitId,
    bound: boolean,
    level = 1,
    reason = 'Nhận Unit mới',
    opts?: {
      attackCooldownSec?: number | null;
      skipInvariantCheck?: boolean;
      skipAuditLog?: boolean;
      maxLevelCap?: number;
    },
  ): InventoryItemRecord {
    const wallet = this.ensureWallet(ownerId);
    const def = UNITS[unitId];
    if (!def) {
      throw new TradeError(`Unit "${unitId}" không tồn tại trong catalog.`, 400, 'INVALID_UNIT');
    }

    const indexNum = wallet.nextUnitIndex;
    wallet.nextUnitIndex += 1;
    const unitIndex = formatUnitIndex(indexNum);
    const unitMax = getUnitMaxLevel(unitId);
    const maxCap = Math.max(opts?.maxLevelCap ?? unitMax, unitMax);
    const clampedLevel = Math.max(1, Math.min(maxCap, Math.floor(level)));
    const stats = getUnitStatsAtLevel(unitId, clampedLevel, maxCap);
    const effectiveBound = bound || !def.isTradeable;

    const customCd =
      opts?.attackCooldownSec && Number.isFinite(opts.attackCooldownSec) && opts.attackCooldownSec > 0
        ? Number(Math.max(0.02, Math.min(3600, opts.attackCooldownSec)).toFixed(3))
        : null;
    const computedCd = customCd ?? Number((1 / Math.max(0.05, stats.fireRate)).toFixed(3));
    const computedRate = Number((1 / computedCd).toFixed(2));

    const instanceId = `itm_${crypto.randomBytes(6).toString('hex')}`;
    const item: InventoryItemRecord = {
      instanceId,
      ownerId,
      unitIndex,
      unitIndexNum: indexNum,
      originOwnerId: ownerId,
      originIndex: unitIndex,
      unitId,
      name: def.name,
      rarity: def.rarity,
      metaTier: def.metaTier,
      level: clampedLevel,
      damage: stats.damage,
      range: stats.range,
      attackSpeed: computedRate,
      attackCooldownSec: computedCd,
      isCustomAttackSpeed: Boolean(customCd),
      ability: def.ability,
      quantity: 1,
      estimatedValue: stats.estimatedValue,
      bound: effectiveBound,
      status: def.status,
      eventTag: def.eventTag,
      lockedByTradeId: null,
      acquiredAt: Date.now(),
      expiresAt: null,
    };

    const indexSet = this.getOwnerIndexSet(ownerId);
    if (indexSet.has(indexNum)) {
      throw new TradeError(`Trùng lặp Index ${unitIndex}.`, 500, 'INDEX_COLLISION');
    }

    this.inventory.set(instanceId, item);
    indexSet.add(indexNum);
    this.itemOwnerCache.set(instanceId, ownerId);
    if (!opts?.skipInvariantCheck) {
      this.assertAntiDupeInvariant(ownerId);
    }

    if (!opts?.skipAuditLog) {
      this.pushAuditLog({
        category: 'UNIT',
        playerId: ownerId,
        action: 'UNIT_ADDED',
        unitInstanceId: instanceId,
        unitIndex,
        unitId,
        unitName: def.name,
        eventTag: def.eventTag,
        gemsDelta: 0,
        balanceBefore: null,
        balanceAfter: null,
        reason,
        metadata: {
          rarity: def.rarity,
          metaTier: def.metaTier,
          level: clampedLevel,
          bound: effectiveBound,
          attackCooldownSec: computedCd,
          isCustomAttackSpeed: Boolean(customCd),
        },
      });
    }

    return item;
  }

  public async syncInitialUnitsFromClient(playerId: string, ownedUnits: Record<string, number>) {
    return this.withPlayerLock(playerId, () => {
      this.ensureWallet(playerId);
      if (this.syncedUnitsOnce.has(playerId)) {
        return this.getPlayerInventory(playerId);
      }
      this.syncedUnitsOnce.add(playerId);

      // Count non-bound owned copies already seeded in inventory
      const existingCounts = new Map<UnitId, number>();
      for (const item of this.inventory.values()) {
        if (item.ownerId === playerId && !item.bound) {
          existingCounts.set(item.unitId, (existingCounts.get(item.unitId) || 0) + 1);
        }
      }

      for (const [rawId, rawCount] of Object.entries(ownedUnits || {})) {
        if (!(rawId in UNITS)) continue;
        const uid = rawId as UnitId;
        const def = UNITS[uid];
        // Never mint event-locked units from untrusted localStorage counts
        if (def.status !== 'available') continue;
        const count = Math.min(5, Math.max(0, Math.floor(Number(rawCount) || 0)));
        const have = existingCounts.get(uid) || 0;
        for (let i = have; i < count; i++) {
          this.mintUnitForPlayer(playerId, uid, false, 1, 'Đồng bộ kho Unit từ tài khoản');
        }
      }

      return this.getPlayerInventory(playerId);
    });
  }

  /**
   * Server-Authoritative Random Coin Roll:
   * - Validates wallet.coins >= cost (INSUFFICIENT_FUNDS on shortfall, never negative).
   * - Deduplicates retries via per-player idempotencyKey.
   * - Cost function is strictly <= 0 (balanceAfter === balanceBefore - cost < balanceBefore).
   * - Never adds coin refund/bonus during random roll! Mints indexed unit(s) into inventory.
   */
  public async rollCoinsRandom(
    playerId: string,
    count: 1 | 5,
    idempotencyKey: string,
  ): Promise<CoinRandomResponse> {
    const cleanKey = idempotencyKey.trim();
    if (!cleanKey || cleanKey.length < 4 || cleanKey.length > 96) {
      throw new TradeError('Thiếu khóa idempotencyKey hợp lệ cho giao dịch quay.', 400, 'INVALID_IDEMPOTENCY_KEY');
    }
    if (count !== 1 && count !== 5) {
      throw new TradeError('Chỉ hỗ trợ quay x1 hoặc x5.', 400, 'INVALID_ROLL_COUNT');
    }
    const cacheKey = `${playerId}:${cleanKey}`;
    const cached = this.coinRandomCache.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        wallet: this.getWallet(playerId),
        inventory: this.getPlayerInventory(playerId),
        deduplicated: true,
      };
    }

    const cost = count === 5 ? GACHA_COST_MULTI : GACHA_COST_SINGLE;

    return this.withPlayerLock(playerId, () => {
      const cachedInLock = this.coinRandomCache.get(cacheKey);
      if (cachedInLock) {
        return {
          ...cachedInLock,
          wallet: this.getWallet(playerId),
          inventory: this.getPlayerInventory(playerId),
          deduplicated: true,
        };
      }

      const wallet = this.ensureWallet(playerId);
      if (wallet.coins < cost) {
        throw new TradeError(
          `Không đủ Xu! Cần ${cost} Xu nhưng bạn chỉ có ${wallet.coins} Xu.`,
          400,
          'INSUFFICIENT_FUNDS',
        );
      }

      const walletBackup = { ...wallet, spells: { ...wallet.spells } };
      const idxBackup = new Set(this.getOwnerIndexSet(playerId));
      const createdIds: string[] = [];

      try {
        // Count already owned units before rolling so we can flag `isNew` cleanly
        const ownedBefore = new Set<UnitId>();
        for (const item of this.inventory.values()) {
          if (item.ownerId === playerId) ownedBefore.add(item.unitId);
        }

        const balanceBefore = wallet.coins;
        // Strict negative delta only (NEVER adds coins on roll)
        const coinDelta = -cost;
        if (coinDelta >= 0) {
          throw new TradeError('Lỗi quy tắc trừ Xu khi quay.', 500, 'INVALID_COST_DELTA');
        }
        wallet.coins = balanceBefore + coinDelta;
        if (wallet.coins < 0 || wallet.coins >= balanceBefore) {
          throw new TradeError('Phát hiện số dư Xu bất thường sau khi trừ.', 500, 'COIN_INVARIANT_FAILED');
        }
        wallet.version += 1;

        const luckMultiplier = this.getActiveWeatherLuckMultiplier();
        const results: GachaResultItem[] = [];
        const createdItems: InventoryItemRecord[] = [];
        for (let i = 0; i < count; i++) {
          const rolledId = rollGachaUnit(Math.random, luckMultiplier);
          const wasOwned = ownedBefore.has(rolledId);
          ownedBefore.add(rolledId);
          const item = this.mintUnitForPlayer(
            playerId,
            rolledId,
            false,
            1,
            `Quay Random Unit (-${cost} Xu / lượt x${count})`,
            { skipInvariantCheck: true },
          );
          createdIds.push(item.instanceId);
          createdItems.push({ ...item });
          results.push({
            unitId: rolledId,
            isNew: !wasOwned,
            duplicateCoinBonus: 0,
          });
        }

        this.assertAntiDupeInvariant(playerId);

        this.pushAuditLog({
          category: 'COINS',
          playerId,
          action: 'COINS_RANDOM_ROLL',
          unitInstanceId: createdItems[0]?.instanceId || null,
          unitIndex: createdItems.map((c) => c.unitIndex).join(','),
          unitId: createdItems[0]?.unitId || null,
          unitName: createdItems.map((c) => c.name).join(', ').slice(0, 120),
          eventTag: null,
          gemsDelta: 0,
          coinsDelta: coinDelta,
          balanceBefore,
          balanceAfter: wallet.coins,
          reason: `Quay Random x${count} (-${cost} Xu, luck x${luckMultiplier}, khóa ${cleanKey.slice(0, 12)})`,
          metadata: { count, cost, luckMultiplier, idempotencyKey: cleanKey },
        });

        const wSnap = this.toWalletSnapshot(wallet);
        const invSnap = this.getPlayerInventory(playerId);
        const response: CoinRandomResponse = {
          wallet: wSnap,
          results,
          createdItems,
          inventory: invSnap,
          cost,
          balanceBefore,
          balanceAfter: wallet.coins,
          luckMultiplier,
          deduplicated: false,
        };

        this.coinRandomCache.set(cacheKey, response);
        if (this.coinRandomCache.size > 5000) {
          const firstKey = this.coinRandomCache.keys().next().value;
          if (firstKey) this.coinRandomCache.delete(firstKey);
        }

        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
          {
            targetPlayerIds: [playerId],
            event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
          },
        ]);

        return response;
      } catch (err) {
        Object.assign(wallet, walletBackup);
        this.ownerIndexCache.set(playerId, idxBackup);
        for (const iid of createdIds) {
          this.inventory.delete(iid);
          this.itemOwnerCache.delete(iid);
        }
        throw err;
      }
    });
  }

  /**
   * Server-Authoritative Random Gems Roll (Dj Tv Man 0.1% rate):
   * - Validates wallet.gemsAvailable >= cost (INSUFFICIENT_GEMS on shortfall, never negative).
   * - Deduplicates retries via per-player idempotencyKey.
   * - Strict negative gem delta (balanceAfter === balanceBefore - cost < balanceBefore).
   * - Mints indexed unit(s) into inventory with anti-dupe invariant check.
   */
  public async rollGemsRandom(
    playerId: string,
    count: 1 | 5,
    idempotencyKey: string,
  ): Promise<GemRandomResponse> {
    const cleanKey = idempotencyKey.trim();
    if (!cleanKey || cleanKey.length < 4 || cleanKey.length > 96) {
      throw new TradeError('Thiếu khóa idempotencyKey hợp lệ cho giao dịch quay Gems.', 400, 'INVALID_IDEMPOTENCY_KEY');
    }
    if (count !== 1 && count !== 5) {
      throw new TradeError('Chỉ hỗ trợ quay x1 hoặc x5.', 400, 'INVALID_ROLL_COUNT');
    }
    const cacheKey = `${playerId}:${cleanKey}`;
    const cached = this.gemRandomCache.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        wallet: this.getWallet(playerId),
        inventory: this.getPlayerInventory(playerId),
        deduplicated: true,
      };
    }

    const cost = count === 5 ? GEM_GACHA_COST_MULTI : GEM_GACHA_COST_SINGLE;

    return this.withPlayerLock(playerId, () => {
      const cachedInLock = this.gemRandomCache.get(cacheKey);
      if (cachedInLock) {
        return {
          ...cachedInLock,
          wallet: this.getWallet(playerId),
          inventory: this.getPlayerInventory(playerId),
          deduplicated: true,
        };
      }

      const wallet = this.ensureWallet(playerId);
      if (wallet.gemsAvailable < cost) {
        throw new TradeError(
          `Không đủ Gems! Cần ${cost} Gems nhưng bạn chỉ có ${wallet.gemsAvailable} Gems.`,
          400,
          'INSUFFICIENT_GEMS',
        );
      }

      const walletBackup = { ...wallet, spells: { ...wallet.spells } };
      const idxBackup = new Set(this.getOwnerIndexSet(playerId));
      const createdIds: string[] = [];

      try {
        const ownedBefore = new Set<UnitId>();
        for (const item of this.inventory.values()) {
          if (item.ownerId === playerId) ownedBefore.add(item.unitId);
        }

        const balanceBefore = wallet.gemsAvailable;
        const gemsDelta = -cost;
        if (gemsDelta >= 0) {
          throw new TradeError('Lỗi quy tắc trừ Gems khi quay.', 500, 'INVALID_COST_DELTA');
        }
        wallet.gemsAvailable = balanceBefore + gemsDelta;
        if (wallet.gemsAvailable < 0 || wallet.gemsAvailable >= balanceBefore) {
          throw new TradeError('Phát hiện số dư Gems bất thường sau khi trừ.', 500, 'GEMS_INVARIANT_FAILED');
        }
        wallet.version += 1;

        const luckMultiplier = this.getActiveWeatherLuckMultiplier();
        const results: GachaResultItem[] = [];
        const createdItems: InventoryItemRecord[] = [];
        for (let i = 0; i < count; i++) {
          const rolledId = rollGemRandomUnit(Math.random, luckMultiplier);
          const wasOwned = ownedBefore.has(rolledId);
          ownedBefore.add(rolledId);
          const item = this.mintUnitForPlayer(
            playerId,
            rolledId,
            false,
            1,
            `Quay Random Gems (-${cost} Gems / lượt x${count})`,
            { skipInvariantCheck: true },
          );
          createdIds.push(item.instanceId);
          createdItems.push({ ...item });
          results.push({
            unitId: rolledId,
            isNew: !wasOwned,
            duplicateCoinBonus: 0,
          });
        }

        this.assertAntiDupeInvariant(playerId);

        this.pushAuditLog({
          category: 'GEMS',
          playerId,
          action: 'GEMS_RANDOM_ROLL',
          unitInstanceId: createdItems[0]?.instanceId || null,
          unitIndex: createdItems.map((c) => c.unitIndex).join(','),
          unitId: createdItems[0]?.unitId || null,
          unitName: createdItems.map((c) => c.name).join(', ').slice(0, 120),
          eventTag: null,
          gemsDelta,
          coinsDelta: 0,
          balanceBefore,
          balanceAfter: wallet.gemsAvailable,
          reason: `Quay Random Gems x${count} (-${cost} Gems, luck x${luckMultiplier}, khóa ${cleanKey.slice(0, 12)})`,
          metadata: { count, cost, luckMultiplier, idempotencyKey: cleanKey },
        });

        const wSnap = this.toWalletSnapshot(wallet);
        const invSnap = this.getPlayerInventory(playerId);
        const response: GemRandomResponse = {
          wallet: wSnap,
          results,
          createdItems,
          inventory: invSnap,
          cost,
          balanceBefore,
          balanceAfter: wallet.gemsAvailable,
          luckMultiplier,
          deduplicated: false,
        };

        this.gemRandomCache.set(cacheKey, response);
        if (this.gemRandomCache.size > 5000) {
          const firstKey = this.gemRandomCache.keys().next().value;
          if (firstKey) this.gemRandomCache.delete(firstKey);
        }

        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
          {
            targetPlayerIds: [playerId],
            event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
          },
        ]);

        return response;
      } catch (err) {
        Object.assign(wallet, walletBackup);
        this.ownerIndexCache.set(playerId, idxBackup);
        for (const iid of createdIds) {
          this.inventory.delete(iid);
          this.itemOwnerCache.delete(iid);
        }
        throw err;
      }
    });
  }

  public async grantGachaUnits(playerId: string, unitIds: UnitId[]): Promise<InventoryItemRecord[]> {
    return this.withPlayerLock(playerId, () => {
      this.ensureWallet(playerId);
      const created: InventoryItemRecord[] = [];
      for (const uid of unitIds) {
        const def = UNITS[uid];
        if (def && def.status === 'available') {
          created.push(this.mintUnitForPlayer(playerId, uid, false, 1, 'Triệu hồi Gacha'));
        }
      }
      return created;
    });
  }

  public getWallet(playerId: string): WalletSnapshot {
    const wallet = this.ensureWallet(playerId);
    return this.toWalletSnapshot(wallet);
  }

  public getPlayerUnitCount(playerId: string): number {
    return this.getOwnerIndexSet(playerId).size;
  }

  public getPlayerInventory(playerId: string, maxItems?: number): InventoryItemRecord[] {
    const now = Date.now();
    const list: InventoryItemRecord[] = [];
    for (const item of this.inventory.values()) {
      if (item.ownerId === playerId && (!item.expiresAt || item.expiresAt > now)) {
        list.push({ ...item });
      }
    }
    list.sort((a, b) => a.unitIndexNum - b.unitIndexNum);
    if (maxItems && maxItems > 0 && list.length > maxItems) {
      return list.slice(0, maxItems);
    }
    return list;
  }

  // --- Catalog, Filtered Inventory, Upgrade & Recruit ---

  public queryCatalog(opts: {
    rarity?: string;
    status?: string;
    eventTag?: string;
    metaTier?: string;
    search?: string;
  }): UnitDef[] {
    const q = opts.search?.trim().toLowerCase() || '';
    return UNIT_LIST.filter((u) => {
      if (opts.rarity && opts.rarity !== 'ALL' && u.rarity !== opts.rarity) return false;
      if (opts.status && opts.status !== 'ALL' && u.status !== (opts.status as UnitCatalogStatus)) {
        return false;
      }
      if (opts.eventTag && opts.eventTag !== 'ALL') {
        if (opts.eventTag === 'ANY_EVENT') {
          if (!u.eventTag) return false;
        } else if (u.eventTag !== opts.eventTag) {
          return false;
        }
      }
      if (opts.metaTier && opts.metaTier !== 'ALL' && u.metaTier !== (opts.metaTier as MetaTier)) {
        return false;
      }
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.id.toLowerCase().includes(q) &&
        !u.ability.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }

  public queryPlayerUnits(
    playerId: string,
    opts: {
      index?: string;
      search?: string;
      rarity?: string;
      level?: number;
      eventTag?: string;
      metaTier?: string;
      sortBy?: 'index' | 'rarity' | 'level' | 'value';
      sortDir?: 'asc' | 'desc';
    },
  ): InventoryItemRecord[] {
    const base = this.getPlayerInventory(playerId);
    const indexFilter = opts.index ? parseUnitIndexQuery(opts.index) : null;
    const q = opts.search?.trim().toLowerCase() || '';

    const filtered = base.filter((item) => {
      if (indexFilter !== null && item.unitIndexNum !== indexFilter) return false;
      if (opts.rarity && opts.rarity !== 'ALL' && item.rarity !== (opts.rarity as Rarity)) {
        return false;
      }
      if (opts.level && opts.level > 0 && item.level !== opts.level) return false;
      if (opts.eventTag && opts.eventTag !== 'ALL') {
        if (opts.eventTag === 'ANY_EVENT') {
          if (!item.eventTag) return false;
        } else if (item.eventTag !== opts.eventTag) {
          return false;
        }
      }
      if (opts.metaTier && opts.metaTier !== 'ALL' && item.metaTier !== (opts.metaTier as MetaTier)) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.unitIndex.toLowerCase().includes(q) &&
        !item.unitId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const dir = opts.sortDir === 'desc' ? -1 : 1;
    const sortBy = opts.sortBy || 'index';
    filtered.sort((a, b) => {
      if (sortBy === 'rarity') {
        const diff = RARITY_META[a.rarity].rank - RARITY_META[b.rarity].rank;
        return (diff !== 0 ? diff : a.unitIndexNum - b.unitIndexNum) * dir;
      }
      if (sortBy === 'level') {
        const diff = a.level - b.level;
        return (diff !== 0 ? diff : a.unitIndexNum - b.unitIndexNum) * dir;
      }
      if (sortBy === 'value') {
        const diff = a.estimatedValue - b.estimatedValue;
        return (diff !== 0 ? diff : a.unitIndexNum - b.unitIndexNum) * dir;
      }
      return (a.unitIndexNum - b.unitIndexNum) * dir;
    });

    return filtered;
  }

  public async recruitCatalogUnit(
    playerId: string,
    unitId: UnitId,
  ): Promise<{ item: InventoryItemRecord; wallet: WalletSnapshot; cost: number }> {
    const def = UNITS[unitId];
    if (!def) {
      throw new TradeError('Unit không tồn tại trong danh mục.', 404, 'UNIT_NOT_FOUND');
    }
    if (def.status !== 'available' || def.recruitGemCost === null) {
      throw new TradeError(
        `${def.name} là unit giới hạn (${def.eventTag || def.status}) — chỉ có thể nhận qua Trade/Chợ!`,
        403,
        'EVENT_UNIT_TRADE_ONLY',
      );
    }
    const cost = def.recruitGemCost;

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const snapshotWallet = { ...wallet, spells: { ...wallet.spells } };
      const snapshotIdx = new Set(this.getOwnerIndexSet(playerId));

      try {
        if (wallet.gemsAvailable < cost) {
          throw new TradeError(
            `Không đủ Gems để chiêu mộ ${def.name} (cần ${cost} Gems, hiện có ${wallet.gemsAvailable} Gems).`,
            400,
            'INSUFFICIENT_GEMS',
          );
        }

        const before = wallet.gemsAvailable;
        wallet.gemsAvailable -= cost;
        wallet.version += 1;

        const item = this.mintUnitForPlayer(
          playerId,
          unitId,
          false,
          1,
          `Chiêu mộ từ Catalog (-${cost} Gems)`,
        );

        this.pushAuditLog({
          category: 'GEMS',
          playerId,
          action: 'GEMS_DEBIT',
          unitInstanceId: item.instanceId,
          unitIndex: item.unitIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: -cost,
          balanceBefore: before,
          balanceAfter: wallet.gemsAvailable,
          reason: `Chiêu mộ ${def.name} (${item.unitIndex})`,
        });

        const wSnap = this.toWalletSnapshot(wallet);
        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
        ]);
        return { item: { ...item }, wallet: wSnap, cost };
      } catch (err) {
        Object.assign(wallet, snapshotWallet);
        this.ownerIndexCache.set(playerId, snapshotIdx);
        throw err;
      }
    });
  }

  public async upgradePlayerUnit(
    playerId: string,
    instanceId: string,
  ): Promise<{ item: InventoryItemRecord; wallet: WalletSnapshot; cost: number }> {
    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const item = this.inventory.get(instanceId);
      if (!item || item.ownerId !== playerId) {
        throw new TradeError('Không tìm thấy Unit thuộc sở hữu của bạn.', 404, 'UNIT_NOT_FOUND');
      }
      if (item.lockedByTradeId) {
        throw new TradeError(
          `Unit ${item.unitIndex} đang bị khóa trong giao dịch #${item.lockedByTradeId}.`,
          409,
          'ITEM_LOCKED',
        );
      }
      const maxLevel = getUnitMaxLevel(item.unitId);
      if (item.level >= maxLevel) {
        throw new TradeError(
          `${item.name} (${item.unitIndex}) đã đạt cấp tối đa LV ${maxLevel}.`,
          400,
          'MAX_LEVEL_REACHED',
        );
      }

      const cost = getUnitUpgradeGemCost(item.rarity, item.level, maxLevel);
      if (!cost) {
        throw new TradeError('Không thể nâng cấp thêm.', 400, 'MAX_LEVEL_REACHED');
      }
      if (wallet.gemsAvailable < cost) {
        throw new TradeError(
          `Không đủ Gems nâng cấp ${item.name} ${item.unitIndex} (cần ${cost} Gems, hiện có ${wallet.gemsAvailable} Gems).`,
          400,
          'INSUFFICIENT_GEMS',
        );
      }

      const walletBackup = { ...wallet, spells: { ...wallet.spells } };
      const itemBackup = { ...item };

      try {
        const balBefore = wallet.gemsAvailable;
        wallet.gemsAvailable -= cost;
        wallet.version += 1;

        const nextLevel = item.level + 1;
        const stats = getUnitStatsAtLevel(item.unitId, nextLevel, maxLevel);
        item.level = nextLevel;
        item.damage = stats.damage;
        item.range = stats.range;
        item.attackSpeed = stats.fireRate;
        item.estimatedValue = stats.estimatedValue;

        if (wallet.gemsAvailable < 0) {
          throw new TradeError('Số dư Gems không thể âm.', 500, 'NEGATIVE_BALANCE');
        }
        this.assertAntiDupeInvariant(playerId);

        this.pushAuditLog({
          category: 'GEMS',
          playerId,
          action: 'GEMS_DEBIT',
          unitInstanceId: item.instanceId,
          unitIndex: item.unitIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: -cost,
          balanceBefore: balBefore,
          balanceAfter: wallet.gemsAvailable,
          reason: `Nâng cấp ${item.name} ${item.unitIndex} lên LV ${nextLevel}`,
        });

        this.pushAuditLog({
          category: 'UNIT',
          playerId,
          action: 'UNIT_UPGRADED',
          unitInstanceId: item.instanceId,
          unitIndex: item.unitIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: -cost,
          balanceBefore: balBefore,
          balanceAfter: wallet.gemsAvailable,
          reason: `Nâng cấp ${item.unitIndex} từ LV ${itemBackup.level} -> LV ${nextLevel} (DMG ${item.damage})`,
          metadata: { fromLevel: itemBackup.level, toLevel: nextLevel, cost },
        });

        const wSnap = this.toWalletSnapshot(wallet);
        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
        ]);
        return { item: { ...item }, wallet: wSnap, cost };
      } catch (err) {
        Object.assign(wallet, walletBackup);
        this.inventory.set(instanceId, itemBackup);
        throw err;
      }
    });
  }

  private ensureWallet(playerId: string): InternalWallet {
    let w = this.wallets.get(playerId);
    if (!w) {
      this.registerPlayer(playerId, this.playerNames.get(playerId) || playerId);
      w = this.wallets.get(playerId)!;
    }
    return w;
  }

  private toWalletSnapshot(w: InternalWallet): WalletSnapshot {
    return {
      playerId: w.playerId,
      coins: w.coins,
      candy: w.candy,
      gemsAvailable: w.gemsAvailable,
      gemsFrozen: w.gemsFrozen,
      dailyEarned: w.dailyEarned,
      dailyCap: w.dailyCap,
      dailyCheckinClaimed: w.dailyCheckinClaimed,
      nextUnitIndex: w.nextUnitIndex,
      version: w.version,
      spells: { ...w.spells },
    };
  }

  private toCandyWalletSnapshot(w: InternalWallet): CandyWalletSnapshot {
    return {
      playerId: w.playerId,
      candyBalance: w.candy,
      totalCandyEarned: w.totalCandyEarned,
      totalCandySpent: w.totalCandySpent,
      christmasBestWave: w.christmasBestWave,
      christmasWins: w.christmasWins,
      updatedAt: w.christmasUpdatedAt,
    };
  }

  private toChristmasPassState(w: InternalWallet): ChristmasPassState {
    return {
      points: w.christmasPassPoints,
      claimedTiers: Array.from(w.christmasClaimedTiers).sort((a, b) => a - b),
      purchasedShopUnits: Array.from(w.christmasPurchasedShop),
    };
  }

  // --- Gems Wallet Operations (Check-in, Credit, Debit, Match Reward, Spells) ---

  public async claimDailyCheckin(
    playerId: string,
  ): Promise<{ gemsAwarded: number; wallet: WalletSnapshot }> {
    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      if (wallet.dailyCheckinClaimed) {
        throw new TradeError(
          'Bạn đã nhận thưởng điểm danh hôm nay rồi!',
          409,
          'CHECKIN_ALREADY_CLAIMED',
        );
      }

      const remainingCap = Math.max(0, wallet.dailyCap - wallet.dailyEarned);
      const award = Math.min(DAILY_CHECKIN_GEMS, remainingCap);
      if (award <= 0) {
        throw new TradeError(
          `Đã đạt giới hạn kiếm Gems trong ngày (${wallet.dailyCap.toLocaleString('vi-VN')} Gems).`,
          400,
          'DAILY_CAP_REACHED',
        );
      }

      const before = wallet.gemsAvailable;
      wallet.gemsAvailable += award;
      wallet.dailyEarned += award;
      wallet.dailyCheckinClaimed = true;
      wallet.version += 1;

      this.pushAuditLog({
        category: 'GEMS',
        playerId,
        action: 'GEMS_CREDIT',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: award,
        balanceBefore: before,
        balanceAfter: wallet.gemsAvailable,
        reason: `Điểm danh hàng ngày (+${award} Gems)`,
      });

      const snap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
      ]);
      return { gemsAwarded: award, wallet: snap };
    });
  }

  public async debitGems(
    playerId: string,
    rawAmount: unknown,
    reason: string,
  ): Promise<WalletSnapshot> {
    const amount = Number(rawAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new TradeError('Số Gems chi tiêu phải là số nguyên dương (> 0).', 400, 'INVALID_GEMS');
    }

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      if (wallet.gemsAvailable < amount) {
        throw new TradeError(
          `Không đủ Gems khả dụng (cần ${amount} Gems, hiện có ${wallet.gemsAvailable} Gems).`,
          400,
          'INSUFFICIENT_GEMS',
        );
      }

      const before = wallet.gemsAvailable;
      wallet.gemsAvailable -= amount;
      wallet.version += 1;

      this.pushAuditLog({
        category: 'GEMS',
        playerId,
        action: 'GEMS_DEBIT',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: -amount,
        balanceBefore: before,
        balanceAfter: wallet.gemsAvailable,
        reason: reason.trim().slice(0, 140) || 'Chi tiêu Gems',
      });

      const snap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
      ]);
      return snap;
    });
  }

  public startMatchTicket(
    playerId: string,
    mapId: MapConfig['id'],
    endlessMode = false,
  ): string {
    this.ensureWallet(playerId);
    const token = `mt_${crypto.randomBytes(12).toString('hex')}`;
    this.matchTickets.set(token, {
      token,
      playerId,
      mapId,
      endlessMode,
      lastRewardedWave: 0,
      createdAt: Date.now(),
      consumed: false,
    });
    return token;
  }

  public async reportWaveCheckpoint(
    playerId: string,
    matchToken: string,
    waveReached: number,
    waveCoins: number,
    endlessMode: boolean,
  ): Promise<{
    wallet: WalletSnapshot;
    coinsAwarded: number;
    milestoneGemsAwarded: number;
    milestoneCoinsAwarded: number;
    milestoneLabel: string | null;
    newRecord: boolean;
    bestWave: number;
  }> {
    const cleanWave = Math.floor(Number(waveReached) || 0);
    if (cleanWave <= 0 || cleanWave > 10_000) {
      throw new TradeError('Số Wave không hợp lệ.', 400, 'INVALID_WAVE');
    }

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const ticket = this.matchTickets.get(matchToken);
      if (!ticket || ticket.playerId !== playerId) {
        throw new TradeError('Mã trận đấu không hợp lệ.', 403, 'INVALID_MATCH_TOKEN');
      }
      if (ticket.consumed) {
        throw new TradeError('Trận đấu này đã kết thúc.', 409, 'MATCH_ALREADY_COMPLETED');
      }
      if (cleanWave <= ticket.lastRewardedWave) {
        const meta = this.playerMeta.get(playerId);
        return {
          wallet: this.toWalletSnapshot(wallet),
          coinsAwarded: 0,
          milestoneGemsAwarded: 0,
          milestoneCoinsAwarded: 0,
          milestoneLabel: null,
          newRecord: false,
          bestWave: meta?.bestWave || cleanWave,
        };
      }

      ticket.lastRewardedWave = cleanWave;
      const safeWaveCoins = Math.min(800, Math.max(0, Math.floor(Number(waveCoins) || 0)));

      let milestoneCoins = 0;
      let milestoneGems = 0;
      let milestoneLabel: string | null = null;
      if (endlessMode || cleanWave > 10) {
        const milestone = getEndlessMilestoneForWave(cleanWave);
        if (milestone) {
          milestoneCoins = milestone.coins;
          milestoneGems = milestone.gems;
          milestoneLabel = milestone.label;
        }
      }

      const coinMult = this.getActiveWeatherCoinMultiplier();
      const boostedSafeWaveCoins = Math.round(safeWaveCoins * coinMult);
      const totalCoins = boostedSafeWaveCoins + milestoneCoins;
      if (totalCoins > 0) {
        const coinBefore = wallet.coins;
        wallet.coins += totalCoins;
        wallet.version += 1;
        this.pushAuditLog({
          category: 'COINS',
          playerId,
          action: 'WAVE_COIN_REWARD',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: 0,
          coinsDelta: totalCoins,
          balanceBefore: coinBefore,
          balanceAfter: wallet.coins,
          reason: milestoneLabel
            ? `Vượt Wave ${cleanWave} (${milestoneLabel}) +${totalCoins} Xu`
            : `Vượt Wave ${cleanWave} (+${totalCoins} Xu)`,
        });
      }

      if (milestoneGems > 0) {
        const remainingCap = Math.max(0, wallet.dailyCap - wallet.dailyEarned);
        const awardedGems = Math.min(milestoneGems, remainingCap);
        milestoneGems = awardedGems;
        if (awardedGems > 0) {
          const gemBefore = wallet.gemsAvailable;
          wallet.gemsAvailable += awardedGems;
          wallet.dailyEarned += awardedGems;
          wallet.version += 1;
          this.pushAuditLog({
            category: 'GEMS',
            playerId,
            action: 'ENDLESS_MILESTONE_GEMS',
            unitInstanceId: null,
            unitIndex: null,
            unitId: null,
            unitName: null,
            eventTag: 'Endless',
            gemsDelta: awardedGems,
            balanceBefore: gemBefore,
            balanceAfter: wallet.gemsAvailable,
            reason: `${milestoneLabel || `Wave ${cleanWave}`} (+${awardedGems} Gems)`,
          });
        }
      }

      if (ticket.mapId === 'nightmare_realm' || ticket.mapId === 'christmas_wonderland') {
        wallet.christmasPassPoints += 15;
        wallet.christmasBestWave = Math.max(wallet.christmasBestWave, cleanWave);
        wallet.christmasUpdatedAt = Date.now();
      }

      const now = Date.now();
      const meta = this.playerMeta.get(playerId);
      if (meta && cleanWave > meta.bestWave) {
        meta.bestWave = cleanWave;
        meta.bestWaveAt = now;
      }

      let newRecord = false;
      const existingLb = this.currentLeaderboard.get(playerId);
      if (!existingLb || cleanWave > existingLb.bestWave) {
        newRecord = true;
        this.currentLeaderboard.set(playerId, {
          playerId,
          playerName: this.playerNames.get(playerId) || playerId,
          bestWave: cleanWave,
          achievedAt: now,
          mapId: ticket.mapId,
          seasonId: this.currentSeasonId,
        });
      }

      const snap = this.toWalletSnapshot(wallet);
      const events: TradeStoreEvent[] = [
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
      ];
      if (newRecord) {
        events.push({
          targetPlayerIds: 'ALL',
          event: {
            type: 'leaderboard:updated',
            seasonId: this.currentSeasonId,
            entries: this.buildSortedLeaderboard(this.currentLeaderboard).slice(0, 50),
          },
        });
      }
      this.emitEvents(events);

      return {
        wallet: snap,
        coinsAwarded: safeWaveCoins,
        milestoneGemsAwarded: milestoneGems,
        milestoneCoinsAwarded: milestoneCoins,
        milestoneLabel,
        newRecord,
        bestWave: meta?.bestWave || cleanWave,
      };
    });
  }

  public async completeMatchTicket(
    playerId: string,
    matchToken: string,
    won: boolean,
    waveReached = 0,
    unbankedCoins = 0,
  ): Promise<{
    gemsAwarded: number;
    coinsAwarded: number;
    candyAwarded: number;
    wallet: WalletSnapshot;
  }> {
    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const ticket = this.matchTickets.get(matchToken);
      if (!ticket || ticket.playerId !== playerId) {
        throw new TradeError('Mã trận đấu không hợp lệ!', 403, 'INVALID_MATCH_TOKEN');
      }
      if (ticket.consumed) {
        throw new TradeError(
          'Phần thưởng trận đấu này đã được nhận trước đó.',
          409,
          'MATCH_ALREADY_CLAIMED',
        );
      }

      ticket.consumed = true;
      let gemsAwarded = 0;
      let coinsAwarded = 0;
      let candyAwarded = 0;

      const coinMult = this.getActiveWeatherCoinMultiplier();
      const cleanCoins = Math.round(Math.min(2500, Math.max(0, Math.floor(Number(unbankedCoins) || 0))) * coinMult);
      if (cleanCoins > 0) {
        const cBefore = wallet.coins;
        wallet.coins += cleanCoins;
        wallet.version += 1;
        coinsAwarded = cleanCoins;
        this.pushAuditLog({
          category: 'COINS',
          playerId,
          action: 'MATCH_COIN_REWARD',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: 0,
          coinsDelta: cleanCoins,
          balanceBefore: cBefore,
          balanceAfter: wallet.coins,
          reason: `Kết thúc trận đấu (+${cleanCoins} Xu)`,
        });
      }

      if (won && ticket.mapId === 'hell_abyss') {
        const remainingCap = Math.max(0, wallet.dailyCap - wallet.dailyEarned);
        gemsAwarded = Math.min(HELL_MAP_WIN_GEMS, remainingCap);
        if (gemsAwarded > 0) {
          const before = wallet.gemsAvailable;
          wallet.gemsAvailable += gemsAwarded;
          wallet.dailyEarned += gemsAwarded;
          wallet.version += 1;

          this.pushAuditLog({
            category: 'GEMS',
            playerId,
            action: 'GEMS_CREDIT',
            unitInstanceId: null,
            unitIndex: null,
            unitId: null,
            unitName: null,
            eventTag: null,
            gemsDelta: gemsAwarded,
            balanceBefore: before,
            balanceAfter: wallet.gemsAvailable,
            reason: `Chiến thắng Map Tử Địa (+${gemsAwarded} Gems)`,
          });
        }
      }

      const cleanWave = Math.floor(Number(waveReached) || 0);

      if (ticket.mapId === 'nightmare_realm' || ticket.mapId === 'christmas_wonderland') {
        const isNm = ticket.mapId === 'nightmare_realm';
        const totalW = isNm ? NIGHTMARE_TOTAL_WAVES : CHRISTMAS_TOTAL_WAVES;
        const winShards = isNm ? NIGHTMARE_WIN_SHARDS : CHRISTMAS_WIN_CANDY;
        const partialPerW = isNm ? NIGHTMARE_PARTIAL_SHARDS_PER_WAVE : CHRISTMAS_PARTIAL_CANDY_PER_WAVE;
        const clampedWave = Math.max(0, Math.min(totalW, cleanWave));
        const isVictory = won && clampedWave >= totalW;
        const baseCandyAwarded = isVictory
          ? winShards
          : Math.min(490, clampedWave * partialPerW);
        candyAwarded = Math.round(baseCandyAwarded * this.getActiveWeatherCandyMultiplier());

        if (isVictory) {
          wallet.christmasWins += 1;
        }
        wallet.christmasBestWave = Math.max(wallet.christmasBestWave, clampedWave);
        wallet.christmasPassPoints += isVictory ? 500 : clampedWave * 10;
        wallet.christmasUpdatedAt = Date.now();

        if (candyAwarded > 0) {
          const candyBefore = wallet.candy;
          wallet.candy += candyAwarded;
          wallet.totalCandyEarned += candyAwarded;
          wallet.version += 1;
          this.candyLogs.unshift({
            id: `clg_${crypto.randomBytes(6).toString('hex')}`,
            playerId,
            amountDelta: candyAwarded,
            balanceBefore: candyBefore,
            balanceAfter: wallet.candy,
            source: isVictory
              ? isNm ? 'nightmare_wave50_victory' : 'christmas_wave50_victory'
              : isNm ? 'nightmare_wave_partial' : 'christmas_wave_partial',
            requestId: `match_${matchToken}`,
            timestamp: Date.now(),
          });
          this.pushAuditLog({
            category: 'CANDY',
            playerId,
            action: isVictory ? 'NIGHTMARE_WIN_SHARDS' : 'NIGHTMARE_WAVE_SHARDS',
            unitInstanceId: null,
            unitIndex: null,
            unitId: null,
            unitName: null,
            eventTag: isNm ? 'Nightmare' : 'Christmas',
            gemsDelta: 0,
            balanceBefore: candyBefore,
            balanceAfter: wallet.candy,
            reason: isVictory
              ? `Chiến thắng Boss Wave 50 Nightmare Eclipse Overlord (+${candyAwarded} Mảnh Ác Mộng)`
              : `Tham chiến Nightmare Wave ${clampedWave}/${totalW} (+${candyAwarded} Mảnh Ác Mộng)`,
          });
        }
      }

      let newRecord = false;
      if (cleanWave > 0) {
        const now = Date.now();
        const meta = this.playerMeta.get(playerId);
        if (meta && cleanWave > meta.bestWave) {
          meta.bestWave = cleanWave;
          meta.bestWaveAt = now;
        }
        const existingLb = this.currentLeaderboard.get(playerId);
        if (!existingLb || cleanWave > existingLb.bestWave) {
          newRecord = true;
          this.currentLeaderboard.set(playerId, {
            playerId,
            playerName: this.playerNames.get(playerId) || playerId,
            bestWave: cleanWave,
            achievedAt: now,
            mapId: ticket.mapId,
            seasonId: this.currentSeasonId,
          });
        }
      }

      const snap = this.toWalletSnapshot(wallet);
      const events: TradeStoreEvent[] = [];
      if (gemsAwarded > 0 || coinsAwarded > 0 || candyAwarded > 0) {
        events.push({
          targetPlayerIds: [playerId],
          event: { type: 'wallet:updated', playerId, wallet: snap },
        });
      }
      if (newRecord) {
        events.push({
          targetPlayerIds: 'ALL',
          event: {
            type: 'leaderboard:updated',
            seasonId: this.currentSeasonId,
            entries: this.buildSortedLeaderboard(this.currentLeaderboard).slice(0, 50),
          },
        });
      }
      if (events.length > 0) {
        this.emitEvents(events);
      }
      return { gemsAwarded, coinsAwarded, candyAwarded, wallet: snap };
    });
  }

  public async buySpell(playerId: string, spellId: SpellId): Promise<WalletSnapshot> {
    const spell = SPELLS[spellId];
    if (!spell) {
      throw new TradeError('Spell không tồn tại!', 400, 'INVALID_SPELL');
    }

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      if (wallet.gemsAvailable < spell.gemCost) {
        throw new TradeError(
          `Không đủ Gems khả dụng (cần ${spell.gemCost} Gems, hiện có ${wallet.gemsAvailable} Gems).`,
          400,
          'INSUFFICIENT_GEMS',
        );
      }
      const before = wallet.gemsAvailable;
      wallet.gemsAvailable -= spell.gemCost;
      wallet.spells[spellId] = (wallet.spells[spellId] || 0) + 1;
      wallet.version += 1;

      this.pushAuditLog({
        category: 'GEMS',
        playerId,
        action: 'GEMS_DEBIT',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: -spell.gemCost,
        balanceBefore: before,
        balanceAfter: wallet.gemsAvailable,
        reason: `Mua Spell ${spell.name}`,
      });

      const snap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
      ]);
      return snap;
    });
  }

  public async consumeSpell(playerId: string, spellId: SpellId): Promise<WalletSnapshot> {
    if (!SPELLS[spellId]) {
      throw new TradeError('Spell không tồn tại!', 400, 'INVALID_SPELL');
    }

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const qty = wallet.spells[spellId] || 0;
      if (qty <= 0) {
        throw new TradeError('Bạn đã hết Spell này! Hãy mua thêm bằng Gems.', 400, 'NO_SPELL_CHARGE');
      }
      wallet.spells[spellId] = qty - 1;
      wallet.version += 1;

      const snap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
      ]);
      return snap;
    });
  }

  // =========================================================================
  // --- CHRISTMAS EVENT: CANDY WALLET, RANDOM CRATE, PASS, SHOP & LEADERBOARD
  // =========================================================================

  public getCandyBalance(playerId: string): {
    wallet: WalletSnapshot;
    candyWallet: CandyWalletSnapshot;
    passState: ChristmasPassState;
    logs: CandyLogRecord[];
  } {
    const wallet = this.ensureWallet(playerId);
    return {
      wallet: this.toWalletSnapshot(wallet),
      candyWallet: this.toCandyWalletSnapshot(wallet),
      passState: this.toChristmasPassState(wallet),
      logs: this.candyLogs.filter((l) => l.playerId === playerId).slice(0, 30),
    };
  }

  public async adjustCandy(
    playerId: string,
    opts: {
      amount: number;
      source: string;
      requestId: string;
      matchToken?: string;
      won?: boolean;
      waveReached?: number;
      adminId?: string;
    },
  ): Promise<{
    candyWallet: CandyWalletSnapshot;
    wallet: WalletSnapshot;
    amountDelta: number;
    deduplicated: boolean;
  }> {
    const cleanReqId = String(opts.requestId || '').trim();
    if (!cleanReqId || cleanReqId.length < 4 || cleanReqId.length > 96) {
      throw new TradeError('Thiếu request_id hợp lệ cho giao dịch Candy.', 400, 'INVALID_REQUEST_ID');
    }

    const cacheKey = `${playerId}:${cleanReqId}`;
    const cached = this.candyAdjustCache.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        candyWallet: this.toCandyWalletSnapshot(this.ensureWallet(playerId)),
        wallet: this.getWallet(playerId),
        deduplicated: true,
      };
    }

    return this.withPlayerLock(playerId, () => {
      const cachedInLock = this.candyAdjustCache.get(cacheKey);
      if (cachedInLock) {
        return {
          ...cachedInLock,
          candyWallet: this.toCandyWalletSnapshot(this.ensureWallet(playerId)),
          wallet: this.getWallet(playerId),
          deduplicated: true,
        };
      }

      const wallet = this.ensureWallet(playerId);
      const walletBackup = {
        ...wallet,
        spells: { ...wallet.spells },
        christmasClaimedTiers: new Set(wallet.christmasClaimedTiers),
        christmasPurchasedShop: new Set(wallet.christmasPurchasedShop),
      };

      try {
        let delta = Math.trunc(Number(opts.amount));
        let source = String(opts.source || 'manual').trim().slice(0, 64) || 'manual';

        if (opts.matchToken) {
          const ticket = this.matchTickets.get(opts.matchToken);
          if (
            !ticket ||
            ticket.playerId !== playerId ||
            (ticket.mapId !== 'nightmare_realm' && ticket.mapId !== 'christmas_wonderland')
          ) {
            throw new TradeError('Mã trận Nightmare không hợp lệ.', 403, 'INVALID_MATCH_TOKEN');
          }
          if (ticket.consumed) {
            throw new TradeError('Trận Nightmare này đã nhận thưởng rồi.', 409, 'MATCH_ALREADY_CLAIMED');
          }
          ticket.consumed = true;
          const isNm = ticket.mapId === 'nightmare_realm';
          const totalW = isNm ? NIGHTMARE_TOTAL_WAVES : CHRISTMAS_TOTAL_WAVES;
          const winAmt = isNm ? NIGHTMARE_WIN_SHARDS : CHRISTMAS_WIN_CANDY;
          const partAmt = isNm ? NIGHTMARE_PARTIAL_SHARDS_PER_WAVE : CHRISTMAS_PARTIAL_CANDY_PER_WAVE;
          const wave = Math.max(0, Math.min(totalW, Math.floor(Number(opts.waveReached) || 0)));
          const isWin = Boolean(opts.won) && wave >= totalW;
          delta = isWin ? winAmt : Math.min(490, wave * partAmt);
          source = isWin
            ? isNm ? 'nightmare_wave50_victory' : 'christmas_wave50_victory'
            : isNm ? 'nightmare_wave_partial' : 'christmas_wave_partial';
          if (isWin) wallet.christmasWins += 1;
          wallet.christmasBestWave = Math.max(wallet.christmasBestWave, wave);
          wallet.christmasPassPoints += isWin ? 500 : wave * 10;
        }

        if (!Number.isSafeInteger(delta) || delta === 0) {
          throw new TradeError('Số lượng Candy thay đổi phải là số nguyên khác 0.', 400, 'INVALID_CANDY_AMOUNT');
        }

        const before = wallet.candy;
        const after = before + delta;
        if (after < 0) {
          throw new TradeError(
            `Không đủ Candy Christmas! Cần ${Math.abs(delta)}, hiện có ${before}.`,
            400,
            'INSUFFICIENT_CANDY',
          );
        }

        wallet.candy = after;
        if (delta > 0) {
          wallet.totalCandyEarned += delta;
          wallet.christmasPassPoints += delta;
        } else {
          wallet.totalCandySpent += Math.abs(delta);
        }
        wallet.christmasUpdatedAt = Date.now();
        wallet.version += 1;

        this.candyLogs.unshift({
          id: `clg_${crypto.randomBytes(6).toString('hex')}`,
          playerId,
          amountDelta: delta,
          balanceBefore: before,
          balanceAfter: after,
          source,
          requestId: cleanReqId,
          timestamp: Date.now(),
        });
        if (this.candyLogs.length > 3000) this.candyLogs.pop();

        this.pushAuditLog({
          category: 'CANDY',
          playerId,
          action: delta > 0 ? 'CANDY_CREDIT' : 'CANDY_DEBIT',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: 'Christmas',
          gemsDelta: 0,
          balanceBefore: before,
          balanceAfter: after,
          reason: `${opts.adminId ? `[Admin ${opts.adminId}] ` : ''}${source} (${delta > 0 ? '+' : ''}${delta} Candy)`,
          metadata: { requestId: cleanReqId, source },
        });

        const wSnap = this.toWalletSnapshot(wallet);
        const cSnap = this.toCandyWalletSnapshot(wallet);
        const res = {
          candyWallet: cSnap,
          wallet: wSnap,
          amountDelta: delta,
          deduplicated: false,
        };
        this.candyAdjustCache.set(cacheKey, res);
        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
        ]);
        return res;
      } catch (err) {
        Object.assign(wallet, walletBackup);
        throw err;
      }
    });
  }

  public async rollChristmasUnit(
    playerId: string,
    crateType: ChristmasCrateType,
    count: 1 | 5,
    requestId: string,
  ): Promise<ChristmasRollResponse> {
    const cleanReqId = String(requestId || '').trim();
    if (!cleanReqId || cleanReqId.length < 4 || cleanReqId.length > 96) {
      throw new TradeError('Thiếu request_id hợp lệ cho lượt quay Christmas.', 400, 'INVALID_REQUEST_ID');
    }
    const isNightmareCrate = crateType === 'shadow' || crateType === 'abyss';
    const crate = isNightmareCrate
      ? NIGHTMARE_CRATES[crateType]
      : CHRISTMAS_CRATES[crateType as 'snow' | 'krampus'];
    if (!crate) {
      throw new TradeError('Loại rương không hợp lệ (shadow | abyss).', 400, 'INVALID_CRATE_TYPE');
    }
    if (count !== 1 && count !== 5) {
      throw new TradeError('Chỉ hỗ trợ quay x1 hoặc x5.', 400, 'INVALID_ROLL_COUNT');
    }

    const cacheKey = `${playerId}:${cleanReqId}`;
    const cached = this.christmasRollCache.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        wallet: this.getWallet(playerId),
        candyWallet: this.toCandyWalletSnapshot(this.ensureWallet(playerId)),
        inventory: this.getPlayerInventory(playerId),
        history: this.getChristmasRollHistory(playerId, 30),
        deduplicated: true,
      };
    }

    const costCandy = count === 5 ? crate.costCandyMulti : crate.costCandySingle;

    return this.withPlayerLock(playerId, () => {
      const cachedInLock = this.christmasRollCache.get(cacheKey);
      if (cachedInLock) {
        return {
          ...cachedInLock,
          wallet: this.getWallet(playerId),
          candyWallet: this.toCandyWalletSnapshot(this.ensureWallet(playerId)),
          inventory: this.getPlayerInventory(playerId),
          history: this.getChristmasRollHistory(playerId, 30),
          deduplicated: true,
        };
      }

      const wallet = this.ensureWallet(playerId);
      if (wallet.candy < costCandy) {
        throw new TradeError(
          `Không đủ Candy Christmas! Cần ${costCandy} Candy, hiện có ${wallet.candy} Candy.`,
          400,
          'INSUFFICIENT_CANDY',
        );
      }

      const walletBackup = {
        ...wallet,
        spells: { ...wallet.spells },
        christmasClaimedTiers: new Set(wallet.christmasClaimedTiers),
        christmasPurchasedShop: new Set(wallet.christmasPurchasedShop),
      };
      const idxBackup = new Set(this.getOwnerIndexSet(playerId));
      const createdIds: string[] = [];

      try {
        const ownedBefore = new Set<UnitId>();
        for (const item of this.inventory.values()) {
          if (item.ownerId === playerId) ownedBefore.add(item.unitId);
        }

        const balanceBefore = wallet.candy;
        wallet.candy = balanceBefore - costCandy;
        if (wallet.candy < 0 || wallet.candy >= balanceBefore) {
          throw new TradeError('Phát hiện số dư Candy bất thường.', 500, 'CANDY_INVARIANT_FAILED');
        }
        wallet.totalCandySpent += costCandy;
        wallet.christmasUpdatedAt = Date.now();
        wallet.version += 1;

        const luckMultiplier = this.getActiveWeatherLuckMultiplier();
        const results: GachaResultItem[] = [];
        const createdItems: InventoryItemRecord[] = [];
        const now = Date.now();

        for (let i = 0; i < count; i++) {
          const rolledId = isNightmareCrate
            ? rollNightmareCrateUnit(crateType as 'shadow' | 'abyss', Math.random, luckMultiplier)
            : rollChristmasCrateUnit(crateType, Math.random, luckMultiplier);
          const wasOwned = ownedBefore.has(rolledId);
          ownedBefore.add(rolledId);
          const item = this.mintUnitForPlayer(
            playerId,
            rolledId,
            false,
            1,
            `Quay ${crate.name} (-${costCandy} Candy / x${count})`,
            { skipInvariantCheck: true },
          );
          createdIds.push(item.instanceId);
          createdItems.push({ ...item });
          results.push({
            unitId: rolledId,
            isNew: !wasOwned,
            duplicateCoinBonus: 0,
          });
          this.christmasRollHistory.unshift({
            id: `xroll_${crypto.randomBytes(6).toString('hex')}`,
            playerId,
            crateType,
            unitId: rolledId,
            unitName: item.name,
            rarity: item.rarity,
            unitIndex: item.unitIndex,
            costCandy: Math.round(costCandy / count),
            requestId: cleanReqId,
            timestamp: now,
          });
        }
        if (this.christmasRollHistory.length > 3000) {
          this.christmasRollHistory.length = 3000;
        }

        this.assertAntiDupeInvariant(playerId);

        this.candyLogs.unshift({
          id: `clg_${crypto.randomBytes(6).toString('hex')}`,
          playerId,
          amountDelta: -costCandy,
          balanceBefore,
          balanceAfter: wallet.candy,
          source: `roll_${crateType}_x${count}`,
          requestId: cleanReqId,
          timestamp: now,
        });

        this.pushAuditLog({
          category: 'CANDY',
          playerId,
          action: 'CHRISTMAS_RANDOM_ROLL',
          unitInstanceId: createdItems[0]?.instanceId || null,
          unitIndex: createdItems.map((c) => c.unitIndex).join(','),
          unitId: createdItems[0]?.unitId || null,
          unitName: createdItems.map((c) => c.name).join(', ').slice(0, 120),
          eventTag: isNightmareCrate ? 'Nightmare' : 'Christmas',
          gemsDelta: 0,
          balanceBefore,
          balanceAfter: wallet.candy,
          reason: `Quay ${crate.name} x${count} (-${costCandy} Mảnh Ác Mộng, luck x${luckMultiplier})`,
          metadata: { crateType, count, costCandy, luckMultiplier, requestId: cleanReqId },
        });

        const wSnap = this.toWalletSnapshot(wallet);
        const cSnap = this.toCandyWalletSnapshot(wallet);
        const invSnap = this.getPlayerInventory(playerId);
        const historySnap = this.getChristmasRollHistory(playerId, 30);

        const response: ChristmasRollResponse = {
          wallet: wSnap,
          candyWallet: cSnap,
          crateType,
          results,
          createdItems,
          inventory: invSnap,
          history: historySnap,
          costCandy,
          balanceBefore,
          balanceAfter: wallet.candy,
          luckMultiplier,
          deduplicated: false,
        };

        this.christmasRollCache.set(cacheKey, response);
        if (this.christmasRollCache.size > 5000) {
          const firstKey = this.christmasRollCache.keys().next().value;
          if (firstKey) this.christmasRollCache.delete(firstKey);
        }

        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
          {
            targetPlayerIds: [playerId],
            event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
          },
        ]);

        return response;
      } catch (err) {
        Object.assign(wallet, walletBackup);
        this.ownerIndexCache.set(playerId, idxBackup);
        for (const iid of createdIds) {
          this.inventory.delete(iid);
          this.itemOwnerCache.delete(iid);
        }
        throw err;
      }
    });
  }

  public getChristmasRollHistory(playerId: string, limit = 30): ChristmasRollRecord[] {
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit || 30)));
    return this.christmasRollHistory.filter((r) => r.playerId === playerId).slice(0, safeLimit);
  }

  public getChristmasLeaderboard(limit = 50): ChristmasLeaderboardEntry[] {
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit || 50)));
    const rows = Array.from(this.wallets.values())
      .filter((w) => w.christmasBestWave > 0 || w.totalCandyEarned > 0 || w.christmasWins > 0)
      .sort(
        (a, b) =>
          b.christmasBestWave - a.christmasBestWave ||
          b.christmasWins - a.christmasWins ||
          b.totalCandyEarned - a.totalCandyEarned,
      )
      .slice(0, safeLimit);

    return rows.map((w, idx) => ({
      rank: idx + 1,
      playerId: w.playerId,
      playerName: this.playerNames.get(w.playerId) || w.playerId,
      bestWave: w.christmasBestWave,
      wins: w.christmasWins,
      totalCandyEarned: w.totalCandyEarned,
      achievedAt: w.christmasUpdatedAt,
    }));
  }

  public async claimChristmasPassTier(
    playerId: string,
    tier: number,
  ): Promise<{
    item: InventoryItemRecord;
    wallet: WalletSnapshot;
    passState: ChristmasPassState;
  }> {
    const tierDef =
      NIGHTMARE_PASS_TIERS.find((t) => t.tier === Number(tier)) ||
      CHRISTMAS_PASS_TIERS.find((t) => t.tier === Number(tier));
    if (!tierDef) {
      throw new TradeError('Mốc Nightmare Pass không tồn tại.', 404, 'PASS_TIER_NOT_FOUND');
    }

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      if (wallet.christmasClaimedTiers.has(tierDef.tier)) {
        throw new TradeError(`Bạn đã nhận phần thưởng Tier ${tierDef.tier} rồi.`, 409, 'TIER_ALREADY_CLAIMED');
      }
      if (wallet.christmasPassPoints < tierDef.requiredPoints) {
        throw new TradeError(
          `Chưa đủ điểm sự kiện Nightmare! Cần ${tierDef.requiredPoints} điểm (hiện có ${wallet.christmasPassPoints}).`,
          400,
          'INSUFFICIENT_PASS_POINTS',
        );
      }

      wallet.christmasClaimedTiers.add(tierDef.tier);
      wallet.version += 1;
      const item = this.mintUnitForPlayer(
        playerId,
        tierDef.unitId,
        false,
        1,
        `Nhận mốc Nightmare Pass Tier ${tierDef.tier}`,
      );

      const wSnap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
        {
          targetPlayerIds: [playerId],
          event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
        },
      ]);

      return {
        item: { ...item },
        wallet: wSnap,
        passState: this.toChristmasPassState(wallet),
      };
    });
  }

  public async purchaseChristmasShopUnit(
    playerId: string,
    unitId: UnitId,
    currency: 'gems' | 'candy' = 'candy',
  ): Promise<{
    item: InventoryItemRecord;
    wallet: WalletSnapshot;
    candyWallet: CandyWalletSnapshot;
    passState: ChristmasPassState;
  }> {
    const shopDef =
      NIGHTMARE_SHOP_ITEMS.find((s) => s.unitId === unitId) ||
      CHRISTMAS_SHOP_ITEMS.find((s) => s.unitId === unitId);
    if (!shopDef) {
      throw new TradeError('Unit này không bán trong Nightmare Shop.', 404, 'SHOP_ITEM_NOT_FOUND');
    }

    return this.withPlayerLock(playerId, () => {
      const wallet = this.ensureWallet(playerId);
      const walletBackup = {
        ...wallet,
        spells: { ...wallet.spells },
        christmasClaimedTiers: new Set(wallet.christmasClaimedTiers),
        christmasPurchasedShop: new Set(wallet.christmasPurchasedShop),
      };

      try {
        if (currency === 'gems') {
          if (wallet.gemsAvailable < shopDef.gemCost) {
            throw new TradeError(
              `Không đủ Gems! Cần ${shopDef.gemCost} Gems, hiện có ${wallet.gemsAvailable} Gems.`,
              400,
              'INSUFFICIENT_GEMS',
            );
          }
          const before = wallet.gemsAvailable;
          wallet.gemsAvailable -= shopDef.gemCost;
          wallet.version += 1;
          this.pushAuditLog({
            category: 'GEMS',
            playerId,
            action: 'CHRISTMAS_SHOP_BUY',
            unitInstanceId: null,
            unitIndex: null,
            unitId,
            unitName: UNITS[unitId].name,
            eventTag: 'Christmas',
            gemsDelta: -shopDef.gemCost,
            balanceBefore: before,
            balanceAfter: wallet.gemsAvailable,
            reason: `Mua ${UNITS[unitId].name} tại Christmas Shop (-${shopDef.gemCost} Gems / ${shopDef.robuxDisplay})`,
          });
        } else {
          if (wallet.candy < shopDef.candyCost) {
            throw new TradeError(
              `Không đủ Candy Christmas! Cần ${shopDef.candyCost} Candy, hiện có ${wallet.candy} Candy.`,
              400,
              'INSUFFICIENT_CANDY',
            );
          }
          const before = wallet.candy;
          wallet.candy -= shopDef.candyCost;
          wallet.totalCandySpent += shopDef.candyCost;
          wallet.version += 1;
          this.candyLogs.unshift({
            id: `clg_${crypto.randomBytes(6).toString('hex')}`,
            playerId,
            amountDelta: -shopDef.candyCost,
            balanceBefore: before,
            balanceAfter: wallet.candy,
            source: `christmas_shop_${unitId}`,
            requestId: null,
            timestamp: Date.now(),
          });
          this.pushAuditLog({
            category: 'CANDY',
            playerId,
            action: 'CHRISTMAS_SHOP_BUY',
            unitInstanceId: null,
            unitIndex: null,
            unitId,
            unitName: UNITS[unitId].name,
            eventTag: 'Christmas',
            gemsDelta: 0,
            balanceBefore: before,
            balanceAfter: wallet.candy,
            reason: `Mua ${UNITS[unitId].name} tại Christmas Shop (-${shopDef.candyCost} Candy)`,
          });
        }

        wallet.christmasPurchasedShop.add(unitId);
        const item = this.mintUnitForPlayer(
          playerId,
          unitId,
          false,
          1,
          `Mua tại Christmas Shop (${shopDef.robuxDisplay})`,
        );

        const wSnap = this.toWalletSnapshot(wallet);
        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
          {
            targetPlayerIds: [playerId],
            event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
          },
        ]);

        return {
          item: { ...item },
          wallet: wSnap,
          candyWallet: this.toCandyWalletSnapshot(wallet),
          passState: this.toChristmasPassState(wallet),
        };
      } catch (err) {
        Object.assign(wallet, walletBackup);
        throw err;
      }
    });
  }

  // --- Audit Logs Query API ---

  public getAuditLogs(
    playerId: string,
    opts: {
      page?: number;
      limit?: number;
      category?: AuditLogCategory | 'ALL';
      action?: string;
      eventTag?: string;
      from?: number;
      to?: number;
      search?: string;
    },
  ): AuditLogPage {
    const page = Math.max(1, Math.floor(opts.page || 1));
    const limit = Math.min(50, Math.max(1, Math.floor(opts.limit || 10)));
    const q = opts.search?.trim().toLowerCase() || '';

    const filtered = this.auditLogs.filter((rec) => {
      if (rec.playerId !== playerId) return false;
      if (opts.category && opts.category !== 'ALL' && rec.category !== opts.category) return false;
      if (opts.action && opts.action !== 'ALL' && rec.action !== opts.action) return false;
      if (opts.eventTag && opts.eventTag !== 'ALL') {
        if (opts.eventTag === 'ANY_EVENT') {
          if (!rec.eventTag) return false;
        } else if (rec.eventTag !== opts.eventTag) {
          return false;
        }
      }
      if (opts.from && rec.timestamp < opts.from) return false;
      if (opts.to && rec.timestamp > opts.to) return false;
      if (
        q &&
        !rec.reason.toLowerCase().includes(q) &&
        !(rec.unitIndex || '').toLowerCase().includes(q) &&
        !(rec.unitName || '').toLowerCase().includes(q) &&
        !rec.action.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    return {
      items: filtered.slice(start, start + limit),
      total,
      page: safePage,
      limit,
      totalPages,
    };
  }

  public getAuditLogDetail(playerId: string, logId: string): AuditLogRecord | null {
    return this.auditLogs.find((rec) => rec.playerId === playerId && rec.id === logId) || null;
  }

  // --- Hidden Admin Verification, Rate Limiting & Admin Actions ---

  private getExpectedAdminHashHex(): string {
    const envHash = (process.env.ADMIN_SECRET_CMD_HASH || '').trim().toLowerCase();
    if (/^[0-9a-f]{64}$/.test(envHash)) {
      return envHash;
    }
    return DEFAULT_ADMIN_SECRET_CMD_HASH;
  }

  public tryUnlockAdmin(
    playerId: string,
    rawCommand: string,
    ip = 'unknown',
    device = 'unknown',
  ): { ok: true; session: AdminSessionInfo } | { ok: false; rateLimited: boolean; error: string } {
    const rateKey = `${playerId}:${ip}`;
    const now = Date.now();
    let bucket = this.adminRateLimits.get(rateKey);
    if (!bucket || now - bucket.windowStart > 60_000) {
      bucket = { failures: 0, windowStart: now, blockedUntil: 0 };
      this.adminRateLimits.set(rateKey, bucket);
    }

    if (bucket.blockedUntil > now) {
      return {
        ok: false,
        rateLimited: true,
        error: 'Quá nhiều lần thử lệnh bí mật. Vui lòng đợi 60 giây.',
      };
    }

    const expectedHex = this.getExpectedAdminHashHex();
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = crypto.createHash('sha256').update(rawCommand.trim(), 'utf8').digest();
    const matched =
      actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);

    if (!matched) {
      bucket.failures += 1;
      if (bucket.failures >= 5) {
        bucket.blockedUntil = now + 60_000;
      }
      this.pushAuditLog({
        category: 'ADMIN',
        playerId,
        action: 'ADMIN_UNLOCK_DENIED',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: 0,
        balanceBefore: null,
        balanceAfter: null,
        reason: `Sai lệnh kích hoạt Admin (lần ${bucket.failures}/5)`,
        metadata: { ip, device: device.slice(0, 80) },
      });
      return {
        ok: false,
        rateLimited: bucket.blockedUntil > now,
        error:
          bucket.blockedUntil > now
            ? 'Đã khóa thử lệnh 60s do nhập sai nhiều lần.'
            : 'Lệnh không hợp lệ.',
      };
    }

    // Success: reset limiter, upgrade session role, issue short-lived Admin Token & log access
    this.adminRateLimits.delete(rateKey);
    const meta = this.playerMeta.get(playerId);
    if (meta) {
      meta.role = 'SUPER_ADMIN';
      if (ip !== 'unknown') meta.ip = ip;
      if (device !== 'unknown') meta.device = device;
    }

    const adminToken = `adm_${crypto.randomBytes(24).toString('hex')}`;
    const session: InternalAdminSession = {
      adminToken,
      playerId,
      playerName: this.playerNames.get(playerId) || playerId,
      role: 'SUPER_ADMIN',
      ip,
      device,
      activatedAt: now,
      expiresAt: now + 2 * 60 * 60 * 1000,
    };
    this.adminSessions.set(adminToken, session);

    this.pushAuditLog({
      category: 'ADMIN',
      playerId,
      action: 'ADMIN_PANEL_ACTIVATED',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: null,
      eventTag: null,
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `Mở khóa Admin Panel thành công (${ip})`,
      metadata: {
        ip,
        device: device.slice(0, 100),
        activatedAt: now,
      },
    });

    return {
      ok: true,
      session: {
        adminToken: session.adminToken,
        playerId: session.playerId,
        playerName: session.playerName,
        role: session.role,
        activatedAt: session.activatedAt,
        expiresAt: session.expiresAt,
      },
    };
  }

  public grantEmailAdminSession(
    playerId: string,
    email: string,
    ip = 'unknown',
    device = 'unknown',
  ): AdminSessionInfo {
    const now = Date.now();
    for (const [token, existing] of this.adminSessions.entries()) {
      if (existing.playerId === playerId) {
        this.adminSessions.delete(token);
      }
    }

    const meta = this.playerMeta.get(playerId);
    if (meta) {
      meta.role = 'SUPER_ADMIN';
      if (ip !== 'unknown') meta.ip = ip;
      if (device !== 'unknown') meta.device = device;
    }

    const adminToken = `adm_${crypto.randomBytes(24).toString('hex')}`;
    const session: InternalAdminSession = {
      adminToken,
      playerId,
      playerName: this.playerNames.get(playerId) || playerId,
      role: 'SUPER_ADMIN',
      ip,
      device,
      activatedAt: now,
      expiresAt: now + 2 * 60 * 60 * 1000,
    };
    this.adminSessions.set(adminToken, session);

    this.pushAuditLog({
      category: 'ADMIN',
      playerId,
      action: 'ADMIN_PANEL_ACTIVATED',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: null,
      eventTag: null,
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `Tự động mở Admin Panel theo email xác thực (${email})`,
      metadata: {
        email,
        ip,
        device: device.slice(0, 100),
        activatedAt: now,
      },
    });

    return {
      adminToken: session.adminToken,
      playerId: session.playerId,
      playerName: session.playerName,
      role: session.role,
      activatedAt: session.activatedAt,
      expiresAt: session.expiresAt,
    };
  }

  public revokeAdminSessionsForPlayer(playerId: string): void {
    for (const [token, existing] of this.adminSessions.entries()) {
      if (existing.playerId === playerId) {
        this.adminSessions.delete(token);
      }
    }
    const meta = this.playerMeta.get(playerId);
    if (meta && meta.role !== 'PLAYER') {
      meta.role = 'PLAYER';
    }
  }

  public verifyAdminToken(playerId: string, adminToken: string): InternalAdminSession {
    const sess = this.adminSessions.get(adminToken);
    if (!sess || sess.playerId !== playerId || sess.role !== 'SUPER_ADMIN') {
      throw new TradeError('Không có quyền truy cập Admin Panel.', 403, 'ADMIN_FORBIDDEN');
    }
    if (Date.now() > sess.expiresAt) {
      this.adminSessions.delete(adminToken);
      throw new TradeError('Phiên Admin đã hết hạn, hãy kích hoạt lại.', 401, 'ADMIN_EXPIRED');
    }
    const meta = this.playerMeta.get(playerId);
    if (meta?.banned) {
      throw new TradeError('Tài khoản đang bị khóa.', 403, 'PLAYER_BANNED');
    }
    return sess;
  }

  public adminListPlayers(onlineIds: Set<string>): AdminPlayerOverview[] {
    const rows: AdminPlayerOverview[] = [];
    for (const wallet of this.wallets.values()) {
      const meta = this.playerMeta.get(wallet.playerId);
      rows.push({
        playerId: wallet.playerId,
        playerName: this.playerNames.get(wallet.playerId) || wallet.playerId,
        online: onlineIds.has(wallet.playerId),
        ip: meta?.ip || 'unknown',
        device: meta?.device || 'unknown',
        coins: wallet.coins,
        candy: wallet.candy,
        gemsAvailable: wallet.gemsAvailable,
        gemsFrozen: wallet.gemsFrozen,
        unitCount: this.getPlayerUnitCount(wallet.playerId),
        bestWave: meta?.bestWave || 0,
        banned: meta?.banned || false,
        banReason: meta?.banReason || null,
        role: meta?.role || 'PLAYER',
      });
    }
    rows.sort((a, b) => Number(b.online) - Number(a.online) || a.playerId.localeCompare(b.playerId));
    return rows;
  }

  public async adminGiveUnits(
    adminId: string,
    opts: {
      targetPlayerId: string;
      unitId: UnitId;
      quantity: number;
      level?: number;
      attackCooldownSec?: number | null;
      reason?: string;
    },
  ): Promise<{
    grantedCount: number;
    firstIndex: string;
    lastIndex: string;
    sampleItem: InventoryItemRecord;
    totalTargetUnits: number;
  }> {
    const def = UNITS[opts.unitId];
    if (!def) {
      throw new TradeError(`Unit "${opts.unitId}" không tồn tại.`, 404, 'UNIT_NOT_FOUND');
    }
    const qty = Math.floor(Number(opts.quantity));
    if (!Number.isSafeInteger(qty) || qty <= 0 || qty > 50_000) {
      throw new TradeError('Số lượng cấp phải từ 1 đến 50.000 mỗi lệnh.', 400, 'INVALID_QUANTITY');
    }
    const unitMax = Math.max(100, getUnitMaxLevel(opts.unitId));
    const level = Math.max(1, Math.min(unitMax, Math.floor(Number(opts.level) || 1)));
    const cooldown =
      opts.attackCooldownSec !== undefined && opts.attackCooldownSec !== null
        ? Number(opts.attackCooldownSec)
        : null;
    if (cooldown !== null && (!Number.isFinite(cooldown) || cooldown <= 0 || cooldown > 3600)) {
      throw new TradeError('Thời gian đánh phải > 0 giây (0.02s - 3600s).', 400, 'INVALID_ATTACK_SPEED');
    }

    return this.withPlayerLock(opts.targetPlayerId, () => {
      const wallet = this.ensureWallet(opts.targetPlayerId);
      const walletBackup = { ...wallet, spells: { ...wallet.spells } };
      const idxBackup = new Set(this.getOwnerIndexSet(opts.targetPlayerId));
      const createdIds: string[] = [];

      try {
        let firstItem: InventoryItemRecord | null = null;
        let lastItem: InventoryItemRecord | null = null;

        for (let i = 0; i < qty; i++) {
          const item = this.mintUnitForPlayer(
            opts.targetPlayerId,
            opts.unitId,
            false,
            level,
            opts.reason || `Admin ${adminId} cấp Unit`,
            {
              attackCooldownSec: cooldown,
              skipInvariantCheck: true,
              skipAuditLog: true,
              maxLevelCap: unitMax,
            },
          );
          createdIds.push(item.instanceId);
          if (!firstItem) firstItem = item;
          lastItem = item;
        }

        this.assertAntiDupeInvariant(opts.targetPlayerId);

        const reason =
          opts.reason?.trim() ||
          `Admin cấp x${qty} ${def.name} (LV ${level}${cooldown ? `, ${cooldown}s/đòn` : ''})`;

        this.pushAuditLog({
          category: 'ADMIN',
          playerId: opts.targetPlayerId,
          action: 'ADMIN_GIVE_UNIT',
          unitInstanceId: firstItem!.instanceId,
          unitIndex: qty === 1 ? firstItem!.unitIndex : `${firstItem!.unitIndex}..${lastItem!.unitIndex}`,
          unitId: def.id,
          unitName: def.name,
          eventTag: def.eventTag,
          gemsDelta: 0,
          balanceBefore: null,
          balanceAfter: null,
          reason,
          metadata: {
            adminId,
            quantity: qty,
            level,
            attackCooldownSec: firstItem!.attackCooldownSec || null,
          },
        });

        const totalTargetUnits = this.getPlayerUnitCount(opts.targetPlayerId);
        this.emitEvents([
          {
            targetPlayerIds: [opts.targetPlayerId],
            event: {
              type: 'inventory:updated',
              playerId: opts.targetPlayerId,
              totalUnits: totalTargetUnits,
            },
          },
        ]);

        return {
          grantedCount: qty,
          firstIndex: firstItem!.unitIndex,
          lastIndex: lastItem!.unitIndex,
          sampleItem: { ...firstItem! },
          totalTargetUnits,
        };
      } catch (err) {
        Object.assign(wallet, walletBackup);
        this.ownerIndexCache.set(opts.targetPlayerId, idxBackup);
        for (const iid of createdIds) {
          this.inventory.delete(iid);
          this.itemOwnerCache.delete(iid);
        }
        throw err;
      }
    });
  }

  public async adminGiveGems(
    adminId: string,
    opts: { targetPlayerId: string; amount: number; reason: string },
  ): Promise<{ wallet: WalletSnapshot; actualDelta: number }> {
    const amount = Math.floor(Number(opts.amount));
    if (!Number.isSafeInteger(amount) || amount === 0) {
      throw new TradeError('Số Gems điều chỉnh phải là số nguyên khác 0.', 400, 'INVALID_GEMS');
    }
    const cleanReason = opts.reason?.trim().slice(0, 160) || `Admin (${adminId}) điều chỉnh Gems`;

    return this.withPlayerLock(opts.targetPlayerId, () => {
      const wallet = this.ensureWallet(opts.targetPlayerId);
      const before = wallet.gemsAvailable;
      const next = Math.max(0, before + amount);
      const actualDelta = next - before;

      wallet.gemsAvailable = next;
      wallet.version += 1;

      this.pushAuditLog({
        category: 'GEMS',
        playerId: opts.targetPlayerId,
        action: actualDelta >= 0 ? 'ADMIN_GEMS_CREDIT' : 'ADMIN_GEMS_DEBIT',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: actualDelta,
        balanceBefore: before,
        balanceAfter: wallet.gemsAvailable,
        reason: `[Admin ${adminId}] ${cleanReason}`,
        metadata: { adminId, requestedAmount: amount },
      });

      const snap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        {
          targetPlayerIds: [opts.targetPlayerId],
          event: { type: 'wallet:updated', playerId: opts.targetPlayerId, wallet: snap },
        },
      ]);
      return { wallet: snap, actualDelta };
    });
  }

  public adminGiveBattleMoney(
    adminId: string,
    opts: { targetPlayerId: string; amount: number; reason?: string },
  ): { playerId: string; amount: number; reason: string } {
    const rawAmount = Number(opts.amount);
    if (!Number.isFinite(rawAmount) || rawAmount === 0) {
      throw new TradeError('Số Money ($ trận) phải là số hợp lệ khác 0.', 400, 'INVALID_MONEY');
    }
    const amount = Math.round(rawAmount);
    const cleanReason =
      opts.reason?.trim().slice(0, 160) || `Admin (${adminId}) cấp Tiền Trận không giới hạn`;

    this.ensureWallet(opts.targetPlayerId);
    this.pushAuditLog({
      category: 'ADMIN',
      playerId: opts.targetPlayerId,
      action: 'ADMIN_GIVE_MONEY',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: null,
      eventTag: null,
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Cấp ${amount >= 0 ? '+' : ''}$${amount} Tiền Trận: ${cleanReason}`,
      metadata: { adminId, amount },
    });

    this.emitEvents([
      {
        targetPlayerIds: [opts.targetPlayerId],
        event: {
          type: 'admin:add_money',
          playerId: opts.targetPlayerId,
          amount,
          reason: cleanReason,
        },
      },
    ]);
    return { playerId: opts.targetPlayerId, amount, reason: cleanReason };
  }

  public async adminRevokeUnit(
    adminId: string,
    instanceId: string,
    reason = 'Admin thu hồi Unit',
  ): Promise<{ playerId: string; revokedIndex: string; unitName: string }> {
    const item = this.inventory.get(instanceId);
    if (!item) {
      throw new TradeError('Không tìm thấy Unit trong hệ thống.', 404, 'ITEM_NOT_FOUND');
    }
    const ownerId = item.ownerId;
    return this.withPlayerLock(ownerId, () => {
      const current = this.inventory.get(instanceId);
      if (!current || current.ownerId !== ownerId) {
        throw new TradeError('Unit không còn tồn tại.', 404, 'ITEM_NOT_FOUND');
      }
      if (current.lockedByTradeId) {
        throw new TradeError(
          `Unit đang bị khóa trong Trade #${current.lockedByTradeId}, hãy hủy Trade trước.`,
          409,
          'ITEM_LOCKED',
        );
      }

      const indexSet = this.getOwnerIndexSet(ownerId);
      indexSet.delete(current.unitIndexNum);
      this.inventory.delete(instanceId);
      this.itemOwnerCache.delete(instanceId);
      this.assertAntiDupeInvariant(ownerId);

      this.pushAuditLog({
        category: 'ADMIN',
        playerId: ownerId,
        action: 'ADMIN_UNIT_REVOKED',
        unitInstanceId: instanceId,
        unitIndex: current.unitIndex,
        unitId: current.unitId,
        unitName: current.name,
        eventTag: current.eventTag,
        gemsDelta: 0,
        balanceBefore: null,
        balanceAfter: null,
        reason: `[Admin ${adminId}] ${reason}`,
        metadata: { adminId },
      });

      this.emitEvents([
        {
          targetPlayerIds: [ownerId],
          event: {
            type: 'inventory:updated',
            playerId: ownerId,
            totalUnits: this.getPlayerUnitCount(ownerId),
          },
        },
      ]);

      return { playerId: ownerId, revokedIndex: current.unitIndex, unitName: current.name };
    });
  }

  public adminModeratePlayer(
    adminId: string,
    targetPlayerId: string,
    action: 'kick' | 'ban' | 'unban',
    reason: string,
  ): { playerId: string; ip: string; banned: boolean; action: 'kick' | 'ban' | 'unban' } {
    if (adminId === targetPlayerId && action !== 'unban') {
      throw new TradeError('Không thể tự kick/ban chính mình.', 400, 'SELF_MODERATE');
    }
    const meta = this.playerMeta.get(targetPlayerId);
    if (!meta) {
      throw new TradeError('Không tìm thấy người chơi.', 404, 'PLAYER_NOT_FOUND');
    }

    const cleanReason =
      reason.trim().slice(0, 140) ||
      (action === 'ban'
        ? 'Tài khoản bị khóa bởi Admin.'
        : action === 'kick'
          ? 'Bạn đã bị ngắt kết nối bởi Admin.'
          : 'Đã gỡ khóa tài khoản.');

    const adminMeta = this.playerMeta.get(adminId);
    const isLoopbackIp =
      meta.ip === '127.0.0.1' || meta.ip === '::1' || meta.ip === '::ffff:127.0.0.1' || meta.ip === 'localhost';
    const sharesAdminIp = Boolean(adminMeta?.ip && meta.ip === adminMeta.ip);

    if (action === 'ban') {
      meta.banned = true;
      meta.banReason = cleanReason;
      if (meta.ip && meta.ip !== 'unknown' && !isLoopbackIp && !sharesAdminIp) {
        this.bannedIps.add(meta.ip);
      }
    } else if (action === 'unban') {
      meta.banned = false;
      meta.banReason = null;
      if (meta.ip && meta.ip !== 'unknown') {
        this.bannedIps.delete(meta.ip);
      }
    }

    this.pushAuditLog({
      category: 'ADMIN',
      playerId: targetPlayerId,
      action: `ADMIN_PLAYER_${action.toUpperCase()}`,
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: null,
      eventTag: null,
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] ${cleanReason}`,
      metadata: { adminId, action, ip: meta.ip },
    });

    this.emitEvents([
      {
        targetPlayerIds: [targetPlayerId],
        event: { type: 'player:moderated', playerId: targetPlayerId, action, reason: cleanReason },
      },
    ]);

    return { playerId: targetPlayerId, ip: meta.ip, banned: meta.banned, action };
  }

  // --- Player Mailbox System (ACID + Idempotent Claim) ---

  private createSingleMailInternal(
    recipientId: string,
    spec: {
      senderName: string;
      title: string;
      body: string;
      gems: number;
      coins: number;
      units: MailUnitAttachment[];
      createdAt: number;
      expireAt: number;
    },
  ): MailRecord {
    const mail: MailRecord = {
      id: `mail_${crypto.randomBytes(6).toString('hex')}`,
      recipientId,
      senderName: spec.senderName,
      title: spec.title,
      body: spec.body,
      gems: spec.gems,
      coins: spec.coins,
      units: spec.units.map((u) => ({ ...u })),
      createdAt: spec.createdAt,
      expireAt: spec.expireAt,
      read: false,
      claimed: false,
      claimedAt: null,
      status: 'unread',
    };
    this.mails.set(mail.id, mail);
    return mail;
  }

  private resolveMailStatus(m: MailRecord, now = Date.now()): MailStatus {
    if (m.claimed) return 'claimed';
    if (now > m.expireAt) return 'expired';
    return m.read ? 'read' : 'unread';
  }

  public sendAdminMail(
    adminId: string,
    opts: {
      recipientId: string | 'ALL';
      title: string;
      body: string;
      gems?: number;
      coins?: number;
      units?: MailUnitAttachment[];
      expireHours?: number;
    },
  ): { sentCount: number; mailIds: string[] } {
    const title = opts.title.trim().slice(0, 80);
    const body = opts.body.trim().slice(0, 500);
    if (!title || !body) {
      throw new TradeError('Tiêu đề và nội dung thư không được để trống.', 400, 'INVALID_MAIL');
    }

    const gems = Math.max(0, Math.floor(Number(opts.gems) || 0));
    const coins = Math.max(0, Math.floor(Number(opts.coins) || 0));
    const cleanUnits: MailUnitAttachment[] = [];

    for (const u of opts.units || []) {
      const def = UNITS[u.unitId];
      if (!def) {
        throw new TradeError(`Unit "${u.unitId}" không hợp lệ trong quà đính kèm.`, 400, 'INVALID_UNIT');
      }
      const quantity = Math.max(1, Math.min(10000, Math.floor(Number(u.quantity) || 1)));
      const maxLv = Math.max(100, getUnitMaxLevel(u.unitId));
      const level = Math.max(1, Math.min(maxLv, Math.floor(Number(u.level) || 1)));
      const attackCooldownSec =
        u.attackCooldownSec && Number.isFinite(u.attackCooldownSec) && u.attackCooldownSec > 0
          ? Number(Math.max(0.02, Math.min(3600, u.attackCooldownSec)).toFixed(3))
          : null;
      cleanUnits.push({
        unitId: u.unitId,
        unitName: def.name,
        quantity,
        level,
        attackCooldownSec,
      });
    }

    const now = Date.now();
    const expireHours = Math.max(1, Math.min(720, Number(opts.expireHours) || 168));
    const expireAt = now + expireHours * 60 * 60 * 1000;
    const spec = {
      senderName: 'Admin',
      title,
      body,
      gems,
      coins,
      units: cleanUnits,
      createdAt: now,
      expireAt,
    };

    const mailIds: string[] = [];
    const events: TradeStoreEvent[] = [];

    if (opts.recipientId === 'ALL') {
      const template: BroadcastMailTemplate = {
        templateId: `mtpl_${crypto.randomBytes(5).toString('hex')}`,
        ...spec,
        deliveredTo: new Set<string>(),
      };
      for (const pid of this.wallets.keys()) {
        template.deliveredTo.add(pid);
        const mail = this.createSingleMailInternal(pid, spec);
        mailIds.push(mail.id);
        events.push({
          targetPlayerIds: [pid],
          event: { type: 'mail:received', mail: { ...mail } },
        });
      }
      this.broadcastMailTemplates.push(template);
    } else {
      this.ensureWallet(opts.recipientId);
      const mail = this.createSingleMailInternal(opts.recipientId, spec);
      mailIds.push(mail.id);
      events.push({
        targetPlayerIds: [opts.recipientId],
        event: { type: 'mail:received', mail: { ...mail } },
      });
    }

    this.pushAuditLog({
      category: 'MAIL',
      playerId: opts.recipientId === 'ALL' ? adminId : opts.recipientId,
      action: 'ADMIN_MAIL_SENT',
      unitInstanceId: null,
      unitIndex: null,
      unitId: cleanUnits[0]?.unitId || null,
      unitName: cleanUnits.map((u) => `${u.unitName} x${u.quantity}`).join(', ') || null,
      eventTag: null,
      gemsDelta: gems,
      coinsDelta: coins,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Gửi thư "${title}" tới ${opts.recipientId} (+${gems} Gems, +${coins} Xu)`,
    });

    if (events.length > 0) {
      this.emitEvents(events);
    }
    return { sentCount: mailIds.length, mailIds };
  }

  public getMailbox(playerId: string, page = 1, limit = 10): MailPage {
    const now = Date.now();
    const list: MailRecord[] = [];
    let unreadCount = 0;
    let unclaimedCount = 0;

    for (const m of this.mails.values()) {
      if (m.recipientId !== playerId) continue;
      const status = this.resolveMailStatus(m, now);
      if (!m.read && status !== 'expired') unreadCount += 1;
      if (!m.claimed && status !== 'expired' && (m.gems > 0 || m.coins > 0 || m.units.length > 0)) {
        unclaimedCount += 1;
      }
      list.push({ ...m, status });
    }

    list.sort((a, b) => b.createdAt - a.createdAt);
    const safeLimit = Math.min(50, Math.max(1, Math.floor(limit)));
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    const safePage = Math.min(Math.max(1, Math.floor(page)), totalPages);
    const start = (safePage - 1) * safeLimit;

    return {
      items: list.slice(start, start + safeLimit),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      unreadCount,
      unclaimedCount,
    };
  }

  public markMailRead(playerId: string, mailId: string): MailRecord {
    const mail = this.mails.get(mailId);
    if (!mail || mail.recipientId !== playerId) {
      throw new TradeError('Không tìm thấy thư.', 404, 'MAIL_NOT_FOUND');
    }
    mail.read = true;
    return { ...mail, status: this.resolveMailStatus(mail) };
  }

  private applyMailClaimInternal(playerId: string, mail: MailRecord, wallet: InternalWallet) {
    if (mail.gems > 0) {
      const before = wallet.gemsAvailable;
      wallet.gemsAvailable += mail.gems;
      wallet.version += 1;
      this.pushAuditLog({
        category: 'GEMS',
        playerId,
        action: 'MAIL_GEMS_CLAIMED',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: mail.gems,
        balanceBefore: before,
        balanceAfter: wallet.gemsAvailable,
        reason: `Nhận quà Hộp Thư "${mail.title}" (+${mail.gems} Gems)`,
        metadata: { mailId: mail.id },
      });
    }

    if (mail.coins > 0) {
      const beforeCoins = wallet.coins;
      wallet.coins += mail.coins;
      wallet.version += 1;
      this.pushAuditLog({
        category: 'COINS',
        playerId,
        action: 'MAIL_COINS_CLAIMED',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: null,
        eventTag: null,
        gemsDelta: 0,
        coinsDelta: mail.coins,
        balanceBefore: beforeCoins,
        balanceAfter: wallet.coins,
        reason: `Nhận quà Hộp Thư "${mail.title}" (+${mail.coins} Xu)`,
        metadata: { mailId: mail.id },
      });
    }

    const grantedItems: InventoryItemRecord[] = [];
    for (const att of mail.units) {
      for (let i = 0; i < att.quantity; i++) {
        const it = this.mintUnitForPlayer(
          playerId,
          att.unitId,
          false,
          att.level,
          `Nhận quà Hộp Thư "${mail.title}"`,
          {
            attackCooldownSec: att.attackCooldownSec ?? null,
            skipInvariantCheck: true,
            skipAuditLog: att.quantity > 5,
            maxLevelCap: Math.max(100, getUnitMaxLevel(att.unitId)),
          },
        );
        grantedItems.push(it);
      }
      if (att.quantity > 5) {
        this.pushAuditLog({
          category: 'MAIL',
          playerId,
          action: 'MAIL_UNITS_CLAIMED',
          unitInstanceId: grantedItems[0]?.instanceId || null,
          unitIndex: `${grantedItems[0]?.unitIndex}..${grantedItems[grantedItems.length - 1]?.unitIndex}`,
          unitId: att.unitId,
          unitName: UNITS[att.unitId]?.name || att.unitId,
          eventTag: UNITS[att.unitId]?.eventTag || null,
          gemsDelta: 0,
          balanceBefore: null,
          balanceAfter: null,
          reason: `Nhận x${att.quantity} ${UNITS[att.unitId]?.name || att.unitId} từ thư "${mail.title}"`,
          metadata: { mailId: mail.id, quantity: att.quantity, level: att.level },
        });
      }
    }

    this.assertAntiDupeInvariant(playerId);
    mail.read = true;
    mail.claimed = true;
    mail.claimedAt = Date.now();
    mail.status = 'claimed';
    return grantedItems;
  }

  public async claimMail(
    playerId: string,
    mailId: string,
  ): Promise<{ mail: MailRecord; wallet: WalletSnapshot; grantedItems: InventoryItemRecord[] }> {
    return this.withPlayerLock(playerId, () => {
      const mail = this.mails.get(mailId);
      if (!mail || mail.recipientId !== playerId) {
        throw new TradeError('Không tìm thấy thư.', 404, 'MAIL_NOT_FOUND');
      }
      if (mail.claimed) {
        throw new TradeError('Quà trong thư này đã được nhận rồi (Idempotent).', 409, 'ALREADY_CLAIMED');
      }
      const now = Date.now();
      if (now > mail.expireAt) {
        throw new TradeError('Thư đã hết hạn nhận quà.', 400, 'MAIL_EXPIRED');
      }

      const wallet = this.ensureWallet(playerId);
      const grantedItems = this.applyMailClaimInternal(playerId, mail, wallet);
      const snap = this.toWalletSnapshot(wallet);

      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
        {
          targetPlayerIds: [playerId],
          event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
        },
      ]);

      return { mail: { ...mail }, wallet: snap, grantedItems };
    });
  }

  public async claimAllMails(playerId: string): Promise<{
    claimedCount: number;
    gemsClaimed: number;
    coinsClaimed: number;
    unitsClaimed: number;
    wallet: WalletSnapshot;
  }> {
    return this.withPlayerLock(playerId, () => {
      const now = Date.now();
      const wallet = this.ensureWallet(playerId);
      let claimedCount = 0;
      let gemsClaimed = 0;
      let coinsClaimed = 0;
      let unitsClaimed = 0;

      for (const mail of this.mails.values()) {
        if (mail.recipientId !== playerId || mail.claimed || now > mail.expireAt) continue;
        if (mail.gems === 0 && mail.coins === 0 && mail.units.length === 0) {
          mail.read = true;
          continue;
        }
        const items = this.applyMailClaimInternal(playerId, mail, wallet);
        claimedCount += 1;
        gemsClaimed += mail.gems;
        coinsClaimed += mail.coins;
        unitsClaimed += items.length;
      }

      const snap = this.toWalletSnapshot(wallet);
      if (claimedCount > 0) {
        this.emitEvents([
          { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: snap } },
          {
            targetPlayerIds: [playerId],
            event: { type: 'inventory:updated', playerId, totalUnits: this.getPlayerUnitCount(playerId) },
          },
        ]);
      }

      return { claimedCount, gemsClaimed, coinsClaimed, unitsClaimed, wallet: snap };
    });
  }

  // --- Global Endless Wave Leaderboard & Season Reset ---

  private buildSortedLeaderboard(map: Map<string, InternalLeaderboardRecord>): LeaderboardEntry[] {
    const arr = Array.from(map.values()).sort((a, b) => {
      if (b.bestWave !== a.bestWave) return b.bestWave - a.bestWave;
      return a.achievedAt - b.achievedAt;
    });
    return arr.map((item, idx) => ({
      rank: idx + 1,
      playerId: item.playerId,
      playerName: this.playerNames.get(item.playerId) || item.playerName,
      bestWave: item.bestWave,
      achievedAt: item.achievedAt,
      mapId: item.mapId,
      seasonId: item.seasonId,
    }));
  }

  public getLeaderboard(
    playerId: string,
    opts?: { seasonId?: string; limit?: number },
  ): LeaderboardResponse {
    const limit = Math.min(100, Math.max(1, Math.floor(opts?.limit || 50)));
    const seasonId = opts?.seasonId || this.currentSeasonId;

    const availableSeasons = [
      { id: this.currentSeasonId, name: this.currentSeasonName, archivedAt: null },
      ...this.archivedSeasons.map((s) => ({
        id: s.id,
        name: s.name,
        archivedAt: s.archivedAt,
      })),
    ];

    if (seasonId === this.currentSeasonId) {
      const sorted = this.buildSortedLeaderboard(this.currentLeaderboard);
      const myEntry = sorted.find((e) => e.playerId === playerId) || null;
      return {
        seasonId: this.currentSeasonId,
        seasonName: this.currentSeasonName,
        availableSeasons,
        entries: sorted.slice(0, limit),
        myEntry,
      };
    }

    const archived = this.archivedSeasons.find((s) => s.id === seasonId);
    if (!archived) {
      throw new TradeError('Không tìm thấy mùa giải BXH.', 404, 'SEASON_NOT_FOUND');
    }
    return {
      seasonId: archived.id,
      seasonName: archived.name,
      availableSeasons,
      entries: archived.entries.slice(0, limit),
      myEntry: archived.entries.find((e) => e.playerId === playerId) || null,
    };
  }

  public getWealthLeaderboard(
    playerId: string,
    category: WealthLeaderboardCategory,
    limit = 50,
  ): WealthLeaderboardResponse {
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit || 50)));
    const rows = Array.from(this.wallets.values()).map((w) => {
      const meta = this.playerMeta.get(w.playerId);
      const value =
        category === 'gems' ? w.gemsAvailable : category === 'candy' ? w.candy : w.coins;
      return {
        playerId: w.playerId,
        playerName: this.playerNames.get(w.playerId) || meta?.name || 'Chỉ Huy',
        coins: w.coins,
        gemsAvailable: w.gemsAvailable,
        candy: w.candy,
        totalCandyEarned: w.totalCandyEarned,
        bestWave: meta?.bestWave ?? 0,
        value,
      };
    });

    rows.sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      if (category === 'candy' && b.totalCandyEarned !== a.totalCandyEarned) {
        return b.totalCandyEarned - a.totalCandyEarned;
      }
      if (b.gemsAvailable !== a.gemsAvailable) return b.gemsAvailable - a.gemsAvailable;
      if (b.coins !== a.coins) return b.coins - a.coins;
      if (b.bestWave !== a.bestWave) return b.bestWave - a.bestWave;
      return a.playerId.localeCompare(b.playerId);
    });

    const ranked: WealthLeaderboardEntry[] = rows.map((row, idx) => ({
      rank: idx + 1,
      ...row,
    }));

    return {
      category,
      entries: ranked.slice(0, safeLimit),
      myEntry: ranked.find((e) => e.playerId === playerId) || null,
      totalPlayers: ranked.length,
    };
  }

  public adminResetLeaderboardSeason(
    adminId: string,
    newSeasonName?: string,
  ): { previousSeasonId: string; newSeasonId: string; newSeasonName: string } {
    const now = Date.now();
    const sorted = this.buildSortedLeaderboard(this.currentLeaderboard);
    this.archivedSeasons.unshift({
      id: this.currentSeasonId,
      name: this.currentSeasonName,
      archivedAt: now,
      entries: sorted,
    });

    const previousSeasonId = this.currentSeasonId;
    this.seasonSeq += 1;
    this.currentSeasonId = `season_${this.seasonSeq}`;
    this.currentSeasonName =
      newSeasonName?.trim().slice(0, 60) || `Mùa ${this.seasonSeq} — Đấu Trường Vô Tận`;
    this.currentLeaderboard.clear();

    this.pushAuditLog({
      category: 'ADMIN',
      playerId: adminId,
      action: 'LEADERBOARD_SEASON_RESET',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: null,
      eventTag: null,
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Reset BXH sang ${this.currentSeasonName}`,
    });

    this.emitEvents([
      {
        targetPlayerIds: 'ALL',
        event: { type: 'leaderboard:updated', seasonId: this.currentSeasonId, entries: [] },
      },
    ]);

    return {
      previousSeasonId,
      newSeasonId: this.currentSeasonId,
      newSeasonName: this.currentSeasonName,
    };
  }

  // --- Core Trade Flow ---

  private getActiveTradeForPlayer(playerId: string): InternalTrade | undefined {
    for (const trade of this.trades.values()) {
      if (
        (trade.sideA.playerId === playerId || trade.sideB.playerId === playerId) &&
        (trade.status === 'PENDING' ||
          trade.status === 'ACTIVE' ||
          trade.status === 'LOCKED' ||
          trade.status === 'CONFIRMED')
      ) {
        return trade;
      }
    }
    return undefined;
  }

  private getSide(trade: InternalTrade, playerId: string): InternalSide {
    if (trade.sideA.playerId === playerId) return trade.sideA;
    if (trade.sideB.playerId === playerId) return trade.sideB;
    throw new TradeError('Bạn không thuộc phiên giao dịch này.', 403, 'FORBIDDEN');
  }

  private getOtherSide(trade: InternalTrade, playerId: string): InternalSide {
    return trade.sideA.playerId === playerId ? trade.sideB : trade.sideA;
  }

  private appendLog(trade: InternalTrade, actorId: string, action: string, detail: string) {
    trade.logs.push({
      ts: Date.now(),
      actorId,
      actorName: this.playerNames.get(actorId) || actorId,
      action,
      detail,
    });
    if (trade.logs.length > 80) {
      trade.logs.shift();
    }
  }

  private resetLocksIfNeeded(trade: InternalTrade, actorId: string, reason: string) {
    if (trade.sideA.locked || trade.sideB.locked || trade.sideA.confirmed || trade.sideB.confirmed) {
      trade.sideA.locked = false;
      trade.sideB.locked = false;
      trade.sideA.confirmed = false;
      trade.sideB.confirmed = false;
      trade.status = 'ACTIVE';
      this.appendLog(trade, actorId, 'AUTO_UNLOCK', reason);
    }
  }

  private serializeSide(side: InternalSide): TradeSideState {
    const items: InventoryItemRecord[] = [];
    let est = side.gems;
    for (const iid of side.itemInstanceIds) {
      const item = this.inventory.get(iid);
      if (item) {
        items.push({ ...item });
        est += item.estimatedValue * item.quantity;
      }
    }
    return {
      playerId: side.playerId,
      playerName: this.playerNames.get(side.playerId) || side.playerName,
      items,
      gems: side.gems,
      locked: side.locked,
      confirmed: side.confirmed,
      estimatedTotalValue: est,
    };
  }

  private serializeTrade(trade: InternalTrade): TradeSessionSnapshot {
    return {
      id: trade.id,
      status: trade.status,
      sideA: this.serializeSide(trade.sideA),
      sideB: this.serializeSide(trade.sideB),
      feeRate: TRADE_CONFIG.TRADE_FEE_RATE,
      maxGemsPerTrade: TRADE_CONFIG.MAX_GEMS_PER_TRADE,
      maxSlotsPerSide: TRADE_CONFIG.MAX_SLOTS_PER_SIDE,
      expiresAt: trade.expiresAt,
      createdAt: trade.createdAt,
      updatedAt: trade.updatedAt,
      failureReason: trade.failureReason,
      logs: [...trade.logs],
    };
  }

  public resolveTargetPlayer(
    query: string,
    onlinePlayers: { id: string; name: string }[],
  ): { id: string; name: string } | null {
    const q = query.trim();
    if (!q) return null;
    const byId = onlinePlayers.find((p) => p.id.toLowerCase() === q.toLowerCase());
    if (byId) return byId;
    const byExactName = onlinePlayers.find((p) => p.name.toLowerCase() === q.toLowerCase());
    if (byExactName) return byExactName;
    const byPartial = onlinePlayers.find((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    return byPartial || null;
  }

  public async createInvite(fromId: string, toId: string): Promise<TradeSessionSnapshot> {
    if (fromId === toId) {
      throw new TradeError('Không thể tự giao dịch với chính mình.', 400, 'SELF_TRADE');
    }

    return this.withPlayersLock([fromId, toId], () => {
      this.ensureWallet(fromId);
      this.ensureWallet(toId);

      if (this.getActiveTradeForPlayer(fromId)) {
        throw new TradeError('Bạn đang có một lời mời hoặc phiên giao dịch khác.', 409, 'BUSY_SENDER');
      }
      if (this.getActiveTradeForPlayer(toId)) {
        throw new TradeError('Đối phương đang bận trong một giao dịch khác.', 409, 'BUSY_TARGET');
      }

      const now = Date.now();
      const trade: InternalTrade = {
        id: `tr_${crypto.randomBytes(6).toString('hex')}`,
        status: 'PENDING',
        sideA: {
          playerId: fromId,
          playerName: this.playerNames.get(fromId) || fromId,
          itemInstanceIds: [],
          gems: 0,
          locked: false,
          confirmed: false,
        },
        sideB: {
          playerId: toId,
          playerName: this.playerNames.get(toId) || toId,
          itemInstanceIds: [],
          gems: 0,
          locked: false,
          confirmed: false,
        },
        expiresAt: now + TRADE_CONFIG.INVITE_TIMEOUT_MS,
        createdAt: now,
        updatedAt: now,
        failureReason: null,
        logs: [],
      };

      this.appendLog(
        trade,
        fromId,
        'INVITE_SENT',
        `Gửi lời mời giao dịch tới ${trade.sideB.playerName}`,
      );
      this.trades.set(trade.id, trade);

      const snap = this.serializeTrade(trade);
      this.emitEvents([
        { targetPlayerIds: [fromId, toId], event: { type: 'trade:invited', trade: snap } },
      ]);
      return snap;
    });
  }

  public async respondInvite(
    tradeId: string,
    actorId: string,
    accept: boolean,
  ): Promise<TradeSessionSnapshot> {
    const existing = this.trades.get(tradeId);
    if (!existing) throw new TradeError('Không tìm thấy lời mời giao dịch.', 404, 'TRADE_NOT_FOUND');

    return this.withPlayersLock([existing.sideA.playerId, existing.sideB.playerId], () => {
      const trade = this.trades.get(tradeId);
      if (!trade) throw new TradeError('Không tìm thấy lời mời giao dịch.', 404, 'TRADE_NOT_FOUND');
      if (trade.sideB.playerId !== actorId) {
        throw new TradeError('Chỉ người được mời mới có thể phản hồi.', 403, 'FORBIDDEN');
      }
      if (trade.status !== 'PENDING') {
        throw new TradeError('Lời mời đã được xử lý hoặc đã hết hạn.', 409, 'INVALID_STATE');
      }

      const now = Date.now();
      if (now > trade.expiresAt) {
        return this.abortTradeInternal(
          trade,
          'EXPIRED',
          'Lời mời giao dịch đã hết hạn (30s).',
          actorId,
        );
      }

      if (!accept) {
        return this.abortTradeInternal(
          trade,
          'CANCELLED',
          'Đối phương đã từ chối lời mời giao dịch.',
          actorId,
        );
      }

      trade.status = 'ACTIVE';
      trade.updatedAt = now;
      trade.expiresAt = now + TRADE_CONFIG.ACTIVE_TIMEOUT_MS;
      this.appendLog(
        trade,
        actorId,
        'INVITE_ACCEPTED',
        `${trade.sideB.playerName} đã chấp nhận giao dịch`,
      );

      const snap = this.serializeTrade(trade);
      this.emitEvents([
        {
          targetPlayerIds: [trade.sideA.playerId, trade.sideB.playerId],
          event: { type: 'trade:state', trade: snap },
        },
      ]);
      return snap;
    });
  }

  public getTradeSnapshot(tradeId: string, actorId: string): TradeSessionSnapshot {
    const trade = this.trades.get(tradeId);
    if (!trade) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');
    this.getSide(trade, actorId);
    return this.serializeTrade(trade);
  }

  public async modifyItem(
    tradeId: string,
    actorId: string,
    action: 'add' | 'remove',
    instanceId: string,
  ): Promise<TradeSessionSnapshot> {
    const existing = this.trades.get(tradeId);
    if (!existing) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');

    return this.withPlayersLock([existing.sideA.playerId, existing.sideB.playerId], () => {
      const trade = this.trades.get(tradeId);
      if (!trade) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');
      if (trade.status !== 'ACTIVE' && trade.status !== 'LOCKED') {
        throw new TradeError('Giao dịch không ở trạng thái chỉnh sửa.', 409, 'INVALID_STATE');
      }
      const now = Date.now();
      if (now > trade.expiresAt) {
        return this.abortTradeInternal(
          trade,
          'EXPIRED',
          'Phiên giao dịch đã hết hạn (60s).',
          actorId,
        );
      }

      const side = this.getSide(trade, actorId);
      const item = this.inventory.get(instanceId);
      if (!item) throw new TradeError('Vật phẩm không tồn tại.', 404, 'ITEM_NOT_FOUND');

      if (action === 'add') {
        if (item.ownerId !== actorId || this.itemOwnerCache.get(instanceId) !== actorId) {
          throw new TradeError('Bạn không sở hữu vật phẩm này!', 403, 'NOT_OWNER');
        }
        if (item.bound || !UNITS[item.unitId]?.isTradeable) {
          throw new TradeError('Vật phẩm bị khóa (Bound), không thể giao dịch.', 400, 'ITEM_BOUND');
        }
        if (item.expiresAt && item.expiresAt <= now) {
          throw new TradeError('Vật phẩm đã hết hạn.', 400, 'ITEM_EXPIRED');
        }
        if (item.lockedByTradeId) {
          throw new TradeError('Vật phẩm đang nằm trong một giao dịch khác.', 409, 'ITEM_LOCKED');
        }
        if (side.itemInstanceIds.length >= TRADE_CONFIG.MAX_SLOTS_PER_SIDE) {
          throw new TradeError(
            `Tối đa ${TRADE_CONFIG.MAX_SLOTS_PER_SIDE} ô vật phẩm mỗi bên.`,
            400,
            'MAX_SLOTS',
          );
        }

        item.lockedByTradeId = trade.id;
        side.itemInstanceIds.push(item.instanceId);
        this.resetLocksIfNeeded(
          trade,
          actorId,
          `${side.playerName} đã thêm vật phẩm nên khóa giao dịch của 2 bên tự động hủy`,
        );
        this.appendLog(
          trade,
          actorId,
          'ITEM_ADDED',
          `Thêm ${item.name} ${item.unitIndex} (LV ${item.level})`,
        );
      } else {
        const idx = side.itemInstanceIds.indexOf(instanceId);
        if (idx === -1) {
          throw new TradeError('Vật phẩm không có trong vùng giao dịch của bạn.', 400, 'NOT_IN_TRADE');
        }
        side.itemInstanceIds.splice(idx, 1);
        if (item.lockedByTradeId === trade.id) {
          item.lockedByTradeId = null;
        }
        this.resetLocksIfNeeded(
          trade,
          actorId,
          `${side.playerName} đã gỡ vật phẩm nên khóa giao dịch của 2 bên tự động hủy`,
        );
        this.appendLog(trade, actorId, 'ITEM_REMOVED', `Gỡ ${item.name} ${item.unitIndex}`);
      }

      trade.updatedAt = now;
      trade.expiresAt = now + TRADE_CONFIG.ACTIVE_TIMEOUT_MS;

      const snap = this.serializeTrade(trade);
      this.emitEvents([
        {
          targetPlayerIds: [trade.sideA.playerId, trade.sideB.playerId],
          event: { type: 'trade:state', trade: snap },
        },
      ]);
      return snap;
    });
  }

  public async setGems(
    tradeId: string,
    actorId: string,
    rawAmount: unknown,
  ): Promise<{ trade: TradeSessionSnapshot; wallet: WalletSnapshot }> {
    const existing = this.trades.get(tradeId);
    if (!existing) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');

    const amount = Number(rawAmount);
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new TradeError('Số Gems phải là số nguyên không âm (>= 0).', 400, 'INVALID_GEMS');
    }
    if (amount > TRADE_CONFIG.MAX_GEMS_PER_TRADE) {
      throw new TradeError(
        `Giới hạn tối đa ${TRADE_CONFIG.MAX_GEMS_PER_TRADE.toLocaleString('vi-VN')} Gems mỗi giao dịch.`,
        400,
        'MAX_GEMS_EXCEEDED',
      );
    }

    return this.withPlayersLock([existing.sideA.playerId, existing.sideB.playerId], () => {
      const trade = this.trades.get(tradeId);
      if (!trade) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');
      if (trade.status !== 'ACTIVE' && trade.status !== 'LOCKED') {
        throw new TradeError('Giao dịch không ở trạng thái nhập Gems.', 409, 'INVALID_STATE');
      }
      const now = Date.now();
      if (now > trade.expiresAt) {
        const closed = this.abortTradeInternal(
          trade,
          'EXPIRED',
          'Phiên giao dịch đã hết hạn (60s).',
          actorId,
        );
        return { trade: closed, wallet: this.getWallet(actorId) };
      }

      const side = this.getSide(trade, actorId);
      const wallet = this.ensureWallet(actorId);
      const delta = amount - side.gems;
      const before = wallet.gemsAvailable;

      if (delta > 0) {
        if (wallet.gemsAvailable < delta) {
          throw new TradeError(
            `Không đủ Gems khả dụng (khả dụng: ${wallet.gemsAvailable} Gems).`,
            400,
            'INSUFFICIENT_GEMS',
          );
        }
        wallet.gemsAvailable -= delta;
        wallet.gemsFrozen += delta;
        wallet.version += 1;
        this.pushAuditLog({
          category: 'GEMS',
          playerId: actorId,
          action: 'GEMS_FREEZE',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: -delta,
          balanceBefore: before,
          balanceAfter: wallet.gemsAvailable,
          reason: `Đóng băng ${delta} Gems cho Trade #${trade.id}`,
        });
      } else if (delta < 0) {
        const unfreeze = -delta;
        if (wallet.gemsFrozen < unfreeze) {
          throw new TradeError('Lỗi đồng bộ số dư đóng băng (Frozen Gems).', 500, 'FROZEN_INVARIANT');
        }
        wallet.gemsFrozen -= unfreeze;
        wallet.gemsAvailable += unfreeze;
        wallet.version += 1;
        this.pushAuditLog({
          category: 'GEMS',
          playerId: actorId,
          action: 'GEMS_UNFREEZE',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: unfreeze,
          balanceBefore: before,
          balanceAfter: wallet.gemsAvailable,
          reason: `Hoàn băng ${unfreeze} Gems từ Trade #${trade.id}`,
        });
      }

      side.gems = amount;
      if (delta !== 0) {
        this.resetLocksIfNeeded(
          trade,
          actorId,
          `${side.playerName} đã thay đổi số Gems (${amount}), tự động hủy khóa 2 bên`,
        );
        this.appendLog(trade, actorId, 'GEMS_UPDATED', `Đặt ${amount.toLocaleString('vi-VN')} Gems (Freeze)`);
      }

      trade.updatedAt = now;
      trade.expiresAt = now + TRADE_CONFIG.ACTIVE_TIMEOUT_MS;

      const snap = this.serializeTrade(trade);
      const walletSnap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        {
          targetPlayerIds: [trade.sideA.playerId, trade.sideB.playerId],
          event: { type: 'trade:state', trade: snap },
        },
        {
          targetPlayerIds: [actorId],
          event: { type: 'wallet:updated', playerId: actorId, wallet: walletSnap },
        },
      ]);
      return { trade: snap, wallet: walletSnap };
    });
  }

  public async setLock(tradeId: string, actorId: string, locked: boolean): Promise<TradeSessionSnapshot> {
    const existing = this.trades.get(tradeId);
    if (!existing) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');

    return this.withPlayersLock([existing.sideA.playerId, existing.sideB.playerId], () => {
      const trade = this.trades.get(tradeId);
      if (!trade) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');
      if (trade.status !== 'ACTIVE' && trade.status !== 'LOCKED') {
        throw new TradeError('Không thể khóa/mở khóa ở trạng thái hiện tại.', 409, 'INVALID_STATE');
      }
      const now = Date.now();
      if (now > trade.expiresAt) {
        return this.abortTradeInternal(
          trade,
          'EXPIRED',
          'Phiên giao dịch đã hết hạn (60s).',
          actorId,
        );
      }

      const side = this.getSide(trade, actorId);
      side.locked = locked;
      if (!locked) {
        side.confirmed = false;
        this.getOtherSide(trade, actorId).confirmed = false;
      }

      trade.status = trade.sideA.locked && trade.sideB.locked ? 'LOCKED' : 'ACTIVE';
      trade.updatedAt = now;
      trade.expiresAt = now + TRADE_CONFIG.ACTIVE_TIMEOUT_MS;
      this.appendLog(
        trade,
        actorId,
        locked ? 'TRADE_LOCKED' : 'TRADE_UNLOCKED',
        locked ? 'Đã khóa giao dịch' : 'Đã mở khóa giao dịch',
      );

      const snap = this.serializeTrade(trade);
      this.emitEvents([
        {
          targetPlayerIds: [trade.sideA.playerId, trade.sideB.playerId],
          event: { type: 'trade:state', trade: snap },
        },
      ]);
      return snap;
    });
  }

  public async confirmTrade(tradeId: string, actorId: string): Promise<TradeSessionSnapshot> {
    const existing = this.trades.get(tradeId);
    if (!existing) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');

    return this.withPlayersLock([existing.sideA.playerId, existing.sideB.playerId], () => {
      const trade = this.trades.get(tradeId);
      if (!trade) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');
      if (trade.status !== 'LOCKED') {
        throw new TradeError('Cả 2 bên phải Khóa giao dịch trước khi Xác nhận!', 409, 'NOT_BOTH_LOCKED');
      }
      const now = Date.now();
      if (now > trade.expiresAt) {
        return this.abortTradeInternal(
          trade,
          'EXPIRED',
          'Phiên giao dịch đã hết hạn (60s).',
          actorId,
        );
      }

      const side = this.getSide(trade, actorId);
      side.confirmed = true;
      trade.updatedAt = now;
      this.appendLog(trade, actorId, 'TRADE_CONFIRMED', 'Đã bấm Xác nhận lần cuối');

      if (trade.sideA.confirmed && trade.sideB.confirmed) {
        return this.executeAcidSettlement(trade);
      }

      trade.expiresAt = now + TRADE_CONFIG.ACTIVE_TIMEOUT_MS;
      const snap = this.serializeTrade(trade);
      this.emitEvents([
        {
          targetPlayerIds: [trade.sideA.playerId, trade.sideB.playerId],
          event: { type: 'trade:state', trade: snap },
        },
      ]);
      return snap;
    });
  }

  /**
   * ACID Settlement:
   * - Savepoints wallets, inventory items, and secondary anti-dupe caches.
   * - Validates optimistic locking versions, ownership, frozen balances & non-negativity.
   * - Re-indexes transferred units in receiver's wallet (#NNN) while preserving originOwnerId & originIndex.
   * - Settles Gems minus 5% fee atomically & writes full Audit Logs + Trade History.
   */
  private executeAcidSettlement(trade: InternalTrade): TradeSessionSnapshot {
    const pidA = trade.sideA.playerId;
    const pidB = trade.sideB.playerId;
    const walletA = this.ensureWallet(pidA);
    const walletB = this.ensureWallet(pidB);

    const snapshotWalletA = { ...walletA, spells: { ...walletA.spells } };
    const snapshotWalletB = { ...walletB, spells: { ...walletB.spells } };
    const snapshotIndexSetA = new Set(this.getOwnerIndexSet(pidA));
    const snapshotIndexSetB = new Set(this.getOwnerIndexSet(pidB));
    const expectedVerA = walletA.version;
    const expectedVerB = walletB.version;

    const itemBackups = new Map<string, InventoryItemRecord>();
    const ownerCacheBackups = new Map<string, string>();
    const allItemIds = [...trade.sideA.itemInstanceIds, ...trade.sideB.itemInstanceIds];
    for (const iid of allItemIds) {
      const it = this.inventory.get(iid);
      if (it) itemBackups.set(iid, { ...it });
      const cachedOwner = this.itemOwnerCache.get(iid);
      if (cachedOwner) ownerCacheBackups.set(iid, cachedOwner);
    }

    try {
      trade.status = 'CONFIRMED';

      if (
        trade.sideA.itemInstanceIds.length === 0 &&
        trade.sideB.itemInstanceIds.length === 0 &&
        trade.sideA.gems === 0 &&
        trade.sideB.gems === 0
      ) {
        throw new TradeError('Giao dịch trống, không có vật phẩm hoặc Gems nào.', 400, 'EMPTY_TRADE');
      }

      if (walletA.version !== expectedVerA || walletB.version !== expectedVerB) {
        throw new TradeError('Xung đột cập nhật ví Gems (Optimistic lock mismatch).', 409, 'VERSION_CONFLICT');
      }
      if (walletA.gemsFrozen < trade.sideA.gems || walletB.gemsFrozen < trade.sideB.gems) {
        throw new TradeError('Số dư Gems đóng băng không hợp lệ.', 409, 'FROZEN_BALANCE_MISMATCH');
      }

      const now = Date.now();
      for (const iid of trade.sideA.itemInstanceIds) {
        const item = this.inventory.get(iid);
        if (
          !item ||
          item.ownerId !== pidA ||
          this.itemOwnerCache.get(iid) !== pidA ||
          item.bound ||
          item.lockedByTradeId !== trade.id ||
          (item.expiresAt && item.expiresAt <= now)
        ) {
          throw new TradeError(`Vật phẩm ${iid} của ${trade.sideA.playerName} không hợp lệ.`, 409, 'INVALID_ITEM');
        }
      }
      for (const iid of trade.sideB.itemInstanceIds) {
        const item = this.inventory.get(iid);
        if (
          !item ||
          item.ownerId !== pidB ||
          this.itemOwnerCache.get(iid) !== pidB ||
          item.bound ||
          item.lockedByTradeId !== trade.id ||
          (item.expiresAt && item.expiresAt <= now)
        ) {
          throw new TradeError(`Vật phẩm ${iid} của ${trade.sideB.playerName} không hợp lệ.`, 409, 'INVALID_ITEM');
        }
      }

      // Snapshot pre-transfer history snapshots (preserve giver's original #NNN in history record)
      const mapGiveItem = (iid: string) => {
        const it = this.inventory.get(iid);
        if (!it) return null;
        return {
          instanceId: it.instanceId,
          unitIndex: it.unitIndex,
          unitId: it.unitId,
          name: it.name,
          rarity: it.rarity,
          level: it.level,
          eventTag: it.eventTag,
          quantity: it.quantity,
        };
      };
      const preItemsA = trade.sideA.itemInstanceIds
        .map(mapGiveItem)
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      const preItemsB = trade.sideB.itemInstanceIds
        .map(mapGiveItem)
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const indexSetA = this.getOwnerIndexSet(pidA);
      const indexSetB = this.getOwnerIndexSet(pidB);

      // Transfer A -> B with receiver re-indexing (preserving originOwnerId & originIndex)
      for (const iid of trade.sideA.itemInstanceIds) {
        const item = this.inventory.get(iid)!;
        const oldIndex = item.unitIndex;
        indexSetA.delete(item.unitIndexNum);

        const newNum = walletB.nextUnitIndex;
        walletB.nextUnitIndex += 1;
        const newIndex = formatUnitIndex(newNum);

        item.ownerId = pidB;
        item.unitIndexNum = newNum;
        item.unitIndex = newIndex;
        item.lockedByTradeId = null;

        indexSetB.add(newNum);
        this.itemOwnerCache.set(iid, pidB);

        this.pushAuditLog({
          category: 'UNIT',
          playerId: pidA,
          action: 'UNIT_TRANSFERRED_OUT',
          unitInstanceId: item.instanceId,
          unitIndex: oldIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: 0,
          balanceBefore: null,
          balanceAfter: null,
          reason: `Chuyển ${item.name} (${oldIndex}) sang ${trade.sideB.playerName} qua Trade #${trade.id}`,
          metadata: { partnerId: pidB, newIndexInReceiver: newIndex },
        });
        this.pushAuditLog({
          category: 'UNIT',
          playerId: pidB,
          action: 'UNIT_TRANSFERRED_IN',
          unitInstanceId: item.instanceId,
          unitIndex: newIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: 0,
          balanceBefore: null,
          balanceAfter: null,
          reason: `Nhận ${item.name} từ ${trade.sideA.playerName} -> cấp Index mới ${newIndex} (Gốc: ${item.originIndex})`,
          metadata: { fromPlayerId: pidA, originIndex: item.originIndex, tradeId: trade.id },
        });
      }

      // Transfer B -> A with receiver re-indexing
      for (const iid of trade.sideB.itemInstanceIds) {
        const item = this.inventory.get(iid)!;
        const oldIndex = item.unitIndex;
        indexSetB.delete(item.unitIndexNum);

        const newNum = walletA.nextUnitIndex;
        walletA.nextUnitIndex += 1;
        const newIndex = formatUnitIndex(newNum);

        item.ownerId = pidA;
        item.unitIndexNum = newNum;
        item.unitIndex = newIndex;
        item.lockedByTradeId = null;

        indexSetA.add(newNum);
        this.itemOwnerCache.set(iid, pidA);

        this.pushAuditLog({
          category: 'UNIT',
          playerId: pidB,
          action: 'UNIT_TRANSFERRED_OUT',
          unitInstanceId: item.instanceId,
          unitIndex: oldIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: 0,
          balanceBefore: null,
          balanceAfter: null,
          reason: `Chuyển ${item.name} (${oldIndex}) sang ${trade.sideA.playerName} qua Trade #${trade.id}`,
          metadata: { partnerId: pidA, newIndexInReceiver: newIndex },
        });
        this.pushAuditLog({
          category: 'UNIT',
          playerId: pidA,
          action: 'UNIT_TRANSFERRED_IN',
          unitInstanceId: item.instanceId,
          unitIndex: newIndex,
          unitId: item.unitId,
          unitName: item.name,
          eventTag: item.eventTag,
          gemsDelta: 0,
          balanceBefore: null,
          balanceAfter: null,
          reason: `Nhận ${item.name} từ ${trade.sideB.playerName} -> cấp Index mới ${newIndex} (Gốc: ${item.originIndex})`,
          metadata: { fromPlayerId: pidB, originIndex: item.originIndex, tradeId: trade.id },
        });
      }

      // Cross-check anti-dupe invariants for both sides before settlement commits
      this.assertAntiDupeInvariant(pidA);
      this.assertAntiDupeInvariant(pidB);

      // Settle frozen Gems + 5% trade fee atomically
      const gemsFromA = trade.sideA.gems;
      const gemsFromB = trade.sideB.gems;
      const feeFromA = Math.floor(gemsFromA * TRADE_CONFIG.TRADE_FEE_RATE);
      const feeFromB = Math.floor(gemsFromB * TRADE_CONFIG.TRADE_FEE_RATE);
      const netToB = gemsFromA - feeFromA;
      const netToA = gemsFromB - feeFromB;

      const availBeforeA = walletA.gemsAvailable;
      const availBeforeB = walletB.gemsAvailable;

      walletA.gemsFrozen -= gemsFromA;
      walletB.gemsFrozen -= gemsFromB;
      walletA.gemsAvailable += netToA;
      walletB.gemsAvailable += netToB;

      if (
        walletA.gemsAvailable < 0 ||
        walletA.gemsFrozen < 0 ||
        walletB.gemsAvailable < 0 ||
        walletB.gemsFrozen < 0
      ) {
        throw new TradeError('Phát hiện số dư âm sau khi khấu trừ.', 500, 'NEGATIVE_BALANCE');
      }

      walletA.version += 1;
      walletB.version += 1;

      if (gemsFromA > 0 || netToA > 0) {
        this.pushAuditLog({
          category: 'GEMS',
          playerId: pidA,
          action: 'GEMS_TRADE_SETTLE',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: netToA - gemsFromA,
          balanceBefore: availBeforeA + gemsFromA,
          balanceAfter: walletA.gemsAvailable,
          reason: `Quyết toán Trade #${trade.id}: đưa ${gemsFromA} Gems, nhận ${netToA} Gems (phí ${feeFromB})`,
        });
      }
      if (gemsFromB > 0 || netToB > 0) {
        this.pushAuditLog({
          category: 'GEMS',
          playerId: pidB,
          action: 'GEMS_TRADE_SETTLE',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: netToB - gemsFromB,
          balanceBefore: availBeforeB + gemsFromB,
          balanceAfter: walletB.gemsAvailable,
          reason: `Quyết toán Trade #${trade.id}: đưa ${gemsFromB} Gems, nhận ${netToB} Gems (phí ${feeFromA})`,
        });
      }

      trade.status = 'COMPLETED';
      trade.updatedAt = now;
      this.appendLog(
        trade,
        'SYSTEM',
        'TRADE_COMPLETED',
        `Hoàn tất ACID! A đưa ${gemsFromA} Gems, B đưa ${gemsFromB} Gems (Phí 5%: A chịu ${feeFromB}, B chịu ${feeFromA})`,
      );

      this.recordHistoryPair(
        trade,
        'SUCCESS',
        null,
        feeFromA,
        feeFromB,
        netToA,
        netToB,
        preItemsA,
        preItemsB,
      );

      const snap = this.serializeTrade(trade);
      const wASnap = this.toWalletSnapshot(walletA);
      const wBSnap = this.toWalletSnapshot(walletB);

      this.emitEvents([
        {
          targetPlayerIds: [pidA, pidB],
          event: { type: 'trade:closed', trade: snap, reason: 'Giao dịch hoàn tất thành công!' },
        },
        {
          targetPlayerIds: [pidA],
          event: { type: 'wallet:updated', playerId: pidA, wallet: wASnap },
        },
        {
          targetPlayerIds: [pidB],
          event: { type: 'wallet:updated', playerId: pidB, wallet: wBSnap },
        },
      ]);

      return snap;
    } catch (err) {
      // Full ACID rollback to savepoints
      Object.assign(walletA, snapshotWalletA);
      Object.assign(walletB, snapshotWalletB);
      this.ownerIndexCache.set(pidA, snapshotIndexSetA);
      this.ownerIndexCache.set(pidB, snapshotIndexSetB);
      for (const [iid, backup] of itemBackups) {
        this.inventory.set(iid, backup);
      }
      for (const [iid, prevOwner] of ownerCacheBackups) {
        this.itemOwnerCache.set(iid, prevOwner);
      }

      const reason = err instanceof Error ? err.message : 'Lỗi ACID settlement';
      return this.abortTradeInternal(trade, 'FAILED', reason, 'SYSTEM');
    }
  }

  public async cancelTrade(
    tradeId: string,
    actorId: string,
    reason = 'Người chơi đã hủy giao dịch.',
  ): Promise<TradeSessionSnapshot> {
    const existing = this.trades.get(tradeId);
    if (!existing) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');

    return this.withPlayersLock([existing.sideA.playerId, existing.sideB.playerId], () => {
      const trade = this.trades.get(tradeId);
      if (!trade) throw new TradeError('Không tìm thấy giao dịch.', 404, 'TRADE_NOT_FOUND');
      this.getSide(trade, actorId);
      if (
        trade.status === 'COMPLETED' ||
        trade.status === 'CANCELLED' ||
        trade.status === 'EXPIRED' ||
        trade.status === 'FAILED'
      ) {
        return this.serializeTrade(trade);
      }
      return this.abortTradeInternal(trade, 'CANCELLED', reason, actorId);
    });
  }

  private abortTradeInternal(
    trade: InternalTrade,
    finalStatus: 'CANCELLED' | 'EXPIRED' | 'FAILED',
    reason: string,
    actorId: string,
  ): TradeSessionSnapshot {
    const walletA = this.ensureWallet(trade.sideA.playerId);
    const walletB = this.ensureWallet(trade.sideB.playerId);

    if (trade.sideA.gems > 0) {
      const unfreezeA = Math.min(walletA.gemsFrozen, trade.sideA.gems);
      const beforeA = walletA.gemsAvailable;
      walletA.gemsFrozen -= unfreezeA;
      walletA.gemsAvailable += unfreezeA;
      walletA.version += 1;
      if (unfreezeA > 0) {
        this.pushAuditLog({
          category: 'GEMS',
          playerId: trade.sideA.playerId,
          action: 'GEMS_UNFREEZE',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: unfreezeA,
          balanceBefore: beforeA,
          balanceAfter: walletA.gemsAvailable,
          reason: `Hoàn trả ${unfreezeA} Gems do Trade #${trade.id} ${finalStatus}`,
        });
      }
    }
    if (trade.sideB.gems > 0) {
      const unfreezeB = Math.min(walletB.gemsFrozen, trade.sideB.gems);
      const beforeB = walletB.gemsAvailable;
      walletB.gemsFrozen -= unfreezeB;
      walletB.gemsAvailable += unfreezeB;
      walletB.version += 1;
      if (unfreezeB > 0) {
        this.pushAuditLog({
          category: 'GEMS',
          playerId: trade.sideB.playerId,
          action: 'GEMS_UNFREEZE',
          unitInstanceId: null,
          unitIndex: null,
          unitId: null,
          unitName: null,
          eventTag: null,
          gemsDelta: unfreezeB,
          balanceBefore: beforeB,
          balanceAfter: walletB.gemsAvailable,
          reason: `Hoàn trả ${unfreezeB} Gems do Trade #${trade.id} ${finalStatus}`,
        });
      }
    }

    for (const iid of [...trade.sideA.itemInstanceIds, ...trade.sideB.itemInstanceIds]) {
      const item = this.inventory.get(iid);
      if (item && item.lockedByTradeId === trade.id) {
        item.lockedByTradeId = null;
      }
    }

    trade.status = finalStatus;
    trade.failureReason = reason;
    trade.updatedAt = Date.now();
    this.appendLog(trade, actorId, `TRADE_${finalStatus}`, reason);

    const historyStatus: TradeHistoryStatus =
      finalStatus === 'EXPIRED' ? 'EXPIRED' : finalStatus === 'FAILED' ? 'FAILED' : 'CANCELLED';
    this.recordHistoryPair(trade, historyStatus, reason, 0, 0, 0, 0);

    const snap = this.serializeTrade(trade);
    const wASnap = this.toWalletSnapshot(walletA);
    const wBSnap = this.toWalletSnapshot(walletB);

    this.emitEvents([
      {
        targetPlayerIds: [trade.sideA.playerId, trade.sideB.playerId],
        event: { type: 'trade:closed', trade: snap, reason },
      },
      {
        targetPlayerIds: [trade.sideA.playerId],
        event: { type: 'wallet:updated', playerId: trade.sideA.playerId, wallet: wASnap },
      },
      {
        targetPlayerIds: [trade.sideB.playerId],
        event: { type: 'wallet:updated', playerId: trade.sideB.playerId, wallet: wBSnap },
      },
    ]);

    return snap;
  }

  private recordHistoryPair(
    trade: InternalTrade,
    status: TradeHistoryStatus,
    failureReason: string | null,
    feeFromA: number,
    feeFromB: number,
    netToA: number,
    netToB: number,
    overrideAItems?: TradeHistoryRecord['itemsGive'],
    overrideBItems?: TradeHistoryRecord['itemsGive'],
  ) {
    const mapItem = (iid: string) => {
      const it = this.inventory.get(iid);
      if (!it) return null;
      return {
        instanceId: it.instanceId,
        unitIndex: it.unitIndex,
        unitId: it.unitId,
        name: it.name,
        rarity: it.rarity,
        level: it.level,
        eventTag: it.eventTag,
        quantity: it.quantity,
      };
    };

    const aItems =
      overrideAItems ||
      trade.sideA.itemInstanceIds
        .map(mapItem)
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
    const bItems =
      overrideBItems ||
      trade.sideB.itemInstanceIds
        .map(mapItem)
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const ts = Date.now();
    const nameA = this.playerNames.get(trade.sideA.playerId) || trade.sideA.playerName;
    const nameB = this.playerNames.get(trade.sideB.playerId) || trade.sideB.playerName;

    this.history.unshift(
      {
        tradeId: trade.id,
        playerId: trade.sideA.playerId,
        timestamp: ts,
        partnerId: trade.sideB.playerId,
        partnerName: nameB,
        itemsGive: aItems,
        itemsReceive: bItems,
        gemsGive: trade.sideA.gems,
        gemsReceive: status === 'SUCCESS' ? netToA : trade.sideB.gems,
        feePaid: status === 'SUCCESS' ? feeFromB : 0,
        status,
        failureReason,
      },
      {
        tradeId: trade.id,
        playerId: trade.sideB.playerId,
        timestamp: ts,
        partnerId: trade.sideA.playerId,
        partnerName: nameA,
        itemsGive: bItems,
        itemsReceive: aItems,
        gemsGive: trade.sideB.gems,
        gemsReceive: status === 'SUCCESS' ? netToB : trade.sideA.gems,
        feePaid: status === 'SUCCESS' ? feeFromA : 0,
        status,
        failureReason,
      },
    );
  }

  // --- Timeout & Disconnect Cleanup ---

  public async handlePlayerDisconnect(playerId: string) {
    const trade = this.getActiveTradeForPlayer(playerId);
    if (!trade) return;
    await this.withPlayersLock([trade.sideA.playerId, trade.sideB.playerId], () => {
      const current = this.trades.get(trade.id);
      if (!current) return;
      if (
        current.status === 'PENDING' ||
        current.status === 'ACTIVE' ||
        current.status === 'LOCKED'
      ) {
        const pname = this.playerNames.get(playerId) || playerId;
        this.abortTradeInternal(
          current,
          'CANCELLED',
          `${pname} đã mất kết nối — hoàn trả vật phẩm và Gems.`,
          playerId,
        );
      }
    });
  }

  public async sweepExpiredTrades() {
    const now = Date.now();
    const expiredIds: string[] = [];
    for (const trade of this.trades.values()) {
      if (
        (trade.status === 'PENDING' || trade.status === 'ACTIVE' || trade.status === 'LOCKED') &&
        now > trade.expiresAt
      ) {
        expiredIds.push(trade.id);
      }
    }

    for (const tid of expiredIds) {
      const t = this.trades.get(tid);
      if (!t) continue;
      await this.withPlayersLock([t.sideA.playerId, t.sideB.playerId], () => {
        const current = this.trades.get(tid);
        if (
          current &&
          (current.status === 'PENDING' ||
            current.status === 'ACTIVE' ||
            current.status === 'LOCKED') &&
          Date.now() > current.expiresAt
        ) {
          this.abortTradeInternal(
            current,
            'EXPIRED',
            current.status === 'PENDING'
              ? 'Lời mời giao dịch hết hạn (30s).'
              : 'Hết thời gian phản hồi giao dịch (60s) — hoàn trả vật phẩm và Gems.',
            'SYSTEM',
          );
        }
      });
    }
  }

  // --- Trade History Query API ---

  public getHistory(
    playerId: string,
    opts: {
      page?: number;
      limit?: number;
      status?: TradeHistoryStatus | 'ALL';
      partner?: string;
      hasGems?: boolean;
      from?: number;
      to?: number;
    },
  ): TradeHistoryPage {
    const page = Math.max(1, Math.floor(opts.page || 1));
    const limit = Math.min(50, Math.max(1, Math.floor(opts.limit || 8)));
    const partnerQuery = opts.partner?.trim().toLowerCase() || '';

    const filtered = this.history.filter((rec) => {
      if (rec.playerId !== playerId) return false;
      if (opts.status && opts.status !== 'ALL' && rec.status !== opts.status) return false;
      if (
        partnerQuery &&
        !rec.partnerName.toLowerCase().includes(partnerQuery) &&
        !rec.partnerId.toLowerCase().includes(partnerQuery)
      ) {
        return false;
      }
      if (opts.hasGems && rec.gemsGive === 0 && rec.gemsReceive === 0) return false;
      if (opts.from && rec.timestamp < opts.from) return false;
      if (opts.to && rec.timestamp > opts.to) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    return {
      items: filtered.slice(start, start + limit),
      total,
      page: safePage,
      limit,
      totalPages,
    };
  }

  public getHistoryDetail(playerId: string, tradeId: string): TradeHistoryRecord | null {
    return (
      this.history.find((rec) => rec.playerId === playerId && rec.tradeId === tradeId) || null
    );
  }

  // --- World Weather & Global Announcement System ---

  public getActiveWeather(): ActiveWeatherState | null {
    if (!this.activeWeather) return null;
    if (this.activeWeather.expiresAt && Date.now() > this.activeWeather.expiresAt) {
      this.activeWeather = null;
      return null;
    }
    return this.activeWeather;
  }

  public getActiveWeatherLuckMultiplier(): number {
    return this.getActiveWeather()?.def.gachaLuckMultiplier ?? 1;
  }

  public getActiveWeatherCoinMultiplier(): number {
    return this.getActiveWeather()?.def.coinRewardMultiplier ?? 1;
  }

  public getActiveWeatherCandyMultiplier(): number {
    return this.getActiveWeather()?.def.candyRewardMultiplier ?? 1;
  }

  public adminSetWeather(
    adminId: string,
    opts: { weatherId: string; durationMinutes?: number; durationSeconds?: number },
  ): ActiveWeatherState {
    const def = getWeatherDef(opts.weatherId as WeatherId);
    if (!def) {
      throw new TradeError('Loại thời tiết không hợp lệ.', 400, 'INVALID_WEATHER');
    }
    const rawSecs =
      opts.durationSeconds !== undefined && Number.isFinite(Number(opts.durationSeconds))
        ? Number(opts.durationSeconds)
        : Number(opts.durationMinutes ?? 15) * 60;
    const safeSecs = Number.isFinite(rawSecs) ? Math.max(10, Math.min(14_400, Math.round(rawSecs))) : 900;
    const durationLabel =
      safeSecs < 60
        ? `${safeSecs} giây`
        : safeSecs % 60 === 0
          ? `${safeSecs / 60} phút`
          : `${Math.floor(safeSecs / 60)}p ${safeSecs % 60}s`;
    const now = Date.now();
    const state: ActiveWeatherState = {
      eventId: `wthr_${crypto.randomBytes(6).toString('hex')}`,
      weatherId: def.id,
      def,
      activatedBy: this.playerNames.get(adminId) || adminId,
      activatedAt: now,
      expiresAt: now + safeSecs * 1000,
    };
    this.activeWeather = state;
    if (def.spawnsBossHp) {
      this.recentBossWeathers.set(state.eventId, def);
      if (this.recentBossWeathers.size > 50) {
        const firstKey = this.recentBossWeathers.keys().next().value;
        if (firstKey) this.recentBossWeathers.delete(firstKey);
      }
    }

    this.pushAuditLog({
      category: 'ADMIN',
      playerId: adminId,
      action: 'ADMIN_WEATHER_SET',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: def.name,
      eventTag: 'Weather',
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Kích hoạt thời tiết "${def.name}" (${durationLabel}${def.spawnsBossHp ? ' · Boss 50M HP' : ''})`,
      metadata: {
        weatherId: def.id,
        durationSeconds: safeSecs,
        durationMinutes: Number((safeSecs / 60).toFixed(2)),
        eventId: state.eventId,
      },
    });

    this.emitEvents([{ targetPlayerIds: 'ALL', event: { type: 'weather:updated', weather: state } }]);
    return state;
  }

  public adminClearWeather(adminId: string): void {
    const prevName = this.activeWeather?.def.name || 'Không có';
    this.activeWeather = null;

    this.pushAuditLog({
      category: 'ADMIN',
      playerId: adminId,
      action: 'ADMIN_WEATHER_CLEAR',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: prevName,
      eventTag: 'Weather',
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Tắt thời tiết hiện tại (${prevName})`,
    });

    this.emitEvents([{ targetPlayerIds: 'ALL', event: { type: 'weather:updated', weather: null } }]);
  }

  public getActiveAnnouncement(): GlobalAnnouncement | null {
    if (!this.activeAnnouncement) return null;
    if (this.activeAnnouncement.expiresAt && Date.now() > this.activeAnnouncement.expiresAt) {
      this.activeAnnouncement = null;
      return null;
    }
    return this.activeAnnouncement;
  }

  public adminSendAnnouncement(
    adminId: string,
    opts: {
      title?: string;
      message: string;
      theme?: GlobalAnnouncementTheme;
      durationSeconds?: number;
    },
  ): GlobalAnnouncement {
    const cleanMessage = String(opts.message || '').trim().slice(0, 320);
    if (!cleanMessage) {
      throw new TradeError('Nội dung Global Announcement không được để trống.', 400, 'INVALID_ANNOUNCEMENT');
    }
    const cleanTitle = String(opts.title || 'THÔNG BÁO TOÀN SERVER').trim().slice(0, 80) || 'THÔNG BÁO TOÀN SERVER';
    const rawTheme = String(opts.theme || 'gold');
    const theme: GlobalAnnouncementTheme =
      rawTheme === 'rose' || rawTheme === 'sky' || rawTheme === 'fuchsia' || rawTheme === 'emerald'
        ? rawTheme
        : 'gold';
    const rawSecs = Number(opts.durationSeconds ?? 30);
    const safeSecs = Number.isFinite(rawSecs) ? Math.max(5, Math.min(600, Math.round(rawSecs))) : 30;
    const now = Date.now();

    const announcement: GlobalAnnouncement = {
      id: `ann_${crypto.randomBytes(6).toString('hex')}`,
      title: cleanTitle,
      message: cleanMessage,
      theme,
      senderName: this.playerNames.get(adminId) || 'Admin',
      createdAt: now,
      expiresAt: now + safeSecs * 1000,
    };
    this.activeAnnouncement = announcement;

    this.pushAuditLog({
      category: 'ADMIN',
      playerId: adminId,
      action: 'ADMIN_GLOBAL_ANNOUNCEMENT',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: cleanTitle,
      eventTag: 'Announcement',
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Global Message "${cleanTitle}": ${cleanMessage}`,
      metadata: { theme, durationSeconds: safeSecs, id: announcement.id },
    });

    this.emitEvents([{ targetPlayerIds: 'ALL', event: { type: 'announcement:global', announcement } }]);
    return announcement;
  }

  public adminClearAnnouncement(adminId: string): void {
    this.activeAnnouncement = null;

    this.pushAuditLog({
      category: 'ADMIN',
      playerId: adminId,
      action: 'ADMIN_GLOBAL_ANNOUNCEMENT_CLEAR',
      unitInstanceId: null,
      unitIndex: null,
      unitId: null,
      unitName: null,
      eventTag: 'Announcement',
      gemsDelta: 0,
      balanceBefore: null,
      balanceAfter: null,
      reason: `[Admin ${adminId}] Gỡ Global Announcement`,
    });

    this.emitEvents([{ targetPlayerIds: 'ALL', event: { type: 'announcement:global', announcement: null } }]);
  }

  public async claimWeatherBossReward(
    playerId: string,
    weatherEventId: string,
  ): Promise<{
    coinsAwarded: number;
    gemsAwarded: number;
    bossName: string;
    weatherName: string;
    wallet: WalletSnapshot;
  }> {
    const cleanEventId = String(weatherEventId || '').trim();
    if (!cleanEventId || cleanEventId.length < 4 || cleanEventId.length > 64) {
      throw new TradeError('Mã sự kiện Boss Thời Tiết không hợp lệ.', 400, 'INVALID_WEATHER_EVENT');
    }

    const active = this.getActiveWeather();
    const def =
      (active?.eventId === cleanEventId ? active.def : null) ??
      this.recentBossWeathers.get(cleanEventId) ??
      null;

    if (!def || !def.spawnsBossHp) {
      throw new TradeError('Sự kiện Boss Thời Tiết không tồn tại hoặc không có Boss.', 404, 'WEATHER_BOSS_NOT_FOUND');
    }

    return this.withPlayerLock(playerId, () => {
      let claimed = this.weatherBossClaims.get(playerId);
      if (claimed?.has(cleanEventId)) {
        throw new TradeError(
          'Bạn đã nhận thưởng tiêu diệt Boss 50M HP cho sự kiện thời tiết này rồi.',
          409,
          'WEATHER_BOSS_ALREADY_CLAIMED',
        );
      }

      const wallet = this.ensureWallet(playerId);
      const coinsAwarded = Math.max(0, def.bossRewardCoins);
      const gemsAwarded = Math.max(0, def.bossRewardGems);

      const coinsBefore = wallet.coins;
      const gemsBefore = wallet.gemsAvailable;
      wallet.coins += coinsAwarded;
      wallet.gemsAvailable += gemsAwarded;
      wallet.version += 1;

      if (!claimed) {
        claimed = new Set<string>();
        this.weatherBossClaims.set(playerId, claimed);
      }
      claimed.add(cleanEventId);

      const bossName = def.bossName || 'Boss Thời Tiết 50M HP';
      this.pushAuditLog({
        category: 'COINS',
        playerId,
        action: 'WEATHER_BOSS_COINS',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: bossName,
        eventTag: 'WeatherBoss',
        gemsDelta: 0,
        coinsDelta: coinsAwarded,
        balanceBefore: coinsBefore,
        balanceAfter: wallet.coins,
        reason: `Hạ gục ${bossName} (${def.name}) (+${coinsAwarded.toLocaleString()} Xu)`,
        metadata: { weatherEventId: cleanEventId, weatherId: def.id },
      });

      this.pushAuditLog({
        category: 'GEMS',
        playerId,
        action: 'WEATHER_BOSS_GEMS',
        unitInstanceId: null,
        unitIndex: null,
        unitId: null,
        unitName: bossName,
        eventTag: 'WeatherBoss',
        gemsDelta: gemsAwarded,
        balanceBefore: gemsBefore,
        balanceAfter: wallet.gemsAvailable,
        reason: `Hạ gục ${bossName} (${def.name}) (+${gemsAwarded.toLocaleString()} Gems)`,
        metadata: { weatherEventId: cleanEventId, weatherId: def.id },
      });

      const wSnap = this.toWalletSnapshot(wallet);
      this.emitEvents([
        { targetPlayerIds: [playerId], event: { type: 'wallet:updated', playerId, wallet: wSnap } },
      ]);

      return {
        coinsAwarded,
        gemsAwarded,
        bossName,
        weatherName: def.name,
        wallet: wSnap,
      };
    });
  }
}

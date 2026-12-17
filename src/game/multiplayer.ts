import {
  ActiveWeatherState,
  AdminPlayerOverview,
  AdminSessionInfo,
  AuditLogCategory,
  AuditLogPage,
  AuditLogRecord,
  CandyLogRecord,
  CandyWalletSnapshot,
  ChatMessage,
  ChristmasCrateType,
  ChristmasLeaderboardEntry,
  ChristmasPassState,
  ChristmasRollRecord,
  ChristmasRollResponse,
  CoinRandomResponse,
  GemRandomResponse,
  GlobalAnnouncement,
  GlobalAnnouncementTheme,
  InventoryItemRecord,
  LeaderboardEntry,
  LeaderboardResponse,
  MailPage,
  MailRecord,
  MailUnitAttachment,
  MapConfig,
  MetaTier,
  OnlinePlayerSummary,
  OnlineRoomSummary,
  Rarity,
  RemoteUnitData,
  SpeedMultiplier,
  SpellId,
  TargetMode,
  TradeHistoryPage,
  TradeHistoryRecord,
  TradeHistoryStatus,
  TradeSessionSnapshot,
  UnitCatalogStatus,
  UnitDef,
  UnitId,
  WalletSnapshot,
  WealthLeaderboardCategory,
  WealthLeaderboardResponse,
  WeatherId,
} from './types';

export type ServerEvent =
  | {
      type: 'welcome';
      playerId: string;
      sessionToken: string;
      color: string;
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
      unreadMailCount?: number;
      adminSession?: AdminSessionInfo | null;
      activeWeather?: ActiveWeatherState | null;
      activeAnnouncement?: GlobalAnnouncement | null;
      players: OnlinePlayerSummary[];
      rooms: OnlineRoomSummary[];
      chatHistory: ChatMessage[];
    }
  | { type: 'player:joined'; player: OnlinePlayerSummary }
  | { type: 'player:updated'; player: OnlinePlayerSummary }
  | { type: 'player:moved'; id: string; x: number; z: number; yaw: number; roomCode: string | null }
  | { type: 'player:left'; id: string }
  | { type: 'rooms:list'; rooms: OnlineRoomSummary[] }
  | {
      type: 'room:joined';
      room: OnlineRoomSummary;
      units?: RemoteUnitData[];
      wave?: number;
      endlessMode?: boolean;
      speedMultiplier?: SpeedMultiplier;
    }
  | { type: 'room:update'; room: OnlineRoomSummary }
  | { type: 'room:left' }
  | { type: 'room:error'; error: string }
  | { type: 'match:started'; room: OnlineRoomSummary; mapId: MapConfig['id']; endlessMode?: boolean }
  | { type: 'match:unit_placed'; unit: RemoteUnitData }
  | { type: 'match:unit_upgraded'; uid: string; level: number; totalInvested: number }
  | { type: 'match:unit_targeted'; uid: string; targetMode: TargetMode }
  | { type: 'match:unit_sold'; uid: string }
  | { type: 'match:wave_started'; wave: number; byName: string }
  | { type: 'match:speed_changed'; speedMultiplier: SpeedMultiplier }
  | { type: 'match:commander_pulse'; playerId: string; x: number; z: number }
  | { type: 'match:unit_skill'; uid: string; targetX: number; targetZ: number; skillIndex?: number }
  | { type: 'chat:msg'; message: ChatMessage }
  | { type: 'chat:system_private'; text: string }
  | { type: 'admin:unlocked'; session: AdminSessionInfo }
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
  | { type: 'announcement:global'; announcement: GlobalAnnouncement | null }
  | { type: 'auth:error'; error: string };

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer = 0;
  private closedByUser = false;
  private listeners = new Set<(ev: ServerEvent) => void>();
  private statusListeners = new Set<(connected: boolean) => void>();

  public playerId: string | null = null;
  // Kept strictly in memory (never localStorage/sessionStorage)
  private sessionToken: string | null = null;
  private adminToken: string | null = null;
  public playerColor = '#38bdf8';
  public connected = false;
  private pendingName = '';
  private idTokenProvider: (() => Promise<string | null>) | null = null;
  private lastMoveSentAt = 0;

  public connect(playerName: string, idTokenProvider?: () => Promise<string | null>) {
    this.pendingName = playerName;
    if (idTokenProvider) {
      this.idTokenProvider = idTokenProvider;
    }
    this.closedByUser = false;
    this.openSocket();
  }

  private openSocket() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = async () => {
        try {
          const idToken = this.idTokenProvider ? await this.idTokenProvider() : null;
          if (!idToken || ws.readyState !== WebSocket.OPEN) {
            ws.close(1008, 'Missing Google auth token');
            return;
          }
          this.connected = true;
          this.emitStatus(true);
          this.send({ type: 'player:auth', idToken, name: this.pendingName });
        } catch {
          ws.close(1008, 'Auth token fetch failed');
        }
      };

      ws.onmessage = (e) => {
        try {
          const ev = JSON.parse(String(e.data)) as ServerEvent;
          if (ev.type === 'welcome') {
            this.playerId = ev.playerId;
            this.sessionToken = ev.sessionToken;
            this.adminToken = ev.adminSession?.adminToken ?? null;
            this.playerColor = ev.color;
          } else if (ev.type === 'admin:unlocked') {
            this.adminToken = ev.session.adminToken;
          }
          this.listeners.forEach((cb) => cb(ev));
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.sessionToken = null;
        this.adminToken = null;
        this.emitStatus(false);
        this.ws = null;
        if (!this.closedByUser && this.idTokenProvider) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
        }
      };

      ws.onerror = () => {
        // onclose will handle reconnect
      };
    } catch {
      // ignore if ws unsupported
    }
  }

  private async apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
    if (!this.sessionToken) {
      throw new Error('Đang kết nối tới máy chủ, vui lòng thử lại sau giây lát.');
    }
    const res = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.sessionToken}`,
        ...(init?.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `Lỗi API (${res.status})`);
    }
    return data as T;
  }

  private async adminApiRequest<T>(path: string, init?: RequestInit): Promise<T> {
    if (!this.adminToken) {
      throw new Error('Phiên Admin chưa được kích hoạt.');
    }
    return this.apiRequest<T>(path, {
      ...init,
      headers: {
        ...(init?.headers || {}),
        'X-Admin-Token': this.adminToken,
      },
    });
  }

  public clearAdminToken() {
    this.adminToken = null;
  }

  // --- REST API Wrappers for Wallet, Spells, Matches, Coins, Mail, Leaderboard, Admin & Trade ---

  public fetchWalletAndInventory() {
    return this.apiRequest<{
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
      totalUnits: number;
    }>('/api/wallet');
  }

  public hydratePlayerState(payload: {
    playerName: string;
    coins: number;
    gemsAvailable: number;
    candyBalance: number;
    totalCandyEarned: number;
    totalCandySpent: number;
    dailyEarned: number;
    dailyCheckinClaimed: boolean;
    nextUnitIndex: number;
    bestWave: number;
    selectedMapId?: MapConfig['id'];
    christmasBestWave: number;
    christmasWins: number;
    christmasPassPoints: number;
    christmasClaimedTiers: number[];
    christmasPurchasedShop: UnitId[];
    spells: Record<SpellId, number>;
    units: InventoryItemRecord[];
    forceRestore?: boolean;
  }) {
    return this.apiRequest<{
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
      candyWallet: CandyWalletSnapshot;
      passState: ChristmasPassState;
      hydrated: boolean;
    }>('/api/player/hydrate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public syncInitialUnits(ownedUnits: Record<UnitId, number>) {
    return this.apiRequest<{ inventory: InventoryItemRecord[]; wallet: WalletSnapshot }>(
      '/api/gameplay/sync-units',
      { method: 'POST', body: JSON.stringify({ ownedUnits }) },
    );
  }

  public rollCoinsRandom(count: 1 | 5, idempotencyKey: string) {
    return this.apiRequest<CoinRandomResponse>('/api/coins/random', {
      method: 'POST',
      body: JSON.stringify({ count, idempotencyKey }),
    });
  }

  public rollGemsRandom(count: 1 | 5, idempotencyKey: string) {
    return this.apiRequest<GemRandomResponse>('/api/gems/random', {
      method: 'POST',
      body: JSON.stringify({ count, idempotencyKey }),
    });
  }

  public grantGachaUnits(unitIds: UnitId[]) {
    return this.apiRequest<{ created: InventoryItemRecord[]; inventory: InventoryItemRecord[] }>(
      '/api/gameplay/gacha-grant',
      { method: 'POST', body: JSON.stringify({ unitIds }) },
    );
  }

  public startMatchTicket(mapId: MapConfig['id'], endlessMode = false) {
    return this.apiRequest<{ matchToken: string; mapId: MapConfig['id']; endlessMode: boolean }>(
      '/api/gameplay/match-start',
      { method: 'POST', body: JSON.stringify({ mapId, endlessMode }) },
    );
  }

  public reportWaveCheckpoint(
    matchToken: string,
    waveReached: number,
    waveCoins: number,
    endlessMode: boolean,
  ) {
    return this.apiRequest<{
      wallet: WalletSnapshot;
      coinsAwarded: number;
      milestoneGemsAwarded: number;
      milestoneCoinsAwarded: number;
      milestoneLabel: string | null;
      newRecord: boolean;
      bestWave: number;
    }>('/api/gameplay/wave-checkpoint', {
      method: 'POST',
      body: JSON.stringify({ matchToken, waveReached, waveCoins, endlessMode }),
    });
  }

  public completeMatchTicket(
    matchToken: string,
    won: boolean,
    waveReached = 0,
    unbankedCoins = 0,
  ) {
    return this.apiRequest<{
      gemsAwarded: number;
      coinsAwarded: number;
      candyAwarded: number;
      wallet: WalletSnapshot;
    }>('/api/gameplay/match-complete', {
      method: 'POST',
      body: JSON.stringify({ matchToken, won, waveReached, unbankedCoins }),
    });
  }

  // --- Christmas Event APIs ---

  public getCandyBalance() {
    return this.apiRequest<{
      wallet: WalletSnapshot;
      candyWallet: CandyWalletSnapshot;
      passState: ChristmasPassState;
      logs: CandyLogRecord[];
    }>('/christmas/candy/balance');
  }

  public addChristmasMatchCandy(opts: {
    amount?: number;
    source?: string;
    requestId: string;
    matchToken?: string;
    won?: boolean;
    waveReached?: number;
  }) {
    return this.apiRequest<{
      candyWallet: CandyWalletSnapshot;
      wallet: WalletSnapshot;
      amountDelta: number;
      deduplicated: boolean;
    }>('/christmas/candy/add', {
      method: 'POST',
      body: JSON.stringify({
        amount: opts.amount ?? 0,
        source: opts.source || 'wave_christmas',
        request_id: opts.requestId,
        matchToken: opts.matchToken,
        won: opts.won,
        waveReached: opts.waveReached,
      }),
    });
  }

  public rollChristmasUnit(crateType: ChristmasCrateType, count: 1 | 5, requestId: string) {
    return this.apiRequest<ChristmasRollResponse>('/christmas/roll', {
      method: 'POST',
      body: JSON.stringify({ crateType, count, request_id: requestId }),
    });
  }

  public getChristmasRollHistory(limit = 30) {
    return this.apiRequest<{ items: ChristmasRollRecord[] }>(
      `/christmas/roll/history?limit=${limit}`,
    );
  }

  public getChristmasLeaderboard(limit = 50) {
    return this.apiRequest<{ entries: ChristmasLeaderboardEntry[] }>(
      `/christmas/leaderboard?limit=${limit}`,
    );
  }

  public claimChristmasPassTier(tier: number) {
    return this.apiRequest<{
      item: InventoryItemRecord;
      wallet: WalletSnapshot;
      passState: ChristmasPassState;
      inventory: InventoryItemRecord[];
    }>('/christmas/pass/claim', {
      method: 'POST',
      body: JSON.stringify({ tier }),
    });
  }

  public purchaseChristmasShopUnit(unitId: UnitId, currency: 'candy' | 'gems') {
    return this.apiRequest<{
      item: InventoryItemRecord;
      wallet: WalletSnapshot;
      candyWallet: CandyWalletSnapshot;
      passState: ChristmasPassState;
      inventory: InventoryItemRecord[];
    }>('/christmas/shop/buy', {
      method: 'POST',
      body: JSON.stringify({ unitId, currency }),
    });
  }

  public buySpell(spellId: SpellId) {
    return this.apiRequest<{ wallet: WalletSnapshot }>('/api/spells/buy', {
      method: 'POST',
      body: JSON.stringify({ spellId }),
    });
  }

  public consumeSpell(spellId: SpellId) {
    return this.apiRequest<{ wallet: WalletSnapshot }>('/api/spells/consume', {
      method: 'POST',
      body: JSON.stringify({ spellId }),
    });
  }

  public inviteTrade(target: string) {
    return this.apiRequest<{ trade: TradeSessionSnapshot }>('/api/trades/invite', {
      method: 'POST',
      body: JSON.stringify({ target }),
    });
  }

  public respondTrade(tradeId: string, accept: boolean) {
    return this.apiRequest<{ trade: TradeSessionSnapshot }>(`/api/trades/${tradeId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ accept }),
    });
  }

  public modifyTradeItem(tradeId: string, action: 'add' | 'remove', instanceId: string) {
    return this.apiRequest<{ trade: TradeSessionSnapshot; inventory: InventoryItemRecord[] }>(
      `/api/trades/${tradeId}/items`,
      { method: 'POST', body: JSON.stringify({ action, instanceId }) },
    );
  }

  public setTradeGems(tradeId: string, amount: number) {
    return this.apiRequest<{ trade: TradeSessionSnapshot; wallet: WalletSnapshot }>(
      `/api/trades/${tradeId}/gems`,
      { method: 'POST', body: JSON.stringify({ amount }) },
    );
  }

  public setTradeLock(tradeId: string, locked: boolean) {
    return this.apiRequest<{ trade: TradeSessionSnapshot }>(`/api/trades/${tradeId}/lock`, {
      method: 'POST',
      body: JSON.stringify({ locked }),
    });
  }

  public confirmTrade(tradeId: string) {
    return this.apiRequest<{
      trade: TradeSessionSnapshot;
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
    }>(`/api/trades/${tradeId}/confirm`, { method: 'POST' });
  }

  public cancelTrade(tradeId: string, reason?: string) {
    return this.apiRequest<{
      trade: TradeSessionSnapshot;
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
    }>(`/api/trades/${tradeId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  public fetchTradeHistory(params: {
    page?: number;
    limit?: number;
    status?: TradeHistoryStatus | 'ALL';
    partner?: string;
    hasGems?: boolean;
    from?: number;
    to?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.status) qs.set('status', params.status);
    if (params.partner) qs.set('partner', params.partner);
    if (params.hasGems) qs.set('hasGems', 'true');
    if (params.from) qs.set('from', String(params.from));
    if (params.to) qs.set('to', String(params.to));
    return this.apiRequest<TradeHistoryPage>(`/api/trades/history?${qs.toString()}`);
  }

  public fetchTradeHistoryDetail(tradeId: string) {
    return this.apiRequest<{ record: TradeHistoryRecord }>(`/api/trades/history/${tradeId}`);
  }

  public fetchUnitCatalog(params?: {
    rarity?: Rarity | 'ALL';
    status?: UnitCatalogStatus | 'ALL';
    eventTag?: string;
    metaTier?: MetaTier | 'ALL';
    search?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.rarity && params.rarity !== 'ALL') qs.set('rarity', params.rarity);
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params?.eventTag && params.eventTag !== 'ALL') qs.set('event_tag', params.eventTag);
    if (params?.metaTier && params.metaTier !== 'ALL') qs.set('meta_tier', params.metaTier);
    if (params?.search) qs.set('search', params.search);
    const qStr = qs.toString();
    return this.apiRequest<{ total: number; units: UnitDef[] }>(
      `/api/units/catalog${qStr ? `?${qStr}` : ''}`,
    );
  }

  public fetchIndexedInventory(params?: {
    index?: string;
    search?: string;
    rarity?: Rarity | 'ALL';
    level?: number;
    eventTag?: string;
    metaTier?: MetaTier | 'ALL';
    sortBy?: 'index' | 'rarity' | 'level' | 'value';
    sortDir?: 'asc' | 'desc';
  }) {
    const qs = new URLSearchParams();
    if (params?.index) qs.set('index', params.index);
    if (params?.search) qs.set('search', params.search);
    if (params?.rarity && params.rarity !== 'ALL') qs.set('rarity', params.rarity);
    if (params?.level && params.level > 0) qs.set('level', String(params.level));
    if (params?.eventTag && params.eventTag !== 'ALL') qs.set('event_tag', params.eventTag);
    if (params?.metaTier && params.metaTier !== 'ALL') qs.set('meta_tier', params.metaTier);
    if (params?.sortBy) qs.set('sort_by', params.sortBy);
    if (params?.sortDir) qs.set('sort_dir', params.sortDir);
    const qStr = qs.toString();
    return this.apiRequest<{ total: number; items: InventoryItemRecord[] }>(
      `/api/units/inventory${qStr ? `?${qStr}` : ''}`,
    );
  }

  public recruitUnitWithGems(unitId: UnitId) {
    return this.apiRequest<{
      item: InventoryItemRecord;
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
      cost: number;
    }>('/api/units/recruit', {
      method: 'POST',
      body: JSON.stringify({ unitId }),
    });
  }

  public upgradeUnitWithGems(instanceId: string) {
    return this.apiRequest<{
      item: InventoryItemRecord;
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
      cost: number;
    }>(`/api/units/${instanceId}/upgrade`, {
      method: 'POST',
    });
  }

  public claimDailyCheckin() {
    return this.apiRequest<{ gemsAwarded: number; wallet: WalletSnapshot }>(
      '/api/gems/daily-checkin',
      { method: 'POST' },
    );
  }

  public debitGems(amount: number, reason: string) {
    return this.apiRequest<{ wallet: WalletSnapshot }>('/api/gems/debit', {
      method: 'POST',
      body: JSON.stringify({ amount, reason }),
    });
  }

  public fetchAuditLogs(params?: {
    page?: number;
    limit?: number;
    category?: AuditLogCategory | 'ALL';
    action?: string;
    eventTag?: string;
    from?: number;
    to?: number;
    search?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params?.action && params.action !== 'ALL') qs.set('action', params.action);
    if (params?.eventTag && params.eventTag !== 'ALL') qs.set('event_tag', params.eventTag);
    if (params?.from) qs.set('from', String(params.from));
    if (params?.to) qs.set('to', String(params.to));
    if (params?.search) qs.set('search', params.search);
    return this.apiRequest<AuditLogPage>(`/api/logs?${qs.toString()}`);
  }

  public fetchAuditLogDetail(logId: string) {
    return this.apiRequest<{ record: AuditLogRecord }>(`/api/logs/${logId}`);
  }

  // --- Mailbox & Leaderboard APIs ---

  public fetchMailbox(page = 1, limit = 10) {
    return this.apiRequest<MailPage>(`/api/mailbox?page=${page}&limit=${limit}`);
  }

  public markMailRead(mailId: string) {
    return this.apiRequest<{ mail: MailRecord }>(`/api/mailbox/${mailId}/read`, {
      method: 'POST',
    });
  }

  public claimMail(mailId: string) {
    return this.apiRequest<{
      mail: MailRecord;
      wallet: WalletSnapshot;
      grantedItems: InventoryItemRecord[];
      inventory: InventoryItemRecord[];
    }>(`/api/mailbox/${mailId}/claim`, { method: 'POST' });
  }

  public claimAllMails() {
    return this.apiRequest<{
      claimedCount: number;
      gemsClaimed: number;
      coinsClaimed: number;
      unitsClaimed: number;
      wallet: WalletSnapshot;
      inventory: InventoryItemRecord[];
    }>('/api/mailbox/claim-all', { method: 'POST' });
  }

  public fetchLeaderboard(seasonId?: string, limit = 50) {
    const qs = new URLSearchParams();
    if (seasonId) qs.set('season', seasonId);
    qs.set('limit', String(limit));
    return this.apiRequest<LeaderboardResponse>(`/api/leaderboard?${qs.toString()}`);
  }

  public fetchWealthLeaderboard(category: WealthLeaderboardCategory, limit = 50) {
    const qs = new URLSearchParams({
      category,
      limit: String(limit),
    });
    return this.apiRequest<WealthLeaderboardResponse>(`/api/leaderboard/wealth?${qs.toString()}`);
  }

  // --- Hidden Admin APIs ---

  public adminListPlayers() {
    return this.adminApiRequest<{ players: AdminPlayerOverview[] }>('/api/admin/players');
  }

  public adminGetPlayerInventory(targetId: string, page = 1, limit = 40, search = '') {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search.trim()) qs.set('search', search.trim());
    return this.adminApiRequest<{
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      items: InventoryItemRecord[];
    }>(`/api/admin/players/${targetId}/inventory?${qs.toString()}`);
  }

  public adminGetPlayerLogs(targetId: string, page = 1, limit = 20, category = 'ALL') {
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      category,
    });
    return this.adminApiRequest<AuditLogPage>(`/api/admin/players/${targetId}/logs?${qs.toString()}`);
  }

  public adminGiveUnit(payload: {
    targetPlayerId: string;
    unitId: UnitId;
    quantity: number;
    level: number;
    attackCooldownSec?: number | null;
    reason?: string;
  }) {
    return this.adminApiRequest<{
      grantedCount: number;
      firstIndex: string;
      lastIndex: string;
      sampleItem: InventoryItemRecord;
      totalTargetUnits: number;
    }>('/api/admin/give-unit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public adminGiveGems(payload: { targetPlayerId: string; amount: number; reason: string }) {
    return this.adminApiRequest<{ wallet: WalletSnapshot; actualDelta: number }>(
      '/api/admin/give-gems',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  }

  public adminGiveMoney(payload: { targetPlayerId: string; amount: number; reason?: string }) {
    return this.adminApiRequest<{ playerId: string; amount: number; reason: string }>(
      '/api/admin/give-money',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  }

  public adminRevokeUnit(instanceId: string, reason?: string) {
    return this.adminApiRequest<{ playerId: string; revokedIndex: string; unitName: string }>(
      `/api/admin/units/${instanceId}`,
      { method: 'DELETE', body: JSON.stringify({ reason }) },
    );
  }

  public adminModeratePlayer(
    targetId: string,
    action: 'kick' | 'ban' | 'unban',
    reason: string,
  ) {
    return this.adminApiRequest<{
      playerId: string;
      ip: string;
      banned: boolean;
      action: 'kick' | 'ban' | 'unban';
    }>(`/api/admin/players/${targetId}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ action, reason }),
    });
  }

  public adminSendMail(payload: {
    recipientId: string | 'ALL';
    title: string;
    body: string;
    gems: number;
    coins: number;
    units: MailUnitAttachment[];
    expireHours: number;
  }) {
    return this.adminApiRequest<{ sentCount: number; mailIds: string[] }>('/api/admin/mail/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public adminResetLeaderboardSeason(seasonName?: string) {
    return this.adminApiRequest<{
      previousSeasonId: string;
      newSeasonId: string;
      newSeasonName: string;
    }>('/api/admin/leaderboard/reset-season', {
      method: 'POST',
      body: JSON.stringify({ seasonName }),
    });
  }

  public adminSetWeather(weatherId: WeatherId, durationMinutes = 15, durationSeconds?: number) {
    return this.adminApiRequest<{ weather: ActiveWeatherState }>('/api/admin/weather', {
      method: 'POST',
      body: JSON.stringify({
        action: 'set',
        weatherId,
        durationMinutes,
        ...(durationSeconds !== undefined ? { durationSeconds } : {}),
      }),
    });
  }

  public adminClearWeather() {
    return this.adminApiRequest<{ weather: null }>('/api/admin/weather', {
      method: 'POST',
      body: JSON.stringify({ action: 'clear' }),
    });
  }

  public adminSendAnnouncement(payload: {
    title: string;
    message: string;
    theme: GlobalAnnouncementTheme;
    durationSeconds: number;
  }) {
    return this.adminApiRequest<{ announcement: GlobalAnnouncement }>('/api/admin/announcement', {
      method: 'POST',
      body: JSON.stringify({ action: 'send', ...payload }),
    });
  }

  public adminClearAnnouncement() {
    return this.adminApiRequest<{ announcement: null }>('/api/admin/announcement', {
      method: 'POST',
      body: JSON.stringify({ action: 'clear' }),
    });
  }

  public claimWeatherBossReward(weatherEventId: string) {
    return this.apiRequest<{
      coinsAwarded: number;
      gemsAwarded: number;
      bossName: string;
      weatherName: string;
      wallet: WalletSnapshot;
    }>('/api/gameplay/weather-boss-kill', {
      method: 'POST',
      body: JSON.stringify({ weatherEventId }),
    });
  }

  // --- WebSocket Event Bus & Room Actions ---

  private emitStatus(val: boolean) {
    this.statusListeners.forEach((cb) => cb(val));
  }

  public onEvent(cb: (ev: ServerEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public onStatus(cb: (connected: boolean) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.connected);
    return () => this.statusListeners.delete(cb);
  }

  public send(data: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  public setName(name: string) {
    this.pendingName = name;
    this.send({ type: 'player:hello', name });
  }

  public sendMove(x: number, z: number, yaw: number) {
    const now = performance.now();
    if (now - this.lastMoveSentAt < 65) return; // ~15Hz throttle
    this.lastMoveSentAt = now;
    this.send({ type: 'player:move', x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(2)) });
  }

  public createRoom(name: string, mapId: MapConfig['id'], endlessMode = false) {
    this.send({ type: 'room:create', name, mapId, endlessMode });
  }

  public joinRoom(code: string) {
    this.send({ type: 'room:join', code });
  }

  public leaveRoom() {
    this.send({ type: 'room:leave' });
  }

  public startRoomMatch() {
    this.send({ type: 'room:start' });
  }

  public sendUnitPlace(unit: {
    uid: string;
    unitId: UnitId;
    x: number;
    z: number;
    level?: number;
    totalInvested: number;
    attackCooldownSec?: number | null;
  }) {
    this.send({ type: 'match:unit_place', unit });
  }

  public sendUnitUpgrade(uid: string, level: number, totalInvested: number) {
    this.send({ type: 'match:unit_upgrade', uid, level, totalInvested });
  }

  public sendUnitTarget(uid: string, targetMode: TargetMode) {
    this.send({ type: 'match:unit_target', uid, targetMode });
  }

  public sendUnitSell(uid: string) {
    this.send({ type: 'match:unit_sell', uid });
  }

  public sendWaveStart(wave: number) {
    this.send({ type: 'match:wave_start', wave });
  }

  public sendSpeedToggle(speedMultiplier: SpeedMultiplier) {
    this.send({ type: 'match:speed_toggle', speedMultiplier });
  }

  public sendPulse() {
    this.send({ type: 'match:pulse' });
  }

  public sendUnitSkill(uid: string, targetX: number, targetZ: number, skillIndex = 0) {
    this.send({ type: 'match:unit_skill', uid, targetX, targetZ, skillIndex });
  }

  public sendChat(text: string) {
    this.send({ type: 'chat:send', text });
  }

  public dispose() {
    this.closedByUser = true;
    clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

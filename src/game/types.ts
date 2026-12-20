export type Rarity =
  | 'common'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'special'
  | 'godly'
  | 'ultimate'
  | 'celestial'
  | 'secret'
  | 'divine'
  | 'super_divine'
  | 'error';

export type MetaTier = 'S' | 'A' | 'Special' | 'C' | 'D';

export type UnitCatalogStatus = 'available' | 'event' | 'removed';

export type SpeedMultiplier = 1 | 2 | 3 | 4 | 5;
export const SPEED_MULTIPLIERS: readonly SpeedMultiplier[] = [1, 2, 3, 4, 5];

export type SkillEffectType =
  | 'nuke'
  | 'beam'
  | 'time_stop'
  | 'barrage'
  | 'blade_storm'
  | 'lucky_nova'
  | 'economy_surge'
  | 'electro_chain'
  | 'void_exec'
  | 'orbital_carpet'
  | 'tai_chi_supreme'
  | 'divine_trinity'
  | 'so_tan_cosmic_rod'
  | 'so_tan_cuu_ngu'
  | 'so_tan_tuong_van'
  | 'so_tan_form2_dragon'
  | 'so_tan_form2_phoenix_tiger'
  | 'so_tan_form2_supreme'
  | 'blizzard'
  | 'chrono_overwind'
  | 'gift_bomb'
  | 'frost_line'
  | 'white_dragon_sea_cleave'
  | 'dj_bass_drop'
  | 'fan_giant_tornado'
  | 'fan_chain_tornado'
  | 'glitch_mass_convert'
  | 'glitch_time_freeze'
  | 'glitch_ultimate_feedback'
  | 'santa_summon_inferno'
  | 'santa_dimensional_slash'
  | 'nightmare_eclipse_nova'
  | 'abyss_black_hole'
  | 'shadow_chrono_eclipse'
  | 'blood_eclipse_beam'
  | 'sovereign_domain_slash';

export interface UnitSkillDef {
  name: string;
  description: string;
  effectType: SkillEffectType;
  maxLevelDamage: number;
  fixedDamage?: number;
  cooldownSec: number;
  aoeRadius: number;
  slowFactor?: number;
  slowDuration?: number;
  freezeNonBossSec?: number;
  bossSlowFactor?: number;
  vulnerabilityBonus?: number;
  durationSec?: number;
  spawnerBoostSec?: number;
  bonusCash?: number;
  knockbackDistance?: number;
  primaryColor: number;
  secondaryColor: number;
  accentHex: string;
}

export interface UnitSkillVariant {
  id: string;
  name: string;
  description: string;
  effectType: SkillEffectType;
  damageScale: number;
  fixedDamage?: number;
  cooldownSec: number;
  aoeRadius: number;
  slowFactor?: number;
  slowDuration?: number;
  freezeNonBossSec?: number;
  bossSlowFactor?: number;
  vulnerabilityBonus?: number;
  durationSec?: number;
  spawnerBoostSec?: number;
  bonusCash?: number;
  knockbackDistance?: number;
  requiresForm2?: boolean;
  primaryColor: number;
  secondaryColor: number;
  accentHex: string;
}

export interface PlacedUnitSkillSlot {
  index: number;
  id: string;
  name: string;
  description: string;
  damage: number;
  cooldown: number;
  maxCooldown: number;
  aoeRadius: number;
  requiresForm2: boolean;
  unlocked: boolean;
  accentHex: string;
}

export interface SkillCastBanner {
  id: number;
  unitName: string;
  skillName: string;
  damage: number;
  accentHex: string;
  bonusCash?: number;
}

export type UnitId =
  // Existing core units
  | 'cameraman_basic'
  | 'speakerman_mini'
  | 'tv_man'
  | 'cameraman_dual'
  | 'drillman_mech'
  | 'speakerman_large'
  | 'titan_cameraman'
  | 'titan_speakerman'
  | 'titan_tvman'
  | 'titan_clockman'
  // Tier S
  | 'nuke_titan_tv_man'
  | 'upgraded_titan_cinemaman'
  | 'upgraded_titan_speakerman'
  | 'upgraded_titan_cameraman'
  | 'titan_samurai_speakerwoman'
  | 'executioner_speakerman'
  | 'bombardiro_crocodilo'
  | 'titan_eggreaper'
  | 'omega_reactor_overlord'
  | 'jetpack_cameraman'
  | 'corrupted_cameraman'
  | 'laser_cameraman_car'
  // Tier A
  | 'titan_drillman'
  | 'titan_cinemaman'
  | 'tv_woman'
  | 'mafia_boss_cameraman'
  | 'spider_tv'
  | 'engineer_cameraman'
  | 'camera_spider'
  | 'glitch_cameraman'
  | 'hunter_astro_mutant'
  | 'large_scientist_cameraman'
  // Special / Utility
  | 'quantum_cameraman'
  | 'titan_warlord_clockman'
  | 'chained_watchman_of_doom'
  | 'santa_tv_man'
  | 'scientist_cameraman'
  | 'scientist_cameraman_1337'
  // Low / Common (C/D)
  | 'camerawoman'
  // Event / Versioned
  | 'telanthric_titan'
  | 'titan_speakerman_3'
  | 'upgraded_titan_clockman'
  // St. Patrick's Day 2024 Event Units
  | 'titan_clover_man'
  | 'leprechaun_cameraman'
  | 'pot_o_gold_cameraman'
  // Secret, Divine & Super Divine Units
  | 'so_hien_vien'
  | 'truong_sinh_dieu_de'
  | 'long_dieu_thien'
  | 'so_tan'
  | 'dj_tv_man'
  | 'titan_fanman'
  | 'glitch_converter'
  | 'santa_tv_man_error'
  // Christmas Event Units (15 Units)
  | 'jolly_cameraman'
  | 'festive_speakerman'
  | 'snowboard_cameraman'
  | 'snowglobe_tv_man'
  | 'titan_yeti_tv_man'
  | 'coal_cameraman'
  | 'krampus_cameraman'
  | 'titan_krampus'
  | 'hot_cocoa_speakerwoman'
  | 'christmas_lights_speakerman'
  | 'wreath_camerawoman'
  | 'nutcracker_cameraman'
  | 'titan_clockmaker'
  | 'titan_santa_tv_man'
  | 'northern_titan_clockman'
  // Nightmare Event Units (15 Brand-New Units)
  | 'nightmare_cameraman'
  | 'phantom_speakerman'
  | 'reaper_cameraman'
  | 'dread_tv_man'
  | 'titan_nightmare_tv_man'
  | 'void_stalker_cameraman'
  | 'blood_moon_speakerwoman'
  | 'titan_abyss_overlord'
  | 'soul_lantern_cameraman'
  | 'curse_bell_speakerman'
  | 'shadow_blade_camerawoman'
  | 'hollow_knight_tv_man'
  | 'titan_shadow_clockman'
  | 'titan_blood_eclipse'
  | 'nightmare_sovereign_titan'
  // Minecraft Event Units (8 New Units)
  | 'mc_steve_cameraman'
  | 'mc_skeleton_sniper'
  | 'mc_creeper_speakerman'
  | 'mc_blaze_speaker'
  | 'mc_enderman_tv_man'
  | 'mc_iron_golem_titan'
  | 'mc_wither_tv_titan'
  | 'mc_herobrine_overlord';

export type SpellId = 'meteor_strike' | 'time_freeze' | 'cash_boost' | 'heal_citadel';

export type EnemyType =
  | 'basic'
  | 'speed'
  | 'armor'
  | 'rocket'
  | 'astro'
  | 'boss'
  | 'skibidi_krampus'
  | 'caroler_trio'
  | 'xmas_jetpack_trio'
  | 'frost_toilet'
  | 'frost_skull_boss'
  | 'nightmare_wraith'
  | 'shadow_stalker'
  | 'dread_juggernaut'
  | 'nightmare_eclipse_boss'
  | 'weather_boss_50m'
  | 'mc_zombie_toilet'
  | 'mc_skeleton_toilet'
  | 'mc_creeper_toilet'
  | 'mc_enderman_toilet'
  | 'mc_ender_dragon_boss';

export type TargetMode = 'first' | 'strongest' | 'closest';

export type GameScreen = 'lobby' | 'playing';

export type PlayStatus = 'idle' | 'active' | 'paused' | 'victory' | 'gameover';

export type LobbyZoneId =
  | 'gacha'
  | 'nightmare_gacha'
  | 'christmas_gacha'
  | 'minecraft_gacha'
  | 'armory'
  | 'online'
  | 'battle'
  | null;

export type LobbyTeleportTarget = Exclude<LobbyZoneId, null> | 'center';

export interface UnitDef {
  id: UnitId;
  name: string;
  rarity: Rarity;
  metaTier: MetaTier;
  role: string;
  unitClass?: string;
  sourceLabel?: string;
  isFarm?: boolean;
  isBooster?: boolean;
  isGemRandomOnly?: boolean;
  isLineAoe?: boolean;
  isConeAoe?: boolean;
  coneHalfAngleRad?: number;
  auraDamageBoostPct?: number;
  auraCdReductionPct?: number;
  isSpawner?: boolean;
  splashRadius?: number;
  description: string;
  ability: string;
  deployCost: number;
  baseDamage: number;
  baseRange: number;
  baseFireRate: number;
  aoeRadius?: number;
  knockbackDistance?: number;
  slowFactor?: number;
  slowDuration?: number;
  projectileColor: number;
  accentColor: string;
  upgradeCosts: [number, number, number, number];
  maxLevel?: number;
  estimatedValue: number; // base_value in Gems
  isTradeable: boolean;
  status: UnitCatalogStatus;
  eventTag: string | null;
  recruitGemCost: number | null; // null for event/removed units
}

export interface SpellDef {
  id: SpellId;
  name: string;
  description: string;
  gemCost: number;
  cooldownSec: number;
  accentColor: string;
}

export interface EnemyDef {
  type: EnemyType;
  name: string;
  maxHp: number;
  speed: number;
  rewardCash: number;
  rewardCoins: number;
  damageToBase: number;
  scale: number;
  isBoss?: boolean;
}

export interface WaveSpawnGroup {
  enemyType: EnemyType;
  count: number;
  interval: number;
  delayBefore: number;
}

export interface WaveConfig {
  waveNumber: number;
  title: string;
  groups: WaveSpawnGroup[];
  clearCashBonus: number;
  clearCoinBonus: number;
}

export interface MapConfig {
  id:
    | 'city_avenue'
    | 'reactor_yard'
    | 'hell_abyss'
    | 'nightmare_realm'
    | 'christmas_wonderland'
    | 'minecraft_overworld';
  name: string;
  subtitle: string;
  difficulty: string;
  hpMultiplier: number;
  speedMultiplier: number;
  winGemsReward: number;
  groundColor: number;
  roadColor: number;
  fogColor: number;
  skyColor: number;
  waypoints: [number, number][];
}

export interface PlacedUnitInfo {
  uid: string;
  unitId: UnitId;
  ownerId: string;
  ownerName: string;
  level: number;
  maxLevel: number;
  damage: number;
  range: number;
  fireRate: number;
  attackCooldownSec: number;
  isCustomAttackSpeed: boolean;
  aoeRadius: number;
  slowFactor: number;
  nextDamage: number | null;
  nextRange: number | null;
  nextFireRate: number | null;
  upgradeCost: number | null;
  sellValue: number;
  totalDamageDealt: number;
  kills: number;
  targetMode: TargetMode;
  buffedByCommander: boolean;
  isBooster?: boolean;
  djDmgBoostPct?: number;
  djCdReductionPct?: number;
  djAuraDamageBoostPct?: number;
  djAuraCooldownReductionPct?: number;
  glitchDmgBoostPct?: number;
  glitchCdReductionPct?: number;
  glitchAuraDamageBoostPct?: number;
  glitchAuraCooldownReductionPct?: number;
  skillName: string;
  skillDescription: string;
  skillDamage: number;
  nextSkillDamage: number | null;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillAoeRadius: number;
  skillBonusCash: number;
  skillAccentHex: string;
  form2Active?: boolean;
  form2KillsRequired?: number;
  form2DamageBonusPct?: number;
  skillSlots?: PlacedUnitSkillSlot[];
}

export interface ActiveBossHUD {
  name: string;
  hp: number;
  maxHp: number;
  abilityBanner: string | null;
  slowedPct: number;
  vulnerablePct: number;
}

export interface BattleSnapshot {
  status: PlayStatus;
  cash: number;
  baseHp: number;
  maxBaseHp: number;
  wave: number;
  totalWaves: number;
  endlessMode: boolean;
  christmasMode: boolean;
  waveActive: boolean;
  enemiesRemaining: number;
  earnedCoins: number;
  earnedGems: number;
  earnedCandy: number;
  earnedGrassBlocks?: number;
  kills: number;
  speedMultiplier: SpeedMultiplier;
  autoWave: boolean;
  autoSkill: boolean;
  placingUnitId: UnitId | null;
  selectedUnit: PlacedUnitInfo | null;
  skillCooldown: number;
  skillMaxCooldown: number;
  spellCooldowns: Record<SpellId, number>;
  commanderBuffActive: boolean;
  activeBoss: ActiveBossHUD | null;
  announcement: string | null;
  lastSkillBanner: SkillCastBanner | null;
  isOnlineMatch: boolean;
  roomCode: string | null;
  teammatesCount: number;
  mapId: MapConfig['id'];
}

export interface PlayerProgress {
  playerName: string;
  coins: number;
  gems: number;
  ownedUnits: Record<UnitId, number>;
  ownedSpells: Record<SpellId, number>;
  equippedUnits: UnitId[];
  selectedMapId: MapConfig['id'];
  bestWave: number;
  totalWins: number;
  muted: boolean;
}

export interface GachaResultItem {
  unitId: UnitId;
  isNew: boolean;
  duplicateCoinBonus: number;
}

// --- Online Multiplayer Types ---

export interface OnlinePlayerSummary {
  id: string;
  name: string;
  color: string;
  x: number;
  z: number;
  yaw: number;
  roomCode: string | null;
}

export interface OnlineRoomSummary {
  code: string;
  name: string;
  hostId: string;
  hostName: string;
  mapId: MapConfig['id'];
  endlessMode?: boolean;
  status: 'waiting' | 'playing';
  players: { id: string; name: string; color: string; ready: boolean }[];
  maxPlayers: number;
}

export interface RemoteUnitData {
  uid: string;
  unitId: UnitId;
  ownerId: string;
  ownerName: string;
  x: number;
  z: number;
  level: number;
  totalInvested: number;
  targetMode: TargetMode;
  attackCooldownSec?: number | null;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderColor: string;
  text: string;
  ts: number;
}

// --- Unit Index, Wallet, Audit Logs & Trade Types ---

export type TradeStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'LOCKED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'FAILED';

export type TradeHistoryStatus = 'SUCCESS' | 'CANCELLED' | 'EXPIRED' | 'FAILED';

export interface InventoryItemRecord {
  instanceId: string;
  ownerId: string;
  unitIndex: string; // e.g. "#001"
  unitIndexNum: number; // e.g. 1
  originOwnerId: string;
  originIndex: string;
  unitId: UnitId;
  name: string;
  rarity: Rarity;
  metaTier: MetaTier;
  level: number;
  damage: number;
  range: number;
  attackSpeed: number;
  attackCooldownSec?: number | null;
  isCustomAttackSpeed?: boolean;
  ability: string;
  quantity: number;
  estimatedValue: number; // Scales with level from base_value
  bound: boolean;
  status: UnitCatalogStatus;
  eventTag: string | null;
  lockedByTradeId: string | null;
  acquiredAt: number;
  expiresAt: number | null;
}

export interface WalletSnapshot {
  playerId: string;
  coins: number;
  candy: number;
  gemsAvailable: number;
  gemsFrozen: number;
  dailyEarned: number;
  dailyCap: number;
  dailyCheckinClaimed: boolean;
  nextUnitIndex: number;
  version: number;
  spells: Record<SpellId, number>;
}

export type AuditLogCategory = 'UNIT' | 'GEMS' | 'COINS' | 'CANDY' | 'ADMIN' | 'MAIL';

export interface AuditLogRecord {
  id: string;
  category: AuditLogCategory;
  playerId: string;
  playerName: string;
  action: string;
  timestamp: number;
  unitInstanceId: string | null;
  unitIndex: string | null;
  unitId: UnitId | null;
  unitName: string | null;
  eventTag: string | null;
  gemsDelta: number;
  coinsDelta?: number;
  balanceBefore: number | null;
  balanceAfter: number | null;
  reason: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface AuditLogPage {
  items: AuditLogRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TradeSideState {
  playerId: string;
  playerName: string;
  items: InventoryItemRecord[];
  gems: number;
  locked: boolean;
  confirmed: boolean;
  estimatedTotalValue: number;
}

export interface TradeActionLog {
  ts: number;
  actorId: string;
  actorName: string;
  action: string;
  detail: string;
}

export interface TradeSessionSnapshot {
  id: string;
  status: TradeStatus;
  sideA: TradeSideState;
  sideB: TradeSideState;
  feeRate: number;
  maxGemsPerTrade: number;
  maxSlotsPerSide: number;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
  failureReason: string | null;
  logs: TradeActionLog[];
}

export interface TradeHistoryRecord {
  tradeId: string;
  playerId: string;
  timestamp: number;
  partnerId: string;
  partnerName: string;
  itemsGive: {
    instanceId: string;
    unitIndex: string;
    unitId: UnitId;
    name: string;
    rarity: Rarity;
    level: number;
    eventTag: string | null;
    quantity: number;
  }[];
  itemsReceive: {
    instanceId: string;
    unitIndex: string;
    unitId: UnitId;
    name: string;
    rarity: Rarity;
    level: number;
    eventTag: string | null;
    quantity: number;
  }[];
  gemsGive: number;
  gemsReceive: number;
  feePaid: number;
  status: TradeHistoryStatus;
  failureReason: string | null;
}

export interface TradeHistoryPage {
  items: TradeHistoryRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AppNotification {
  id: string;
  kind: 'unit' | 'gems' | 'info' | 'mail';
  title: string;
  detail: string;
  ts: number;
}

// --- Mailbox System ---

export interface MailUnitAttachment {
  unitId: UnitId;
  unitName?: string;
  quantity: number;
  level: number;
  attackCooldownSec?: number | null;
}

export type MailStatus = 'unread' | 'read' | 'claimed' | 'expired';

export interface MailRecord {
  id: string;
  recipientId: string;
  senderName: string;
  title: string;
  body: string;
  gems: number;
  coins: number;
  units: MailUnitAttachment[];
  createdAt: number;
  expireAt: number;
  read: boolean;
  claimed: boolean;
  claimedAt: number | null;
  status: MailStatus;
}

export interface MailPage {
  items: MailRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount: number;
  unclaimedCount: number;
}

// --- Endless Wave & Global Leaderboard ---

export interface EndlessMilestoneReward {
  wave: number;
  coins: number;
  gems: number;
  label: string;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  bestWave: number;
  achievedAt: number;
  mapId: MapConfig['id'];
  seasonId: string;
}

export interface LeaderboardResponse {
  seasonId: string;
  seasonName: string;
  availableSeasons: { id: string; name: string; archivedAt: number | null }[];
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
}

export type WealthLeaderboardCategory = 'coins' | 'gems' | 'candy';

export interface WealthLeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  coins: number;
  gemsAvailable: number;
  candy: number;
  totalCandyEarned: number;
  bestWave: number;
  value: number;
}

export interface WealthLeaderboardResponse {
  category: WealthLeaderboardCategory;
  entries: WealthLeaderboardEntry[];
  myEntry: WealthLeaderboardEntry | null;
  totalPlayers: number;
}

// --- Coin Random (Server-Authoritative) ---

export interface CoinRandomResponse {
  wallet: WalletSnapshot;
  results: GachaResultItem[];
  createdItems: InventoryItemRecord[];
  inventory: InventoryItemRecord[];
  cost: number;
  balanceBefore: number;
  balanceAfter: number;
  deduplicated: boolean;
  luckMultiplier?: number;
}

export interface GemRandomPoolEntry {
  unitId: UnitId;
  probabilityPct: number;
  weight: number;
}

export interface GemRandomResponse {
  wallet: WalletSnapshot;
  results: GachaResultItem[];
  createdItems: InventoryItemRecord[];
  inventory: InventoryItemRecord[];
  cost: number;
  balanceBefore: number;
  balanceAfter: number;
  deduplicated: boolean;
  luckMultiplier?: number;
}

// --- Admin System ---

export interface AdminSessionInfo {
  adminToken: string;
  playerId: string;
  playerName: string;
  role: 'SUPER_ADMIN';
  activatedAt: number;
  expiresAt: number;
}

export interface AdminPlayerOverview {
  playerId: string;
  playerName: string;
  online: boolean;
  ip: string;
  device: string;
  coins: number;
  candy: number;
  gemsAvailable: number;
  gemsFrozen: number;
  unitCount: number;
  bestWave: number;
  banned: boolean;
  banReason: string | null;
  role: string;
}

export interface UnitBattleOverride {
  levelBonus?: number;
  attackCooldownSec?: number | null;
}

// --- Nightmare & Legacy Event System ---

export type NightmareCrateType = 'shadow' | 'abyss';
export type ChristmasCrateType = 'snow' | 'krampus' | NightmareCrateType;

export interface ChristmasCratePoolEntry {
  unitId: UnitId;
  probabilityPct: number;
  weight: number;
}

export interface ChristmasCrateDef {
  id: ChristmasCrateType;
  name: string;
  subtitle: string;
  costCandySingle: number;
  costCandyMulti: number;
  accentColor: string;
  pool: ChristmasCratePoolEntry[];
}

export interface CandyWalletSnapshot {
  playerId: string;
  candyBalance: number;
  totalCandyEarned: number;
  totalCandySpent: number;
  christmasBestWave: number;
  christmasWins: number;
  updatedAt: number;
}

export interface CandyLogRecord {
  id: string;
  playerId: string;
  amountDelta: number;
  balanceBefore: number;
  balanceAfter: number;
  source: string;
  requestId: string | null;
  timestamp: number;
}

export interface ChristmasRollRecord {
  id: string;
  playerId: string;
  crateType: ChristmasCrateType;
  unitId: UnitId;
  unitName: string;
  rarity: Rarity;
  unitIndex: string;
  costCandy: number;
  requestId: string;
  timestamp: number;
}

export interface ChristmasRollResponse {
  wallet: WalletSnapshot;
  candyWallet: CandyWalletSnapshot;
  crateType: ChristmasCrateType;
  results: GachaResultItem[];
  createdItems: InventoryItemRecord[];
  inventory: InventoryItemRecord[];
  history: ChristmasRollRecord[];
  costCandy: number;
  balanceBefore: number;
  balanceAfter: number;
  deduplicated: boolean;
  luckMultiplier?: number;
}

export interface ChristmasPassTier {
  tier: number;
  requiredPoints: number;
  unitId: UnitId;
  label: string;
  description: string;
}

export interface ChristmasPassState {
  points: number;
  claimedTiers: number[];
  purchasedShopUnits: UnitId[];
}

export interface ChristmasLeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  bestWave: number;
  wins: number;
  totalCandyEarned: number;
  achievedAt: number;
}

// --- Weather & Global Announcement System ---

export type WeatherId =
  | 'sunny_clover'
  | 'aurora_luck'
  | 'starfall_meteor'
  | 'crimson_moon'
  | 'chronos_wind'
  | 'crystal_rain'
  | 'arctic_blizzard'
  | 'void_rift'
  | 'golden_monsoon'
  | 'thunder_overdrive'
  | 'cyber_glitch_storm'
  | 'emerald_blessing'
  | 'cosmic_eclipse_boss'
  | 'doomsday_storm_boss';

export type WeatherParticleStyle = 'snow' | 'rain' | 'embers' | 'stardust' | 'void';

export interface WeatherDef {
  id: WeatherId;
  name: string;
  badge: string;
  description: string;
  accentColor: string;
  skyColor: number;
  fogColor: number;
  particleColor: number;
  particleStyle: WeatherParticleStyle;
  gachaLuckMultiplier: number;
  battleDamageMultiplier: number;
  battleCdMultiplier: number;
  coinRewardMultiplier: number;
  candyRewardMultiplier: number;
  enemySlowFactor: number;
  spawnsBossHp: number | null;
  bossName: string | null;
  bossRewardCoins: number;
  bossRewardGems: number;
}

export interface ActiveWeatherState {
  eventId: string;
  weatherId: WeatherId;
  activatedBy: string;
  activatedAt: number;
  expiresAt: number;
  def: WeatherDef;
}

export type GlobalAnnouncementTheme = 'gold' | 'rose' | 'sky' | 'fuchsia' | 'emerald';

export interface GlobalAnnouncement {
  id: string;
  title: string;
  message: string;
  senderName: string;
  theme: GlobalAnnouncementTheme;
  createdAt: number;
  expiresAt: number;
}

// --- Minecraft Event System ---

export type MinecraftCrateType = 'overworld' | 'ender';

export interface MinecraftCratePoolEntry {
  unitId: UnitId;
  probabilityPct: number;
  weight: number;
}

export interface MinecraftCrateDef {
  id: MinecraftCrateType;
  name: string;
  subtitle: string;
  costGrassSingle: number;
  costGrassMulti: number;
  accentColor: string;
  pool: MinecraftCratePoolEntry[];
}

export interface MinecraftShopItemDef {
  unitId: UnitId;
  grassCost: number;
  badge?: string;
}

export interface MinecraftRollRecord {
  id: string;
  crateType: MinecraftCrateType;
  unitId: UnitId;
  unitName: string;
  rarity: Rarity;
  costGrass: number;
  timestamp: number;
}

export interface MinecraftEventState {
  grassBlocks: number;
  totalGrassEarned: number;
  totalGrassSpent: number;
  bestWave: number;
  wins: number;
  part2Revealed: boolean;
  part2FirstRevealedAt: number | null;
  purchasedShopUnits: UnitId[];
  rollHistory: MinecraftRollRecord[];
  updatedAt: number;
}

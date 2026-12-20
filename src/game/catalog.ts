import {
  ChristmasCrateDef,
  ChristmasCrateType,
  ChristmasPassTier,
  EndlessMilestoneReward,
  EnemyDef,
  EnemyType,
  GemRandomPoolEntry,
  MapConfig,
  MetaTier,
  MinecraftCrateDef,
  MinecraftCrateType,
  MinecraftShopItemDef,
  Rarity,
  SpellDef,
  SpellId,
  UnitCatalogStatus,
  UnitDef,
  UnitId,
  UnitSkillDef,
  UnitSkillVariant,
  WaveConfig,
  WaveSpawnGroup,
  WeatherDef,
  WeatherId,
} from './types';

export const MAX_UNIT_LEVEL = 5;
export const MAX_EQUIP_SLOTS = 5;
export const GACHA_COST_SINGLE = 100;
export const GACHA_COST_MULTI = 450;
export const GEM_GACHA_COST_SINGLE = 100;
export const GEM_GACHA_COST_MULTI = 450;
export const HELL_MAP_WIN_GEMS = 120;
export const DAILY_CHECKIN_GEMS = 30;
export const DAILY_GEMS_CAP = 5000;
export const CHRISTMAS_TOTAL_WAVES = 50;
export const CHRISTMAS_WIN_CANDY = 500;
export const CHRISTMAS_PARTIAL_CANDY_PER_WAVE = 10;
export const CHRISTMAS_SNOW_CRATE_COST = 100;
export const CHRISTMAS_KRAMPUS_CRATE_COST = 200;
export const NIGHTMARE_TOTAL_WAVES = 50;
export const NIGHTMARE_WIN_SHARDS = 500;
export const NIGHTMARE_PARTIAL_SHARDS_PER_WAVE = 10;
export const NIGHTMARE_SHADOW_CRATE_COST = 100;
export const NIGHTMARE_ABYSS_CRATE_COST = 200;
export const MINECRAFT_TOTAL_WAVES = 20;
export const MINECRAFT_WIN_GRASS_BLOCKS = 300;
export const MINECRAFT_GRASS_PER_WAVE = 15;
export const MINECRAFT_OVERWORLD_CRATE_COST = 25;
export const MINECRAFT_ENDER_CRATE_COST = 60;
export const MINECRAFT_GRASS_ICON_PATH = '/assets/aistudio/150px-Grass_Block_JE7_BE6_2595ff2e.png';

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    engLabel: string;
    rank: number;
    colorHex: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
    weight: number;
    dupBonus: number;
    upgradeGemBase: number;
  }
> = {
  common: {
    label: 'Common',
    engLabel: 'Common',
    rank: 1,
    colorHex: '#94a3b8',
    bgClass: 'bg-slate-900/95',
    borderClass: 'border-slate-500/60',
    textClass: 'text-slate-300',
    weight: 42,
    dupBonus: 30,
    upgradeGemBase: 15,
  },
  rare: {
    label: 'Rare',
    engLabel: 'Rare',
    rank: 2,
    colorHex: '#38bdf8',
    bgClass: 'bg-sky-950/90',
    borderClass: 'border-sky-400/60',
    textClass: 'text-sky-300',
    weight: 28,
    dupBonus: 65,
    upgradeGemBase: 30,
  },
  epic: {
    label: 'Epic',
    engLabel: 'Epic',
    rank: 3,
    colorHex: '#a855f7',
    bgClass: 'bg-purple-950/90',
    borderClass: 'border-purple-400/70',
    textClass: 'text-purple-300',
    weight: 16,
    dupBonus: 120,
    upgradeGemBase: 55,
  },
  legendary: {
    label: 'Legendary',
    engLabel: 'Legendary',
    rank: 4,
    colorHex: '#f59e0b',
    bgClass: 'bg-amber-950/90',
    borderClass: 'border-amber-400/80',
    textClass: 'text-amber-300',
    weight: 9,
    dupBonus: 200,
    upgradeGemBase: 90,
  },
  mythic: {
    label: 'Mythic',
    engLabel: 'Mythic',
    rank: 5,
    colorHex: '#f43f5e',
    bgClass: 'bg-rose-950/90',
    borderClass: 'border-rose-400/90',
    textClass: 'text-rose-300',
    weight: 4,
    dupBonus: 320,
    upgradeGemBase: 140,
  },
  special: {
    label: 'Special',
    engLabel: 'Special',
    rank: 6,
    colorHex: '#10b981',
    bgClass: 'bg-emerald-950/90',
    borderClass: 'border-emerald-400/90',
    textClass: 'text-emerald-300',
    weight: 1,
    dupBonus: 450,
    upgradeGemBase: 180,
  },
  godly: {
    label: 'Godly',
    engLabel: 'Godly',
    rank: 7,
    colorHex: '#f97316',
    bgClass: 'bg-gradient-to-br from-orange-950/95 via-amber-950/85 to-rose-950/90',
    borderClass: 'border-orange-400/95 shadow-[0_0_14px_rgba(249,115,22,0.35)]',
    textClass: 'text-orange-300',
    weight: 0.4,
    dupBonus: 800,
    upgradeGemBase: 240,
  },
  ultimate: {
    label: 'Ultimate',
    engLabel: 'Ultimate',
    rank: 8,
    colorHex: '#38bdf8',
    bgClass: 'bg-gradient-to-br from-cyan-950/95 via-sky-950/90 to-indigo-950/95',
    borderClass: 'border-cyan-300/95 shadow-[0_0_18px_rgba(56,189,248,0.45)]',
    textClass: 'text-cyan-200',
    weight: 0.15,
    dupBonus: 1800,
    upgradeGemBase: 360,
  },
  celestial: {
    label: 'Celestial',
    engLabel: 'Celestial',
    rank: 9,
    colorHex: '#e879f9',
    bgClass: 'bg-gradient-to-br from-fuchsia-950/95 via-rose-950/90 to-amber-950/90',
    borderClass: 'border-fuchsia-300 shadow-[0_0_22px_rgba(232,121,249,0.5)]',
    textClass: 'text-fuchsia-200',
    weight: 0.05,
    dupBonus: 4000,
    upgradeGemBase: 550,
  },
  secret: {
    label: 'Secret',
    engLabel: 'Secret',
    rank: 10,
    colorHex: '#fde047',
    bgClass: 'bg-gradient-to-br from-amber-950/95 via-slate-950 to-cyan-950/95',
    borderClass: 'border-yellow-300/95 shadow-[0_0_16px_rgba(253,224,71,0.35)]',
    textClass: 'text-yellow-300',
    weight: 0.25,
    dupBonus: 1200,
    upgradeGemBase: 320,
  },
  divine: {
    label: 'Divine',
    engLabel: 'Divine',
    rank: 11,
    colorHex: '#38bdf8',
    bgClass: 'bg-gradient-to-br from-emerald-950/95 via-amber-950/85 to-sky-950/95',
    borderClass: 'border-cyan-300 shadow-[0_0_20px_rgba(56,189,248,0.45)]',
    textClass: 'text-cyan-200',
    weight: 0.08,
    dupBonus: 3000,
    upgradeGemBase: 600,
  },
  super_divine: {
    label: 'Super Divine',
    engLabel: 'Super Divine',
    rank: 12,
    colorHex: '#f59e0b',
    bgClass: 'bg-gradient-to-br from-amber-950/95 via-fuchsia-950/90 to-slate-950/95',
    borderClass: 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.55)]',
    textClass: 'text-amber-200',
    weight: 0.02,
    dupBonus: 8000,
    upgradeGemBase: 1200,
  },
  error: {
    label: 'Error???!!',
    engLabel: 'Error???!!',
    rank: 13,
    colorHex: '#ff2a55',
    bgClass: 'bg-gradient-to-br from-rose-950/95 via-zinc-950 to-fuchsia-950/95',
    borderClass: 'border-rose-400 shadow-[0_0_28px_rgba(255,42,85,0.68)]',
    textClass: 'text-rose-300',
    weight: 0.001,
    dupBonus: 15000,
    upgradeGemBase: 2000,
  },
};

export const META_TIER_META: Record<MetaTier, { label: string; colorClass: string }> = {
  S: { label: 'Cấp S (Mạnh nhất)', colorClass: 'text-rose-300' },
  A: { label: 'Cấp A (Ổn định)', colorClass: 'text-amber-300' },
  Special: { label: 'Chuyên dụng', colorClass: 'text-cyan-300' },
  C: { label: 'Cấp C', colorClass: 'text-sky-300' },
  D: { label: 'Cấp D', colorClass: 'text-slate-400' },
};

interface SeedSpec {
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
  estimatedValue: number;
  isTradeable?: boolean;
  status?: UnitCatalogStatus;
  eventTag?: string | null;
  recruitGemCost?: number | null;
  upgradeCosts?: [number, number, number, number];
  maxLevel?: number;
}

function makeUnit(spec: SeedSpec): UnitDef {
  const d = spec.deployCost;
  const upgradeCosts: [number, number, number, number] = spec.upgradeCosts ?? [
    Math.round(d * 1.15),
    Math.round(d * 1.8),
    Math.round(d * 2.7),
    Math.round(d * 4.0),
  ];
  return {
    id: spec.id,
    name: spec.name,
    rarity: spec.rarity,
    metaTier: spec.metaTier,
    role: spec.role,
    unitClass: spec.unitClass,
    sourceLabel: spec.sourceLabel,
    isFarm: spec.isFarm,
    isBooster: spec.isBooster,
    isGemRandomOnly: spec.isGemRandomOnly,
    isLineAoe: spec.isLineAoe,
    isConeAoe: spec.isConeAoe,
    coneHalfAngleRad: spec.coneHalfAngleRad,
    auraDamageBoostPct: spec.auraDamageBoostPct,
    auraCdReductionPct: spec.auraCdReductionPct,
    isSpawner: spec.isSpawner,
    splashRadius: spec.splashRadius,
    description: spec.description,
    ability: spec.ability,
    deployCost: spec.deployCost,
    baseDamage: spec.baseDamage,
    baseRange: spec.baseRange,
    baseFireRate: spec.baseFireRate,
    aoeRadius: spec.aoeRadius,
    knockbackDistance: spec.knockbackDistance,
    slowFactor: spec.slowFactor,
    slowDuration: spec.slowDuration,
    projectileColor: spec.projectileColor,
    accentColor: spec.accentColor,
    upgradeCosts,
    maxLevel: spec.maxLevel,
    estimatedValue: spec.estimatedValue,
    isTradeable: spec.isTradeable ?? true,
    status: spec.status ?? 'available',
    eventTag: spec.eventTag ?? null,
    recruitGemCost:
      spec.recruitGemCost !== undefined
        ? spec.recruitGemCost
        : (spec.status ?? 'available') === 'available'
          ? Math.max(25, Math.round(spec.estimatedValue * 1.1))
          : null,
  };
}

export const UNITS: Record<UnitId, UnitDef> = {
  // === Core & Low Tier (C/D) ===
  cameraman_basic: makeUnit({
    id: 'cameraman_basic',
    name: 'Cameraman',
    rarity: 'common',
    metaTier: 'D',
    role: 'Xạ Thủ Cơ Bản',
    description: 'Chiến binh CCTV chuẩn mực, giá rẻ và tốc độ bắn ổn định đầu trận.',
    ability: 'Bắn tia quang học đơn mục tiêu.',
    deployCost: 100,
    baseDamage: 18,
    baseRange: 7.5,
    baseFireRate: 1.5,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    upgradeCosts: [120, 200, 320, 500],
    estimatedValue: 20,
    recruitGemCost: 25,
  }),
  speakerman_mini: makeUnit({
    id: 'speakerman_mini',
    name: 'Speakerman Nhỏ',
    rarity: 'common',
    metaTier: 'D',
    role: 'Sóng Âm Lan',
    description: 'Phát sóng âm thanh gây sát thương lan quanh mục tiêu.',
    ability: 'Sóng xung kích âm thanh diện nhỏ.',
    deployCost: 140,
    baseDamage: 16,
    baseRange: 6.2,
    baseFireRate: 1.15,
    aoeRadius: 2.3,
    projectileColor: 0xf87171,
    accentColor: '#f87171',
    upgradeCosts: [150, 240, 380, 580],
    estimatedValue: 25,
    recruitGemCost: 30,
  }),
  camerawoman: makeUnit({
    id: 'camerawoman',
    name: 'Camerawoman',
    rarity: 'rare',
    metaTier: 'C',
    role: 'Xạ Thủ Chính Xác',
    description: 'Bắn tỉa tầm xa với ống kính ngắm chuẩn xác cao.',
    ability: 'Đạn xuyên mục tiêu tầm xa.',
    deployCost: 180,
    baseDamage: 32,
    baseRange: 9.8,
    baseFireRate: 1.35,
    projectileColor: 0x60a5fa,
    accentColor: '#60a5fa',
    estimatedValue: 45,
  }),
  tv_man: makeUnit({
    id: 'tv_man',
    name: 'TV Man',
    rarity: 'rare',
    metaTier: 'C',
    role: 'Làm Chậm & Tia Tím',
    description: 'Chiếu tia sáng tím thôi miên làm chậm Skibidi Toilet 35%.',
    ability: 'Tia Tím làm chậm 35% tốc độ kẻ địch trong 2.2s.',
    deployCost: 220,
    baseDamage: 26,
    baseRange: 8.5,
    baseFireRate: 1.0,
    slowFactor: 0.35,
    slowDuration: 2.2,
    projectileColor: 0xc084fc,
    accentColor: '#c084fc',
    upgradeCosts: [200, 320, 480, 720],
    estimatedValue: 65,
  }),
  cameraman_dual: makeUnit({
    id: 'cameraman_dual',
    name: 'Cameraman Đôi Súng',
    rarity: 'rare',
    metaTier: 'C',
    role: 'Xạ Thủ Liên Thanh',
    description: 'Trang bị cặp súng plasma kép bắn cực nhanh, hạ gục mục tiêu đơn.',
    ability: 'Song súng liên thanh tốc độ bắn 2.6/s.',
    deployCost: 260,
    baseDamage: 24,
    baseRange: 9.0,
    baseFireRate: 2.6,
    projectileColor: 0x22d3ee,
    accentColor: '#22d3ee',
    upgradeCosts: [220, 360, 550, 820],
    estimatedValue: 75,
  }),
  drillman_mech: makeUnit({
    id: 'drillman_mech',
    name: 'Drillman Cơ Khí',
    rarity: 'rare',
    metaTier: 'C',
    role: 'Xuyên Giáp Mạnh',
    description: 'Chiến binh mũi khoan vàng xuyên phá Skibidi Giáp Sắt cực hiệu quả.',
    ability: 'Mũi khoan công phá gây sát thương lan gần.',
    deployCost: 310,
    baseDamage: 52,
    baseRange: 7.4,
    baseFireRate: 1.25,
    aoeRadius: 1.6,
    projectileColor: 0xfacc15,
    accentColor: '#facc15',
    upgradeCosts: [250, 400, 620, 900],
    estimatedValue: 85,
  }),
  speakerman_large: makeUnit({
    id: 'speakerman_large',
    name: 'Large Speakerman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Công Phá Diện Rộng',
    description: 'Loa hạng nặng phóng sóng xung kích mạnh mẽ, dọn quái theo bầy.',
    ability: 'Sóng siêu thanh AoE bán kính 3.4m.',
    deployCost: 380,
    baseDamage: 48,
    baseRange: 7.8,
    baseFireRate: 0.9,
    aoeRadius: 3.4,
    projectileColor: 0xfb923c,
    accentColor: '#fb923c',
    upgradeCosts: [300, 460, 700, 1050],
    estimatedValue: 160,
  }),

  // === Tier A ===
  titan_cameraman: makeUnit({
    id: 'titan_cameraman',
    name: 'Titan Cameraman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Pháo Hạng Nặng',
    description: 'Titan giáp thép với pháo lõi năng lượng xanh, tầm bắn xa và sát thương khủng.',
    ability: 'Pháo lõi năng lượng xanh nổ AoE.',
    deployCost: 520,
    baseDamage: 85,
    baseRange: 10.5,
    baseFireRate: 1.15,
    aoeRadius: 2.4,
    projectileColor: 0x60a5fa,
    accentColor: '#60a5fa',
    upgradeCosts: [420, 650, 950, 1400],
    estimatedValue: 260,
  }),
  titan_drillman: makeUnit({
    id: 'titan_drillman',
    name: 'Titan Drillman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Khoan Hủy Diệt',
    description: 'Titan hạng nặng xuyên phá mọi lớp giáp Skibidi.',
    ability: 'Khoan địa chấn gây sát thương AoE lớn.',
    deployCost: 620,
    baseDamage: 112,
    baseRange: 8.8,
    baseFireRate: 1.35,
    aoeRadius: 2.8,
    projectileColor: 0xf59e0b,
    accentColor: '#f59e0b',
    estimatedValue: 380,
  }),
  titan_cinemaman: makeUnit({
    id: 'titan_cinemaman',
    name: 'Titan Cinemaman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Rạp Chiếu Âm Thanh',
    description: 'Kết hợp màn hình TV lớn cùng loa công suất cực đại.',
    ability: 'Chiếu tia tím làm chậm 40% + nổ sóng âm.',
    deployCost: 640,
    baseDamage: 98,
    baseRange: 10.2,
    baseFireRate: 1.25,
    aoeRadius: 3.1,
    slowFactor: 0.4,
    slowDuration: 2.4,
    projectileColor: 0xc084fc,
    accentColor: '#c084fc',
    estimatedValue: 410,
  }),
  tv_woman: makeUnit({
    id: 'tv_woman',
    name: 'TV Woman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Thiêu Đốt & Ánh Tím',
    description: 'Chiếu tia lửa cam kết hợp thôi miên làm chậm kẻ địch.',
    ability: 'Tia nhiệt + làm chậm 35% diện nhỏ.',
    deployCost: 340,
    baseDamage: 56,
    baseRange: 9.2,
    baseFireRate: 1.4,
    aoeRadius: 1.8,
    slowFactor: 0.35,
    slowDuration: 2.0,
    projectileColor: 0xe879f9,
    accentColor: '#e879f9',
    estimatedValue: 185,
  }),
  mafia_boss_cameraman: makeUnit({
    id: 'mafia_boss_cameraman',
    name: 'Mafia Boss Cameraman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Đấu Sĩ Súng Máy',
    description: 'Chỉ huy băng đảng Camera bắn đạn liên thanh cực rát.',
    ability: 'Xả đạn Tommy tốc độ 2.4/s.',
    deployCost: 390,
    baseDamage: 46,
    baseRange: 9.4,
    baseFireRate: 2.4,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    estimatedValue: 210,
  }),
  spider_tv: makeUnit({
    id: 'spider_tv',
    name: 'Spider TV',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Pháo Nhện TV',
    description: 'Cỗ máy nhện mang màn hình phát sóng AoE làm chậm diện rộng.',
    ability: 'Sóng Tím AoE 3.2m làm chậm 40%.',
    deployCost: 420,
    baseDamage: 62,
    baseRange: 9.6,
    baseFireRate: 1.15,
    aoeRadius: 3.2,
    slowFactor: 0.4,
    slowDuration: 2.2,
    projectileColor: 0xa855f7,
    accentColor: '#a855f7',
    estimatedValue: 225,
  }),
  engineer_cameraman: makeUnit({
    id: 'engineer_cameraman',
    name: 'Engineer Cameraman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Kỹ Sư Tháp Pháo',
    description: 'Kỹ sư chiến trường nã đạn plasma đa năng.',
    ability: 'Đạn kỹ thuật nổ lan 2.2m.',
    deployCost: 360,
    baseDamage: 54,
    baseRange: 9.0,
    baseFireRate: 1.5,
    aoeRadius: 2.2,
    projectileColor: 0x34d399,
    accentColor: '#34d399',
    estimatedValue: 190,
  }),
  camera_spider: makeUnit({
    id: 'camera_spider',
    name: 'Camera Spider',
    rarity: 'rare',
    metaTier: 'A',
    role: 'Nhện Laser Cơ Động',
    description: 'Bệ nhện 4 chân bắn tia laser liên tục.',
    ability: 'Tia laser xuyên phá ổn định.',
    deployCost: 270,
    baseDamage: 38,
    baseRange: 8.8,
    baseFireRate: 1.8,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    estimatedValue: 110,
  }),
  glitch_cameraman: makeUnit({
    id: 'glitch_cameraman',
    name: 'Glitch Cameraman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Sát Thủ Tốc Độ',
    description: 'Tấn công với tốc độ ánh sáng nhờ năng lượng Glitch.',
    ability: 'Tốc bắn 3.4/s cực nhanh.',
    deployCost: 480,
    baseDamage: 58,
    baseRange: 9.2,
    baseFireRate: 3.4,
    projectileColor: 0x22d3ee,
    accentColor: '#22d3ee',
    estimatedValue: 350,
  }),
  hunter_astro_mutant: makeUnit({
    id: 'hunter_astro_mutant',
    name: 'Hunter Astro Mutant',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Thợ Săn Astro',
    description: 'Đột biến công nghệ Astro bắn đạn xung năng lượng mạnh.',
    ability: 'Hủy diệt mục tiêu tốc độ cao với tia Astro.',
    deployCost: 540,
    baseDamage: 92,
    baseRange: 10.4,
    baseFireRate: 1.7,
    aoeRadius: 2.0,
    projectileColor: 0xf43f5e,
    accentColor: '#f43f5e',
    estimatedValue: 390,
  }),
  large_scientist_cameraman: makeUnit({
    id: 'large_scientist_cameraman',
    name: 'Large Scientist Cameraman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Pháo Khoa Học',
    description: 'Nhà khoa học khổng lồ sử dụng pháo acid laser.',
    ability: 'Gây sát thương AoE 2.6m.',
    deployCost: 410,
    baseDamage: 66,
    baseRange: 9.5,
    baseFireRate: 1.3,
    aoeRadius: 2.6,
    projectileColor: 0x2dd4bf,
    accentColor: '#2dd4bf',
    estimatedValue: 220,
  }),

  // === Special / Functional Units ===
  quantum_cameraman: makeUnit({
    id: 'quantum_cameraman',
    name: 'Quantum Cameraman',
    rarity: 'special',
    metaTier: 'Special',
    role: 'Kiểm Soát Đám Đông',
    description: 'Đơn vị lượng tử chuyên khống chế và đẩy lùi bầy Skibidi.',
    ability: 'Trường lượng tử AoE 4.2m làm chậm 55% trong 2.8s.',
    deployCost: 660,
    baseDamage: 95,
    baseRange: 11.0,
    baseFireRate: 1.5,
    aoeRadius: 4.2,
    slowFactor: 0.55,
    slowDuration: 2.8,
    projectileColor: 0x22d3ee,
    accentColor: '#22d3ee',
    estimatedValue: 780,
  }),
  titan_warlord_clockman: makeUnit({
    id: 'titan_warlord_clockman',
    name: 'Titan Warlord Clockman',
    rarity: 'mythic',
    metaTier: 'Special',
    role: 'Hỗ Trợ Thời Gian',
    description: 'Chiến thần Đồng Hồ khống chế thời gian toàn diện khu vực.',
    ability: 'Ngưng đọng thời gian 65% trên vùng rộng 3.8m.',
    deployCost: 820,
    baseDamage: 140,
    baseRange: 12.0,
    baseFireRate: 1.45,
    aoeRadius: 3.8,
    slowFactor: 0.65,
    slowDuration: 3.2,
    projectileColor: 0xfbbf24,
    accentColor: '#fbbf24',
    estimatedValue: 920,
  }),
  chained_watchman_of_doom: makeUnit({
    id: 'chained_watchman_of_doom',
    name: 'Chained Watchman of Doom',
    rarity: 'special',
    metaTier: 'Special',
    role: 'Sát Thương Đơn Tối Thượng',
    description: 'Kẻ gác ngục bị xiềng xích chuyên kết liễu Boss máu trâu.',
    ability: 'Sát thương đơn mục tiêu cực khủng (260 base DMG).',
    deployCost: 780,
    baseDamage: 260,
    baseRange: 11.5,
    baseFireRate: 1.3,
    projectileColor: 0xf43f5e,
    accentColor: '#f43f5e',
    estimatedValue: 860,
  }),
  santa_tv_man: makeUnit({
    id: 'santa_tv_man',
    name: 'Santa TV Man',
    rarity: 'legendary',
    metaTier: 'Special',
    role: 'Farm Tiền',
    description: 'Unit Giáng Sinh hỗ trợ kinh tế và tặng quà nổ.',
    ability: 'Farm tiền + bắn hộp quà nổ AoE 2.5m.',
    deployCost: 300,
    baseDamage: 42,
    baseRange: 8.5,
    baseFireRate: 1.1,
    aoeRadius: 2.5,
    projectileColor: 0xef4444,
    accentColor: '#ef4444',
    estimatedValue: 520,
    status: 'event',
    eventTag: 'Event',
    recruitGemCost: null,
  }),
  scientist_cameraman: makeUnit({
    id: 'scientist_cameraman',
    name: 'Scientist Cameraman',
    rarity: 'rare',
    metaTier: 'Special',
    role: 'Kinh Tế & Hỗ Trợ',
    description: 'Nhà khoa học Camera tối ưu tài nguyên chiến trường.',
    ability: 'Bắn tia khoa học tầm xa tiết kiệm chi phí.',
    deployCost: 200,
    baseDamage: 24,
    baseRange: 8.5,
    baseFireRate: 1.3,
    projectileColor: 0x34d399,
    accentColor: '#34d399',
    estimatedValue: 95,
  }),
  scientist_cameraman_1337: makeUnit({
    id: 'scientist_cameraman_1337',
    name: 'Scientist Cameraman 1337',
    rarity: 'epic',
    metaTier: 'Special',
    role: 'Kinh Tế Cao Cấp',
    description: 'Phiên bản nâng cấp 1337 hỗ trợ tài chính và phòng thủ.',
    ability: 'Tia plasma kinh tế + sát thương ổn định.',
    deployCost: 320,
    baseDamage: 48,
    baseRange: 9.5,
    baseFireRate: 1.6,
    projectileColor: 0x10b981,
    accentColor: '#10b981',
    estimatedValue: 260,
  }),

  // === Tier S (Strongest) ===
  titan_speakerman: makeUnit({
    id: 'titan_speakerman',
    name: 'Titan Speakerman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Thần Công Hỏa Lực',
    description: 'Titan Đỏ tốc độ cao, bắn liên hoàn tia plasma đỏ kèm sóng nổ AoE.',
    ability: 'Liên hoàn tia plasma đỏ nổ AoE 2.8m.',
    deployCost: 680,
    baseDamage: 72,
    baseRange: 10.0,
    baseFireRate: 2.1,
    aoeRadius: 2.8,
    projectileColor: 0xf43f5e,
    accentColor: '#f43f5e',
    upgradeCosts: [520, 800, 1200, 1750],
    estimatedValue: 550,
  }),
  titan_tvman: makeUnit({
    id: 'titan_tvman',
    name: 'Titan TV Man',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Hủy Diệt Tối Thượng',
    description: 'Ba màn hình tím tối thượng: sát thương cực đại, lan rộng và làm chậm 45%.',
    ability: 'Chùm tia tím 3 màn hình AoE 3.6m, làm chậm 45%.',
    deployCost: 800,
    baseDamage: 135,
    baseRange: 11.5,
    baseFireRate: 1.25,
    aoeRadius: 3.6,
    slowFactor: 0.45,
    slowDuration: 2.6,
    projectileColor: 0xd946ef,
    accentColor: '#d946ef',
    upgradeCosts: [600, 920, 1380, 2000],
    estimatedValue: 680,
  }),
  titan_clockman: makeUnit({
    id: 'titan_clockman',
    name: 'Titan Clockman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Ngưng Đọng Thời Gian',
    description: 'Titan Đồng Hồ Hoàng Kim làm chậm 60% kẻ địch diện rộng với tia thời gian.',
    ability: 'Sóng thời gian AoE 3.2m làm chậm 60% trong 3.0s.',
    deployCost: 760,
    baseDamage: 105,
    baseRange: 11.2,
    baseFireRate: 1.4,
    aoeRadius: 3.2,
    slowFactor: 0.6,
    slowDuration: 3.0,
    projectileColor: 0xfbbf24,
    accentColor: '#fbbf24',
    upgradeCosts: [580, 880, 1300, 1900],
    estimatedValue: 640,
  }),
  nuke_titan_tv_man: makeUnit({
    id: 'nuke_titan_tv_man',
    name: 'Nuke Titan TV Man',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Hủy Diệt Hạt Nhân',
    description: 'Phiên bản tối thượng phóng đầu đạn hạt nhân tím quét sạch bản đồ.',
    ability: 'Vụ nổ Nuke AoE 5.0m + làm chậm 50%.',
    deployCost: 980,
    baseDamage: 220,
    baseRange: 12.8,
    baseFireRate: 1.3,
    aoeRadius: 5.0,
    slowFactor: 0.5,
    slowDuration: 2.5,
    projectileColor: 0xd946ef,
    accentColor: '#d946ef',
    estimatedValue: 1450,
  }),
  upgraded_titan_cinemaman: makeUnit({
    id: 'upgraded_titan_cinemaman',
    name: 'Upgraded Titan Cinemaman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Chiến Thần Rạp Chiếu',
    description: 'Nâng cấp toàn diện giáp, loa và 3 màn hình diệt Boss.',
    ability: 'Siêu sóng âm + tia tím làm chậm 50% AoE 4.0m.',
    deployCost: 900,
    baseDamage: 185,
    baseRange: 12.2,
    baseFireRate: 1.5,
    aoeRadius: 4.0,
    slowFactor: 0.5,
    slowDuration: 2.8,
    projectileColor: 0xa855f7,
    accentColor: '#a855f7',
    estimatedValue: 1200,
  }),
  upgraded_titan_speakerman: makeUnit({
    id: 'upgraded_titan_speakerman',
    name: 'Upgraded Titan Speakerman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Pháo Đôi Siêu Thanh',
    description: 'Hai khẩu đại bác plasma đỏ bắn tốc độ cao hủy diệt bầy quái.',
    ability: 'Bắn liên thanh 2.6/s kèm nổ AoE 3.2m.',
    deployCost: 850,
    baseDamage: 130,
    baseRange: 11.6,
    baseFireRate: 2.6,
    aoeRadius: 3.2,
    projectileColor: 0xf43f5e,
    accentColor: '#f43f5e',
    estimatedValue: 1050,
  }),
  upgraded_titan_cameraman: makeUnit({
    id: 'upgraded_titan_cameraman',
    name: 'Upgraded Titan Cameraman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Búa Lõi & Pháo Railgun',
    description: 'Biểu tượng bất bại với pháo Railgun xanh dương tầm siêu xa.',
    ability: 'Railgun xanh nổ lan 3.5m tầm bắn 12.5m.',
    deployCost: 860,
    baseDamage: 175,
    baseRange: 12.5,
    baseFireRate: 1.65,
    aoeRadius: 3.5,
    projectileColor: 0x3b82f6,
    accentColor: '#3b82f6',
    estimatedValue: 1100,
  }),
  titan_samurai_speakerwoman: makeUnit({
    id: 'titan_samurai_speakerwoman',
    name: 'Titan Samurai Speakerwoman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Kiếm Sóng Âm',
    description: 'Nữ Titan Samurai chém sóng âm thanh xuyên thấu cực nhanh.',
    ability: 'Chém sóng âm tốc độ 2.5/s diện rộng 3.4m.',
    deployCost: 840,
    baseDamage: 145,
    baseRange: 10.8,
    baseFireRate: 2.5,
    aoeRadius: 3.4,
    projectileColor: 0xfb7185,
    accentColor: '#fb7185',
    estimatedValue: 1150,
  }),
  executioner_speakerman: makeUnit({
    id: 'executioner_speakerman',
    name: 'Executioner Speakerman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Đao Phủ Âm Thanh',
    description: 'Chiến binh rìu năng lượng gây chí mạng khổng lồ.',
    ability: 'Rìu xung kích chém lan 3.6m sát thương lớn.',
    deployCost: 820,
    baseDamage: 195,
    baseRange: 10.5,
    baseFireRate: 1.45,
    aoeRadius: 3.6,
    projectileColor: 0xef4444,
    accentColor: '#ef4444',
    estimatedValue: 1020,
  }),
  bombardiro_crocodilo: makeUnit({
    id: 'bombardiro_crocodilo',
    name: 'Bombardiro Crocodilo',
    rarity: 'special',
    metaTier: 'S',
    role: 'Oanh Tạc Cơ Tối Thượng',
    description: 'Oanh tạc cơ đặc biệt thả bom rải thảm trên đường tiến quân.',
    ability: 'Oanh tạc thảm nổ AoE 4.6m toàn vùng.',
    deployCost: 920,
    baseDamage: 190,
    baseRange: 13.0,
    baseFireRate: 1.5,
    aoeRadius: 4.6,
    projectileColor: 0x22c55e,
    accentColor: '#22c55e',
    estimatedValue: 1650,
  }),
  titan_eggreaper: makeUnit({
    id: 'titan_eggreaper',
    name: 'Titan Eggreaper',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Lưỡi Hái Phục Sinh',
    description: 'Titan sự kiện Phục Sinh sở hữu lưỡi hái gặt linh hồn Skibidi.',
    ability: 'Quét lưỡi hái AoE 3.8m + làm chậm 35%.',
    deployCost: 870,
    baseDamage: 170,
    baseRange: 11.4,
    baseFireRate: 1.75,
    aoeRadius: 3.8,
    slowFactor: 0.35,
    slowDuration: 2.0,
    projectileColor: 0xfde047,
    accentColor: '#fde047',
    estimatedValue: 1300,
    status: 'event',
    eventTag: 'Event',
    recruitGemCost: null,
  }),
  omega_reactor_overlord: makeUnit({
    id: 'omega_reactor_overlord',
    name: 'Omega Reactor Overlord',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Chúa Tể Lò Phản Ứng',
    description: 'Lõi phản ứng Omega phóng tia hủy diệt nhiệt hạch không ngừng.',
    ability: 'Chùm tia Omega AoE 4.4m DPS cực đại.',
    deployCost: 960,
    baseDamage: 210,
    baseRange: 12.6,
    baseFireRate: 1.7,
    aoeRadius: 4.4,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    estimatedValue: 1550,
  }),
  jetpack_cameraman: makeUnit({
    id: 'jetpack_cameraman',
    name: 'Jetpack Cameraman',
    rarity: 'legendary',
    metaTier: 'S',
    role: 'Không Kích Cơ Động',
    description: 'Động cơ phản lực giúp bắn tia laser liên thanh từ trên cao.',
    ability: 'Bắn tên lửa mini AoE tốc độ 2.4/s.',
    deployCost: 480,
    baseDamage: 74,
    baseRange: 10.6,
    baseFireRate: 2.4,
    aoeRadius: 2.0,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    estimatedValue: 480,
  }),
  corrupted_cameraman: makeUnit({
    id: 'corrupted_cameraman',
    name: 'Corrupted Cameraman',
    rarity: 'legendary',
    metaTier: 'S',
    role: 'Hắc Hóa Hủy Diệt',
    description: 'Nhiễm năng lượng hắc ám gây sát thương xuyên phá cực lớn.',
    ability: 'Tia hắc ám gây sát thương cao tốc độ 2.2/s.',
    deployCost: 540,
    baseDamage: 108,
    baseRange: 10.8,
    baseFireRate: 2.2,
    aoeRadius: 2.2,
    projectileColor: 0xa855f7,
    accentColor: '#a855f7',
    estimatedValue: 560,
  }),
  laser_cameraman_car: makeUnit({
    id: 'laser_cameraman_car',
    name: 'Laser Cameraman Car',
    rarity: 'legendary',
    metaTier: 'S',
    role: 'Thiết Giáp Laser',
    description: 'Xe chiến đấu gắn pháo laser hạng nặng tầm xa.',
    ability: 'Bắn laser liên tục AoE 2.6m.',
    deployCost: 560,
    baseDamage: 96,
    baseRange: 11.4,
    baseFireRate: 2.3,
    aoeRadius: 2.6,
    projectileColor: 0x22d3ee,
    accentColor: '#22d3ee',
    estimatedValue: 590,
  }),

  // === Event / Versioned Units ===
  telanthric_titan: makeUnit({
    id: 'telanthric_titan',
    name: 'Telanthric Titan',
    rarity: 'special',
    metaTier: 'S',
    role: 'Titan Phiên Bản Giới Hạn',
    description: 'Chiến thần độc quyền sự kiện nhà phát triển với hỏa lực tối thượng.',
    ability: 'Sóng năng lượng Telanthric AoE 4.8m + làm chậm 50%.',
    deployCost: 990,
    baseDamage: 240,
    baseRange: 13.0,
    baseFireRate: 1.85,
    aoeRadius: 4.8,
    slowFactor: 0.5,
    slowDuration: 2.5,
    projectileColor: 0x10b981,
    accentColor: '#10b981',
    estimatedValue: 2200,
    status: 'event',
    eventTag: 'Event',
    recruitGemCost: null,
  }),
  titan_speakerman_3: makeUnit({
    id: 'titan_speakerman_3',
    name: 'Titan Speakerman 3.0',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Siêu Loa Thế Hệ 3.0',
    description: 'Phiên bản cập nhật 3.0 với lõi siêu thanh cực đại.',
    ability: 'Bắn sóng âm 3.0/s AoE 3.6m.',
    deployCost: 910,
    baseDamage: 165,
    baseRange: 12.0,
    baseFireRate: 2.8,
    aoeRadius: 3.6,
    projectileColor: 0xf43f5e,
    accentColor: '#f43f5e',
    estimatedValue: 1500,
    status: 'event',
    eventTag: 'Event',
    recruitGemCost: null,
  }),
  upgraded_titan_clockman: makeUnit({
    id: 'upgraded_titan_clockman',
    name: 'Upgraded Titan Clockman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Chúa Tể Thời Gian Nâng Cấp',
    description: 'Phiên bản nâng cấp tối thượng làm ngưng đọng chiến trường.',
    ability: 'Đóng băng thời gian 70% trên AoE 4.2m.',
    deployCost: 940,
    baseDamage: 185,
    baseRange: 12.5,
    baseFireRate: 1.7,
    aoeRadius: 4.2,
    slowFactor: 0.7,
    slowDuration: 3.4,
    projectileColor: 0xfbbf24,
    accentColor: '#fbbf24',
    estimatedValue: 1850,
    status: 'event',
    eventTag: 'Event',
    recruitGemCost: null,
  }),

  // === St. Patrick's Day 2024 Event Units (Status: event, Trade Only) ===
  titan_clover_man: makeUnit({
    id: 'titan_clover_man',
    name: 'Titan Clover Man',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Sự Kiện St. Patrick 2024 (0.1%)',
    description:
      'Tỷ lệ 0.1% từ rương sự kiện St. Patrick 2024. Đặt Lucky Block: Vàng 70% rào chắn thường, Đỏ 20% rào chắn máu cao, Xanh lá 9% x2 tiền diệt, Đen 1% làm chậm 75% (10s). Chỉ lấy qua Trade/Chợ.',
    ability:
      'Lucky Block (70% Vàng / 20% Đỏ / 9% X2 Tiền / 1% Đen làm chậm 75% trong 10s).',
    deployCost: 880,
    baseDamage: 175,
    baseRange: 11.8,
    baseFireRate: 1.6,
    aoeRadius: 3.8,
    slowFactor: 0.75,
    slowDuration: 4.0,
    projectileColor: 0x22c55e,
    accentColor: '#22c55e',
    estimatedValue: 2800,
    isTradeable: true,
    status: 'event',
    eventTag: 'StPatrick2024',
    recruitGemCost: null,
  }),
  leprechaun_cameraman: makeUnit({
    id: 'leprechaun_cameraman',
    name: 'Leprechaun Cameraman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Sự Kiện St. Patrick 2024 (100 Clovers)',
    description:
      'Từng đổi 100 Clovers ở shop sự kiện (đã ngừng). Laser cầu vồng xuyên thấu, miễn nhiễm choáng, buff tầm bắn xung quanh +10%. Chỉ lấy qua Trade/Chợ.',
    ability: 'Laser cầu vồng xuyên thấu · Miễn nhiễm choáng · Buff tầm bắn +10%.',
    deployCost: 520,
    baseDamage: 110,
    baseRange: 11.2,
    baseFireRate: 1.9,
    aoeRadius: 2.5,
    projectileColor: 0x4ade80,
    accentColor: '#4ade80',
    estimatedValue: 950,
    isTradeable: true,
    status: 'event',
    eventTag: 'StPatrick2024',
    recruitGemCost: null,
  }),
  pot_o_gold_cameraman: makeUnit({
    id: 'pot_o_gold_cameraman',
    name: "Pot O' Gold Cameraman",
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Sự Kiện St. Patrick 2024 (30% Lucky Crate)',
    description:
      '30% từ Lucky Crate. Sát thương đơn cực mạnh (base 3,500 · DPS cấp đầy 30,000 theo chỉ số TTD). Chỉ lấy qua Trade/Chợ.',
    ability: 'Sát thương đơn cực đại (Base 3,500 / Max DPS 30,000 trong TTD).',
    deployCost: 560,
    baseDamage: 240,
    baseRange: 10.5,
    baseFireRate: 2.0,
    projectileColor: 0xfacc15,
    accentColor: '#facc15',
    estimatedValue: 850,
    isTradeable: true,
    status: 'event',
    eventTag: 'StPatrick2024',
    recruitGemCost: null,
  }),

  // === Secret Unit ===
  so_hien_vien: makeUnit({
    id: 'so_hien_vien',
    name: 'Sở Hiên Viên',
    rarity: 'secret',
    metaTier: 'S',
    role: 'Thánh Nhân Secret · 125 Triệu ST',
    description:
      'Chiến thần thượng cổ nắm giữ Tam Thần Điếu và Thái Cực Vô Địch. Phẩm chất Secret với sức hủy diệt tối thượng 125 Triệu sát thương!',
    ability: 'Tam Thần Điếu + Thái Cực Vô Địch (AoE 5.5m · Làm chậm 65% · Sát thương 125 Triệu).',
    deployCost: 1200,
    baseDamage: 35_211_268,
    baseRange: 14.0,
    baseFireRate: 2.2,
    aoeRadius: 5.5,
    slowFactor: 0.65,
    slowDuration: 3.0,
    projectileColor: 0xfde047,
    accentColor: '#fde047',
    estimatedValue: 4500,
    isTradeable: true,
    status: 'available',
    recruitGemCost: 3500,
  }),

  // === Divine Unit ===
  truong_sinh_dieu_de: makeUnit({
    id: 'truong_sinh_dieu_de',
    name: 'Trường Sinh Điếu Đế',
    rarity: 'divine',
    metaTier: 'S',
    role: 'Chí Tôn Divine · 50 Tỉ / 1,25 Vạn Tỉ ST',
    description:
      'Điếu Đế bất tử siêu việt tam giới với Nhất Hoạ Khai Thiên, Thái Cực Vô Địch và Tam Huyền Chân Tổ. Phẩm chất Divine tối cao!',
    ability:
      'Nhất Hoạ Khai Thiên · Thái Cực Vô Địch · Tam Huyền Chân Tổ (50 Tỉ ST thường · 1,25 Vạn Tỉ ST Skill).',
    deployCost: 1800,
    baseDamage: 14_084_507_042,
    baseRange: 16.0,
    baseFireRate: 2.6,
    aoeRadius: 6.5,
    slowFactor: 0.75,
    slowDuration: 3.5,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    estimatedValue: 12000,
    isTradeable: true,
    status: 'available',
    recruitGemCost: 8888,
  }),

  long_dieu_thien: makeUnit({
    id: 'long_dieu_thien',
    name: 'Long Điếu Thiên',
    rarity: 'divine',
    metaTier: 'S',
    role: 'Bạch Long Divine · 500 Tỉ / 1,25 Triệu Tỉ ST',
    unitClass: 'AoE + Slowing · Bạch Long Hộ Pháp',
    description:
      'Ngư Tôn bạch phát vô song với thần thú Bạch Long cuộn mình phía sau trợ chiến. Phẩm chất Divine đạt 500 Tỉ sát thương cơ bản và tuyệt kỹ Long Hồn Đoạn Hải lên tới 1,25 Triệu Tỉ!',
    ability:
      'Bạch Long Hộ Pháp phía sau · Long Hồn Đoạn Hải (500 Tỉ ST thường · 1,25 Triệu Tỉ ST Skill · Làm chậm 95%).',
    deployCost: 2100,
    baseDamage: 140_845_070_423,
    baseRange: 17.0,
    baseFireRate: 2.8,
    aoeRadius: 7.0,
    slowFactor: 0.8,
    slowDuration: 3.8,
    projectileColor: 0x7dd3fc,
    accentColor: '#7dd3fc',
    estimatedValue: 16000,
    isTradeable: true,
    status: 'available',
    recruitGemCost: 11888,
  }),

  // === Super Divine Unit (Lv Max 500) ===
  so_tan: makeUnit({
    id: 'so_tan',
    name: 'Sở Tân',
    rarity: 'super_divine',
    metaTier: 'S',
    role: 'Thiên Mệnh Super Divine · Lv Max 500 · 7e25 / 7e45 ST',
    description:
      'Chủ nhân Thiên Mệnh Chi Lực bậc Super Divine (Lv Max 500). Sở hữu Sở Tân Điếu, Cửu Ngũ Chí Tôn Điếu & Tường Vân Thập Bát Điếu. Hạ đủ 50 Toilet sẽ thức tỉnh Form 2 (+7000% ST, Đôi Cánh Trắng, Tứ Thánh Thú & 3 kĩ năng mới)!',
    ability:
      'Sở Tân Điếu · Cửu Ngũ Chí Tôn Điếu · Tường Vân Thập Bát Điếu · Form 2 (50 mạng: +7000% ST, Cánh Trắng & Tứ Thánh Thú)',
    deployCost: 2600,
    baseDamage: 7e23,
    baseRange: 18.0,
    baseFireRate: 3.0,
    aoeRadius: 7.5,
    slowFactor: 0.9,
    slowDuration: 4.5,
    projectileColor: 0xfacc15,
    accentColor: '#fbbf24',
    maxLevel: 500,
    estimatedValue: 35000,
    isTradeable: true,
    status: 'available',
    recruitGemCost: 18888,
  }),

  // === Gem Random Exclusive Booster Unit ===
  dj_tv_man: makeUnit({
    id: 'dj_tv_man',
    name: 'Dj Tv Man',
    rarity: 'godly',
    metaTier: 'Special',
    role: 'Booster · Giảm CD 3–15% & Tăng ST 4–20%',
    unitClass: 'Booster',
    sourceLabel: 'Random Gems (0.1%)',
    isBooster: true,
    isGemRandomOnly: true,
    description:
      'DJ TV Man tối thượng đứng trên bục âm thanh đôi loa bay phản trọng lực. Phát sóng Bass Neon giúp giảm 3–15% thời gian hồi chiêu và tăng 4–20% sát thương cho toàn bộ đồng minh trong tầm (5 cấp). Chỉ sở hữu qua Random Gems tỉ lệ 0,1% hoặc Trade.',
    ability:
      'Booster 5 cấp: Giảm Cooldown 3–15% & Tăng Sát Thương 4–20% cho đồng minh trong phạm vi (Giá đặt $300 · Giá bán $150).',
    deployCost: 300,
    baseDamage: 0,
    baseRange: 10.5,
    baseFireRate: 1.0,
    projectileColor: 0xd946ef,
    accentColor: '#c084fc',
    upgradeCosts: [350, 550, 850, 1250],
    maxLevel: 5,
    estimatedValue: 6500,
    isTradeable: true,
    status: 'available',
    eventTag: null,
    recruitGemCost: null,
  }),

  titan_fanman: makeUnit({
    id: 'titan_fanman',
    name: 'Người Quạt Khổng Lồ',
    rarity: 'divine',
    metaTier: 'S',
    role: 'Divine · Lõi Lam & Đẩy Lùi 360° · 35 Triệu ST',
    unitClass: '360° AoE + Đẩy Lùi',
    sourceLabel: 'Random Gems (0.1%)',
    isGemRandomOnly: true,
    description:
      'Chiến thần Titan Fanman trang bị bộ phản lực sau lưng, hai bộ tản nhiệt trên vai, gậy quạt, quạt vai và lõi năng lượng xanh lam. Giáp ngực điểm thắt lưng & sọc neon cam rực rỡ cùng sọc lục lam phát sáng dọc đôi chân. Dùng lõi xanh lam bắn phá kết hợp xung gió 360° đẩy lùi Skibidi ra xa!',
    ability:
      'Lõi Xanh Lam + Xung Quạt 360° đẩy lùi · Skill 1: Lốc Xoáy Khổng Lồ (75 Triệu) · Skill 2: Lốc Xoáy Liên Hoàn (100 Triệu).',
    deployCost: 1500,
    baseDamage: 9_859_155,
    baseRange: 16.5,
    baseFireRate: 1.8,
    aoeRadius: 7.5,
    knockbackDistance: 2.3,
    slowFactor: 0.45,
    slowDuration: 2.5,
    projectileColor: 0x00d8ff,
    accentColor: '#22d3ee',
    upgradeCosts: [1800, 2800, 4200, 6200],
    maxLevel: 5,
    estimatedValue: 14000,
    isTradeable: true,
    status: 'available',
    eventTag: null,
    recruitGemCost: null,
  }),

  glitch_converter: makeUnit({
    id: 'glitch_converter',
    name: 'Glitch Converter',
    rarity: 'divine',
    metaTier: 'S',
    role: 'Divine · Máy Chuyển Đổi Lỗi Thời Gian',
    unitClass: 'AoE Nón · Hỗ Trợ & Buff',
    sourceLabel: 'Random Gems (0.1%)',
    isGemRandomOnly: true,
    isConeAoe: true,
    coneHalfAngleRad: 0.72,
    auraDamageBoostPct: 50,
    auraCdReductionPct: 25,
    description:
      'Máy Chuyển Đổi Lỗi Thời Gian tối thượng tấn công AoE hình nón siêu tốc 0.02s đạt 5,000,000 DPS. Buff đồng minh +50% ST & -25% hồi chiêu trong tầm 55m, kích hoạt Không Gian Lỗi Thần giết lập tức & Nhiễu Loạn Thời Gian làm chậm 55%–75% trong 12s.',
    ability:
      'AoE Nón 0.02s (5M DPS · Tầm 55) · Buff +50% ST & -25% CD · 3 Skill: Lỗi Hóa Hàng Loạt, Đóng Băng Thời Gian, Phản Hồi Lỗi Tối Thượng.',
    deployCost: 4000,
    baseDamage: 28_000,
    baseRange: 55,
    baseFireRate: 50, // 0.02s cooldown -> 100,000 DMG/hit * 50/s = 5,000,000 max DPS
    aoeRadius: 12,
    slowFactor: 0.35,
    slowDuration: 2.0,
    projectileColor: 0xd946ef,
    accentColor: '#e879f9',
    upgradeCosts: [50_255, 100_000, 150_000, 200_000], // Total: $500,255
    maxLevel: 5,
    estimatedValue: 15000,
    isTradeable: true,
    status: 'available',
    eventTag: null,
    recruitGemCost: null,
  }),

  santa_tv_man_error: makeUnit({
    id: 'santa_tv_man_error',
    name: 'Santa Tv Man',
    rarity: 'error',
    metaTier: 'S',
    role: 'Error???!! · Chúa Tể Không Gian Giáng Sinh',
    unitClass: 'AoE Đỏ Hỗn Mang · Triệu Hồi & Xé Rách Không Gian',
    sourceLabel: 'Cách nhận: chưa có',
    isGemRandomOnly: true,
    description:
      'Thực thể Error???!! hiếm nhất lịch sử khoác áo choàng Santa đỏ thẫm viền lông tuyết, dây đai khóa vàng và màn hình CRT hỗn mang rực lửa. Sở hữu 230,000 Damage (1,500,000 DPS) cùng 2 tuyệt kỹ hủy diệt: Triệu hồi Santa (35,000,000 ST · 50s) và Xé rách không gian (5,000,000 ST · chém rách bầu trời giáng đòn địa ngục · 15s). Cách nhận: chưa có.',
    ability:
      '230K DMG · 1.5M DPS · Skill 1: Triệu hồi Santa (35M ST · 50s) · Skill 2: Xé rách không gian (5M ST · 15s) · Cách nhận: chưa có.',
    deployCost: 6500,
    baseDamage: 230_000,
    baseRange: 28,
    baseFireRate: 6.52174, // 230,000 * 6.52174 = 1,500,000 DPS
    aoeRadius: 6.5,
    slowFactor: 0.45,
    slowDuration: 2.5,
    projectileColor: 0xff2a55,
    accentColor: '#ff2a55',
    upgradeCosts: [12_000, 24_000, 42_000, 75_000],
    maxLevel: 5,
    estimatedValue: 99_999,
    isTradeable: true,
    status: 'event',
    eventTag: 'ERROR???!!',
    recruitGemCost: null,
  }),

  // =====================================================================
  // === CHRISTMAS EVENT UNITS (15 Units — Snow, Krampus, Pass, Shop) ===
  // =====================================================================

  // ► Nhóm Snow Crate (Rương Tuyết)
  jolly_cameraman: makeUnit({
    id: 'jolly_cameraman',
    name: 'Jolly Cameraman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Christmas · Snow Crate (52.8%)',
    unitClass: 'AoE',
    sourceLabel: 'Snow Crate (52.8%)',
    description: 'Chiến binh Cameraman đội mũ Noel bắn pháo tuyết diện rộng ổn định, rất hợp dọn wave đầu.',
    ability: 'Bắn pháo tuyết AoE 3.2m ổn định đầu trận.',
    deployCost: 180,
    baseDamage: 1_800,
    baseRange: 12,
    baseFireRate: 1.0,
    aoeRadius: 3.2,
    projectileColor: 0xf87171,
    accentColor: '#ef4444',
    estimatedValue: 180,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  festive_speakerman: makeUnit({
    id: 'festive_speakerman',
    name: 'Festive Speakerman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Christmas · Snow Crate (30%)',
    unitClass: 'AoE',
    sourceLabel: 'Snow Crate (30%)',
    description: 'Chiến binh loa lễ hội phát xung âm Giáng sinh lan rộng, chuyên dọn bầy quái đông đúc.',
    ability: 'Sóng âm Giáng sinh AoE lan rộng 4.5m.',
    deployCost: 360,
    baseDamage: 5_500,
    baseRange: 16,
    baseFireRate: 1.25,
    aoeRadius: 4.5,
    projectileColor: 0x22c55e,
    accentColor: '#22c55e',
    estimatedValue: 360,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  snowboard_cameraman: makeUnit({
    id: 'snowboard_cameraman',
    name: 'Snowboard Cameraman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Christmas · Snow Crate (15%)',
    unitClass: 'AoE + Slowing',
    sourceLabel: 'Snow Crate (15%)',
    description: 'Cameraman lướt ván tuyết tốc độ cao, hất tung bão tuyết gây sát thương AoE và làm chậm 45% kẻ địch.',
    ability: 'Trượt tuyết AoE 5.0m + Làm chậm kẻ địch 45% (3s).',
    deployCost: 620,
    baseDamage: 12_500,
    baseRange: 20,
    baseFireRate: 1.43,
    aoeRadius: 5.0,
    slowFactor: 0.45,
    slowDuration: 3.0,
    projectileColor: 0x38bdf8,
    accentColor: '#38bdf8',
    estimatedValue: 780,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  snowglobe_tv_man: makeUnit({
    id: 'snowglobe_tv_man',
    name: 'Snowglobe TV Man',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Christmas · Snow Crate (2%)',
    unitClass: 'AoE + Slowing',
    sourceLabel: 'Snow Crate (2%)',
    description: 'TV Man mang quả cầu tuyết pha lê, ném bão tuyết AoE với sát thương 25,000 và tốc độ hồi chiêu cực nhanh 0.5s.',
    ability: 'Quả cầu tuyết AoE 6.0m + Làm chậm 55% · Damage 25,000 · Cooldown 0.5s.',
    deployCost: 1100,
    baseDamage: 25_000,
    baseRange: 26,
    baseFireRate: 2.0, // 0.5s cooldown
    aoeRadius: 6.0,
    slowFactor: 0.55,
    slowDuration: 3.5,
    projectileColor: 0x67e8f9,
    accentColor: '#67e8f9',
    estimatedValue: 2600,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  titan_yeti_tv_man: makeUnit({
    id: 'titan_yeti_tv_man',
    name: 'Titan Yeti TV Man',
    rarity: 'ultimate',
    metaTier: 'S',
    role: 'Christmas · Snow Crate (0.2%)',
    unitClass: 'AoE + Line AoE + Slowing',
    sourceLabel: 'Snow Crate (0.2%)',
    isLineAoe: true,
    description:
      'Quái thú Yeti TV Man khổng lồ với kỹ năng "Blizzard" kéo dài 20s: đóng băng quái thường, làm chậm Boss 75% và khiến mục tiêu chịu thêm +25% sát thương.',
    ability: 'Blizzard (20s bão tuyết, đóng băng quái thường, chậm Boss 75%, +25% ST nhận vào, CD 200s).',
    deployCost: 1850,
    baseDamage: 48_000,
    baseRange: 32,
    baseFireRate: 1.25,
    aoeRadius: 7.5,
    slowFactor: 0.6,
    slowDuration: 4.0,
    projectileColor: 0x7dd3fc,
    accentColor: '#38bdf8',
    estimatedValue: 8500,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),

  // ► Nhóm Krampus Crate (Rương Krampus)
  coal_cameraman: makeUnit({
    id: 'coal_cameraman',
    name: 'Coal Cameraman',
    rarity: 'mythic',
    metaTier: 'A',
    role: 'Christmas · Krampus Crate (84.9%)',
    unitClass: 'Ranged Heavy',
    sourceLabel: 'Krampus Crate (84.9%)',
    description: 'Unit than đá rực lửa tầm xa 45m với hỏa lực ổn định 25,000 sát thương.',
    ability: 'Ném khối than nóng rực tầm xa 45m (Damage 25,000).',
    deployCost: 700,
    baseDamage: 25_000,
    baseRange: 45,
    baseFireRate: 1.0,
    projectileColor: 0xf97316,
    accentColor: '#f97316',
    estimatedValue: 920,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  krampus_cameraman: makeUnit({
    id: 'krampus_cameraman',
    name: 'Krampus Cameraman',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Christmas · Krampus Crate (15%)',
    unitClass: 'AoE',
    sourceLabel: 'Krampus Crate (15%)',
    description: 'Ác ma Krampus Cameraman tung chuỗi xích băng lửa diện rộng với 25,000 damage mỗi 0.5s.',
    ability: 'Tấn công AoE xích quỷ (Damage 25,000 · Cooldown 0.5s).',
    deployCost: 1200,
    baseDamage: 25_000,
    baseRange: 28,
    baseFireRate: 2.0, // 0.5s cooldown
    aoeRadius: 6.2,
    projectileColor: 0xe11d48,
    accentColor: '#f43f5e',
    estimatedValue: 2800,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  titan_krampus: makeUnit({
    id: 'titan_krampus',
    name: 'Titan Krampus',
    rarity: 'celestial',
    metaTier: 'S',
    role: 'Christmas · Krampus Crate (0.1%)',
    unitClass: 'AoE + Splash + Slowing',
    sourceLabel: 'Krampus Crate (0.1%)',
    splashRadius: 6.0,
    description:
      'Unit mạnh nhất sự kiện Giáng Sinh! Max Level đạt 630,000 Damage, tầm 56, cooldown 1.5s, kèm nổ Splash và làm chậm cực mạnh.',
    ability: 'Max Lv5: 630,000 DMG · Range 56 · Cooldown 1.5s · Splash + Slowing 65%.',
    deployCost: 2400,
    baseDamage: 180_000,
    baseRange: 52,
    baseFireRate: 0.67, // 1.5s cooldown
    aoeRadius: 8.5,
    slowFactor: 0.65,
    slowDuration: 4.0,
    projectileColor: 0xe879f9,
    accentColor: '#e879f9',
    estimatedValue: 18000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),

  // ► Nhóm Christmas Pass (Mốc miễn phí)
  hot_cocoa_speakerwoman: makeUnit({
    id: 'hot_cocoa_speakerwoman',
    name: 'Hot Cocoa Speakerwoman',
    rarity: 'epic',
    metaTier: 'Special',
    role: 'Christmas Pass · Tier 10 (Farm)',
    unitClass: 'Farm',
    sourceLabel: 'Christmas Pass — Tier 10',
    isFarm: true,
    description: 'Pha chế cacao nóng tạo thu nhập tiền mặt ($) đều đặn mỗi đợt & mỗi giây để nuôi Titan.',
    ability: 'Farm tiền: Tự động sinh +$180 mỗi wave & +$25/s thu nhập.',
    deployCost: 250,
    baseDamage: 400,
    baseRange: 10,
    baseFireRate: 0.4,
    projectileColor: 0xd97706,
    accentColor: '#f59e0b',
    estimatedValue: 320,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  christmas_lights_speakerman: makeUnit({
    id: 'christmas_lights_speakerman',
    name: 'Christmas Lights Speakerman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Christmas Pass · Tier 25',
    unitClass: 'AoE',
    sourceLabel: 'Christmas Pass — Tier 25',
    description: 'Bắn dây đèn LED Giáng sinh phát nổ ánh sáng cầu vồng gây sát thương diện rộng.',
    ability: 'Bắn đèn Giáng sinh nổ AoE 4.8m rực rỡ.',
    deployCost: 440,
    baseDamage: 7_200,
    baseRange: 18,
    baseFireRate: 1.4,
    aoeRadius: 4.8,
    projectileColor: 0xfacc15,
    accentColor: '#facc15',
    estimatedValue: 540,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  wreath_camerawoman: makeUnit({
    id: 'wreath_camerawoman',
    name: 'Wreath Camerawoman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Christmas Pass · Tier 50',
    unitClass: 'Line AoE',
    sourceLabel: 'Christmas Pass — Tier 50',
    isLineAoe: true,
    description: 'Phóng vòng nguyệt quế ánh sáng quét xuyên thẳng cả một làn đường cùng lúc.',
    ability: 'Line AoE: Xuyên phá toàn bộ quái trên một đường thẳng.',
    deployCost: 760,
    baseDamage: 22_000,
    baseRange: 26,
    baseFireRate: 1.5,
    aoeRadius: 3.6,
    projectileColor: 0x4ade80,
    accentColor: '#4ade80',
    estimatedValue: 1350,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  nutcracker_cameraman: makeUnit({
    id: 'nutcracker_cameraman',
    name: 'Nutcracker Cameraman',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Christmas Pass · Tier 75',
    unitClass: 'Single Target',
    sourceLabel: 'Christmas Pass — Tier 75',
    description: 'Chiến binh Kẹp Hạt Dẻ hoàng gia với hỏa lực đơn mục tiêu cực đại chuyên diệt Boss.',
    ability: 'Sát thương đơn mục tiêu cực mạnh (Base 68,000 DMG).',
    deployCost: 1250,
    baseDamage: 68_000,
    baseRange: 28,
    baseFireRate: 1.6,
    projectileColor: 0xef4444,
    accentColor: '#f87171',
    estimatedValue: 3200,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  titan_clockmaker: makeUnit({
    id: 'titan_clockmaker',
    name: 'Titan Clockmaker',
    rarity: 'ultimate',
    metaTier: 'S',
    role: 'Christmas Pass · Tier 100',
    unitClass: 'Spawner',
    sourceLabel: 'Christmas Pass — Tier 100',
    isSpawner: true,
    description:
      'Thợ Đồng Hồ Tối Thượng triệu hồi lính đồng hồ tuần tra làn đường và kích hoạt "Chrono Overwind" làm chậm 50% trong 8s.',
    ability: 'Spawner + "Chrono Overwind" (Làm chậm 50% 8s & tăng tốc triệu hồi lính).',
    deployCost: 1900,
    baseDamage: 42_000,
    baseRange: 34,
    baseFireRate: 1.4,
    aoeRadius: 6.0,
    slowFactor: 0.5,
    slowDuration: 4.0,
    projectileColor: 0xfbbf24,
    accentColor: '#fbbf24',
    estimatedValue: 9200,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),

  // ► Nhóm Robux Shop (Mua trực tiếp — 599 Robux)
  titan_santa_tv_man: makeUnit({
    id: 'titan_santa_tv_man',
    name: 'Titan Santa TV Man',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Christmas Shop (599 Robux)',
    unitClass: 'AoE + Economy',
    sourceLabel: 'Robux Shop (599 Robux)',
    description: 'Ông già Noel TV Man khổng lồ tung mưa quà tặng nổ AoE 6.8m kèm thưởng tiền mặt chiến trường.',
    ability: 'Tặng quà AoE 6.8m + Kích hoạt mưa quà thưởng tiền mặt.',
    deployCost: 1450,
    baseDamage: 38_000,
    baseRange: 30,
    baseFireRate: 1.6,
    aoeRadius: 6.8,
    projectileColor: 0xef4444,
    accentColor: '#ef4444',
    estimatedValue: 4800,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),
  northern_titan_clockman: makeUnit({
    id: 'northern_titan_clockman',
    name: 'Northern Titan Clockman',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Christmas Shop (599 Robux)',
    unitClass: 'AoE + Splash + Slowing',
    sourceLabel: 'Robux Shop (599 Robux)',
    splashRadius: 5.5,
    description:
      'Titan Đồng Hồ Phương Bắc phủ băng tuyết. Max Level đạt 56,000 Damage, cooldown 0.4s, tầm 52, DPS 140,000 kèm Splash và Slowing.',
    ability: 'Max Lv5: 56,000 DMG · Cooldown 0.4s · Range 52 · DPS 140,000 + Splash & Slow.',
    deployCost: 1650,
    baseDamage: 16_000,
    baseRange: 48,
    baseFireRate: 2.5, // 0.4s cooldown at Lv5
    aoeRadius: 7.2,
    slowFactor: 0.6,
    slowDuration: 3.5,
    projectileColor: 0x38bdf8,
    accentColor: '#60a5fa',
    estimatedValue: 5600,
    isTradeable: true,
    status: 'event',
    eventTag: 'Christmas',
    recruitGemCost: null,
  }),

  // =========================================================================
  // === NIGHTMARE EVENT UNITS (15 BRAND-NEW UNITS) ==========================
  // =========================================================================
  nightmare_cameraman: makeUnit({
    id: 'nightmare_cameraman',
    name: 'Nightmare Cameraman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Shadow Crate (52.8%)',
    unitClass: 'AoE',
    sourceLabel: 'Shadow Crate (100 Shards)',
    description:
      'Chiến binh Cameraman bị bóng đêm Ác Mộng xâm thực, bắn chùm tia tím đen gây sát thương diện rộng.',
    ability: 'Đạn Bóng Tối gây sát thương AoE ổn định đầu trận.',
    deployCost: 300,
    baseDamage: 1_200,
    baseRange: 16,
    baseFireRate: 1.0,
    aoeRadius: 3.4,
    projectileColor: 0xa855f7,
    accentColor: '#c084fc',
    estimatedValue: 180,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  phantom_speakerman: makeUnit({
    id: 'phantom_speakerman',
    name: 'Phantom Speakerman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Shadow Crate (30%)',
    unitClass: 'Sonic Slow AoE',
    sourceLabel: 'Shadow Crate (100 Shards)',
    description:
      'Loa ma oán hồn phát ra sóng âm địa ngục làm chậm mạnh và nghiền nát bầy Skibidi.',
    ability: 'Sóng Âm Hư Vô gây sát thương AoE và làm chậm 40%.',
    deployCost: 480,
    baseDamage: 4_500,
    baseRange: 19,
    baseFireRate: 0.9,
    aoeRadius: 4.5,
    slowFactor: 0.4,
    slowDuration: 2.6,
    projectileColor: 0x9333ea,
    accentColor: '#a855f7',
    estimatedValue: 480,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  reaper_cameraman: makeUnit({
    id: 'reaper_cameraman',
    name: 'Reaper Cameraman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Shadow Crate (15%)',
    unitClass: 'Scythe Line Cleave',
    sourceLabel: 'Shadow Crate (100 Shards)',
    isLineAoe: true,
    description:
      'Tử thần Cameraman vung lưỡi hái hắc ám chém xuyên thẳng một đường dài toàn bộ quái trên làn.',
    ability: 'Line AoE xuyên phá cả hàng quái bằng nhát chém Hư Không.',
    deployCost: 760,
    baseDamage: 18_000,
    baseRange: 22,
    baseFireRate: 1.05,
    aoeRadius: 3.6,
    projectileColor: 0xf43f5e,
    accentColor: '#fb7185',
    estimatedValue: 1350,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  dread_tv_man: makeUnit({
    id: 'dread_tv_man',
    name: 'Dread TV Man',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Shadow Crate (2%)',
    unitClass: 'Terror Gaze AoE',
    sourceLabel: 'Shadow Crate (100 Shards)',
    description:
      'Màn hình phát ra ánh nhìn kinh hoàng đỏ rực thiêu đốt tâm trí và làm chậm mọi Skibidi trong vùng rộng.',
    ability: 'Terror Gaze gây sát thương AoE cực lớn kèm làm chậm 50%.',
    deployCost: 1150,
    baseDamage: 65_000,
    baseRange: 28,
    baseFireRate: 1.15,
    aoeRadius: 6.2,
    slowFactor: 0.5,
    slowDuration: 3.0,
    projectileColor: 0xe11d48,
    accentColor: '#f43f5e',
    estimatedValue: 4200,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  titan_nightmare_tv_man: makeUnit({
    id: 'titan_nightmare_tv_man',
    name: 'Titan Nightmare TV Man',
    rarity: 'ultimate',
    metaTier: 'S',
    role: 'Shadow Crate (0.2%)',
    unitClass: 'Eclipse Nova AoE',
    sourceLabel: 'Shadow Crate (100 Shards)',
    splashRadius: 5.5,
    description:
      'Titan TV Man ác mộng tối thượng sở hữu hào quang Nhật Thực Đỏ và tuyệt kỹ Eclipse Nova 12,000,000 ST.',
    ability: 'Eclipse Nova (12,000,000 DMG / 90s CD) & AoE Nhật Thực.',
    deployCost: 2200,
    baseDamage: 180_000,
    baseRange: 36,
    baseFireRate: 1.2,
    aoeRadius: 8.2,
    slowFactor: 0.55,
    slowDuration: 3.5,
    projectileColor: 0xc026d3,
    accentColor: '#e879f9',
    estimatedValue: 18500,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  void_stalker_cameraman: makeUnit({
    id: 'void_stalker_cameraman',
    name: 'Void Stalker Cameraman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Abyss Crate (84.5%)',
    unitClass: 'Fast Long-Range Splash',
    sourceLabel: 'Abyss Crate (200 Shards)',
    splashRadius: 4.0,
    description:
      'Sát thủ Hư Không tầm bắn siêu xa 42, tốc độ xả đạn bóng tối liên hoàn cực nhanh.',
    ability: 'Tầm 42 · Bắn siêu nhanh kèm sát thương nổ Splash.',
    deployCost: 920,
    baseDamage: 38_000,
    baseRange: 42,
    baseFireRate: 2.2,
    aoeRadius: 4.0,
    projectileColor: 0x7c3aed,
    accentColor: '#a78bfa',
    estimatedValue: 1900,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  blood_moon_speakerwoman: makeUnit({
    id: 'blood_moon_speakerwoman',
    name: 'Blood Moon Speakerwoman',
    rarity: 'secret',
    metaTier: 'S',
    role: 'Abyss Crate (15%)',
    unitClass: 'Crimson Echo AoE',
    sourceLabel: 'Abyss Crate (200 Shards)',
    splashRadius: 5.0,
    description:
      'Chiến thần Huyết Nguyệt vang lên âm hưởng máu làm bùng nổ toàn bộ chiến trường và đẩy lùi quái.',
    ability: 'Crimson Echo AoE cực mạnh + Đẩy lùi + Slow 45%.',
    deployCost: 1450,
    baseDamage: 95_000,
    baseRange: 34,
    baseFireRate: 1.45,
    aoeRadius: 7.4,
    knockbackDistance: 2.2,
    slowFactor: 0.45,
    slowDuration: 2.8,
    projectileColor: 0xff2a55,
    accentColor: '#fb7185',
    estimatedValue: 6800,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  titan_abyss_overlord: makeUnit({
    id: 'titan_abyss_overlord',
    name: 'Titan Abyss Overlord',
    rarity: 'celestial',
    metaTier: 'S',
    role: 'Abyss Crate (0.5%)',
    unitClass: 'Abyssal Dominion + Black Hole',
    sourceLabel: 'Abyss Crate (200 Shards)',
    splashRadius: 7.0,
    description:
      'Chúa Tể Vực Thẳm cấp Celestial mở ra Hố Đen nuốt chửng mọi Skibidi. Lv5 đạt 850,000 DMG & Tầm 60!',
    ability: 'Black Hole Rift AoE khổng lồ · Lv5: 850,000 DMG, Range 60.',
    deployCost: 3400,
    baseDamage: 420_000,
    baseRange: 52,
    baseFireRate: 1.25,
    aoeRadius: 9.8,
    slowFactor: 0.65,
    slowDuration: 4.0,
    projectileColor: 0x9333ea,
    accentColor: '#d946ef',
    estimatedValue: 48000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  soul_lantern_cameraman: makeUnit({
    id: 'soul_lantern_cameraman',
    name: 'Soul Lantern Cameraman',
    rarity: 'epic',
    metaTier: 'Special',
    role: 'Farm Tiền',
    unitClass: 'Farm / Economy',
    sourceLabel: 'Nightmare Pass (Tier 10)',
    isFarm: true,
    description:
      'Cầm chiếc đèn lồng linh hồn tím ma mị, hút năng lượng Ác Mộng tạo ra tiền mặt đều đặn mỗi wave.',
    ability: 'Farm Tiền + Hồi năng lượng mỗi đợt quái.',
    deployCost: 260,
    baseDamage: 45,
    baseRange: 11,
    baseFireRate: 0.5,
    projectileColor: 0xc084fc,
    accentColor: '#d8b4fe',
    estimatedValue: 260,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  curse_bell_speakerman: makeUnit({
    id: 'curse_bell_speakerman',
    name: 'Curse Bell Speakerman',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Nightmare Pass (Tier 25)',
    unitClass: 'Curse AoE + Slow',
    sourceLabel: 'Nightmare Pass (Tier 25)',
    description:
      'Gõ chuông lời nguyền ngân vang khắp bản đồ khiến quái chậm rì và chịu thêm sát thương bóng đêm.',
    ability: 'Chuông Nguyền AoE làm chậm 50% toàn vùng.',
    deployCost: 540,
    baseDamage: 7_200,
    baseRange: 21,
    baseFireRate: 0.95,
    aoeRadius: 5.2,
    slowFactor: 0.5,
    slowDuration: 3.2,
    projectileColor: 0xf43f5e,
    accentColor: '#fbbf24',
    estimatedValue: 620,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  shadow_blade_camerawoman: makeUnit({
    id: 'shadow_blade_camerawoman',
    name: 'Shadow Blade Camerawoman',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Nightmare Pass (Tier 50)',
    unitClass: 'Line AoE Slash',
    sourceLabel: 'Nightmare Pass (Tier 50)',
    isLineAoe: true,
    description:
      'Kiếm sĩ bóng đêm lướt chém song kiếm hắc ám xuyên thủng toàn bộ hàng dài Skibidi Toilet.',
    ability: 'Line AoE song kiếm tốc độ cao.',
    deployCost: 820,
    baseDamage: 26_000,
    baseRange: 24,
    baseFireRate: 1.6,
    aoeRadius: 3.8,
    projectileColor: 0xec4899,
    accentColor: '#f472b6',
    estimatedValue: 1600,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  hollow_knight_tv_man: makeUnit({
    id: 'hollow_knight_tv_man',
    name: 'Hollow Knight TV Man',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Nightmare Pass (Tier 75)',
    unitClass: 'Armor Piercer Single',
    sourceLabel: 'Nightmare Pass (Tier 75)',
    description:
      'Hiệp sĩ Rỗng với đại kiếm bóng đêm chém xuyên giáp cực đại chuyên tiêu diệt Boss trâu máu.',
    ability: 'Sát thương đơn xuyên giáp cực lớn chuyên trị Boss.',
    deployCost: 1320,
    baseDamage: 125_000,
    baseRange: 30,
    baseFireRate: 1.1,
    aoeRadius: 2.2,
    projectileColor: 0x8b5cf6,
    accentColor: '#a78bfa',
    estimatedValue: 4800,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  titan_shadow_clockman: makeUnit({
    id: 'titan_shadow_clockman',
    name: 'Titan Shadow Clockman',
    rarity: 'ultimate',
    metaTier: 'S',
    role: 'Nightmare Pass (Tier 100)',
    unitClass: 'Spawner + Time Freeze',
    sourceLabel: 'Nightmare Pass (Tier 100)',
    isSpawner: true,
    description:
      'Titan Đồng Hồ Hắc Ám triệu hồi chiến binh bóng đêm và ngưng đọng thời gian bằng Chrono Eclipse.',
    ability: 'Spawner + Chrono Eclipse ngưng đọng thời gian toàn map.',
    deployCost: 2400,
    baseDamage: 165_000,
    baseRange: 38,
    baseFireRate: 1.35,
    aoeRadius: 7.8,
    slowFactor: 0.65,
    slowDuration: 4.0,
    projectileColor: 0xfacc15,
    accentColor: '#fbbf24',
    estimatedValue: 22000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  titan_blood_eclipse: makeUnit({
    id: 'titan_blood_eclipse',
    name: 'Titan Blood Eclipse',
    rarity: 'divine',
    metaTier: 'S',
    role: 'Nightmare Shop (599 Gems / 350 Shards)',
    unitClass: 'Divine Eclipse Beam AoE',
    sourceLabel: 'Nightmare Shop',
    splashRadius: 6.5,
    description:
      'Thần Titan Nhật Thực Máu phóng tia hủy diệt đỏ đen diện rộng. Lv5 đạt 480,000 DMG & kỹ năng 18M ST.',
    ability: 'Blood Eclipse Beam (18,000,000 DMG) · Lv5: 480,000 DMG.',
    deployCost: 2900,
    baseDamage: 210_000,
    baseRange: 44,
    baseFireRate: 1.5,
    aoeRadius: 8.6,
    slowFactor: 0.55,
    slowDuration: 3.5,
    projectileColor: 0xff2a55,
    accentColor: '#ff2a55',
    estimatedValue: 35000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),
  nightmare_sovereign_titan: makeUnit({
    id: 'nightmare_sovereign_titan',
    name: 'Nightmare Sovereign Titan',
    rarity: 'super_divine',
    metaTier: 'S',
    role: 'Nightmare Shop (599 Gems / 400 Shards)',
    unitClass: 'Dual Void-Crimson Scythe',
    sourceLabel: 'Nightmare Shop',
    splashRadius: 7.5,
    description:
      'Đế Vương Ác Mộng tối thượng vung song liềm Hư Không - Huyết Nguyệt. Lv5 đạt 720,000 DMG & Domain Slash 28M ST.',
    ability: 'Domain Slash (28,000,000 DMG) · Lv5: 720,000 DMG.',
    deployCost: 3600,
    baseDamage: 310_000,
    baseRange: 48,
    baseFireRate: 1.65,
    aoeRadius: 9.5,
    slowFactor: 0.6,
    slowDuration: 4.0,
    projectileColor: 0xe879f9,
    accentColor: '#f43f5e',
    estimatedValue: 65000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Nightmare',
    recruitGemCost: null,
  }),

  // === Minecraft Event Units (8 New Units) ===
  mc_steve_cameraman: makeUnit({
    id: 'mc_steve_cameraman',
    name: 'Steve Cameraman',
    rarity: 'common',
    metaTier: 'C',
    role: 'Minecraft Event · Voxel Fighter',
    unitClass: 'Diamond Sword / Camera Beam',
    sourceLabel: 'Overworld Crate / MC Shop',
    description:
      'Chiến binh khối vuông mặc áo xanh cầm kiếm Kim Cương, mở đầu đội hình Sự Kiện Minecraft.',
    ability: 'Diamond Slash — Chém tia kim cương tầm gần ổn định.',
    deployCost: 220,
    baseDamage: 185,
    baseRange: 14,
    baseFireRate: 0.72,
    projectileColor: 0x38bdf8,
    accentColor: '#22c55e',
    estimatedValue: 400,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_skeleton_sniper: makeUnit({
    id: 'mc_skeleton_sniper',
    name: 'Skeleton Sniper',
    rarity: 'rare',
    metaTier: 'C',
    role: 'Minecraft Event · Long Range Bow',
    unitClass: 'Enchanted Bow Sniper',
    sourceLabel: 'Overworld Crate / MC Shop',
    description:
      'Xạ thủ bộ xương cầm cung Power V bắn mũi tên ma thuật xuyên giáp từ khoảng cách cực xa.',
    ability: 'Enchanted Piercing Arrow — Bắn tỉa tốc độ cao, tầm xa vượt trội.',
    deployCost: 380,
    baseDamage: 520,
    baseRange: 30,
    baseFireRate: 0.95,
    projectileColor: 0xe2e8f0,
    accentColor: '#94a3b8',
    estimatedValue: 900,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_creeper_speakerman: makeUnit({
    id: 'mc_creeper_speakerman',
    name: 'Creeper Speakerman',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Minecraft Event · TNT AoE',
    unitClass: 'Explosive Bass Bomber',
    sourceLabel: 'Overworld Crate / MC Shop',
    splashRadius: 4.5,
    description:
      'Creeper kết hợp loa siêu trầm, phát nổ sóng âm TNT gây sát thương diện rộng và đẩy lùi quái.',
    ability: 'TNT Bass Detonation — Nổ diện rộng đẩy lùi bầy Toilet.',
    deployCost: 550,
    baseDamage: 1_250,
    baseRange: 19,
    baseFireRate: 1.18,
    aoeRadius: 4.8,
    knockbackDistance: 2.2,
    projectileColor: 0x4ade80,
    accentColor: '#4ade80',
    estimatedValue: 2_200,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_blaze_speaker: makeUnit({
    id: 'mc_blaze_speaker',
    name: 'Blaze Speaker',
    rarity: 'epic',
    metaTier: 'A',
    role: 'Minecraft Event · Fire Barrage',
    unitClass: 'Blaze Rod Pyro AoE',
    sourceLabel: 'Overworld & Ender Crate',
    splashRadius: 4.0,
    description:
      'Sinh vật lửa từ địa ngục với 3 thanh Blaze Rod quay quanh, phóng cầu lửa liên thanh thiêu rụi quái.',
    ability: 'Inferno Rod Volley — Bắn liên hoàn cầu lửa nổ lan.',
    deployCost: 720,
    baseDamage: 2_600,
    baseRange: 23,
    baseFireRate: 0.65,
    aoeRadius: 4.2,
    projectileColor: 0xf97316,
    accentColor: '#f59e0b',
    estimatedValue: 3_500,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_enderman_tv_man: makeUnit({
    id: 'mc_enderman_tv_man',
    name: 'Enderman TV Man',
    rarity: 'legendary',
    metaTier: 'A',
    role: 'Minecraft Event · Void Slow',
    unitClass: 'Ender Gaze TV Beam',
    sourceLabel: 'Overworld & Ender Crate / MC Shop',
    splashRadius: 5.0,
    description:
      'Enderman cao lớn mang đầu TV tím, phóng ánh nhìn Hư Không làm chậm và gây sát thương mạnh.',
    ability: 'Ender Teleport Gaze — Chiếu tia tím làm chậm 50% & xuyên giáp.',
    deployCost: 1_050,
    baseDamage: 9_800,
    baseRange: 29,
    baseFireRate: 0.9,
    aoeRadius: 5.4,
    slowFactor: 0.5,
    slowDuration: 2.8,
    projectileColor: 0xc084fc,
    accentColor: '#a855f7',
    estimatedValue: 9_500,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_iron_golem_titan: makeUnit({
    id: 'mc_iron_golem_titan',
    name: 'Iron Golem Titan',
    rarity: 'mythic',
    metaTier: 'S',
    role: 'Minecraft Event · Heavy Knockback',
    unitClass: 'Seismic Village Guardian',
    sourceLabel: 'Ender Crate / MC Shop',
    splashRadius: 6.2,
    description:
      'Người khổng lồ sắt bảo vệ làng, mỗi cú đấm giáng xuống làm rung chuyển mặt đất và hất tung cả đàn Toilet.',
    ability: 'Iron Slam Quake — Chấn động địa chấn diện rộng + hất lùi mạnh.',
    deployCost: 1_550,
    baseDamage: 48_000,
    baseRange: 24,
    baseFireRate: 1.25,
    aoeRadius: 6.5,
    knockbackDistance: 3.8,
    slowFactor: 0.35,
    slowDuration: 2.2,
    projectileColor: 0xe2e8f0,
    accentColor: '#cbd5e1',
    estimatedValue: 22_000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_wither_tv_titan: makeUnit({
    id: 'mc_wither_tv_titan',
    name: 'Wither TV Titan',
    rarity: 'godly',
    metaTier: 'S',
    role: 'Minecraft Event · Triple Skull AoE',
    unitClass: 'Wither Storm TV Boss',
    sourceLabel: 'Ender Crate / MC Shop',
    splashRadius: 7.5,
    description:
      'Titan 3 đầu Wither gắn màn hình hắc ám, phóng mưa đầu lâu phân rã khiến boss lẫn lính suy yếu cực nhanh.',
    ability: 'Wither Skull Storm — Mưa đầu lâu bóng tối nổ diện rộng 7.5m.',
    deployCost: 2_300,
    baseDamage: 165_000,
    baseRange: 38,
    baseFireRate: 1.12,
    aoeRadius: 7.8,
    slowFactor: 0.45,
    slowDuration: 3.2,
    projectileColor: 0x38bdf8,
    accentColor: '#818cf8',
    estimatedValue: 42_000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
  mc_herobrine_overlord: makeUnit({
    id: 'mc_herobrine_overlord',
    name: 'Herobrine Overlord',
    rarity: 'divine',
    metaTier: 'S',
    role: 'Minecraft Event · Secret Boss Unit',
    unitClass: 'Divine Lightning Entity',
    sourceLabel: 'Ender Crate (0.5%) / MC Shop',
    splashRadius: 8.5,
    description:
      'Thực thể huyền thoại đôi mắt trắng rực sáng của thế giới khối vuông, triệu hồi bão sét lỗi xóa sổ mọi đợt Toilet.',
    ability: 'Herobrine Domain Lightning — Sét trắng hủy diệt toàn tuyến & đóng băng.',
    deployCost: 3_200,
    baseDamage: 420_000,
    baseRange: 44,
    baseFireRate: 1.2,
    aoeRadius: 9.0,
    slowFactor: 0.6,
    slowDuration: 3.6,
    projectileColor: 0xf8fafc,
    accentColor: '#22d3ee',
    estimatedValue: 85_000,
    isTradeable: true,
    status: 'event',
    eventTag: 'Minecraft Event',
    recruitGemCost: null,
  }),
};

export const UNIT_LIST: UnitDef[] = Object.values(UNITS);

export function getUnitMaxLevel(unitId: UnitId): number {
  return UNITS[unitId]?.maxLevel ?? MAX_UNIT_LEVEL;
}

export function createDefaultOwnedUnitsRecord(): Record<UnitId, number> {
  const rec = {} as Record<UnitId, number>;
  for (const u of UNIT_LIST) {
    rec[u.id] = u.id === 'cameraman_basic' || u.id === 'speakerman_mini' ? 1 : 0;
  }
  return rec;
}

export function getUnitUpgradeGemCost(
  rarity: Rarity,
  currentLevel: number,
  maxLevel = MAX_UNIT_LEVEL,
): number | null {
  if (currentLevel >= maxLevel) return null;
  if (maxLevel > MAX_UNIT_LEVEL) {
    return RARITY_META[rarity].upgradeGemBase + currentLevel * 25;
  }
  return RARITY_META[rarity].upgradeGemBase * currentLevel;
}

export const SPELLS: Record<SpellId, SpellDef> = {
  meteor_strike: {
    id: 'meteor_strike',
    name: 'Thiên Thạch Hủy Diệt',
    description: 'Giáng thiên thạch nổ cực lớn gây 320 sát thương lên toàn bộ quái gần khu vực mục tiêu.',
    gemCost: 80,
    cooldownSec: 12,
    accentColor: '#f97316',
  },
  time_freeze: {
    id: 'time_freeze',
    name: 'Đóng Băng Thời Gian',
    description: 'Làm đóng băng & dừng hoàn toàn mọi Skibidi Toilet trên bản đồ trong 4 giây.',
    gemCost: 100,
    cooldownSec: 16,
    accentColor: '#38bdf8',
  },
  cash_boost: {
    id: 'cash_boost',
    name: 'Kho Báu Chiến Trường',
    description: 'Nhận ngay +$350 tiền mặt trong trận để đặt hoặc nâng cấp Unit tức thì.',
    gemCost: 60,
    cooldownSec: 14,
    accentColor: '#22c55e',
  },
  heal_citadel: {
    id: 'heal_citadel',
    name: 'Khiên Hồi Phục Trụ',
    description: 'Khôi phục +45 HP cho Trụ Chính ngay lập tức.',
    gemCost: 70,
    cooldownSec: 18,
    accentColor: '#ec4899',
  },
};

export const SPELL_LIST: SpellDef[] = Object.values(SPELLS);

export const UNIT_SKILLS: Record<UnitId, UnitSkillDef> = {
  // === Core & Low Tier (C/D) ===
  cameraman_basic: {
    name: 'Tia Quang Học Cực Đại',
    description: 'Tụ năng lượng ống kính phóng chùm tia laser xuyên phá mục tiêu.',
    effectType: 'beam',
    maxLevelDamage: 150_000,
    cooldownSec: 10,
    aoeRadius: 2.5,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xe0f2fe,
    accentHex: '#38bdf8',
  },
  speakerman_mini: {
    name: 'Xung Âm Cộng Hưởng',
    description: 'Phát sóng âm thanh đa tầng hất tung và làm chậm bầy Skibidi.',
    effectType: 'electro_chain',
    maxLevelDamage: 180_000,
    cooldownSec: 10,
    aoeRadius: 4.0,
    slowFactor: 0.25,
    slowDuration: 2.0,
    primaryColor: 0xf87171,
    secondaryColor: 0xfef08a,
    accentHex: '#f87171',
  },
  camerawoman: {
    name: 'Phát Bắn Hủy Diệt Tử Thần',
    description: 'Bắn tỉa chí mạng từ vệ tinh với tia quang tử chuẩn xác tuyệt đối.',
    effectType: 'beam',
    maxLevelDamage: 480_000,
    cooldownSec: 11,
    aoeRadius: 3.0,
    primaryColor: 0x60a5fa,
    secondaryColor: 0xffffff,
    accentHex: '#60a5fa',
  },
  tv_man: {
    name: 'Màn Hình Thôi Miên Tím',
    description: 'Bùng phát ánh sáng tím thôi miên làm chậm 50% bầy quái trong vùng lớn.',
    effectType: 'time_stop',
    maxLevelDamage: 520_000,
    cooldownSec: 12,
    aoeRadius: 4.6,
    slowFactor: 0.5,
    slowDuration: 3.2,
    primaryColor: 0xc084fc,
    secondaryColor: 0xf0abfc,
    accentHex: '#c084fc',
  },
  cameraman_dual: {
    name: 'Bão Đạn Plasma Đôi',
    description: 'Xả hàng loạt tên lửa plasma kép nã rải thảm quanh mục tiêu.',
    effectType: 'barrage',
    maxLevelDamage: 720_000,
    cooldownSec: 10,
    aoeRadius: 3.8,
    primaryColor: 0x22d3ee,
    secondaryColor: 0x38bdf8,
    accentHex: '#22d3ee',
  },
  drillman_mech: {
    name: 'Mũi Khoan Địa Chấn Vàng',
    description: 'Khoan xuyên lòng đất tạo vụ nổ chấn động diện rộng.',
    effectType: 'blade_storm',
    maxLevelDamage: 1_100_000,
    cooldownSec: 11,
    aoeRadius: 4.2,
    primaryColor: 0xfacc15,
    secondaryColor: 0xf97316,
    accentHex: '#facc15',
  },
  speakerman_large: {
    name: 'Đại Hồng Thủy Siêu Thanh',
    description: 'Tạo vòng sóng âm khổng lồ nghiền nát toàn bộ quái tầm gần.',
    effectType: 'electro_chain',
    maxLevelDamage: 2_200_000,
    cooldownSec: 12,
    aoeRadius: 5.2,
    slowFactor: 0.3,
    slowDuration: 2.2,
    primaryColor: 0xfb923c,
    secondaryColor: 0xfde047,
    accentHex: '#fb923c',
  },

  // === Tier A ===
  titan_cameraman: {
    name: 'Pháo Lõi Phản Ứng Xanh',
    description: 'Khai hỏa lõi năng lượng ngực quét sạch bầy Skibidi bằng chùm tia hủy diệt.',
    effectType: 'beam',
    maxLevelDamage: 5_500_000,
    cooldownSec: 12,
    aoeRadius: 5.5,
    primaryColor: 0x3b82f6,
    secondaryColor: 0x67e8f9,
    accentHex: '#60a5fa',
  },
  titan_drillman: {
    name: 'Khoan Xuyên Tâm Trái Đất',
    description: 'Xoáy mũi khoan Titan tạo bão lưỡi cắt địa chấn gây sát thương cực đại.',
    effectType: 'blade_storm',
    maxLevelDamage: 7_500_000,
    cooldownSec: 12,
    aoeRadius: 5.4,
    primaryColor: 0xf59e0b,
    secondaryColor: 0xfef08a,
    accentHex: '#f59e0b',
  },
  titan_cinemaman: {
    name: 'Rạp Chiếu Tử Thần 3D',
    description: 'Kết hợp sóng siêu thanh & chùm tia tím làm chậm 55% và thiêu rụi vùng rộng.',
    effectType: 'nuke',
    maxLevelDamage: 8_500_000,
    cooldownSec: 13,
    aoeRadius: 5.8,
    slowFactor: 0.55,
    slowDuration: 3.0,
    primaryColor: 0xa855f7,
    secondaryColor: 0xf472b6,
    accentHex: '#c084fc',
  },
  tv_woman: {
    name: 'Hỏa Diệm Ánh Tím',
    description: 'Phóng cột lửa cam tím thiêu đốt và thôi miên làm chậm 45% kẻ địch.',
    effectType: 'beam',
    maxLevelDamage: 3_600_000,
    cooldownSec: 11,
    aoeRadius: 4.5,
    slowFactor: 0.45,
    slowDuration: 2.8,
    primaryColor: 0xe879f9,
    secondaryColor: 0xfb923c,
    accentHex: '#e879f9',
  },
  mafia_boss_cameraman: {
    name: 'Mưa Đạn Vàng Độc Tôn',
    description: 'Ra lệnh oanh tạc mưa đạn Tommy bọc vàng vào cụm kẻ địch.',
    effectType: 'barrage',
    maxLevelDamage: 3_200_000,
    cooldownSec: 10,
    aoeRadius: 4.4,
    bonusCash: 120,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xfacc15,
    accentHex: '#38bdf8',
  },
  spider_tv: {
    name: 'Mạng Nhện Tần Số Tím',
    description: 'Phát lưới điện tím bao phủ làm chậm 55% và giật điện toàn khu vực.',
    effectType: 'electro_chain',
    maxLevelDamage: 4_200_000,
    cooldownSec: 11,
    aoeRadius: 5.2,
    slowFactor: 0.55,
    slowDuration: 3.0,
    primaryColor: 0xa855f7,
    secondaryColor: 0x38bdf8,
    accentHex: '#a855f7',
  },
  engineer_cameraman: {
    name: 'Pháo Đài Laser Tự Động',
    description: 'Kích hoạt hệ thống pháo vệ tinh bắn liên hoàn chùm tia kỹ thuật.',
    effectType: 'barrage',
    maxLevelDamage: 3_800_000,
    cooldownSec: 11,
    aoeRadius: 4.6,
    primaryColor: 0x34d399,
    secondaryColor: 0x67e8f9,
    accentHex: '#34d399',
  },
  camera_spider: {
    name: 'Quá Tải Laser Nhện',
    description: 'Phóng luồng sét quang học cao áp xuyên thủng giáp quái.',
    effectType: 'electro_chain',
    maxLevelDamage: 1_800_000,
    cooldownSec: 10,
    aoeRadius: 4.0,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xa5f3fc,
    accentHex: '#38bdf8',
  },
  glitch_cameraman: {
    name: 'Phân Thân Tốc Độ Ánh Sáng',
    description: 'Dịch chuyển tức thời chém bão tia Glitch cực nhanh trên toàn cụm quái.',
    effectType: 'blade_storm',
    maxLevelDamage: 6_800_000,
    cooldownSec: 9,
    aoeRadius: 4.8,
    primaryColor: 0x22d3ee,
    secondaryColor: 0xf43f5e,
    accentHex: '#22d3ee',
  },
  hunter_astro_mutant: {
    name: 'Trảm Sát Thiên Hà Astro',
    description: 'Phóng lưỡi dao năng lượng Astro đỏ rực càn quét mục tiêu máu cao.',
    effectType: 'void_exec',
    maxLevelDamage: 9_200_000,
    cooldownSec: 11,
    aoeRadius: 4.5,
    primaryColor: 0xf43f5e,
    secondaryColor: 0xfda4af,
    accentHex: '#f43f5e',
  },
  large_scientist_cameraman: {
    name: 'Phản Ứng Hóa Học Acid',
    description: 'Bắn bình phản ứng tạo vụ nổ acid làm tan chảy mọi lớp giáp.',
    effectType: 'electro_chain',
    maxLevelDamage: 4_600_000,
    cooldownSec: 11,
    aoeRadius: 4.8,
    slowFactor: 0.35,
    slowDuration: 2.5,
    primaryColor: 0x2dd4bf,
    secondaryColor: 0xa3e635,
    accentHex: '#2dd4bf',
  },

  // === Special / Functional Units ===
  quantum_cameraman: {
    name: 'Sụp Đổ Trường Lượng Tử',
    description: 'Nén không gian lượng tử làm chậm 65% toàn bộ bầy quái và nổ chớp xanh.',
    effectType: 'electro_chain',
    maxLevelDamage: 14_000_000,
    cooldownSec: 12,
    aoeRadius: 6.8,
    slowFactor: 0.65,
    slowDuration: 3.6,
    primaryColor: 0x22d3ee,
    secondaryColor: 0xe879f9,
    accentHex: '#22d3ee',
  },
  titan_warlord_clockman: {
    name: 'Lệnh Trừng Phạt Thời Không',
    description: 'Đóng băng 80% tốc độ kẻ địch trong vùng khổng lồ và giáng búa thời gian.',
    effectType: 'time_stop',
    maxLevelDamage: 24_000_000,
    cooldownSec: 13,
    aoeRadius: 7.4,
    slowFactor: 0.8,
    slowDuration: 4.2,
    primaryColor: 0xfbbf24,
    secondaryColor: 0xfef08a,
    accentHex: '#fbbf24',
  },
  chained_watchman_of_doom: {
    name: 'Án Tử Xiềng Xích Hắc Ám',
    description: 'Khai ấn xiềng xích trừng phạt giáng 45 Triệu sát thương kết liễu Boss tối thượng!',
    effectType: 'void_exec',
    maxLevelDamage: 45_000_000,
    cooldownSec: 14,
    aoeRadius: 5.0,
    primaryColor: 0xf43f5e,
    secondaryColor: 0xa855f7,
    accentHex: '#f43f5e',
  },
  santa_tv_man: {
    name: 'Cơn Mưa Quà Tặng Giáng Sinh',
    description: 'Thả hộp quà nổ phát sáng + tăng ngay +$450 tiền mặt xây trụ!',
    effectType: 'economy_surge',
    maxLevelDamage: 3_500_000,
    cooldownSec: 12,
    aoeRadius: 5.0,
    bonusCash: 450,
    primaryColor: 0xef4444,
    secondaryColor: 0xfacc15,
    accentHex: '#ef4444',
  },
  scientist_cameraman: {
    name: 'Đột Phá Tài Nguyên Khoa Học',
    description: 'Kích hoạt lò nghiên cứu bắn tia xanh và thu hồi +$220 tiền mặt.',
    effectType: 'economy_surge',
    maxLevelDamage: 950_000,
    cooldownSec: 11,
    aoeRadius: 3.6,
    bonusCash: 220,
    primaryColor: 0x34d399,
    secondaryColor: 0xfde047,
    accentHex: '#34d399',
  },
  scientist_cameraman_1337: {
    name: 'Thuật Toán Siêu Lợi Nhuận 1337',
    description: 'Bùng nổ plasma xanh lục gây sát thương lớn kèm +$380 tiền mặt tức thì.',
    effectType: 'economy_surge',
    maxLevelDamage: 4_500_000,
    cooldownSec: 12,
    aoeRadius: 4.8,
    bonusCash: 380,
    primaryColor: 0x10b981,
    secondaryColor: 0xfef08a,
    accentHex: '#10b981',
  },

  // === Tier S (Strongest — up to 50,000,000 Damage!) ===
  titan_speakerman: {
    name: 'Liên Hoàn Hỏa Tiễn Đỏ',
    description: 'Phóng cơn mưa tên lửa siêu thanh rực lửa quét sạch đội hình Skibidi.',
    effectType: 'barrage',
    maxLevelDamage: 14_000_000,
    cooldownSec: 12,
    aoeRadius: 5.8,
    primaryColor: 0xf43f5e,
    secondaryColor: 0xfb923c,
    accentHex: '#f43f5e',
  },
  titan_tvman: {
    name: 'Tam Màn Hình Hủy Diệt',
    description: 'Ba màn hình tím hội tụ chiếu tia tử thần làm chậm 60% và thiêu rụi chiến trường.',
    effectType: 'beam',
    maxLevelDamage: 20_000_000,
    cooldownSec: 13,
    aoeRadius: 6.2,
    slowFactor: 0.6,
    slowDuration: 3.2,
    primaryColor: 0xd946ef,
    secondaryColor: 0xf0abfc,
    accentHex: '#d946ef',
  },
  titan_clockman: {
    name: 'Đồng Hồ Hoàng Kim Ngưng Đọng',
    description: 'Gọi bánh răng thời gian khổng lồ đóng băng 75% tốc độ quái toàn vùng.',
    effectType: 'time_stop',
    maxLevelDamage: 16_000_000,
    cooldownSec: 13,
    aoeRadius: 6.6,
    slowFactor: 0.75,
    slowDuration: 3.8,
    primaryColor: 0xfbbf24,
    secondaryColor: 0xfffbeb,
    accentHex: '#fbbf24',
  },
  nuke_titan_tv_man: {
    name: 'Siêu Nổ Hạt Nhân Tận Thế',
    description: 'Kích nổ đầu đạn Nuke tối thượng lên tới 50 TRIỆU sát thương, thổi bay cả chiến trường!',
    effectType: 'nuke',
    maxLevelDamage: 50_000_000,
    cooldownSec: 15,
    aoeRadius: 8.6,
    slowFactor: 0.7,
    slowDuration: 3.5,
    primaryColor: 0xd946ef,
    secondaryColor: 0xfef08a,
    accentHex: '#e879f9',
  },
  upgraded_titan_cinemaman: {
    name: 'Siêu Chiếu Tím Rạp Hát Tối Thượng',
    description: 'Cộng hưởng 3 màn hình nâng cấp và đại bác loa tạo vụ nổ tím choáng ngợp.',
    effectType: 'nuke',
    maxLevelDamage: 32_000_000,
    cooldownSec: 14,
    aoeRadius: 7.0,
    slowFactor: 0.65,
    slowDuration: 3.4,
    primaryColor: 0xa855f7,
    secondaryColor: 0x38bdf8,
    accentHex: '#a855f7',
  },
  upgraded_titan_speakerman: {
    name: 'Bão Plasma Siêu Thanh Kép',
    description: 'Hai đại bác vai khai hỏa dồn dập hàng chục quả cầu plasma đỏ rực.',
    effectType: 'barrage',
    maxLevelDamage: 26_000_000,
    cooldownSec: 12,
    aoeRadius: 6.2,
    primaryColor: 0xf43f5e,
    secondaryColor: 0xfde047,
    accentHex: '#f43f5e',
  },
  upgraded_titan_cameraman: {
    name: 'Đại Pháo Railgun Thiên Thanh',
    description: 'Giáng cột tia Railgun từ quỹ đạo kết hợp búa năng lượng xanh dương khổng lồ.',
    effectType: 'beam',
    maxLevelDamage: 28_000_000,
    cooldownSec: 13,
    aoeRadius: 6.4,
    primaryColor: 0x3b82f6,
    secondaryColor: 0x22d3ee,
    accentHex: '#3b82f6',
  },
  titan_samurai_speakerwoman: {
    name: 'Bão Kiếm Sóng Âm Vô Ảnh',
    description: 'Vung song kiếm anh đào tạo vòng xoáy trảm kích xuyên phá toàn bộ mục tiêu.',
    effectType: 'blade_storm',
    maxLevelDamage: 24_000_000,
    cooldownSec: 11,
    aoeRadius: 6.4,
    primaryColor: 0xfb7185,
    secondaryColor: 0xfef08a,
    accentHex: '#fb7185',
  },
  executioner_speakerman: {
    name: 'Rìu Phán Quyết Huyết Sắc',
    description: 'Chém xuống nhát rìu năng lượng khổng lồ gây sát thương hủy diệt vùng rộng.',
    effectType: 'blade_storm',
    maxLevelDamage: 27_000_000,
    cooldownSec: 12,
    aoeRadius: 6.2,
    primaryColor: 0xef4444,
    secondaryColor: 0xf97316,
    accentHex: '#ef4444',
  },
  bombardiro_crocodilo: {
    name: 'Oanh Tạc Thảm Hủy Diệt Toàn Cầu',
    description: 'Gọi phi đội thả bom rải thảm liên hoàn trên đường tiến công của Skibidi.',
    effectType: 'orbital_carpet',
    maxLevelDamage: 40_000_000,
    cooldownSec: 14,
    aoeRadius: 7.8,
    primaryColor: 0x22c55e,
    secondaryColor: 0xfacc15,
    accentHex: '#22c55e',
  },
  titan_eggreaper: {
    name: 'Lưỡi Hái Phục Sinh Đoạt Mệnh',
    description: 'Quét lưỡi hái vàng rực gặt sạch linh hồn bầy quái và làm chậm 50%.',
    effectType: 'blade_storm',
    maxLevelDamage: 25_000_000,
    cooldownSec: 12,
    aoeRadius: 6.5,
    slowFactor: 0.5,
    slowDuration: 2.8,
    primaryColor: 0xfde047,
    secondaryColor: 0xc084fc,
    accentHex: '#fde047',
  },
  omega_reactor_overlord: {
    name: 'Quá Tải Lò Phản Ứng Omega',
    description: 'Giải phóng cột năng lượng nhiệt hạch 44 TRIỆU sát thương thiêu rụi mọi vật cản.',
    effectType: 'nuke',
    maxLevelDamage: 44_000_000,
    cooldownSec: 14,
    aoeRadius: 7.5,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xa855f7,
    accentHex: '#38bdf8',
  },
  jetpack_cameraman: {
    name: 'Không Kích Tên Lửa Phản Lực',
    description: 'Lượn không trung xả loạt tên lửa phản lực dội xuống đội hình địch.',
    effectType: 'barrage',
    maxLevelDamage: 6_500_000,
    cooldownSec: 10,
    aoeRadius: 4.8,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xf97316,
    accentHex: '#38bdf8',
  },
  corrupted_cameraman: {
    name: 'Hắc Ám Nuốt Chửng Hư Không',
    description: 'Triệu hồi hố đen tím xé toạc mục tiêu bằng năng lượng hắc hóa.',
    effectType: 'void_exec',
    maxLevelDamage: 9_800_000,
    cooldownSec: 11,
    aoeRadius: 4.8,
    primaryColor: 0xa855f7,
    secondaryColor: 0xf43f5e,
    accentHex: '#a855f7',
  },
  laser_cameraman_car: {
    name: 'Đại Pháo Thiết Giáp Laser Kép',
    description: 'Bắn luồng laser cao năng đốt cháy tuyến đường thẳng trước mặt.',
    effectType: 'beam',
    maxLevelDamage: 8_200_000,
    cooldownSec: 11,
    aoeRadius: 5.0,
    primaryColor: 0x22d3ee,
    secondaryColor: 0xffffff,
    accentHex: '#22d3ee',
  },

  // === Event / Versioned Units ===
  telanthric_titan: {
    name: 'Thiên Phạt Telanthric Vô Thượng',
    description: 'Quyền năng nhà phát triển giáng bão thiên thạch 50 TRIỆU sát thương hủy diệt tuyệt đối!',
    effectType: 'orbital_carpet',
    maxLevelDamage: 50_000_000,
    cooldownSec: 14,
    aoeRadius: 8.5,
    slowFactor: 0.7,
    slowDuration: 3.5,
    primaryColor: 0x10b981,
    secondaryColor: 0xfef08a,
    accentHex: '#10b981',
  },
  titan_speakerman_3: {
    name: 'Cơn Cuồng Phong Siêu Loa 3.0',
    description: 'Cộng hưởng lõi âm thanh 3.0 giải phóng liên hoàn sóng nổ đỏ rực.',
    effectType: 'barrage',
    maxLevelDamage: 30_000_000,
    cooldownSec: 12,
    aoeRadius: 6.8,
    primaryColor: 0xf43f5e,
    secondaryColor: 0xfef08a,
    accentHex: '#f43f5e',
  },
  upgraded_titan_clockman: {
    name: 'Ngưng Đọng Thời Không Vĩnh Cửu',
    description: 'Khóa đứng 85% tốc độ thời gian toàn vùng rộng 8m và nghiền nát bầy Skibidi.',
    effectType: 'time_stop',
    maxLevelDamage: 36_000_000,
    cooldownSec: 14,
    aoeRadius: 8.0,
    slowFactor: 0.85,
    slowDuration: 4.5,
    primaryColor: 0xfbbf24,
    secondaryColor: 0x38bdf8,
    accentHex: '#fbbf24',
  },

  // === St. Patrick's Day 2024 Event Units ===
  titan_clover_man: {
    name: 'Đại Nổ Lucky Block Cỏ 4 Lá',
    description: 'Thả Lucky Block khổng lồ làm chậm 80% bầy quái, thưởng +$500 tiền mặt & nổ lục bảo!',
    effectType: 'lucky_nova',
    maxLevelDamage: 38_000_000,
    cooldownSec: 13,
    aoeRadius: 7.4,
    slowFactor: 0.8,
    slowDuration: 4.5,
    bonusCash: 500,
    primaryColor: 0x22c55e,
    secondaryColor: 0xfacc15,
    accentHex: '#22c55e',
  },
  leprechaun_cameraman: {
    name: 'Cầu Vồng May Mắn Leprechaun',
    description: 'Chiếu chùm tia cầu vồng lục bảo xuyên thấu kèm +$260 tiền mặt chiến trường.',
    effectType: 'lucky_nova',
    maxLevelDamage: 11_000_000,
    cooldownSec: 11,
    aoeRadius: 5.5,
    bonusCash: 260,
    primaryColor: 0x4ade80,
    secondaryColor: 0xfde047,
    accentHex: '#4ade80',
  },
  pot_o_gold_cameraman: {
    name: 'Hũ Vàng Phán Quyết Chói Lòa',
    description: 'Giáng mưa đồng vàng năng lượng vào Boss đơn mục tiêu kèm thưởng +$300 tiền mặt.',
    effectType: 'void_exec',
    maxLevelDamage: 16_500_000,
    cooldownSec: 12,
    aoeRadius: 4.5,
    bonusCash: 300,
    primaryColor: 0xfacc15,
    secondaryColor: 0x22c55e,
    accentHex: '#facc15',
  },

  // === Secret Unit Skill ===
  so_hien_vien: {
    name: 'Tam Thần Điếu · Thái Cực Vô Địch',
    description:
      'Triệu hồi Tam Thần Điếu giáng 3 cột thánh quang và khai mở trận đồ Thái Cực Vô Địch gây 125 TRIỆU sát thương & làm chậm 85%!',
    effectType: 'tai_chi_supreme',
    maxLevelDamage: 125_000_000,
    cooldownSec: 12,
    aoeRadius: 9.2,
    slowFactor: 0.85,
    slowDuration: 4.2,
    primaryColor: 0xfde047,
    secondaryColor: 0x38bdf8,
    accentHex: '#fde047',
  },

  // === Divine Unit Skill ===
  truong_sinh_dieu_de: {
    name: 'Nhất Hoạ Khai Thiên · Thái Cực Vô Địch · Tam Huyền Chân Tổ',
    description:
      'Khai thiên lập địa bằng Nhất Hoạ, xoay Thái Cực Vô Địch và giáng Tam Huyền Chân Tổ gây 1,25 VẠN TỈ sát thương hủy diệt!',
    effectType: 'divine_trinity',
    maxLevelDamage: 12_500_000_000_000,
    cooldownSec: 12,
    aoeRadius: 11.5,
    slowFactor: 0.92,
    slowDuration: 5.0,
    primaryColor: 0xfde047,
    secondaryColor: 0x38bdf8,
    accentHex: '#38bdf8',
  },

  long_dieu_thien: {
    name: 'Long Hồn Đoạn Hải',
    description:
      'Thần thú Bạch Long gầm vang lao xuống xẻ đôi biển trời bằng hàng loạt trảm kích hải triều bạc lam, gây sát thương hủy diệt lên tới 1,25 TRIỆU TỈ và áp chế làm chậm 95%!',
    effectType: 'white_dragon_sea_cleave',
    maxLevelDamage: 1_250_000_000_000_000,
    cooldownSec: 12,
    aoeRadius: 13.5,
    slowFactor: 0.95,
    slowDuration: 5.5,
    primaryColor: 0xe0f2fe,
    secondaryColor: 0x0ea5e9,
    accentHex: '#7dd3fc',
  },

  // === Super Divine Unit Skill ===
  so_tan: {
    name: 'Sở Tân Điếu · Tứ Thánh · Đóng Băng Thời Gian',
    description:
      'Từ sâu thẳm vũ trụ lao xuống Cần Câu Vàng Thiên Mệnh Chi Lực, triệu hồi Tứ Thánh hộ pháp và Đóng Băng Thời Gian toàn chiến trường với sát thương lên tới 7e45!',
    effectType: 'so_tan_cosmic_rod',
    maxLevelDamage: 7e45,
    cooldownSec: 11,
    aoeRadius: 14.5,
    slowFactor: 1.0,
    slowDuration: 6.0,
    primaryColor: 0xfacc15,
    secondaryColor: 0xa855f7,
    accentHex: '#fbbf24',
  },

  // === Booster Exclusive Unit Skill ===
  dj_tv_man: {
    name: 'Neon Bass Drop · Sân Khấu Tối Thượng',
    description:
      'Kích hoạt xung Bass Neon tím rực làm chậm Skibidi 35% trong tầm và khuếch đại nhiệt huyết sân khấu (+$75 tiền mặt).',
    effectType: 'dj_bass_drop',
    maxLevelDamage: 0,
    cooldownSec: 12,
    aoeRadius: 8.5,
    slowFactor: 0.35,
    slowDuration: 3.0,
    bonusCash: 75,
    primaryColor: 0xd946ef,
    secondaryColor: 0x38bdf8,
    accentHex: '#e879f9',
  },

  titan_fanman: {
    name: 'Lốc Xoáy Khổng Lồ',
    description:
      'Triệu hồi siêu lốc xoáy lục lam – cam khổng lồ càn quét diện rộng, gây 75 TRIỆU sát thương và đẩy lùi hàng loạt Nhà Vệ Sinh ra xa!',
    effectType: 'fan_giant_tornado',
    maxLevelDamage: 75_000_000,
    cooldownSec: 11,
    aoeRadius: 11.5,
    knockbackDistance: 4.5,
    slowFactor: 0.75,
    slowDuration: 4.0,
    primaryColor: 0x22d3ee,
    secondaryColor: 0xf97316,
    accentHex: '#22d3ee',
  },

  glitch_converter: {
    name: 'Lỗi Hóa Hàng Loạt',
    description:
      'Bán kính 40m: Chuyển đổi 60% kẻ địch thường vào Không Gian Lỗi Thần (giết ngay lập tức + Nhiễu loạn thời gian chậm 55%–75% 12s) và làm chậm 50%. Nếu chuyển đổi ≥3 kẻ địch -> +$100!',
    effectType: 'glitch_mass_convert',
    maxLevelDamage: 5_000_000,
    cooldownSec: 12,
    aoeRadius: 40,
    slowFactor: 0.5,
    slowDuration: 6.0,
    primaryColor: 0xd946ef,
    secondaryColor: 0x22d3ee,
    accentHex: '#e879f9',
  },

  santa_tv_man_error: {
    name: 'Triệu hồi Santa',
    description:
      'Triệu hồi Hiện Thân Santa Hỗn Mang từ chiều không gian Error giáng đòn hủy diệt gây 35,000,000 sát thương diện rộng và làm chậm 80% bầy Toilet!',
    effectType: 'santa_summon_inferno',
    maxLevelDamage: 35_000_000,
    fixedDamage: 35_000_000,
    cooldownSec: 50,
    aoeRadius: 18,
    slowFactor: 0.8,
    slowDuration: 5.0,
    primaryColor: 0xff2a55,
    secondaryColor: 0xfacc15,
    accentHex: '#ff2a55',
  },

  // === Christmas Event Unit Skills (15 Units) ===
  jolly_cameraman: {
    name: 'Pháo Bông Tuyết Vui Nhộn',
    description: 'Ném chùm pháo hoa Giáng sinh nổ diện rộng dọn quái đầu game.',
    effectType: 'gift_bomb',
    maxLevelDamage: 45_000,
    cooldownSec: 10,
    aoeRadius: 4.5,
    primaryColor: 0xef4444,
    secondaryColor: 0xfacc15,
    accentHex: '#ef4444',
  },
  festive_speakerman: {
    name: 'Hợp Xướng Chuông Vàng',
    description: 'Phát sóng âm chuông ngân vang lan tỏa dọn sạch bầy quái đông.',
    effectType: 'electro_chain',
    maxLevelDamage: 140_000,
    cooldownSec: 10,
    aoeRadius: 6.0,
    primaryColor: 0x22c55e,
    secondaryColor: 0xfef08a,
    accentHex: '#22c55e',
  },
  snowboard_cameraman: {
    name: 'Cú Trượt Bão Tuyết',
    description: 'Tạo lốc tuyết xoáy gây sát thương AoE và làm chậm 50% mục tiêu.',
    effectType: 'blizzard',
    maxLevelDamage: 280_000,
    cooldownSec: 12,
    aoeRadius: 6.2,
    slowFactor: 0.5,
    slowDuration: 3.5,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xe0f2fe,
    accentHex: '#38bdf8',
  },
  snowglobe_tv_man: {
    name: 'Cầu Tuyết Vĩnh Cửu',
    description: 'Triệu hồi quả cầu tuyết pha lê khổng lồ nổ AoE và làm chậm 60%.',
    effectType: 'blizzard',
    maxLevelDamage: 520_000,
    cooldownSec: 11,
    aoeRadius: 7.0,
    slowFactor: 0.6,
    slowDuration: 4.0,
    primaryColor: 0x67e8f9,
    secondaryColor: 0xffffff,
    accentHex: '#67e8f9',
  },
  titan_yeti_tv_man: {
    name: 'Blizzard',
    description:
      'Tạo bão tuyết 20 giây gây sát thương liên tục diện rộng, đóng băng quái thường, làm chậm Boss 75% và tăng +25% sát thương mục tiêu phải chịu!',
    effectType: 'blizzard',
    maxLevelDamage: 3_500_000,
    cooldownSec: 200,
    aoeRadius: 11.5,
    slowFactor: 0.75,
    slowDuration: 20,
    durationSec: 20,
    freezeNonBossSec: 20,
    bossSlowFactor: 0.75,
    vulnerabilityBonus: 0.25,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xf0f9ff,
    accentHex: '#7dd3fc',
  },
  coal_cameraman: {
    name: 'Mưa Than Đá Cháy Bỏng',
    description: 'Nã loạt than đá nóng rực xuyên giáp tầm xa 45m.',
    effectType: 'barrage',
    maxLevelDamage: 480_000,
    cooldownSec: 12,
    aoeRadius: 4.5,
    primaryColor: 0xf97316,
    secondaryColor: 0xfef08a,
    accentHex: '#f97316',
  },
  krampus_cameraman: {
    name: 'Xiềng Xích Krampus Đêm Đông',
    description: 'Quất xích quỷ băng lửa diện rộng làm chậm và thiêu đốt kẻ địch.',
    effectType: 'void_exec',
    maxLevelDamage: 650_000,
    cooldownSec: 12,
    aoeRadius: 7.2,
    slowFactor: 0.45,
    slowDuration: 3.0,
    primaryColor: 0xe11d48,
    secondaryColor: 0x38bdf8,
    accentHex: '#f43f5e',
  },
  titan_krampus: {
    name: 'Phán Quyết Đêm Krampus',
    description: 'Vung chùy Krampus tạo vụ nổ Splash cực đại 630K+ và làm chậm toàn vùng!',
    effectType: 'nuke',
    maxLevelDamage: 6_300_000,
    cooldownSec: 14,
    aoeRadius: 9.5,
    slowFactor: 0.7,
    slowDuration: 4.5,
    primaryColor: 0xe879f9,
    secondaryColor: 0xf43f5e,
    accentHex: '#e879f9',
  },
  hot_cocoa_speakerwoman: {
    name: 'Tiệc Cacao Ấm Áp',
    description: 'Pha chế cacao đặc biệt nhận ngay +$320 tiền mặt xây dựng đội hình!',
    effectType: 'economy_surge',
    maxLevelDamage: 0,
    cooldownSec: 10,
    aoeRadius: 4.0,
    bonusCash: 320,
    primaryColor: 0xd97706,
    secondaryColor: 0xfef3c7,
    accentHex: '#f59e0b',
  },
  christmas_lights_speakerman: {
    name: 'Bùng Nổ Đèn LED Noel',
    description: 'Kích hoạt hàng trăm bóng đèn Giáng sinh nổ lan rộng rực rỡ.',
    effectType: 'electro_chain',
    maxLevelDamage: 185_000,
    cooldownSec: 11,
    aoeRadius: 6.0,
    primaryColor: 0xfacc15,
    secondaryColor: 0xef4444,
    accentHex: '#facc15',
  },
  wreath_camerawoman: {
    name: 'Nguyệt Quế Xuyên Tuyến',
    description: 'Phóng vòng nguyệt quế năng lượng quét sạch toàn bộ làn đường.',
    effectType: 'frost_line',
    maxLevelDamage: 420_000,
    cooldownSec: 11,
    aoeRadius: 6.5,
    primaryColor: 0x4ade80,
    secondaryColor: 0xef4444,
    accentHex: '#4ade80',
  },
  nutcracker_cameraman: {
    name: 'Cú Kẹp Hạt Dẻ Chí Mạng',
    description: 'Tung đòn xuyên phá đơn mục tiêu sát thương khủng khiếp vào Boss.',
    effectType: 'void_exec',
    maxLevelDamage: 1_250_000,
    cooldownSec: 11,
    aoeRadius: 3.5,
    primaryColor: 0xef4444,
    secondaryColor: 0xfde047,
    accentHex: '#f87171',
  },
  titan_clockmaker: {
    name: 'Chrono Overwind',
    description: 'Làm chậm kẻ địch 50% trong 8 giây và tăng tốc triệu hồi lính đồng hồ tuần tra!',
    effectType: 'chrono_overwind',
    maxLevelDamage: 2_200_000,
    cooldownSec: 18,
    aoeRadius: 9.0,
    slowFactor: 0.5,
    slowDuration: 8.0,
    durationSec: 8.0,
    spawnerBoostSec: 8.0,
    primaryColor: 0xfbbf24,
    secondaryColor: 0x38bdf8,
    accentHex: '#fbbf24',
  },
  titan_santa_tv_man: {
    name: 'Mưa Quà Siêu Cấp Santa',
    description: 'Rải hộp quà khổng lồ gây sát thương AoE + tặng +$600 tiền mặt!',
    effectType: 'gift_bomb',
    maxLevelDamage: 1_650_000,
    cooldownSec: 12,
    aoeRadius: 8.0,
    bonusCash: 600,
    primaryColor: 0xef4444,
    secondaryColor: 0x22c55e,
    accentHex: '#ef4444',
  },
  northern_titan_clockman: {
    name: 'Băng Ngưng Bắc Cực',
    description: 'Đóng băng thời gian vùng cực bắc, gây sát thương Splash và làm chậm 70%!',
    effectType: 'time_stop',
    maxLevelDamage: 2_400_000,
    cooldownSec: 13,
    aoeRadius: 8.5,
    slowFactor: 0.7,
    slowDuration: 4.5,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xfbbf24,
    accentHex: '#60a5fa',
  },

  // === Nightmare Event Unit Skills (15 Units) ===
  nightmare_cameraman: {
    name: 'Tia Bóng Đêm',
    description: 'Phóng luồng năng lượng tím đen nổ diện rộng.',
    effectType: 'beam',
    maxLevelDamage: 240_000,
    cooldownSec: 9,
    aoeRadius: 4.2,
    primaryColor: 0xa855f7,
    secondaryColor: 0x3b0764,
    accentHex: '#c084fc',
  },
  phantom_speakerman: {
    name: 'Tiếng Hú Oán Hồn',
    description: 'Sóng âm Ác Mộng làm chậm mạnh 50% cả vùng rộng.',
    effectType: 'time_stop',
    maxLevelDamage: 520_000,
    cooldownSec: 12,
    aoeRadius: 6.5,
    slowFactor: 0.5,
    slowDuration: 3.5,
    primaryColor: 0x9333ea,
    secondaryColor: 0xf43f5e,
    accentHex: '#a855f7',
  },
  reaper_cameraman: {
    name: 'Trảm Hồn Lưỡi Hái',
    description: 'Vung lưỡi hái quét sạch toàn bộ Skibidi trên một đường thẳng.',
    effectType: 'blade_storm',
    maxLevelDamage: 1_800_000,
    cooldownSec: 11,
    aoeRadius: 6.8,
    primaryColor: 0xf43f5e,
    secondaryColor: 0x1e1b4b,
    accentHex: '#fb7185',
  },
  dread_tv_man: {
    name: 'Ánh Nhìn Kinh Hoàng',
    description: 'Giải phóng sóng đỏ tử thần thiêu cháy và làm chậm 60%.',
    effectType: 'nuke',
    maxLevelDamage: 4_500_000,
    cooldownSec: 14,
    aoeRadius: 8.5,
    slowFactor: 0.6,
    slowDuration: 3.8,
    primaryColor: 0xe11d48,
    secondaryColor: 0x7e22ce,
    accentHex: '#f43f5e',
  },
  titan_nightmare_tv_man: {
    name: 'Eclipse Nova',
    description: 'Vụ nổ Nhật Thực Ác Mộng giáng 12,000,000 sát thương diện rộng toàn vùng!',
    effectType: 'nightmare_eclipse_nova',
    maxLevelDamage: 12_000_000,
    fixedDamage: 12_000_000,
    cooldownSec: 90,
    aoeRadius: 15.0,
    slowFactor: 0.65,
    slowDuration: 4.5,
    primaryColor: 0xc026d3,
    secondaryColor: 0xf43f5e,
    accentHex: '#e879f9',
  },
  void_stalker_cameraman: {
    name: 'Mưa Đạn Hư Không',
    description: 'Xả loạt tia bóng tối tầm xa nổ lan cực nhanh.',
    effectType: 'barrage',
    maxLevelDamage: 2_600_000,
    cooldownSec: 12,
    aoeRadius: 7.0,
    primaryColor: 0x7c3aed,
    secondaryColor: 0xe879f9,
    accentHex: '#a78bfa',
  },
  blood_moon_speakerwoman: {
    name: 'Huyết Nguyệt Vọng Âm',
    description: 'Bùng nổ âm hưởng máu đẩy lùi và làm chậm 55% toàn vùng.',
    effectType: 'void_exec',
    maxLevelDamage: 8_500_000,
    cooldownSec: 16,
    aoeRadius: 10.5,
    knockbackDistance: 3.2,
    slowFactor: 0.55,
    slowDuration: 3.6,
    primaryColor: 0xff2a55,
    secondaryColor: 0x581c87,
    accentHex: '#fb7185',
  },
  titan_abyss_overlord: {
    name: 'Hố Đen Vực Thẳm',
    description: 'Mở ra Hố Đen nuốt chửng mọi Skibidi và đóng băng nhẹ vùng tâm!',
    effectType: 'abyss_black_hole',
    maxLevelDamage: 24_000_000,
    cooldownSec: 28,
    aoeRadius: 14.5,
    freezeNonBossSec: 3.0,
    bossSlowFactor: 0.5,
    slowFactor: 0.7,
    slowDuration: 4.5,
    primaryColor: 0x9333ea,
    secondaryColor: 0x090410,
    accentHex: '#d946ef',
  },
  soul_lantern_cameraman: {
    name: 'Thu Hoạch Linh Hồn',
    description: 'Rút năng lượng từ cõi Ác Mộng tặng ngay +$600 tiền mặt!',
    effectType: 'economy_surge',
    maxLevelDamage: 120_000,
    cooldownSec: 18,
    aoeRadius: 5.0,
    bonusCash: 600,
    primaryColor: 0xc084fc,
    secondaryColor: 0xfacc15,
    accentHex: '#d8b4fe',
  },
  curse_bell_speakerman: {
    name: 'Hồi Chuông Lời Nguyền',
    description: 'Đổ chuông ma làm chậm 60% và gây sát thương nguyền rủa.',
    effectType: 'electro_chain',
    maxLevelDamage: 680_000,
    cooldownSec: 13,
    aoeRadius: 7.5,
    slowFactor: 0.6,
    slowDuration: 3.8,
    primaryColor: 0xf43f5e,
    secondaryColor: 0xfacc15,
    accentHex: '#fbbf24',
  },
  shadow_blade_camerawoman: {
    name: 'Vũ Điệu Song Kiếm Bóng Đêm',
    description: 'Chém bão kiếm tím đen càn quét toàn bộ tuyến đường.',
    effectType: 'blade_storm',
    maxLevelDamage: 2_200_000,
    cooldownSec: 11,
    aoeRadius: 7.6,
    primaryColor: 0xec4899,
    secondaryColor: 0x9333ea,
    accentHex: '#f472b6',
  },
  hollow_knight_tv_man: {
    name: 'Đại Kiếm Xuyên Hư Không',
    description: 'Giáng đòn kiếm trọng lực hủy diệt Boss và giáp dày.',
    effectType: 'orbital_carpet',
    maxLevelDamage: 6_400_000,
    cooldownSec: 14,
    aoeRadius: 6.5,
    primaryColor: 0x8b5cf6,
    secondaryColor: 0x38bdf8,
    accentHex: '#a78bfa',
  },
  titan_shadow_clockman: {
    name: 'Chrono Eclipse',
    description: 'Ngưng đọng thời gian bóng đêm, tăng tốc triệu hồi và làm chậm 80%!',
    effectType: 'shadow_chrono_eclipse',
    maxLevelDamage: 10_500_000,
    cooldownSec: 20,
    aoeRadius: 12.5,
    freezeNonBossSec: 4.0,
    bossSlowFactor: 0.6,
    spawnerBoostSec: 8,
    primaryColor: 0xfacc15,
    secondaryColor: 0x7e22ce,
    accentHex: '#fbbf24',
  },
  titan_blood_eclipse: {
    name: 'Blood Eclipse Beam',
    description: 'Tia Nhật Thực Huyết Nguyệt quét nát chiến trường với 18,000,000 ST!',
    effectType: 'blood_eclipse_beam',
    maxLevelDamage: 18_000_000,
    fixedDamage: 18_000_000,
    cooldownSec: 24,
    aoeRadius: 13.5,
    slowFactor: 0.6,
    slowDuration: 4.0,
    primaryColor: 0xff2a55,
    secondaryColor: 0x4c0519,
    accentHex: '#ff2a55',
  },
  nightmare_sovereign_titan: {
    name: 'Domain Slash',
    description: 'Nhát chém Lãnh Địa Đế Vương Ác Mộng giáng 28,000,000 sát thương tuyệt đối!',
    effectType: 'sovereign_domain_slash',
    maxLevelDamage: 28_000_000,
    fixedDamage: 28_000_000,
    cooldownSec: 30,
    aoeRadius: 16.0,
    freezeNonBossSec: 3.5,
    bossSlowFactor: 0.55,
    primaryColor: 0xe879f9,
    secondaryColor: 0xff2a55,
    accentHex: '#f43f5e',
  },

  // === Minecraft Event Unit Skills ===
  mc_steve_cameraman: {
    name: 'Diamond Sword Slash',
    description: 'Chém sóng năng lượng từ kiếm Kim Cương gây sát thương chuẩn xác.',
    effectType: 'blade_storm',
    maxLevelDamage: 45_000,
    cooldownSec: 10,
    aoeRadius: 3.5,
    primaryColor: 0x38bdf8,
    secondaryColor: 0x22c55e,
    accentHex: '#22c55e',
  },
  mc_skeleton_sniper: {
    name: 'Power V Volley',
    description: 'Bắn chùm tên ma thuật xuyên giáp dọc mục tiêu.',
    effectType: 'beam',
    maxLevelDamage: 120_000,
    cooldownSec: 11,
    aoeRadius: 3.2,
    primaryColor: 0xe2e8f0,
    secondaryColor: 0x94a3b8,
    accentHex: '#cbd5e1',
  },
  mc_creeper_speakerman: {
    name: 'Charged TNT Blast',
    description: 'Kích nổ khối TNT siêu nạp làm choáng và đẩy lùi bầy quái.',
    effectType: 'nuke',
    maxLevelDamage: 320_000,
    cooldownSec: 12,
    aoeRadius: 5.5,
    knockbackDistance: 3.2,
    primaryColor: 0x4ade80,
    secondaryColor: 0xef4444,
    accentHex: '#4ade80',
  },
  mc_blaze_speaker: {
    name: 'Nether Blaze Storm',
    description: 'Mưa cầu lửa từ địa ngục thiêu đốt toàn bộ kẻ địch trong vùng.',
    effectType: 'barrage',
    maxLevelDamage: 680_000,
    cooldownSec: 12,
    aoeRadius: 5.0,
    primaryColor: 0xf97316,
    secondaryColor: 0xfacc15,
    accentHex: '#f59e0b',
  },
  mc_enderman_tv_man: {
    name: 'Ender Rift Stare',
    description: 'Mở khe nứt The End làm chậm 60% và kéo quái vào vùng sát thương.',
    effectType: 'time_stop',
    maxLevelDamage: 1_900_000,
    cooldownSec: 13,
    aoeRadius: 6.2,
    slowFactor: 0.6,
    slowDuration: 3.5,
    primaryColor: 0xc084fc,
    secondaryColor: 0x581c87,
    accentHex: '#a855f7',
  },
  mc_iron_golem_titan: {
    name: 'Seismic Village Slam',
    description: 'Giáng hai nắm đấm sắt gây chấn động diện rộng và đẩy lùi 5m.',
    effectType: 'blade_storm',
    maxLevelDamage: 6_500_000,
    cooldownSec: 14,
    aoeRadius: 7.4,
    knockbackDistance: 5.0,
    slowFactor: 0.45,
    slowDuration: 3.0,
    primaryColor: 0xe2e8f0,
    secondaryColor: 0x4ade80,
    accentHex: '#cbd5e1',
  },
  mc_wither_tv_titan: {
    name: 'Wither Skull Barrage',
    description: 'Triệu hồi hố đen Wither và mưa đầu lâu nổ liên hoàn.',
    effectType: 'abyss_black_hole',
    maxLevelDamage: 18_500_000,
    cooldownSec: 16,
    aoeRadius: 9.0,
    slowFactor: 0.55,
    slowDuration: 3.8,
    primaryColor: 0x818cf8,
    secondaryColor: 0x1e293b,
    accentHex: '#818cf8',
  },
  mc_herobrine_overlord: {
    name: 'Herobrine Lightning Domain',
    description: 'Bão sét lỗi trắng rực xé toạc bầu trời, đóng băng & xóa sổ kẻ địch!',
    effectType: 'electro_chain',
    maxLevelDamage: 48_000_000,
    cooldownSec: 18,
    aoeRadius: 12.0,
    freezeNonBossSec: 3.0,
    bossSlowFactor: 0.55,
    primaryColor: 0x22d3ee,
    secondaryColor: 0xffffff,
    accentHex: '#22d3ee',
  },
};

export const SO_TAN_FORM2_KILLS_REQUIRED = 50;
export const SO_TAN_FORM2_BONUS_PCT = 7000;
export const SO_TAN_FORM2_MULTIPLIER = 1 + SO_TAN_FORM2_BONUS_PCT / 100; // 71x (+7000%)

export const UNIT_EXTRA_SKILLS: Partial<Record<UnitId, UnitSkillVariant[]>> = {
  so_tan: [
    {
      id: 'so_tan_cuu_ngu',
      name: 'Cửu Ngũ Chí Tôn Điếu',
      description:
        'Khai mở 9 Vòng Long Đế Chí Tôn & 5 Thần Trụ Thiên Mệnh, giáng Cần Câu Hoàng Kim xoay chuyển càn khôn!',
      effectType: 'so_tan_cuu_ngu',
      damageScale: 1.15,
      cooldownSec: 9.5,
      aoeRadius: 15.5,
      slowFactor: 0.88,
      slowDuration: 4.5,
      requiresForm2: false,
      primaryColor: 0xfde047,
      secondaryColor: 0xf97316,
      accentHex: '#facc15',
    },
    {
      id: 'so_tan_tuong_van',
      name: 'Tường Vân Thập Bát Điếu',
      description:
        'Kết tụ Thất Sắc Tường Vân trên bầu trời, trút xuống 18 Cần Câu Vàng Thiên Mệnh liên hoàn hủy diệt bầy Toilet!',
      effectType: 'so_tan_tuong_van',
      damageScale: 1.25,
      cooldownSec: 10,
      aoeRadius: 16.0,
      slowFactor: 0.9,
      slowDuration: 4.8,
      requiresForm2: false,
      primaryColor: 0xfef08a,
      secondaryColor: 0xec4899,
      accentHex: '#f472b6',
    },
    {
      id: 'so_tan_form2_dragon',
      name: 'Thanh Long Huyền Vũ · Phá Thiên Điếu',
      description:
        '[Form 2] Triệu hồi Thanh Long & Huyền Vũ sau lưng xuất kích, xoáy lôi đình ngọc bích xuyên phá toàn chiến trường!',
      effectType: 'so_tan_form2_dragon',
      damageScale: 1.45,
      cooldownSec: 8.5,
      aoeRadius: 16.5,
      slowFactor: 0.96,
      slowDuration: 5.5,
      requiresForm2: true,
      primaryColor: 0x38bdf8,
      secondaryColor: 0x4ade80,
      accentHex: '#22d3ee',
    },
    {
      id: 'so_tan_form2_phoenix_tiger',
      name: 'Chu Tước Bạch Hổ · Phần Hoang Trảm',
      description:
        '[Form 2] Đôi cánh Chu Tước rực cháy cùng Bạch Hổ bạch kim tung trảm kích chữ thập xé toạc không gian!',
      effectType: 'so_tan_form2_phoenix_tiger',
      damageScale: 1.6,
      cooldownSec: 8.5,
      aoeRadius: 17.0,
      slowFactor: 0.95,
      slowDuration: 5.5,
      requiresForm2: true,
      primaryColor: 0xfb7185,
      secondaryColor: 0xf8fafc,
      accentHex: '#fb7185',
    },
    {
      id: 'so_tan_form2_supreme',
      name: 'Thái Cổ Tứ Thánh · Vạn Pháp Quy Nhất',
      description:
        '[Form 2] Tuyệt kỹ tối thượng: Cửu Ngũ Long Hoàn + 18 Cần Câu Tường Vân + Tứ Thánh Thú + Đóng Băng Thời Gian toàn map!',
      effectType: 'so_tan_form2_supreme',
      damageScale: 1.9,
      cooldownSec: 11.5,
      aoeRadius: 19.0,
      slowFactor: 1.0,
      slowDuration: 6.5,
      requiresForm2: true,
      primaryColor: 0xfde047,
      secondaryColor: 0xc084fc,
      accentHex: '#e879f9',
    },
  ],
  titan_fanman: [
    {
      id: 'titan_fanman_chain_tornado',
      name: 'Lốc Xoáy Liên Hoàn',
      description:
        'Kích hoạt 5 cơn lốc xoáy liên hoàn càn quét toàn tuyến, gây 100 TRIỆU sát thương hủy diệt và thổi bay Skibidi lùi sâu!',
      effectType: 'fan_chain_tornado',
      damageScale: 100_000_000 / 75_000_000,
      cooldownSec: 14,
      aoeRadius: 13.5,
      knockbackDistance: 6.0,
      slowFactor: 0.85,
      slowDuration: 5.0,
      requiresForm2: false,
      primaryColor: 0x38bdf8,
      secondaryColor: 0xf97316,
      accentHex: '#fb923c',
    },
  ],
  glitch_converter: [
    {
      id: 'glitch_converter_time_freeze',
      name: 'Đóng Băng Thời Gian',
      description:
        'Bán kính 35m: Đóng băng hoàn toàn kẻ địch (không boss) & tăng +20% sát thương nhận. Sau khi hết đóng băng làm chậm tiếp 30% thêm 2s!',
      effectType: 'glitch_time_freeze',
      damageScale: 0.4,
      cooldownSec: 15,
      aoeRadius: 35,
      freezeNonBossSec: 5.0,
      vulnerabilityBonus: 0.2,
      durationSec: 5.0,
      slowFactor: 0.3,
      slowDuration: 2.0,
      requiresForm2: false,
      primaryColor: 0x22d3ee,
      secondaryColor: 0x818cf8,
      accentHex: '#22d3ee',
    },
    {
      id: 'glitch_converter_ultimate_feedback',
      name: 'Phản Hồi Lỗi Tối Thượng',
      description:
        'Bán kính 45m: Gây 15,000 sát thương nổ, chuyển đổi ngay 2 kẻ địch (không boss) vào Không Gian Lỗi Thần. +$150/kẻ địch (tối đa $600), +$300 nếu diệt Boss!',
      effectType: 'glitch_ultimate_feedback',
      damageScale: 15_000 / 5_000_000,
      fixedDamage: 15_000,
      cooldownSec: 18,
      aoeRadius: 45,
      slowFactor: 0.55,
      slowDuration: 4.0,
      requiresForm2: false,
      primaryColor: 0xf43f5e,
      secondaryColor: 0xd946ef,
      accentHex: '#f43f5e',
    },
  ],
  santa_tv_man_error: [
    {
      id: 'santa_tv_man_error_sky_rip',
      name: 'Xé rách không gian',
      description:
        'Bầu trời bị chém rách, giáng xuống 1 đòn địa ngục vào Toilet gây 5,000,000 sát thương!',
      effectType: 'santa_dimensional_slash',
      damageScale: 5_000_000 / 35_000_000,
      fixedDamage: 5_000_000,
      cooldownSec: 15,
      aoeRadius: 14,
      slowFactor: 0.65,
      slowDuration: 3.5,
      requiresForm2: false,
      primaryColor: 0xdc2626,
      secondaryColor: 0x38bdf8,
      accentHex: '#f43f5e',
    },
  ],
};

export function getUnitAllSkills(unitId: UnitId): UnitSkillVariant[] {
  const base = UNIT_SKILLS[unitId];
  if (!base) return [];
  const primary: UnitSkillVariant = {
    id: `${unitId}_primary`,
    name: base.name,
    description: base.description,
    effectType: base.effectType,
    damageScale: 1.0,
    fixedDamage: base.fixedDamage,
    cooldownSec: base.cooldownSec,
    aoeRadius: base.aoeRadius,
    slowFactor: base.slowFactor,
    slowDuration: base.slowDuration,
    freezeNonBossSec: base.freezeNonBossSec,
    bossSlowFactor: base.bossSlowFactor,
    vulnerabilityBonus: base.vulnerabilityBonus,
    durationSec: base.durationSec,
    spawnerBoostSec: base.spawnerBoostSec,
    bonusCash: base.bonusCash,
    knockbackDistance: base.knockbackDistance,
    requiresForm2: false,
    primaryColor: base.primaryColor,
    secondaryColor: base.secondaryColor,
    accentHex: base.accentHex,
  };
  const extras = UNIT_EXTRA_SKILLS[unitId] ?? [];
  return [primary, ...extras];
}

export function getUnitSkillDamageAtLevel(
  unitId: UnitId,
  level: number,
  customMaxCap = MAX_UNIT_LEVEL,
): number {
  const skill = UNIT_SKILLS[unitId] || UNIT_SKILLS.cameraman_basic;
  const unitMax = getUnitMaxLevel(unitId);
  const effectiveMax = Math.max(MAX_UNIT_LEVEL, unitMax, customMaxCap);
  const clamped = Math.max(1, Math.min(effectiveMax, Math.floor(level)));
  if (unitId === 'so_tan') {
    if (clamped === 500) return 7e45;
    if (clamped > 500) return 7e45 * (1 + (clamped - 500) * 0.05);
    return 7e43 * Math.pow(100, (clamped - 1) / 499);
  }
  const factors = [0.1, 0.24, 0.44, 0.7, 1.0];
  const factor = clamped <= 5 ? factors[clamped - 1] : 1.0 + (clamped - 5) * 0.2;
  return Math.round(skill.maxLevelDamage * factor);
}

export function formatCompactDamage(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (value >= 1e17) {
    return value.toExponential(2).replace(/(?:\.?0+)?e\+/, 'e');
  }
  if (value >= 1_000_000_000_000_000) {
    const tt = value / 1_000_000_000_000_000;
    const rounded = Number(tt.toFixed(2));
    const txt = Number.isInteger(rounded)
      ? String(Math.round(rounded))
      : String(rounded).replace('.', ',');
    return `${txt} Triệu Tỉ`;
  }
  if (value >= 10_000_000_000_000) {
    const vt = value / 10_000_000_000_000;
    const rounded = Number(vt.toFixed(2));
    const txt = Number.isInteger(rounded)
      ? String(Math.round(rounded))
      : String(rounded).replace('.', ',');
    return `${txt} Vạn Tỉ`;
  }
  if (value >= 1_000_000_000) {
    const t = value / 1_000_000_000;
    const rounded = Number(t.toFixed(1));
    const txt = Number.isInteger(rounded)
      ? Math.round(rounded).toLocaleString('vi-VN')
      : String(rounded).replace('.', ',');
    return `${txt} Tỉ`;
  }
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    const rounded1 = Number(m.toFixed(1));
    return `${Number.isInteger(rounded1) ? Math.round(rounded1) : rounded1} Triệu`;
  }
  if (value >= 1_000) {
    const k = value / 1_000;
    const rounded1 = Number(k.toFixed(1));
    return `${Number.isInteger(rounded1) ? Math.round(rounded1) : rounded1}K`;
  }
  return value.toLocaleString('vi-VN');
}

export function getUnitStatsAtLevel(unitId: UnitId, level: number, customMaxCap = MAX_UNIT_LEVEL) {
  const def = UNITS[unitId] || UNITS.cameraman_basic;
  const unitMax = getUnitMaxLevel(unitId);
  const effectiveMax = Math.max(MAX_UNIT_LEVEL, unitMax, customMaxCap);
  const clamped = Math.max(1, Math.min(effectiveMax, Math.floor(level)));
  const progress = unitMax > 1 ? Math.min(1, (clamped - 1) / (unitMax - 1)) : 1;

  const dmgMultiplier = 1 + (clamped - 1) * 0.55 + (clamped >= 5 ? 0.35 : 0);
  const rangeBonus = unitMax > MAX_UNIT_LEVEL ? progress * 10.0 : Math.min(8, (clamped - 1) * 0.95);
  const rateMultiplier = unitMax > MAX_UNIT_LEVEL ? 1 + progress * 1.0 : 1 + Math.min(5, (clamped - 1) * 0.14);

  const computedDamage =
    unitId === 'so_tan'
      ? clamped === 500
        ? 7e25
        : clamped > 500
          ? 7e25 * (1 + (clamped - 500) * 0.05)
          : 7e23 * Math.pow(100, (clamped - 1) / 499)
      : unitId === 'so_hien_vien' && clamped === 5
        ? 125_000_000
        : unitId === 'truong_sinh_dieu_de' && clamped === 5
          ? 50_000_000_000
          : unitId === 'long_dieu_thien' && clamped === 5
            ? 500_000_000_000
            : unitId === 'titan_fanman' && clamped === 5
              ? 35_000_000
              : unitId === 'glitch_converter' && clamped === 5
                ? 100_000
                : unitId === 'titan_krampus' && clamped === 5
                  ? 630_000
                  : unitId === 'northern_titan_clockman' && clamped === 5
                    ? 56_000
                    : unitId === 'titan_abyss_overlord' && clamped === 5
                      ? 850_000
                      : unitId === 'titan_blood_eclipse' && clamped === 5
                        ? 480_000
                        : unitId === 'nightmare_sovereign_titan' && clamped === 5
                          ? 720_000
                          : Math.round(def.baseDamage * dmgMultiplier);

  const computedRange =
    unitId === 'glitch_converter'
      ? 55
      : unitId === 'titan_krampus' && clamped === 5
        ? 56
        : unitId === 'northern_titan_clockman' && clamped === 5
          ? 52
          : unitId === 'titan_abyss_overlord' && clamped === 5
            ? 60
            : Number((def.baseRange + rangeBonus).toFixed(1));

  const computedRate =
    unitId === 'glitch_converter'
      ? 50 // 0.02s cooldown (100,000 * 50 = 5,000,000 max DPS)
      : unitId === 'santa_tv_man_error' && clamped === 1
        ? 6.52174 // 230,000 * 6.52174 = 1,500,000 DPS at Level 1
        : unitId === 'titan_krampus' && clamped === 5
          ? 0.67 // 1.5s cooldown
          : unitId === 'northern_titan_clockman' && clamped === 5
            ? 2.5 // 0.4s cooldown -> 140,000 DPS
            : Number((def.baseFireRate * rateMultiplier).toFixed(2));

  const aoeBonus = unitMax > MAX_UNIT_LEVEL ? progress * 5.0 : Math.min(4, (clamped - 1) * 0.28);
  const upgradeCost =
    clamped < unitMax
      ? unitMax > MAX_UNIT_LEVEL
        ? Math.round(900 + clamped * 60)
        : def.upgradeCosts[clamped - 1]
      : null;

  return {
    damage: computedDamage,
    range: computedRange,
    fireRate: computedRate,
    aoeRadius: def.aoeRadius ? Number((def.aoeRadius + aoeBonus).toFixed(1)) : 0,
    slowFactor: def.slowFactor ?? 0,
    upgradeCost,
    estimatedValue: Math.round(
      def.estimatedValue * (unitMax > MAX_UNIT_LEVEL ? 1 + progress * 4.0 : 1 + (clamped - 1) * 0.35),
    ),
  };
}

export function getDjTvManBuffAtLevel(level: number): {
  cdReductionPct: number;
  damageBoostPct: number;
} {
  const lv = Math.max(1, Math.min(MAX_UNIT_LEVEL, Math.floor(level)));
  return {
    cdReductionPct: lv * 3, // 3% -> 6% -> 9% -> 12% -> 15%
    damageBoostPct: lv * 4, // 4% -> 8% -> 12% -> 16% -> 20%
  };
}

function getCoinGachaLuckWeight(rarity: Rarity, luckMultiplier: number): number {
  const base = RARITY_META[rarity].weight;
  const luck = Math.max(1, Number(luckMultiplier) || 1);
  if (luck <= 1) return base;
  if (rarity === 'common') return base;
  if (rarity === 'rare') return base * (1 + (luck - 1) * 0.25);
  if (rarity === 'epic') return base * (1 + (luck - 1) * 0.55);
  return base * luck;
}

export function rollGachaUnit(rng: () => number = Math.random, luckMultiplier = 1): UnitId {
  // Only roll non-event ('available') & non-Gem-exclusive units in Coin Random
  const pool = UNIT_LIST.filter((u) => u.status === 'available' && !u.isGemRandomOnly);
  const totalWeight = pool.reduce(
    (acc, u) => acc + getCoinGachaLuckWeight(u.rarity, luckMultiplier),
    0,
  );
  let r = rng() * totalWeight;
  for (const unit of pool) {
    r -= getCoinGachaLuckWeight(unit.rarity, luckMultiplier);
    if (r <= 0) return unit.id;
  }
  return 'cameraman_basic';
}

export const GEM_GACHA_POOL: GemRandomPoolEntry[] = [
  { unitId: 'dj_tv_man', probabilityPct: 0.1, weight: 1 },
  { unitId: 'titan_fanman', probabilityPct: 0.1, weight: 1 },
  { unitId: 'glitch_converter', probabilityPct: 0.1, weight: 1 },
  { unitId: 'titan_clockman', probabilityPct: 4.0, weight: 40 },
  { unitId: 'upgraded_titan_cinemaman', probabilityPct: 4.9, weight: 49 },
  { unitId: 'upgraded_titan_speakerman', probabilityPct: 5.0, weight: 50 },
  { unitId: 'upgraded_titan_cameraman', probabilityPct: 5.0, weight: 50 },
  { unitId: 'quantum_cameraman', probabilityPct: 6.0, weight: 60 },
  { unitId: 'titan_tvman', probabilityPct: 8.0, weight: 80 },
  { unitId: 'titan_speakerman', probabilityPct: 10.0, weight: 100 },
  { unitId: 'corrupted_cameraman', probabilityPct: 12.0, weight: 120 },
  { unitId: 'glitch_cameraman', probabilityPct: 15.0, weight: 150 },
  { unitId: 'large_scientist_cameraman', probabilityPct: 29.8, weight: 298 },
];

export function rollGemRandomUnit(rng: () => number = Math.random, luckMultiplier = 1): UnitId {
  const luck = Math.max(1, Number(luckMultiplier) || 1);
  const weightOf = (entry: GemRandomPoolEntry) => {
    if (luck <= 1) return entry.weight;
    if (entry.weight <= 5) return entry.weight * luck * 1.25;
    if (entry.weight <= 60) return entry.weight * (1 + (luck - 1) * 0.7);
    return entry.weight;
  };
  const totalWeight = GEM_GACHA_POOL.reduce((acc, entry) => acc + weightOf(entry), 0);
  let r = rng() * totalWeight;
  for (const entry of GEM_GACHA_POOL) {
    r -= weightOf(entry);
    if (r <= 0) return entry.unitId;
  }
  return 'large_scientist_cameraman';
}

// =========================================================================
// === CHRISTMAS CRATES, PASS & SHOP DEFINITIONS ===========================
// =========================================================================

export const CHRISTMAS_CRATES: Record<'snow' | 'krampus', ChristmasCrateDef> = {
  snow: {
    id: 'snow',
    name: 'Snow Crate (Rương Tuyết)',
    subtitle: 'Chứa Jolly, Festive, Snowboard, Snowglobe & Titan Yeti TV Man',
    costCandySingle: CHRISTMAS_SNOW_CRATE_COST,
    costCandyMulti: CHRISTMAS_SNOW_CRATE_COST * 5,
    accentColor: '#38bdf8',
    pool: [
      { unitId: 'jolly_cameraman', probabilityPct: 52.8, weight: 528 },
      { unitId: 'festive_speakerman', probabilityPct: 30.0, weight: 300 },
      { unitId: 'snowboard_cameraman', probabilityPct: 15.0, weight: 150 },
      { unitId: 'snowglobe_tv_man', probabilityPct: 2.0, weight: 20 },
      { unitId: 'titan_yeti_tv_man', probabilityPct: 0.2, weight: 2 },
    ],
  },
  krampus: {
    id: 'krampus',
    name: 'Krampus Crate (Rương Krampus)',
    subtitle: 'Chứa Coal Cameraman, Krampus Cameraman & Celestial Titan Krampus',
    costCandySingle: CHRISTMAS_KRAMPUS_CRATE_COST,
    costCandyMulti: CHRISTMAS_KRAMPUS_CRATE_COST * 5,
    accentColor: '#e879f9',
    pool: [
      { unitId: 'coal_cameraman', probabilityPct: 84.9, weight: 849 },
      { unitId: 'krampus_cameraman', probabilityPct: 15.0, weight: 150 },
      { unitId: 'titan_krampus', probabilityPct: 0.1, weight: 1 },
    ],
  },
};

// =========================================================================
// === NIGHTMARE CRATES, PASS & SHOP DEFINITIONS ===========================
// =========================================================================

export const NIGHTMARE_CRATES: Record<'shadow' | 'abyss', ChristmasCrateDef> = {
  shadow: {
    id: 'shadow',
    name: 'Shadow Crate (Rương Bóng Đêm)',
    subtitle: 'Chứa Nightmare, Phantom, Reaper, Dread & Titan Nightmare TV Man',
    costCandySingle: NIGHTMARE_SHADOW_CRATE_COST,
    costCandyMulti: NIGHTMARE_SHADOW_CRATE_COST * 5,
    accentColor: '#a855f7',
    pool: [
      { unitId: 'nightmare_cameraman', probabilityPct: 52.8, weight: 528 },
      { unitId: 'phantom_speakerman', probabilityPct: 30.0, weight: 300 },
      { unitId: 'reaper_cameraman', probabilityPct: 15.0, weight: 150 },
      { unitId: 'dread_tv_man', probabilityPct: 2.0, weight: 20 },
      { unitId: 'titan_nightmare_tv_man', probabilityPct: 0.2, weight: 2 },
    ],
  },
  abyss: {
    id: 'abyss',
    name: 'Abyss Crate (Rương Vực Thẳm)',
    subtitle: 'Chứa Void Stalker, Blood Moon Speakerwoman & Celestial Titan Abyss Overlord',
    costCandySingle: NIGHTMARE_ABYSS_CRATE_COST,
    costCandyMulti: NIGHTMARE_ABYSS_CRATE_COST * 5,
    accentColor: '#f43f5e',
    pool: [
      { unitId: 'void_stalker_cameraman', probabilityPct: 84.5, weight: 845 },
      { unitId: 'blood_moon_speakerwoman', probabilityPct: 15.0, weight: 150 },
      { unitId: 'titan_abyss_overlord', probabilityPct: 0.5, weight: 5 },
    ],
  },
};

export function rollNightmareCrateUnit(
  crateType: 'shadow' | 'abyss',
  rng: () => number = Math.random,
  luckMultiplier = 1,
): UnitId {
  const crate = NIGHTMARE_CRATES[crateType] || NIGHTMARE_CRATES.shadow;
  const luck = Math.max(1, Number(luckMultiplier) || 1);
  const weightOf = (entry: { weight: number }) =>
    luck <= 1 || entry.weight > 150 ? entry.weight : entry.weight * luck;
  const totalWeight = crate.pool.reduce((acc, entry) => acc + weightOf(entry), 0);
  let r = rng() * totalWeight;
  for (const entry of crate.pool) {
    r -= weightOf(entry);
    if (r <= 0) return entry.unitId;
  }
  return crate.pool[0].unitId;
}

export const NIGHTMARE_PASS_TIERS: ChristmasPassTier[] = [
  {
    tier: 10,
    requiredPoints: 100,
    unitId: 'soul_lantern_cameraman',
    label: 'Mốc Tier 10',
    description: 'Unit Farm tạo tiền mặt đều đặn từ linh hồn Ác Mộng mỗi wave.',
  },
  {
    tier: 25,
    requiredPoints: 250,
    unitId: 'curse_bell_speakerman',
    label: 'Mốc Tier 25',
    description: 'Unit Legendary gõ chuông lời nguyền AoE làm chậm mạnh.',
  },
  {
    tier: 50,
    requiredPoints: 500,
    unitId: 'shadow_blade_camerawoman',
    label: 'Mốc Tier 50',
    description: 'Unit Mythic Line AoE chém song kiếm xuyên sạch cả làn đường.',
  },
  {
    tier: 75,
    requiredPoints: 750,
    unitId: 'hollow_knight_tv_man',
    label: 'Mốc Tier 75',
    description: 'Unit Godly Hiệp Sĩ Rỗng sát thương đơn xuyên giáp trị Boss.',
  },
  {
    tier: 100,
    requiredPoints: 1000,
    unitId: 'titan_shadow_clockman',
    label: 'Mốc Tier 100',
    description: 'Unit Ultimate Spawner với tuyệt kỹ Chrono Eclipse ngưng đọng thời gian.',
  },
];

export const NIGHTMARE_SHOP_ITEMS: ChristmasShopItemDef[] = [
  {
    unitId: 'titan_blood_eclipse',
    robuxDisplay: '599 Robux',
    gemCost: 599,
    candyCost: 350,
  },
  {
    unitId: 'nightmare_sovereign_titan',
    robuxDisplay: '599 Robux',
    gemCost: 599,
    candyCost: 400,
  },
];

// =========================================================================
// === MINECRAFT EVENT CRATES, SHOP & PART 2 TEASER ========================
// =========================================================================

export const MINECRAFT_UNIT_IDS: UnitId[] = [
  'mc_steve_cameraman',
  'mc_skeleton_sniper',
  'mc_creeper_speakerman',
  'mc_blaze_speaker',
  'mc_enderman_tv_man',
  'mc_iron_golem_titan',
  'mc_wither_tv_titan',
  'mc_herobrine_overlord',
];

export const MINECRAFT_CRATES: Record<MinecraftCrateType, MinecraftCrateDef> = {
  overworld: {
    id: 'overworld',
    name: 'Overworld Crate (Rương Lục Địa)',
    subtitle: 'Quay bằng Grass Block · Cơ hội trúng Steve, Skeleton, Creeper, Blaze & Enderman TV',
    costGrassSingle: MINECRAFT_OVERWORLD_CRATE_COST,
    costGrassMulti: MINECRAFT_OVERWORLD_CRATE_COST * 5 - 10,
    accentColor: '#4ade80',
    pool: [
      { unitId: 'mc_steve_cameraman', probabilityPct: 40.0, weight: 400 },
      { unitId: 'mc_skeleton_sniper', probabilityPct: 26.0, weight: 260 },
      { unitId: 'mc_creeper_speakerman', probabilityPct: 18.0, weight: 180 },
      { unitId: 'mc_blaze_speaker', probabilityPct: 11.0, weight: 110 },
      { unitId: 'mc_enderman_tv_man', probabilityPct: 5.0, weight: 50 },
    ],
  },
  ender: {
    id: 'ender',
    name: 'Ender Crate (Rương Hư Không)',
    subtitle: 'Rương cao cấp · Cơ hội nhận Iron Golem Titan, Wither TV Titan & Herobrine Overlord!',
    costGrassSingle: MINECRAFT_ENDER_CRATE_COST,
    costGrassMulti: MINECRAFT_ENDER_CRATE_COST * 5 - 25,
    accentColor: '#c084fc',
    pool: [
      { unitId: 'mc_creeper_speakerman', probabilityPct: 35.0, weight: 350 },
      { unitId: 'mc_blaze_speaker', probabilityPct: 28.0, weight: 280 },
      { unitId: 'mc_enderman_tv_man', probabilityPct: 21.0, weight: 210 },
      { unitId: 'mc_iron_golem_titan', probabilityPct: 11.0, weight: 110 },
      { unitId: 'mc_wither_tv_titan', probabilityPct: 4.5, weight: 45 },
      { unitId: 'mc_herobrine_overlord', probabilityPct: 0.5, weight: 5 },
    ],
  },
};

export const MINECRAFT_SHOP_ITEMS: MinecraftShopItemDef[] = [
  { unitId: 'mc_steve_cameraman', grassCost: 60, badge: 'Khởi Đầu' },
  { unitId: 'mc_skeleton_sniper', grassCost: 110, badge: 'Tầm Xa' },
  { unitId: 'mc_creeper_speakerman', grassCost: 180, badge: 'Nổ AoE' },
  { unitId: 'mc_enderman_tv_man', grassCost: 320, badge: 'Legendary' },
  { unitId: 'mc_iron_golem_titan', grassCost: 550, badge: 'Mythic' },
  { unitId: 'mc_wither_tv_titan', grassCost: 900, badge: 'Godly' },
  { unitId: 'mc_herobrine_overlord', grassCost: 1500, badge: 'Divine' },
];

export function rollMinecraftCrateUnit(
  crateType: MinecraftCrateType,
  rng: () => number = Math.random,
  luckMultiplier = 1,
): UnitId {
  const crate = MINECRAFT_CRATES[crateType] || MINECRAFT_CRATES.overworld;
  const luck = Math.max(1, Number(luckMultiplier) || 1);
  const weightOf = (entry: { weight: number }) =>
    luck <= 1 || entry.weight > 120 ? entry.weight : entry.weight * luck;
  const totalWeight = crate.pool.reduce((acc, entry) => acc + weightOf(entry), 0);
  let r = rng() * totalWeight;
  for (const entry of crate.pool) {
    r -= weightOf(entry);
    if (r <= 0) return entry.unitId;
  }
  return crate.pool[0].unitId;
}

export interface MinecraftPart2Slot {
  id: string;
  codename: string;
  hint: string;
  revealed: boolean;
  rarityHint: string;
  accentHex: string;
}

export const MINECRAFT_PART2_TEASER = {
  title: 'MINECRAFT PHẦN 2: THUNG LŨNG ANCIENT & ĐỊA NGỤC NETHER',
  subtitle: 'Bạn đã phá vỡ phong ấn Overworld — 1/3 mảnh ghép Phần 2 đã được hé lộ!',
  upcomingCurrency: 'Netherite Ingot / Echo Shard (??? — Chưa mở)',
  slots: [
    {
      id: 'warden_titan',
      codename: 'WARDEN TITAN ???',
      hint: 'Sóng âm Sonic Boom xuyên mọi lá chắn từ Thành Phố Cổ Đại...',
      revealed: true,
      rarityHint: 'DIVINE?',
      accentHex: '#06b6d4',
    },
    {
      id: 'netherite_steve',
      codename: 'NETHERITE STEVE ???',
      hint: 'Bộ giáp tối thượng rèn từ dung nham sâu nhất của Nether...',
      revealed: true,
      rarityHint: 'MYTHIC?',
      accentHex: '#f97316',
    },
    {
      id: 'classified_3',
      codename: '[MẢNH GHÉP BỊ KHÓA]',
      hint: 'Chờ mở khóa ở bản cập nhật Minecraft Phần 2...',
      revealed: false,
      rarityHint: '???',
      accentHex: '#64748b',
    },
    {
      id: 'classified_4',
      codename: '[TRÙM CUỐI PHẦN 2 — ???]',
      hint: 'Một tiếng gầm vọng lên từ cổng Cổng Địa Ngục vỡ nát...',
      revealed: false,
      rarityHint: 'SUPER DIVINE?',
      accentHex: '#e11d48',
    },
  ] as MinecraftPart2Slot[],
};

export function rollChristmasCrateUnit(
  crateType: ChristmasCrateType,
  rng: () => number = Math.random,
  luckMultiplier = 1,
): UnitId {
  const crate =
    crateType === 'shadow' || crateType === 'abyss'
      ? NIGHTMARE_CRATES[crateType]
      : CHRISTMAS_CRATES[crateType] || CHRISTMAS_CRATES.snow;
  const luck = Math.max(1, Number(luckMultiplier) || 1);
  const weightOf = (entry: { weight: number }) =>
    luck <= 1 || entry.weight > 150 ? entry.weight : entry.weight * luck;
  const totalWeight = crate.pool.reduce((acc, entry) => acc + weightOf(entry), 0);
  let r = rng() * totalWeight;
  for (const entry of crate.pool) {
    r -= weightOf(entry);
    if (r <= 0) return entry.unitId;
  }
  return crate.pool[0].unitId;
}

export const CHRISTMAS_PASS_TIERS: ChristmasPassTier[] = [
  {
    tier: 10,
    requiredPoints: 100,
    unitId: 'hot_cocoa_speakerwoman',
    label: 'Mốc Tier 10',
    description: 'Unit Farm tạo tiền mặt đều đặn mỗi wave.',
  },
  {
    tier: 25,
    requiredPoints: 250,
    unitId: 'christmas_lights_speakerman',
    label: 'Mốc Tier 25',
    description: 'Unit Legendary bắn đèn Giáng sinh AoE.',
  },
  {
    tier: 50,
    requiredPoints: 500,
    unitId: 'wreath_camerawoman',
    label: 'Mốc Tier 50',
    description: 'Unit Mythic Line AoE quét sạch cả làn đường.',
  },
  {
    tier: 75,
    requiredPoints: 750,
    unitId: 'nutcracker_cameraman',
    label: 'Mốc Tier 75',
    description: 'Unit Godly kẹp hạt dẻ sát thương đơn cực đại.',
  },
  {
    tier: 100,
    requiredPoints: 1000,
    unitId: 'titan_clockmaker',
    label: 'Mốc Tier 100',
    description: 'Unit Ultimate Spawner với tuyệt chiêu Chrono Overwind.',
  },
];

export interface ChristmasShopItemDef {
  unitId: UnitId;
  robuxDisplay: string;
  gemCost: number;
  candyCost: number;
}

export const CHRISTMAS_SHOP_ITEMS: ChristmasShopItemDef[] = [
  {
    unitId: 'titan_santa_tv_man',
    robuxDisplay: '599 Robux',
    gemCost: 599,
    candyCost: 350,
  },
  {
    unitId: 'northern_titan_clockman',
    robuxDisplay: '599 Robux',
    gemCost: 599,
    candyCost: 400,
  },
];

export const ENEMIES: Record<EnemyType, EnemyDef> = {
  basic: {
    type: 'basic',
    name: 'Skibidi Thường',
    maxHp: 90,
    speed: 2.7,
    rewardCash: 22,
    rewardCoins: 6,
    damageToBase: 8,
    scale: 1.0,
  },
  speed: {
    type: 'speed',
    name: 'Skibidi Ninja',
    maxHp: 68,
    speed: 4.5,
    rewardCash: 26,
    rewardCoins: 8,
    damageToBase: 8,
    scale: 0.92,
  },
  armor: {
    type: 'armor',
    name: 'Skibidi Giáp Sắt',
    maxHp: 260,
    speed: 1.9,
    rewardCash: 42,
    rewardCoins: 12,
    damageToBase: 14,
    scale: 1.18,
  },
  rocket: {
    type: 'rocket',
    name: 'Skibidi Phản Lực',
    maxHp: 195,
    speed: 3.5,
    rewardCash: 48,
    rewardCoins: 15,
    damageToBase: 15,
    scale: 1.1,
  },
  astro: {
    type: 'astro',
    name: 'Astro Toilet Tinh Anh',
    maxHp: 420,
    speed: 3.8,
    rewardCash: 75,
    rewardCoins: 24,
    damageToBase: 22,
    scale: 1.25,
  },
  boss: {
    type: 'boss',
    name: 'G-Man Toilet Boss',
    maxHp: 1550,
    speed: 1.35,
    rewardCash: 220,
    rewardCoins: 85,
    damageToBase: 45,
    scale: 1.85,
    isBoss: true,
  },

  // === Christmas Event Enemies ===
  skibidi_krampus: {
    type: 'skibidi_krampus',
    name: 'Skibidi Krampus',
    maxHp: 4_500,
    speed: 2.6,
    rewardCash: 48,
    rewardCoins: 10,
    damageToBase: 12,
    scale: 1.15,
  },
  caroler_trio: {
    type: 'caroler_trio',
    name: 'Caroler Trio Toilet',
    maxHp: 2_800,
    speed: 3.4,
    rewardCash: 40,
    rewardCoins: 8,
    damageToBase: 10,
    scale: 1.05,
  },
  xmas_jetpack_trio: {
    type: 'xmas_jetpack_trio',
    name: 'Christmas Jetpack Trio Toilet',
    maxHp: 6_500,
    speed: 4.3,
    rewardCash: 70,
    rewardCoins: 14,
    damageToBase: 16,
    scale: 1.2,
  },
  frost_toilet: {
    type: 'frost_toilet',
    name: 'Frost Toilet',
    maxHp: 18_000,
    speed: 2.0,
    rewardCash: 105,
    rewardCoins: 22,
    damageToBase: 22,
    scale: 1.35,
  },
  frost_skull_boss: {
    type: 'frost_skull_boss',
    name: 'Frost Skull Toilet',
    maxHp: 520_000_000,
    speed: 1.05,
    rewardCash: 5_000,
    rewardCoins: 350,
    damageToBase: 100,
    scale: 2.6,
    isBoss: true,
  },

  // === Nightmare Event Enemies ===
  nightmare_wraith: {
    type: 'nightmare_wraith',
    name: 'Nightmare Wraith Toilet',
    maxHp: 3_600,
    speed: 3.3,
    rewardCash: 45,
    rewardCoins: 10,
    damageToBase: 11,
    scale: 1.08,
  },
  shadow_stalker: {
    type: 'shadow_stalker',
    name: 'Shadow Stalker Toilet',
    maxHp: 7_200,
    speed: 4.5,
    rewardCash: 72,
    rewardCoins: 15,
    damageToBase: 16,
    scale: 1.18,
  },
  dread_juggernaut: {
    type: 'dread_juggernaut',
    name: 'Dread Juggernaut Toilet',
    maxHp: 22_000,
    speed: 2.05,
    rewardCash: 115,
    rewardCoins: 24,
    damageToBase: 24,
    scale: 1.4,
  },
  nightmare_eclipse_boss: {
    type: 'nightmare_eclipse_boss',
    name: 'Nightmare Eclipse Overlord',
    maxHp: 650_000_000,
    speed: 1.08,
    rewardCash: 6_500,
    rewardCoins: 450,
    damageToBase: 120,
    scale: 2.8,
    isBoss: true,
  },
  weather_boss_50m: {
    type: 'weather_boss_50m',
    name: 'Quái Vật Thời Tiết 50M HP',
    maxHp: 50_000_000,
    speed: 0.92,
    rewardCash: 10_000,
    rewardCoins: 2_500,
    damageToBase: 65,
    scale: 2.35,
    isBoss: true,
  },

  // === Minecraft Event Enemies ===
  mc_zombie_toilet: {
    type: 'mc_zombie_toilet',
    name: 'Zombie Toilet',
    maxHp: 340,
    speed: 2.5,
    rewardCash: 30,
    rewardCoins: 8,
    damageToBase: 9,
    scale: 1.02,
  },
  mc_skeleton_toilet: {
    type: 'mc_skeleton_toilet',
    name: 'Skeleton Toilet',
    maxHp: 260,
    speed: 3.4,
    rewardCash: 34,
    rewardCoins: 10,
    damageToBase: 10,
    scale: 1.0,
  },
  mc_creeper_toilet: {
    type: 'mc_creeper_toilet',
    name: 'Creeper Toilet',
    maxHp: 580,
    speed: 2.95,
    rewardCash: 45,
    rewardCoins: 12,
    damageToBase: 18,
    scale: 1.12,
  },
  mc_enderman_toilet: {
    type: 'mc_enderman_toilet',
    name: 'Enderman Toilet',
    maxHp: 1_150,
    speed: 4.1,
    rewardCash: 68,
    rewardCoins: 16,
    damageToBase: 20,
    scale: 1.32,
  },
  mc_ender_dragon_boss: {
    type: 'mc_ender_dragon_boss',
    name: 'Ender Dragon Toilet Boss',
    maxHp: 280_000,
    speed: 1.35,
    rewardCash: 1_500,
    rewardCoins: 280,
    damageToBase: 65,
    scale: 2.35,
    isBoss: true,
  },
};

export const WAVES: WaveConfig[] = [
  {
    waveNumber: 1,
    title: 'Đợt Xâm Lược Đầu Tiên',
    clearCashBonus: 90,
    clearCoinBonus: 25,
    groups: [{ enemyType: 'basic', count: 6, interval: 1.25, delayBefore: 0.4 }],
  },
  {
    waveNumber: 2,
    title: 'Bồn Cầu Đổ Bộ',
    clearCashBonus: 110,
    clearCoinBonus: 30,
    groups: [
      { enemyType: 'basic', count: 8, interval: 1.0, delayBefore: 0.3 },
      { enemyType: 'speed', count: 3, interval: 0.9, delayBefore: 1.0 },
    ],
  },
  {
    waveNumber: 3,
    title: 'Đội Quân Ninja',
    clearCashBonus: 130,
    clearCoinBonus: 35,
    groups: [
      { enemyType: 'speed', count: 8, interval: 0.75, delayBefore: 0.3 },
      { enemyType: 'basic', count: 6, interval: 0.85, delayBefore: 0.8 },
    ],
  },
  {
    waveNumber: 4,
    title: 'Bồn Cầu Bọc Thép',
    clearCashBonus: 160,
    clearCoinBonus: 45,
    groups: [
      { enemyType: 'armor', count: 4, interval: 1.6, delayBefore: 0.3 },
      { enemyType: 'basic', count: 10, interval: 0.8, delayBefore: 0.5 },
    ],
  },
  {
    waveNumber: 5,
    title: 'Tiểu Đội Phản Lực',
    clearCashBonus: 200,
    clearCoinBonus: 60,
    groups: [
      { enemyType: 'rocket', count: 5, interval: 1.2, delayBefore: 0.3 },
      { enemyType: 'armor', count: 4, interval: 1.4, delayBefore: 0.8 },
      { enemyType: 'speed', count: 8, interval: 0.65, delayBefore: 0.8 },
    ],
  },
  {
    waveNumber: 6,
    title: 'Hạm Đội Astro Đổ Bộ',
    clearCashBonus: 240,
    clearCoinBonus: 75,
    groups: [
      { enemyType: 'astro', count: 4, interval: 1.5, delayBefore: 0.3 },
      { enemyType: 'armor', count: 6, interval: 1.15, delayBefore: 0.6 },
      { enemyType: 'rocket', count: 6, interval: 1.0, delayBefore: 0.7 },
    ],
  },
  {
    waveNumber: 7,
    title: 'Cơn Bão Tốc Độ',
    clearCashBonus: 270,
    clearCoinBonus: 85,
    groups: [
      { enemyType: 'speed', count: 16, interval: 0.5, delayBefore: 0.3 },
      { enemyType: 'astro', count: 5, interval: 1.1, delayBefore: 0.5 },
    ],
  },
  {
    waveNumber: 8,
    title: 'Thiết Giáp Tiến Công',
    clearCashBonus: 310,
    clearCoinBonus: 100,
    groups: [
      { enemyType: 'armor', count: 10, interval: 1.0, delayBefore: 0.3 },
      { enemyType: 'astro', count: 6, interval: 0.95, delayBefore: 0.5 },
      { enemyType: 'boss', count: 1, interval: 1.0, delayBefore: 1.5 },
    ],
  },
  {
    waveNumber: 9,
    title: 'Tổng Lực Áp Sát',
    clearCashBonus: 360,
    clearCoinBonus: 125,
    groups: [
      { enemyType: 'astro', count: 8, interval: 0.85, delayBefore: 0.3 },
      { enemyType: 'rocket', count: 10, interval: 0.75, delayBefore: 0.5 },
      { enemyType: 'speed', count: 14, interval: 0.45, delayBefore: 0.5 },
    ],
  },
  {
    waveNumber: 10,
    title: 'ĐẠI BOSS G-MAN XUẤT KÍCH',
    clearCashBonus: 520,
    clearCoinBonus: 240,
    groups: [
      { enemyType: 'astro', count: 8, interval: 0.9, delayBefore: 0.3 },
      { enemyType: 'armor', count: 8, interval: 0.9, delayBefore: 0.5 },
      { enemyType: 'boss', count: 2, interval: 4.5, delayBefore: 1.2 },
    ],
  },
];

export const ENDLESS_HP_GROWTH_RATE = 0.16;
export const ENDLESS_DMG_GROWTH_RATE = 0.08;

export const ENDLESS_MILESTONES: EndlessMilestoneReward[] = [
  { wave: 10, coins: 200, gems: 30, label: 'Mốc Wave 10' },
  { wave: 25, coins: 500, gems: 80, label: 'Mốc Wave 25' },
  { wave: 50, coins: 1200, gems: 200, label: 'Mốc Wave 50' },
  { wave: 100, coins: 3000, gems: 500, label: 'Mốc Wave 100 Huyền Thoại' },
];

export function getEndlessMilestoneForWave(wave: number): EndlessMilestoneReward | null {
  const fixed = ENDLESS_MILESTONES.find((m) => m.wave === wave);
  if (fixed) return fixed;
  if (wave > 100 && wave % 50 === 0) {
    return {
      wave,
      coins: Math.min(10000, 1500 + wave * 15),
      gems: Math.min(2000, 250 + wave * 3),
      label: `Mốc Siêu Cấp Wave ${wave}`,
    };
  }
  return null;
}

export function getEndlessHpMultiplier(wave: number): number {
  if (wave <= 5) return 1;
  if (wave <= 10) return 1 + (wave - 5) * 0.14;
  // Seamless continuation from Wave 10 (1.70x) via exponential growth_rate = 16%/wave
  return Number((1.7 * Math.pow(1 + ENDLESS_HP_GROWTH_RATE, wave - 10)).toFixed(2));
}

export function getEndlessDamageMultiplier(wave: number): number {
  if (wave <= 10) return 1;
  return Number(Math.pow(1 + ENDLESS_DMG_GROWTH_RATE, Math.min(25, wave - 10)).toFixed(2));
}

export function generateEndlessWaveConfig(waveNumber: number): WaveConfig {
  if (waveNumber <= WAVES.length) {
    return WAVES[waveNumber - 1];
  }
  const tier = waveNumber - 10;
  const intervalFast = Math.max(0.24, Number((0.62 - tier * 0.015).toFixed(2)));
  const intervalHeavy = Math.max(0.45, Number((0.95 - tier * 0.015).toFixed(2)));
  const bossCount = waveNumber % 5 === 0 ? Math.min(8, 2 + Math.floor(tier / 5)) : Math.min(4, 1 + Math.floor(tier / 8));

  const groups: WaveSpawnGroup[] = [
    {
      enemyType: 'speed',
      count: Math.min(40, 10 + Math.floor(tier * 1.1)),
      interval: intervalFast,
      delayBefore: 0.25,
    },
    {
      enemyType: 'armor',
      count: Math.min(30, 8 + Math.floor(tier * 0.9)),
      interval: intervalHeavy,
      delayBefore: 0.4,
    },
    {
      enemyType: 'rocket',
      count: Math.min(30, 7 + Math.floor(tier * 0.85)),
      interval: intervalHeavy,
      delayBefore: 0.4,
    },
    {
      enemyType: 'astro',
      count: Math.min(28, 6 + Math.floor(tier * 0.8)),
      interval: intervalHeavy,
      delayBefore: 0.4,
    },
    {
      enemyType: 'boss',
      count: bossCount,
      interval: Math.max(1.8, 3.6 - tier * 0.05),
      delayBefore: 0.9,
    },
  ];

  const isBossMilestone = waveNumber % 5 === 0;
  return {
    waveNumber,
    title: isBossMilestone
      ? `ENDLESS WAVE ${waveNumber} — ĐẠI BOSS ĐỔ BỘ`
      : `Endless Wave ${waveNumber}`,
    groups,
    clearCashBonus: Math.min(2500, 480 + tier * 55),
    clearCoinBonus: Math.min(600, 120 + tier * 14),
  };
}


export const MAPS: MapConfig[] = [
  {
    id: 'city_avenue',
    name: 'Đại Lộ Thành Phố',
    subtitle: 'Tuyến đường chữ S rộng rãi — Dễ bố trí đội hình',
    difficulty: 'Tiêu Chuẩn',
    hpMultiplier: 1.0,
    speedMultiplier: 1.0,
    winGemsReward: 0,
    groundColor: 0x263248,
    roadColor: 0x1e293b,
    fogColor: 0x111a2e,
    skyColor: 0x16223b,
    waypoints: [
      [-18, -12],
      [-6, -12],
      [-6, -2],
      [6, -2],
      [6, -11],
      [14, -11],
      [14, 7],
      [2, 7],
      [2, 13],
      [-15, 13],
    ],
  },
  {
    id: 'reactor_yard',
    name: 'Nhà Máy Lõi Năng Lượng',
    subtitle: 'Hành lang công nghiệp xoắn ốc — Nhịp độ chiến đấu cao',
    difficulty: 'Thử Thách',
    hpMultiplier: 1.15,
    speedMultiplier: 1.05,
    winGemsReward: 0,
    groundColor: 0x222938,
    roadColor: 0x181e2c,
    fogColor: 0x131624,
    skyColor: 0x1a1e33,
    waypoints: [
      [-18, 12],
      [-10, 12],
      [-10, -10],
      [-1, -10],
      [-1, 9],
      [8, 9],
      [8, -9],
      [16, -9],
      [16, 12],
    ],
  },
  {
    id: 'hell_abyss',
    name: 'Map Tử Địa',
    subtitle: 'Cấp độ Khó — Thắng Wave 10 nhận ngay +120 Gems mua Spell!',
    difficulty: 'Khó (+120 Gems)',
    hpMultiplier: 1.45,
    speedMultiplier: 1.12,
    winGemsReward: HELL_MAP_WIN_GEMS,
    groundColor: 0x3b181c,
    roadColor: 0x1c1216,
    fogColor: 0x1d090c,
    skyColor: 0x290c10,
    waypoints: [
      [-18, -13],
      [14, -13],
      [14, -4],
      [-12, -4],
      [-12, 5],
      [14, 5],
      [14, 13],
      [-15, 13],
    ],
  },
  {
    id: 'nightmare_realm',
    name: 'Cõi Ác Mộng — Nightmare Realm (50 Waves)',
    subtitle: 'Sự Kiện Nightmare · Wave 50 Boss Eclipse Overlord (650M HP) · Thắng nhận +500 Mảnh Ác Mộng!',
    difficulty: 'Nightmare (+500 Shards)',
    hpMultiplier: 1.0,
    speedMultiplier: 1.06,
    winGemsReward: 0,
    groundColor: 0x161124,
    roadColor: 0x0b0814,
    fogColor: 0x140821,
    skyColor: 0x0a0514,
    waypoints: [
      [-18, -12],
      [-4, -12],
      [-4, 4],
      [-13, 4],
      [-13, 12],
      [8, 12],
      [8, -11],
      [16, -11],
      [16, 13],
    ],
  },
  {
    id: 'minecraft_overworld',
    name: 'Minecraft Overworld (20 Waves)',
    subtitle: 'Sự Kiện Minecraft · Hạ Ender Dragon Boss nhận +300 Grass Block & Hé lộ Phần 2!',
    difficulty: 'Minecraft (+300 Grass Block)',
    hpMultiplier: 1.0,
    speedMultiplier: 1.0,
    winGemsReward: 40,
    groundColor: 0x3b8c3e,
    roadColor: 0x7c5c3b,
    fogColor: 0x7ec8e3,
    skyColor: 0x87ceeb,
    waypoints: [
      [-18, -11],
      [-6, -11],
      [-6, -1],
      [5, -1],
      [5, -10],
      [15, -10],
      [15, 8],
      [1, 8],
      [1, 13],
      [-15, 13],
    ],
  },
];

export function getChristmasWaveHpMultiplier(wave: number): number {
  if (wave <= 1) return 0.15;
  if (wave <= 10) return Number((0.15 * Math.pow(1.42, wave - 1)).toFixed(2));
  if (wave <= 30) return Number((3.5 * Math.pow(1.22, wave - 10)).toFixed(2));
  return Number((186 * Math.pow(1.18, wave - 30)).toFixed(2));
}

export function generateChristmasWaveConfig(waveNumber: number): WaveConfig {
  const w = Math.max(1, Math.min(CHRISTMAS_TOTAL_WAVES, Math.floor(waveNumber)));
  if (w === CHRISTMAS_TOTAL_WAVES) {
    return {
      waveNumber: 50,
      title: 'WAVE 50 — ĐẠI BOSS FROST SKULL TOILET (520M HP)',
      clearCashBonus: 5000,
      clearCoinBonus: 500,
      groups: [
        { enemyType: 'frost_toilet', count: 6, interval: 1.1, delayBefore: 0.3 },
        { enemyType: 'xmas_jetpack_trio', count: 8, interval: 0.8, delayBefore: 0.6 },
        { enemyType: 'frost_skull_boss', count: 1, interval: 1.0, delayBefore: 1.8 },
      ],
    };
  }

  const groups: WaveSpawnGroup[] = [];
  if (w <= 8) {
    groups.push({ enemyType: 'caroler_trio', count: 4 + w, interval: 1.0, delayBefore: 0.3 });
    if (w >= 3) {
      groups.push({ enemyType: 'skibidi_krampus', count: 2 + Math.floor(w / 2), interval: 1.2, delayBefore: 0.8 });
    }
  } else if (w <= 20) {
    groups.push({ enemyType: 'caroler_trio', count: 8 + Math.floor(w / 2), interval: 0.75, delayBefore: 0.25 });
    groups.push({ enemyType: 'skibidi_krampus', count: 5 + Math.floor(w / 2), interval: 0.9, delayBefore: 0.5 });
    groups.push({ enemyType: 'xmas_jetpack_trio', count: 2 + Math.floor((w - 8) / 2), interval: 1.0, delayBefore: 0.6 });
  } else if (w <= 35) {
    groups.push({ enemyType: 'xmas_jetpack_trio', count: 8 + Math.floor((w - 18) / 2), interval: 0.7, delayBefore: 0.25 });
    groups.push({ enemyType: 'skibidi_krampus', count: 8 + Math.floor((w - 18) / 2), interval: 0.75, delayBefore: 0.4 });
    groups.push({ enemyType: 'frost_toilet', count: 3 + Math.floor((w - 18) / 3), interval: 1.1, delayBefore: 0.5 });
  } else {
    groups.push({ enemyType: 'xmas_jetpack_trio', count: 14, interval: 0.55, delayBefore: 0.25 });
    groups.push({ enemyType: 'skibidi_krampus', count: 12, interval: 0.65, delayBefore: 0.35 });
    groups.push({ enemyType: 'frost_toilet', count: 6 + Math.floor((w - 35) / 2), interval: 0.85, delayBefore: 0.45 });
  }

  const isMiniBoss = w % 10 === 0;
  return {
    waveNumber: w,
    title: isMiniBoss
      ? `Nightmare Wave ${w} — Đợt Nhật Thực Cấp Cao`
      : `Nightmare Wave ${w}/${NIGHTMARE_TOTAL_WAVES}`,
    groups,
    clearCashBonus: Math.min(2400, 120 + w * 42),
    clearCoinBonus: Math.min(250, 20 + w * 4),
  };
}

export function getNightmareWaveHpMultiplier(wave: number): number {
  if (wave <= 1) return 0.16;
  if (wave <= 10) return Number((0.16 * Math.pow(1.44, wave - 1)).toFixed(2));
  if (wave <= 30) return Number((3.8 * Math.pow(1.23, wave - 10)).toFixed(2));
  return Number((205 * Math.pow(1.18, wave - 30)).toFixed(2));
}

export function generateNightmareWaveConfig(waveNumber: number): WaveConfig {
  const w = Math.max(1, Math.min(NIGHTMARE_TOTAL_WAVES, Math.floor(waveNumber)));
  if (w === NIGHTMARE_TOTAL_WAVES) {
    return {
      waveNumber: 50,
      title: 'WAVE 50 — ĐẠI BOSS NIGHTMARE ECLIPSE OVERLORD (650M HP)',
      clearCashBonus: 6500,
      clearCoinBonus: 650,
      groups: [
        { enemyType: 'dread_juggernaut', count: 6, interval: 1.05, delayBefore: 0.3 },
        { enemyType: 'shadow_stalker', count: 10, interval: 0.72, delayBefore: 0.55 },
        { enemyType: 'nightmare_eclipse_boss', count: 1, interval: 1.0, delayBefore: 1.8 },
      ],
    };
  }

  const groups: WaveSpawnGroup[] = [];
  if (w <= 8) {
    groups.push({ enemyType: 'nightmare_wraith', count: 4 + w, interval: 0.95, delayBefore: 0.3 });
    if (w >= 3) {
      groups.push({ enemyType: 'shadow_stalker', count: 2 + Math.floor(w / 2), interval: 1.15, delayBefore: 0.75 });
    }
  } else if (w <= 20) {
    groups.push({ enemyType: 'nightmare_wraith', count: 8 + Math.floor(w / 2), interval: 0.72, delayBefore: 0.25 });
    groups.push({ enemyType: 'shadow_stalker', count: 5 + Math.floor(w / 2), interval: 0.85, delayBefore: 0.5 });
    groups.push({ enemyType: 'dread_juggernaut', count: 2 + Math.floor((w - 8) / 3), interval: 1.1, delayBefore: 0.65 });
  } else if (w <= 35) {
    groups.push({ enemyType: 'shadow_stalker', count: 9 + Math.floor((w - 18) / 2), interval: 0.65, delayBefore: 0.25 });
    groups.push({ enemyType: 'nightmare_wraith', count: 9 + Math.floor((w - 18) / 2), interval: 0.7, delayBefore: 0.38 });
    groups.push({ enemyType: 'dread_juggernaut', count: 4 + Math.floor((w - 18) / 3), interval: 1.0, delayBefore: 0.5 });
  } else {
    groups.push({ enemyType: 'shadow_stalker', count: 15, interval: 0.52, delayBefore: 0.25 });
    groups.push({ enemyType: 'nightmare_wraith', count: 12, interval: 0.62, delayBefore: 0.35 });
    groups.push({ enemyType: 'dread_juggernaut', count: 7 + Math.floor((w - 35) / 2), interval: 0.82, delayBefore: 0.45 });
  }

  const isMiniBoss = w % 10 === 0;
  return {
    waveNumber: w,
    title: isMiniBoss
      ? `Nightmare Wave ${w} — Cơn Ác Mộng Cấp Cao`
      : `Nightmare Wave ${w}/${NIGHTMARE_TOTAL_WAVES}`,
    groups,
    clearCashBonus: Math.min(2800, 140 + w * 46),
    clearCoinBonus: Math.min(300, 22 + w * 5),
  };
}

export function getMinecraftWaveHpMultiplier(wave: number): number {
  if (wave <= 1) return 0.65;
  if (wave <= 10) return Number((0.65 * Math.pow(1.24, wave - 1)).toFixed(2));
  return Number((4.5 * Math.pow(1.22, wave - 10)).toFixed(2));
}

export function generateMinecraftWaveConfig(waveNumber: number): WaveConfig {
  const w = Math.max(1, Math.min(MINECRAFT_TOTAL_WAVES, Math.floor(waveNumber)));
  if (w === MINECRAFT_TOTAL_WAVES) {
    return {
      waveNumber: MINECRAFT_TOTAL_WAVES,
      title: 'WAVE 20 — ĐẠI BOSS ENDER DRAGON TOILET (HÉ LỘ PHẦN 2!)',
      clearCashBonus: 2000,
      clearCoinBonus: 320,
      groups: [
        { enemyType: 'mc_creeper_toilet', count: 6, interval: 0.9, delayBefore: 0.3 },
        { enemyType: 'mc_enderman_toilet', count: 5, interval: 0.85, delayBefore: 0.5 },
        { enemyType: 'mc_ender_dragon_boss', count: 1, interval: 1.0, delayBefore: 1.5 },
      ],
    };
  }

  const groups: WaveSpawnGroup[] = [];
  if (w <= 5) {
    groups.push({ enemyType: 'mc_zombie_toilet', count: 4 + w, interval: 0.95, delayBefore: 0.3 });
    if (w >= 3) {
      groups.push({ enemyType: 'mc_skeleton_toilet', count: 2 + Math.floor(w / 2), interval: 1.05, delayBefore: 0.65 });
    }
  } else if (w <= 11) {
    groups.push({ enemyType: 'mc_zombie_toilet', count: 6 + Math.floor(w / 2), interval: 0.78, delayBefore: 0.25 });
    groups.push({ enemyType: 'mc_skeleton_toilet', count: 4 + Math.floor(w / 2), interval: 0.85, delayBefore: 0.5 });
    groups.push({ enemyType: 'mc_creeper_toilet', count: 2 + Math.floor((w - 5) / 2), interval: 1.0, delayBefore: 0.65 });
  } else {
    groups.push({ enemyType: 'mc_skeleton_toilet', count: 6 + Math.floor((w - 10) / 2), interval: 0.68, delayBefore: 0.25 });
    groups.push({ enemyType: 'mc_creeper_toilet', count: 5 + Math.floor((w - 10) / 2), interval: 0.78, delayBefore: 0.4 });
    groups.push({ enemyType: 'mc_enderman_toilet', count: 2 + Math.floor((w - 10) / 2), interval: 0.92, delayBefore: 0.55 });
  }

  return {
    waveNumber: w,
    title:
      w % 5 === 0
        ? `Minecraft Wave ${w} — Đợt Tấn Công Khối Vuông Lớn!`
        : `Minecraft Wave ${w}/${MINECRAFT_TOTAL_WAVES}`,
    groups,
    clearCashBonus: Math.min(1200, 120 + w * 40),
    clearCoinBonus: Math.min(160, 18 + w * 6),
  };
}

// =========================================================================
// === WEATHER EVENTS CATALOG (14 DISTINCT WEATHERS) =======================
// =========================================================================

export const WEATHER_BOSS_REWARD_COINS = 50_000;
export const WEATHER_BOSS_REWARD_GEMS = 1_000;

export const WEATHERS: Record<WeatherId, WeatherDef> = {
  sunny_clover: {
    id: 'sunny_clover',
    name: 'Nắng Cỏ 4 Lá',
    badge: 'x2 Luck Gacha',
    description: 'Ánh nắng may mắn giúp x2 tỷ lệ ra Unit hiếm/Divine khi Random & +15% Xu.',
    accentColor: '#4ade80',
    skyColor: 0x16382b,
    fogColor: 0x122b22,
    particleColor: 0x86efac,
    particleStyle: 'stardust',
    gachaLuckMultiplier: 2,
    battleDamageMultiplier: 1.1,
    battleCdMultiplier: 1.0,
    coinRewardMultiplier: 1.15,
    candyRewardMultiplier: 1.0,
    enemySlowFactor: 0,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  aurora_luck: {
    id: 'aurora_luck',
    name: 'Cực Quang May Mắn',
    badge: 'x3 Luck Gacha',
    description: 'Cực quang rực rỡ trên bầu trời: x3 tỷ lệ ra Unit xịn & +15% Sát Thương Unit.',
    accentColor: '#22d3ee',
    skyColor: 0x0d2842,
    fogColor: 0x0b1f36,
    particleColor: 0x67e8f9,
    particleStyle: 'stardust',
    gachaLuckMultiplier: 3,
    battleDamageMultiplier: 1.15,
    battleCdMultiplier: 1.05,
    coinRewardMultiplier: 1.1,
    candyRewardMultiplier: 1.15,
    enemySlowFactor: 0,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  starfall_meteor: {
    id: 'starfall_meteor',
    name: 'Mưa Sao Băng Vàng',
    badge: 'x3.5 Luck · +25% ST',
    description: 'Sao băng rơi rực sáng: x3.5 tỷ lệ Secret/Divine, +25% Sát Thương & +25% Xu.',
    accentColor: '#facc15',
    skyColor: 0x261d0e,
    fogColor: 0x1f170b,
    particleColor: 0xfde047,
    particleStyle: 'embers',
    gachaLuckMultiplier: 3.5,
    battleDamageMultiplier: 1.25,
    battleCdMultiplier: 1.1,
    coinRewardMultiplier: 1.25,
    candyRewardMultiplier: 1.1,
    enemySlowFactor: 0,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  crimson_moon: {
    id: 'crimson_moon',
    name: 'Huyết Nguyệt Chiến Thần',
    badge: '+50% Sát Thương · x2 Xu',
    description: 'Ánh trăng đỏ rực tăng +50% Sát Thương toàn đội hình, x2 Xu & x1.5 Luck Gacha.',
    accentColor: '#f43f5e',
    skyColor: 0x330d18,
    fogColor: 0x240911,
    particleColor: 0xfb7185,
    particleStyle: 'embers',
    gachaLuckMultiplier: 1.5,
    battleDamageMultiplier: 1.5,
    battleCdMultiplier: 1.15,
    coinRewardMultiplier: 2.0,
    candyRewardMultiplier: 1.0,
    enemySlowFactor: 0,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  chronos_wind: {
    id: 'chronos_wind',
    name: 'Gió Thời Gian',
    badge: '+35% Tốc Đánh · x2 Luck',
    description: 'Luồng gió thời không giúp Unit bắn nhanh hơn 35%, +20% Candy & x2 Luck Gacha.',
    accentColor: '#a78bfa',
    skyColor: 0x1e1638,
    fogColor: 0x17102c,
    particleColor: 0xc4b5fd,
    particleStyle: 'stardust',
    gachaLuckMultiplier: 2,
    battleDamageMultiplier: 1.1,
    battleCdMultiplier: 1.35,
    coinRewardMultiplier: 1.1,
    candyRewardMultiplier: 1.2,
    enemySlowFactor: 0.1,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  crystal_rain: {
    id: 'crystal_rain',
    name: 'Mưa Pha Lê Gems',
    badge: 'x4 Luck Gems/Coin',
    description: 'Mưa pha lê tím xanh tăng x4 tỷ lệ trúng DJ/Titan/Divine ở Random Gems & Coin!',
    accentColor: '#38bdf8',
    skyColor: 0x0f2544,
    fogColor: 0x0b1c36,
    particleColor: 0x7dd3fc,
    particleStyle: 'rain',
    gachaLuckMultiplier: 4,
    battleDamageMultiplier: 1.2,
    battleCdMultiplier: 1.1,
    coinRewardMultiplier: 1.2,
    candyRewardMultiplier: 1.25,
    enemySlowFactor: 0,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  arctic_blizzard: {
    id: 'arctic_blizzard',
    name: 'Bão Tuyết Bắc Cực',
    badge: 'Chậm Quái 25% · x2 Candy',
    description: 'Tuyết rơi dày đặc làm chậm toàn bộ Skibidi 25%, x2 Candy Noel & x2 Luck Gacha.',
    accentColor: '#bae6fd',
    skyColor: 0x142b47,
    fogColor: 0x10223a,
    particleColor: 0xe0f2fe,
    particleStyle: 'snow',
    gachaLuckMultiplier: 2,
    battleDamageMultiplier: 1.15,
    battleCdMultiplier: 1.0,
    coinRewardMultiplier: 1.15,
    candyRewardMultiplier: 2.0,
    enemySlowFactor: 0.25,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  void_rift: {
    id: 'void_rift',
    name: 'Khe Nứt Hư Không',
    badge: 'x5 Luck Siêu Hiếm',
    description: 'Biến dị không gian: x5 tỷ lệ trúng Unit Secret, Divine, Super Divine & +25% ST.',
    accentColor: '#e879f9',
    skyColor: 0x240b36,
    fogColor: 0x190726,
    particleColor: 0xf0abfc,
    particleStyle: 'void',
    gachaLuckMultiplier: 5,
    battleDamageMultiplier: 1.25,
    battleCdMultiplier: 1.15,
    coinRewardMultiplier: 1.2,
    candyRewardMultiplier: 1.2,
    enemySlowFactor: 0.1,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  golden_monsoon: {
    id: 'golden_monsoon',
    name: 'Cơn Mưa Vàng',
    badge: 'x3 Xu · +30% Tiền Trận',
    description: 'Mưa tiền vàng phủ kín chiến trường: x3 Xu thưởng tiêu diệt/wave & x2 Luck Gacha.',
    accentColor: '#fbbf24',
    skyColor: 0x2e2109,
    fogColor: 0x241906,
    particleColor: 0xfcd34d,
    particleStyle: 'rain',
    gachaLuckMultiplier: 2,
    battleDamageMultiplier: 1.15,
    battleCdMultiplier: 1.1,
    coinRewardMultiplier: 3.0,
    candyRewardMultiplier: 1.25,
    enemySlowFactor: 0,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  thunder_overdrive: {
    id: 'thunder_overdrive',
    name: 'Bão Sấm Sét Quá Tải',
    badge: '+40% Tốc Đánh · +35% ST',
    description: 'Sấm sét kích hoạt Overdrive cho mọi Unit: +40% Tốc Đánh, +35% Sát Thương.',
    accentColor: '#60a5fa',
    skyColor: 0x13203d,
    fogColor: 0x0d162b,
    particleColor: 0x93c5fd,
    particleStyle: 'rain',
    gachaLuckMultiplier: 2.5,
    battleDamageMultiplier: 1.35,
    battleCdMultiplier: 1.4,
    coinRewardMultiplier: 1.3,
    candyRewardMultiplier: 1.2,
    enemySlowFactor: 0.12,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  cyber_glitch_storm: {
    id: 'cyber_glitch_storm',
    name: 'Bão Glitch Số Hóa',
    badge: 'x4 Luck · +40% ST · +25% CD',
    description: 'Nhiễu loạn ma trận Glitch Converter: x4 tỷ lệ Gacha, +40% ST & +25% Tốc Đánh.',
    accentColor: '#2dd4bf',
    skyColor: 0x0c292b,
    fogColor: 0x081e21,
    particleColor: 0x5eead4,
    particleStyle: 'void',
    gachaLuckMultiplier: 4,
    battleDamageMultiplier: 1.4,
    battleCdMultiplier: 1.25,
    coinRewardMultiplier: 1.4,
    candyRewardMultiplier: 1.4,
    enemySlowFactor: 0.15,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  emerald_blessing: {
    id: 'emerald_blessing',
    name: 'Mưa Ngọc Lục Bảo',
    badge: '+50% Candy · +30% ST · x2.5 Luck',
    description: 'Phước lành ngọc lục bảo tăng +50% Candy, +30% ST, làm chậm quái 15% & x2.5 Luck.',
    accentColor: '#34d399',
    skyColor: 0x0b2e23,
    fogColor: 0x072119,
    particleColor: 0x6ee7b7,
    particleStyle: 'rain',
    gachaLuckMultiplier: 2.5,
    battleDamageMultiplier: 1.3,
    battleCdMultiplier: 1.15,
    coinRewardMultiplier: 1.5,
    candyRewardMultiplier: 1.5,
    enemySlowFactor: 0.15,
    spawnsBossHp: null,
    bossName: null,
    bossRewardCoins: 0,
    bossRewardGems: 0,
  },
  cosmic_eclipse_boss: {
    id: 'cosmic_eclipse_boss',
    name: 'Nhật Thực Quái Thú (Boss 50M HP)',
    badge: 'BOSS 50M HP · +50k Xu +1k Gems',
    description:
      'Triệu hồi Quái Vật Eclipse Leviathan 50,000,000 HP trong trận! Tiêu diệt để nhận +50,000 Xu & +1,000 Gems + x4 Luck Gacha.',
    accentColor: '#fb7185',
    skyColor: 0x2b0b1a,
    fogColor: 0x1c0711,
    particleColor: 0xf43f5e,
    particleStyle: 'embers',
    gachaLuckMultiplier: 4,
    battleDamageMultiplier: 1.25,
    battleCdMultiplier: 1.2,
    coinRewardMultiplier: 2.0,
    candyRewardMultiplier: 1.5,
    enemySlowFactor: 0.1,
    spawnsBossHp: 50_000_000,
    bossName: 'Eclipse Leviathan (50M HP)',
    bossRewardCoins: WEATHER_BOSS_REWARD_COINS,
    bossRewardGems: WEATHER_BOSS_REWARD_GEMS,
  },
  doomsday_storm_boss: {
    id: 'doomsday_storm_boss',
    name: 'Siêu Bão Tận Thế (Boss 50M HP)',
    badge: 'BOSS 50M HP · +50k Xu +1k Gems',
    description:
      'Triệu hồi Omega Storm Toilet 50,000,000 HP trong trận! Hạ gục nhận ngay +50,000 Xu & +1,000 Gems + x5 Luck & +40% ST.',
    accentColor: '#f97316',
    skyColor: 0x2e1109,
    fogColor: 0x1f0b05,
    particleColor: 0xfb923c,
    particleStyle: 'void',
    gachaLuckMultiplier: 5,
    battleDamageMultiplier: 1.4,
    battleCdMultiplier: 1.25,
    coinRewardMultiplier: 2.5,
    candyRewardMultiplier: 2.0,
    enemySlowFactor: 0.15,
    spawnsBossHp: 50_000_000,
    bossName: 'Omega Storm Toilet (50M HP)',
    bossRewardCoins: WEATHER_BOSS_REWARD_COINS,
    bossRewardGems: WEATHER_BOSS_REWARD_GEMS,
  },
};

export const WEATHER_LIST: WeatherDef[] = Object.values(WEATHERS);

export function getWeatherDef(weatherId?: WeatherId | null): WeatherDef | null {
  if (!weatherId) return null;
  return WEATHERS[weatherId] || null;
}

export function formatRemainingDuration(expiresAt: number, now = Date.now()): string {
  const totalSec = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}


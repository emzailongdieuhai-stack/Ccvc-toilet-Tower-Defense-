import { createDefaultOwnedUnitsRecord, MAX_EQUIP_SLOTS, UNITS } from './catalog';
import { MinecraftEventState, PlayerProgress, UnitId } from './types';

const STORAGE_KEY_PREFIX = 'toilet_defense_3d_progress_v2';

function getStorageKey(uid?: string | null): string {
  return uid ? `${STORAGE_KEY_PREFIX}_${uid}` : STORAGE_KEY_PREFIX;
}

export function getDefaultProgress(preferredName?: string | null): PlayerProgress {
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const cleanName = preferredName ? preferredName.trim().slice(0, 24) : '';
  return {
    playerName: cleanName || `Chỉ Huy #${randomSuffix}`,
    coins: 500,
    gems: 0,
    ownedUnits: createDefaultOwnedUnitsRecord(),
    ownedSpells: {
      meteor_strike: 0,
      time_freeze: 0,
      cash_boost: 0,
      heal_citadel: 0,
    },
    equippedUnits: ['cameraman_basic', 'speakerman_mini'],
    selectedMapId: 'city_avenue',
    bestWave: 0,
    totalWins: 0,
    muted: false,
  };
}

const STORAGE_EMAIL_PREFIX = 'toilet_defense_3d_email_v1_';

function getEmailStorageKey(email?: string | null): string | null {
  const clean = email ? email.trim().toLowerCase() : '';
  return clean ? `${STORAGE_EMAIL_PREFIX}${clean}` : null;
}

function parseStoredProgress(raw: string | null, preferredName?: string | null): PlayerProgress | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const defaults = getDefaultProgress(preferredName);

    const ownedUnits = { ...defaults.ownedUnits, ...(parsed.ownedUnits || {}) };
    if (ownedUnits.cameraman_basic < 1) ownedUnits.cameraman_basic = 1;
    if (ownedUnits.speakerman_mini < 1) ownedUnits.speakerman_mini = 1;

    const ownedSpells = {
      meteor_strike: Math.max(0, Math.floor(Number(parsed.ownedSpells?.meteor_strike ?? 0))),
      time_freeze: Math.max(0, Math.floor(Number(parsed.ownedSpells?.time_freeze ?? 0))),
      cash_boost: Math.max(0, Math.floor(Number(parsed.ownedSpells?.cash_boost ?? 0))),
      heal_citadel: Math.max(0, Math.floor(Number(parsed.ownedSpells?.heal_citadel ?? 0))),
    };

    const validEquipped = (parsed.equippedUnits || defaults.equippedUnits)
      .filter((id): id is UnitId => Boolean(id && UNITS[id] && ownedUnits[id] > 0))
      .slice(0, MAX_EQUIP_SLOTS);

    if (validEquipped.length === 0) {
      validEquipped.push('cameraman_basic');
    }

    const selectedMapId =
      parsed.selectedMapId === 'reactor_yard' ||
      parsed.selectedMapId === 'hell_abyss' ||
      parsed.selectedMapId === 'nightmare_realm' ||
      parsed.selectedMapId === 'minecraft_overworld'
        ? parsed.selectedMapId
        : parsed.selectedMapId === 'christmas_wonderland'
          ? 'nightmare_realm'
          : 'city_avenue';

    return {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName.trim().slice(0, 24)
          : defaults.playerName,
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? parsed.coins : defaults.coins,
      gems: typeof parsed.gems === 'number' && parsed.gems >= 0 ? Math.floor(parsed.gems) : 0,
      ownedUnits,
      ownedSpells,
      equippedUnits: validEquipped,
      selectedMapId,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 0,
      totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return null;
  }
}

export function hasMeaningfulProgress(progress: PlayerProgress): boolean {
  if (progress.coins !== 500 || progress.gems > 0 || progress.bestWave > 0 || progress.totalWins > 0) {
    return true;
  }
  const spellTotal =
    (progress.ownedSpells.meteor_strike || 0) +
    (progress.ownedSpells.time_freeze || 0) +
    (progress.ownedSpells.cash_boost || 0) +
    (progress.ownedSpells.heal_citadel || 0);
  if (spellTotal > 0) return true;
  for (const [uid, count] of Object.entries(progress.ownedUnits)) {
    const baseline = uid === 'cameraman_basic' || uid === 'speakerman_mini' ? 1 : 0;
    if ((count || 0) > baseline) return true;
  }
  return false;
}

export function loadProgress(
  uid?: string | null,
  preferredName?: string | null,
  email?: string | null,
): PlayerProgress {
  const byUid = uid ? parseStoredProgress(localStorage.getItem(getStorageKey(uid)), preferredName) : null;
  if (byUid && hasMeaningfulProgress(byUid)) {
    return byUid;
  }

  const emailKey = getEmailStorageKey(email);
  const byEmail = emailKey ? parseStoredProgress(localStorage.getItem(emailKey), preferredName) : null;
  if (byEmail && hasMeaningfulProgress(byEmail)) {
    return byEmail;
  }

  if (byUid) return byUid;
  if (byEmail) return byEmail;

  const legacy = parseStoredProgress(localStorage.getItem(STORAGE_KEY_PREFIX), preferredName);
  return legacy || getDefaultProgress(preferredName);
}

export function saveProgress(progress: PlayerProgress, uid?: string | null, email?: string | null): void {
  try {
    const serialized = JSON.stringify(progress);
    localStorage.setItem(getStorageKey(uid), serialized);
    const emailKey = getEmailStorageKey(email);
    if (emailKey) {
      localStorage.setItem(emailKey, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

const FULL_CLOUD_UID_PREFIX = 'toilet_defense_cloud_full_uid_v1_';
const FULL_CLOUD_EMAIL_PREFIX = 'toilet_defense_cloud_full_email_v1_';

export interface StoredFullCloudSnapshot {
  ownerUid: string;
  email?: string | null;
  savedAt: number;
  save: Record<string, unknown>;
}

export function hasMeaningfulSaveData(raw: Record<string, unknown> | null | undefined): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const coins = Number(raw.coins ?? 500);
  const gems = Number(raw.gemsAvailable ?? 0);
  const candy = Number(raw.candyBalance ?? 0);
  const totalCandyEarned = Number(raw.totalCandyEarned ?? 0);
  const bestWave = Number(raw.bestWave ?? 0);
  const christmasBestWave = Number(raw.christmasBestWave ?? 0);
  const totalWins = Number(raw.totalWins ?? 0);
  const units = Array.isArray(raw.units) ? raw.units : [];
  if (
    coins !== 500 ||
    gems > 0 ||
    candy > 0 ||
    totalCandyEarned > 0 ||
    bestWave > 0 ||
    christmasBestWave > 0 ||
    totalWins > 0 ||
    units.length > 4
  ) {
    return true;
  }
  const hasHighLevelOrRare = units.some((u) => {
    if (!u || typeof u !== 'object') return false;
    const rec = u as Record<string, unknown>;
    return Number(rec.level ?? 1) > 1;
  });
  return hasHighLevelOrRare;
}

export function saveFullCloudSnapshotLocal(
  uid: string,
  email: string | null | undefined,
  save: Record<string, unknown>,
): void {
  if (!uid) return;
  try {
    const payload: StoredFullCloudSnapshot = {
      ownerUid: uid,
      email: email ? email.trim().toLowerCase() : null,
      savedAt: Date.now(),
      save,
    };
    const serialized = JSON.stringify(payload);
    localStorage.setItem(`${FULL_CLOUD_UID_PREFIX}${uid}`, serialized);
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    if (cleanEmail) {
      localStorage.setItem(`${FULL_CLOUD_EMAIL_PREFIX}${cleanEmail}`, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFullCloudSnapshotLocal(
  uid: string,
  email?: string | null,
): StoredFullCloudSnapshot | null {
  try {
    const rawByUid = uid ? localStorage.getItem(`${FULL_CLOUD_UID_PREFIX}${uid}`) : null;
    if (rawByUid) {
      const parsed = JSON.parse(rawByUid) as StoredFullCloudSnapshot;
      if (parsed && parsed.save && typeof parsed.save === 'object') {
        return parsed;
      }
    }
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const rawByEmail = cleanEmail ? localStorage.getItem(`${FULL_CLOUD_EMAIL_PREFIX}${cleanEmail}`) : null;
    if (rawByEmail) {
      const parsed = JSON.parse(rawByEmail) as StoredFullCloudSnapshot;
      if (parsed && parsed.save && typeof parsed.save === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

const MINECRAFT_STATE_UID_PREFIX = 'toilet_defense_mc_event_uid_v1_';
const MINECRAFT_STATE_EMAIL_PREFIX = 'toilet_defense_mc_event_email_v1_';

export function getDefaultMinecraftState(): MinecraftEventState {
  return {
    grassBlocks: 0,
    totalGrassEarned: 0,
    totalGrassSpent: 0,
    bestWave: 0,
    wins: 0,
    part2Revealed: false,
    part2FirstRevealedAt: null,
    purchasedShopUnits: [],
    rollHistory: [],
    updatedAt: Date.now(),
  };
}

function normalizeMinecraftState(raw: unknown): MinecraftEventState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<MinecraftEventState>;
  const purchased = Array.isArray(r.purchasedShopUnits)
    ? r.purchasedShopUnits.filter((id): id is UnitId => typeof id === 'string' && id in UNITS)
    : [];
  const history = Array.isArray(r.rollHistory)
    ? r.rollHistory.slice(0, 40).filter((h) => h && typeof h === 'object' && h.unitId in UNITS)
    : [];
  return {
    grassBlocks: Math.max(0, Math.floor(Number(r.grassBlocks ?? 0))),
    totalGrassEarned: Math.max(0, Math.floor(Number(r.totalGrassEarned ?? 0))),
    totalGrassSpent: Math.max(0, Math.floor(Number(r.totalGrassSpent ?? 0))),
    bestWave: Math.max(0, Math.floor(Number(r.bestWave ?? 0))),
    wins: Math.max(0, Math.floor(Number(r.wins ?? 0))),
    part2Revealed: Boolean(r.part2Revealed),
    part2FirstRevealedAt:
      typeof r.part2FirstRevealedAt === 'number' && r.part2FirstRevealedAt > 0
        ? r.part2FirstRevealedAt
        : null,
    purchasedShopUnits: purchased,
    rollHistory: history,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
  };
}

export function loadMinecraftState(uid?: string | null, email?: string | null): MinecraftEventState {
  try {
    const keyUid = uid ? `${MINECRAFT_STATE_UID_PREFIX}${uid}` : `${MINECRAFT_STATE_UID_PREFIX}guest`;
    const fromUid = normalizeMinecraftState(JSON.parse(localStorage.getItem(keyUid) || 'null'));
    if (fromUid) return fromUid;

    const cleanEmail = email ? email.trim().toLowerCase() : '';
    if (cleanEmail) {
      const fromEmail = normalizeMinecraftState(
        JSON.parse(localStorage.getItem(`${MINECRAFT_STATE_EMAIL_PREFIX}${cleanEmail}`) || 'null'),
      );
      if (fromEmail) return fromEmail;
    }
  } catch {
    // ignore parse errors
  }
  return getDefaultMinecraftState();
}

export function saveMinecraftState(
  state: MinecraftEventState,
  uid?: string | null,
  email?: string | null,
): void {
  try {
    const serialized = JSON.stringify({ ...state, updatedAt: Date.now() });
    const keyUid = uid ? `${MINECRAFT_STATE_UID_PREFIX}${uid}` : `${MINECRAFT_STATE_UID_PREFIX}guest`;
    localStorage.setItem(keyUid, serialized);
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    if (cleanEmail) {
      localStorage.setItem(`${MINECRAFT_STATE_EMAIL_PREFIX}${cleanEmail}`, serialized);
    }
  } catch {
    // ignore quota errors
  }
}



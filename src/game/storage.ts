import { createDefaultOwnedUnitsRecord, MAX_EQUIP_SLOTS, UNITS } from './catalog';
import { PlayerProgress, UnitId } from './types';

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
      parsed.selectedMapId === 'christmas_wonderland'
        ? parsed.selectedMapId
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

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

export function loadProgress(uid?: string | null, preferredName?: string | null): PlayerProgress {
  try {
    const key = getStorageKey(uid);
    const raw = localStorage.getItem(key);
    if (!raw) return getDefaultProgress(preferredName);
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
    return getDefaultProgress(preferredName);
  }
}

export function saveProgress(progress: PlayerProgress, uid?: string | null): void {
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

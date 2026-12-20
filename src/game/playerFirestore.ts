import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  query,
  Query,
  QueryDocumentSnapshot,
  QuerySnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { getUnitMaxLevel, getUnitStatsAtLevel, MAX_EQUIP_SLOTS, UNITS } from './catalog';
import {
  CandyWalletSnapshot,
  ChristmasPassState,
  InventoryItemRecord,
  MapConfig,
  PlayerProgress,
  SpellId,
  UnitId,
  WalletSnapshot,
} from './types';

// Validation synchronicity constants matching firebase-blueprint.json & firestore.rules
const VALID_UID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_UNIT_ID_REGEX = /^[a-zA-Z0-9_]+$/;
const VALID_INDEX_REGEX = /^#[0-9]+$/;
const UNIT_PAGE_SIZE = 450;

export interface CloudUnitRecord {
  instanceId: string;
  unitId: UnitId;
  unitIndex: string;
  unitIndexNum: number;
  originOwnerId: string;
  originIndex: string;
  level: number;
  attackCooldownSec: number;
  bound: boolean;
  acquiredAt: number;
}

export interface CloudPlayerSave {
  ownerUid: string;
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
  christmasBestWave: number;
  christmasWins: number;
  totalWins: number;
  selectedMapId: MapConfig['id'];
  equippedUnits: UnitId[];
  spells: Record<SpellId, number>;
  christmasPassPoints: number;
  christmasClaimedTiers: number[];
  christmasPurchasedShop: UnitId[];
  muted: boolean;
  units: InventoryItemRecord[];
}

function clampInt(val: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = Math.floor(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

function sanitizeMapId(raw: unknown): MapConfig['id'] {
  if (
    raw === 'reactor_yard' ||
    raw === 'hell_abyss' ||
    raw === 'nightmare_realm' ||
    raw === 'minecraft_overworld'
  ) {
    return raw;
  }
  if (raw === 'christmas_wonderland') {
    return 'nightmare_realm';
  }
  return 'city_avenue';
}

function sanitizeEquippedUnits(raw: unknown): UnitId[] {
  const list = Array.isArray(raw) ? raw : [];
  const filtered = list
    .map((id) => String(id || '').trim())
    .filter((id): id is UnitId => Boolean(id && id.length >= 2 && id.length <= 48 && VALID_UNIT_ID_REGEX.test(id) && id in UNITS))
    .slice(0, MAX_EQUIP_SLOTS);
  return filtered.length > 0 ? filtered : ['cameraman_basic'];
}

function sanitizeSpells(raw: unknown): Record<SpellId, number> {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<SpellId, number>>;
  return {
    meteor_strike: clampInt(src.meteor_strike, 0, 999999),
    time_freeze: clampInt(src.time_freeze, 0, 999999),
    cash_boost: clampInt(src.cash_boost, 0, 999999),
    heal_citadel: clampInt(src.heal_citadel, 0, 999999),
  };
}

export function reconstructInventoryItem(uid: string, raw: Record<string, unknown>): InventoryItemRecord | null {
  const unitId = String(raw.unitId || '') as UnitId;
  const def = UNITS[unitId];
  if (!def) return null;

  const instanceId = String(raw.instanceId || '').slice(0, 64);
  if (!instanceId || instanceId.length < 3 || !VALID_UID_REGEX.test(instanceId)) return null;

  const unitIndexNum = clampInt(raw.unitIndexNum, 1, 9_999_999);
  const unitIndex =
    typeof raw.unitIndex === 'string' && VALID_INDEX_REGEX.test(raw.unitIndex)
      ? raw.unitIndex.slice(0, 16)
      : `#${String(unitIndexNum).padStart(3, '0')}`;

  const unitMax = getUnitMaxLevel(unitId);
  const level = clampInt(raw.level, 1, Math.max(1000, unitMax));
  const stats = getUnitStatsAtLevel(unitId, level, Math.max(level, unitMax));

  const rawCd = Number(raw.attackCooldownSec);
  const attackCooldownSec =
    Number.isFinite(rawCd) && rawCd > 0 && rawCd <= 3600
      ? Number(rawCd.toFixed(3))
      : Number((1 / Math.max(0.05, stats.fireRate)).toFixed(3));
  const computedRate = Number((1 / attackCooldownSec).toFixed(2));
  const defaultCd = Number((1 / Math.max(0.05, stats.fireRate)).toFixed(3));

  return {
    instanceId,
    ownerId: uid,
    unitIndex,
    unitIndexNum,
    originOwnerId: String(raw.originOwnerId || uid).slice(0, 128) || uid,
    originIndex: String(raw.originIndex || unitIndex).slice(0, 16) || unitIndex,
    unitId,
    name: def.name,
    rarity: def.rarity,
    metaTier: def.metaTier,
    level,
    damage: stats.damage,
    range: stats.range,
    attackSpeed: computedRate,
    attackCooldownSec,
    isCustomAttackSpeed: Math.abs(attackCooldownSec - defaultCd) > 0.01,
    ability: def.ability,
    quantity: 1,
    estimatedValue: stats.estimatedValue,
    bound: Boolean(raw.bound) || !def.isTradeable,
    status: def.status,
    eventTag: def.eventTag,
    lockedByTradeId: null,
    acquiredAt: clampInt(raw.acquiredAt, 0),
    expiresAt: null,
  };
}

export async function loadPlayerSaveFromFirestore(uid: string): Promise<CloudPlayerSave | null> {
  if (!uid || !VALID_UID_REGEX.test(uid)) return null;
  const profilePath = `players/${uid}`;
  let profileData: Record<string, unknown> | null = null;

  try {
    const snap = await getDocFromServer(doc(db, 'players', uid));
    if (!snap.exists()) {
      return null;
    }
    profileData = snap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profileData) return null;

  const unitsPath = `players/${uid}/units`;
  const units: InventoryItemRecord[] = [];
  const seenIds = new Set<string>();
  try {
    let lastDoc: QueryDocumentSnapshot | null = null;
    while (true) {
      const q: Query = lastDoc
        ? query(
            collection(db, 'players', uid, 'units'),
            where('ownerUid', '==', uid),
            startAfter(lastDoc),
            limit(UNIT_PAGE_SIZE),
          )
        : query(
            collection(db, 'players', uid, 'units'),
            where('ownerUid', '==', uid),
            limit(UNIT_PAGE_SIZE),
          );
      const unitSnaps: QuerySnapshot = await getDocsFromServer(q);
      for (const uDoc of unitSnaps.docs) {
        if (seenIds.has(uDoc.id)) continue;
        seenIds.add(uDoc.id);
        const item = reconstructInventoryItem(uid, uDoc.data() as Record<string, unknown>);
        if (item) units.push(item);
      }
      if (unitSnaps.docs.length < UNIT_PAGE_SIZE) {
        break;
      }
      lastDoc = unitSnaps.docs[unitSnaps.docs.length - 1];
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, unitsPath);
  }

  units.sort((a, b) => a.unitIndexNum - b.unitIndexNum);

  const rawName = String(profileData.playerName || 'Chỉ Huy').trim();
  const playerName = (rawName || 'Chỉ Huy').slice(0, 24);
  const maxUnitIndexNum = units.reduce((acc, it) => Math.max(acc, it.unitIndexNum), 0);

  return {
    ownerUid: uid,
    playerName,
    coins: clampInt(profileData.coins, 0),
    gemsAvailable: clampInt(profileData.gemsAvailable, 0),
    candyBalance: clampInt(profileData.candyBalance, 0),
    totalCandyEarned: clampInt(profileData.totalCandyEarned, 0),
    totalCandySpent: clampInt(profileData.totalCandySpent, 0),
    dailyEarned: clampInt(profileData.dailyEarned, 0),
    dailyCheckinClaimed: Boolean(profileData.dailyCheckinClaimed),
    nextUnitIndex: Math.max(clampInt(profileData.nextUnitIndex, 1), maxUnitIndexNum + 1),
    bestWave: clampInt(profileData.bestWave, 0),
    christmasBestWave: clampInt(profileData.christmasBestWave, 0),
    christmasWins: clampInt(profileData.christmasWins, 0),
    totalWins: clampInt(profileData.totalWins, 0),
    selectedMapId: sanitizeMapId(profileData.selectedMapId),
    equippedUnits: sanitizeEquippedUnits(profileData.equippedUnits),
    spells: sanitizeSpells(profileData.spells),
    christmasPassPoints: clampInt(profileData.christmasPassPoints, 0),
    christmasClaimedTiers: Array.isArray(profileData.christmasClaimedTiers)
      ? profileData.christmasClaimedTiers.map((n) => clampInt(n, 1, 100)).slice(0, 20)
      : [],
    christmasPurchasedShop: Array.isArray(profileData.christmasPurchasedShop)
      ? profileData.christmasPurchasedShop
          .map((id) => String(id || '').slice(0, 48))
          .filter((id): id is UnitId => VALID_UNIT_ID_REGEX.test(id) && id in UNITS)
          .slice(0, 20)
      : [],
    muted: Boolean(profileData.muted),
    units,
  };
}

function buildProfileDocumentFields(input: {
  uid: string;
  progress: PlayerProgress;
  wallet: WalletSnapshot;
  candyWallet: CandyWalletSnapshot;
  christmasPass: ChristmasPassState;
}) {
  const { uid, progress, wallet, candyWallet, christmasPass } = input;
  const playerName = (progress.playerName.trim() || 'Chỉ Huy').slice(0, 24);
  const equippedUnits = sanitizeEquippedUnits(progress.equippedUnits);
  const spells = sanitizeSpells(wallet.spells);
  const christmasClaimedTiers = christmasPass.claimedTiers
    .map((n) => clampInt(n, 1, 100))
    .slice(0, 20);
  const christmasPurchasedShop = christmasPass.purchasedShopUnits
    .map((id) => String(id).slice(0, 48))
    .filter((id): id is UnitId => VALID_UNIT_ID_REGEX.test(id) && id in UNITS)
    .slice(0, 20);

  return {
    ownerUid: uid,
    playerName,
    coins: clampInt(wallet.coins, 0),
    gemsAvailable: clampInt(wallet.gemsAvailable, 0),
    candyBalance: clampInt(candyWallet.candyBalance, 0),
    totalCandyEarned: clampInt(candyWallet.totalCandyEarned, 0),
    totalCandySpent: clampInt(candyWallet.totalCandySpent, 0),
    dailyEarned: clampInt(wallet.dailyEarned, 0),
    dailyCheckinClaimed: Boolean(wallet.dailyCheckinClaimed),
    nextUnitIndex: Math.max(1, clampInt(wallet.nextUnitIndex, 1)),
    bestWave: clampInt(progress.bestWave, 0),
    christmasBestWave: clampInt(candyWallet.christmasBestWave, 0),
    christmasWins: clampInt(candyWallet.christmasWins, 0),
    totalWins: clampInt(progress.totalWins, 0),
    selectedMapId: sanitizeMapId(progress.selectedMapId),
    equippedUnits,
    spells,
    christmasPassPoints: clampInt(christmasPass.points, 0),
    christmasClaimedTiers,
    christmasPurchasedShop,
    muted: Boolean(progress.muted),
  };
}

export function buildProfileSignature(input: {
  uid: string;
  progress: PlayerProgress;
  wallet: WalletSnapshot;
  candyWallet: CandyWalletSnapshot;
  christmasPass: ChristmasPassState;
}): string {
  return JSON.stringify(buildProfileDocumentFields(input));
}

function serializeUnitDoc(uid: string, item: InventoryItemRecord) {
  const cd =
    item.attackCooldownSec && Number.isFinite(item.attackCooldownSec) && item.attackCooldownSec > 0
      ? Number(Math.max(0.02, Math.min(3600, item.attackCooldownSec)).toFixed(3))
      : Number((1 / Math.max(0.05, item.attackSpeed || 1)).toFixed(3));
  const unitIndex = VALID_INDEX_REGEX.test(item.unitIndex)
    ? item.unitIndex.slice(0, 16)
    : `#${String(Math.max(1, item.unitIndexNum)).padStart(3, '0')}`;

  return {
    ownerUid: uid,
    instanceId: item.instanceId.slice(0, 64),
    unitId: item.unitId.slice(0, 48),
    unitIndex,
    unitIndexNum: Math.max(1, Math.floor(item.unitIndexNum)),
    originOwnerId: String(item.originOwnerId || uid).slice(0, 128) || uid,
    originIndex: String(item.originIndex || unitIndex).slice(0, 16) || unitIndex,
    level: Math.max(1, Math.min(1000, Math.floor(item.level))),
    attackCooldownSec: cd,
    bound: Boolean(item.bound),
    acquiredAt: Math.max(0, Math.floor(item.acquiredAt || Date.now())),
  };
}

export function buildUnitSignature(item: InventoryItemRecord): string {
  return `${item.unitId}:${item.unitIndexNum}:${item.level}:${item.attackCooldownSec ?? ''}:${item.bound ? 1 : 0}`;
}

export async function savePlayerProfileToFirestore(input: {
  user: User;
  progress: PlayerProgress;
  wallet: WalletSnapshot;
  candyWallet: CandyWalletSnapshot;
  christmasPass: ChristmasPassState;
  profileExists: boolean;
  cookieAccepted: boolean;
}): Promise<void> {
  const uid = input.user.uid;
  if (!uid || !VALID_UID_REGEX.test(uid)) return;

  const profileRef = doc(db, 'players', uid);
  const fields = buildProfileDocumentFields({
    uid,
    progress: input.progress,
    wallet: input.wallet,
    candyWallet: input.candyWallet,
    christmasPass: input.christmasPass,
  });

  if (!input.profileExists) {
    let existsNow = false;
    try {
      const snap = await getDocFromServer(profileRef);
      existsNow = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `players/${uid}`);
    }

    if (!existsNow) {
      try {
        await setDoc(profileRef, {
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `players/${uid}`);
      }
      try {
        await syncPrivateAccountDoc(input.user, input.cookieAccepted);
      } catch (err) {
        console.warn('Non-fatal private account sync error:', err);
      }
      return;
    }
  }

  try {
    await updateDoc(profileRef, {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `players/${uid}`);
  }
}

export async function syncPrivateAccountDoc(
  user: User,
  cookieAccepted: boolean,
): Promise<void> {
  const uid = user.uid;
  if (!uid || !VALID_UID_REGEX.test(uid)) return;
  const privatePath = `players/${uid}/private/account`;
  const privateRef = doc(db, 'players', uid, 'private', 'account');
  const baseFields = {
    ownerUid: uid,
    email: String(user.email || '').slice(0, 160),
    displayName: String(user.displayName || '').slice(0, 80),
    photoUrl: String(user.photoURL || '').slice(0, 320),
    cookieConsentAccepted: Boolean(cookieAccepted),
    cookieConsentAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  };

  try {
    const existing = await getDocFromServer(privateRef);
    if (!existing.exists()) {
      await setDoc(privateRef, {
        ...baseFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateRef, {
        ...baseFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function syncPlayerUnitsDiffToFirestore(
  uid: string,
  inventory: InventoryItemRecord[],
  prevSignatures: Map<string, string>,
  options?: {
    allowMassDelete?: boolean;
    onChunkCommitted?: (committed: Map<string, string>) => void;
  },
): Promise<Map<string, string>> {
  if (!uid || !VALID_UID_REGEX.test(uid)) return prevSignatures;

  const nextSignatures = new Map<string, string>();
  const upsertOps: Array<
    | { kind: 'set'; instanceId: string; sig: string; data: ReturnType<typeof serializeUnitDoc> }
    | { kind: 'update'; instanceId: string; sig: string; data: ReturnType<typeof serializeUnitDoc> }
  > = [];
  const deleteOps: Array<{ kind: 'delete'; instanceId: string }> = [];

  for (const item of inventory) {
    if (!item.instanceId || item.instanceId.length < 3 || !VALID_UID_REGEX.test(item.instanceId)) {
      continue;
    }
    const sig = buildUnitSignature(item);
    nextSignatures.set(item.instanceId, sig);
    const prevSig = prevSignatures.get(item.instanceId);
    if (!prevSig) {
      upsertOps.push({ kind: 'set', instanceId: item.instanceId, sig, data: serializeUnitDoc(uid, item) });
    } else if (prevSig !== sig) {
      upsertOps.push({ kind: 'update', instanceId: item.instanceId, sig, data: serializeUnitDoc(uid, item) });
    }
  }

  for (const oldId of prevSignatures.keys()) {
    if (!nextSignatures.has(oldId)) {
      deleteOps.push({ kind: 'delete', instanceId: oldId });
    }
  }

  // Anti-wipe guard: refuse unconfirmed mass deletion of existing cloud units
  if (
    deleteOps.length > 25 &&
    !options?.allowMassDelete &&
    nextSignatures.size < Math.floor(prevSignatures.size * 0.6)
  ) {
    throw new Error(
      `Đã chặn xóa hàng loạt ${deleteOps.length} Unit trên Cloud để bảo vệ dữ liệu.`,
    );
  }

  const ops = [...upsertOps, ...deleteOps];
  if (ops.length === 0) {
    return nextSignatures;
  }

  const workingSignatures = new Map(prevSignatures);

  // Commit in chunks of <= 400 batch operations
  for (let i = 0; i < ops.length; i += 400) {
    const chunk = ops.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const ref = doc(db, 'players', uid, 'units', op.instanceId);
      if (op.kind === 'set') {
        batch.set(ref, { ...op.data, updatedAt: serverTimestamp() });
      } else if (op.kind === 'update') {
        batch.update(ref, {
          level: op.data.level,
          attackCooldownSec: op.data.attackCooldownSec,
          bound: op.data.bound,
          unitIndex: op.data.unitIndex,
          unitIndexNum: op.data.unitIndexNum,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.delete(ref);
      }
    }
    try {
      await batch.commit();
      for (const op of chunk) {
        if (op.kind === 'delete') {
          workingSignatures.delete(op.instanceId);
        } else {
          workingSignatures.set(op.instanceId, op.sig);
        }
      }
      options?.onChunkCommitted?.(new Map(workingSignatures));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `players/${uid}/units`);
    }
  }

  return nextSignatures;
}

export function sanitizeCloudSavePayload(
  uid: string,
  raw: Record<string, unknown>,
  fallbackName?: string | null,
): CloudPlayerSave {
  const rawUnits = Array.isArray(raw.units) ? raw.units : [];
  const units: InventoryItemRecord[] = [];
  const seenIds = new Set<string>();
  for (const rawUnit of rawUnits) {
    if (!rawUnit || typeof rawUnit !== 'object') continue;
    const item = reconstructInventoryItem(uid, rawUnit as Record<string, unknown>);
    if (item && !seenIds.has(item.instanceId)) {
      seenIds.add(item.instanceId);
      units.push(item);
    }
  }
  units.sort((a, b) => a.unitIndexNum - b.unitIndexNum);
  const maxUnitIndexNum = units.reduce((acc, it) => Math.max(acc, it.unitIndexNum), 0);
  const cleanName = String(raw.playerName || fallbackName || 'Chỉ Huy').trim() || 'Chỉ Huy';

  return {
    ownerUid: uid,
    playerName: cleanName.slice(0, 24),
    coins: clampInt(raw.coins, 0),
    gemsAvailable: clampInt(raw.gemsAvailable, 0),
    candyBalance: clampInt(raw.candyBalance, 0),
    totalCandyEarned: clampInt(raw.totalCandyEarned, 0),
    totalCandySpent: clampInt(raw.totalCandySpent, 0),
    dailyEarned: clampInt(raw.dailyEarned, 0),
    dailyCheckinClaimed: Boolean(raw.dailyCheckinClaimed),
    nextUnitIndex: Math.max(clampInt(raw.nextUnitIndex, 1), maxUnitIndexNum + 1),
    bestWave: clampInt(raw.bestWave, 0),
    christmasBestWave: clampInt(raw.christmasBestWave, 0),
    christmasWins: clampInt(raw.christmasWins, 0),
    totalWins: clampInt(raw.totalWins, 0),
    selectedMapId: sanitizeMapId(raw.selectedMapId),
    equippedUnits: sanitizeEquippedUnits(raw.equippedUnits),
    spells: sanitizeSpells(raw.spells),
    christmasPassPoints: clampInt(raw.christmasPassPoints, 0),
    christmasClaimedTiers: Array.isArray(raw.christmasClaimedTiers)
      ? raw.christmasClaimedTiers.map((n) => clampInt(n, 1, 100)).slice(0, 20)
      : [],
    christmasPurchasedShop: Array.isArray(raw.christmasPurchasedShop)
      ? raw.christmasPurchasedShop
          .map((id) => String(id || '').slice(0, 48))
          .filter((id): id is UnitId => VALID_UNIT_ID_REGEX.test(id) && id in UNITS)
          .slice(0, 20)
      : [],
    muted: Boolean(raw.muted),
    units,
  };
}

export interface PortableCloudBackupEnvelope {
  app: 'toilet-defense-3d';
  schemaVersion: 1;
  exportedAt: number;
  sourceEmail?: string | null;
  save: CloudPlayerSave;
}

export function exportCloudSaveBackupJson(
  save: CloudPlayerSave,
  sourceEmail?: string | null,
): string {
  const payload: PortableCloudBackupEnvelope = {
    app: 'toilet-defense-3d',
    schemaVersion: 1,
    exportedAt: Date.now(),
    sourceEmail: sourceEmail || null,
    save,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseCloudSaveBackupJson(
  rawText: string,
  targetUid: string,
  fallbackName?: string | null,
): CloudPlayerSave {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File sao lưu không phải JSON hợp lệ.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Định dạng file sao lưu không hợp lệ.');
  }
  const obj = parsed as Record<string, unknown>;
  const saveRaw =
    obj.app === 'toilet-defense-3d' && obj.save && typeof obj.save === 'object'
      ? (obj.save as Record<string, unknown>)
      : obj;

  if (!('coins' in saveRaw) && !('units' in saveRaw) && !('bestWave' in saveRaw)) {
    throw new Error('File JSON không chứa dữ liệu người chơi Toilet Defense 3D.');
  }

  return sanitizeCloudSavePayload(targetUid, saveRaw, fallbackName);
}


import assert from 'assert';
import { TradeStore } from '../server/tradeStore';
import { verifyFirebaseIdToken } from '../server/firebaseAuth';

async function runTests() {
  const store = new TradeStore(() => {});
  const uid = 'google_uid_test_12345';

  store.registerPlayer(uid, 'OldName');
  const hydrated = await store.hydratePlayerFromCloudSave(uid, {
    playerName: 'GoogleCommander',
    coins: 12345,
    gemsAvailable: 789,
    candyBalance: 450,
    totalCandyEarned: 900,
    totalCandySpent: 450,
    dailyEarned: 120,
    dailyCheckinClaimed: true,
    nextUnitIndex: 6,
    bestWave: 42,
    christmasBestWave: 35,
    christmasWins: 2,
    christmasPassPoints: 25,
    christmasClaimedTiers: [1, 2],
    christmasPurchasedShop: ['nutcracker_cameraman'],
    spells: {
      meteor_strike: 3,
      time_freeze: 2,
      cash_boost: 1,
      heal_citadel: 4,
    },
    units: [
      {
        instanceId: 'itm_saved_001',
        unitId: 'dj_tv_man',
        unitIndex: '#001',
        unitIndexNum: 1,
        originOwnerId: uid,
        originIndex: '#001',
        level: 5,
        attackCooldownSec: 0.4,
        bound: false,
        acquiredAt: 1700000000000,
      },
      {
        instanceId: 'itm_saved_005',
        unitId: 'glitch_converter',
        unitIndex: '#005',
        unitIndexNum: 5,
        originOwnerId: uid,
        originIndex: '#005',
        level: 3,
        attackCooldownSec: 0.02,
        bound: false,
        acquiredAt: 1700000001000,
      },
    ],
  });

  assert.strictEqual(hydrated.hydrated, true, 'First cloud hydration must apply');
  assert.strictEqual(hydrated.wallet.coins, 12345);
  assert.strictEqual(hydrated.wallet.gemsAvailable, 789);
  assert.strictEqual(hydrated.wallet.candy, 450);
  assert.strictEqual(hydrated.wallet.dailyCheckinClaimed, true);
  assert.strictEqual(hydrated.wallet.nextUnitIndex, 6);
  assert.strictEqual(hydrated.wallet.spells.meteor_strike, 3);
  assert.strictEqual(hydrated.candyWallet.christmasWins, 2);
  assert.deepStrictEqual(hydrated.passState.claimedTiers, [1, 2]);
  assert.strictEqual(hydrated.inventory.length, 2);
  assert.strictEqual(hydrated.inventory[0].unitId, 'dj_tv_man');
  assert.strictEqual(hydrated.inventory[1].unitId, 'glitch_converter');

  // Second hydration attempt in the same active server session must be ignored (no stale overwrite)
  const second = await store.hydratePlayerFromCloudSave(uid, {
    playerName: 'StaleOverwrite',
    coins: 1,
    gemsAvailable: 0,
  });
  assert.strictEqual(second.hydrated, false);
  assert.strictEqual(second.wallet.coins, 12345);

  // Best wave & wealth leaderboard must reflect hydrated cloud save immediately
  const lb = store.getLeaderboard(uid);
  assert.strictEqual(lb.myEntry?.bestWave, 42, 'Hydrated bestWave must appear on leaderboard');
  const wealthCoins = store.getWealthLeaderboard(uid, 'coins');
  assert.strictEqual(wealthCoins.myEntry?.coins, 12345, 'Hydrated coins must appear on wealth leaderboard');

  // forceRestore=true must allow restoring >250 units (e.g. 260 units) without 120/200 truncation
  const bulkUnits = Array.from({ length: 260 }, (_, idx) => ({
    instanceId: `itm_bulk_${idx + 1}`,
    unitId: (idx % 2 === 0 ? 'dj_tv_man' : 'glitch_converter') as 'dj_tv_man' | 'glitch_converter',
    unitIndex: `#${String(idx + 1).padStart(3, '0')}`,
    unitIndexNum: idx + 1,
    originOwnerId: uid,
    originIndex: `#${String(idx + 1).padStart(3, '0')}`,
    level: (idx % 5) + 1,
    attackCooldownSec: null,
    bound: false,
    acquiredAt: 1700000000000 + idx,
  }));
  const forced = await store.hydratePlayerFromCloudSave(uid, {
    playerName: 'GoogleCommanderRestored',
    coins: 99999,
    gemsAvailable: 4321,
    candyBalance: 888,
    bestWave: 67,
    selectedMapId: 'city_avenue',
    nextUnitIndex: 261,
    forceRestore: true,
    units: bulkUnits,
  });
  assert.strictEqual(forced.hydrated, true, 'forceRestore=true must re-hydrate an active session');
  assert.strictEqual(forced.wallet.coins, 99999);
  assert.strictEqual(forced.wallet.gemsAvailable, 4321);
  assert.strictEqual(forced.inventory.length, 260, 'All 260 units must hydrate without 120/200 truncation');
  assert.strictEqual(store.getLeaderboard(uid).myEntry?.bestWave, 67);

  // Malformed Firebase token must reject cleanly
  let rejected = false;
  try {
    await verifyFirebaseIdToken('not.a.valid.jwt');
  } catch {
    rejected = true;
  }
  assert.strictEqual(rejected, true, 'Invalid ID token must be rejected');

  // Auto Admin session grant for verified admin email + clean revocation for non-admin accounts
  const adminSess = store.grantEmailAdminSession(uid, 'emzailongdieuhai@gmail.com', '127.0.0.1', 'test-suite');
  assert.strictEqual(adminSess.role, 'SUPER_ADMIN');
  assert.ok(adminSess.adminToken.startsWith('adm_'), 'Admin token should be generated');
  const verifiedAdmin = store.verifyAdminToken(uid, adminSess.adminToken);
  assert.strictEqual(verifiedAdmin.playerId, uid);

  store.revokeAdminSessionsForPlayer(uid);
  let revokedDenied = false;
  try {
    store.verifyAdminToken(uid, adminSess.adminToken);
  } catch {
    revokedDenied = true;
  }
  assert.strictEqual(revokedDenied, true, 'Revoked admin session must be rejected');

  console.log('[PASS] Per-player cloud hydration, unlimited unit sync, anti-overwrite guard, forceRestore, Firebase token, and Admin email session tests passed!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

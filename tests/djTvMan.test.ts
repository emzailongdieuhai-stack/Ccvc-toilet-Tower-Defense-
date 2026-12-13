import assert from 'node:assert/strict';
import {
  GEM_GACHA_COST_MULTI,
  GEM_GACHA_COST_SINGLE,
  GEM_GACHA_POOL,
  getDjTvManBuffAtLevel,
  getUnitMaxLevel,
  rollGachaUnit,
  rollGemRandomUnit,
  UNIT_SKILLS,
  UNITS,
} from '../src/game/catalog';
import { TradeError, TradeStore } from '../server/tradeStore';

async function runDjTvManTestSuite() {
  // 1. Validate Dj Tv Man unit stats & sell price invariant
  const dj = UNITS.dj_tv_man;
  assert.ok(dj, 'UNITS.dj_tv_man must exist');
  assert.equal(dj.name, 'Dj Tv Man');
  assert.equal(dj.unitClass, 'Booster');
  assert.equal(dj.isBooster, true);
  assert.equal(dj.isGemRandomOnly, true);
  assert.equal(dj.deployCost, 300);
  assert.equal(dj.maxLevel, 5);
  assert.equal(getUnitMaxLevel('dj_tv_man'), 5);
  assert.equal(Math.round(dj.deployCost * 0.5), 150, 'Base sell value must be 150 (0.5x of 300)');
  assert.equal(dj.recruitGemCost, null);
  assert.ok(UNIT_SKILLS.dj_tv_man, 'Dj Tv Man skill must exist');
  assert.equal(UNIT_SKILLS.dj_tv_man.effectType, 'dj_bass_drop');

  // 2. Validate Booster buff scaling across Lv 1..5: CD 3-15%, Damage 4-20%
  for (let lv = 1; lv <= 5; lv++) {
    const buff = getDjTvManBuffAtLevel(lv);
    assert.equal(buff.cdReductionPct, lv * 3, `Lv ${lv} CD reduction must be ${lv * 3}%`);
    assert.equal(buff.damageBoostPct, lv * 4, `Lv ${lv} damage boost must be ${lv * 4}%`);
  }
  assert.deepEqual(getDjTvManBuffAtLevel(1), { cdReductionPct: 3, damageBoostPct: 4 });
  assert.deepEqual(getDjTvManBuffAtLevel(5), { cdReductionPct: 15, damageBoostPct: 20 });

  // 3. Validate Gem Random pool probabilities & 0.1% exact rate for Dj Tv Man
  const totalWeight = GEM_GACHA_POOL.reduce((acc, e) => acc + e.weight, 0);
  assert.equal(totalWeight, 1000, 'GEM_GACHA_POOL weights must sum to 1000 (100.0%)');
  const djEntry = GEM_GACHA_POOL.find((e) => e.unitId === 'dj_tv_man');
  assert.ok(djEntry, 'Dj Tv Man must be present in GEM_GACHA_POOL');
  assert.equal(djEntry.weight, 1, 'Dj Tv Man weight must be 1/1000 (0.1%)');

  // Verify deterministic boundary rolls on rollGemRandomUnit
  assert.equal(rollGemRandomUnit(() => 0.0005), 'dj_tv_man', '0.05% roll hits Dj Tv Man');
  assert.equal(rollGemRandomUnit(() => 0.000999), 'dj_tv_man', '0.0999% roll hits Dj Tv Man');
  assert.notEqual(rollGemRandomUnit(() => 0.001001), 'dj_tv_man', '0.1001% roll misses Dj Tv Man');

  // Verify Dj Tv Man never appears in Coin Random rolls
  for (let i = 0; i < 500; i++) {
    const rolled = rollGachaUnit(() => i / 500);
    assert.notEqual(rolled, 'dj_tv_man', 'Dj Tv Man must be excluded from Coin Random');
  }

  // 4. Server-authoritative TradeStore Gem Random Gacha checks
  const store = new TradeStore(() => {});
  const playerId = 'p_dj_tester';
  const adminId = 'p_dj_admin';
  store.registerPlayer(playerId, 'DjTester');
  store.registerPlayer(adminId, 'DjAdmin');

  // Insufficient gems check (initial gemsAvailable = 0)
  await assert.rejects(
    async () => {
      await store.rollGemsRandom(playerId, 1, 'gem_fail_0');
    },
    (err: unknown) => err instanceof TradeError && err.code === 'INSUFFICIENT_GEMS' && err.statusCode === 400,
    'Must reject with INSUFFICIENT_GEMS when gems balance is below cost',
  );

  // Grant 1,000 Gems via Admin Mail & Claim
  const sent = store.sendAdminMail(adminId, {
    recipientId: playerId,
    title: 'Quỹ Test Gem Random',
    body: 'Cấp Gems kiểm thử Dj Tv Man',
    coins: 0,
    gems: 1000,
    units: [],
    expireHours: 24,
  });
  await store.claimMail(playerId, sent.mailIds[0]);
  assert.equal(store.getWallet(playerId).gemsAvailable, 1000);

  const initialCount = store.getPlayerUnitCount(playerId);

  // Roll x1 (100 Gems)
  const r1 = await store.rollGemsRandom(playerId, 1, 'gem_roll_x1');
  assert.equal(r1.deduplicated, false);
  assert.equal(r1.cost, GEM_GACHA_COST_SINGLE);
  assert.equal(r1.balanceBefore, 1000);
  assert.equal(r1.balanceAfter, 900);
  assert.equal(r1.createdItems.length, 1);
  assert.equal(store.getWallet(playerId).gemsAvailable, 900);
  assert.equal(store.getPlayerUnitCount(playerId), initialCount + 1);

  // Roll x5 (450 Gems)
  const r5 = await store.rollGemsRandom(playerId, 5, 'gem_roll_x5');
  assert.equal(r5.deduplicated, false);
  assert.equal(r5.cost, GEM_GACHA_COST_MULTI);
  assert.equal(r5.balanceBefore, 900);
  assert.equal(r5.balanceAfter, 450);
  assert.equal(r5.createdItems.length, 5);
  assert.equal(store.getWallet(playerId).gemsAvailable, 450);
  assert.equal(store.getPlayerUnitCount(playerId), initialCount + 6);

  // Idempotency retry check
  const retry = await store.rollGemsRandom(playerId, 5, 'gem_roll_x5');
  assert.equal(retry.deduplicated, true);
  assert.equal(store.getWallet(playerId).gemsAvailable, 450);
  assert.equal(store.getPlayerUnitCount(playerId), initialCount + 6);

  console.log('[PASS] Dj Tv Man stats, Booster scaling, 0.1% Gem Random pool, and TradeStore tests passed!');
}

runDjTvManTestSuite().catch((err) => {
  console.error('[FAIL] Dj Tv Man test failed:', err);
  process.exit(1);
});

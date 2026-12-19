import assert from 'node:assert/strict';
import {
  ENEMIES,
  generateNightmareWaveConfig,
  getUnitStatsAtLevel,
  MAPS,
  NIGHTMARE_ABYSS_CRATE_COST,
  NIGHTMARE_CRATES,
  NIGHTMARE_PASS_TIERS,
  NIGHTMARE_SHADOW_CRATE_COST,
  NIGHTMARE_SHOP_ITEMS,
  NIGHTMARE_TOTAL_WAVES,
  NIGHTMARE_WIN_SHARDS,
  rollNightmareCrateUnit,
  UNITS,
  UNIT_SKILLS,
} from '../src/game/catalog';
import { TradeError, TradeStore } from '../server/tradeStore';

async function runNightmareEventTestSuite() {
  // 1. Validate all 15 Nightmare units, skills, and preserved legacy units
  const nightmareUnits = Object.values(UNITS).filter((u) => u.eventTag === 'Nightmare');
  assert.equal(nightmareUnits.length, 15, 'Phải có đầy đủ 15 Unit sự kiện Nightmare');

  for (const u of nightmareUnits) {
    assert.ok(UNIT_SKILLS[u.id], `Unit Nightmare ${u.id} phải có kỹ năng riêng trong UNIT_SKILLS`);
  }

  // Legacy Christmas units remain preserved for existing saved Google accounts
  const xmasUnits = Object.values(UNITS).filter((u) => u.eventTag === 'Christmas');
  assert.equal(xmasUnits.length, 15, 'Phải giữ lại 15 Unit Christmas cũ để không mất dữ liệu tài khoản');

  // Santa TV Man Error???!! remains intact
  assert.equal(UNITS.santa_tv_man_error.rarity, 'error');
  assert.equal(UNITS.santa_tv_man_error.baseDamage, 230_000);

  // Check Nightmare Map replaced Christmas map in MAPS
  assert.ok(
    MAPS.some((m) => m.id === 'nightmare_realm'),
    'MAPS phải chứa bản đồ nightmare_realm',
  );
  assert.ok(
    !MAPS.some((m) => m.id === 'christmas_wonderland'),
    'MAPS không còn hiển thị christmas_wonderland',
  );

  // Check Lv5 Nightmare stat overrides
  const abyssLv5 = getUnitStatsAtLevel('titan_abyss_overlord', 5);
  assert.equal(abyssLv5.damage, 850_000, 'Titan Abyss Overlord Lv5 phải đạt 850,000 DMG');
  assert.equal(abyssLv5.range, 60, 'Titan Abyss Overlord Lv5 phải đạt Range 60');

  const eclipseLv5 = getUnitStatsAtLevel('titan_blood_eclipse', 5);
  assert.equal(eclipseLv5.damage, 480_000, 'Titan Blood Eclipse Lv5 phải đạt 480,000 DMG');

  const sovereignLv5 = getUnitStatsAtLevel('nightmare_sovereign_titan', 5);
  assert.equal(sovereignLv5.damage, 720_000, 'Nightmare Sovereign Titan Lv5 phải đạt 720,000 DMG');

  // Verify Shadow & Abyss crate probabilities sum strictly to 100%
  const shadowSum = NIGHTMARE_CRATES.shadow.pool.reduce((s, e) => s + e.probabilityPct, 0);
  const abyssSum = NIGHTMARE_CRATES.abyss.pool.reduce((s, e) => s + e.probabilityPct, 0);
  assert.ok(Math.abs(shadowSum - 100) < 1e-6, `Shadow Crate tổng tỷ lệ phải = 100% (hiện tại ${shadowSum})`);
  assert.ok(Math.abs(abyssSum - 100) < 1e-6, `Abyss Crate tổng tỷ lệ phải = 100% (hiện tại ${abyssSum})`);

  // Verify Wave 50 Final Boss: nightmare_eclipse_boss = 650M HP
  assert.equal(ENEMIES.nightmare_eclipse_boss.maxHp, 650_000_000);
  const w50 = generateNightmareWaveConfig(NIGHTMARE_TOTAL_WAVES);
  assert.equal(w50.waveNumber, 50);
  assert.ok(w50.groups.some((g) => g.enemyType === 'nightmare_eclipse_boss' && g.count >= 1));

  // Statistical sanity check on deterministic weighted RNG
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const counts: Record<string, number> = {};
  for (let i = 0; i < 10_000; i++) {
    const id = rollNightmareCrateUnit('shadow', rng);
    counts[id] = (counts[id] || 0) + 1;
  }
  assert.ok(counts.nightmare_cameraman > counts.phantom_speakerman);
  assert.ok(counts.phantom_speakerman > counts.reaper_cameraman);
  assert.ok(counts.reaper_cameraman > counts.dread_tv_man);

  // 2. TradeStore Nightmare economy, +500 Shards victory, crate rolls, Pass & Shop
  const store = new TradeStore(() => {});
  const playerId = 'p_nightmare_tester';
  store.registerPlayer(playerId, 'EclipseTester');

  // Cannot roll before earning shards
  await assert.rejects(
    async () => {
      await store.rollChristmasUnit(playerId, 'shadow', 1, 'nm_fail_0');
    },
    (err: unknown) => err instanceof TradeError && err.code === 'INSUFFICIENT_CANDY',
  );

  // Win Wave 50 of nightmare_realm => +500 Shards
  const ticketWin = store.startMatchTicket(playerId, 'nightmare_realm', false);
  const winResult = await store.completeMatchTicket(playerId, ticketWin, true, 50, 250);
  assert.equal(winResult.candyAwarded, NIGHTMARE_WIN_SHARDS);
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 500);
  assert.equal(store.getCandyBalance(playerId).candyWallet.christmasWins, 1);

  // Top up shards for roll + shop tests
  await store.adjustCandy(playerId, {
    amount: 500,
    source: 'nightmare_bonus',
    requestId: 'req_nm_bonus_1',
  });
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 1000);

  // Roll Shadow x5 (500) & Abyss x1 (200)
  const unitsBefore = store.getPlayerUnitCount(playerId);
  const rollShadow = await store.rollChristmasUnit(playerId, 'shadow', 5, 'nm_roll_shadow_1');
  assert.equal(rollShadow.costCandy, NIGHTMARE_SHADOW_CRATE_COST * 5);
  assert.equal(rollShadow.balanceAfter, 500);
  assert.equal(store.getPlayerUnitCount(playerId), unitsBefore + 5);

  const rollShadowReplay = await store.rollChristmasUnit(playerId, 'shadow', 5, 'nm_roll_shadow_1');
  assert.equal(rollShadowReplay.deduplicated, true);
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 500);

  const rollAbyss = await store.rollChristmasUnit(playerId, 'abyss', 1, 'nm_roll_abyss_1');
  assert.equal(rollAbyss.costCandy, NIGHTMARE_ABYSS_CRATE_COST);
  assert.equal(rollAbyss.balanceAfter, 300);

  // Claim Nightmare Pass Tiers (Tier 10, 25, 50, 75 unlocked)
  for (const tier of [10, 25, 50, 75]) {
    const def = NIGHTMARE_PASS_TIERS.find((t) => t.tier === tier)!;
    const claimed = await store.claimChristmasPassTier(playerId, tier);
    assert.equal(claimed.item.unitId, def.unitId);
  }

  // Buy Nightmare Shop exclusive unit (Titan Blood Eclipse, 350 Shards)
  await store.adjustCandy(playerId, { amount: 200, source: 'nm_shop_fund', requestId: 'req_nm_shop' });
  const shopItem = NIGHTMARE_SHOP_ITEMS[0];
  const bought = await store.purchaseChristmasShopUnit(playerId, shopItem.unitId, 'candy');
  assert.equal(bought.item.unitId, shopItem.unitId);
  assert.ok(bought.passState.purchasedShopUnits.includes(shopItem.unitId));

  console.log(
    `[PASS] Nightmare Event verification passed! 15 Nightmare units, Wave 50 Boss (${ENEMIES.nightmare_eclipse_boss.maxHp.toLocaleString()} HP), +500 Shards win, crates/pass/shop & legacy data preserved.`,
  );
}

runNightmareEventTestSuite().catch((err) => {
  console.error('[FAIL] Nightmare Event test failed:', err);
  process.exit(1);
});

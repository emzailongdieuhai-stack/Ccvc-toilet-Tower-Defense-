import assert from 'node:assert/strict';
import {
  CHRISTMAS_CRATES,
  CHRISTMAS_KRAMPUS_CRATE_COST,
  CHRISTMAS_PASS_TIERS,
  CHRISTMAS_SHOP_ITEMS,
  CHRISTMAS_SNOW_CRATE_COST,
  CHRISTMAS_TOTAL_WAVES,
  CHRISTMAS_WIN_CANDY,
  ENEMIES,
  generateChristmasWaveConfig,
  getUnitStatsAtLevel,
  rollChristmasCrateUnit,
  UNITS,
  UNIT_SKILLS,
} from '../src/game/catalog';
import { TradeError, TradeStore } from '../server/tradeStore';

async function runChristmasEventTestSuite() {
  // 1. Validate all 15 Christmas units, skills, stats, and crate weights
  const xmasUnits = Object.values(UNITS).filter((u) => u.eventTag === 'Christmas');
  assert.equal(xmasUnits.length, 15, 'Phải có đầy đủ 15 Unit sự kiện Christmas');

  for (const u of xmasUnits) {
    assert.ok(UNIT_SKILLS[u.id], `Unit ${u.id} phải có kỹ năng riêng trong UNIT_SKILLS`);
  }

  // Verify exact cited unit stats
  assert.equal(UNITS.snowglobe_tv_man.baseDamage, 25_000);
  assert.equal(UNITS.snowglobe_tv_man.baseFireRate, 2.0); // 0.5s cooldown
  assert.equal(UNITS.coal_cameraman.baseDamage, 25_000);
  assert.equal(UNITS.coal_cameraman.baseRange, 45);
  assert.equal(UNITS.krampus_cameraman.baseDamage, 25_000);
  assert.equal(UNITS.krampus_cameraman.baseFireRate, 2.0); // 0.5s cooldown
  assert.equal(UNIT_SKILLS.titan_yeti_tv_man.cooldownSec, 200);
  assert.equal(UNIT_SKILLS.titan_yeti_tv_man.durationSec, 20);
  assert.equal(UNIT_SKILLS.titan_yeti_tv_man.bossSlowFactor, 0.75);
  assert.equal(UNIT_SKILLS.titan_yeti_tv_man.vulnerabilityBonus, 0.25);

  const krampusLv5 = getUnitStatsAtLevel('titan_krampus', 5);
  assert.equal(krampusLv5.damage, 630_000, 'Titan Krampus Max Lv5 phải đạt 630,000 DMG');
  assert.equal(krampusLv5.range, 56, 'Titan Krampus Max Lv5 phải đạt Range 56');
  assert.equal(krampusLv5.fireRate, 0.67, 'Titan Krampus Max Lv5 cooldown 1.5s (0.67/s)');

  const northernLv5 = getUnitStatsAtLevel('northern_titan_clockman', 5);
  assert.equal(northernLv5.damage, 56_000, 'Northern Titan Clockman Max Lv5 phải đạt 56,000 DMG');
  assert.equal(northernLv5.range, 52, 'Northern Titan Clockman Max Lv5 phải đạt Range 52');
  assert.equal(northernLv5.fireRate, 2.5, 'Northern Titan Clockman Max Lv5 cooldown 0.4s -> 140k DPS');
  assert.equal(Math.round(northernLv5.damage * northernLv5.fireRate), 140_000);

  // Verify Snow & Krampus crate probabilities sum strictly to 100%
  const snowSum = CHRISTMAS_CRATES.snow.pool.reduce((s, e) => s + e.probabilityPct, 0);
  const krampusSum = CHRISTMAS_CRATES.krampus.pool.reduce((s, e) => s + e.probabilityPct, 0);
  assert.ok(Math.abs(snowSum - 100) < 1e-6, `Snow Crate tổng tỷ lệ phải = 100% (hiện tại ${snowSum})`);
  assert.ok(Math.abs(krampusSum - 100) < 1e-6, `Krampus Crate tổng tỷ lệ phải = 100% (hiện tại ${krampusSum})`);

  // Verify Wave 50 Final Boss: Frost Skull Toilet >= 500M HP
  assert.ok(ENEMIES.frost_skull_boss.maxHp >= 500_000_000, 'Boss Frost Skull Toilet phải có >= 500M HP');
  const w50 = generateChristmasWaveConfig(CHRISTMAS_TOTAL_WAVES);
  assert.equal(w50.waveNumber, 50);
  assert.ok(w50.groups.some((g) => g.enemyType === 'frost_skull_boss' && g.count >= 1));

  // Statistical sanity check on weighted RNG (10,000 deterministic-seed draws)
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const counts: Record<string, number> = {};
  for (let i = 0; i < 10_000; i++) {
    const id = rollChristmasCrateUnit('snow', rng);
    counts[id] = (counts[id] || 0) + 1;
  }
  assert.ok(counts.jolly_cameraman > counts.festive_speakerman);
  assert.ok(counts.festive_speakerman > counts.snowboard_cameraman);
  assert.ok(counts.snowboard_cameraman > counts.snowglobe_tv_man);

  // 2. TradeStore Server Economy, +500 Candy Victory Reward, Roll ACID & Idempotency
  const store = new TradeStore(() => {});
  const playerId = 'p_xmas_tester';
  const otherId = 'p_xmas_other';
  store.registerPlayer(playerId, 'SantaTester');
  store.registerPlayer(otherId, 'ElfTester');

  // Cannot roll before earning Candy
  await assert.rejects(
    async () => {
      await store.rollChristmasUnit(playerId, 'snow', 1, 'xmas_fail_0');
    },
    (err: unknown) => err instanceof TradeError && err.code === 'INSUFFICIENT_CANDY',
  );

  // Win Wave 50 of Christmas Wonderland => +500 Candy Christmas
  const ticketWin = store.startMatchTicket(playerId, 'christmas_wonderland', false);
  const winResult = await store.completeMatchTicket(playerId, ticketWin, true, 50, 200);
  assert.equal(winResult.candyAwarded, CHRISTMAS_WIN_CANDY, 'Thắng Wave 50 phải nhận đúng +500 Candy');
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 500);
  assert.equal(store.getCandyBalance(playerId).candyWallet.christmasWins, 1);

  // Replay ticket must fail
  await assert.rejects(
    async () => {
      await store.completeMatchTicket(playerId, ticketWin, true, 50, 0);
    },
    (err: unknown) => err instanceof TradeError && err.code === 'MATCH_ALREADY_CLAIMED',
  );

  // Partial defeat on Wave 12 => +120 Candy
  const ticketLoss = store.startMatchTicket(playerId, 'christmas_wonderland', false);
  const lossResult = await store.completeMatchTicket(playerId, ticketLoss, false, 12, 50);
  assert.equal(lossResult.candyAwarded, 120);
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 620);

  // /christmas/candy/add idempotency check
  const addRes1 = await store.adjustCandy(playerId, {
    amount: 380,
    source: 'event_bonus',
    requestId: 'req_bonus_1',
  });
  assert.equal(addRes1.deduplicated, false);
  assert.equal(addRes1.candyWallet.candyBalance, 1000);

  const addResReplay = await store.adjustCandy(playerId, {
    amount: 380,
    source: 'event_bonus',
    requestId: 'req_bonus_1',
  });
  assert.equal(addResReplay.deduplicated, true, 'Trùng request_id không được cộng Candy lần 2');
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 1000);

  // Negative Candy debit protection
  await assert.rejects(
    async () => {
      await store.adjustCandy(playerId, {
        amount: -5000,
        source: 'hack_attempt',
        requestId: 'req_neg_hack',
      });
    },
    (err: unknown) => err instanceof TradeError && err.code === 'INSUFFICIENT_CANDY',
  );
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 1000);

  // Roll Snow Crate x5 (500 Candy) & Krampus Crate x1 (200 Candy) + Idempotency check
  const unitsBefore = store.getPlayerUnitCount(playerId);
  const rollSnow = await store.rollChristmasUnit(playerId, 'snow', 5, 'xmas_roll_snow_1');
  assert.equal(rollSnow.deduplicated, false);
  assert.equal(rollSnow.costCandy, CHRISTMAS_SNOW_CRATE_COST * 5);
  assert.equal(rollSnow.balanceBefore, 1000);
  assert.equal(rollSnow.balanceAfter, 500);
  assert.equal(rollSnow.createdItems.length, 5);
  assert.equal(store.getPlayerUnitCount(playerId), unitsBefore + 5);

  const rollSnowReplay = await store.rollChristmasUnit(playerId, 'snow', 5, 'xmas_roll_snow_1');
  assert.equal(rollSnowReplay.deduplicated, true);
  assert.equal(store.getCandyBalance(playerId).candyWallet.candyBalance, 500);
  assert.equal(store.getPlayerUnitCount(playerId), unitsBefore + 5);

  const rollKrampus = await store.rollChristmasUnit(playerId, 'krampus', 1, 'xmas_roll_krampus_1');
  assert.equal(rollKrampus.costCandy, CHRISTMAS_KRAMPUS_CRATE_COST);
  assert.equal(rollKrampus.balanceAfter, 300);
  assert.equal(store.getChristmasRollHistory(playerId, 10).length, 6);

  // Claim unlocked Pass Tiers (active event is now Nightmare Pass; legacy Christmas units remain preserved in UNITS)
  for (const tier of [10, 25, 50, 75]) {
    const legacyDef = CHRISTMAS_PASS_TIERS.find((t) => t.tier === tier)!;
    assert.ok(UNITS[legacyDef.unitId], `Legacy Christmas unit ${legacyDef.unitId} must remain preserved`);
    const claimed = await store.claimChristmasPassTier(playerId, tier);
    assert.ok(claimed.item.unitId, `Tier ${tier} claim must return a valid unit`);
  }
  await assert.rejects(
    async () => {
      await store.claimChristmasPassTier(playerId, 10);
    },
    (err: unknown) => err instanceof TradeError && err.code === 'TIER_ALREADY_CLAIMED',
  );

  // Shop purchase check (with Candy)
  await store.adjustCandy(playerId, { amount: 200, source: 'shop_fund', requestId: 'req_shop_fund' });
  const shopItem = CHRISTMAS_SHOP_ITEMS[0]; // Titan Santa TV Man (350 Candy)
  const bought = await store.purchaseChristmasShopUnit(playerId, shopItem.unitId, 'candy');
  assert.equal(bought.item.unitId, shopItem.unitId);
  assert.ok(bought.passState.purchasedShopUnits.includes(shopItem.unitId));

  // Leaderboard reflects player rank and stats
  const lb = store.getChristmasLeaderboard(10);
  assert.ok(lb.length >= 1);
  assert.equal(lb[0].playerId, playerId);
  assert.equal(lb[0].bestWave, 50);
  assert.equal(lb[0].wins, 1);

  console.log(
    `[PASS] Christmas Event verification passed! 15 units, Wave 50 Boss (${ENEMIES.frost_skull_boss.maxHp.toLocaleString()} HP), +500 Candy win, ACID & idempotency verified.`,
  );
}

runChristmasEventTestSuite().catch((err) => {
  console.error('[FAIL] Christmas Event test failed:', err);
  process.exit(1);
});

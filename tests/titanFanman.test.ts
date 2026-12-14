import assert from 'node:assert/strict';
import {
  formatCompactDamage,
  GEM_GACHA_POOL,
  getUnitAllSkills,
  getUnitMaxLevel,
  getUnitSkillDamageAtLevel,
  getUnitStatsAtLevel,
  rollGachaUnit,
  rollGemRandomUnit,
  UNIT_SKILLS,
  UNITS,
} from '../src/game/catalog';
import { TradeStore } from '../server/tradeStore';

async function runTitanFanmanTestSuite() {
  // 1. Validate Người Quạt Khổng Lồ unit definition & Lv 5 stats
  const fan = UNITS.titan_fanman;
  assert.ok(fan, 'UNITS.titan_fanman must exist');
  assert.equal(fan.name, 'Người Quạt Khổng Lồ');
  assert.equal(fan.rarity, 'divine');
  assert.equal(fan.isGemRandomOnly, true);
  assert.equal(fan.isTradeable, true);
  assert.equal(fan.status, 'available');
  assert.equal(fan.maxLevel, 5);
  assert.equal(getUnitMaxLevel('titan_fanman'), 5);
  assert.equal(fan.recruitGemCost, null);
  assert.ok((fan.knockbackDistance ?? 0) > 0, 'Titan Fanman must have 360 knockback');

  const maxStats = getUnitStatsAtLevel('titan_fanman', 5);
  assert.equal(maxStats.damage, 35_000_000, 'Lv5 normal damage must be 35,000,000 (35 triệu)');
  assert.equal(formatCompactDamage(maxStats.damage), '35 Triệu');

  // 2. Validate both tornado skills & exact Lv 5 damages
  const primarySkill = UNIT_SKILLS.titan_fanman;
  assert.ok(primarySkill, 'UNIT_SKILLS.titan_fanman must exist');
  assert.equal(primarySkill.name, 'Lốc Xoáy Khổng Lồ');
  assert.equal(primarySkill.effectType, 'fan_giant_tornado');
  assert.equal(getUnitSkillDamageAtLevel('titan_fanman', 5), 75_000_000);

  const allSkills = getUnitAllSkills('titan_fanman');
  assert.equal(allSkills.length, 2, 'Titan Fanman must have 2 active skills');
  const [skill1, skill2] = allSkills;
  assert.equal(skill1.name, 'Lốc Xoáy Khổng Lồ');
  assert.equal(skill1.effectType, 'fan_giant_tornado');
  assert.equal(Math.round(getUnitSkillDamageAtLevel('titan_fanman', 5) * skill1.damageScale), 75_000_000);
  assert.ok((skill1.knockbackDistance ?? 0) > 0);

  assert.equal(skill2.name, 'Lốc Xoáy Liên Hoàn');
  assert.equal(skill2.effectType, 'fan_chain_tornado');
  assert.equal(skill2.requiresForm2, false);
  assert.equal(Math.round(getUnitSkillDamageAtLevel('titan_fanman', 5) * skill2.damageScale), 100_000_000);
  assert.ok((skill2.knockbackDistance ?? 0) > 0);

  // 3. Validate Gem Random pool placement (0.1%) & exclusion from Coin Random
  const totalWeight = GEM_GACHA_POOL.reduce((acc, e) => acc + e.weight, 0);
  assert.equal(totalWeight, 1000, 'GEM_GACHA_POOL weights must sum to 1000');

  const fanEntry = GEM_GACHA_POOL.find((e) => e.unitId === 'titan_fanman');
  assert.ok(fanEntry, 'Titan Fanman must be in GEM_GACHA_POOL');
  assert.equal(fanEntry.weight, 1, 'Titan Fanman weight must be 1/1000 (0.1%)');

  assert.equal(rollGemRandomUnit(() => 0.0005), 'dj_tv_man', 'First 0.1% slice hits Dj Tv Man');
  assert.equal(rollGemRandomUnit(() => 0.0015), 'titan_fanman', 'Second 0.1% slice hits Titan Fanman');
  assert.notEqual(rollGemRandomUnit(() => 0.0025), 'titan_fanman', 'Above 0.2% misses Titan Fanman');

  for (let i = 0; i < 500; i++) {
    const rolled = rollGachaUnit(() => i / 500);
    assert.notEqual(rolled, 'titan_fanman', 'Titan Fanman must be excluded from Coin Random');
  }

  // 4. Verify TradeStore inventory & gem roll compatibility
  const store = new TradeStore(() => {});
  const playerId = 'p_fan_tester';
  const adminId = 'p_fan_admin';
  store.registerPlayer(playerId, 'FanTester');
  store.registerPlayer(adminId, 'FanAdmin');

  const mail = store.sendAdminMail(adminId, {
    recipientId: playerId,
    title: 'Test Titan Fanman',
    body: 'Cấp unit và Gems test',
    coins: 0,
    gems: 500,
    units: [{ unitId: 'titan_fanman', level: 5, quantity: 1 }],
    expireHours: 24,
  });
  await store.claimMail(playerId, mail.mailIds[0]);

  const inv = store.getPlayerInventory(playerId);
  const fanItem = inv.find((item) => item.unitId === 'titan_fanman');
  assert.ok(fanItem, 'Player inventory must contain claimed Titan Fanman');
  assert.equal(fanItem.rarity, 'divine');
  assert.equal(fanItem.level, 5);
  assert.equal(fanItem.bound, false);
  assert.equal(fanItem.damage, 35_000_000);

  const rollRes = await store.rollGemsRandom(playerId, 1, 'fan_gem_roll_check');
  assert.equal(rollRes.createdItems.length, 1);

  console.log('[PASS] Titan Fanman stats, 2 tornado skills, 0.1% Gem Random pool, and TradeStore tests passed!');
}

runTitanFanmanTestSuite().catch((err) => {
  console.error('[FAIL] Titan Fanman test failed:', err);
  process.exit(1);
});

import assert from 'node:assert/strict';
import {
  GEM_GACHA_POOL,
  getUnitAllSkills,
  getUnitMaxLevel,
  getUnitStatsAtLevel,
  rollGachaUnit,
  rollGemRandomUnit,
  UNIT_SKILLS,
  UNITS,
} from '../src/game/catalog';
import { TradeStore } from '../server/tradeStore';

async function runGlitchConverterTestSuite() {
  // 1. Validate Glitch Converter definition, costs, aura passives & Cone AoE
  const gc = UNITS.glitch_converter;
  assert.ok(gc, 'UNITS.glitch_converter must exist');
  assert.equal(gc.name, 'Glitch Converter');
  assert.equal(gc.rarity, 'divine');
  assert.equal(gc.isGemRandomOnly, true);
  assert.equal(gc.isConeAoe, true);
  assert.equal(gc.isTradeable, true);
  assert.equal(gc.status, 'available');
  assert.equal(gc.deployCost, 4000);
  assert.equal(gc.maxLevel, 5);
  assert.equal(getUnitMaxLevel('glitch_converter'), 5);
  assert.equal(gc.recruitGemCost, null);
  assert.equal(gc.auraDamageBoostPct, 50);
  assert.equal(gc.auraCdReductionPct, 25);

  const totalUpgradeCost = gc.upgradeCosts.reduce((sum, c) => sum + c, 0);
  assert.equal(totalUpgradeCost, 500_255, 'Total upgrade cost must equal $500,255');

  // 2. Validate Lv 5 stats (DPS 5,000,000, Range 55, Cooldown 0.02s)
  const lv5 = getUnitStatsAtLevel('glitch_converter', 5);
  assert.equal(lv5.range, 55, 'Range must equal 55');
  assert.equal(lv5.fireRate, 50, 'FireRate must equal 50/s (0.02s cooldown)');
  assert.equal(Number((1 / lv5.fireRate).toFixed(2)), 0.02, 'Cooldown must equal 0.02s');
  assert.equal(lv5.damage * lv5.fireRate, 5_000_000, 'Max DPS must equal 5,000,000');

  // 3. Validate 3 active skills
  const baseSkill = UNIT_SKILLS.glitch_converter;
  assert.ok(baseSkill, 'UNIT_SKILLS.glitch_converter must exist');

  const skills = getUnitAllSkills('glitch_converter');
  assert.equal(skills.length, 3, 'Glitch Converter must have 3 main active skills');

  const [s1, s2, s3] = skills;
  assert.equal(s1.name, 'Lỗi Hóa Hàng Loạt');
  assert.equal(s1.effectType, 'glitch_mass_convert');
  assert.equal(s1.aoeRadius, 40);
  assert.equal(s1.slowFactor, 0.5);

  assert.equal(s2.name, 'Đóng Băng Thời Gian');
  assert.equal(s2.effectType, 'glitch_time_freeze');
  assert.equal(s2.aoeRadius, 35);
  assert.equal(s2.vulnerabilityBonus, 0.2);
  assert.equal(s2.slowFactor, 0.3);
  assert.equal(s2.slowDuration, 2.0);

  assert.equal(s3.name, 'Phản Hồi Lỗi Tối Thượng');
  assert.equal(s3.effectType, 'glitch_ultimate_feedback');
  assert.equal(s3.aoeRadius, 45);
  assert.equal(s3.fixedDamage, 15_000);

  // 4. Validate Gem Random pool (0.1% rate) & Coin Random exclusion
  const totalWeight = GEM_GACHA_POOL.reduce((acc, e) => acc + e.weight, 0);
  assert.equal(totalWeight, 1000, 'GEM_GACHA_POOL weights must sum to 1000');

  const gcEntry = GEM_GACHA_POOL.find((e) => e.unitId === 'glitch_converter');
  assert.ok(gcEntry, 'Glitch Converter must be in GEM_GACHA_POOL');
  assert.equal(gcEntry.weight, 1, 'Glitch Converter weight must be 1/1000 (0.1%)');

  assert.equal(rollGemRandomUnit(() => 0.0005), 'dj_tv_man');
  assert.equal(rollGemRandomUnit(() => 0.0015), 'titan_fanman');
  assert.equal(rollGemRandomUnit(() => 0.0025), 'glitch_converter');
  assert.notEqual(rollGemRandomUnit(() => 0.0035), 'glitch_converter');

  for (let i = 0; i < 500; i++) {
    const rolled = rollGachaUnit(() => i / 500);
    assert.notEqual(rolled, 'glitch_converter', 'Glitch Converter must be excluded from Coin Random');
  }

  // 5. Verify TradeStore inventory & gem roll integration
  const store = new TradeStore(() => {});
  const playerId = 'p_gc_tester';
  const adminId = 'p_gc_admin';
  store.registerPlayer(playerId, 'GcTester');
  store.registerPlayer(adminId, 'GcAdmin');

  const mail = store.sendAdminMail(adminId, {
    recipientId: playerId,
    title: 'Test Glitch Converter',
    body: 'Cấp Glitch Converter và Gems test',
    coins: 0,
    gems: 500,
    units: [{ unitId: 'glitch_converter', level: 5, quantity: 1 }],
    expireHours: 24,
  });
  await store.claimMail(playerId, mail.mailIds[0]);

  const inv = store.getPlayerInventory(playerId);
  const gcItem = inv.find((item) => item.unitId === 'glitch_converter');
  assert.ok(gcItem, 'Player inventory must contain claimed Glitch Converter');
  assert.equal(gcItem.rarity, 'divine');
  assert.equal(gcItem.level, 5);
  assert.equal(gcItem.bound, false);
  assert.equal(gcItem.range, 55);

  const rollRes = await store.rollGemsRandom(playerId, 1, 'gc_gem_roll_check');
  assert.equal(rollRes.createdItems.length, 1);

  console.log('[PASS] Glitch Converter stats, 5M DPS, $500,255 upgrade, 3 skills, 0.1% Gem Random pool, and TradeStore tests passed!');
}

runGlitchConverterTestSuite().catch((err) => {
  console.error('[FAIL] Glitch Converter test failed:', err);
  process.exit(1);
});

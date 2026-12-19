import assert from 'node:assert/strict';
import {
  CHRISTMAS_CRATES,
  GEM_GACHA_POOL,
  getUnitAllSkills,
  getUnitMaxLevel,
  getUnitStatsAtLevel,
  RARITY_META,
  rollChristmasCrateUnit,
  rollGachaUnit,
  UNIT_SKILLS,
  UNITS,
} from '../src/game/catalog';
import { TradeStore } from '../server/tradeStore';

async function runSantaTvManErrorTests() {
  // 1. Validate Error???!! rarity is strictly the highest/rarest tier
  const errMeta = RARITY_META.error;
  assert.ok(errMeta, 'RARITY_META.error must exist');
  assert.equal(errMeta.label, 'Error???!!');
  assert.ok(
    errMeta.rank > RARITY_META.super_divine.rank,
    'Error???!! rarity rank must be strictly higher than Super Divine',
  );

  // 2. Validate Santa Tv Man (santa_tv_man_error) stats & unobtainable status
  const santaErr = UNITS.santa_tv_man_error;
  assert.ok(santaErr, 'UNITS.santa_tv_man_error must exist');
  assert.equal(santaErr.name, 'Santa Tv Man');
  assert.equal(santaErr.rarity, 'error');
  assert.equal(santaErr.baseDamage, 230_000);
  assert.equal(santaErr.status, 'event');
  assert.equal(santaErr.recruitGemCost, null);
  assert.equal(santaErr.isGemRandomOnly, true);
  assert.equal(santaErr.sourceLabel, 'Cách nhận: chưa có');
  assert.equal(getUnitMaxLevel('santa_tv_man_error'), 5);

  const lv1 = getUnitStatsAtLevel('santa_tv_man_error', 1);
  assert.equal(lv1.damage, 230_000);
  assert.equal(
    Math.round(lv1.damage * lv1.fireRate),
    1_500_000,
    'Level 1 DPS must equal 1,500,000',
  );

  // Ensure legacy Santa TV Man (Farm) remains untouched
  assert.equal(UNITS.santa_tv_man.rarity, 'legendary');
  assert.equal(UNITS.santa_tv_man.role, 'Farm Tiền');

  // 3. Validate 2 skills with exact damage and cooldown
  const baseSkill = UNIT_SKILLS.santa_tv_man_error;
  assert.ok(baseSkill, 'UNIT_SKILLS.santa_tv_man_error must exist');

  const skills = getUnitAllSkills('santa_tv_man_error');
  assert.equal(skills.length, 2, 'Santa Tv Man (Error???!!) must have 2 skills');

  const [s1, s2] = skills;
  assert.equal(s1.name, 'Triệu hồi Santa');
  assert.equal(s1.effectType, 'santa_summon_inferno');
  assert.equal(s1.fixedDamage, 35_000_000);
  assert.equal(s1.cooldownSec, 50);

  assert.equal(s2.name, 'Xé rách không gian');
  assert.equal(s2.effectType, 'santa_dimensional_slash');
  assert.equal(s2.fixedDamage, 5_000_000);
  assert.equal(s2.cooldownSec, 15);
  assert.match(s2.description, /địa ngục vào toilet/i);

  // 4. Verify NOT obtainable via Coin Random, Gem Random, or Christmas Crates ("chưa có")
  assert.equal(
    GEM_GACHA_POOL.some((e) => e.unitId === 'santa_tv_man_error'),
    false,
    'Santa Tv Man (Error???!!) must NOT be in GEM_GACHA_POOL',
  );
  for (const crate of Object.values(CHRISTMAS_CRATES)) {
    assert.equal(
      crate.pool.some((e) => e.unitId === 'santa_tv_man_error'),
      false,
      `Santa Tv Man (Error???!!) must NOT be in Christmas crate ${crate.id}`,
    );
  }
  for (let i = 0; i < 1000; i++) {
    const r = i / 1000;
    assert.notEqual(rollGachaUnit(() => r), 'santa_tv_man_error');
    assert.notEqual(rollChristmasCrateUnit('snow', () => r), 'santa_tv_man_error');
  }

  // 5. Verify TradeStore inventory & Cloud Save hydration preserve santa_tv_man_error
  const store = new TradeStore(() => {});
  const uid = 'uid_santa_err_cloud';
  store.registerPlayer(uid, 'ErrorCollector');
  const hydrated = await store.hydratePlayerFromCloudSave(uid, {
    playerName: 'ErrorCollector',
    coins: 5000,
    gemsAvailable: 2000,
    units: [
      {
        instanceId: 'itm_err_001',
        unitId: 'santa_tv_man_error',
        unitIndex: '#999',
        unitIndexNum: 999,
        originOwnerId: uid,
        originIndex: '#999',
        level: 1,
        attackCooldownSec: Number((1 / lv1.fireRate).toFixed(4)),
        bound: false,
        acquiredAt: Date.now(),
      },
    ],
  });
  assert.equal(hydrated.hydrated, true);
  assert.equal(hydrated.inventory.length, 1);
  assert.equal(hydrated.inventory[0].unitId, 'santa_tv_man_error');
  assert.equal(hydrated.inventory[0].rarity, 'error');
  assert.equal(hydrated.inventory[0].name, 'Santa Tv Man');

  console.log(
    '[PASS] Santa Tv Man (Error???!!): 230k DMG, 1.5M DPS, 2 skills (35M/50s & 5M/15s), unobtainable, and cloud hydration verified!',
  );
}

runSantaTvManErrorTests().catch((err) => {
  console.error('[FAIL] Santa Tv Man Error test failed:', err);
  process.exit(1);
});

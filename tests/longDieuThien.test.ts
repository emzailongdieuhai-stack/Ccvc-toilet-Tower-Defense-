import assert from 'node:assert/strict';
import {
  formatCompactDamage,
  getUnitSkillDamageAtLevel,
  getUnitStatsAtLevel,
  UNIT_SKILLS,
  UNITS,
} from '../src/game/catalog';

const unit = UNITS.long_dieu_thien;
assert.ok(unit, 'Long Điếu Thiên must exist in UNITS catalog');
assert.equal(unit.name, 'Long Điếu Thiên');
assert.equal(unit.rarity, 'divine');
assert.equal(unit.status, 'available');

const maxStats = getUnitStatsAtLevel('long_dieu_thien', 5);
assert.equal(maxStats.damage, 500_000_000_000, 'Lv5 damage must equal 500 tỉ');
assert.equal(formatCompactDamage(maxStats.damage), '500 Tỉ');

const skill = UNIT_SKILLS.long_dieu_thien;
assert.ok(skill, 'UNIT_SKILLS.long_dieu_thien must exist');
assert.equal(skill.name, 'Long Hồn Đoạn Hải');
assert.equal(skill.effectType, 'white_dragon_sea_cleave');
assert.equal(skill.maxLevelDamage, 1_250_000_000_000_000);
assert.equal(getUnitSkillDamageAtLevel('long_dieu_thien', 5), 1_250_000_000_000_000);
assert.equal(formatCompactDamage(skill.maxLevelDamage), '1,25 Triệu Tỉ');

// Verify existing Tier formatting did not regress
assert.equal(formatCompactDamage(12_500_000_000_000), '1,25 Vạn Tỉ');
assert.equal(formatCompactDamage(7e25), '7e25');

console.log('longDieuThien.test.ts passed!');

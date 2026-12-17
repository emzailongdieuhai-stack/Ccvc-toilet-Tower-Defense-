import assert from 'node:assert/strict';
import {
  ENEMIES,
  formatRemainingDuration,
  RARITY_META,
  rollChristmasCrateUnit,
  rollGachaUnit,
  rollGemRandomUnit,
  UNITS,
  WEATHER_BOSS_REWARD_COINS,
  WEATHER_BOSS_REWARD_GEMS,
  WEATHER_LIST,
} from '../src/game/catalog';
import { TradeError, TradeStore, TradeStoreEvent } from '../server/tradeStore';

function makeSeededRng(initial = 424242) {
  let seed = initial >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

async function runWeatherAndAnnouncementTests() {
  // 1. Validate >12 weathers, 50M HP Boss Weather metadata, and countdown formatter
  assert.ok(
    WEATHER_LIST.length > 12,
    `Phải có hơn 12 thời tiết khác nhau (hiện tại: ${WEATHER_LIST.length})`,
  );
  assert.equal(formatRemainingDuration(100_000 + 45_000, 100_000), '00:45');
  assert.equal(formatRemainingDuration(100_000 + 15 * 60_000, 100_000), '15:00');
  assert.equal(formatRemainingDuration(100_000 + 3909_000, 100_000), '01:05:09');

  const bossWeathers = WEATHER_LIST.filter((w) => w.spawnsBossHp === 50_000_000);
  assert.ok(bossWeathers.length >= 2, 'Phải có ít nhất 2 thời tiết triệu hồi Quái vật 50M HP');
  assert.equal(ENEMIES.weather_boss_50m.maxHp, 50_000_000);
  assert.equal(WEATHER_BOSS_REWARD_COINS, 50_000);
  assert.equal(WEATHER_BOSS_REWARD_GEMS, 1_000);

  // 2. Validate luckMultiplier boosts high-rarity drop rates across Coin / Gem / Christmas rolls
  const countHighRarity = (luck: number) => {
    const rngA = makeSeededRng(777);
    const rngB = makeSeededRng(888);
    const rngC = makeSeededRng(999);
    let coinRare = 0;
    let gemDivine = 0;
    let xmasRare = 0;

    for (let i = 0; i < 4000; i++) {
      const cu = UNITS[rollGachaUnit(rngA, luck)];
      if (RARITY_META[cu.rarity].rank >= 5) coinRare += 1;

      const gu = UNITS[rollGemRandomUnit(rngB, luck)];
      if (gu.rarity === 'divine' || gu.id === 'dj_tv_man') gemDivine += 1;

      const xu = UNITS[rollChristmasCrateUnit('snow', rngC, luck)];
      if (RARITY_META[xu.rarity].rank >= 5) xmasRare += 1;
    }

    return { coinRare, gemDivine, xmasRare };
  };

  const baseRates = countHighRarity(1);
  const boostedRates = countHighRarity(3.5);
  assert.ok(
    boostedRates.coinRare > baseRates.coinRare,
    `Luck x3.5 phải tăng tỷ lệ ra unit hiếm Coin (${boostedRates.coinRare} vs ${baseRates.coinRare})`,
  );
  assert.ok(
    boostedRates.gemDivine > baseRates.gemDivine,
    `Luck x3.5 phải tăng tỷ lệ ra Divine/Booster Gem (${boostedRates.gemDivine} vs ${baseRates.gemDivine})`,
  );
  assert.ok(
    boostedRates.xmasRare > baseRates.xmasRare,
    `Luck x3.5 phải tăng tỷ lệ ra unit hiếm Christmas (${boostedRates.xmasRare} vs ${baseRates.xmasRare})`,
  );

  // 3. TradeStore Weather activation (custom durationSeconds/minutes per weather), Boss 50M HP reward, & Idempotency
  const events: TradeStoreEvent[] = [];
  const store = new TradeStore((evList) => events.push(...evList));
  const adminId = 'admin_weather_test';
  const playerId = 'player_weather_test';
  store.registerPlayer(adminId, 'AdminMaster');
  store.registerPlayer(playerId, 'CommanderPro');

  const initialWallet = store.getWallet(playerId);
  assert.equal(initialWallet.coins, 500);
  assert.equal(initialWallet.gemsAvailable, 0);

  // Custom 45-second weather activation
  const shortWeather = store.adminSetWeather(adminId, {
    weatherId: 'sunny_clover',
    durationSeconds: 45,
  });
  assert.equal(shortWeather.expiresAt - shortWeather.activatedAt, 45_000);

  const bossWeather = bossWeathers[0];
  const activated = store.adminSetWeather(adminId, { weatherId: bossWeather.id, durationMinutes: 25 });
  assert.equal(activated.weatherId, bossWeather.id);
  assert.equal(activated.expiresAt - activated.activatedAt, 25 * 60_000);
  assert.equal(store.getActiveWeather()?.weatherId, bossWeather.id);
  assert.ok(
    events.some(
      (e) =>
        e.event.type === 'weather:updated' &&
        e.event.weather?.weatherId === bossWeather.id,
    ),
    'Phải broadcast event weather:updated toàn server',
  );

  // Claim 50M HP Boss Kill reward
  const reward = await store.claimWeatherBossReward(playerId, activated.eventId);
  assert.equal(reward.coinsAwarded, 50_000);
  assert.equal(reward.gemsAwarded, 1_000);
  assert.equal(reward.wallet.coins, initialWallet.coins + 50_000);
  assert.equal(reward.wallet.gemsAvailable, initialWallet.gemsAvailable + 1_000);

  // Duplicate claim for same weatherEventId must be rejected
  await assert.rejects(
    () => store.claimWeatherBossReward(playerId, activated.eventId),
    (err: unknown) => err instanceof TradeError && err.code === 'WEATHER_BOSS_ALREADY_CLAIMED',
  );

  store.adminClearWeather(adminId);
  assert.equal(store.getActiveWeather(), null);

  // 4. Global Announcement / Global Message broadcast & clear
  const ann = store.adminSendAnnouncement(adminId, {
    title: 'THÔNG BÁO KHẨN',
    message: 'Boss 50M HP đang càn quét!',
    theme: 'rose',
    durationSeconds: 45,
  });
  assert.equal(ann.title, 'THÔNG BÁO KHẨN');
  assert.equal(ann.theme, 'rose');
  assert.equal(store.getActiveAnnouncement()?.id, ann.id);
  assert.ok(
    events.some(
      (e) => e.event.type === 'announcement:global' && e.event.announcement?.id === ann.id,
    ),
    'Phải broadcast event announcement:global toàn server',
  );

  store.adminClearAnnouncement(adminId);
  assert.equal(store.getActiveAnnouncement(), null);

  console.log('✅ All Weather (14+ types, custom durations, countdown, 50M Boss -> +50k Coin/+1k Gems) & Global Announcement tests passed!');
}

void runWeatherAndAnnouncementTests();

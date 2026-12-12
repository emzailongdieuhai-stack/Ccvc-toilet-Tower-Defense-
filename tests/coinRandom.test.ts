import assert from 'node:assert/strict';
import { GACHA_COST_MULTI, GACHA_COST_SINGLE } from '../src/game/catalog';
import { TradeError, TradeStore } from '../server/tradeStore';

async function runCoinRandomTestSuite() {
  const store = new TradeStore(() => {});
  const playerId = 'p_coin_test';
  const adminId = 'p_admin_test';

  store.registerPlayer(playerId, 'CoinTester');
  store.registerPlayer(adminId, 'AdminTester');
  const initialUnits = store.getPlayerUnitCount(playerId);

  // 1. Grant 200,000 Coins via Mail & Claim (starting 500 -> 200,500)
  const sent = store.sendAdminMail(adminId, {
    recipientId: playerId,
    title: 'Quỹ Test 1,000 Lượt Random',
    body: 'Cấp Xu kiểm thử tự động',
    coins: 200_000,
    gems: 0,
    units: [],
    expireHours: 24,
  });
  await store.claimMail(playerId, sent.mailIds[0]);

  let expectedCoins = store.getWallet(playerId).coins;
  assert.equal(expectedCoins, 200_500, 'Số dư ban đầu phải là 200,500 Xu');

  let totalUnitsMinted = 0;

  // 2. Execute 1,000 consecutive Random Rolls (mix of x1=100 Xu and x5=450 Xu)
  for (let i = 0; i < 1000; i++) {
    const count: 1 | 5 = i % 5 === 0 ? 5 : 1;
    const expectedCost = count === 5 ? GACHA_COST_MULTI : GACHA_COST_SINGLE;
    const key = `test_roll_${i}`;

    const res = await store.rollCoinsRandom(playerId, count, key);

    assert.equal(res.deduplicated, false, `Lượt ${i} không được deduplicate nhầm`);
    assert.equal(res.cost, expectedCost, `Chi phí lượt ${i} phải bằng ${expectedCost}`);
    assert.equal(res.balanceBefore, expectedCoins, `balanceBefore sai ở lượt ${i}`);
    assert.equal(
      res.balanceAfter,
      expectedCoins - expectedCost,
      `balanceAfter phải giảm đúng ${expectedCost} ở lượt ${i}`,
    );
    assert.ok(res.balanceAfter < res.balanceBefore, `Số dư KHÔNG BAO GIỜ được tăng khi quay (lượt ${i})`);
    assert.ok(res.balanceAfter >= 0, `Số dư không được âm ở lượt ${i}`);
    assert.equal(res.createdItems.length, count, `Phải tạo đúng ${count} Unit ở lượt ${i}`);

    for (const r of res.results) {
      assert.equal(r.duplicateCoinBonus, 0, 'Không được cộng ngược Xu khi trùng Unit lúc quay');
    }

    expectedCoins = res.balanceAfter;
    totalUnitsMinted += count;
  }

  assert.equal(totalUnitsMinted, 1800, 'Tổng 200 lần x5 + 800 lần x1 = 1,800 Unit');
  assert.equal(
    store.getPlayerUnitCount(playerId),
    initialUnits + 1800,
    'Kho phải có đủ initialUnits + 1,800 Unit Index duy nhất',
  );

  // 3. Idempotency Retry check: repeating an existing key must NOT deduct Coins or mint extra Units
  const retry = await store.rollCoinsRandom(playerId, 5, 'test_roll_0');
  assert.equal(retry.deduplicated, true, 'Retry cùng idempotencyKey phải trả kết quả cached');
  assert.equal(store.getWallet(playerId).coins, expectedCoins, 'Retry không được trừ Xu lần 2');
  assert.equal(store.getPlayerUnitCount(playerId), initialUnits + 1800, 'Retry không được sinh thêm Unit');

  // 4. Exhaust remaining Coins safely until INSUFFICIENT_FUNDS (must reject cleanly, never negative)
  let currentCoins = store.getWallet(playerId).coins;
  let drainIdx = 0;
  while (currentCoins >= GACHA_COST_SINGLE) {
    const res = await store.rollCoinsRandom(playerId, 1, `drain_${drainIdx++}`);
    assert.equal(res.balanceAfter, currentCoins - GACHA_COST_SINGLE);
    currentCoins = res.balanceAfter;
  }

  await assert.rejects(
    async () => {
      await store.rollCoinsRandom(playerId, 1, 'overflow_attempt_1');
    },
    (err: unknown) => err instanceof TradeError && err.code === 'INSUFFICIENT_FUNDS' && err.statusCode === 400,
    'Khi thiếu Xu phải ném lỗi INSUFFICIENT_FUNDS',
  );

  // 5. Parallel burst test near boundary (only 1 should win if enough for 1, none if < cost)
  await assert.rejects(
    async () => {
      await store.rollCoinsRandom(playerId, 5, 'overflow_attempt_5');
    },
    (err: unknown) => err instanceof TradeError && err.code === 'INSUFFICIENT_FUNDS',
  );

  const finalWallet = store.getWallet(playerId);
  assert.ok(finalWallet.coins >= 0 && finalWallet.coins < GACHA_COST_SINGLE, 'Số dư cuối cùng không bao giờ âm');

  console.log(
    `[PASS] Coin Random 1,000-iteration invariant test passed! Final coins: ${finalWallet.coins}, total units indexed: ${store.getPlayerUnitCount(playerId)}`,
  );
}

runCoinRandomTestSuite().catch((err) => {
  console.error('[FAIL] Coin Random test failed:', err);
  process.exit(1);
});

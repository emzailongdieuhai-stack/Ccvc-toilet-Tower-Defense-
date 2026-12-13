# Kiến Trúc Sự Kiện Giáng Sinh (Christmas Event Architecture)

Tài liệu đặc tả hệ thống **Christmas Event** cho **Toilet Defense 3D**, tách biệt hoàn toàn với hệ thống Coin Random gốc và bảo vệ toàn bộ dòng tiền Candy Christmas / Unit Index bằng giao dịch ACID phía máy chủ.

---

## 1. Danh Mục 15 Unit Giáng Sinh & Kỹ Năng

| Nhóm Nguồn | Unit ID | Tên Hiển Thị | Độ Hiếm | Class | Chỉ Số Nổi Bật / Kỹ Năng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Snow Crate (52.8%)** | `jolly_cameraman` | Jolly Cameraman | Epic | AoE | Bắn pháo tuyết AoE ổn định đầu trận (1,800 base DMG, 3.2m AoE) |
| **Snow Crate (30.0%)** | `festive_speakerman` | Festive Speakerman | Legendary | AoE | Sóng âm Giáng sinh AoE lan rộng 4.5m dọn đám đông |
| **Snow Crate (15.0%)** | `snowboard_cameraman` | Snowboard Cameraman | Mythic | AoE + Slowing | Trượt tuyết gây sát thương AoE 5.0m + Làm chậm 45% (3s) |
| **Snow Crate (2.0%)** | `snowglobe_tv_man` | Snowglobe TV Man | Godly | AoE + Slowing | Quả cầu tuyết: **25,000 DMG**, **0.5s CD**, AoE 6.0m + Slow 55% |
| **Snow Crate (0.2%)** | `titan_yeti_tv_man` | Titan Yeti TV Man | Ultimate | AoE + Line AoE + Slowing | **"Blizzard"** (CD 200s): 20s bão tuyết, đóng băng quái thường, làm chậm Boss 75%, +25% ST nhận vào |
| **Krampus Crate (84.9%)** | `coal_cameraman` | Coal Cameraman | Mythic | Ranged Heavy | Unit than đá, **25,000 DMG**, **Range 45** |
| **Krampus Crate (15.0%)** | `krampus_cameraman` | Krampus Cameraman | Godly | AoE | Tấn công AoE xích quỷ, **25,000 DMG**, **0.5s CD** |
| **Krampus Crate (0.1%)** | `titan_krampus` | Titan Krampus | Celestial | AoE + Splash + Slowing | Mạnh nhất sự kiện — Max Lv5: **630,000 DMG**, **Range 56**, **1.5s CD**, Splash + Slow 65% |
| **Christmas Pass Tier 10** | `hot_cocoa_speakerwoman` | Hot Cocoa Speakerwoman | Epic | Farm | Tạo thu nhập tiền mặt liên tục (+$180/wave & +$25/s) |
| **Christmas Pass Tier 25** | `christmas_lights_speakerman` | Christmas Lights Speakerman | Legendary | AoE | Bắn đèn Giáng sinh nổ diện rộng 4.8m |
| **Christmas Pass Tier 50** | `wreath_camerawoman` | Wreath Camerawoman | Mythic | Line AoE | Xuyên phá toàn bộ quái trên cùng một làn đường |
| **Christmas Pass Tier 75** | `nutcracker_cameraman` | Nutcracker Cameraman | Godly | Single Target | Sát thương đơn mục tiêu cực đại diệt Boss |
| **Christmas Pass Tier 100** | `titan_clockmaker` | Titan Clockmaker | Ultimate | Spawner | Triệu hồi lính + **"Chrono Overwind"**: chậm 50% (8s) & tăng tốc triệu hồi |
| **Robux Shop (599)** | `titan_santa_tv_man` | Titan Santa TV Man | Godly | AoE + Economy | Mưa quà tặng nổ AoE 6.8m + thưởng cash chiến trường |
| **Robux Shop (599)** | `northern_titan_clockman` | Northern Titan Clockman | Godly | AoE + Splash + Slowing | Max Lv5: **56,000 DMG**, **0.4s CD**, **Range 52**, **140,000 DPS**, Splash + Slow |

---

## 2. Lobby Giáng Sinh & Khu Vực Random Riêng

- **3D Scene (`src/game/ThreeEngine.ts`)**:
  - 6 cây thông Noel phủ đèn nháy nhiều màu (`lobbyTwinkleBulbs`), hộp quà tặng quanh sảnh và hệ thống hạt tuyết rơi 3D (`lobbySnowPoints`, `battleSnowPoints`).
  - Khu vực **"Random Unit Christmas"** (`zoneId: 'christmas_gacha'`) đặt tại tọa độ `(10.5, -10.5)` hoàn toàn tách biệt với Cổng Coin Random `(-10.5, -10.5)`.
  - Khi người chơi bước vào khu vực này, `ChristmasRandomModal` tự động bật lên để hiển thị tỷ lệ rơi, nút quay bằng Candy Christmas, kết quả nhận `#index` và lịch sử quay gần nhất.
- **Nhạc nền Giáng sinh (`src/game/audio.ts`)**:
  - Synthesizer vòng lặp giai điệu Giáng sinh (`startChristmasBgm` / `stopChristmasBgm`) khi ở Lobby, có nút bật/tắt nhạc nền độc lập (`setBgmEnabled`) và nút tắt tiếng tổng (`setMuted`).

---

## 3. Lược Đồ Cơ Sở Dữ Liệu SQL (Relational Reference Schema)

```sql
-- 1. Ví Candy Christmas & Thành tích Sự kiện
CREATE TABLE candy_wallets (
  player_id           VARCHAR(64) PRIMARY KEY,
  candy_balance       BIGINT NOT NULL DEFAULT 0 CHECK (candy_balance >= 0),
  total_candy_earned  BIGINT NOT NULL DEFAULT 0,
  total_candy_spent   BIGINT NOT NULL DEFAULT 0,
  christmas_best_wave INT NOT NULL DEFAULT 0,
  christmas_wins      INT NOT NULL DEFAULT 0,
  christmas_pass_pts  INT NOT NULL DEFAULT 0,
  version             BIGINT NOT NULL DEFAULT 1,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Nhật ký Biến động Candy (Idempotency bằng UNIQUE(player_id, request_id))
CREATE TABLE candy_logs (
  id              UUID PRIMARY KEY,
  player_id       VARCHAR(64) NOT NULL REFERENCES candy_wallets(player_id),
  amount_delta    BIGINT NOT NULL CHECK (amount_delta <> 0),
  balance_before  BIGINT NOT NULL CHECK (balance_before >= 0),
  balance_after   BIGINT NOT NULL CHECK (balance_after >= 0),
  source          VARCHAR(64) NOT NULL,
  request_id      VARCHAR(96),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, request_id)
);

-- 3. Lịch sử Quay Rương Giáng Sinh
CREATE TABLE christmas_roll_history (
  id          UUID PRIMARY KEY,
  player_id   VARCHAR(64) NOT NULL,
  crate_type  VARCHAR(16) NOT NULL CHECK (crate_type IN ('snow', 'krampus')),
  unit_id     VARCHAR(64) NOT NULL,
  unit_name   VARCHAR(96) NOT NULL,
  rarity      VARCHAR(24) NOT NULL,
  unit_index  VARCHAR(16) NOT NULL,
  cost_candy  INT NOT NULL CHECK (cost_candy > 0),
  request_id  VARCHAR(96) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Kho Unit Giáng Sinh (Index duy nhất chống dupe)
CREATE TABLE christmas_units (
  instance_id  UUID PRIMARY KEY,
  owner_id     VARCHAR(64) NOT NULL,
  unit_index   VARCHAR(16) NOT NULL,
  unit_id      VARCHAR(64) NOT NULL,
  rarity       VARCHAR(24) NOT NULL,
  level        INT NOT NULL DEFAULT 1,
  event_tag    VARCHAR(32) NOT NULL DEFAULT 'Christmas',
  acquired_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (owner_id, unit_index)
);
```

---

## 4. Đặc Tả API Sự Kiện Giáng Sinh (`/christmas/*`)

Tất cả endpoint xác thực người chơi qua header `x-player-id` và chạy trong khóa bất đồng bộ theo người chơi (`withPlayerLock`) kèm rollback ACID khi có lỗi bất biến.

| Method | Endpoint | Chức Năng | Request / Response Chính |
| :--- | :--- | :--- | :--- |
| `GET` | `/christmas/candy/balance` | Lấy số dư Candy Christmas, tiến trình Pass & 30 log gần nhất | Trả về `{ wallet, candyWallet, passState, logs }` |
| `POST` | `/christmas/candy/add` | Cộng/trừ Candy an toàn từ `matchToken` hoặc Admin, chống âm ví & idempotent theo `request_id` | Body: `{ amount?, source, request_id, matchToken?, won?, waveReached? }` |
| `POST` | `/christmas/roll` | Quay Rương `snow` (`100` Candy/lượt) hoặc `krampus` (`200` Candy/lượt) x1/x5, mint `#index` | Body: `{ crateType: 'snow'\|'krampus', count: 1\|5, request_id }` |
| `GET` | `/christmas/roll/history` | Lấy lịch sử quay Rương Giáng Sinh gần nhất | Query: `?limit=30` -> `{ items }` |
| `GET` | `/christmas/leaderboard` | Bảng xếp hạng thành tích Wave 50 & Tổng Candy kiếm được | Query: `?limit=50` -> `{ entries }` |
| `POST` | `/christmas/pass/claim` | Nhận miễn phí mốc Tier `10 / 25 / 50 / 75 / 100` khi đủ điểm | Body: `{ tier }` |
| `POST` | `/christmas/shop/buy` | Mua `titan_santa_tv_man` hoặc `northern_titan_clockman` bằng Candy/Gems | Body: `{ unitId, currency: 'candy'\|'gems' }` |

---

## 5. Mã Giả Xử Lý Trọng Tâm (Weighted RNG, ACID & Wave 50 Reward)

```text
// 1. Weighted Random Rương Christmas (Server-side only)
function rollChristmasCrate(crateType):
  pool = CHRISTMAS_CRATES[crateType].pool
  // Snow:    [528, 300, 150, 20, 2]   (Sum = 1000 => 52.8%, 30%, 15%, 2%, 0.2%)
  // Krampus: [849, 150, 1]            (Sum = 1000 => 84.9%, 15%, 0.1%)
  r = random() * sum(entry.weight for entry in pool)
  for entry in pool:
    r -= entry.weight
    if r <= 0: return entry.unitId

// 2. Giao dịch Quay Christmas ACID + Idempotency
function rollChristmasUnit(playerId, crateType, count, requestId):
  if cache.has(playerId + ":" + requestId):
    return { ...cache.get(...), deduplicated: true }

  acquirePlayerLock(playerId):
    snapshotWalletAndIndexBackup()
    try:
      cost = crate.costCandySingle * count
      assert(wallet.candy >= cost, "INSUFFICIENT_CANDY")
      wallet.candy -= cost
      assert(wallet.candy >= 0)
      for i in 1..count:
        unitId = rollChristmasCrate(crateType)
        item = mintUnitWithUniqueIndex(playerId, unitId)
        appendRollHistory(...)
      assertAntiDupeIndexInvariant(playerId)
      saveIdempotencyCache(playerId + ":" + requestId, response)
      return response
    catch err:
      rollbackWalletAndInventory(snapshot)
      throw err

// 3. Thưởng +500 Candy Christmas khi thắng Wave 50 (Boss Frost Skull Toilet)
function resolveChristmasMatchReward(ticket, won, waveReached):
  assert(!ticket.consumed)
  ticket.consumed = true
  if won and waveReached >= 50:
    candyAwarded = 500
    wallet.christmasWins += 1
  else:
    candyAwarded = min(490, max(0, waveReached) * 10)
  creditCandyAcid(ticket.playerId, candyAwarded, source="christmas_wave50_victory")
```

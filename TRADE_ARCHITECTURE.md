# Tài Liệu Kiến Trúc Hệ Thống Trade (Vật Phẩm + Gems) & Kinh Tế Map Tử Địa

## 1. Sơ Đồ State Machine Của Trade

```
                    +--------------------+
                    |      PENDING       | (Mời giao dịch, TTL = 30s)
                    +--------------------+
                      |         |        \
        Accept (B)    |         | Reject  \ Timeout 30s
                      v         v          v
  +-----------------------+  CANCELLED   EXPIRED
  |        ACTIVE         |<------------------------+
  | (Thêm/gỡ VP, Đặt Gems |                         |
  |  -> Freeze Gems, TTL  |  Bất kỳ bên nào sửa VP  |
  |        = 60s)         |  hoặc đổi số Gems       |
  +-----------------------+-------------------------+
            |
            | Cả A và B cùng nhấn Lock
            v
  +-----------------------+
  |        LOCKED         | (Không thể sửa VP/Gems khi đang Lock)
  +-----------------------+
            |
            | Cả A và B cùng nhấn Confirm
            v
  +-----------------------+
  |       CONFIRMED       | (Kiểm tra ACID + Row Lock + Optimistic Version)
  +-----------------------+
         /          \
   ACID OK         Lỗi kiểm tra / Âm ví / Disconnected
       v             v
  +---------+   +---------+
  |COMPLETED|   | FAILED  | -> Rollback + Unfreeze Gems + Unlock VP
  +---------+   +---------+

* Mọi trạng thái PENDING / ACTIVE / LOCKED khi hết 60s không tương tác -> EXPIRED (Unfreeze Gems + Unlock VP).
* Khi 1 bên hủy hoặc mất kết nối -> CANCELLED (Unfreeze Gems + Unlock VP).
```

---

## 2. Thiết Kế Database (PostgreSQL / SQL DDL)

```sql
-- 1. Ví Gems & Spell của người chơi (Row-level Lock + Optimistic Locking)
CREATE TABLE wallets (
  player_id       VARCHAR(64) PRIMARY KEY,
  gems_available  BIGINT NOT NULL DEFAULT 0 CHECK (gems_available >= 0),
  gems_frozen     BIGINT NOT NULL DEFAULT 0 CHECK (gems_frozen >= 0),
  version         INTEGER NOT NULL DEFAULT 1,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Kho vật phẩm (Unit instances) chống dupe bằng khóa giao dịch
CREATE TABLE inventory_items (
  instance_id        VARCHAR(64) PRIMARY KEY,
  owner_id           VARCHAR(64) NOT NULL REFERENCES wallets(player_id),
  unit_id            VARCHAR(64) NOT NULL,
  rarity             VARCHAR(16) NOT NULL,
  quantity           INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  estimated_value    INTEGER NOT NULL DEFAULT 0,
  is_bound           BOOLEAN NOT NULL DEFAULT FALSE,
  locked_by_trade_id VARCHAR(64) NULL,
  expires_at         TIMESTAMPTZ NULL
);
CREATE INDEX idx_inv_owner ON inventory_items(owner_id);

-- 3. Bảng phiên Trade chính
CREATE TABLE trades (
  id                VARCHAR(64) PRIMARY KEY,
  player_a_id       VARCHAR(64) NOT NULL REFERENCES wallets(player_id),
  player_b_id       VARCHAR(64) NOT NULL REFERENCES wallets(player_id),
  status            VARCHAR(16) NOT NULL CHECK (status IN (
                      'PENDING','ACTIVE','LOCKED','CONFIRMED','COMPLETED','CANCELLED','EXPIRED','FAILED'
                    )),
  gems_a            BIGINT NOT NULL DEFAULT 0 CHECK (gems_a >= 0 AND gems_a <= 1000000),
  gems_b            BIGINT NOT NULL DEFAULT 0 CHECK (gems_b >= 0 AND gems_b <= 1000000),
  locked_a          BOOLEAN NOT NULL DEFAULT FALSE,
  locked_b          BOOLEAN NOT NULL DEFAULT FALSE,
  confirmed_a       BOOLEAN NOT NULL DEFAULT FALSE,
  confirmed_b       BOOLEAN NOT NULL DEFAULT FALSE,
  fee_rate          NUMERIC(5,4) NOT NULL DEFAULT 0.0500,
  failure_reason    TEXT NULL,
  expires_at        TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Vật phẩm tham gia từng phiên Trade (tối đa 10 slot mỗi bên)
CREATE TABLE trade_items (
  id                BIGSERIAL PRIMARY KEY,
  trade_id          VARCHAR(64) NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  owner_id          VARCHAR(64) NOT NULL,
  instance_id       VARCHAR(64) NOT NULL REFERENCES inventory_items(instance_id),
  unit_id           VARCHAR(64) NOT NULL,
  rarity            VARCHAR(16) NOT NULL,
  quantity          INTEGER NOT NULL DEFAULT 1,
  estimated_value   INTEGER NOT NULL DEFAULT 0,
  UNIQUE (trade_id, instance_id)
);

-- 5. Nhật ký hành động Trade (Audit Logs)
CREATE TABLE trade_logs (
  id                BIGSERIAL PRIMARY KEY,
  trade_id          VARCHAR(64) NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  actor_id          VARCHAR(64) NOT NULL,
  action            VARCHAR(32) NOT NULL,
  detail            TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Lịch sử giao dịch mỗi người chơi (gồm gems_give / gems_receive)
CREATE TABLE trade_history (
  id                BIGSERIAL PRIMARY KEY,
  trade_id          VARCHAR(64) NOT NULL,
  player_id         VARCHAR(64) NOT NULL,
  partner_id        VARCHAR(64) NOT NULL,
  partner_name      VARCHAR(64) NOT NULL,
  items_give        JSONB NOT NULL DEFAULT '[]'::jsonb,
  items_receive     JSONB NOT NULL DEFAULT '[]'::jsonb,
  gems_give         BIGINT NOT NULL DEFAULT 0 CHECK (gems_give >= 0),
  gems_receive      BIGINT NOT NULL DEFAULT 0 CHECK (gems_receive >= 0),
  fee_paid          BIGINT NOT NULL DEFAULT 0 CHECK (fee_paid >= 0),
  status            VARCHAR(16) NOT NULL CHECK (status IN ('SUCCESS','CANCELLED','EXPIRED','FAILED')),
  failure_reason    TEXT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_history_player_time ON trade_history(player_id, created_at DESC);
```

---

## 3. Danh Sách API Endpoints & WebSocket Realtime

Mọi API bảo mật đều yêu cầu header `Authorization: Bearer <sessionToken>`.

### 3.1. Gửi lời mời Trade
- `POST /api/trades/invite`
- Request: `{ "target": "p_2" }` (hoặc tên người chơi)
- Response `201`: `{ "trade": { "id": "tr_...", "status": "PENDING", "sideA": { "gems": 0, ... }, "sideB": { "gems": 0, ... } } }`

### 3.2. Chấp nhận / Từ chối lời mời
- `POST /api/trades/:id/respond`
- Request: `{ "accept": true }`
- Response `200`: `{ "trade": { "id": "tr_...", "status": "ACTIVE", "expiresAt": ... } }`

### 3.3. Thêm / Gỡ vật phẩm (Tối đa 10 slot, chống Bound & Dupe)
- `POST /api/trades/:id/items`
- Request: `{ "action": "add", "instanceId": "itm_abc123" }`
- Response `200`: `{ "trade": { ... }, "inventory": [ ... ] }`

### 3.4. Đặt / Thay đổi số Gems (Freeze / Unfreeze tức thì)
- `POST /api/trades/:id/gems`
- Request: `{ "amount": 120 }`
- Response `200`:
  ```json
  {
    "trade": {
      "id": "tr_a1b2c3",
      "status": "ACTIVE",
      "sideA": { "playerId": "p_1", "gems": 120, "locked": false, "estimatedTotalValue": 145 },
      "sideB": { "playerId": "p_2", "gems": 0, "locked": false, "estimatedTotalValue": 75 }
    },
    "wallet": { "playerId": "p_1", "gemsAvailable": 0, "gemsFrozen": 120, "version": 3 }
  }
  ```

### 3.5. Khóa / Mở khóa & Xác nhận hoàn tất (ACID)
- `POST /api/trades/:id/lock` — Request: `{ "locked": true }`
- `POST /api/trades/:id/confirm` — Response `200`: trả về `trade` (`COMPLETED`), `wallet` (đã trừ/cộng Gems sau phí 5%), `inventory` mới.
- `POST /api/trades/:id/cancel` — Hủy trade, unfreeze toàn bộ Gems và mở khóa vật phẩm.

### 3.6. Lịch sử giao dịch & Chi tiết
- `GET /api/trades/history?page=1&limit=8&status=SUCCESS&hasGems=true&partner=p_2&from=...&to=...`
- `GET /api/trades/history/:tradeId`

### 3.7. Map Tử Địa (+120 Gems) & Cửa hàng Spell
- `POST /api/gameplay/match-start` -> cấp `matchToken` dùng 1 lần.
- `POST /api/gameplay/match-complete` -> `{ "matchToken": "mt_...", "won": true }` -> cộng `+120 Gems` nếu thắng `hell_abyss`.
- `POST /api/spells/buy` -> `{ "spellId": "meteor_strike" }` -> trừ `gemsAvailable`, cộng lượt Spell.

### 3.8. WebSocket Events (`/ws`)
- `trade:invited`, `trade:state`, `trade:closed`, `wallet:updated`.

---

## 4. Pseudocode Luồng Trade Chính & Freeze/Unfreeze Gems

```ts
async function setTradeGems(tradeId, playerId, newAmount) {
  validateIntegerBounds(newAmount, 0, 1_000_000);
  // Khóa tuần tự 2 ví theo thứ tự từ điển min(A,B) -> max(A,B) để chống deadlock
  await withPlayersLock([trade.playerA, trade.playerB], () => {
    const delta = newAmount - side.gems;
    if (delta > 0) {
      assert(wallet.gemsAvailable >= delta, 'INSUFFICIENT_GEMS');
      wallet.gemsAvailable -= delta; // Tạm khóa sang gemsFrozen
      wallet.gemsFrozen += delta;
    } else if (delta < 0) {
      const unfreeze = -delta;
      wallet.gemsFrozen -= unfreeze; // Hoàn trả phần giảm về gemsAvailable
      wallet.gemsAvailable += unfreeze;
    }
    wallet.version += 1;
    side.gems = newAmount;
    resetBothLocksAndConfirms(trade); // Tự động mở khóa 2 bên nếu sửa Gems
  });
}

async function confirmAndSettleACID(tradeId, playerId) {
  await withPlayersLock([trade.playerA, trade.playerB], () => {
    assert(trade.status === 'LOCKED');
    side.confirmed = true;
    if (!bothConfirmed(trade)) return;

    savepoint(walletA, walletB, tradeItems);
    try {
      assert(walletA.version === expectedVerA && walletB.version === expectedVerB);
      assert(walletA.gemsFrozen >= gemsA && walletB.gemsFrozen >= gemsB);
      verifyAllItemsOwnedAndLockedByTrade(trade);

      transferItemsOwnership(trade);
      const feeFromA = Math.floor(gemsA * 0.05);
      const feeFromB = Math.floor(gemsB * 0.05);
      walletA.gemsFrozen -= gemsA;
      walletB.gemsFrozen -= gemsB;
      walletA.gemsAvailable += (gemsB - feeFromB);
      walletB.gemsAvailable += (gemsA - feeFromA);
      walletA.version++; walletB.version++;

      writeTradeHistoryPair(trade, 'SUCCESS', feeFromA, feeFromB);
    } catch (err) {
      rollbackToSavepoint();
      unfreezeGemsAndUnlockItems(trade);
      writeTradeHistoryPair(trade, 'FAILED', err.message);
    }
  });
}
```

---

## 5. Mô Tả UI/UX Luồng Trade & Lịch Sử Giao Dịch

- **Khu vực nhập & đóng băng Gems trong Trade Window (`TradeModal`)**:
  - Chia 2 khung song song: **Bạn đưa (`Bạn đưa: X Gems`)** và **Đối phương đưa (`Đối phương đưa: Y Gems`)**.
  - Hiển thị trực tiếp số dư `Khả dụng` và `Đang đóng băng (Freeze)` theo thời gian thực.
  - Có ô nhập số nguyên + cụm nút nhanh `-10`, `+10`, `+50`, `Max`, tự động validate `>= 0`, `<= Khả dụng + Đang đặt`, `<= 1,000,000`.
  - Hiển thị ước tính tổng giá trị 2 bên và xem trước **Phí giao dịch 5%** + số Gems thực nhận.
  - Khi thay đổi vật phẩm hoặc Gems, cảnh báo & tự động mở khóa 2 bên; cả 2 phải bấm **Khóa Giao Dịch** rồi mới mở nút **Xác Nhận Hoàn Tất**.
- **Màn hình Lịch Sử Giao Dịch (`TradeHistoryModal`)**:
  - Bộ lọc đa điều kiện: tìm theo tên/ID đối tác, trạng thái (`SUCCESS`, `CANCELLED`, `EXPIRED`, `FAILED`), khoảng ngày (`Từ ngày` - `Đến ngày`), checkbox **Chỉ giao dịch có Gems**, kèm phân trang.
  - Nút **Chi tiết** mở modal hiển thị đầy đủ danh sách vật phẩm đã đưa/nhận, `gemsGive`, `gemsReceive`, phí đã trừ và lý do thất bại nếu có.

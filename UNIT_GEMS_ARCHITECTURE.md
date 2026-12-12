# Kiến Trúc Hệ Thống Quản Lý Unit Index (#001...) & Ví Gems — Toilet Defense 3D

Tài liệu thiết kế đầy đủ theo chuẩn sản phẩm cho hệ thống **Danh mục 43 Unit TTD (gồm nhóm St. Patrick's Day 2024)**, **Hệ thống định danh Index duy nhất theo từng người chơi (`#001`, `#002`...)**, **Ví Gems ACID + Giới hạn ngày**, **Cơ chế chống dupe đa tầng**, và **Nhật ký kiểm toán (Audit Logs)**.

---

## 1. Lược Đồ Cơ Sở Dữ Liệu (PostgreSQL DDL)

```sql
-- 1. Danh mục Unit (Unit Catalog)
CREATE TABLE units (
  unit_id         VARCHAR(64) PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  rarity          VARCHAR(24)  NOT NULL CHECK (rarity IN ('common','rare','epic','legendary','mythic','special')),
  meta_tier       VARCHAR(16)  NOT NULL CHECK (meta_tier IN ('S','A','Special','C','D')),
  base_damage     INTEGER      NOT NULL CHECK (base_damage > 0),
  base_range      NUMERIC(5,2) NOT NULL CHECK (base_range > 0),
  attack_speed    NUMERIC(5,2) NOT NULL CHECK (attack_speed > 0),
  ability         TEXT         NOT NULL,
  base_value      INTEGER      NOT NULL CHECK (base_value >= 0),
  is_tradeable    BOOLEAN      NOT NULL DEFAULT TRUE,
  status          VARCHAR(16)  NOT NULL CHECK (status IN ('available','event','removed')),
  event_tag       VARCHAR(64)  NULL, -- VD: 'StPatrick2024', 'Event', NULL
  recruit_gem_cost INTEGER     NULL
);

-- 2. Kho Unit của người chơi với Index duy nhất (#001, #002...)
CREATE TABLE player_units (
  instance_id       VARCHAR(64) PRIMARY KEY,
  owner_id          VARCHAR(64) NOT NULL,
  unit_index_num    INTEGER     NOT NULL CHECK (unit_index_num > 0),
  unit_index        VARCHAR(16) NOT NULL, -- '#001', '#002', ..., '#1000'
  origin_owner_id   VARCHAR(64) NOT NULL, -- Người sở hữu đầu tiên (bất biến)
  origin_index      VARCHAR(16) NOT NULL, -- Index gốc khi đúc (bất biến)
  unit_id           VARCHAR(64) NOT NULL REFERENCES units(unit_id),
  level             INTEGER     NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 5),
  damage            INTEGER     NOT NULL,
  range             NUMERIC(5,2) NOT NULL,
  attack_speed      NUMERIC(5,2) NOT NULL,
  estimated_value   INTEGER     NOT NULL,
  bound             BOOLEAN     NOT NULL DEFAULT FALSE,
  locked_by_trade_id VARCHAR(64) NULL,
  acquired_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Ràng buộc toàn vẹn: mỗi người chơi không thể có 2 unit trùng unit_index_num
  CONSTRAINT uq_player_unit_index UNIQUE (owner_id, unit_index_num)
);

CREATE INDEX idx_player_units_lookup ON player_units (owner_id, unit_index_num);
CREATE INDEX idx_player_units_filter ON player_units (owner_id, unit_id, level);

-- 3. Ví Gems (Row-level lock + Optimistic locking version)
CREATE TABLE wallets (
  player_id             VARCHAR(64) PRIMARY KEY,
  gems_available        BIGINT      NOT NULL DEFAULT 0 CHECK (gems_available >= 0),
  gems_frozen           BIGINT      NOT NULL DEFAULT 0 CHECK (gems_frozen >= 0),
  daily_earned          INTEGER     NOT NULL DEFAULT 0 CHECK (daily_earned >= 0),
  daily_cap             INTEGER     NOT NULL DEFAULT 5000,
  daily_checkin_claimed BOOLEAN     NOT NULL DEFAULT FALSE,
  next_unit_index       INTEGER     NOT NULL DEFAULT 1 CHECK (next_unit_index >= 1),
  version               INTEGER     NOT NULL DEFAULT 1,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Nhật ký kiểm toán Unit & Gems (Audit Logs)
CREATE TABLE logs (
  log_id            VARCHAR(64) PRIMARY KEY,
  category          VARCHAR(16) NOT NULL CHECK (category IN ('UNIT','GEMS')),
  player_id         VARCHAR(64) NOT NULL,
  action            VARCHAR(40) NOT NULL, -- UNIT_ADDED, UNIT_UPGRADED, UNIT_TRANSFERRED_IN/OUT, GEMS_CREDIT/DEBIT/FREEZE/UNFREEZE/TRADE_SETTLE
  unit_instance_id  VARCHAR(64) NULL,
  unit_index        VARCHAR(16) NULL,
  unit_id           VARCHAR(64) NULL,
  event_tag         VARCHAR(64) NULL,
  gems_delta        INTEGER     NOT NULL DEFAULT 0,
  balance_before    BIGINT      NULL,
  balance_after     BIGINT      NULL,
  reason            TEXT        NOT NULL,
  metadata          JSONB       NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_logs_player_time ON logs (player_id, created_at DESC);
CREATE INDEX idx_logs_event_tag ON logs (player_id, event_tag);
```

---

## 2. Quy Tắc Cấp Phát & Đổi Chủ Unit Index

1. **Khi đúc mới Unit cho người chơi `P`** (qua Gacha, Chiêu mộ Catalog, Tân thủ):
   - Khóa hàng `wallets` của `P` (`withPlayerLock`).
   - Lấy `n = wallet.nextUnitIndex`, tăng `wallet.nextUnitIndex = n + 1`.
   - Format `unitIndex = '#' + String(n).padStart(3, '0')` (`#001`..`#999`, `#1000` trở lên giữ nguyên không cắt).
   - Lưu `originOwnerId = P` và `originIndex = unitIndex`.
2. **Khi chuyển quyền sở hữu qua Trade (`A -> B`)**:
   - Áp dụng **Re-index trên kho người nhận (`B`)**:
     - Giải phóng `oldNum` khỏi `ownerIndexCache[A]`.
     - Cấp `newNum = walletB.nextUnitIndex++`, gán `item.unitIndex = formatUnitIndex(newNum)`, `item.ownerId = B`.
     - **Giữ nguyên** `item.originOwnerId` và `item.originIndex` để phục vụ truy vết nguồn gốc và chống dupe.
     - Ghi song song 2 bản ghi kiểm toán: `UNIT_TRANSFERRED_OUT` (cho A kèm `oldIndex`) và `UNIT_TRANSFERRED_IN` (cho B kèm `newIndex` & `originIndex`).

---

## 3. Pseudocode Chống Race Condition, Anti-Dupe & Giao Dịch Gems ACID

```ts
async function upgradePlayerUnitACID(playerId: string, instanceId: string) {
  return withPlayerLock(playerId, async () => {
    const wallet = lockWalletRow(playerId);
    const item = lockInventoryRow(instanceId);

    // 1. Kiểm tra quyền sở hữu & khóa Trade
    if (!item || item.ownerId !== playerId) throw new Error('NOT_OWNER');
    if (item.lockedByTradeId) throw new Error('ITEM_LOCKED');
    if (item.level >= 5) throw new Error('MAX_LEVEL');

    // 2. Kiểm tra số dư dương & không âm ví
    const cost = getUnitUpgradeGemCost(item.rarity, item.level);
    if (wallet.gemsAvailable < cost) throw new Error('INSUFFICIENT_GEMS');

    // 3. Savepoint & Cập nhật nguyên tử
    const balBefore = wallet.gemsAvailable;
    wallet.gemsAvailable -= cost;
    wallet.version += 1;

    item.level += 1;
    recomputeStatsAndValue(item);

    // 4. Đối chiếu cache chống dupe (secondary cache vs primary inventory)
    assertAntiDupeInvariant(playerId);

    // 5. Ghi nhật ký kiểm toán kép (GEMS_DEBIT + UNIT_UPGRADED)
    pushAuditLog('GEMS', playerId, 'GEMS_DEBIT', { gemsDelta: -cost, balBefore, balAfter: wallet.gemsAvailable });
    pushAuditLog('UNIT', playerId, 'UNIT_UPGRADED', { unitIndex: item.unitIndex, toLevel: item.level });
  });
}
```

---

## 4. Danh Sách API REST & Payload JSON Mẫu

Tất cả endpoint yêu cầu header `Authorization: Bearer <sessionToken>`.

| Method & Path | Chức năng |
| --- | --- |
| `GET /api/units/catalog` | Danh mục 43 Unit, lọc theo `rarity`, `meta_tier`, `status`, `event_tag`, `search` |
| `GET /api/units/inventory` | Kho Unit theo Index, lọc `index`, `rarity`, `level`, `event_tag`, `meta_tier`, `sort_by` |
| `POST /api/units/recruit` | Chiêu mộ Unit `available` bằng Gems (chặn unit `status='event'` với HTTP `403`) |
| `POST /api/units/:instanceId/upgrade` | Nâng cấp cấp độ Unit bằng Gems trong transaction ACID |
| `GET /api/gems/wallet` | Xem số dư khả dụng, Gems đóng băng, `dailyEarned / dailyCap`, `nextUnitIndex` |
| `POST /api/gems/daily-checkin` | Điểm danh nhận `+30 Gems` (kiểm tra daily cap `5,000`) |
| `POST /api/gems/debit` | Khấu trừ Gems có lý do kiểm toán |
| `GET /api/logs` & `GET /api/logs/:logId` | Truy vấn & xem chi tiết Audit Logs theo `category`, `action`, `event_tag`, `from/to` |

### Mẫu JSON `GET /api/units/inventory?event_tag=StPatrick2024`
```json
{
  "total": 1,
  "items": [
    {
      "instanceId": "itm_a91f0c44b1e2",
      "ownerId": "p_1",
      "unitIndex": "#004",
      "unitIndexNum": 4,
      "originOwnerId": "p_1",
      "originIndex": "#004",
      "unitId": "leprechaun_cameraman",
      "name": "Leprechaun Cameraman",
      "rarity": "legendary",
      "metaTier": "A",
      "level": 1,
      "damage": 110,
      "range": 11.2,
      "attackSpeed": 1.9,
      "ability": "Laser cầu vồng xuyên thấu · Miễn nhiễm choáng · Buff tầm bắn +10%.",
      "estimatedValue": 950,
      "bound": false,
      "status": "event",
      "eventTag": "StPatrick2024",
      "lockedByTradeId": null
    }
  ]
}
```

### Mẫu JSON `POST /api/gems/daily-checkin`
```json
{
  "gemsAwarded": 30,
  "wallet": {
    "playerId": "p_1",
    "gemsAvailable": 30,
    "gemsFrozen": 0,
    "dailyEarned": 30,
    "dailyCap": 5000,
    "dailyCheckinClaimed": true,
    "nextUnitIndex": 5,
    "version": 2
  }
}
```

---

## 5. Mô Tả Giao Diện UI/UX (Kho & Gems Modal)

- **Kho Unit & Index (`#001`)**: Bảng danh sách hiển thị mã `#001`, cấp bậc Meta Tier (`Cấp S/A/Special/C/D`), phẩm chất (`Common..Special`), `LV 1/5`, nhãn sự kiện (`Event: StPatrick2024`), DPS & định giá Gems. Khung bên phải là Inspector hiển thị chỉ số hiện tại vs cấp tiếp theo, nguồn gốc (`originIndex`), trạng thái Trade/Bound và nút **Nâng Cấp bằng Gems**.
- **Danh Mục 43 Unit**: Lọc theo Meta Tier, Rarity, Trạng thái (`Available` vs `Event`). Unit sự kiện như `Titan Clover Man`, `Leprechaun Cameraman`, `Pot O' Gold Cameraman` hiển thị rõ **Chỉ Trade/Chợ** và bị chặn mua trực tiếp.
- **Ví Gems & Điểm Danh**: Hiển thị rõ `Gems Khả Dụng`, `Gems Đang Freeze`, thanh tiến độ hạn mức `dailyEarned / 5,000`, `nextUnitIndex` và nút nhận `+30 Gems` điểm danh.
- **Nhật Ký Unit & Gems**: Phân trang kèm lọc theo `UNIT / GEMS`, hành động (`UNIT_ADDED`, `UNIT_UPGRADED`, `UNIT_TRANSFERRED_IN/OUT`, `GEMS_CREDIT/DEBIT`), `event_tag`, khoảng ngày và modal xem chi tiết từng bản ghi.

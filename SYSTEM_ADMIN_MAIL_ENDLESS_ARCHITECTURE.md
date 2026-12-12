# Kiến Trúc Hệ Thống: Admin Panel Ẩn, Hộp Thư, Endless Wave, BXH & Anti-Bug Random Xu

Tài liệu thiết kế kỹ thuật cho **Toilet Defense 3D** bao gồm 5 hệ thống đồng bộ Client–Server (ACID & WebSocket Real-time).

---

## 1. Lược Đồ Cơ Sở Dữ Liệu Quan Hệ (SQL Schema DDL)

```sql
CREATE TABLE players (
  player_id       VARCHAR(64) PRIMARY KEY,
  player_name     VARCHAR(32) NOT NULL,
  role            VARCHAR(20) NOT NULL DEFAULT 'PLAYER', -- 'PLAYER' | 'SUPER_ADMIN'
  best_wave       INT NOT NULL DEFAULT 0,
  last_ip         VARCHAR(64) NOT NULL,
  last_device     TEXT NOT NULL,
  banned          BOOLEAN NOT NULL DEFAULT FALSE,
  ban_reason      TEXT,
  created_at      BIGINT NOT NULL,
  updated_at      BIGINT NOT NULL
);

CREATE TABLE wallets (
  player_id             VARCHAR(64) PRIMARY KEY REFERENCES players(player_id),
  coins                 BIGINT NOT NULL DEFAULT 500 CHECK (coins >= 0),
  gems_available        BIGINT NOT NULL DEFAULT 0 CHECK (gems_available >= 0),
  gems_frozen           BIGINT NOT NULL DEFAULT 0 CHECK (gems_frozen >= 0),
  daily_earned          INT NOT NULL DEFAULT 0,
  daily_cap             INT NOT NULL DEFAULT 300,
  daily_checkin_day     VARCHAR(10),
  next_unit_index       BIGINT NOT NULL DEFAULT 1,
  version               BIGINT NOT NULL DEFAULT 1
);

CREATE TABLE player_units (
  instance_id           VARCHAR(64) PRIMARY KEY,
  owner_id              VARCHAR(64) NOT NULL REFERENCES players(player_id),
  unit_index_num        BIGINT NOT NULL,
  unit_index            VARCHAR(24) NOT NULL, -- '#001', '#002', ...
  origin_owner_id       VARCHAR(64) NOT NULL,
  origin_index          VARCHAR(24) NOT NULL,
  unit_id               VARCHAR(64) NOT NULL,
  level                 INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 100),
  attack_cooldown_sec   DOUBLE PRECISION,     -- NULL = mặc định catalog; > 0 = Admin ghi đè per-instance
  bound                 BOOLEAN NOT NULL DEFAULT FALSE,
  locked_by_trade_id    VARCHAR(64),
  acquired_at           BIGINT NOT NULL,
  UNIQUE (owner_id, unit_index_num)
);

CREATE TABLE mails (
  id                    VARCHAR(64) PRIMARY KEY,
  recipient_id          VARCHAR(64) NOT NULL, -- player_id
  sender_name           VARCHAR(64) NOT NULL,
  title                 VARCHAR(120) NOT NULL,
  body                  TEXT NOT NULL,
  gems                  BIGINT NOT NULL DEFAULT 0 CHECK (gems >= 0),
  coins                 BIGINT NOT NULL DEFAULT 0 CHECK (coins >= 0),
  units_json            JSONB NOT NULL DEFAULT '[]', -- [{unitId, quantity, level, attackCooldownSec}]
  created_at            BIGINT NOT NULL,
  expire_at             BIGINT NOT NULL,
  read_flag             BOOLEAN NOT NULL DEFAULT FALSE,
  claimed_flag          BOOLEAN NOT NULL DEFAULT FALSE,
  claimed_at            BIGINT
);

CREATE TABLE leaderboard (
  season_id             VARCHAR(64) NOT NULL,
  player_id             VARCHAR(64) NOT NULL REFERENCES players(player_id),
  player_name           VARCHAR(32) NOT NULL,
  best_wave             INT NOT NULL,
  map_id                VARCHAR(32) NOT NULL,
  achieved_at           BIGINT NOT NULL,
  PRIMARY KEY (season_id, player_id)
);
CREATE INDEX idx_leaderboard_rank ON leaderboard (season_id, best_wave DESC, achieved_at ASC);

CREATE TABLE logs (
  id                    VARCHAR(64) PRIMARY KEY,
  category              VARCHAR(16) NOT NULL, -- 'UNIT' | 'GEMS' | 'COINS' | 'ADMIN' | 'MAIL'
  player_id             VARCHAR(64) NOT NULL,
  action                VARCHAR(64) NOT NULL,
  timestamp             BIGINT NOT NULL,
  unit_instance_id      VARCHAR(64),
  unit_index            VARCHAR(24),
  unit_id               VARCHAR(64),
  gems_delta            BIGINT NOT NULL DEFAULT 0,
  coins_delta           BIGINT NOT NULL DEFAULT 0,
  balance_before        BIGINT,
  balance_after         BIGINT,
  reason                TEXT NOT NULL,
  metadata_json         JSONB
);

CREATE TABLE admin_sessions (
  admin_token           VARCHAR(128) PRIMARY KEY,
  player_id             VARCHAR(64) NOT NULL REFERENCES players(player_id),
  role                  VARCHAR(20) NOT NULL DEFAULT 'SUPER_ADMIN',
  ip                    VARCHAR(64) NOT NULL,
  device                TEXT NOT NULL,
  activated_at          BIGINT NOT NULL,
  expires_at            BIGINT NOT NULL
);
```

---

## 2. Đặc Tả API Endpoints & WebSocket Events

### A. Kích hoạt Admin Panel Ẩn (Private)
- **WebSocket `chat:send`**: Mọi tin nhắn bắt đầu bằng `/` bị chặn hoàn toàn trước khi lưu `chatHistory` và **không bao giờ** broadcast sang người chơi khác.
- **REST `POST /api/admin/activate`**: Kiểm tra SHA-256 hash bằng `crypto.timingSafeEqual`, giới hạn 5 lần sai / 60s (`HTTP 429`), ghi log IP/device, trả `admin:unlocked` chứa `adminToken` ngắn hạn (chỉ lưu RAM trình duyệt).
- **Bảo mật UI**: `AdminPanelModal` không xuất hiện trong DOM khi `adminSession === null`. Tất cả route `/api/admin/*` yêu cầu `Authorization: Bearer <sessionToken>` + `X-Admin-Token: <adminToken>`.

### B. Admin Panel Endpoints (`/api/admin/*`)
| Method & Path | Mô tả |
| :--- | :--- |
| `GET /api/admin/players` | Danh sách toàn bộ người chơi, IP, thiết bị, Xu, Gems, số Unit, trạng thái Ban |
| `GET /api/admin/players/:targetId/inventory` | Kho Unit phân trang (`page`, `limit`, `search`) kèm Index & tốc độ đánh tùy chỉnh |
| `GET /api/admin/players/:targetId/logs` | Lịch sử biến động (`UNIT`, `GEMS`, `COINS`, `ADMIN`, `MAIL`) |
| `POST /api/admin/give-unit` | Cấp số lượng không giới hạn (lô tới 50,000), chọn Level (1–100), ghi đè `attackCooldownSec` (VD: `0.1s`, `5s`, `100s`) |
| `POST /api/admin/give-gems` | Cộng hoặc trừ Gems không giới hạn (ACID + chống âm ví + bắt buộc lý do) |
| `DELETE /api/admin/units/:instanceId` | Thu hồi Unit theo `instanceId` (khóa nếu đang nằm trong Trade) |
| `POST /api/admin/players/:targetId/moderate` | `kick` / `ban` (theo ID + IP) / `unban` và đẩy sự kiện WS `player:moderated` |
| `POST /api/admin/mail/send` | Gửi thư đính kèm Xu, Gems, nhiều Unit (Level + `attackCooldownSec`) tới `playerId` hoặc `'ALL'` |
| `POST /api/admin/leaderboard/reset-season` | Lưu trữ mùa hiện tại vào lịch sử và khởi tạo mùa mới |

### C. Hộp Thư Người Chơi (`/api/mailbox/*`)
- `GET /api/mailbox?page=1&limit=10`: Trả danh sách thư phân trang, `unreadCount`, `unclaimedCount`, tự động tính trạng thái `expired`.
- `POST /api/mailbox/:mailId/read`: Đánh dấu đã đọc.
- `POST /api/mailbox/:mailId/claim`: Nhận quà ACID (idempotent: chặn nhận lần 2 bằng `409 ALREADY_CLAIMED`, chặn thư hết hạn bằng `400 MAIL_EXPIRED`).
- `POST /api/mailbox/claim-all`: Nhận toàn bộ thư hợp lệ chưa nhận trong 1 transaction cho từng người chơi.

### D. Endless Mode & Bảng Xếp Hạng (`/api/gameplay/*`, `/api/leaderboard`)
- `POST /api/gameplay/wave-checkpoint`: Xác thực `matchToken`, chống trùng lặp cùng `waveReached`, cộng Xu qua wave, trao thưởng mốc Endless (`Wave 10: +200 Xu +30G`, `Wave 25: +500 Xu +80G`, `Wave 50: +1200 Xu +200G`, `Wave 100: +3000 Xu +500G`), cập nhật BXH mùa hiện tại nếu vượt `bestWave` và phát `leaderboard:updated`.
- `GET /api/leaderboard?season=...&limit=50`: Sắp xếp theo `best_wave DESC, achieved_at ASC`, kèm hạng riêng của người gọi (`myEntry`).

### E. Random Xu (Server-Authoritative Anti-Bug)
- `POST /api/coins/random`: `{ count: 1 | 5, idempotencyKey }`.
  - Khóa mutex theo `playerId`.
  - Kiểm tra `wallet.coins >= cost` (`100` Xu cho x1, `450` Xu cho x5); nếu thiếu trả `400 INSUFFICIENT_FUNDS`.
  - Trừ thẳng `delta = -cost < 0` (tuyệt đối không có hoàn xu khi quay trùng), sinh Unit kèm Index mới, ghi log `COINS_RANDOM_ROLL` & `UNIT_MINTED`.

---

## 3. Pseudocode Xử Lý Cốt Lõi

### A. Random Xu Chống Tăng Tiền & Trùng Lặp
```ts
async function rollCoinsRandom(playerId, count, idempotencyKey) {
  if (cache.has(playerId + ':' + idempotencyKey)) return cache.get(...); // deduplicated
  return withPlayerLock(playerId, () => {
    const cost = count === 5 ? 450 : 100;
    if (wallet.coins < cost) throw HttpError(400, 'INSUFFICIENT_FUNDS');
    const before = wallet.coins;
    const delta = -cost; // Strict negative invariant
    wallet.coins = before + delta;
    assert(wallet.coins >= 0 && wallet.coins < before);
    const items = mintRandomUnits(playerId, count);
    writeAuditLog('COINS_RANDOM_ROLL', { delta, before, after: wallet.coins });
    return cache.set(..., { wallet, items, balanceBefore: before, balanceAfter: wallet.coins });
  });
}
```

### B. Tỉ Lệ Mở Rộng Quái Endless Wave (`n > 10`)
```ts
hpMultiplier(n)  = n <= 10 ? (n <= 5 ? 1 : 1 + (n - 5) * 0.14) : 1.70 * (1.16 ** (n - 10));
dmgMultiplier(n) = n <= 10 ? 1 : (1.08 ** Math.min(25, n - 10));
```

### C. Ghi Đè Tốc Độ Đánh Per-Instance Trong Trận (`ThreeEngine`)
```ts
effectiveRate = (unit.customCooldownSec > 0 ? 1 / unit.customCooldownSec : stats.fireRate) * (unit.buffed ? 1.15 : 1.0);
unit.cooldown = 1 / Math.max(0.001, effectiveRate);
```

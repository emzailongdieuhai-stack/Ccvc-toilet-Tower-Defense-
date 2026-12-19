import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Clock,
  CloudLightning,
  Coins,
  Gem,
  History,
  Layers,
  LogOut,
  Mail,
  Megaphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Skull,
  Sparkles,
  Trash2,
  UserX,
  X,
  Zap,
} from 'lucide-react';
import {
  formatCompactDamage,
  formatRemainingDuration,
  getUnitMaxLevel,
  MAPS,
  RARITY_META,
  UNIT_LIST,
  UNITS,
  WEATHER_BOSS_REWARD_COINS,
  WEATHER_BOSS_REWARD_GEMS,
  WEATHER_LIST,
} from '../game/catalog';
import {
  ActiveWeatherState,
  AdminPlayerOverview,
  AdminSessionInfo,
  AuditLogCategory,
  AuditLogPage,
  GlobalAnnouncement,
  GlobalAnnouncementTheme,
  InventoryItemRecord,
  MailUnitAttachment,
  UnitId,
  WalletSnapshot,
  WeatherId,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

type MainAdminTab = 'announcement' | 'weather' | 'mail' | 'abuse' | 'admins' | 'give';

interface AdminPanelModalProps {
  session: AdminSessionInfo;
  onClose: () => void;
  onLogoutAdmin: () => void;
  onListPlayers: () => Promise<{ players: AdminPlayerOverview[] }>;
  onGetPlayerInventory: (
    targetId: string,
    page: number,
    limit: number,
    search: string,
  ) => Promise<{
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    items: InventoryItemRecord[];
  }>;
  onGetPlayerLogs: (
    targetId: string,
    page: number,
    limit: number,
    category: string,
  ) => Promise<AuditLogPage>;
  onGiveUnit: (payload: {
    targetPlayerId: string;
    unitId: UnitId;
    quantity: number;
    level: number;
    attackCooldownSec?: number | null;
    reason?: string;
  }) => Promise<{
    grantedCount: number;
    firstIndex: string;
    lastIndex: string;
    sampleItem: InventoryItemRecord;
    totalTargetUnits: number;
  }>;
  onGiveGems: (payload: {
    targetPlayerId: string;
    amount: number;
    reason: string;
  }) => Promise<{ wallet: WalletSnapshot; actualDelta: number }>;
  onGiveMoney: (payload: {
    targetPlayerId: string;
    amount: number;
    reason?: string;
  }) => Promise<{ playerId: string; amount: number; reason: string }>;
  onRevokeUnit: (
    instanceId: string,
    reason?: string,
  ) => Promise<{ playerId: string; revokedIndex: string; unitName: string }>;
  onModeratePlayer: (
    targetId: string,
    action: 'kick' | 'ban' | 'unban',
    reason: string,
  ) => Promise<{ playerId: string; ip: string; banned: boolean; action: 'kick' | 'ban' | 'unban' }>;
  onSendMail: (payload: {
    recipientId: string | 'ALL';
    title: string;
    body: string;
    gems: number;
    coins: number;
    units: MailUnitAttachment[];
    expireHours: number;
  }) => Promise<{ sentCount: number; mailIds: string[] }>;
  onResetLeaderboardSeason: (
    seasonName?: string,
  ) => Promise<{ previousSeasonId: string; newSeasonId: string; newSeasonName: string }>;
  activeWeather: ActiveWeatherState | null;
  activeAnnouncement: GlobalAnnouncement | null;
  onSetWeather: (
    weatherId: WeatherId,
    durationMinutes: number,
    durationSeconds?: number,
  ) => Promise<{ weather: ActiveWeatherState }>;
  onClearWeather: () => Promise<{ weather: null }>;
  onSendAnnouncement: (payload: {
    title: string;
    message: string;
    theme: GlobalAnnouncementTheme;
    durationSeconds: number;
  }) => Promise<{ announcement: GlobalAnnouncement }>;
  onClearAnnouncement: () => Promise<{ announcement: null }>;
}

const GavelIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path
      d="M25.5 22.5L9.5 38.5C8.1 39.9 8.1 42.1 9.5 43.5C10.9 44.9 13.1 44.9 14.5 43.5L30.5 27.5"
      fill="#b45309"
      stroke="#020617"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <rect
      x="20"
      y="7"
      width="17"
      height="22"
      rx="3"
      transform="rotate(-45 20 7)"
      fill="#facc15"
      stroke="#020617"
      strokeWidth="3"
    />
    <rect
      x="15"
      y="10"
      width="23"
      height="5"
      rx="2"
      transform="rotate(-45 15 10)"
      fill="#fde047"
      stroke="#020617"
      strokeWidth="2.4"
    />
    <rect
      x="28"
      y="23"
      width="23"
      height="5"
      rx="2"
      transform="rotate(-45 28 23)"
      fill="#eab308"
      stroke="#020617"
      strokeWidth="2.4"
    />
  </svg>
);

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  session,
  onClose,
  onLogoutAdmin,
  onListPlayers,
  onGetPlayerInventory,
  onGetPlayerLogs,
  onGiveUnit,
  onGiveGems,
  onGiveMoney,
  onRevokeUnit,
  onModeratePlayer,
  onSendMail,
  onResetLeaderboardSeason,
  activeWeather,
  activeAnnouncement,
  onSetWeather,
  onClearWeather,
  onSendAnnouncement,
  onClearAnnouncement,
}) => {
  const [tab, setTab] = useState<MainAdminTab | null>(null);
  const [giveMode, setGiveMode] = useState<'unit' | 'gems'>('unit');
  const [abuseMode, setAbuseMode] = useState<'money' | 'moderate'>('money');
  const [adminsMode, setAdminsMode] = useState<'inventory' | 'logs' | 'session'>('inventory');

  const [players, setPlayers] = useState<AdminPlayerOverview[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(session.playerId);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Give Unit State
  const [unitSearch, setUnitSearch] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<UnitId>('titan_clover_man');
  const [unitQty, setUnitQty] = useState('1');
  const [unitLevel, setUnitLevel] = useState('1');
  const [customCooldownInput, setCustomCooldownInput] = useState('');
  const [unitReason, setUnitReason] = useState('Admin cấp trực tiếp');

  // Give Battle Money ($) State — unlimited
  const [moneyAmountInput, setMoneyAmountInput] = useState('1000000');
  const [moneyReason, setMoneyReason] = useState('Admin tiếp tế tiền đặt & nâng cấp Unit');

  // Give Gems State
  const [gemsAmountInput, setGemsAmountInput] = useState('5000');
  const [gemsReason, setGemsReason] = useState('Thưởng sự kiện Admin');

  // Inspect Inventory & Logs State
  const [invSearch, setInvSearch] = useState('');
  const [invPage, setInvPage] = useState(1);
  const [invData, setInvData] = useState<{
    total: number;
    page: number;
    totalPages: number;
    items: InventoryItemRecord[];
  }>({ total: 0, page: 1, totalPages: 1, items: [] });

  const [logCategory, setLogCategory] = useState<AuditLogCategory | 'ALL'>('ALL');
  const [logPage, setLogPage] = useState(1);
  const [logData, setLogData] = useState<AuditLogPage>({
    items: [],
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });

  // Moderation & Season Reset
  const [modReason, setModReason] = useState('Vi phạm quy định phòng chơi');
  const [newSeasonName, setNewSeasonName] = useState('');

  // Send Mail / Global Announcement State
  const [mailRecipient, setMailRecipient] = useState<string>('ALL');
  const [mailTitle, setMailTitle] = useState('Thông Báo & Quà Từ Admin');
  const [mailBody, setMailBody] = useState('Chúc mừng Chỉ Huy! Hãy nhận phần thưởng tiếp tế đặc biệt.');
  const [mailCoins, setMailCoins] = useState('500');
  const [mailGems, setMailGems] = useState('250');
  const [mailExpireHours, setMailExpireHours] = useState('72');
  const [mailUnits, setMailUnits] = useState<MailUnitAttachment[]>([]);
  const [draftMailUnitId, setDraftMailUnitId] = useState<UnitId>('titan_clover_man');
  const [draftMailQty, setDraftMailQty] = useState('1');
  const [draftMailLv, setDraftMailLv] = useState('1');
  const [draftMailCd, setDraftMailCd] = useState('');

  // Weather System State (Per-weather customizable duration + live countdown)
  const [weatherSearch, setWeatherSearch] = useState('');
  const [bulkWeatherValue, setBulkWeatherValue] = useState('15');
  const [bulkWeatherUnit, setBulkWeatherUnit] = useState<'min' | 'sec'>('min');
  const [perWeatherDurations, setPerWeatherDurations] = useState<
    Record<WeatherId, { value: string; unit: 'min' | 'sec' }>
  >(() => {
    const initial = {} as Record<WeatherId, { value: string; unit: 'min' | 'sec' }>;
    for (const w of WEATHER_LIST) {
      initial[w.id] = { value: '15', unit: 'min' };
    }
    return initial;
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Global Announcement State
  const [announceTitle, setAnnounceTitle] = useState('THÔNG BÁO TOÀN SERVER');
  const [announceMessage, setAnnounceMessage] = useState(
    'Chỉ Huy toàn server chú ý! Sự kiện đặc biệt đang diễn ra, hãy vào trận ngay!',
  );
  const [announceTheme, setAnnounceTheme] = useState<GlobalAnnouncementTheme>('gold');
  const [announceDurationSec, setAnnounceDurationSec] = useState('30');

  const refreshPlayers = useCallback(async () => {
    try {
      const res = await onListPlayers();
      setPlayers(res.players);
      if (res.players.length > 0 && !res.players.some((p) => p.playerId === selectedPlayerId)) {
        setSelectedPlayerId(res.players[0].playerId);
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể tải danh sách người chơi.',
      });
    }
  }, [onListPlayers, selectedPlayerId]);

  useEffect(() => {
    refreshPlayers();
  }, [refreshPlayers]);

  const loadInspectData = useCallback(async () => {
    if (!selectedPlayerId) return;
    try {
      if (adminsMode === 'inventory') {
        const res = await onGetPlayerInventory(selectedPlayerId, invPage, 30, invSearch);
        setInvData({
          total: res.total,
          page: res.page,
          totalPages: res.totalPages,
          items: res.items,
        });
      } else if (adminsMode === 'logs') {
        const res = await onGetPlayerLogs(selectedPlayerId, logPage, 15, logCategory);
        setLogData(res);
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể tải dữ liệu kiểm tra.',
      });
    }
  }, [
    adminsMode,
    invPage,
    invSearch,
    logCategory,
    logPage,
    onGetPlayerInventory,
    onGetPlayerLogs,
    selectedPlayerId,
  ]);

  useEffect(() => {
    if (tab === 'admins' && adminsMode !== 'session') {
      loadInspectData();
    }
  }, [tab, adminsMode, loadInspectData]);

  useEffect(() => {
    if (!activeWeather) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeWeather]);

  const filteredUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    if (!q) return UNIT_LIST;
    return UNIT_LIST.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.eventTag && u.eventTag.toLowerCase().includes(q)) ||
        u.rarity.toLowerCase().includes(q),
    );
  }, [unitSearch]);

  const selectedPlayer = players.find((p) => p.playerId === selectedPlayerId) || null;
  const selectedUnitDef = UNITS[selectedUnitId];
  const selectedUnitMaxLevel = Math.max(100, getUnitMaxLevel(selectedUnitId));

  const handleGiveUnitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId) return;
    const quantity = Math.floor(Number(unitQty));
    const level = Math.floor(Number(unitLevel));
    const cdTrim = customCooldownInput.trim();
    const attackCooldownSec = cdTrim === '' ? null : Number(cdTrim);

    if (!Number.isFinite(quantity) || quantity < 1) {
      setFeedback({ ok: false, text: 'Số lượng Unit phải là số nguyên >= 1.' });
      return;
    }
    if (!Number.isFinite(level) || level < 1 || level > selectedUnitMaxLevel) {
      setFeedback({
        ok: false,
        text: `Cấp độ Unit cho phép từ 1 đến ${selectedUnitMaxLevel}.`,
      });
      return;
    }
    if (attackCooldownSec !== null && (!Number.isFinite(attackCooldownSec) || attackCooldownSec <= 0)) {
      setFeedback({ ok: false, text: 'Thời gian đánh (giây) phải lớn hơn 0 (VD: 0.1, 5, 100).' });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const res = await onGiveUnit({
        targetPlayerId: selectedPlayerId,
        unitId: selectedUnitId,
        quantity,
        level,
        attackCooldownSec,
        reason: unitReason.trim() || 'Admin cấp Unit',
      });
      setFeedback({
        ok: true,
        text: `Đã cấp ${res.grantedCount.toLocaleString('vi-VN')}x ${selectedUnitDef.name} (LV ${level}${
          attackCooldownSec ? `, ${attackCooldownSec}s/đòn` : ''
        }) cho ${selectedPlayerId}. Index: ${res.firstIndex} → ${res.lastIndex}`,
      });
      await refreshPlayers();
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cấp Unit.' });
    } finally {
      setBusy(false);
    }
  };

  const handleGiveGemsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId) return;
    const amount = Math.trunc(Number(gemsAmountInput));
    if (!Number.isFinite(amount) || amount === 0) {
      setFeedback({ ok: false, text: 'Nhập số Gems khác 0 (âm để thu hồi).' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onGiveGems({
        targetPlayerId: selectedPlayerId,
        amount,
        reason: gemsReason.trim() || 'Admin điều chỉnh Gems',
      });
      setFeedback({
        ok: true,
        text: `Đã ${res.actualDelta >= 0 ? 'cấp' : 'thu hồi'} ${Math.abs(res.actualDelta).toLocaleString('vi-VN')} Gems cho ${selectedPlayerId}. Số dư mới: ${res.wallet.gemsAvailable.toLocaleString('vi-VN')} Gems.`,
      });
      await refreshPlayers();
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cấp Gems.' });
    } finally {
      setBusy(false);
    }
  };

  const handleGiveMoneySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId) return;
    const amount = Number(moneyAmountInput.trim());
    if (!Number.isFinite(amount) || amount === 0) {
      setFeedback({ ok: false, text: 'Nhập số tiền ($) hợp lệ khác 0 (VD: 1000000 hoặc 1e18).' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onGiveMoney({
        targetPlayerId: selectedPlayerId,
        amount,
        reason: moneyReason.trim() || 'Admin tiếp tế tiền trong trận',
      });
      const absAmt = Math.abs(res.amount);
      const amtLabel = absAmt >= 1e6 ? formatCompactDamage(absAmt) : absAmt.toLocaleString('vi-VN');
      setFeedback({
        ok: true,
        text: `Đã ${res.amount >= 0 ? 'bơm' : 'trừ'} $${amtLabel} tiền đặt & nâng cấp Unit cho ${res.playerId}.`,
      });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cấp tiền trận đấu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeItem = async (item: InventoryItemRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onRevokeUnit(item.instanceId, 'Admin thu hồi vật phẩm');
      setFeedback({
        ok: true,
        text: `Đã thu hồi ${res.unitName} (${res.revokedIndex}) khỏi ${res.playerId}.`,
      });
      await Promise.all([loadInspectData(), refreshPlayers()]);
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi thu hồi Unit.' });
    } finally {
      setBusy(false);
    }
  };

  const handleModerate = async (targetId: string, action: 'kick' | 'ban' | 'unban', reason?: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const finalReason = (reason ?? modReason).trim() || 'Admin moderation';
      const res = await onModeratePlayer(targetId, action, finalReason);
      setFeedback({
        ok: true,
        text: `Đã thực hiện ${action.toUpperCase()} với ${res.playerId} (IP: ${res.ip}).`,
      });
      await refreshPlayers();
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi xử lý người chơi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddMailUnit = () => {
    const qty = Math.max(1, Math.floor(Number(draftMailQty) || 1));
    const maxMailLv = Math.max(100, getUnitMaxLevel(draftMailUnitId));
    const lv = Math.max(1, Math.min(maxMailLv, Math.floor(Number(draftMailLv) || 1)));
    const cd = draftMailCd.trim() ? Number(draftMailCd) : null;
    if (cd !== null && (!Number.isFinite(cd) || cd <= 0)) {
      setFeedback({ ok: false, text: 'Tốc đánh đính kèm thư phải > 0.' });
      return;
    }
    setMailUnits((prev) => [
      ...prev,
      {
        unitId: draftMailUnitId,
        unitName: UNITS[draftMailUnitId].name,
        quantity: qty,
        level: lv,
        attackCooldownSec: cd,
      },
    ]);
  };

  const handleSendMailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const gems = Math.max(0, Math.floor(Number(mailGems) || 0));
    const coins = Math.max(0, Math.floor(Number(mailCoins) || 0));
    const expireHours = Math.max(0.001, Number(mailExpireHours) || 72);

    setBusy(true);
    setFeedback(null);
    try {
      const res = await onSendMail({
        recipientId: mailRecipient,
        title: mailTitle.trim() || 'Quà Tặng Hệ Thống',
        body: mailBody.trim() || 'Phần thưởng từ Admin.',
        gems,
        coins,
        units: mailUnits,
        expireHours,
      });
      setFeedback({
        ok: true,
        text: `Đã gửi thông báo & quà tới ${mailRecipient === 'ALL' ? `toàn server (${res.sentCount} người)` : mailRecipient}.`,
      });
      setMailUnits([]);
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi gửi thư.' });
    } finally {
      setBusy(false);
    }
  };

  const handleResetSeason = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onResetLeaderboardSeason(newSeasonName.trim() || undefined);
      setFeedback({
        ok: true,
        text: `Đã lưu trữ mùa ${res.previousSeasonId} và mở ${res.newSeasonName} (${res.newSeasonId}).`,
      });
      setNewSeasonName('');
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi reset mùa BXH.' });
    } finally {
      setBusy(false);
    }
  };

  const updateSingleWeatherDuration = (
    weatherId: WeatherId,
    patch: Partial<{ value: string; unit: 'min' | 'sec' }>,
  ) => {
    setPerWeatherDurations((prev) => ({
      ...prev,
      [weatherId]: {
        ...(prev[weatherId] || { value: '15', unit: 'min' }),
        ...patch,
      },
    }));
  };

  const applyBulkWeatherDuration = (val: string, unit: 'min' | 'sec') => {
    setBulkWeatherValue(val);
    setBulkWeatherUnit(unit);
    setPerWeatherDurations((prev) => {
      const next = { ...prev };
      for (const w of WEATHER_LIST) {
        next[w.id] = { value: val, unit };
      }
      return next;
    });
  };

  const handleActivateWeather = async (weatherId: WeatherId) => {
    const cfg = perWeatherDurations[weatherId] || { value: '15', unit: 'min' };
    const rawNum = Number(cfg.value);
    const totalSeconds =
      cfg.unit === 'sec'
        ? Math.max(10, Math.min(14_400, Math.round(Number.isFinite(rawNum) ? rawNum : 60)))
        : Math.max(10, Math.min(14_400, Math.round((Number.isFinite(rawNum) ? rawNum : 15) * 60)));
    const durationMinutes = Number((totalSeconds / 60).toFixed(2));
    const humanLabel =
      totalSeconds < 60
        ? `${totalSeconds} giây`
        : totalSeconds % 60 === 0
          ? `${totalSeconds / 60} phút`
          : `${Math.floor(totalSeconds / 60)}p ${totalSeconds % 60}s`;

    setBusy(true);
    setFeedback(null);
    try {
      const res = await onSetWeather(weatherId, durationMinutes, totalSeconds);
      setFeedback({
        ok: true,
        text: `Đã kích hoạt thời tiết "${res.weather.def.name}" toàn server (${humanLabel})!`,
      });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi bật thời tiết.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivateWeather = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await onClearWeather();
      setFeedback({ ok: true, text: 'Đã tắt thời tiết toàn server, trở về mặc định.' });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Lỗi tắt thời tiết.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSendAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const durationSeconds = Math.max(5, Math.min(600, Math.floor(Number(announceDurationSec) || 30)));
    if (!announceMessage.trim()) {
      setFeedback({ ok: false, text: 'Vui lòng nhập nội dung Global Message.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onSendAnnouncement({
        title: announceTitle.trim() || 'THÔNG BÁO TOÀN SERVER',
        message: announceMessage.trim(),
        theme: announceTheme,
        durationSeconds,
      });
      setFeedback({
        ok: true,
        text: `Đã phát Global Announcement tới toàn bộ người chơi (${durationSeconds}s).`,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi phát thông báo toàn server.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAnnouncement = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await onClearAnnouncement();
      setFeedback({ ok: true, text: 'Đã gỡ Global Announcement trên toàn server.' });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi gỡ thông báo.',
      });
    } finally {
      setBusy(false);
    }
  };

  const filteredWeathers = useMemo(() => {
    const q = weatherSearch.trim().toLowerCase();
    if (!q) return WEATHER_LIST;
    return WEATHER_LIST.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q),
    );
  }, [weatherSearch]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-1.5 sm:p-4">
      <div className="flex h-[min(94dvh,560px)] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-[3px] border-black bg-[#161922] ring-2 ring-amber-400/90 shadow-[0_0_32px_rgba(245,158,11,0.4)]">
        {/* TOP STUDDED HEADER */}
        <div className="gui-stud-header flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-black px-2.5 py-1.5 sm:px-4 sm:py-2">
          <GavelIcon className="h-6 w-6 shrink-0 -rotate-12 drop-shadow-[0_2px_0_#000] sm:h-9 sm:w-9" />

          <h2 className="hud-stroke truncate text-base font-black tracking-wider text-white uppercase sm:text-2xl">
            ADMIN PANEL
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-black bg-gradient-to-b from-rose-500 to-red-700 text-white shadow-[0_2px_0_#000] transition hover:brightness-110 active:scale-95 sm:h-9 sm:w-9"
          >
            <X className="h-4.5 w-4.5 stroke-[3.5] sm:h-5 sm:w-5" />
          </button>
        </div>

        {/* 2-COLUMN SPLIT BODY */}
        <div className="flex min-h-0 flex-1 gap-1.5 bg-[#1b1f29] p-1.5 sm:gap-2.5 sm:p-2.5">
          {/* LEFT STUDDED NAVIGATION SIDEBAR (Separate studded buttons for every feature) */}
          <div className="flex w-[124px] shrink-0 flex-col gap-1.5 overflow-y-auto rounded-lg border-2 border-[#323846] bg-[#12151d] p-1.5 sm:w-[195px] sm:gap-2 sm:p-2 md:w-[225px]">
            <button
              type="button"
              onClick={() => setTab('announcement')}
              className={`gui-stud-btn-blue hud-stroke flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-black border-b-4 border-b-[#0369a1] px-1.5 py-1.5 text-center text-[10px] leading-tight font-black text-white shadow transition active:translate-y-0.5 sm:min-h-[44px] sm:text-sm ${
                tab === 'announcement' ? 'ring-2 ring-white brightness-110' : 'hover:brightness-105'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Global Announcement</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('weather')}
              className={`gui-stud-btn-cyan hud-stroke flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-black border-b-4 border-b-[#155e75] px-1.5 py-1.5 text-center text-[10px] leading-tight font-black text-white shadow transition active:translate-y-0.5 sm:min-h-[44px] sm:text-sm ${
                tab === 'weather' ? 'ring-2 ring-white brightness-110' : 'hover:brightness-105'
              }`}
            >
              <CloudLightning className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Weather ({WEATHER_LIST.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('mail')}
              className={`gui-stud-btn-emerald hud-stroke flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-black border-b-4 border-b-[#065f46] px-1.5 py-1.5 text-center text-[10px] leading-tight font-black text-white shadow transition active:translate-y-0.5 sm:min-h-[44px] sm:text-sm ${
                tab === 'mail' ? 'ring-2 ring-white brightness-110' : 'hover:brightness-105'
              }`}
            >
              <Mail className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Send Mail</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('abuse')}
              className={`gui-stud-btn-orange hud-stroke flex min-h-[36px] flex-1 items-center justify-center rounded-lg border-2 border-black border-b-4 border-b-[#991b1b] px-1.5 py-1.5 text-center text-[10px] leading-tight font-black text-white shadow transition active:translate-y-0.5 sm:min-h-[44px] sm:text-sm ${
                tab === 'abuse' ? 'ring-2 ring-white brightness-110' : 'hover:brightness-105'
              }`}
            >
              Tiền &amp; Kiểm Soát
            </button>

            <button
              type="button"
              onClick={() => setTab('admins')}
              className={`gui-stud-btn-purple hud-stroke flex min-h-[36px] flex-1 items-center justify-center rounded-lg border-2 border-black border-b-4 border-b-[#581c87] px-1.5 py-1.5 text-center text-[10px] leading-tight font-black text-white shadow transition active:translate-y-0.5 sm:min-h-[44px] sm:text-sm ${
                tab === 'admins' ? 'ring-2 ring-white brightness-110' : 'hover:brightness-105'
              }`}
            >
              Kho &amp; Admins
            </button>

            <button
              type="button"
              onClick={() => setTab('give')}
              className={`gui-stud-btn-gold hud-stroke flex min-h-[36px] flex-1 items-center justify-center rounded-lg border-2 border-black border-b-4 border-b-[#a16207] px-1.5 py-1.5 text-center text-[10px] leading-tight font-black text-white shadow transition active:translate-y-0.5 sm:min-h-[44px] sm:text-sm ${
                tab === 'give' ? 'ring-2 ring-white brightness-110' : 'hover:brightness-105'
              }`}
            >
              Give
            </button>
          </div>

          {/* RIGHT PURE-BLACK CONTENT PANE */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border-2 border-[#353b4a] bg-[#040507]">
            {tab === null ? (
              <div className="flex flex-1 flex-col items-center justify-start pt-5 sm:pt-7">
                <span className="text-sm font-black tracking-wide text-white sm:text-xl">
                  Select a tab
                </span>
              </div>
            ) : (
              <>
                {/* Top Target Selector & Refresh Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0a0d14] px-2.5 py-1.5 sm:px-3.5 sm:py-2">
                  {tab !== 'announcement' && tab !== 'weather' && tab !== 'mail' ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="shrink-0 text-[10px] font-bold text-slate-400 sm:text-[11px]">
                        Mục tiêu:
                      </span>
                      <select
                        value={selectedPlayerId}
                        onChange={(e) => {
                          setSelectedPlayerId(e.target.value);
                          setInvPage(1);
                          setLogPage(1);
                        }}
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-bold text-white outline-none focus:border-amber-400"
                      >
                        {players.map((p) => (
                          <option key={p.playerId} value={p.playerId}>
                            {p.playerName} ({p.playerId}) · {p.online ? 'Online' : 'Offline'} · {p.gemsAvailable}G
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="text-[11px] font-black text-sky-300">
                      {tab === 'announcement'
                        ? 'Global Announcement · Phát Thông Báo Toàn Server'
                        : tab === 'weather'
                          ? `Weather System · ${WEATHER_LIST.length} Thời Tiết & Boss 50M HP`
                          : 'Send Mail · Gửi Thư Quà & Unit'}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={refreshPlayers}
                      className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-800"
                    >
                      <RefreshCw className="h-3 w-3 text-sky-400" />
                      <span className="hidden sm:inline">Làm mới</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLogoutAdmin}
                      title="Khóa Admin"
                      className="flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-500/25"
                    >
                      <LogOut className="h-3 w-3" />
                      <span className="hidden sm:inline">Khóa</span>
                    </button>
                  </div>
                </div>

                {/* Status Feedback Banner */}
                {feedback && (
                  <div
                    className={`mx-2.5 mt-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold sm:mx-3.5 ${
                      feedback.ok
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    <span>{feedback.text}</span>
                    <button
                      type="button"
                      onClick={() => setFeedback(null)}
                      className="text-slate-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Scrollable Body */}
                <div className="min-h-0 flex-1 overflow-y-auto p-2.5 text-xs sm:p-3.5">
                  {/* TAB: GLOBAL ANNOUNCEMENT / GLOBAL MESSAGE */}
                  {tab === 'announcement' && (
                    <div className="space-y-3">
                      {activeAnnouncement && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-amber-950/35 p-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-black text-amber-300 uppercase">
                              Đang phát toàn server · {activeAnnouncement.title}
                            </div>
                            <div className="truncate text-xs font-bold text-white">
                              {activeAnnouncement.message}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleRemoveAnnouncement}
                            className="rounded-lg border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 text-[11px] font-black text-rose-200 hover:bg-rose-500/30"
                          >
                            Gỡ Thông Báo
                          </button>
                        </div>
                      )}

                      <form
                        onSubmit={handleSendAnnouncementSubmit}
                        className="space-y-2.5 rounded-xl border border-sky-500/35 bg-[#0b0e16] p-3"
                      >
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-300">
                            Tiêu Đề Global Announcement
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={announceTitle}
                            onChange={(e) => setAnnounceTitle(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-black text-white outline-none focus:border-sky-400"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-300">
                            Nội Dung Global Message (Hiện cho mọi người chơi ở Sảnh &amp; Trong Trận)
                          </label>
                          <textarea
                            rows={2}
                            maxLength={280}
                            required
                            value={announceMessage}
                            onChange={(e) => setAnnounceMessage(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-300">
                              Màu Chủ Đề Banner
                            </label>
                            <div className="flex flex-wrap gap-1">
                              {(
                                [
                                  { id: 'gold', label: 'Vàng', cls: 'border-amber-400 bg-amber-500/20 text-amber-200' },
                                  { id: 'rose', label: 'Đỏ Boss', cls: 'border-rose-400 bg-rose-500/20 text-rose-200' },
                                  { id: 'sky', label: 'Xanh Trời', cls: 'border-sky-400 bg-sky-500/20 text-sky-200' },
                                  { id: 'fuchsia', label: 'Tím Neon', cls: 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200' },
                                  { id: 'emerald', label: 'Ngọc Lục', cls: 'border-emerald-400 bg-emerald-500/20 text-emerald-200' },
                                ] as const
                              ).map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => setAnnounceTheme(t.id)}
                                  className={`rounded-lg border px-2 py-1 text-[10px] font-black transition ${
                                    announceTheme === t.id
                                      ? `${t.cls} ring-1 ring-white`
                                      : 'border-slate-700 bg-slate-950 text-slate-400'
                                  }`}
                                >
                                  {t.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-300">
                              Thời Gian Hiển Thị (giây)
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={5}
                                max={600}
                                value={announceDurationSec}
                                onChange={(e) => setAnnounceDurationSec(e.target.value)}
                                className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono-num text-xs font-bold text-white"
                              />
                              {[15, 30, 60, 180].map((sec) => (
                                <button
                                  key={sec}
                                  type="button"
                                  onClick={() => setAnnounceDurationSec(String(sec))}
                                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-[10px] font-bold text-sky-300 hover:bg-slate-800"
                                >
                                  {sec}s
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={busy}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-500 py-2 text-xs font-black text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                          >
                            <Megaphone className="h-4 w-4" /> Phát Global Announcement Ngay
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* TAB: WEATHER SYSTEM (>12 WEATHERS + BOSS 50M HP + PER-WEATHER DURATION) */}
                  {tab === 'weather' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/40 bg-[#0b0e16] p-2.5">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-cyan-300 uppercase">
                            Thời Tiết Hiện Tại Toàn Server
                          </div>
                          {activeWeather ? (
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-black text-white">
                              <span>{activeWeather.def.name}</span>
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-num text-[10px] text-emerald-300">
                                <Clock className="h-3 w-3" />
                                Còn lại: {formatRemainingDuration(activeWeather.expiresAt, nowMs)}
                              </span>
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-num text-[10px] text-amber-300">
                                Luck x{activeWeather.def.gachaLuckMultiplier}
                              </span>
                              {(activeWeather.def.spawnsBossHp ?? 0) > 0 && (
                                <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] text-rose-200">
                                  BOSS 50M HP ĐANG XUẤT HIỆN
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="text-xs font-bold text-slate-400">
                              Bình Thường (Chưa kích hoạt thời tiết đặc biệt)
                            </div>
                          )}
                        </div>

                        {activeWeather && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleDeactivateWeather}
                            className="rounded-lg border border-rose-500/50 bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-black text-rose-200 hover:bg-rose-500/30"
                          >
                            Tắt Thời Tiết
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="relative flex min-w-[150px] flex-1 items-center">
                          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={weatherSearch}
                            onChange={(e) => setWeatherSearch(e.target.value)}
                            placeholder={`Tìm trong ${WEATHER_LIST.length} thời tiết...`}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1 pr-2.5 pl-8 text-xs text-white outline-none focus:border-cyan-400"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0b0e16] px-2 py-1">
                          <span className="text-[10px] font-bold text-slate-400">Đặt tất cả:</span>
                          <input
                            type="number"
                            min={1}
                            max={bulkWeatherUnit === 'sec' ? 14400 : 240}
                            value={bulkWeatherValue}
                            onChange={(e) => applyBulkWeatherDuration(e.target.value, bulkWeatherUnit)}
                            className="w-12 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              applyBulkWeatherDuration(
                                bulkWeatherValue,
                                bulkWeatherUnit === 'min' ? 'sec' : 'min',
                              )
                            }
                            className="rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-black text-cyan-200"
                          >
                            {bulkWeatherUnit === 'min' ? 'Phút' : 'Giây'}
                          </button>
                          {[
                            { label: '30s', val: '30', unit: 'sec' as const },
                            { label: '5p', val: '5', unit: 'min' as const },
                            { label: '15p', val: '15', unit: 'min' as const },
                            { label: '60p', val: '60', unit: 'min' as const },
                          ].map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => applyBulkWeatherDuration(p.val, p.unit)}
                              className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-cyan-300 hover:bg-slate-800"
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {filteredWeathers.map((w) => {
                          const isCurrent = activeWeather?.weatherId === w.id;
                          const bossHp = w.spawnsBossHp ?? 0;
                          const isBossWeather = bossHp > 0;
                          const cfg = perWeatherDurations[w.id] || { value: '15', unit: 'min' };
                          return (
                            <div
                              key={w.id}
                              className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 ${
                                isCurrent
                                  ? 'border-cyan-300 bg-cyan-950/50 ring-1 ring-cyan-300'
                                  : isBossWeather
                                    ? 'border-rose-500/60 bg-rose-950/25'
                                    : 'border-slate-800 bg-[#0b0e16]'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="flex items-center gap-1 text-xs font-black text-white">
                                    {isBossWeather ? (
                                      <Skull className="h-3.5 w-3.5 text-rose-400" />
                                    ) : (
                                      <CloudLightning className="h-3.5 w-3.5 text-cyan-300" />
                                    )}
                                    {w.name}
                                  </span>
                                  {isCurrent && activeWeather && (
                                    <span className="inline-flex items-center gap-1 rounded bg-cyan-400 px-1.5 py-0.5 font-mono-num text-[9px] font-black text-slate-950">
                                      <Clock className="h-2.5 w-2.5" />
                                      Còn {formatRemainingDuration(activeWeather.expiresAt, nowMs)}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-[10px] leading-snug text-slate-300">{w.description}</p>

                                <div className="mt-1.5 flex flex-wrap gap-1 font-mono-num text-[9px] font-bold">
                                  {w.gachaLuckMultiplier > 1 && (
                                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                                      Luck x{w.gachaLuckMultiplier}
                                    </span>
                                  )}
                                  {w.battleDamageMultiplier !== 1 && (
                                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-200">
                                      DMG x{w.battleDamageMultiplier}
                                    </span>
                                  )}
                                  {w.battleCdMultiplier !== 1 && (
                                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-sky-200">
                                      Tốc đánh x{w.battleCdMultiplier}
                                    </span>
                                  )}
                                  {w.coinRewardMultiplier > 1 && (
                                    <span className="rounded bg-yellow-500/20 px-1.5 py-0.5 text-yellow-300">
                                      Xu x{w.coinRewardMultiplier}
                                    </span>
                                  )}
                                  {w.candyRewardMultiplier > 1 && (
                                    <span className="rounded bg-pink-500/20 px-1.5 py-0.5 text-pink-300">
                                      Shards x{w.candyRewardMultiplier}
                                    </span>
                                  )}
                                  {w.enemySlowFactor > 0 && (
                                    <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-cyan-200">
                                      Quái -{Math.round(w.enemySlowFactor * 100)}% Tốc
                                    </span>
                                  )}
                                  {isBossWeather && (
                                    <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-amber-200">
                                      Boss {formatCompactDamage(bossHp)} HP → +
                                      {WEATHER_BOSS_REWARD_COINS.toLocaleString('vi-VN')} Coin &amp; +
                                      {WEATHER_BOSS_REWARD_GEMS.toLocaleString('vi-VN')} Gems
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Per-Weather Duration Control */}
                              <div className="space-y-1.5 border-t border-slate-800/80 pt-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-cyan-300" />
                                    <input
                                      type="number"
                                      min={cfg.unit === 'sec' ? 10 : 1}
                                      max={cfg.unit === 'sec' ? 14400 : 240}
                                      step="any"
                                      aria-label={`Thời gian cho ${w.name}`}
                                      value={cfg.value}
                                      onChange={(e) =>
                                        updateSingleWeatherDuration(w.id, { value: e.target.value })
                                      }
                                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-white outline-none focus:border-cyan-400"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSingleWeatherDuration(w.id, {
                                          unit: cfg.unit === 'min' ? 'sec' : 'min',
                                        })
                                      }
                                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-black text-cyan-200 hover:bg-cyan-500/25"
                                    >
                                      {cfg.unit === 'min' ? 'Phút' : 'Giây'}
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    {[
                                      { label: '30s', value: '30', unit: 'sec' as const },
                                      { label: '1p', value: '1', unit: 'min' as const },
                                      { label: '5p', value: '5', unit: 'min' as const },
                                      { label: '15p', value: '15', unit: 'min' as const },
                                      { label: '30p', value: '30', unit: 'min' as const },
                                      { label: '60p', value: '60', unit: 'min' as const },
                                    ].map((preset) => {
                                      const activePreset =
                                        cfg.value === preset.value && cfg.unit === preset.unit;
                                      return (
                                        <button
                                          key={preset.label}
                                          type="button"
                                          onClick={() =>
                                            updateSingleWeatherDuration(w.id, {
                                              value: preset.value,
                                              unit: preset.unit,
                                            })
                                          }
                                          className={`rounded border px-1 py-0.5 font-mono-num text-[9px] font-bold ${
                                            activePreset
                                              ? 'border-cyan-300 bg-cyan-400/25 text-white'
                                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-cyan-200'
                                          }`}
                                        >
                                          {preset.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleActivateWeather(w.id)}
                                  className={`w-full rounded-lg py-1.5 text-[11px] font-black transition disabled:opacity-50 ${
                                    isBossWeather
                                      ? 'bg-rose-500 text-white hover:bg-rose-400'
                                      : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                                  }`}
                                >
                                  {isCurrent
                                    ? `Cập Nhật (${cfg.value}${cfg.unit === 'min' ? 'p' : 's'})`
                                    : `Bật (${cfg.value}${cfg.unit === 'min' ? 'p' : 's'})`}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB: SEND MAIL */}
                  {tab === 'mail' && (
                    <form onSubmit={handleSendMailSubmit} className="grid gap-3 md:grid-cols-12">
                      <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0b0e16] p-3 md:col-span-6">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-300">Người Nhận</label>
                          <select
                            value={mailRecipient}
                            onChange={(e) => setMailRecipient(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-sky-400"
                          >
                            <option value="ALL">TOÀN BỘ SERVER (ALL + Người chơi mới)</option>
                            {players.map((p) => (
                              <option key={p.playerId} value={p.playerId}>
                                {p.playerName} ({p.playerId})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-300">Tiêu Đề</label>
                          <input
                            type="text"
                            required
                            value={mailTitle}
                            onChange={(e) => setMailTitle(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-sky-400"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-300">Nội Dung</label>
                          <textarea
                            rows={2}
                            value={mailBody}
                            onChange={(e) => setMailBody(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <div>
                            <label className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-300">
                              <Coins className="h-3 w-3" /> Xu
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={mailCoins}
                              onChange={(e) => setMailCoins(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs font-bold text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-cyan-300">
                              <Gem className="h-3 w-3" /> Gems
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={mailGems}
                              onChange={(e) => setMailGems(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs font-bold text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10px] font-bold text-slate-300">Hết hạn (h)</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0.001"
                              value={mailExpireHours}
                              onChange={(e) => setMailExpireHours(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs font-bold text-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={busy}
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 py-2 text-xs font-black text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" /> Gửi Thông Báo &amp; Quà
                        </button>
                      </div>

                      <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0b0e16] p-3 md:col-span-6">
                        <div className="text-xs font-black text-white">
                          Đính Kèm Unit ({mailUnits.length})
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            value={draftMailUnitId}
                            onChange={(e) => setDraftMailUnitId(e.target.value as UnitId)}
                            className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs font-bold text-white"
                          >
                            {UNIT_LIST.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name} ({u.rarity.toUpperCase()}
                                {u.eventTag ? ` · ${u.eventTag}` : ''})
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            placeholder="SL"
                            value={draftMailQty}
                            onChange={(e) => setDraftMailQty(e.target.value)}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs text-white"
                          />
                          <input
                            type="number"
                            min={1}
                            max={Math.max(100, getUnitMaxLevel(draftMailUnitId))}
                            placeholder="Level"
                            value={draftMailLv}
                            onChange={(e) => setDraftMailLv(e.target.value)}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs text-white"
                          />
                          <input
                            type="number"
                            step="0.05"
                            min="0.05"
                            placeholder="Tốc đánh (giây, trống = MĐ)"
                            value={draftMailCd}
                            onChange={(e) => setDraftMailCd(e.target.value)}
                            className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs text-white"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={handleAddMailUnit}
                          className="flex w-full items-center justify-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 py-1.5 text-xs font-extrabold text-sky-200 hover:bg-sky-500/25"
                        >
                          <Plus className="h-3.5 w-3.5" /> Thêm Unit Vào Thư
                        </button>

                        <div className="max-h-32 space-y-1 overflow-y-auto">
                          {mailUnits.map((att, idx) => (
                            <div
                              key={`${att.unitId}_${idx}`}
                              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2 py-1"
                            >
                              <div className="flex items-center gap-2">
                                <UnitPortrait unitId={att.unitId} size={22} />
                                <div>
                                  <div className="font-bold text-white">
                                    {att.quantity}x {att.unitName || UNITS[att.unitId].name}
                                  </div>
                                  <div className="font-mono-num text-[10px] text-slate-400">
                                    LV {att.level}
                                    {att.attackCooldownSec ? ` · ${att.attackCooldownSec}s/đòn` : ''}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setMailUnits((prev) => prev.filter((_, i) => i !== idx))}
                                className="rounded bg-rose-500/20 p-1 text-rose-300"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                          {mailUnits.length === 0 && (
                            <div className="py-3 text-center text-[11px] text-slate-500">
                              Chưa đính kèm Unit nào. Map mặc định: {MAPS[0].name}.
                            </div>
                          )}
                        </div>
                      </div>
                    </form>
                  )}

                  {/* TAB 2 (ORANGE-RED): TIỀN ($) & KIỂM SOÁT */}
                  {tab === 'abuse' && (
                    <div className="space-y-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAbuseMode('money')}
                          className={`flex items-center gap-1 rounded-lg border px-3 py-1 text-[11px] font-black ${
                            abuseMode === 'money'
                              ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5 text-emerald-400" /> Add Money ($)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAbuseMode('moderate')}
                          className={`flex items-center gap-1 rounded-lg border px-3 py-1 text-[11px] font-black ${
                            abuseMode === 'moderate'
                              ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5 text-rose-400" /> Kick / Ban &amp; Reset BXH
                        </button>
                      </div>

                      {abuseMode === 'money' ? (
                        <form
                          onSubmit={handleGiveMoneySubmit}
                          className="space-y-3 rounded-xl border border-emerald-500/35 bg-[#0b0e16] p-3"
                        >
                          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-2.5">
                            <div>
                              <div className="text-[10px] text-slate-400">Người nhận tiền đặt &amp; nâng Unit</div>
                              <div className="text-xs font-black text-white">
                                {selectedPlayer?.playerName || selectedPlayerId} ({selectedPlayerId})
                              </div>
                            </div>
                            <span className="rounded border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                              Không Giới Hạn ($)
                            </span>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-300">
                              Số Tiền Trong Trận (VD: 1000000 hoặc 1e18)
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={moneyAmountInput}
                              onChange={(e) => setMoneyAmountInput(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono-num text-sm font-black text-emerald-300 outline-none focus:border-emerald-400"
                            />
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {[
                                { label: '+100K', val: '100000' },
                                { label: '+10M', val: '10000000' },
                                { label: '+1 Tỉ', val: '1000000000' },
                                { label: '+1e12', val: '1e12' },
                                { label: '+1e18', val: '1e18' },
                                { label: '+1e25', val: '1e25' },
                                { label: '-5,000', val: '-5000' },
                              ].map((p) => (
                                <button
                                  key={p.label}
                                  type="button"
                                  onClick={() => setMoneyAmountInput(p.val)}
                                  className={`rounded border px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                                    p.val.startsWith('-')
                                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-300">Lý do</label>
                            <input
                              type="text"
                              value={moneyReason}
                              onChange={(e) => setMoneyReason(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={busy || !selectedPlayerId}
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <Coins className="h-4 w-4" /> Add Money ($) Ngay
                          </button>
                        </form>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0b0e16] p-2.5">
                            <span className="font-bold text-slate-300">Lý do Kick/Ban:</span>
                            <input
                              type="text"
                              value={modReason}
                              onChange={(e) => setModReason(e.target.value)}
                              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white outline-none focus:border-rose-400"
                            />
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b0e16]">
                            <table className="w-full text-left text-[11px]">
                              <thead className="border-b border-slate-800 bg-slate-900 text-slate-400">
                                <tr>
                                  <th className="px-2.5 py-1.5">Người chơi</th>
                                  <th className="px-2.5 py-1.5">Trạng thái</th>
                                  <th className="px-2.5 py-1.5">Tài sản</th>
                                  <th className="px-2.5 py-1.5 text-right">Hành động</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/70">
                                {players.map((p) => (
                                  <tr key={p.playerId}>
                                    <td className="px-2.5 py-1.5">
                                      <div className="font-bold text-white">{p.playerName}</div>
                                      <div className="font-mono-num text-[9px] text-slate-400">
                                        {p.playerId} · W{p.bestWave}
                                      </div>
                                    </td>
                                    <td className="px-2.5 py-1.5">
                                      {p.banned ? (
                                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                                          BANNED
                                        </span>
                                      ) : p.online ? (
                                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                          ONLINE
                                        </span>
                                      ) : (
                                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                                          OFFLINE
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-2.5 py-1.5 font-mono-num text-[10px]">
                                      <span className="text-amber-300">{p.coins.toLocaleString('vi-VN')} Xu</span> ·{' '}
                                      <span className="text-cyan-300">{p.gemsAvailable.toLocaleString('vi-VN')}G</span>
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right">
                                      {p.playerId !== session.playerId && (
                                        <div className="inline-flex gap-1">
                                          <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => handleModerate(p.playerId, 'kick', modReason)}
                                            className="flex items-center gap-0.5 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200"
                                          >
                                            <UserX className="h-3 w-3" /> Kick
                                          </button>
                                          {p.banned ? (
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => handleModerate(p.playerId, 'unban', 'Gỡ cấm Admin')}
                                              className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200"
                                            >
                                              Unban
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => handleModerate(p.playerId, 'ban', modReason)}
                                              className="flex items-center gap-0.5 rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-200"
                                            >
                                              <Ban className="h-3 w-3" /> Ban
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-[#0b0e16] p-2.5">
                            <span className="font-black text-white">Reset Mùa Giải BXH Endless</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                placeholder="Tên mùa mới..."
                                value={newSeasonName}
                                onChange={(e) => setNewSeasonName(e.target.value)}
                                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white outline-none focus:border-sky-400"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={handleResetSeason}
                                className="flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1 text-xs font-black text-slate-950 hover:bg-sky-400"
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Reset Mùa
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3 (PURPLE): KHO & ADMINS */}
                  {tab === 'admins' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAdminsMode('inventory')}
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                              adminsMode === 'inventory'
                                ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                                : 'border-slate-700 bg-slate-950 text-slate-300'
                            }`}
                          >
                            <Layers className="h-3 w-3" /> Kho Unit ({selectedPlayer?.unitCount || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => setAdminsMode('logs')}
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                              adminsMode === 'logs'
                                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                : 'border-slate-700 bg-slate-950 text-slate-300'
                            }`}
                          >
                            <History className="h-3 w-3" /> Lịch Sử
                          </button>
                          <button
                            type="button"
                            onClick={() => setAdminsMode('session')}
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                              adminsMode === 'session'
                                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                                : 'border-slate-700 bg-slate-950 text-slate-300'
                            }`}
                          >
                            <Shield className="h-3 w-3" /> Admin Info
                          </button>
                        </div>

                        {adminsMode === 'inventory' && (
                          <input
                            type="text"
                            value={invSearch}
                            onChange={(e) => {
                              setInvSearch(e.target.value);
                              setInvPage(1);
                            }}
                            placeholder="Tìm #Index / Unit..."
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-white outline-none focus:border-purple-400"
                          />
                        )}
                        {adminsMode === 'logs' && (
                          <select
                            value={logCategory}
                            onChange={(e) => {
                              setLogCategory(e.target.value as AuditLogCategory | 'ALL');
                              setLogPage(1);
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            <option value="ALL">Tất cả danh mục</option>
                            <option value="UNIT">UNIT</option>
                            <option value="GEMS">GEMS</option>
                            <option value="COINS">COINS</option>
                            <option value="CANDY">CANDY</option>
                            <option value="ADMIN">ADMIN</option>
                            <option value="MAIL">MAIL</option>
                          </select>
                        )}
                      </div>

                      {adminsMode === 'inventory' && (
                        <div className="space-y-2">
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {invData.items.map((item) => {
                              const meta = RARITY_META[item.rarity];
                              return (
                                <div
                                  key={item.instanceId}
                                  className={`flex items-center justify-between gap-2 rounded-lg border p-2 ${meta.bgClass} ${meta.borderClass}`}
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <UnitPortrait unitId={item.unitId} size={28} />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1">
                                        <span className="rounded bg-slate-950 px-1 py-0.5 font-mono-num text-[9px] font-black text-amber-300">
                                          {item.unitIndex}
                                        </span>
                                        <span className="font-mono-num text-[9px] font-bold text-sky-300">
                                          LV {item.level}
                                        </span>
                                      </div>
                                      <div className="truncate text-[11px] font-extrabold text-white">
                                        {item.name}
                                      </div>
                                      <div className="font-mono-num text-[9px] text-slate-300">
                                        DMG {formatCompactDamage(item.damage)} · {item.estimatedValue}G
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={busy || Boolean(item.lockedByTradeId)}
                                    onClick={() => handleRevokeItem(item)}
                                    title={item.lockedByTradeId ? 'Đang khóa Trade' : 'Thu hồi Unit'}
                                    className="shrink-0 rounded border border-rose-500/50 bg-rose-500/15 p-1 text-rose-300 hover:bg-rose-500/25 disabled:opacity-40"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                          {invData.items.length === 0 && (
                            <div className="rounded-lg border border-slate-800 bg-slate-950 py-5 text-center text-slate-400">
                              Không có Unit nào khớp điều kiện.
                            </div>
                          )}
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Tổng: {invData.total.toLocaleString('vi-VN')} Unit</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={invPage <= 1}
                                onClick={() => setInvPage((p) => Math.max(1, p - 1))}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-white disabled:opacity-40"
                              >
                                Trước
                              </button>
                              <span className="font-mono-num">
                                {invData.page}/{invData.totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={invPage >= invData.totalPages}
                                onClick={() => setInvPage((p) => p + 1)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-white disabled:opacity-40"
                              >
                                Sau
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {adminsMode === 'logs' && (
                        <div className="space-y-2">
                          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0b0e16]">
                            <table className="w-full text-left text-[10px]">
                              <thead className="border-b border-slate-800 bg-slate-900 text-slate-400">
                                <tr>
                                  <th className="px-2 py-1.5">Giờ</th>
                                  <th className="px-2 py-1.5">Loại</th>
                                  <th className="px-2 py-1.5">Hành động</th>
                                  <th className="px-2 py-1.5">Chi tiết</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/70">
                                {logData.items.map((l) => (
                                  <tr key={l.id}>
                                    <td className="px-2 py-1.5 font-mono-num text-slate-400">
                                      {new Date(l.timestamp).toLocaleTimeString('vi-VN')}
                                    </td>
                                    <td className="px-2 py-1.5 font-bold text-sky-300">{l.category}</td>
                                    <td className="px-2 py-1.5 font-bold text-white">{l.action}</td>
                                    <td className="px-2 py-1.5 text-slate-300">{l.reason}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Tổng: {logData.total} bản ghi</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={logPage <= 1}
                                onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-white disabled:opacity-40"
                              >
                                Trước
                              </button>
                              <span className="font-mono-num">
                                {logData.page}/{logData.totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={logPage >= logData.totalPages}
                                onClick={() => setLogPage((p) => p + 1)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-white disabled:opacity-40"
                              >
                                Sau
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {adminsMode === 'session' && (
                        <div className="space-y-3 rounded-xl border border-purple-500/40 bg-[#0b0e16] p-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/60 bg-purple-500/20">
                              <Shield className="h-5 w-5 text-purple-300" />
                            </div>
                            <div>
                              <div className="text-sm font-black text-white">{session.playerName}</div>
                              <div className="font-mono-num text-[11px] text-purple-300">
                                {session.playerId} · Role: {session.role}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={onLogoutAdmin}
                            className="flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 text-xs font-black text-rose-200 hover:bg-rose-500/25"
                          >
                            <LogOut className="h-3.5 w-3.5" /> Đăng xuất phiên Admin
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4 (YELLOW/GOLD): GIVE (UNIT & GEMS) */}
                  {tab === 'give' && (
                    <div className="space-y-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGiveMode('unit')}
                          className={`flex items-center gap-1 rounded-lg border px-3 py-1 text-[11px] font-black ${
                            giveMode === 'unit'
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300'
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Give Unit
                        </button>
                        <button
                          type="button"
                          onClick={() => setGiveMode('gems')}
                          className={`flex items-center gap-1 rounded-lg border px-3 py-1 text-[11px] font-black ${
                            giveMode === 'gems'
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300'
                          }`}
                        >
                          <Gem className="h-3.5 w-3.5 text-cyan-300" /> Give Gems
                        </button>
                      </div>

                      {giveMode === 'unit' ? (
                        <div className="grid gap-3 md:grid-cols-12">
                          <div className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-[#0b0e16] p-2.5 md:col-span-6">
                            <div className="flex items-center gap-1.5">
                              <Search className="h-3.5 w-3.5 text-slate-400" />
                              <input
                                type="text"
                                value={unitSearch}
                                onChange={(e) => setUnitSearch(e.target.value)}
                                placeholder="Tìm Unit..."
                                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white outline-none focus:border-amber-400"
                              />
                              <span className="font-mono-num text-[10px] text-slate-400">
                                {filteredUnits.length}/{UNIT_LIST.length}
                              </span>
                            </div>

                            <div className="grid max-h-[38dvh] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5">
                              {filteredUnits.map((u) => {
                                const meta = RARITY_META[u.rarity];
                                const active = selectedUnitId === u.id;
                                return (
                                  <button
                                    key={u.id}
                                    type="button"
                                    onClick={() => setSelectedUnitId(u.id)}
                                    className={`flex items-center gap-2 rounded-lg border p-1.5 text-left ${
                                      active
                                        ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400'
                                        : `${meta.bgClass} ${meta.borderClass}`
                                    }`}
                                  >
                                    <UnitPortrait unitId={u.id} size={28} />
                                    <div className="min-w-0 flex-1">
                                      <div className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                                        {meta.label} · {u.metaTier}
                                      </div>
                                      <div className="truncate text-[11px] font-extrabold text-white">{u.name}</div>
                                      <div className="font-mono-num text-[9px] text-slate-300">
                                        DMG {formatCompactDamage(u.baseDamage)}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <form
                            onSubmit={handleGiveUnitSubmit}
                            className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-800 bg-[#0b0e16] p-3 md:col-span-6"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2">
                                <UnitPortrait unitId={selectedUnitDef.id} size={34} />
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-black text-white">
                                    {selectedUnitDef.name}
                                  </div>
                                  <div className="text-[10px] text-amber-300">
                                    {selectedUnitDef.estimatedValue} Gems
                                  </div>
                                </div>
                              </div>

                              <div>
                                <label className="mb-0.5 block text-[11px] font-bold text-slate-300">
                                  Số Lượng (1–50,000)
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={50000}
                                  value={unitQty}
                                  onChange={(e) => setUnitQty(e.target.value)}
                                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono-num text-xs font-bold text-white"
                                />
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {[1, 10, 100, 1000].map((q) => (
                                    <button
                                      key={q}
                                      type="button"
                                      onClick={() => setUnitQty(String(q))}
                                      className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono-num text-[10px] text-amber-300"
                                    >
                                      x{q}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="mb-0.5 block text-[10px] font-bold text-slate-300">
                                    Level (1–{selectedUnitMaxLevel})
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={selectedUnitMaxLevel}
                                    value={unitLevel}
                                    onChange={(e) => setUnitLevel(e.target.value)}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs font-bold text-white"
                                  />
                                </div>
                                <div>
                                  <label className="mb-0.5 flex items-center gap-0.5 text-[10px] font-bold text-slate-300">
                                    <Zap className="h-3 w-3 text-amber-400" /> Tốc đánh (s)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.05"
                                    min="0.05"
                                    placeholder="Mặc định"
                                    value={customCooldownInput}
                                    onChange={(e) => setCustomCooldownInput(e.target.value)}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs font-bold text-white"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="mb-0.5 block text-[10px] font-bold text-slate-300">Lý do</label>
                                <input
                                  type="text"
                                  value={unitReason}
                                  onChange={(e) => setUnitReason(e.target.value)}
                                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                                />
                              </div>
                            </div>

                            <button
                              type="submit"
                              disabled={busy || !selectedPlayerId}
                              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Give Unit Cho {selectedPlayer?.playerName || selectedPlayerId}
                            </button>
                          </form>
                        </div>
                      ) : (
                        <form
                          onSubmit={handleGiveGemsSubmit}
                          className="space-y-3 rounded-xl border border-cyan-500/35 bg-[#0b0e16] p-3"
                        >
                          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-2.5">
                            <div>
                              <div className="text-[10px] text-slate-400">Người nhận</div>
                              <div className="text-xs font-black text-white">
                                {selectedPlayer?.playerName || selectedPlayerId} ({selectedPlayerId})
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] text-slate-400">Hiện có</div>
                              <div className="font-mono-num text-sm font-black text-cyan-300">
                                {(selectedPlayer?.gemsAvailable ?? 0).toLocaleString('vi-VN')} Gems
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-300">
                              Số Gems (âm để thu hồi)
                            </label>
                            <input
                              type="number"
                              value={gemsAmountInput}
                              onChange={(e) => setGemsAmountInput(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono-num text-sm font-black text-cyan-300 outline-none focus:border-cyan-400"
                            />
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {[1000, 10000, 100000, 1000000, -500, -5000].map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => setGemsAmountInput(String(v))}
                                  className={`rounded border px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                                    v >= 0
                                      ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                                      : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                                  }`}
                                >
                                  {v >= 0 ? `+${v.toLocaleString('vi-VN')}` : v.toLocaleString('vi-VN')}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-slate-300">
                              Lý do bắt buộc (Audit Log)
                            </label>
                            <input
                              type="text"
                              required
                              value={gemsReason}
                              onChange={(e) => setGemsReason(e.target.value)}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={busy || !selectedPlayerId}
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-400 py-2 text-xs font-black text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                          >
                            <Gem className="h-4 w-4" /> Xác Nhận Give Gems (ACID)
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

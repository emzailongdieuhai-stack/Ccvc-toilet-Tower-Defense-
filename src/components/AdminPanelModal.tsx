import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Coins,
  Gem,
  History,
  Layers,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UserX,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  formatCompactDamage,
  getUnitMaxLevel,
  MAPS,
  RARITY_META,
  UNIT_LIST,
  UNITS,
} from '../game/catalog';
import {
  AdminPlayerOverview,
  AdminSessionInfo,
  AuditLogCategory,
  AuditLogPage,
  InventoryItemRecord,
  MailUnitAttachment,
  UnitId,
  WalletSnapshot,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

type AdminTab = 'unit' | 'money' | 'gems' | 'inspect' | 'moderate' | 'mail';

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
}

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
}) => {
  const [tab, setTab] = useState<AdminTab>('unit');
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
  const [inspectView, setInspectView] = useState<'inventory' | 'logs'>('inventory');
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

  // Send Mail State
  const [mailRecipient, setMailRecipient] = useState<string>('ALL');
  const [mailTitle, setMailTitle] = useState('Quà Tặng Từ Quản Trị Viên');
  const [mailBody, setMailBody] = useState('Chúc mừng Chỉ Huy! Hãy nhận phần thưởng tiếp tế đặc biệt.');
  const [mailCoins, setMailCoins] = useState('500');
  const [mailGems, setMailGems] = useState('250');
  const [mailExpireHours, setMailExpireHours] = useState('72');
  const [mailUnits, setMailUnits] = useState<MailUnitAttachment[]>([]);
  const [draftMailUnitId, setDraftMailUnitId] = useState<UnitId>('titan_clover_man');
  const [draftMailQty, setDraftMailQty] = useState('1');
  const [draftMailLv, setDraftMailLv] = useState('1');
  const [draftMailCd, setDraftMailCd] = useState('');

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
      if (inspectView === 'inventory') {
        const res = await onGetPlayerInventory(selectedPlayerId, invPage, 30, invSearch);
        setInvData({
          total: res.total,
          page: res.page,
          totalPages: res.totalPages,
          items: res.items,
        });
      } else {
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
    inspectView,
    invPage,
    invSearch,
    logCategory,
    logPage,
    onGetPlayerInventory,
    onGetPlayerLogs,
    selectedPlayerId,
  ]);

  useEffect(() => {
    if (tab === 'inspect') {
      loadInspectData();
    }
  }, [tab, loadInspectData]);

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
      setFeedback({ ok: false, text: 'Nhập số tiền ($) hợp lệ khác 0 (hỗ trợ không giới hạn hoặc số mũ như 1e18).' });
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
        text: `Đã ${res.amount >= 0 ? 'bơm' : 'trừ'} $${amtLabel} tiền đặt & nâng cấp Unit cho ${res.playerId} (có hiệu lực ngay trong trận hoặc ở trận kế tiếp).`,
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
        text: `Đã gửi thư quà tới ${mailRecipient === 'ALL' ? `toàn server (${res.sentCount} người hiện tại + người chơi mới)` : mailRecipient}.`,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-rose-500/50 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/50 bg-rose-500/20">
              <Shield className="h-4 w-4 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black tracking-wide text-white sm:text-base">
                  BẢNG ĐIỀU KHIỂN ADMIN BÍ MẬT
                </h2>
                <span className="rounded border border-rose-400/50 bg-rose-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-rose-300">
                  {session.role}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Chỉ hiển thị riêng tư cho <strong className="text-white">{session.playerName}</strong> (
                {session.playerId})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshPlayers}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5 text-sky-400" /> Làm mới
            </button>
            <button
              type="button"
              onClick={onLogoutAdmin}
              className="flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
            >
              <LogOut className="h-3.5 w-3.5" /> Khóa Admin
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs & Target Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-4 py-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'unit', label: 'Cấp Unit', icon: <Sparkles className="h-3.5 w-3.5 text-amber-400" /> },
                { id: 'money', label: 'Add Money ($)', icon: <Coins className="h-3.5 w-3.5 text-emerald-400" /> },
                { id: 'gems', label: 'Cấp Gems', icon: <Gem className="h-3.5 w-3.5 text-cyan-400" /> },
                { id: 'inspect', label: 'Kho & Lịch Sử', icon: <Layers className="h-3.5 w-3.5 text-sky-400" /> },
                { id: 'moderate', label: 'Kiểm Soát & BXH', icon: <Users className="h-3.5 w-3.5 text-rose-400" /> },
                { id: 'mail', label: 'Gửi Thư Quà', icon: <Mail className="h-3.5 w-3.5 text-emerald-400" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                  tab === item.id
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {tab !== 'mail' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400">Mục tiêu:</span>
              <select
                value={selectedPlayerId}
                onChange={(e) => {
                  setSelectedPlayerId(e.target.value);
                  setInvPage(1);
                  setLogPage(1);
                }}
                className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-sky-400"
              >
                {players.map((p) => (
                  <option key={p.playerId} value={p.playerId}>
                    {p.playerName} ({p.playerId}) · {p.online ? 'Online' : 'Offline'} · {p.gemsAvailable}G
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Status Toast */}
        {feedback && (
          <div
            className={`mx-4 mt-2.5 flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
              feedback.ok
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-slate-300 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 text-xs">
          {/* TAB 1: GIVE UNIT */}
          {tab === 'unit' && (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-800 bg-slate-950 p-3 lg:col-span-7">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={unitSearch}
                    onChange={(e) => setUnitSearch(e.target.value)}
                    placeholder="Tìm Unit (VD: Clover, Telanthric, Nuke, Clockman...)"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <span className="font-mono-num text-[11px] font-bold text-slate-400">
                    {filteredUnits.length}/{UNIT_LIST.length}
                  </span>
                </div>

                <div className="grid max-h-[52dvh] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredUnits.map((u) => {
                    const meta = RARITY_META[u.rarity];
                    const active = selectedUnitId === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedUnitId(u.id)}
                        className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400'
                            : `${meta.bgClass} ${meta.borderClass} hover:brightness-110`
                        }`}
                      >
                        <UnitPortrait unitId={u.id} size={34} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                              {meta.label} · {u.metaTier}
                            </span>
                            {u.eventTag && (
                              <span className="rounded bg-emerald-500/20 px-1 text-[8px] font-bold text-emerald-300">
                                {u.eventTag}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs font-extrabold text-white">{u.name}</div>
                          <div className="font-mono-num text-[10px] text-slate-300">
                            DMG {formatCompactDamage(u.baseDamage)} · {(1 / u.baseFireRate).toFixed(2)}s/đòn
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleGiveUnitSubmit}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-3.5 lg:col-span-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                    <UnitPortrait unitId={selectedUnitDef.id} size={44} />
                    <div className="min-w-0">
                      <div className="text-[10px] font-black text-amber-300 uppercase">
                        Unit Đang Chọn · {selectedUnitDef.eventTag || 'Thường'}
                      </div>
                      <div className="truncate text-sm font-black text-white">{selectedUnitDef.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Giá trị gốc: {selectedUnitDef.estimatedValue} Gems
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-300">
                      Số Lượng (Không giới hạn — tối đa 50,000/lần)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      value={unitQty}
                      onChange={(e) => setUnitQty(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-num text-sm font-bold text-white outline-none focus:border-amber-400"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {[1, 10, 100, 1000, 9999].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setUnitQty(String(q))}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 font-mono-num text-[10px] font-bold text-amber-300 hover:bg-slate-800"
                        >
                          x{q}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block font-bold text-slate-300">
                        Level (1–{selectedUnitMaxLevel})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={selectedUnitMaxLevel}
                        value={unitLevel}
                        onChange={(e) => setUnitLevel(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-num text-sm font-bold text-white outline-none focus:border-sky-400"
                      />
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(getUnitMaxLevel(selectedUnitId) >= 500 ? [1, 100, 250, 500] : [1, 5, 25, 100]).map((lv) => (
                          <button
                            key={lv}
                            type="button"
                            onClick={() => setUnitLevel(String(lv))}
                            className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-num text-[10px] text-sky-300"
                          >
                            LV{lv}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1 font-bold text-slate-300">
                        <Zap className="h-3 w-3 text-amber-400" /> Tốc đánh (Giây)
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.05"
                        placeholder="Mặc định"
                        value={customCooldownInput}
                        onChange={(e) => setCustomCooldownInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-num text-sm font-bold text-white outline-none focus:border-amber-400"
                      />
                      <div className="mt-1 flex flex-wrap gap-1">
                        {[
                          { label: 'MĐ', val: '' },
                          { label: '0.1s', val: '0.1' },
                          { label: '0.5s', val: '0.5' },
                          { label: '5s', val: '5' },
                          { label: '100s', val: '100' },
                        ].map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => setCustomCooldownInput(p.val)}
                            className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-num text-[10px] text-amber-300"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-300">Lý do (Audit Log)</label>
                    <input
                      type="text"
                      value={unitReason}
                      onChange={(e) => setUnitReason(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy || !selectedPlayerId}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  Cấp Unit Kèm Index Cho {selectedPlayer?.playerName || selectedPlayerId}
                </button>
              </form>
            </div>
          )}

          {/* TAB 1B: ADD MONEY ($) UNLIMITED */}
          {tab === 'money' && (
            <form
              onSubmit={handleGiveMoneySubmit}
              className="mx-auto max-w-xl space-y-4 rounded-2xl border border-emerald-500/35 bg-slate-950 p-4"
            >
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div>
                  <div className="text-[11px] text-slate-400">Người nhận tiền đặt & nâng cấp Unit</div>
                  <div className="text-sm font-black text-white">
                    {selectedPlayer?.playerName || selectedPlayerId} ({selectedPlayerId})
                  </div>
                </div>
                <span className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-black text-emerald-300">
                  Không Giới Hạn ($)
                </span>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-300">
                  Số Tiền Trong Trận (Không giới hạn — nhập bất kỳ số nào, VD: 1000000 hoặc 1e18)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={moneyAmountInput}
                  onChange={(e) => setMoneyAmountInput(e.target.value)}
                  placeholder="VD: 999999999 hoặc 1e20"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 font-mono-num text-base font-black text-emerald-300 outline-none focus:border-emerald-400"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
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
                      className={`rounded-lg border px-2.5 py-1 font-mono-num text-[11px] font-bold ${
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
                <label className="mb-1 block font-bold text-slate-300">Lý do (Audit Log)</label>
                <input
                  type="text"
                  value={moneyReason}
                  onChange={(e) => setMoneyReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !selectedPlayerId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                <Coins className="h-4 w-4" /> Add Money ($) Vào Trận Ngay
              </button>
            </form>
          )}

          {/* TAB 2: GIVE GEMS */}
          {tab === 'gems' && (
            <form
              onSubmit={handleGiveGemsSubmit}
              className="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-4"
            >
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div>
                  <div className="text-[11px] text-slate-400">Người nhận</div>
                  <div className="text-sm font-black text-white">
                    {selectedPlayer?.playerName || selectedPlayerId} ({selectedPlayerId})
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Số dư hiện tại</div>
                  <div className="font-mono-num text-base font-black text-cyan-300">
                    {(selectedPlayer?.gemsAvailable ?? 0).toLocaleString('vi-VN')} Gems
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-300">
                  Số Gems (Không giới hạn · Nhập số âm để thu hồi)
                </label>
                <input
                  type="number"
                  value={gemsAmountInput}
                  onChange={(e) => setGemsAmountInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 font-mono-num text-base font-black text-cyan-300 outline-none focus:border-cyan-400"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[1000, 10000, 100000, 1000000, -500, -5000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setGemsAmountInput(String(v))}
                      className={`rounded-lg border px-2.5 py-1 font-mono-num text-[11px] font-bold ${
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
                <label className="mb-1 block font-bold text-slate-300">Lý do bắt buộc (Audit Log)</label>
                <input
                  type="text"
                  required
                  value={gemsReason}
                  onChange={(e) => setGemsReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !selectedPlayerId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Gem className="h-4 w-4" /> Xác Nhận Điều Chỉnh Gems (ACID)
              </button>
            </form>
          )}

          {/* TAB 3: INSPECT INVENTORY & AUDIT LOGS */}
          {tab === 'inspect' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setInspectView('inventory')}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      inspectView === 'inventory'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    Kho Unit ({selectedPlayer?.unitCount.toLocaleString('vi-VN') || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectView('logs')}
                    className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      inspectView === 'logs'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" /> Lịch Sử Biến Động
                  </button>
                </div>

                {inspectView === 'inventory' ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={invSearch}
                      onChange={(e) => {
                        setInvSearch(e.target.value);
                        setInvPage(1);
                      }}
                      placeholder="Tìm theo #Index hoặc tên Unit..."
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                    />
                  </div>
                ) : (
                  <select
                    value={logCategory}
                    onChange={(e) => {
                      setLogCategory(e.target.value as AuditLogCategory | 'ALL');
                      setLogPage(1);
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-white"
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

              {inspectView === 'inventory' ? (
                <div className="space-y-2.5">
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {invData.items.map((item) => {
                      const meta = RARITY_META[item.rarity];
                      return (
                        <div
                          key={item.instanceId}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${meta.bgClass} ${meta.borderClass}`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <UnitPortrait unitId={item.unitId} size={32} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded bg-slate-950 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-amber-300">
                                  {item.unitIndex}
                                </span>
                                <span className="font-mono-num text-[10px] font-bold text-sky-300">
                                  LV {item.level}
                                </span>
                                {item.isCustomAttackSpeed && item.attackCooldownSec && (
                                  <span className="rounded bg-rose-500/20 px-1 font-mono-num text-[9px] font-bold text-rose-200">
                                    {item.attackCooldownSec}s
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-xs font-extrabold text-white">{item.name}</div>
                              <div className="font-mono-num text-[10px] text-slate-300">
                                DMG {formatCompactDamage(item.damage)} · {item.estimatedValue}G
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy || Boolean(item.lockedByTradeId)}
                            onClick={() => handleRevokeItem(item)}
                            title={item.lockedByTradeId ? 'Đang khóa trong Trade' : 'Thu hồi Unit'}
                            className="shrink-0 rounded-lg border border-rose-500/50 bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/25 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {invData.items.length === 0 && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950 py-6 text-center text-slate-400">
                      Không có Unit nào khớp điều kiện.
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Tổng: <strong className="text-white">{invData.total.toLocaleString('vi-VN')}</strong> Unit
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={invPage <= 1}
                        onClick={() => setInvPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-white disabled:opacity-40"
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
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-white disabled:opacity-40"
                      >
                        Sau
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-slate-800 bg-slate-900 text-slate-400">
                        <tr>
                          <th className="px-3 py-2">Thời gian</th>
                          <th className="px-3 py-2">Loại</th>
                          <th className="px-3 py-2">Hành động</th>
                          <th className="px-3 py-2">Biến động</th>
                          <th className="px-3 py-2">Chi tiết / Lý do</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {logData.items.map((l) => (
                          <tr key={l.id} className="hover:bg-slate-900/60">
                            <td className="px-3 py-2 font-mono-num text-slate-400">
                              {new Date(l.timestamp).toLocaleTimeString('vi-VN')}
                            </td>
                            <td className="px-3 py-2 font-bold text-sky-300">{l.category}</td>
                            <td className="px-3 py-2 font-bold text-white">{l.action}</td>
                            <td className="px-3 py-2 font-mono-num">
                              {l.gemsDelta !== 0 && (
                                <span className={l.gemsDelta > 0 ? 'text-cyan-300' : 'text-rose-300'}>
                                  {l.gemsDelta > 0 ? `+${l.gemsDelta}` : l.gemsDelta}G{' '}
                                </span>
                              )}
                              {l.coinsDelta ? (
                                <span className={l.coinsDelta > 0 ? 'text-amber-300' : 'text-rose-300'}>
                                  {l.coinsDelta > 0 ? `+${l.coinsDelta}` : l.coinsDelta} Xu{' '}
                                </span>
                              ) : null}
                              {l.unitIndex && <span className="text-amber-300">{l.unitIndex}</span>}
                            </td>
                            <td className="px-3 py-2 text-slate-300">{l.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Tổng: {logData.total} bản ghi</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={logPage <= 1}
                        onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-white disabled:opacity-40"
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
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-white disabled:opacity-40"
                      >
                        Sau
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MODERATE PLAYERS & RESET SEASON */}
          {tab === 'moderate' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950 p-3">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                <span className="font-bold text-slate-300">Lý do Kick/Ban:</span>
                <input
                  type="text"
                  value={modReason}
                  onChange={(e) => setModReason(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-400"
                />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-slate-800 bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-3 py-2">Người chơi</th>
                      <th className="px-3 py-2">Trạng thái</th>
                      <th className="px-3 py-2">IP / Thiết bị</th>
                      <th className="px-3 py-2">Xu / Gems / Unit</th>
                      <th className="px-3 py-2">Wave Cao</th>
                      <th className="px-3 py-2 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {players.map((p) => (
                      <tr key={p.playerId} className="hover:bg-slate-900/50">
                        <td className="px-3 py-2">
                          <div className="font-bold text-white">{p.playerName}</div>
                          <div className="font-mono-num text-[10px] text-slate-400">{p.playerId}</div>
                        </td>
                        <td className="px-3 py-2">
                          {p.banned ? (
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-bold text-rose-300">
                              BANNED
                            </span>
                          ) : p.online ? (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-bold text-emerald-300">
                              ONLINE
                            </span>
                          ) : (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-400">
                              OFFLINE
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-mono-num text-slate-300">{p.ip}</div>
                          <div className="max-w-[160px] truncate text-[10px] text-slate-500">{p.device}</div>
                        </td>
                        <td className="px-3 py-2 font-mono-num">
                          <span className="text-amber-300">{p.coins.toLocaleString('vi-VN')} Xu</span> ·{' '}
                          <span className="text-cyan-300">{p.gemsAvailable.toLocaleString('vi-VN')}G</span> ·{' '}
                          <span className="text-slate-200">{p.unitCount}U</span>
                        </td>
                        <td className="px-3 py-2 font-mono-num font-bold text-sky-300">W{p.bestWave}</td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex gap-1">
                            {p.playerId !== session.playerId && (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleModerate(p.playerId, 'kick', modReason)}
                                  className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-200"
                                >
                                  <UserX className="h-3 w-3" /> Kick
                                </button>
                                {p.banned ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleModerate(p.playerId, 'unban', 'Gỡ cấm Admin')}
                                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-200"
                                  >
                                    Unban
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleModerate(p.playerId, 'ban', modReason)}
                                    className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-200"
                                  >
                                    <Ban className="h-3 w-3" /> Ban
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Season Reset Panel */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/30 bg-slate-950 p-3.5">
                <div>
                  <div className="font-black text-white">Quản Lý Mùa Giải Bảng Xếp Hạng Endless</div>
                  <div className="text-[11px] text-slate-400">
                    Lưu trữ toàn bộ thứ hạng hiện tại vào lịch sử và mở mùa mới từ đầu.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Tên mùa mới (VD: Mùa 2 - Clover)"
                    value={newSeasonName}
                    onChange={(e) => setNewSeasonName(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResetSeason}
                    className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-black text-slate-950 hover:bg-sky-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Mùa BXH
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SEND MAIL GIFT */}
          {tab === 'mail' && (
            <form onSubmit={handleSendMailSubmit} className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950 p-3.5 lg:col-span-6">
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Người Nhận Thư</label>
                  <select
                    value={mailRecipient}
                    onChange={(e) => setMailRecipient(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-400"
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
                  <label className="mb-1 block font-bold text-slate-300">Tiêu Đề Thư</label>
                  <input
                    type="text"
                    required
                    value={mailTitle}
                    onChange={(e) => setMailTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-300">Nội Dung</label>
                  <textarea
                    rows={3}
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 flex items-center gap-1 font-bold text-amber-300">
                      <Coins className="h-3 w-3" /> Xu
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={mailCoins}
                      onChange={(e) => setMailCoins(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 font-bold text-cyan-300">
                      <Gem className="h-3 w-3" /> Gems
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={mailGems}
                      onChange={(e) => setMailGems(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-300">Hết hạn (Giờ)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.001"
                      value={mailExpireHours}
                      onChange={(e) => setMailExpireHours(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs font-bold text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> Gửi Thư Quà Tới Hộp Thư
                </button>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950 p-3.5 lg:col-span-6">
                <div className="font-black text-white">Đính Kèm Unit Vào Thư ({mailUnits.length})</div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={draftMailUnitId}
                    onChange={(e) => setDraftMailUnitId(e.target.value as UnitId)}
                    className="col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white"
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
                    placeholder="Số lượng"
                    value={draftMailQty}
                    onChange={(e) => setDraftMailQty(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={Math.max(100, getUnitMaxLevel(draftMailUnitId))}
                    placeholder="Level"
                    value={draftMailLv}
                    onChange={(e) => setDraftMailLv(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs text-white"
                  />
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    placeholder="Tốc đánh (giây, bỏ trống = mặc định)"
                    value={draftMailCd}
                    onChange={(e) => setDraftMailCd(e.target.value)}
                    className="col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-num text-xs text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddMailUnit}
                  className="flex w-full items-center justify-center gap-1 rounded-xl border border-sky-400/50 bg-sky-500/15 py-1.5 text-xs font-extrabold text-sky-200 hover:bg-sky-500/25"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm Unit Vào Thư
                </button>

                <div className="max-h-48 space-y-1.5 overflow-y-auto">
                  {mailUnits.map((att, idx) => (
                    <div
                      key={`${att.unitId}_${idx}`}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <UnitPortrait unitId={att.unitId} size={26} />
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
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {mailUnits.length === 0 && (
                    <div className="py-4 text-center text-[11px] text-slate-500">
                      Chưa đính kèm Unit nào. Bản đồ mặc định: {MAPS[0].name}.
                    </div>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Gem,
  Lock,
  Plus,
  ScrollText,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import { RARITY_META } from '../game/catalog';
import {
  InventoryItemRecord,
  TradeSessionSnapshot,
  WalletSnapshot,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

interface TradeModalProps {
  trade: TradeSessionSnapshot;
  localPlayerId: string;
  wallet: WalletSnapshot;
  inventory: InventoryItemRecord[];
  busy: boolean;
  error: string | null;
  onAddItem: (instanceId: string) => void;
  onRemoveItem: (instanceId: string) => void;
  onSetGems: (amount: number) => void;
  onSetLock: (locked: boolean) => void;
  onConfirm: () => void;
  onCancel: () => void;
  onCloseFinished: () => void;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'CHỜ CHẤP NHẬN', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' },
  ACTIVE: { label: 'ĐANG TRAO ĐỔI', cls: 'bg-sky-500/20 text-sky-300 border-sky-400/50' },
  LOCKED: { label: 'ĐÃ KHÓA 2 BÊN', cls: 'bg-purple-500/20 text-purple-300 border-purple-400/50' },
  CONFIRMED: { label: 'ĐANG XÁC NHẬN', cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/50' },
  COMPLETED: { label: 'THÀNH CÔNG', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50' },
  CANCELLED: { label: 'ĐÃ HỦY', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/50' },
  EXPIRED: { label: 'HẾT HẠN', cls: 'bg-orange-500/20 text-orange-300 border-orange-400/50' },
  FAILED: { label: 'THẤT BẠI', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/50' },
};

export const TradeModal: React.FC<TradeModalProps> = ({
  trade,
  localPlayerId,
  wallet,
  inventory,
  busy,
  error,
  onAddItem,
  onRemoveItem,
  onSetGems,
  onSetLock,
  onConfirm,
  onCancel,
  onCloseFinished,
}) => {
  const isSideA = trade.sideA.playerId === localPlayerId;
  const mySide = isSideA ? trade.sideA : trade.sideB;
  const partnerSide = isSideA ? trade.sideB : trade.sideA;

  const [gemsDraft, setGemsDraft] = useState<string>(String(mySide.gems));
  const [localError, setLocalError] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((trade.expiresAt - Date.now()) / 1000)),
  );

  useEffect(() => {
    setGemsDraft(String(mySide.gems));
  }, [mySide.gems]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((trade.expiresAt - Date.now()) / 1000)));
    }, 500);
    return () => clearInterval(timer);
  }, [trade.expiresAt]);

  const isClosed =
    trade.status === 'COMPLETED' ||
    trade.status === 'CANCELLED' ||
    trade.status === 'EXPIRED' ||
    trade.status === 'FAILED';

  const canEdit = (trade.status === 'ACTIVE' || trade.status === 'LOCKED') && !mySide.locked && !busy;

  const maxAllowedGems = Math.min(
    trade.maxGemsPerTrade,
    wallet.gemsAvailable + mySide.gems,
  );

  const applyGemsAmount = (nextVal: number) => {
    setLocalError(null);
    if (!Number.isSafeInteger(nextVal) || nextVal < 0) {
      setLocalError('Số Gems phải là số nguyên >= 0.');
      return;
    }
    if (nextVal > trade.maxGemsPerTrade) {
      setLocalError(`Tối đa ${trade.maxGemsPerTrade.toLocaleString('vi-VN')} Gems mỗi giao dịch.`);
      return;
    }
    if (nextVal > wallet.gemsAvailable + mySide.gems) {
      setLocalError(
        `Không đủ Gems! Tổng khả dụng + đang đặt là ${(wallet.gemsAvailable + mySide.gems).toLocaleString('vi-VN')} Gems.`,
      );
      return;
    }
    setGemsDraft(String(nextVal));
    onSetGems(nextVal);
  };

  const handleApplyInput = () => {
    const parsed = Number(gemsDraft.trim());
    if (gemsDraft.trim() === '' || !Number.isFinite(parsed) || !Number.isInteger(parsed)) {
      setLocalError('Vui lòng nhập số nguyên dương hợp lệ.');
      return;
    }
    applyGemsAmount(parsed);
  };

  const statusMeta = STATUS_BADGE[trade.status] || STATUS_BADGE.ACTIVE;
  const feePreviewFromPartner = Math.floor(partnerSide.gems * trade.feeRate);
  const netGemsReceive = partnerSide.gems - feePreviewFromPartner;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-sky-400/50 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/80 px-3 py-2 sm:px-4">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-sky-400" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-black text-white sm:text-sm">
                  GIAO DỊCH VẬT PHẨM & GEMS
                </h2>
                <span className="font-mono-num text-[10px] font-bold text-slate-400">
                  #{trade.id}
                </span>
                <span className={`rounded-md border px-1.5 py-0.5 text-[9px] font-black ${statusMeta.cls}`}>
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Đối tác: <strong className="text-emerald-300">{partnerSide.playerName}</strong> ({partnerSide.playerId}) ·
                Phí giao dịch Gems: <strong className="text-amber-300">{Math.round(trade.feeRate * 100)}%</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isClosed && (
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 font-mono-num text-[11px] font-bold text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                {secondsLeft}s
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowLogs((v) => !v)}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
            >
              <ScrollText className="h-3.5 w-3.5 text-sky-400" />
              Nhật ký ({trade.logs.length})
            </button>
            <button
              type="button"
              onClick={isClosed ? onCloseFinished : onCancel}
              className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Alerts */}
        {(error || localError || trade.failureReason) && (
          <div className="flex items-center gap-2 border-b border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-200">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{localError || error || trade.failureReason}</span>
          </div>
        )}

        {trade.status === 'COMPLETED' && (
          <div className="flex items-center gap-2 border-b border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Giao dịch hoàn tất ACID! Vật phẩm và Gems (sau phí) đã được cập nhật vào tài khoản 2 bên.
            </span>
          </div>
        )}

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Two Player Panes */}
          <div className="grid gap-3 md:grid-cols-2">
            {/* MY SIDE */}
            <div
              className={`rounded-xl border p-2.5 ${
                mySide.confirmed
                  ? 'border-emerald-400 bg-emerald-950/25'
                  : mySide.locked
                    ? 'border-purple-400 bg-purple-950/20'
                    : 'border-sky-500/50 bg-slate-950/70'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-sky-300">
                    BẠN ĐƯA ({mySide.playerName})
                  </span>
                  {mySide.locked && (
                    <span className="rounded bg-purple-500/25 px-1.5 py-0.5 text-[9px] font-black text-purple-200">
                      ĐÃ KHÓA
                    </span>
                  )}
                  {mySide.confirmed && (
                    <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                      ĐÃ XÁC NHẬN
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-[11px] font-bold text-slate-300">
                  {mySide.items.length}/{trade.maxSlotsPerSide} ô
                </span>
              </div>

              {/* My Offered Items Grid */}
              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {Array.from({ length: trade.maxSlotsPerSide }).map((_, idx) => {
                  const item = mySide.items[idx];
                  if (!item) {
                    return (
                      <div
                        key={idx}
                        className="flex h-12 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-900/40 text-[10px] text-slate-600"
                      >
                        Trống
                      </div>
                    );
                  }
                  const meta = RARITY_META[item.rarity];
                  return (
                    <button
                      key={item.instanceId}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => canEdit && onRemoveItem(item.instanceId)}
                      title={canEdit ? 'Bấm để gỡ khỏi giao dịch' : item.name}
                      className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left ${meta.bgClass} ${meta.borderClass} disabled:opacity-80`}
                    >
                      <UnitPortrait unitId={item.unitId} size={24} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[10px] font-bold text-white">
                          <span className="font-mono-num text-sky-300">{item.unitIndex}</span> {item.name}
                        </div>
                        <div className="font-mono-num text-[9px] text-amber-300">
                          LV {item.level} · ~{item.estimatedValue}G
                          {item.eventTag ? ` · ${item.eventTag}` : ''}
                        </div>
                      </div>
                      {canEdit && <X className="h-3 w-3 shrink-0 text-rose-300" />}
                    </button>
                  );
                })}
              </div>

              {/* Gems Freeze Input Zone */}
              <div className="mt-2.5 rounded-xl border border-cyan-500/40 bg-slate-900 p-2">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span className="flex items-center gap-1 font-extrabold text-cyan-300">
                    <Gem className="h-3.5 w-3.5 text-cyan-400" />
                    Bạn đưa: <strong className="font-mono-num text-white">{mySide.gems.toLocaleString('vi-VN')} Gems</strong>
                  </span>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    Khả dụng: <strong className="text-emerald-300">{wallet.gemsAvailable.toLocaleString('vi-VN')}</strong> ·
                    Freeze: <strong className="text-amber-300">{wallet.gemsFrozen.toLocaleString('vi-VN')}</strong>
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={maxAllowedGems}
                    step={1}
                    disabled={!canEdit}
                    value={gemsDraft}
                    onChange={(e) => setGemsDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleApplyInput()}
                    className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-xs font-bold text-white outline-none focus:border-cyan-400 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={handleApplyInput}
                    className="rounded-lg bg-cyan-500 px-2 py-1 text-[10px] font-black text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
                  >
                    Đặt Gems
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit || mySide.gems === 0}
                    onClick={() => applyGemsAmount(Math.max(0, mySide.gems - 10))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1 font-mono-num text-[10px] font-bold text-slate-200 disabled:opacity-40"
                  >
                    -10
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit || wallet.gemsAvailable < 10}
                    onClick={() => applyGemsAmount(Math.min(maxAllowedGems, mySide.gems + 10))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1 font-mono-num text-[10px] font-bold text-slate-200 disabled:opacity-40"
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit || wallet.gemsAvailable < 50}
                    onClick={() => applyGemsAmount(Math.min(maxAllowedGems, mySide.gems + 50))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1 font-mono-num text-[10px] font-bold text-slate-200 disabled:opacity-40"
                  >
                    +50
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit || maxAllowedGems === 0}
                    onClick={() => applyGemsAmount(maxAllowedGems)}
                    className="rounded-lg border border-amber-500/60 bg-amber-500/15 px-2 py-1 text-[10px] font-black text-amber-300 disabled:opacity-40"
                  >
                    Max
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-400">Tổng giá trị ước tính bạn đưa:</span>
                <span className="font-mono-num text-amber-300">
                  ~{mySide.estimatedTotalValue.toLocaleString('vi-VN')} Gems
                </span>
              </div>
            </div>

            {/* PARTNER SIDE */}
            <div
              className={`rounded-xl border p-2.5 ${
                partnerSide.confirmed
                  ? 'border-emerald-400 bg-emerald-950/25'
                  : partnerSide.locked
                    ? 'border-purple-400 bg-purple-950/20'
                    : 'border-slate-700 bg-slate-950/70'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-emerald-300">
                    ĐỐI PHƯƠNG ĐƯA ({partnerSide.playerName})
                  </span>
                  {partnerSide.locked && (
                    <span className="rounded bg-purple-500/25 px-1.5 py-0.5 text-[9px] font-black text-purple-200">
                      ĐÃ KHÓA
                    </span>
                  )}
                  {partnerSide.confirmed && (
                    <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                      ĐÃ XÁC NHẬN
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-[11px] font-bold text-slate-300">
                  {partnerSide.items.length}/{trade.maxSlotsPerSide} ô
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {Array.from({ length: trade.maxSlotsPerSide }).map((_, idx) => {
                  const item = partnerSide.items[idx];
                  if (!item) {
                    return (
                      <div
                        key={idx}
                        className="flex h-12 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-900/40 text-[10px] text-slate-600"
                      >
                        Trống
                      </div>
                    );
                  }
                  const meta = RARITY_META[item.rarity];
                  return (
                    <div
                      key={item.instanceId}
                      className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left ${meta.bgClass} ${meta.borderClass}`}
                    >
                      <UnitPortrait unitId={item.unitId} size={24} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[10px] font-bold text-white">
                          <span className="font-mono-num text-sky-300">{item.unitIndex}</span> {item.name}
                        </div>
                        <div className="font-mono-num text-[9px] text-amber-300">
                          LV {item.level} · ~{item.estimatedValue}G
                          {item.eventTag ? ` · ${item.eventTag}` : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-2.5 rounded-xl border border-emerald-500/40 bg-slate-900 p-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-extrabold text-emerald-300">
                    <Gem className="h-3.5 w-3.5 text-cyan-400" />
                    Đối phương đưa:{' '}
                    <strong className="font-mono-num text-white">
                      {partnerSide.gems.toLocaleString('vi-VN')} Gems
                    </strong>
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                  <span>Phí 5%: -{feePreviewFromPartner.toLocaleString('vi-VN')} Gems</span>
                  <span className="font-bold text-cyan-300">
                    Thực nhận: +{netGemsReceive.toLocaleString('vi-VN')} Gems
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-400">Tổng giá trị ước tính đối phương:</span>
                <span className="font-mono-num text-emerald-300">
                  ~{partnerSide.estimatedTotalValue.toLocaleString('vi-VN')} Gems
                </span>
              </div>
            </div>
          </div>

          {/* Inventory Picker (only when active) */}
          {!isClosed && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-black text-slate-200">
                  KHO VẬT PHẨM CỦA BẠN (Bấm để thêm vào giao dịch)
                </span>
                <span className="text-[10px] text-slate-400">
                  Thay đổi vật phẩm hoặc Gems sẽ tự động hủy khóa cả 2 bên
                </span>
              </div>

              <div className="grid max-h-32 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-4 md:grid-cols-5">
                {inventory.map((item) => {
                  const meta = RARITY_META[item.rarity];
                  const inThisTrade = item.lockedByTradeId === trade.id;
                  const lockedElsewhere = Boolean(item.lockedByTradeId && item.lockedByTradeId !== trade.id);
                  const blocked = item.bound || lockedElsewhere || inThisTrade;

                  return (
                    <button
                      key={item.instanceId}
                      type="button"
                      disabled={!canEdit || blocked}
                      onClick={() => canEdit && !blocked && onAddItem(item.instanceId)}
                      className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left ${
                        blocked
                          ? 'border-slate-800 bg-slate-900/50 opacity-50'
                          : `${meta.bgClass} ${meta.borderClass} hover:brightness-110`
                      }`}
                    >
                      <UnitPortrait unitId={item.unitId} size={24} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[10px] font-bold text-white">
                          <span className="font-mono-num text-sky-300">{item.unitIndex}</span> {item.name}
                        </div>
                        <div className="flex items-center gap-1 text-[9px]">
                          {item.bound ? (
                            <span className="flex items-center gap-0.5 font-bold text-rose-300">
                              <ShieldAlert className="h-2.5 w-2.5" /> Khóa
                            </span>
                          ) : inThisTrade ? (
                            <span className="font-bold text-sky-300">Đã đưa vào</span>
                          ) : lockedElsewhere ? (
                            <span className="font-bold text-amber-300">Đang Trade</span>
                          ) : (
                            <span className="font-mono-num text-amber-300">
                              LV{item.level} · ~{item.estimatedValue}G
                              {item.eventTag ? ' · Event' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                      {!blocked && canEdit && <Plus className="h-3 w-3 shrink-0 text-emerald-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Audit Action Logs */}
          {showLogs && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-2.5">
              <div className="mb-1 text-[11px] font-black text-sky-300">
                NHẬT KÝ KIỂM TOÁN GIAO DỊCH (AUDIT LOG)
              </div>
              <div className="max-h-28 space-y-1 overflow-y-auto font-mono-num text-[10px] text-slate-300">
                {trade.logs.map((l, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 border-b border-slate-900 pb-0.5">
                    <span>
                      <strong className="text-sky-300">[{l.action}]</strong> {l.actorName}: {l.detail}
                    </span>
                    <span className="shrink-0 text-slate-500">
                      {new Date(l.ts).toLocaleTimeString('vi-VN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950 px-3 py-2.5 sm:px-4">
          {isClosed ? (
            <div className="flex w-full justify-end">
              <button
                type="button"
                onClick={onCloseFinished}
                className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-black text-slate-950 hover:bg-sky-400"
              >
                Đóng Cửa Sổ
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-extrabold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
              >
                Hủy & Hoàn Trả Gems
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy || mySide.confirmed}
                  onClick={() => onSetLock(!mySide.locked)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-black ${
                    mySide.locked
                      ? 'border-purple-400 bg-purple-500/25 text-purple-200 hover:bg-purple-500/35'
                      : 'border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400'
                  } disabled:opacity-40`}
                >
                  {mySide.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {mySide.locked ? 'Mở Khóa' : 'Khóa Giao Dịch'}
                </button>

                <button
                  type="button"
                  disabled={busy || trade.status !== 'LOCKED' || mySide.confirmed}
                  onClick={onConfirm}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 shadow-lg hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {mySide.confirmed
                    ? 'Đang chờ đối phương xác nhận...'
                    : trade.status === 'LOCKED'
                      ? 'Xác Nhận Hoàn Tất'
                      : 'Chờ 2 bên Khóa'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

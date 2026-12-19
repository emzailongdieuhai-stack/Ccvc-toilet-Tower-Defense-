import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Flame,
  Gem,
  History,
  Lock,
  Moon,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatCompactDamage,
  NIGHTMARE_CRATES,
  NIGHTMARE_PASS_TIERS,
  NIGHTMARE_SHOP_ITEMS,
  NIGHTMARE_TOTAL_WAVES,
  RARITY_META,
  UNIT_SKILLS,
  UNITS,
} from '../game/catalog';
import {
  CandyWalletSnapshot,
  ChristmasCrateType,
  ChristmasLeaderboardEntry,
  ChristmasPassState,
  ChristmasRollRecord,
  ChristmasRollResponse,
  GachaResultItem,
  InventoryItemRecord,
  NightmareCrateType,
  UnitId,
  WalletSnapshot,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

type NightmareTab = 'random' | 'pass' | 'shop' | 'leaderboard';

interface ChristmasRandomModalProps {
  localPlayerId: string | null;
  wallet: WalletSnapshot;
  candyWallet: CandyWalletSnapshot;
  passState: ChristmasPassState;
  equippedUnits: UnitId[];
  onClose: () => void;
  onRollCrate: (
    crateType: ChristmasCrateType,
    count: 1 | 5,
    requestId: string,
  ) => Promise<ChristmasRollResponse>;
  onFetchHistory: (limit?: number) => Promise<{ items: ChristmasRollRecord[] }>;
  onFetchLeaderboard: (limit?: number) => Promise<{ entries: ChristmasLeaderboardEntry[] }>;
  onClaimPassTier: (tier: number) => Promise<void>;
  onPurchaseShopUnit: (unitId: UnitId, currency: 'candy' | 'gems') => Promise<void>;
  onToggleEquip: (unitId: UnitId) => void;
  onSelectChristmasMap: () => void;
}

function getCrateBadgeLabel(crateType: ChristmasCrateType): string {
  if (crateType === 'abyss') return 'Abyss';
  if (crateType === 'shadow') return 'Shadow';
  if (crateType === 'krampus') return 'Krampus (Cũ)';
  return 'Snow (Cũ)';
}

export const ChristmasRandomModal: React.FC<ChristmasRandomModalProps> = ({
  localPlayerId,
  wallet,
  candyWallet,
  passState,
  equippedUnits,
  onClose,
  onRollCrate,
  onFetchHistory,
  onFetchLeaderboard,
  onClaimPassTier,
  onPurchaseShopUnit,
  onToggleEquip,
  onSelectChristmasMap,
}) => {
  const [tab, setTab] = useState<NightmareTab>('random');
  const [crateType, setCrateType] = useState<NightmareCrateType>('shadow');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResults, setLastResults] = useState<GachaResultItem[] | null>(null);
  const [lastCreatedItems, setLastCreatedItems] = useState<InventoryItemRecord[]>([]);
  const [history, setHistory] = useState<ChristmasRollRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<ChristmasLeaderboardEntry[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);

  const crate = NIGHTMARE_CRATES[crateType];

  const loadHistory = useCallback(async () => {
    try {
      const res = await onFetchHistory(30);
      setHistory(res.items);
    } catch {
      // ignore initial load error
    }
  }, [onFetchHistory]);

  const loadLeaderboard = useCallback(async () => {
    setLoadingLb(true);
    try {
      const res = await onFetchLeaderboard(50);
      setLeaderboard(res.entries);
    } catch {
      // ignore
    } finally {
      setLoadingLb(false);
    }
  }, [onFetchLeaderboard]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (tab === 'leaderboard') {
      loadLeaderboard();
    }
  }, [tab, loadLeaderboard]);

  const handleRoll = async (count: 1 | 5) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    const requestId = `nm_${crateType}_${count}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      const res = await onRollCrate(crateType, count, requestId);
      setLastResults(res.results);
      setLastCreatedItems(res.createdItems);
      setHistory(res.history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể quay Rương Nightmare.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimPass = async (tier: number) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await onClaimPassTier(tier);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nhận mốc Nightmare Pass.');
    } finally {
      setBusy(false);
    }
  };

  const handleBuyShop = async (unitId: UnitId, currency: 'candy' | 'gems') => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await onPurchaseShopUnit(unitId, currency);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể mua Unit Nightmare.');
    } finally {
      setBusy(false);
    }
  };

  const passPct = Math.max(0, Math.min(100, (passState.points / 1000) * 100));

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#06030d]/92 p-2.5 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-rose-500/55 bg-[#0a0614] shadow-[0_0_50px_rgba(225,29,72,0.28)]">
        {/* TOP HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-950/90 bg-gradient-to-r from-[#0e071c] via-[#1f0a2b] to-[#2c0816] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/60 bg-rose-500/15 shadow-[0_0_16px_rgba(244,63,94,0.3)]">
              <Moon className="h-5 w-5 text-rose-400" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-wide text-white sm:text-base">
                SỰ KIỆN ÁC MỘNG — <span className="text-rose-400">NIGHTMARE ECLIPSE</span>
              </h2>
              <p className="text-[11px] text-purple-200/80">
                15 Unit Nightmare mới · Map Cõi Ác Mộng 50 Waves (+500 Mảnh Ác Mộng)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-500/60 bg-rose-950/60 px-2.5 py-1">
              <Flame className="h-4 w-4 text-rose-400" />
              <span className="font-mono-num text-xs font-black text-rose-200 sm:text-sm">
                {candyWallet.candyBalance.toLocaleString('vi-VN')}
              </span>
              <span className="text-[10px] font-bold text-rose-300/90">Mảnh</span>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1">
              <Gem className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono-num text-xs font-black text-cyan-200">
                {wallet.gemsAvailable.toLocaleString('vi-VN')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectChristmasMap();
                onClose();
              }}
              className="hidden items-center gap-1 rounded-xl border border-rose-400/70 bg-gradient-to-r from-rose-600/35 to-purple-600/35 px-2.5 py-1 text-[11px] font-black text-rose-100 hover:brightness-115 sm:flex"
            >
              <Skull className="h-3.5 w-3.5 text-rose-300" /> Chọn Map Nightmare
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-xl border border-purple-900/80 bg-[#140d24] p-1.5 text-slate-300 hover:bg-purple-950 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-950/80 bg-[#0d0819] px-4 py-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTab('random')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'random'
                  ? 'border-rose-500 bg-rose-500/20 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                  : 'border-purple-950 bg-[#090512] text-slate-300 hover:bg-purple-950/50'
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              Quay Rương Nightmare
            </button>
            <button
              type="button"
              onClick={() => setTab('pass')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'pass'
                  ? 'border-purple-400 bg-purple-500/20 text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.2)]'
                  : 'border-purple-950 bg-[#090512] text-slate-300 hover:bg-purple-950/50'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              Nightmare Pass ({passState.points}/1000)
            </button>
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'shop'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-purple-950 bg-[#090512] text-slate-300 hover:bg-purple-950/50'
              }`}
            >
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              Nightmare Shop (599)
            </button>
            <button
              type="button"
              onClick={() => setTab('leaderboard')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'leaderboard'
                  ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-100'
                  : 'border-purple-950 bg-[#090512] text-slate-300 hover:bg-purple-950/50'
              }`}
            >
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              BXH Nightmare
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>
              Kỷ lục Ác Mộng:{' '}
              <strong className="font-mono-num text-rose-300">
                W{candyWallet.christmasBestWave}/{NIGHTMARE_TOTAL_WAVES}
              </strong>
            </span>
            <span>
              Thắng Boss:{' '}
              <strong className="font-mono-num text-purple-300">{candyWallet.christmasWins}</strong>
            </span>
          </div>
        </div>

        {/* ERROR BANNER */}
        {error && (
          <div className="mx-4 mt-2.5 flex items-center justify-between rounded-xl border border-rose-500/70 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="text-rose-300 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* CONTENT BODY */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'random' && (
            <div className="grid gap-4 lg:grid-cols-12">
              {/* LEFT: CRATE SELECTOR + ROLL CONTROLS + DROP RATES */}
              <div className="space-y-3 lg:col-span-7">
                {/* Crate Switcher */}
                <div className="grid grid-cols-2 gap-2">
                  {(['shadow', 'abyss'] as NightmareCrateType[]).map((cid) => {
                    const def = NIGHTMARE_CRATES[cid];
                    const active = crateType === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => {
                          setCrateType(cid);
                          setError(null);
                        }}
                        className={`rounded-2xl border p-3 text-left transition ${
                          active
                            ? cid === 'shadow'
                              ? 'border-purple-400 bg-gradient-to-br from-[#23103b] to-[#0d0818] shadow-[0_0_24px_rgba(168,85,247,0.28)]'
                              : 'border-rose-500 bg-gradient-to-br from-[#350919] to-[#0f0614] shadow-[0_0_24px_rgba(244,63,94,0.32)]'
                            : 'border-purple-950/90 bg-[#100a1d] hover:bg-[#160d29]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-white sm:text-sm">{def.name}</span>
                          <span className="rounded-lg bg-black/70 px-2 py-0.5 font-mono-num text-[11px] font-black text-rose-300">
                            {def.costCandySingle} Mảnh
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-purple-100/75">{def.subtitle}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Drop-rate Table for Selected Crate */}
                <div className="rounded-2xl border border-purple-950/90 bg-[#100a1c]/95 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-black tracking-wide text-rose-300 uppercase">
                      Tỷ Lệ Rơi — {crate.name}
                    </span>
                    <span className="text-[11px] text-purple-200/70">
                      Dùng Mảnh Ác Mộng · Mint #Index chống trùng
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {crate.pool.map((entry) => {
                      const def = UNITS[entry.unitId];
                      const meta = RARITY_META[def.rarity];
                      const skill = UNIT_SKILLS[entry.unitId];
                      return (
                        <div
                          key={entry.unitId}
                          className={`flex items-center gap-2.5 rounded-xl border p-2 ${meta.bgClass} ${meta.borderClass}`}
                        >
                          <UnitPortrait unitId={entry.unitId} size={36} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`text-[10px] font-black uppercase ${meta.textClass}`}>
                                {meta.label}
                              </span>
                              <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-bold text-rose-200">
                                {def.unitClass || def.role}
                              </span>
                            </div>
                            <div className="truncate text-xs font-black text-white">{def.name}</div>
                            <div className="text-[10px] text-slate-300">
                              DMG {formatCompactDamage(def.baseDamage)} · Tầm {def.baseRange} · CD{' '}
                              {(1 / Math.max(0.01, def.baseFireRate)).toFixed(2)}s · Skill:{' '}
                              <span className="text-amber-200">{skill.name}</span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-mono-num text-xs font-black text-amber-300">
                              {entry.probabilityPct}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Roll Buttons */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={busy || candyWallet.candyBalance < crate.costCandySingle}
                      onClick={() => handleRoll(1)}
                      className="flex flex-col items-center justify-center rounded-xl border border-purple-400/70 bg-purple-600/25 py-2.5 text-white transition hover:bg-purple-600/35 active:scale-[0.98] disabled:opacity-40"
                    >
                      <span className="text-xs font-black uppercase">
                        {busy ? 'Đang triệu hồi...' : 'Quay x1'}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 font-mono-num text-[11px] font-bold text-rose-200">
                        <Flame className="h-3.5 w-3.5 text-rose-300" />
                        {crate.costCandySingle} Mảnh Ác Mộng
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={busy || candyWallet.candyBalance < crate.costCandyMulti}
                      onClick={() => handleRoll(5)}
                      className="flex flex-col items-center justify-center rounded-xl border border-rose-300/80 bg-gradient-to-r from-rose-600 via-fuchsia-600 to-purple-600 py-2.5 text-white shadow-[0_0_20px_rgba(225,29,72,0.35)] transition hover:brightness-115 active:scale-[0.98] disabled:opacity-40"
                    >
                      <span className="text-xs font-black uppercase">
                        {busy ? 'Đang triệu hồi...' : 'Quay x5 Hắc Ám'}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 font-mono-num text-[11px] font-black text-amber-100">
                        <Flame className="h-3.5 w-3.5" />
                        {crate.costCandyMulti} Mảnh Ác Mộng
                      </span>
                    </button>
                  </div>

                  {candyWallet.candyBalance < crate.costCandySingle && (
                    <p className="mt-2 text-center text-[11px] font-semibold text-rose-300">
                      Chơi Map Cõi Ác Mộng (50 Waves) để kiếm +500 Mảnh Ác Mộng khi hạ Chúa Tể Nhật Thực (650M HP)!
                    </p>
                  )}
                </div>

                {/* Roll Result Reveal */}
                {lastResults && lastResults.length > 0 && (
                  <div className="rounded-2xl border border-rose-400/70 bg-[#140a21]/95 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-black text-rose-300 uppercase">
                        <Sparkles className="h-4 w-4" /> Kết Quả Triệu Hồi Vừa Nhận
                      </span>
                      <button
                        type="button"
                        onClick={() => setLastResults(null)}
                        className="text-[11px] font-bold text-slate-400 hover:text-white"
                      >
                        Ẩn
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {lastResults.map((res, idx) => {
                        const item = lastCreatedItems[idx];
                        const def = UNITS[res.unitId];
                        const meta = RARITY_META[def.rarity];
                        const isEquipped = equippedUnits.includes(res.unitId);
                        return (
                          <div
                            key={`${res.unitId}_${idx}`}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${meta.bgClass} ${meta.borderClass}`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <UnitPortrait unitId={res.unitId} size={34} />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                                    {meta.label}
                                  </span>
                                  {item && (
                                    <span className="rounded bg-slate-950 px-1 font-mono-num text-[9px] font-bold text-rose-300">
                                      {item.unitIndex}
                                    </span>
                                  )}
                                  {res.isNew && (
                                    <span className="rounded bg-emerald-500 px-1 text-[8px] font-black text-slate-950">
                                      MỚI!
                                    </span>
                                  )}
                                </div>
                                <div className="truncate text-xs font-black text-white">{def.name}</div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onToggleEquip(res.unitId)}
                              className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-black ${
                                isEquipped
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'border border-slate-600 bg-slate-950 text-slate-200 hover:bg-slate-800'
                              }`}
                            >
                              {isEquipped ? 'Đang đeo' : 'Trang bị'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT: ROLL HISTORY */}
              <div className="flex flex-col rounded-2xl border border-purple-950/90 bg-[#100a1c]/90 p-3 lg:col-span-5">
                <div className="mb-2 flex items-center justify-between border-b border-purple-950 pb-2">
                  <span className="flex items-center gap-1.5 text-xs font-black text-white uppercase">
                    <History className="h-4 w-4 text-rose-400" />
                    Lịch Sử Quay Gần Nhất
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {history.length} lượt
                  </span>
                </div>

                {history.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-purple-200/60">
                    Chưa có lịch sử quay Rương Bóng Tối / Rương Vực Thẳm. Hãy dùng Mảnh Ác Mộng để thử vận may!
                  </div>
                ) : (
                  <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                    {history.map((h) => {
                      const meta = RARITY_META[h.rarity];
                      return (
                        <div
                          key={h.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-purple-950/80 bg-[#090512] px-2.5 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <UnitPortrait unitId={h.unitId} size={28} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                                  {meta.label}
                                </span>
                                <span className="font-mono-num text-[10px] font-bold text-purple-300">
                                  {h.unitIndex}
                                </span>
                                <span className="rounded bg-purple-950/80 px-1 text-[9px] text-rose-200">
                                  {getCrateBadgeLabel(h.crateType)}
                                </span>
                              </div>
                              <div className="truncate text-xs font-bold text-white">{h.unitName}</div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-mono-num text-[10px] font-bold text-rose-300">
                              -{h.costCandy} Mảnh
                            </div>
                            <div className="text-[9px] text-slate-500">
                              {new Date(h.timestamp).toLocaleTimeString('vi-VN')}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'pass' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-purple-500/45 bg-[#120a21] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-purple-200">
                      NIGHTMARE PASS — 5 UNIT ÁC MỘNG MIỄN PHÍ
                    </h3>
                    <p className="text-xs text-slate-300">
                      Tích Điểm Ác Mộng tự động khi vượt Wave trong Map Cõi Ác Mộng (Wave 50 thưởng +250 điểm).
                    </p>
                  </div>
                  <div className="rounded-xl border border-purple-400/50 bg-purple-500/15 px-3 py-1 font-mono-num text-sm font-black text-purple-200">
                    {passState.points} / 1,000 Điểm
                  </div>
                </div>
                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-rose-500 transition-all duration-300"
                    style={{ width: `${passPct}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {NIGHTMARE_PASS_TIERS.map((t) => {
                  const def = UNITS[t.unitId];
                  const meta = RARITY_META[def.rarity];
                  const claimed = passState.claimedTiers.includes(t.tier);
                  const unlocked = passState.points >= t.requiredPoints;
                  return (
                    <div
                      key={t.tier}
                      className={`flex flex-col justify-between rounded-2xl border p-3 ${meta.bgClass} ${meta.borderClass}`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg bg-slate-950/90 px-2 py-0.5 text-[10px] font-black text-purple-300">
                            {t.label} · {t.requiredPoints} Điểm
                          </span>
                          <span className={`text-[10px] font-black uppercase ${meta.textClass}`}>
                            {meta.label}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2.5">
                          <UnitPortrait unitId={t.unitId} size={42} />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-black text-white">{def.name}</div>
                            <div className="text-[11px] font-bold text-rose-200">
                              {def.unitClass} · DMG {formatCompactDamage(def.baseDamage)}
                            </div>
                          </div>
                        </div>

                        <p className="mt-2 text-[11px] leading-snug text-slate-300">{t.description}</p>
                      </div>

                      <div className="mt-3">
                        {claimed ? (
                          <div className="flex items-center justify-center gap-1 rounded-xl border border-emerald-400/50 bg-emerald-500/20 py-1.5 text-xs font-black text-emerald-200">
                            <Check className="h-3.5 w-3.5" /> Đã Nhận Mốc Tier {t.tier}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!unlocked || busy}
                            onClick={() => handleClaimPass(t.tier)}
                            className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-black transition ${
                              unlocked
                                ? 'bg-gradient-to-r from-purple-500 to-rose-500 text-white hover:brightness-110'
                                : 'border border-slate-700 bg-slate-950/80 text-slate-400'
                            }`}
                          >
                            {unlocked ? (
                              <>
                                <Flame className="h-3.5 w-3.5" /> Nhận Miễn Phí
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" /> Cần {t.requiredPoints} Điểm
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="grid gap-3 md:grid-cols-2">
              {NIGHTMARE_SHOP_ITEMS.map((item) => {
                const def = UNITS[item.unitId];
                const meta = RARITY_META[def.rarity];
                const skill = UNIT_SKILLS[item.unitId];
                const purchased = passState.purchasedShopUnits.includes(item.unitId);
                return (
                  <div
                    key={item.unitId}
                    className={`flex flex-col justify-between rounded-2xl border p-4 ${meta.bgClass} ${meta.borderClass}`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-rose-500/20 px-2 py-0.5 text-[10px] font-black text-rose-300">
                          {item.robuxDisplay} · Độc Quyền Nightmare
                        </span>
                        <span className={`text-xs font-black uppercase ${meta.textClass}`}>
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <UnitPortrait unitId={item.unitId} size={52} />
                        <div>
                          <h3 className="text-base font-black text-white">{def.name}</h3>
                          <div className="text-xs font-bold text-purple-200">{def.unitClass}</div>
                          <div className="mt-0.5 font-mono-num text-[11px] text-amber-300">
                            {def.ability}
                          </div>
                        </div>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
                        {def.description}
                      </p>

                      <div className="mt-2.5 rounded-xl border border-purple-950/90 bg-slate-950/90 p-2 text-[11px]">
                        <div className="font-black text-rose-300">Skill: {skill.name}</div>
                        <div className="text-slate-300">{skill.description}</div>
                      </div>
                    </div>

                    <div className="mt-3.5">
                      {purchased ? (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/20 py-2 text-xs font-black text-emerald-200">
                          <Check className="h-4 w-4" /> Đã Sở Hữu Trong Kho Index
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busy || candyWallet.candyBalance < item.candyCost}
                            onClick={() => handleBuyShop(item.unitId, 'candy')}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2 text-xs font-black text-white hover:bg-rose-500 disabled:opacity-40"
                          >
                            <Flame className="h-3.5 w-3.5" />
                            {item.candyCost} Mảnh
                          </button>
                          <button
                            type="button"
                            disabled={busy || wallet.gemsAvailable < item.gemCost}
                            onClick={() => handleBuyShop(item.unitId, 'gems')}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 py-2 text-xs font-black text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
                          >
                            <Gem className="h-3.5 w-3.5" />
                            {item.gemCost} Gems
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'leaderboard' && (
            <div className="rounded-2xl border border-purple-950/90 bg-[#100a1c] p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-black text-rose-300">
                  <Trophy className="h-4 w-4 text-amber-300" /> Bảng Xếp Hạng Sự Kiện Nightmare
                </h3>
                <button
                  type="button"
                  onClick={loadLeaderboard}
                  className="rounded-lg bg-purple-950 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-purple-900"
                >
                  Làm mới
                </button>
              </div>

              {loadingLb ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  <Clock className="mx-auto mb-1.5 h-5 w-5 animate-spin text-rose-400" />
                  Đang tải bảng xếp hạng Nightmare...
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Chưa có kỷ lục Ác Mộng nào. Hãy vào Map Cõi Ác Mộng để ghi danh đầu tiên!
                </div>
              ) : (
                <div className="space-y-1.5">
                  {leaderboard.map((entry) => {
                    const isMe = entry.playerId === localPlayerId;
                    return (
                      <div
                        key={entry.playerId}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          isMe
                            ? 'border-rose-400 bg-rose-500/15'
                            : 'border-purple-950/80 bg-[#090512]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 font-mono-num text-sm font-black text-amber-300">
                            #{entry.rank}
                          </span>
                          <div>
                            <div className="font-bold text-white">
                              {entry.playerName}{' '}
                              {isMe && (
                                <span className="rounded bg-rose-500 px-1 text-[9px] font-black text-white">
                                  BẠN
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400">ID: {entry.playerId}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-right">
                          <div>
                            <div className="text-[10px] text-slate-400">Wave cao nhất</div>
                            <div className="font-mono-num font-black text-rose-300">
                              {entry.bestWave}/{NIGHTMARE_TOTAL_WAVES}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400">Thắng Boss</div>
                            <div className="font-mono-num font-black text-purple-300">
                              {entry.wins}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400">Tổng Mảnh</div>
                            <div className="font-mono-num font-black text-amber-300">
                              {entry.totalCandyEarned.toLocaleString('vi-VN')}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

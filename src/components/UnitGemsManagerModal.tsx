import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowUpCircle,
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Gem,
  Layers,
  Lock,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  Wallet,
  X,
} from 'lucide-react';
import {
  DAILY_CHECKIN_GEMS,
  formatCompactDamage,
  getUnitAllSkills,
  getUnitMaxLevel,
  getUnitSkillDamageAtLevel,
  getUnitStatsAtLevel,
  getUnitUpgradeGemCost,
  MAX_UNIT_LEVEL,
  META_TIER_META,
  RARITY_META,
  UNIT_LIST,
  UNIT_SKILLS,
  UNITS,
} from '../game/catalog';
import {
  AuditLogCategory,
  AuditLogPage,
  AuditLogRecord,
  InventoryItemRecord,
  MetaTier,
  Rarity,
  UnitCatalogStatus,
  UnitDef,
  UnitId,
  WalletSnapshot,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

interface UnitGemsManagerModalProps {
  wallet: WalletSnapshot;
  inventory: InventoryItemRecord[];
  equippedUnits: UnitId[];
  busy: boolean;
  onClose: () => void;
  onFetchCatalog: (params: {
    rarity?: Rarity | 'ALL';
    status?: UnitCatalogStatus | 'ALL';
    eventTag?: string;
    metaTier?: MetaTier | 'ALL';
    search?: string;
  }) => Promise<{ total: number; units: UnitDef[] }>;
  onFetchInventory: (params: {
    index?: string;
    search?: string;
    rarity?: Rarity | 'ALL';
    level?: number;
    eventTag?: string;
    metaTier?: MetaTier | 'ALL';
    sortBy?: 'index' | 'rarity' | 'level' | 'value';
    sortDir?: 'asc' | 'desc';
  }) => Promise<{ total: number; items: InventoryItemRecord[] }>;
  onRecruitUnit: (unitId: UnitId) => Promise<void>;
  onUpgradeUnit: (instanceId: string) => Promise<void>;
  onClaimDailyCheckin: () => Promise<void>;
  onToggleEquip: (unitId: UnitId) => void;
  onFetchAuditLogs: (params: {
    page?: number;
    limit?: number;
    category?: AuditLogCategory | 'ALL';
    action?: string;
    eventTag?: string;
    from?: number;
    to?: number;
    search?: string;
  }) => Promise<AuditLogPage>;
  onFetchAuditLogDetail: (logId: string) => Promise<{ record: AuditLogRecord }>;
}

type ManagerTab = 'inventory' | 'catalog' | 'wallet' | 'logs';

export const UnitGemsManagerModal: React.FC<UnitGemsManagerModalProps> = ({
  wallet,
  inventory,
  equippedUnits,
  busy,
  onClose,
  onFetchCatalog,
  onFetchInventory,
  onRecruitUnit,
  onUpgradeUnit,
  onClaimDailyCheckin,
  onToggleEquip,
  onFetchAuditLogs,
  onFetchAuditLogDetail,
}) => {
  const [tab, setTab] = useState<ManagerTab>('inventory');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Inventory Filters & Server Query State
  const [invSearch, setInvSearch] = useState('');
  const [invIndexQuery, setInvIndexQuery] = useState('');
  const [invRarity, setInvRarity] = useState<Rarity | 'ALL'>('ALL');
  const [invMetaTier, setInvMetaTier] = useState<MetaTier | 'ALL'>('ALL');
  const [invLevel, setInvLevel] = useState<number>(0);
  const [invEventTag, setInvEventTag] = useState<string>('ALL');
  const [invSortBy, setInvSortBy] = useState<'index' | 'rarity' | 'level' | 'value'>('index');
  const [invSortDir, setInvSortDir] = useState<'asc' | 'desc'>('asc');
  const [invRows, setInvRows] = useState<InventoryItemRecord[]>(inventory);
  const [invLoading, setInvLoading] = useState(false);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(
    inventory[0]?.instanceId || null,
  );

  // Catalog Filters
  const [catSearch, setCatSearch] = useState('');
  const [catRarity, setCatRarity] = useState<Rarity | 'ALL'>('ALL');
  const [catMetaTier, setCatMetaTier] = useState<MetaTier | 'ALL'>('ALL');
  const [catStatus, setCatStatus] = useState<UnitCatalogStatus | 'ALL'>('ALL');
  const [catEventTag, setCatEventTag] = useState<string>('ALL');
  const [catUnits, setCatUnits] = useState<UnitDef[]>([]);
  const [catLoading, setCatLoading] = useState(false);

  // Audit Logs State
  const [logPage, setLogPage] = useState(1);
  const [logCategory, setLogCategory] = useState<AuditLogCategory | 'ALL'>('ALL');
  const [logAction, setLogAction] = useState('ALL');
  const [logEventTag, setLogEventTag] = useState('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [logFromDate, setLogFromDate] = useState('');
  const [logToDate, setLogToDate] = useState('');
  const [logData, setLogData] = useState<AuditLogPage>({
    items: [],
    total: 0,
    page: 1,
    limit: 8,
    totalPages: 1,
  });
  const [logLoading, setLogLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  const loadInventory = useCallback(() => {
    setInvLoading(true);
    onFetchInventory({
      index: invIndexQuery.trim() || undefined,
      search: invSearch.trim() || undefined,
      rarity: invRarity,
      level: invLevel > 0 ? invLevel : undefined,
      eventTag: invEventTag,
      metaTier: invMetaTier,
      sortBy: invSortBy,
      sortDir: invSortDir,
    })
      .then((res) => {
        setInvRows(res.items);
        if (res.items.length > 0 && !res.items.some((x) => x.instanceId === selectedInstanceId)) {
          setSelectedInstanceId(res.items[0].instanceId);
        }
      })
      .catch((err: unknown) => {
        setActionError(err instanceof Error ? err.message : 'Không tải được kho Unit.');
      })
      .finally(() => setInvLoading(false));
  }, [
    onFetchInventory,
    invIndexQuery,
    invSearch,
    invRarity,
    invLevel,
    invEventTag,
    invMetaTier,
    invSortBy,
    invSortDir,
    selectedInstanceId,
  ]);

  useEffect(() => {
    if (tab === 'inventory') {
      loadInventory();
    }
  }, [tab, loadInventory, inventory]);

  useEffect(() => {
    if (tab !== 'catalog') return;
    let active = true;
    setCatLoading(true);
    onFetchCatalog({
      rarity: catRarity,
      status: catStatus,
      eventTag: catEventTag,
      metaTier: catMetaTier,
      search: catSearch.trim() || undefined,
    })
      .then((res) => {
        if (active) setCatUnits(res.units);
      })
      .catch((err: unknown) => {
        if (active) setActionError(err instanceof Error ? err.message : 'Không tải được Catalog.');
      })
      .finally(() => {
        if (active) setCatLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, onFetchCatalog, catRarity, catStatus, catEventTag, catMetaTier, catSearch]);

  const loadLogs = useCallback(() => {
    setLogLoading(true);
    const fromMs = logFromDate ? new Date(`${logFromDate}T00:00:00`).getTime() : undefined;
    const toMs = logToDate ? new Date(`${logToDate}T23:59:59`).getTime() : undefined;
    onFetchAuditLogs({
      page: logPage,
      limit: 8,
      category: logCategory,
      action: logAction,
      eventTag: logEventTag,
      from: fromMs,
      to: toMs,
      search: logSearch.trim() || undefined,
    })
      .then((res) => setLogData(res))
      .catch((err: unknown) => {
        setActionError(err instanceof Error ? err.message : 'Không tải được nhật ký.');
      })
      .finally(() => setLogLoading(false));
  }, [
    onFetchAuditLogs,
    logPage,
    logCategory,
    logAction,
    logEventTag,
    logFromDate,
    logToDate,
    logSearch,
  ]);

  useEffect(() => {
    if (tab === 'logs') {
      loadLogs();
    }
  }, [tab, loadLogs]);

  const selectedItem = useMemo(
    () =>
      invRows.find((x) => x.instanceId === selectedInstanceId) ||
      inventory.find((x) => x.instanceId === selectedInstanceId) ||
      invRows[0] ||
      null,
    [invRows, inventory, selectedInstanceId],
  );

  const runAction = async (fn: () => Promise<void>, okMessage: string) => {
    setActionError(null);
    setActionSuccess(null);
    try {
      await fn();
      setActionSuccess(okMessage);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Thao tác thất bại.');
    }
  };

  const dailyPct = Math.min(100, Math.round((wallet.dailyEarned / Math.max(1, wallet.dailyCap)) * 100));

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/92 p-2 sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2.5">
            <Layers className="h-4 w-4 text-sky-400" />
            <div>
              <h2 className="text-xs font-black tracking-wide text-white sm:text-sm">
                QUẢN LÝ UNIT INDEX & VÍ GEMS
              </h2>
              <p className="text-[10px] text-slate-400">
                Định danh duy nhất <span className="font-mono-num text-sky-300">#001</span> · Chống dupe đa tầng · Kiểm toán ACID
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-slate-900 px-2.5 py-1 text-xs">
              <Gem className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono-num font-black text-cyan-300">
                {wallet.gemsAvailable.toLocaleString('vi-VN')}
              </span>
              <span className="text-[10px] text-slate-400">Gems</span>
              {wallet.gemsFrozen > 0 && (
                <span className="font-mono-num text-[10px] text-amber-300">
                  · {wallet.gemsFrozen.toLocaleString('vi-VN')} Freeze
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-950/70 px-3 py-2 sm:px-4">
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              tab === 'inventory'
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Kho Unit & Index ({inventory.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              tab === 'catalog'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Danh Mục {UNIT_LIST.length} Unit
          </button>

          <button
            type="button"
            onClick={() => setTab('wallet')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              tab === 'wallet'
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            Ví Gems & Điểm Danh
          </button>

          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              tab === 'logs'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            Nhật Ký Unit & Gems
          </button>
        </div>

        {/* Feedback Banners */}
        {actionError && (
          <div className="border-b border-rose-500/40 bg-rose-500/15 px-4 py-1.5 text-xs font-bold text-rose-200">
            {actionError}
          </div>
        )}
        {actionSuccess && (
          <div className="border-b border-emerald-500/40 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-200">
            {actionSuccess}
          </div>
        )}

        {/* TAB 1: INVENTORY & INDEX */}
        {tab === 'inventory' && (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-950/40 px-3 py-2 text-xs">
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
                <span className="font-mono-num text-[11px] font-bold text-sky-400">#</span>
                <input
                  type="text"
                  value={invIndexQuery}
                  onChange={(e) => setInvIndexQuery(e.target.value)}
                  placeholder="Index (001)"
                  className="w-20 bg-transparent font-mono-num text-xs text-white outline-none"
                />
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Tìm tên Unit..."
                  className="w-32 bg-transparent text-xs text-white outline-none"
                />
              </div>

              <select
                value={invRarity}
                onChange={(e) => setInvRarity(e.target.value as Rarity | 'ALL')}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi phẩm chất</option>
                <option value="common">Common</option>
                <option value="rare">Rare</option>
                <option value="epic">Epic</option>
                <option value="legendary">Legendary</option>
                <option value="mythic">Mythic</option>
                <option value="special">Special</option>
                <option value="godly">Godly</option>
                <option value="ultimate">Ultimate</option>
                <option value="celestial">Celestial</option>
                <option value="secret">Secret</option>
                <option value="divine">Divine</option>
                <option value="super_divine">Super Divine</option>
                <option value="error">Error???!!</option>
              </select>

              <select
                value={invMetaTier}
                onChange={(e) => setInvMetaTier(e.target.value as MetaTier | 'ALL')}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi Meta Tier</option>
                <option value="S">Cấp S</option>
                <option value="A">Cấp A</option>
                <option value="Special">Chuyên dụng</option>
                <option value="C">Cấp C</option>
                <option value="D">Cấp D</option>
              </select>

              <select
                value={invLevel}
                onChange={(e) => setInvLevel(Number(e.target.value))}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value={0}>Mọi Level</option>
                {[1, 2, 3, 4, 5].map((lv) => (
                  <option key={lv} value={lv}>
                    LV {lv}
                  </option>
                ))}
              </select>

              <select
                value={invEventTag}
                onChange={(e) => setInvEventTag(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-emerald-300 outline-none"
              >
                <option value="ALL">Mọi Event Tag</option>
                <option value="ANY_EVENT">Tất cả Unit Event</option>
                <option value="Nightmare">Nightmare (Ác Mộng)</option>
                <option value="Christmas">Christmas (Lưu trữ)</option>
                <option value="StPatrick2024">StPatrick2024</option>
                <option value="Event">Event</option>
              </select>

              <select
                value={invSortBy}
                onChange={(e) =>
                  setInvSortBy(e.target.value as 'index' | 'rarity' | 'level' | 'value')
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="index">Sắp xếp: Index #</option>
                <option value="rarity">Sắp xếp: Phẩm chất</option>
                <option value="level">Sắp xếp: Cấp độ</option>
                <option value="value">Sắp xếp: Giá trị Gems</option>
              </select>

              <button
                type="button"
                onClick={() => setInvSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <ArrowDownUp className="h-3.5 w-3.5 text-sky-400" />
                {invSortDir === 'asc' ? 'Tăng' : 'Giảm'}
              </button>
            </div>

            {/* Split Inventory List + Inspector */}
            <div className="grid flex-1 gap-3 overflow-hidden p-3 md:grid-cols-12">
              {/* List */}
              <div className="overflow-y-auto pr-1 md:col-span-7 space-y-1.5">
                {invLoading && invRows.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">Đang tải kho Unit...</div>
                ) : invRows.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Không có Unit nào khớp điều kiện lọc.
                  </div>
                ) : (
                  invRows.map((item) => {
                    const rMeta = RARITY_META[item.rarity];
                    const itemMaxLv = getUnitMaxLevel(item.unitId);
                    const selected = selectedItem?.instanceId === item.instanceId;
                    const isEquipped = equippedUnits.includes(item.unitId);
                    return (
                      <button
                        key={item.instanceId}
                        type="button"
                        onClick={() => setSelectedInstanceId(item.instanceId)}
                        className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                          selected
                            ? 'border-sky-400 bg-slate-800/90'
                            : 'border-slate-800 bg-slate-950/70 hover:bg-slate-900'
                        }`}
                      >
                        <UnitPortrait unitId={item.unitId} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-num text-xs font-black text-sky-300">
                              {item.unitIndex}
                            </span>
                            <span className="truncate text-xs font-black text-white">{item.name}</span>
                            {isEquipped && (
                              <span className="text-[10px] font-bold text-emerald-400">· Đang đeo</span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-400">
                            <span className={`font-bold ${rMeta.textClass}`}>{rMeta.label}</span>
                            <span>·</span>
                            <span>Cấp {item.metaTier}</span>
                            <span>·</span>
                            <span className="font-mono-num font-bold text-amber-300">
                              LV {item.level}/{itemMaxLv}
                            </span>
                            {item.eventTag && (
                              <>
                                <span>·</span>
                                <span className="font-bold text-emerald-300">
                                  Event: {item.eventTag}
                                </span>
                              </>
                            )}
                            {item.bound && (
                              <>
                                <span>·</span>
                                <span className="font-bold text-rose-300">Bound</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono-num text-[11px]">
                          <div className="font-bold text-white">DMG {formatCompactDamage(item.damage)}</div>
                          <div className="text-cyan-300">~{item.estimatedValue}G</div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Detail & ACID Gem Upgrade Inspector */}
              <div className="overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3 md:col-span-5">
                {!selectedItem ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    Chọn một Unit bên trái để xem chi tiết & nâng cấp.
                  </div>
                ) : (
                  (() => {
                    const rMeta = RARITY_META[selectedItem.rarity];
                    const def = UNITS[selectedItem.unitId];
                    const itemMaxLv = getUnitMaxLevel(selectedItem.unitId);
                    const upgradeCost = getUnitUpgradeGemCost(
                      selectedItem.rarity,
                      selectedItem.level,
                      itemMaxLv,
                    );
                    const nextStats =
                      selectedItem.level < itemMaxLv
                        ? getUnitStatsAtLevel(selectedItem.unitId, selectedItem.level + 1, itemMaxLv)
                        : null;
                    const dps = Math.round(selectedItem.damage * selectedItem.attackSpeed);
                    const isEquipped = equippedUnits.includes(selectedItem.unitId);

                    return (
                      <div className="space-y-3 text-xs">
                        <div className="flex items-start gap-3 border-b border-slate-800 pb-2.5">
                          <UnitPortrait unitId={selectedItem.unitId} size={46} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num text-sm font-black text-sky-300">
                                {selectedItem.unitIndex}
                              </span>
                              <h3 className="truncate text-sm font-black text-white">
                                {selectedItem.name}
                              </h3>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">
                              <span className={`font-bold ${rMeta.textClass}`}>{rMeta.label}</span>
                              {' · '}
                              <span>{META_TIER_META[selectedItem.metaTier].label}</span>
                              {' · '}
                              <span className="font-mono-num font-bold text-amber-300">
                                LV {selectedItem.level}/{itemMaxLv}
                              </span>
                            </p>
                            {selectedItem.eventTag && (
                              <p className="mt-0.5 text-[11px] font-bold text-emerald-300">
                                Sự kiện giới hạn: {selectedItem.eventTag} (Chỉ trao đổi qua Trade)
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 font-mono-num">
                          <div className="rounded-lg border border-slate-800 bg-slate-900 p-2">
                            <div className="text-[10px] text-slate-400">Sát thương / Đòn</div>
                            <div className="text-sm font-black text-rose-300">
                              {formatCompactDamage(selectedItem.damage)}
                              {nextStats && (
                                <span className="ml-1 text-[10px] text-emerald-400">
                                  -&gt; {formatCompactDamage(nextStats.damage)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-slate-900 p-2">
                            <div className="text-[10px] text-slate-400">DPS / Tốc bắn</div>
                            <div className="text-sm font-black text-amber-300">
                              {formatCompactDamage(dps)} ({selectedItem.attackSpeed}/s)
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-slate-900 p-2">
                            <div className="text-[10px] text-slate-400">Tầm đánh</div>
                            <div className="text-sm font-black text-sky-300">
                              {selectedItem.range}m
                              {nextStats && (
                                <span className="ml-1 text-[10px] text-emerald-400">
                                  -&gt; {nextStats.range}m
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-slate-900 p-2">
                            <div className="text-[10px] text-slate-400">Định giá Gems</div>
                            <div className="text-sm font-black text-cyan-300">
                              ~{selectedItem.estimatedValue.toLocaleString('vi-VN')} G
                            </div>
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                          <div className="text-[11px] font-bold text-slate-300">Kỹ năng &amp; Tuyệt chiêu</div>
                          <div className="mt-0.5 text-[11px] text-slate-200">{selectedItem.ability}</div>
                          {(() => {
                            const sk = UNIT_SKILLS[selectedItem.unitId];
                            if (!sk) return null;
                            const allSk = getUnitAllSkills(selectedItem.unitId);
                            const currentSkillDmg = getUnitSkillDamageAtLevel(
                              selectedItem.unitId,
                              selectedItem.level,
                              itemMaxLv,
                            );
                            return (
                              <div className="mt-1.5 space-y-1.5">
                                <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-black" style={{ color: sk.accentHex }}>
                                      Tuyệt chiêu: {sk.name}
                                    </span>
                                    <span className="font-mono-num font-black text-amber-300">
                                      {currentSkillDmg > 0
                                        ? `${formatCompactDamage(currentSkillDmg)} (Max Lv${itemMaxLv}: ${formatCompactDamage(sk.maxLevelDamage)})`
                                        : `+$${(sk.bonusCash ?? 0) * selectedItem.level}`}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 text-[10px] text-slate-300">{sk.description}</div>
                                </div>
                                {allSk.slice(1).map((ex) => (
                                  <div
                                    key={ex.id}
                                    className="rounded-lg border border-slate-800 bg-slate-950/75 px-2 py-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2 text-[10px]">
                                      <span className="font-black" style={{ color: ex.accentHex }}>
                                        {ex.name}
                                      </span>
                                      <span className="font-mono-num font-bold text-amber-300">
                                        {ex.requiresForm2 ? 'Form 2 (+7000% ST)' : `×${ex.damageScale}`}
                                      </span>
                                    </div>
                                    <div className="mt-0.5 text-[9.5px] text-slate-300">{ex.description}</div>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                          {def && (
                            <div className="mt-1.5 text-[10px] text-slate-400">{def.description}</div>
                          )}
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-400">
                          <div className="flex justify-between">
                            <span>Instance ID:</span>
                            <span className="font-mono-num text-slate-200">{selectedItem.instanceId}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Nguồn gốc (Origin):</span>
                            <span className="font-mono-num text-slate-200">
                              {selectedItem.originOwnerId} ({selectedItem.originIndex})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Trạng thái giao dịch:</span>
                            <span
                              className={`font-bold ${
                                selectedItem.bound
                                  ? 'text-rose-300'
                                  : selectedItem.lockedByTradeId
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              {selectedItem.bound
                                ? 'Khóa tài khoản (Bound)'
                                : selectedItem.lockedByTradeId
                                  ? `Đang khóa trong Trade #${selectedItem.lockedByTradeId}`
                                  : 'Cho phép Trade'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={
                              busy ||
                              upgradeCost === null ||
                              Boolean(selectedItem.lockedByTradeId) ||
                              wallet.gemsAvailable < upgradeCost
                            }
                            onClick={() =>
                              upgradeCost !== null &&
                              runAction(
                                () => onUpgradeUnit(selectedItem.instanceId),
                                `Nâng cấp ${selectedItem.name} (${selectedItem.unitIndex}) thành công!`,
                              )
                            }
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            <ArrowUpCircle className="h-4 w-4" />
                            {upgradeCost === null
                              ? `Đã Đạt LV Tối Đa (${itemMaxLv})`
                              : `Nâng Cấp LV ${selectedItem.level + 1} (-${upgradeCost} Gems)`}
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleEquip(selectedItem.unitId)}
                            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                              isEquipped
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            <Swords className="h-3.5 w-3.5" />
                            {isEquipped ? 'Đang Trang Bị' : 'Đeo Vào Đội'}
                          </button>
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FULL UNIT CATALOG (43 UNITS) */}
        {tab === 'catalog' && (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-950/40 px-3 py-2 text-xs">
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Tìm tên hoặc kỹ năng..."
                  className="w-40 bg-transparent text-xs text-white outline-none"
                />
              </div>

              <select
                value={catMetaTier}
                onChange={(e) => setCatMetaTier(e.target.value as MetaTier | 'ALL')}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi cấp Meta</option>
                <option value="S">Cấp S (Mạnh nhất)</option>
                <option value="A">Cấp A (Ổn định)</option>
                <option value="Special">Chuyên dụng</option>
                <option value="C">Cấp C</option>
                <option value="D">Cấp D</option>
              </select>

              <select
                value={catRarity}
                onChange={(e) => setCatRarity(e.target.value as Rarity | 'ALL')}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi phẩm chất</option>
                <option value="common">Common</option>
                <option value="rare">Rare</option>
                <option value="epic">Epic</option>
                <option value="legendary">Legendary</option>
                <option value="mythic">Mythic</option>
                <option value="special">Special</option>
                <option value="godly">Godly</option>
                <option value="ultimate">Ultimate</option>
                <option value="celestial">Celestial</option>
                <option value="secret">Secret</option>
                <option value="divine">Divine</option>
                <option value="super_divine">Super Divine</option>
                <option value="error">Error???!!</option>
              </select>

              <select
                value={catStatus}
                onChange={(e) => setCatStatus(e.target.value as UnitCatalogStatus | 'ALL')}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="available">Available (Chiêu mộ Gems)</option>
                <option value="event">Event (Sự kiện / Trade)</option>
              </select>

              <select
                value={catEventTag}
                onChange={(e) => setCatEventTag(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-emerald-300 outline-none"
              >
                <option value="ALL">Mọi sự kiện</option>
                <option value="ANY_EVENT">Tất cả Event</option>
                <option value="Nightmare">Nightmare (Ác Mộng)</option>
                <option value="Christmas">Christmas (Lưu trữ)</option>
                <option value="StPatrick2024">StPatrick2024 (Clover)</option>
                <option value="Event">Event</option>
              </select>

              <span className="ml-auto font-mono-num text-[11px] font-bold text-slate-400">
                {catUnits.length} Unit
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {catLoading ? (
                <div className="py-10 text-center text-xs text-slate-400">Đang tải danh mục...</div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {catUnits.map((u) => {
                    const rMeta = RARITY_META[u.rarity];
                    const isEventOnly = u.status !== 'available' || u.recruitGemCost === null;
                    return (
                      <div
                        key={u.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs"
                      >
                        <div>
                          <div className="flex items-start gap-2.5">
                            <UnitPortrait unitId={u.id} size={38} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-black text-white">{u.name}</div>
                              <div className="mt-0.5 text-[10px] text-slate-400">
                                <span className={`font-bold ${rMeta.textClass}`}>{rMeta.label}</span>
                                {' · '}
                                <span className={META_TIER_META[u.metaTier].colorClass}>
                                  Cấp {u.metaTier}
                                </span>
                                {u.eventTag && (
                                  <>
                                    {' · '}
                                    <span className="font-bold text-emerald-300">{u.eventTag}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <p className="mt-2 text-[11px] font-semibold text-sky-300">{u.ability}</p>
                          {UNIT_SKILLS[u.id] && (
                            <div className="mt-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2 py-1 text-[10px]">
                              <span className="font-black" style={{ color: UNIT_SKILLS[u.id].accentHex }}>
                                Skill: {UNIT_SKILLS[u.id].name}
                              </span>
                              <span className="ml-1 font-mono-num font-bold text-amber-300">
                                ({UNIT_SKILLS[u.id].maxLevelDamage > 0
                                  ? `Max Lv${getUnitMaxLevel(u.id)}: ${formatCompactDamage(UNIT_SKILLS[u.id].maxLevelDamage)}`
                                  : `+$${UNIT_SKILLS[u.id].bonusCash ?? 0} cash`})
                              </span>
                              {getUnitAllSkills(u.id).length > 1 && (
                                <div className="mt-0.5 text-[9.5px] font-semibold text-amber-200">
                                  + {getUnitAllSkills(u.id).length - 1} kỹ năng đặc biệt (Cửu Ngũ, Tường Vân &amp; 3 kỹ năng Form 2)
                                </div>
                              )}
                            </div>
                          )}
                          <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                            {u.description}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-800 pt-2">
                          <div className="font-mono-num text-[10px] text-slate-300">
                            DMG {formatCompactDamage(u.baseDamage)} · {u.baseRange}m · ~{u.estimatedValue}G
                          </div>

                          {u.isGemRandomOnly ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-fuchsia-300">
                              <Sparkles className="h-3 w-3" /> Quay Gems (0.1%)
                            </span>
                          ) : isEventOnly ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-300">
                              <Lock className="h-3 w-3" /> Chỉ Trade/Chợ
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busy || wallet.gemsAvailable < (u.recruitGemCost || 0)}
                              onClick={() =>
                                runAction(
                                  () => onRecruitUnit(u.id),
                                  `Đã chiêu mộ ${u.name} (-${u.recruitGemCost} Gems) và cấp Index mới!`,
                                )
                              }
                              className="flex items-center gap-1 rounded-lg bg-cyan-500 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500"
                            >
                              <Sparkles className="h-3 w-3" />
                              {u.recruitGemCost} Gems
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GEMS WALLET */}
        {tab === 'wallet' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-cyan-500/40 bg-slate-950 p-3">
                <div className="text-[11px] font-bold text-slate-400">Gems Khả Dụng</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono-num text-2xl font-black text-cyan-300">
                  <Gem className="h-5 w-5" />
                  {wallet.gemsAvailable.toLocaleString('vi-VN')}
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/40 bg-slate-950 p-3">
                <div className="text-[11px] font-bold text-slate-400">Gems Đang Freeze (Trade)</div>
                <div className="mt-1 font-mono-num text-2xl font-black text-amber-300">
                  {wallet.gemsFrozen.toLocaleString('vi-VN')}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-3">
                <div className="text-[11px] font-bold text-slate-400">Index Unit Tiếp Theo</div>
                <div className="mt-1 font-mono-num text-2xl font-black text-emerald-300">
                  #{String(wallet.nextUnitIndex).padStart(3, '0')}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="text-[11px] font-bold text-slate-400">Hạn Mức Kiếm Ngày</div>
                <div className="mt-1 font-mono-num text-lg font-black text-white">
                  {wallet.dailyEarned.toLocaleString('vi-VN')} / {wallet.dailyCap.toLocaleString('vi-VN')}
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-emerald-400" style={{ width: `${dailyPct}%` }} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-slate-950 p-4">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-black text-white">
                  <CalendarCheck className="h-4 w-4 text-emerald-400" />
                  Điểm Danh Nhận Gems Miễn Phí
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Nhận +{DAILY_CHECKIN_GEMS} Gems mỗi phiên/ngày và thắng Map Tử Địa (+120 Gems) để nâng cấp Unit hoặc Trade.
                </p>
              </div>
              <button
                type="button"
                disabled={busy || wallet.dailyCheckinClaimed}
                onClick={() =>
                  runAction(
                    onClaimDailyCheckin,
                    `Điểm danh thành công! Bạn nhận +${DAILY_CHECKIN_GEMS} Gems vào ví.`,
                  )
                }
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
              >
                {wallet.dailyCheckinClaimed
                  ? 'Đã Điểm Danh Hôm Nay'
                  : `Nhận +${DAILY_CHECKIN_GEMS} Gems`}
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-sky-300">
                <ShieldCheck className="h-4 w-4" />
                Cơ Chế Bảo Mật Ví Gems & Unit Index
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                Mỗi thay đổi số dư Gems (điểm danh, thắng Map Tử Địa, chiêu mộ Catalog, nâng cấp Unit, mua Spell, hoặc quyết toán Trade) đều chạy trong{' '}
                <strong className="text-white">giao dịch ACID với khóa hàng (Row Lock) và kiểm tra phiên bản (Optimistic Lock v{wallet.version})</strong>.
                Khi Unit đổi chủ qua Trade, Index cũ được giải phóng và người nhận tự động được cấp Index mới liên tiếp theo kho riêng, giữ nguyên{' '}
                <span className="font-mono-num text-sky-300">origin_index</span> để truy vết chống dupe.
              </p>
            </div>
          </div>
        )}

        {/* TAB 4: AUDIT LOGS */}
        {tab === 'logs' && (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-950/40 px-3 py-2 text-xs">
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => {
                    setLogSearch(e.target.value);
                    setLogPage(1);
                  }}
                  placeholder="Tìm #001, tên unit, lý do..."
                  className="w-36 bg-transparent text-xs text-white outline-none"
                />
              </div>

              <select
                value={logCategory}
                onChange={(e) => {
                  setLogCategory(e.target.value as AuditLogCategory | 'ALL');
                  setLogPage(1);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi loại log</option>
                <option value="UNIT">UNIT</option>
                <option value="GEMS">GEMS</option>
              </select>

              <select
                value={logAction}
                onChange={(e) => {
                  setLogAction(e.target.value);
                  setLogPage(1);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="ALL">Mọi hành động</option>
                <option value="UNIT_ADDED">UNIT_ADDED</option>
                <option value="UNIT_UPGRADED">UNIT_UPGRADED</option>
                <option value="UNIT_TRANSFERRED_IN">UNIT_TRANSFERRED_IN</option>
                <option value="UNIT_TRANSFERRED_OUT">UNIT_TRANSFERRED_OUT</option>
                <option value="GEMS_CREDIT">GEMS_CREDIT</option>
                <option value="GEMS_DEBIT">GEMS_DEBIT</option>
                <option value="GEMS_FREEZE">GEMS_FREEZE</option>
                <option value="GEMS_UNFREEZE">GEMS_UNFREEZE</option>
                <option value="GEMS_TRADE_SETTLE">GEMS_TRADE_SETTLE</option>
              </select>

              <select
                value={logEventTag}
                onChange={(e) => {
                  setLogEventTag(e.target.value);
                  setLogPage(1);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-emerald-300 outline-none"
              >
                <option value="ALL">Mọi sự kiện</option>
                <option value="ANY_EVENT">Chỉ Unit Event</option>
                <option value="StPatrick2024">StPatrick2024</option>
                <option value="Event">Event</option>
              </select>

              <input
                type="date"
                value={logFromDate}
                onChange={(e) => {
                  setLogFromDate(e.target.value);
                  setLogPage(1);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 outline-none"
              />
              <input
                type="date"
                value={logToDate}
                onChange={(e) => {
                  setLogToDate(e.target.value);
                  setLogPage(1);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 outline-none"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {logLoading ? (
                <div className="py-10 text-center text-xs text-slate-400">Đang tải nhật ký...</div>
              ) : logData.items.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Chưa có nhật ký nào khớp bộ lọc.
                </div>
              ) : (
                logData.items.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className={`font-mono-num font-black ${
                            rec.category === 'GEMS' ? 'text-cyan-300' : 'text-amber-300'
                          }`}
                        >
                          [{rec.action}]
                        </span>
                        {rec.unitIndex && (
                          <span className="font-mono-num font-bold text-sky-300">{rec.unitIndex}</span>
                        )}
                        {rec.unitName && <span className="font-bold text-white">{rec.unitName}</span>}
                        {rec.eventTag && (
                          <span className="font-bold text-emerald-300">· {rec.eventTag}</span>
                        )}
                        <span className="text-slate-500">
                          · {new Date(rec.timestamp).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-300">{rec.reason}</div>
                    </div>

                    <div className="flex items-center gap-3">
                      {rec.gemsDelta !== 0 && (
                        <div className="text-right font-mono-num text-[11px]">
                          <div
                            className={`font-black ${
                              rec.gemsDelta > 0 ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {rec.gemsDelta > 0 ? `+${rec.gemsDelta}` : rec.gemsDelta} Gems
                          </div>
                          {rec.balanceAfter !== null && (
                            <div className="text-[10px] text-slate-400">
                              Số dư: {rec.balanceAfter.toLocaleString('vi-VN')}
                            </div>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onFetchAuditLogDetail(rec.id)
                            .then((res) => setSelectedLog(res.record))
                            .catch(() => setSelectedLog(rec));
                        }}
                        className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-sky-300 hover:bg-slate-700"
                      >
                        <Eye className="h-3.5 w-3.5" /> Chi tiết
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950 px-4 py-2 text-xs text-slate-300">
              <span>
                Tổng: <strong className="font-mono-num text-white">{logData.total}</strong> bản ghi
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={logPage <= 1}
                  onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono-num">
                  Trang {logData.page}/{logData.totalPages}
                </span>
                <button
                  type="button"
                  disabled={logPage >= logData.totalPages}
                  onClick={() => setLogPage((p) => Math.min(logData.totalPages, p + 1))}
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Single Audit Record Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-3">
          <div className="w-full max-w-lg rounded-2xl border border-sky-400/50 bg-slate-900 p-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-black text-white">CHI TIẾT BẢN GHI #{selectedLog.id}</h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg bg-slate-800 p-1 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-1.5 font-mono-num text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Hành động:</span>
                <span className="font-bold text-sky-300">{selectedLog.action}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Thời gian:</span>
                <span className="text-white">
                  {new Date(selectedLog.timestamp).toLocaleString('vi-VN')}
                </span>
              </div>
              {selectedLog.unitIndex && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Unit Index:</span>
                  <span className="font-bold text-amber-300">
                    {selectedLog.unitIndex} · {selectedLog.unitName}
                  </span>
                </div>
              )}
              {selectedLog.eventTag && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Event Tag:</span>
                  <span className="font-bold text-emerald-300">{selectedLog.eventTag}</span>
                </div>
              )}
              {selectedLog.balanceBefore !== null && selectedLog.balanceAfter !== null && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Biến động Ví Gems:</span>
                  <span className="text-cyan-300">
                    {selectedLog.balanceBefore} -&gt; {selectedLog.balanceAfter} (
                    {selectedLog.gemsDelta > 0 ? `+${selectedLog.gemsDelta}` : selectedLog.gemsDelta})
                  </span>
                </div>
              )}
            </div>
            <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-[11px] text-slate-200">
              {selectedLog.reason}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

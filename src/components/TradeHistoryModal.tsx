import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Gem,
  History,
  Search,
  X,
} from 'lucide-react';
import { RARITY_META } from '../game/catalog';
import {
  TradeHistoryPage,
  TradeHistoryRecord,
  TradeHistoryStatus,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

interface TradeHistoryModalProps {
  onClose: () => void;
  onFetchHistory: (params: {
    page?: number;
    limit?: number;
    status?: TradeHistoryStatus | 'ALL';
    partner?: string;
    hasGems?: boolean;
    from?: number;
    to?: number;
  }) => Promise<TradeHistoryPage>;
}

const STATUS_LABEL: Record<TradeHistoryStatus, { text: string; cls: string }> = {
  SUCCESS: { text: 'Thành công', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  CANCELLED: { text: 'Đã hủy', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  EXPIRED: { text: 'Hết hạn', cls: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
  FAILED: { text: 'Thất bại', cls: 'bg-red-500/20 text-red-300 border-red-500/40' },
};

export const TradeHistoryModal: React.FC<TradeHistoryModalProps> = ({
  onClose,
  onFetchHistory,
}) => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<TradeHistoryStatus | 'ALL'>('ALL');
  const [partnerFilter, setPartnerFilter] = useState('');
  const [hasGemsOnly, setHasGemsOnly] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [data, setData] = useState<TradeHistoryPage>({
    items: [],
    total: 0,
    page: 1,
    limit: 6,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<TradeHistoryRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const fromMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : undefined;
    const toMs = toDate ? new Date(`${toDate}T23:59:59`).getTime() : undefined;

    onFetchHistory({
      page,
      limit: 6,
      status: statusFilter,
      partner: partnerFilter,
      hasGems: hasGemsOnly,
      from: fromMs,
      to: toMs,
    })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Không tải được lịch sử.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, statusFilter, partnerFilter, hasGemsOnly, fromDate, toDate, onFetchHistory]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-black text-white">LỊCH SỬ GIAO DỊCH (TRADE HISTORY)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-950/50 px-3 py-2 text-xs">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Tên hoặc ID đối tác..."
              value={partnerFilter}
              onChange={(e) => {
                setPartnerFilter(e.target.value);
                setPage(1);
              }}
              className="w-32 bg-transparent text-xs text-white outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TradeHistoryStatus | 'ALL');
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-white outline-none"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="FAILED">FAILED</option>
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            title="Từ ngày"
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 outline-none"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            title="Đến ngày"
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 outline-none"
          />

          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-bold text-cyan-200">
            <input
              type="checkbox"
              checked={hasGemsOnly}
              onChange={(e) => {
                setHasGemsOnly(e.target.checked);
                setPage(1);
              }}
            />
            Chỉ giao dịch có Gems
          </label>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto p-3">
          {error && (
            <div className="mb-2 rounded-xl border border-rose-500/50 bg-rose-500/15 p-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">Đang tải lịch sử...</div>
          ) : data.items.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Chưa có bản ghi giao dịch nào phù hợp bộ lọc.
            </div>
          ) : (
            <div className="space-y-2">
              {data.items.map((rec) => {
                const badge = STATUS_LABEL[rec.status];
                return (
                  <div
                    key={`${rec.tradeId}_${rec.timestamp}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-[11px] font-bold text-slate-400">
                          #{rec.tradeId}
                        </span>
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${badge.cls}`}>
                          {badge.text}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(rec.timestamp).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white">
                        Đối tác: <span className="text-emerald-300">{rec.partnerName}</span> ({rec.partnerId})
                      </div>
                      {rec.failureReason && (
                        <div className="text-[11px] text-rose-300">Lý do: {rec.failureReason}</div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right font-mono-num text-[11px]">
                        <div className="text-rose-300">
                          Đưa: {rec.itemsGive.length} VP · -{rec.gemsGive} Gems
                        </div>
                        <div className="text-emerald-300">
                          Nhận: {rec.itemsReceive.length} VP · +{rec.gemsReceive} Gems
                          {rec.feePaid > 0 && (
                            <span className="ml-1 text-[10px] text-amber-300">(Phí {rec.feePaid})</span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedDetail(rec)}
                        className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-sky-300 hover:bg-slate-700"
                      >
                        <Eye className="h-3.5 w-3.5" /> Chi tiết
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950 px-4 py-2 text-xs text-slate-300">
          <span>
            Tổng: <strong className="font-mono-num text-white">{data.total}</strong> giao dịch
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-700 bg-slate-900 p-1 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono-num">
              Trang {data.page}/{data.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              className="rounded-lg border border-slate-700 bg-slate-900 p-1 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Single Trade Detail Overlay */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3">
          <div className="w-full max-w-2xl rounded-2xl border border-sky-400/50 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <h3 className="text-sm font-black text-white">
                  CHI TIẾT GIAO DỊCH #{selectedDetail.tradeId}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {new Date(selectedDetail.timestamp).toLocaleString('vi-VN')} · Đối tác:{' '}
                  {selectedDetail.partnerName} ({selectedDetail.partnerId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="rounded-lg bg-slate-800 p-1 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-rose-500/30 bg-slate-950 p-2.5">
                <div className="flex items-center justify-between text-xs font-black text-rose-300">
                  <span>BẠN ĐÃ ĐƯA</span>
                  <span className="flex items-center gap-1 font-mono-num text-cyan-300">
                    <Gem className="h-3.5 w-3.5" /> {selectedDetail.gemsGive.toLocaleString('vi-VN')} Gems
                  </span>
                </div>
                <div className="mt-2 space-y-1">
                  {selectedDetail.itemsGive.length === 0 ? (
                    <div className="text-[11px] text-slate-500">Không có vật phẩm</div>
                  ) : (
                    selectedDetail.itemsGive.map((it) => {
                      const meta = RARITY_META[it.rarity];
                      return (
                        <div
                          key={it.instanceId}
                          className={`flex items-center gap-2 rounded-lg border p-1.5 ${meta.bgClass} ${meta.borderClass}`}
                        >
                          <UnitPortrait unitId={it.unitId} size={22} />
                          <span className="text-[11px] font-bold text-white">
                            <span className="font-mono-num text-sky-300">{it.unitIndex || '#---'}</span>{' '}
                            {it.name} · LV {it.level || 1}
                            {it.eventTag ? ` · ${it.eventTag}` : ''}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-slate-950 p-2.5">
                <div className="flex items-center justify-between text-xs font-black text-emerald-300">
                  <span>BẠN ĐÃ NHẬN</span>
                  <span className="flex items-center gap-1 font-mono-num text-cyan-300">
                    <Gem className="h-3.5 w-3.5" /> {selectedDetail.gemsReceive.toLocaleString('vi-VN')} Gems
                  </span>
                </div>
                {selectedDetail.feePaid > 0 && (
                  <div className="mt-0.5 text-[10px] text-amber-300">
                    Đã trừ phí giao dịch: {selectedDetail.feePaid.toLocaleString('vi-VN')} Gems
                  </div>
                )}
                <div className="mt-2 space-y-1">
                  {selectedDetail.itemsReceive.length === 0 ? (
                    <div className="text-[11px] text-slate-500">Không có vật phẩm</div>
                  ) : (
                    selectedDetail.itemsReceive.map((it) => {
                      const meta = RARITY_META[it.rarity];
                      return (
                        <div
                          key={it.instanceId}
                          className={`flex items-center gap-2 rounded-lg border p-1.5 ${meta.bgClass} ${meta.borderClass}`}
                        >
                          <UnitPortrait unitId={it.unitId} size={22} />
                          <span className="text-[11px] font-bold text-white">
                            <span className="font-mono-num text-sky-300">{it.unitIndex || '#---'}</span>{' '}
                            {it.name} · LV {it.level || 1}
                            {it.eventTag ? ` · ${it.eventTag}` : ''}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {selectedDetail.failureReason && (
              <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/15 p-2 text-xs text-rose-200">
                Lý do kết thúc: {selectedDetail.failureReason}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

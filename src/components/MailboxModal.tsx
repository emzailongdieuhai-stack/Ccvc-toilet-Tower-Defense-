import React, { useCallback, useEffect, useState } from 'react';
import { Check, CheckCheck, Clock, Coins, Gem, Gift, Mail, MailOpen, X } from 'lucide-react';
import { UNITS } from '../game/catalog';
import { MailPage, MailRecord } from '../game/types';
import { UnitPortrait } from './UnitPortrait';

interface MailboxModalProps {
  onClose: () => void;
  onFetchMailbox: (page: number, limit: number) => Promise<MailPage>;
  onMarkRead: (mailId: string) => Promise<void>;
  onClaimMail: (mailId: string) => Promise<void>;
  onClaimAll: () => Promise<void>;
}

export const MailboxModal: React.FC<MailboxModalProps> = ({
  onClose,
  onFetchMailbox,
  onMarkRead,
  onClaimMail,
  onClaimAll,
}) => {
  const [page, setPage] = useState(1);
  const [mailData, setMailData] = useState<MailPage>({
    items: [],
    total: 0,
    page: 1,
    limit: 8,
    totalPages: 1,
    unreadCount: 0,
    unclaimedCount: 0,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMailbox = useCallback(async () => {
    try {
      const res = await onFetchMailbox(page, 8);
      setMailData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải Hộp Thư.');
    }
  }, [onFetchMailbox, page]);

  useEffect(() => {
    loadMailbox();
  }, [loadMailbox]);

  const handleOpenMail = async (m: MailRecord) => {
    if (!m.read && m.status !== 'expired') {
      try {
        await onMarkRead(m.id);
        await loadMailbox();
      } catch {
        // ignore read sync error
      }
    }
  };

  const handleClaimSingle = async (mailId: string) => {
    setBusy(true);
    setError(null);
    try {
      await onClaimMail(mailId);
      await loadMailbox();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nhận quà.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimAllClick = async () => {
    setBusy(true);
    setError(null);
    try {
      await onClaimAll();
      await loadMailbox();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nhận tất cả thư.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-emerald-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15">
              <Mail className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white sm:text-base">HỘP THƯ QUÀ TẶNG</h2>
              <p className="text-[11px] text-slate-400">
                Chưa đọc: <strong className="text-amber-300">{mailData.unreadCount}</strong> · Chưa nhận:{' '}
                <strong className="text-emerald-300">{mailData.unclaimedCount}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mailData.unclaimedCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={handleClaimAllClick}
                className="flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Nhận Tất Cả
              </button>
            )}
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

        {error && (
          <div className="mx-4 mt-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200">
            {error}
          </div>
        )}

        {/* Mail List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {mailData.items.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950 py-10 text-center text-xs text-slate-400">
              Hộp thư của bạn hiện đang trống.
            </div>
          ) : (
            mailData.items.map((m) => {
              const isExpired = m.status === 'expired';
              const isClaimed = m.status === 'claimed' || m.claimed;
              const isUnread = m.status === 'unread';
              const hasRewards = m.gems > 0 || m.coins > 0 || m.units.length > 0;

              return (
                <div
                  key={m.id}
                  onClick={() => handleOpenMail(m)}
                  className={`rounded-2xl border p-3 transition-colors ${
                    isUnread
                      ? 'border-emerald-400/70 bg-slate-950'
                      : 'border-slate-800 bg-slate-950/80'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      {isUnread ? (
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <MailOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-xs font-black text-white sm:text-sm">{m.title}</h3>
                          {isUnread && (
                            <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                              MỚI
                            </span>
                          )}
                          {isClaimed && (
                            <span className="flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                              <Check className="h-2.5 w-2.5 text-emerald-400" /> Đã nhận
                            </span>
                          )}
                          {isExpired && !isClaimed && (
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                              Hết hạn
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400">
                          Từ: <strong className="text-slate-200">{m.senderName}</strong> · Gửi:{' '}
                          {new Date(m.createdAt).toLocaleString('vi-VN')} · Hết hạn:{' '}
                          <span className="inline-flex items-center gap-0.5 text-amber-300">
                            <Clock className="h-2.5 w-2.5" />
                            {new Date(m.expireAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {hasRewards && (
                      <button
                        type="button"
                        disabled={busy || isClaimed || isExpired}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClaimSingle(m.id);
                        }}
                        className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black ${
                          isClaimed || isExpired
                            ? 'border border-slate-700 bg-slate-800 text-slate-500'
                            : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        }`}
                      >
                        <Gift className="h-3.5 w-3.5" />
                        {isClaimed ? 'Đã Nhận' : isExpired ? 'Hết Hạn' : 'Nhận Quà'}
                      </button>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{m.body}</p>

                  {hasRewards && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2">
                      {m.coins > 0 && (
                        <div className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono-num text-[11px] font-bold text-amber-300">
                          <Coins className="h-3.5 w-3.5" /> +{m.coins.toLocaleString('vi-VN')} Xu
                        </div>
                      )}
                      {m.gems > 0 && (
                        <div className="flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 font-mono-num text-[11px] font-bold text-cyan-300">
                          <Gem className="h-3.5 w-3.5" /> +{m.gems.toLocaleString('vi-VN')} Gems
                        </div>
                      )}
                      {m.units.map((u, idx) => (
                        <div
                          key={`${u.unitId}_${idx}`}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          <UnitPortrait unitId={u.unitId} size={20} />
                          <span>
                            {u.quantity}x {u.unitName || UNITS[u.unitId]?.name || u.unitId}
                          </span>
                          <span className="font-mono-num text-[10px] text-sky-300">LV{u.level}</span>
                          {u.attackCooldownSec && (
                            <span className="font-mono-num text-[10px] text-rose-300">
                              {u.attackCooldownSec}s
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950 px-4 py-2 text-[11px] text-slate-400">
          <span>Tổng: {mailData.total} thư</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-white disabled:opacity-40"
            >
              Trước
            </button>
            <span className="font-mono-num">
              {mailData.page}/{mailData.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= mailData.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-white disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

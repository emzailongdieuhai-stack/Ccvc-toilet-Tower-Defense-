import React, { useCallback, useEffect, useState } from 'react';
import { Award, Crown, Medal, RefreshCw, Trophy, X } from 'lucide-react';
import { MAPS } from '../game/catalog';
import { LeaderboardResponse } from '../game/types';

interface LeaderboardModalProps {
  localPlayerId: string | null;
  onClose: () => void;
  onFetchLeaderboard: (seasonId?: string, limit?: number) => Promise<LeaderboardResponse>;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  localPlayerId,
  onClose,
  onFetchLeaderboard,
}) => {
  const [selectedSeason, setSelectedSeason] = useState<string | undefined>(undefined);
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await onFetchLeaderboard(selectedSeason, 50);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải Bảng Xếp Hạng.');
    } finally {
      setLoading(false);
    }
  }, [onFetchLeaderboard, selectedSeason]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15">
              <Trophy className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white sm:text-base">
                BẢNG XẾP HẠNG WAVE ENDLESS
              </h2>
              <p className="text-[11px] text-slate-400">
                {data?.seasonName || 'Đang tải mùa giải...'} · Cập nhật real-time
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data && data.availableSeasons.length > 0 && (
              <select
                value={selectedSeason || data.seasonId}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-amber-400"
              >
                {data.availableSeasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.archivedAt ? '(Đã lưu trữ)' : '(Hiện tại)'}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
            >
              <RefreshCw className={`h-4 w-4 text-sky-400 ${loading ? 'animate-spin' : ''}`} />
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

        {/* My Rank Banner */}
        {data && (
          <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-slate-950 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-sky-400" />
              <span className="font-bold text-slate-300">Thứ hạng của bạn:</span>
              {data.myEntry ? (
                <span className="font-mono-num font-black text-amber-300">
                  Hạng #{data.myEntry.rank} · Wave {data.myEntry.bestWave}
                </span>
              ) : (
                <span className="text-slate-400">Chưa có kỷ lục trong mùa này</span>
              )}
            </div>
            {data.myEntry && (
              <span className="text-[11px] text-slate-400">
                Bản đồ: {MAPS.find((m) => m.id === data.myEntry!.mapId)?.name || data.myEntry.mapId}
              </span>
            )}
          </div>
        )}

        {error && (
          <div className="mx-4 mt-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200">
            {error}
          </div>
        )}

        {/* Rankings Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {!data || data.entries.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950 py-10 text-center text-xs text-slate-400">
              Chưa có ai ghi danh trên Bảng Xếp Hạng mùa này. Hãy bật chế độ Endless và phá đảo ngay!
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Hạng</th>
                    <th className="px-3 py-2.5">Chỉ Huy</th>
                    <th className="px-3 py-2.5">Wave Cao Nhất</th>
                    <th className="px-3 py-2.5 hidden sm:table-cell">Bản Đồ</th>
                    <th className="px-3 py-2.5 text-right">Thời Gian Đạt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.entries.map((entry) => {
                    const isMe = entry.playerId === localPlayerId;
                    const mapName = MAPS.find((m) => m.id === entry.mapId)?.name || entry.mapId;
                    return (
                      <tr
                        key={`${entry.playerId}_${entry.rank}`}
                        className={isMe ? 'bg-sky-500/15' : 'hover:bg-slate-900/60'}
                      >
                        <td className="px-3 py-2.5 font-mono-num font-black">
                          {entry.rank === 1 ? (
                            <span className="inline-flex items-center gap-1 text-amber-400">
                              <Crown className="h-4 w-4" /> #1
                            </span>
                          ) : entry.rank === 2 ? (
                            <span className="inline-flex items-center gap-1 text-slate-300">
                              <Medal className="h-3.5 w-3.5" /> #2
                            </span>
                          ) : entry.rank === 3 ? (
                            <span className="inline-flex items-center gap-1 text-orange-400">
                              <Medal className="h-3.5 w-3.5" /> #3
                            </span>
                          ) : (
                            <span className="text-slate-400">#{entry.rank}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-white">
                            {entry.playerName}
                            {isMe && (
                              <span className="ml-1.5 rounded bg-sky-500 px-1 py-0.5 text-[9px] font-black text-slate-950">
                                BẠN
                              </span>
                            )}
                          </div>
                          <div className="font-mono-num text-[10px] text-slate-500">{entry.playerId}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono-num font-black text-amber-300">
                            Wave {entry.bestWave}
                          </span>
                        </td>
                        <td className="hidden px-3 py-2.5 text-[11px] text-slate-300 sm:table-cell">
                          {mapName}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono-num text-[11px] text-slate-400">
                          {new Date(entry.achievedAt).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

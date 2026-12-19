import React, { useCallback, useEffect, useState } from 'react';
import { Award, Coins, Crown, Flame, Gem, Medal, RefreshCw, Trophy, X } from 'lucide-react';
import { MAPS } from '../game/catalog';
import {
  LeaderboardResponse,
  WealthLeaderboardCategory,
  WealthLeaderboardResponse,
} from '../game/types';

type LeaderboardTab = 'wave' | WealthLeaderboardCategory;

interface LeaderboardModalProps {
  localPlayerId: string | null;
  onClose: () => void;
  onFetchLeaderboard: (seasonId?: string, limit?: number) => Promise<LeaderboardResponse>;
  onFetchWealthLeaderboard: (
    category: WealthLeaderboardCategory,
    limit?: number,
  ) => Promise<WealthLeaderboardResponse>;
}

const TAB_CONFIG: {
  id: LeaderboardTab;
  label: string;
  activeClass: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'wave',
    label: 'Wave Endless',
    activeClass: 'border-amber-400 bg-amber-500/20 text-amber-200',
    icon: <Trophy className="h-3.5 w-3.5 text-amber-400" />,
  },
  {
    id: 'coins',
    label: 'Tiền (Xu)',
    activeClass: 'border-yellow-400 bg-yellow-500/20 text-yellow-200',
    icon: <Coins className="h-3.5 w-3.5 text-yellow-400" />,
  },
  {
    id: 'gems',
    label: 'Kim Cương',
    activeClass: 'border-cyan-400 bg-cyan-500/20 text-cyan-200',
    icon: <Gem className="h-3.5 w-3.5 text-cyan-400" />,
  },
  {
    id: 'candy',
    label: 'Mảnh Ác Mộng',
    activeClass: 'border-rose-400 bg-rose-500/20 text-rose-200',
    icon: <Flame className="h-3.5 w-3.5 text-rose-400" />,
  },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  localPlayerId,
  onClose,
  onFetchLeaderboard,
  onFetchWealthLeaderboard,
}) => {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('wave');
  const [selectedSeason, setSelectedSeason] = useState<string | undefined>(undefined);
  const [waveData, setWaveData] = useState<LeaderboardResponse | null>(null);
  const [wealthData, setWealthData] = useState<WealthLeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'wave') {
        const res = await onFetchLeaderboard(selectedSeason, 50);
        setWaveData(res);
      } else {
        const res = await onFetchWealthLeaderboard(activeTab, 50);
        setWealthData(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải Bảng Xếp Hạng.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, onFetchLeaderboard, onFetchWealthLeaderboard, selectedSeason]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const renderRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center gap-1 text-amber-400">
          <Crown className="h-4 w-4" /> #1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center gap-1 text-slate-300">
          <Medal className="h-3.5 w-3.5" /> #2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center gap-1 text-orange-400">
          <Medal className="h-3.5 w-3.5" /> #3
        </span>
      );
    }
    return <span className="text-slate-400">#{rank}</span>;
  };

  const activeWealthLabel =
    activeTab === 'gems' ? 'Kim Cương' : activeTab === 'candy' ? 'Mảnh Ác Mộng' : 'Tiền (Xu)';

  const activeWealthUnit =
    activeTab === 'gems' ? 'Gems' : activeTab === 'candy' ? 'Mảnh' : 'Xu';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15">
              <Trophy className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white sm:text-base">
                {activeTab === 'wave'
                  ? 'BẢNG XẾP HẠNG WAVE ENDLESS'
                  : `BẢNG XẾP HẠNG ${activeWealthLabel.toUpperCase()}`}
              </h2>
              <p className="text-[11px] text-slate-400">
                {activeTab === 'wave'
                  ? `${waveData?.seasonName || 'Đang tải mùa giải...'} · Cập nhật real-time`
                  : `Top chỉ huy giàu nhất · Tổng ${wealthData?.totalPlayers ?? 0} người chơi`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'wave' && waveData && waveData.availableSeasons.length > 0 && (
              <select
                value={selectedSeason || waveData.seasonId}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-amber-400"
              >
                {waveData.availableSeasons.map((s) => (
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

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-slate-950/60 px-4 py-2">
          {TAB_CONFIG.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  isActive
                    ? tab.activeClass
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* My Rank Banner */}
        {activeTab === 'wave' && waveData && (
          <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-slate-950 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-sky-400" />
              <span className="font-bold text-slate-300">Thứ hạng của bạn:</span>
              {waveData.myEntry ? (
                <span className="font-mono-num font-black text-amber-300">
                  Hạng #{waveData.myEntry.rank} · Wave {waveData.myEntry.bestWave}
                </span>
              ) : (
                <span className="text-slate-400">Chưa có kỷ lục trong mùa này</span>
              )}
            </div>
            {waveData.myEntry && (
              <span className="text-[11px] text-slate-400">
                Bản đồ: {MAPS.find((m) => m.id === waveData.myEntry!.mapId)?.name || waveData.myEntry.mapId}
              </span>
            )}
          </div>
        )}

        {activeTab !== 'wave' && wealthData && (
          <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-slate-950 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-sky-400" />
              <span className="font-bold text-slate-300">Thứ hạng của bạn:</span>
              {wealthData.myEntry ? (
                <span className="font-mono-num font-black text-emerald-300">
                  Hạng #{wealthData.myEntry.rank} ·{' '}
                  {wealthData.myEntry.value.toLocaleString('vi-VN')} {activeWealthUnit}
                </span>
              ) : (
                <span className="text-slate-400">Chưa có dữ liệu xếp hạng</span>
              )}
            </div>
            {wealthData.myEntry && (
              <span className="font-mono-num text-[11px] text-slate-400">
                Xu: {wealthData.myEntry.coins.toLocaleString('vi-VN')} · Gems:{' '}
                {wealthData.myEntry.gemsAvailable.toLocaleString('vi-VN')} · Mảnh:{' '}
                {wealthData.myEntry.candy.toLocaleString('vi-VN')}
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
          {activeTab === 'wave' ? (
            !waveData || waveData.entries.length === 0 ? (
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
                      <th className="hidden px-3 py-2.5 sm:table-cell">Bản Đồ</th>
                      <th className="px-3 py-2.5 text-right">Thời Gian Đạt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {waveData.entries.map((entry) => {
                      const isMe = entry.playerId === localPlayerId;
                      const mapName = MAPS.find((m) => m.id === entry.mapId)?.name || entry.mapId;
                      return (
                        <tr
                          key={`${entry.playerId}_${entry.rank}`}
                          className={isMe ? 'bg-sky-500/15' : 'hover:bg-slate-900/60'}
                        >
                          <td className="px-3 py-2.5 font-mono-num font-black">
                            {renderRankBadge(entry.rank)}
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
                            <div className="font-mono-num text-[10px] text-slate-500">
                              {entry.playerId}
                            </div>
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
            )
          ) : !wealthData || wealthData.entries.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950 py-10 text-center text-xs text-slate-400">
              Chưa có dữ liệu xếp hạng {activeWealthLabel}.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Hạng</th>
                    <th className="px-3 py-2.5">Chỉ Huy</th>
                    <th className="px-3 py-2.5">{activeWealthLabel}</th>
                    <th className="hidden px-3 py-2.5 sm:table-cell">
                      {activeTab === 'candy' ? 'Tổng Mảnh Kiếm' : 'Tài Sản Khác'}
                    </th>
                    <th className="px-3 py-2.5 text-right">Best Wave</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {wealthData.entries.map((entry) => {
                    const isMe = entry.playerId === localPlayerId;
                    const badgeClass =
                      activeTab === 'gems'
                        ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                        : activeTab === 'candy'
                          ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                          : 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300';
                    return (
                      <tr
                        key={`${entry.playerId}_${entry.rank}`}
                        className={isMe ? 'bg-sky-500/15' : 'hover:bg-slate-900/60'}
                      >
                        <td className="px-3 py-2.5 font-mono-num font-black">
                          {renderRankBadge(entry.rank)}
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
                          <div className="font-mono-num text-[10px] text-slate-500">
                            {entry.playerId}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-lg border px-2 py-0.5 font-mono-num font-black ${badgeClass}`}
                          >
                            {entry.value.toLocaleString('vi-VN')} {activeWealthUnit}
                          </span>
                        </td>
                        <td className="hidden px-3 py-2.5 font-mono-num text-[11px] text-slate-300 sm:table-cell">
                          {activeTab === 'candy'
                            ? `${entry.totalCandyEarned.toLocaleString('vi-VN')} Mảnh`
                            : activeTab === 'gems'
                              ? `${entry.coins.toLocaleString('vi-VN')} Xu · ${entry.candy.toLocaleString('vi-VN')} Mảnh`
                              : `${entry.gemsAvailable.toLocaleString('vi-VN')} Gems · ${entry.candy.toLocaleString('vi-VN')} Mảnh`}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono-num text-[11px] text-amber-300">
                          W{entry.bestWave}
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

import React, { useState } from 'react';
import { Check, Lock, Pickaxe, Play, ShoppingBag, Sparkles, Swords, X } from 'lucide-react';
import {
  formatCompactDamage,
  MINECRAFT_CRATES,
  MINECRAFT_GRASS_ICON_PATH,
  MINECRAFT_PART2_TEASER,
  MINECRAFT_SHOP_ITEMS,
  MINECRAFT_TOTAL_WAVES,
  MINECRAFT_UNIT_IDS,
  MINECRAFT_WIN_GRASS_BLOCKS,
  RARITY_META,
  UNIT_SKILLS,
  UNITS,
} from '../game/catalog';
import {
  MinecraftCrateType,
  MinecraftEventState,
  UnitId,
} from '../game/types';
import { UnitPortrait } from './UnitPortrait';

type McTab = 'roll' | 'shop' | 'index' | 'part2';

interface MinecraftEventModalProps {
  mcState: MinecraftEventState;
  ownedUnits: Record<UnitId, number>;
  equippedUnits: UnitId[];
  initialTab?: McTab;
  onClose: () => void;
  onRollCrate: (crateType: MinecraftCrateType, count: 1 | 5) => UnitId[];
  onBuyShopUnit: (unitId: UnitId, grassCost: number) => boolean;
  onToggleEquip: (unitId: UnitId) => void;
  onSelectMinecraftMap: () => void;
}

export const MinecraftEventModal: React.FC<MinecraftEventModalProps> = ({
  mcState,
  ownedUnits,
  equippedUnits,
  initialTab = 'roll',
  onClose,
  onRollCrate,
  onBuyShopUnit,
  onToggleEquip,
  onSelectMinecraftMap,
}) => {
  const [tab, setTab] = useState<McTab>(initialTab);
  const [crateType, setCrateType] = useState<MinecraftCrateType>('overworld');
  const [lastRolled, setLastRolled] = useState<UnitId[] | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeCrate = MINECRAFT_CRATES[crateType];

  const handleRoll = (count: 1 | 5) => {
    setFeedback(null);
    const cost = count === 5 ? activeCrate.costGrassMulti : activeCrate.costGrassSingle;
    if (mcState.grassBlocks < cost) {
      setFeedback({
        type: 'err',
        text: `Cần ${cost} Grass Block để quay x${count} (hiện có ${mcState.grassBlocks}). Hãy chơi Map Minecraft Overworld để kiếm thêm!`,
      });
      return;
    }
    const results = onRollCrate(crateType, count);
    if (results.length > 0) {
      setLastRolled(results);
      setFeedback({
        type: 'ok',
        text: `Quay thành công ${results.length} Unit từ ${activeCrate.name}!`,
      });
    }
  };

  const handleBuy = (unitId: UnitId, grassCost: number) => {
    setFeedback(null);
    if (mcState.grassBlocks < grassCost) {
      setFeedback({
        type: 'err',
        text: `Chưa đủ Grass Block! Cần ${grassCost}, hiện có ${mcState.grassBlocks}.`,
      });
      return;
    }
    const ok = onBuyShopUnit(unitId, grassCost);
    if (ok) {
      setFeedback({
        type: 'ok',
        text: `Đã mua thành công ${UNITS[unitId].name} bằng ${grassCost} Grass Block!`,
      });
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#061309]/92 p-2.5 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-emerald-500/70 bg-[#0d1c10] shadow-[0_0_55px_rgba(34,197,94,0.28)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-emerald-900 bg-gradient-to-r from-[#133018] via-[#1c4221] to-[#3c2b18] px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-emerald-400/70 bg-[#0a180c] p-1 shadow">
              <img
                src={MINECRAFT_GRASS_ICON_PATH}
                alt="Grass Block"
                className="h-8 w-8 object-contain"
              />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-wide text-white sm:text-base">
                SỰ KIỆN <span className="text-emerald-300">MINECRAFT OVERWORLD</span>
              </h2>
              <p className="text-[11px] text-emerald-100/80">
                8 Unit Khối Vuông · Tiền Grass Block · Thắng Wave {MINECRAFT_TOTAL_WAVES} hé lộ MC Phần 2!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-emerald-400/70 bg-[#09180b] px-2.5 py-1">
              <img src={MINECRAFT_GRASS_ICON_PATH} alt="Grass Block" className="h-4 w-4 object-contain" />
              <span className="font-mono-num text-xs font-black text-emerald-200 sm:text-sm">
                {mcState.grassBlocks.toLocaleString('vi-VN')}
              </span>
              <span className="text-[10px] font-bold text-emerald-300/90">Grass Block</span>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectMinecraftMap();
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-amber-400/80 bg-gradient-to-r from-emerald-600 to-lime-600 px-3 py-1.5 text-[11px] font-black text-slate-950 shadow transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Chơi Map MC ({MINECRAFT_TOTAL_WAVES}W · +{MINECRAFT_WIN_GRASS_BLOCKS})
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-xl border border-emerald-800 bg-[#09150b] p-1.5 text-emerald-100 hover:bg-emerald-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/90 bg-[#0a160c] px-4 py-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'roll', label: 'Quay Rương MC', icon: <Pickaxe className="h-3.5 w-3.5 text-emerald-300" /> },
                { id: 'shop', label: 'Cửa Hàng MC', icon: <ShoppingBag className="h-3.5 w-3.5 text-amber-300" /> },
                { id: 'index', label: '8 Unit Minecraft', icon: <Swords className="h-3.5 w-3.5 text-sky-300" /> },
                {
                  id: 'part2',
                  label: mcState.part2Revealed ? 'MC Phần 2 (Đã Hé Lộ!)' : 'MC Phần 2 (Bí Mật)',
                  icon: mcState.part2Revealed ? (
                    <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                  ),
                },
              ] as { id: McTab; label: string; icon: React.ReactNode }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setFeedback(null);
                }}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  tab === t.id
                    ? t.id === 'part2' && mcState.part2Revealed
                      ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-100'
                      : 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : 'border-emerald-950 bg-[#071109] text-slate-300 hover:bg-emerald-950/60'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-bold text-emerald-200/80">
            <span>Wave cao nhất: <strong className="text-white">{mcState.bestWave}/{MINECRAFT_TOTAL_WAVES}</strong></span>
            <span>Thắng: <strong className="text-emerald-300">{mcState.wins}</strong></span>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-4 mt-3 rounded-xl border px-3 py-2 text-xs font-bold ${
              feedback.type === 'ok'
                ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100'
                : 'border-rose-400/70 bg-rose-500/15 text-rose-100'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Content Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === 'roll' && (
            <div className="space-y-4">
              {/* Crate Selector */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(['overworld', 'ender'] as MinecraftCrateType[]).map((cid) => {
                  const c = MINECRAFT_CRATES[cid];
                  const selected = crateType === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setCrateType(cid)}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        selected
                          ? cid === 'ender'
                            ? 'border-purple-400 bg-purple-950/45 shadow-[0_0_20px_rgba(192,132,252,0.22)]'
                            : 'border-emerald-400 bg-emerald-950/45 shadow-[0_0_20px_rgba(74,222,128,0.22)]'
                          : 'border-emerald-900/70 bg-[#08120a] hover:border-emerald-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-white">{c.name}</span>
                        <span className="flex items-center gap-1 rounded-lg bg-black/40 px-2 py-0.5 text-[11px] font-black text-emerald-300">
                          <img src={MINECRAFT_GRASS_ICON_PATH} alt="" className="h-3.5 w-3.5" />
                          {c.costGrassSingle}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{c.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              {/* Roll Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-800/80 bg-[#09150b] p-3">
                <div className="flex items-center gap-2.5">
                  <img src={MINECRAFT_GRASS_ICON_PATH} alt="Grass Block" className="h-9 w-9 object-contain" />
                  <div>
                    <div className="text-xs font-black text-white">{activeCrate.name}</div>
                    <div className="text-[11px] text-emerald-200/80">
                      Quay x5 tiết kiệm Grass Block · Trúng ngay Unit vào kho!
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleRoll(1)}
                    className="flex items-center gap-1.5 rounded-xl border-2 border-emerald-400 bg-emerald-600 px-4 py-2 text-xs font-black text-slate-950 transition hover:brightness-110"
                  >
                    <img src={MINECRAFT_GRASS_ICON_PATH} alt="" className="h-4 w-4" />
                    Quay x1 ({activeCrate.costGrassSingle})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoll(5)}
                    className="flex items-center gap-1.5 rounded-xl border-2 border-amber-300 bg-gradient-to-r from-amber-400 to-lime-400 px-4 py-2 text-xs font-black text-slate-950 transition hover:brightness-110"
                  >
                    <img src={MINECRAFT_GRASS_ICON_PATH} alt="" className="h-4 w-4" />
                    Quay x5 ({activeCrate.costGrassMulti})
                  </button>
                </div>
              </div>

              {/* Last Roll Results */}
              {lastRolled && lastRolled.length > 0 && (
                <div className="rounded-xl border border-amber-400/60 bg-amber-950/20 p-3">
                  <div className="mb-2 text-xs font-black text-amber-200">KẾT QUẢ QUAY VỪA RỒI:</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {lastRolled.map((uid, i) => {
                      const u = UNITS[uid];
                      const rMeta = RARITY_META[u.rarity];
                      const eq = equippedUnits.includes(uid);
                      return (
                        <div
                          key={`${uid}-${i}`}
                          className="flex flex-col items-center rounded-xl border border-emerald-700/70 bg-[#0b190d] p-2 text-center"
                        >
                          <UnitPortrait unitId={uid} size={46} />
                          <div className="mt-1 line-clamp-1 text-[11px] font-black text-white">{u.name}</div>
                          <div className={`text-[10px] font-bold ${rMeta.textClass}`}>{rMeta.label}</div>
                          <button
                            type="button"
                            onClick={() => onToggleEquip(uid)}
                            className={`mt-1.5 rounded-lg px-2 py-0.5 text-[10px] font-black ${
                              eq ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                            }`}
                          >
                            {eq ? 'Đang đeo' : 'Trang bị'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Crate Pool Probabilities */}
              <div>
                <div className="mb-2 text-xs font-black text-emerald-200">TỶ LỆ RƠI TRONG RƯƠNG:</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                  {activeCrate.pool.map((entry) => {
                    const u = UNITS[entry.unitId];
                    const rMeta = RARITY_META[u.rarity];
                    return (
                      <div
                        key={entry.unitId}
                        className="flex items-center gap-2 rounded-xl border border-emerald-900 bg-[#09150b] p-2"
                      >
                        <UnitPortrait unitId={entry.unitId} size={36} />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-black text-white">{u.name}</div>
                          <div className={`text-[10px] font-bold ${rMeta.textClass}`}>{rMeta.label}</div>
                          <div className="font-mono-num text-[10px] font-black text-amber-300">
                            {entry.probabilityPct}%
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {MINECRAFT_SHOP_ITEMS.map((item) => {
                const u = UNITS[item.unitId];
                const rMeta = RARITY_META[u.rarity];
                const owned = (ownedUnits[item.unitId] || 0) > 0;
                const equipped = equippedUnits.includes(item.unitId);
                return (
                  <div
                    key={item.unitId}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border-2 border-emerald-800/80 bg-[#09160b] p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <UnitPortrait unitId={item.unitId} size={50} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-black text-white">{u.name}</span>
                          {item.badge && (
                            <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black text-emerald-300">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <div className={`text-[10px] font-extrabold ${rMeta.textClass}`}>{rMeta.label}</div>
                        <div className="mt-0.5 text-[10px] text-slate-300">
                          DMG: <strong className="text-amber-300">{formatCompactDamage(u.baseDamage)}</strong> · Tầm: {u.baseRange}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">{u.ability}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleBuy(item.unitId, item.grassCost)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/80 bg-emerald-600/90 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:brightness-110"
                      >
                        <img src={MINECRAFT_GRASS_ICON_PATH} alt="" className="h-3.5 w-3.5" />
                        Mua ({item.grassCost})
                      </button>
                      {owned && (
                        <button
                          type="button"
                          onClick={() => onToggleEquip(item.unitId)}
                          className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-black ${
                            equipped
                              ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                              : 'border-slate-600 bg-slate-800 text-slate-200'
                          }`}
                        >
                          {equipped ? <Check className="h-3.5 w-3.5" /> : 'Đeo'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'index' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {MINECRAFT_UNIT_IDS.map((uid) => {
                const u = UNITS[uid];
                const sk = UNIT_SKILLS[uid];
                const rMeta = RARITY_META[u.rarity];
                const count = ownedUnits[uid] || 0;
                const equipped = equippedUnits.includes(uid);
                return (
                  <div
                    key={uid}
                    className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 ${
                      count > 0
                        ? 'border-emerald-500/70 bg-[#0c1d0f]'
                        : 'border-emerald-950 bg-[#071009] opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <UnitPortrait unitId={uid} size={44} />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">{u.name}</div>
                        <div className={`text-[10px] font-bold ${rMeta.textClass}`}>{rMeta.label}</div>
                        <div className="text-[10px] text-emerald-300">
                          {count > 0 ? `Sở hữu: x${count}` : 'Chưa sở hữu'}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-0.5 text-[10px] text-slate-300">
                      <div>Giá đặt: <strong className="text-amber-300">${u.deployCost}</strong> · ST gốc: <strong>{formatCompactDamage(u.baseDamage)}</strong></div>
                      <div className="truncate">Kỹ năng: <strong className="text-cyan-300">{sk?.name}</strong></div>
                    </div>
                    {count > 0 && (
                      <button
                        type="button"
                        onClick={() => onToggleEquip(uid)}
                        className={`rounded-lg py-1 text-[10px] font-black ${
                          equipped
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {equipped ? 'Đang Trang Bị' : 'Trang Bị Ngay'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'part2' && (
            <div className="space-y-4">
              {!mcState.part2Revealed ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-500/50 bg-[#0e0918] px-6 py-10 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-purple-400/60 bg-purple-950/60">
                    <Lock className="h-7 w-7 text-purple-300" />
                  </div>
                  <h3 className="text-base font-black text-white sm:text-lg">
                    MẢNH GHÉP MINECRAFT PHẦN 2 ĐANG BỊ PHONG ẤN
                  </h3>
                  <p className="mt-2 max-w-md text-xs text-purple-200/80">
                    Hãy đánh bại <strong className="text-fuchsia-300">Ender Dragon Toilet Boss</strong> ở Wave {MINECRAFT_TOTAL_WAVES} trong bản đồ{' '}
                    <strong className="text-emerald-300">Minecraft Overworld</strong> để phá vỡ phong ấn và hé lộ 1 phần sự kiện Minecraft Phần 2!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMinecraftMap();
                      onClose();
                    }}
                    className="mt-5 flex items-center gap-2 rounded-xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-500 to-lime-500 px-5 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Vào Chế Độ Minecraft Ngay
                  </button>
                </div>
              ) : (
                <div className="space-y-4 rounded-2xl border-2 border-fuchsia-400/70 bg-gradient-to-br from-[#0e081c] via-[#131d29] to-[#26111c] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-black tracking-widest text-fuchsia-300">
                        ĐÃ MỞ KHÓA HÉ LỘ · 1/3 PHẦN 2
                      </div>
                      <h3 className="text-base font-black text-white sm:text-lg">
                        {MINECRAFT_PART2_TEASER.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-purple-100/80">
                        {MINECRAFT_PART2_TEASER.subtitle}
                      </p>
                    </div>
                    <span className="rounded-xl border border-amber-400/60 bg-amber-500/15 px-3 py-1 text-[11px] font-black text-amber-200">
                      Tiền tệ mới dự kiến: {MINECRAFT_PART2_TEASER.upcomingCurrency}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {MINECRAFT_PART2_TEASER.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`rounded-xl border-2 p-3 ${
                          slot.revealed
                            ? 'border-cyan-400/60 bg-[#0b1724]'
                            : 'border-slate-700/80 bg-[#090b10] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-black text-white">
                            {slot.revealed ? (
                              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                            ) : (
                              <Lock className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            {slot.codename}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-black text-white"
                            style={{ backgroundColor: `${slot.accentHex}33`, border: `1px solid ${slot.accentHex}` }}
                          >
                            {slot.rarityHint}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-300">{slot.hint}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

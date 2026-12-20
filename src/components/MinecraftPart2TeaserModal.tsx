import React from 'react';
import { Lock, Sparkles, X } from 'lucide-react';
import {
  MINECRAFT_GRASS_ICON_PATH,
  MINECRAFT_PART2_TEASER,
} from '../game/catalog';

interface MinecraftPart2TeaserModalProps {
  earnedGrassBlocks: number;
  onClose: () => void;
  onOpenMinecraftModal: () => void;
}

export const MinecraftPart2TeaserModal: React.FC<MinecraftPart2TeaserModalProps> = ({
  earnedGrassBlocks,
  onClose,
  onOpenMinecraftModal,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-fuchsia-400/80 bg-gradient-to-br from-[#0c0719] via-[#0d202b] to-[#27101f] shadow-[0_0_65px_rgba(217,70,239,0.42)]">
        <div className="flex items-center justify-between border-b border-fuchsia-500/40 bg-black/35 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-fuchsia-300" />
            <span className="text-xs font-black tracking-widest text-fuchsia-200 sm:text-sm">
              CHIẾN THẮNG OVERWORLD — TIẾT LỘ PHẦN 2!
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/60 bg-emerald-950/40 p-3">
            <div className="flex items-center gap-2.5">
              <img src={MINECRAFT_GRASS_ICON_PATH} alt="Grass Block" className="h-9 w-9 object-contain" />
              <div>
                <div className="text-xs font-black text-emerald-200">THƯỞNG CHIẾN THẮNG MINECRAFT</div>
                <div className="text-sm font-black text-white">+{earnedGrassBlocks} Grass Block</div>
              </div>
            </div>
            <span className="rounded-lg border border-fuchsia-400/60 bg-fuchsia-500/20 px-2.5 py-1 text-[11px] font-black text-fuchsia-200">
              Hé Lộ 1/3 Nội Dung
            </span>
          </div>

          <div className="text-center">
            <h2 className="text-lg font-black text-white sm:text-xl">
              {MINECRAFT_PART2_TEASER.title}
            </h2>
            <p className="mt-1 text-xs text-slate-200">
              {MINECRAFT_PART2_TEASER.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {MINECRAFT_PART2_TEASER.slots.map((slot) => (
              <div
                key={slot.id}
                className={`rounded-xl border-2 p-3 ${
                  slot.revealed
                    ? 'border-cyan-400/70 bg-[#0a1a28]'
                    : 'border-slate-700/80 bg-[#080b10] opacity-75'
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
                  <span className="rounded bg-black/45 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                    {slot.rarityHint}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-300">{slot.hint}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-amber-400/40 bg-amber-950/25 px-3 py-2 text-center text-[11px] font-bold text-amber-200">
            Tiền tệ dự kiến Phần 2: {MINECRAFT_PART2_TEASER.upcomingCurrency}
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-black text-slate-200 hover:bg-slate-700"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMinecraftModal();
              }}
              className="rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 to-lime-500 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110"
            >
              Mở Rương Grass Block
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

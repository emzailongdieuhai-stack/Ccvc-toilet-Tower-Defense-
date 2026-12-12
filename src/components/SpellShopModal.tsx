import React from 'react';
import { Flame, Gem, Shield, Snowflake, Sparkles, Wallet, X } from 'lucide-react';
import { HELL_MAP_WIN_GEMS, SPELL_LIST } from '../game/catalog';
import { SpellId, WalletSnapshot } from '../game/types';

interface SpellShopModalProps {
  wallet: WalletSnapshot;
  busy: boolean;
  error: string | null;
  onBuySpell: (spellId: SpellId) => void;
  onClose: () => void;
}

const SPELL_ICONS: Record<SpellId, React.ReactNode> = {
  meteor_strike: <Flame className="h-5 w-5 text-orange-400" />,
  time_freeze: <Snowflake className="h-5 w-5 text-sky-400" />,
  cash_boost: <Wallet className="h-5 w-5 text-emerald-400" />,
  heal_citadel: <Shield className="h-5 w-5 text-pink-400" />,
};

export const SpellShopModal: React.FC<SpellShopModalProps> = ({
  wallet,
  busy,
  error,
  onBuySpell,
  onClose,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-400/50 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <div>
              <h2 className="text-sm font-black text-white">CỬA HÀNG SPELL CHIẾN THUẬT</h2>
              <p className="text-[10px] text-slate-400">
                Thắng <strong className="text-rose-300">Map Tử Địa (Cấp độ Khó)</strong> nhận ngay{' '}
                <strong className="text-cyan-300">+{HELL_MAP_WIN_GEMS} Gems</strong>/lần!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/50 px-4 py-2 text-xs">
          <div className="flex items-center gap-2">
            <Gem className="h-4 w-4 text-cyan-400" />
            <span className="text-slate-300">Gems khả dụng:</span>
            <strong className="font-mono-num text-sm text-cyan-300">
              {wallet.gemsAvailable.toLocaleString('vi-VN')}
            </strong>
          </div>
          <div className="font-mono-num text-[11px] text-amber-300">
            Đang Freeze trong Trade: {wallet.gemsFrozen.toLocaleString('vi-VN')} Gems
          </div>
        </div>

        {error && (
          <div className="border-b border-rose-500/40 bg-rose-500/15 px-4 py-1.5 text-xs font-bold text-rose-200">
            {error}
          </div>
        )}

        <div className="grid flex-1 gap-2.5 overflow-y-auto p-3 sm:grid-cols-2">
          {SPELL_LIST.map((sp) => {
            const owned = wallet.spells[sp.id] || 0;
            const canBuy = wallet.gemsAvailable >= sp.gemCost && !busy;
            return (
              <div
                key={sp.id}
                className="flex flex-col justify-between rounded-xl border border-slate-700 bg-slate-950/80 p-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="rounded-lg bg-slate-900 p-2">{SPELL_ICONS[sp.id]}</div>
                      <div>
                        <h3 className="text-xs font-black text-white">{sp.name}</h3>
                        <span className="text-[10px] font-bold text-slate-400">
                          Hồi chiêu: {sp.cooldownSec}s
                        </span>
                      </div>
                    </div>
                    <span className="rounded-md bg-cyan-500/20 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-cyan-300">
                      Có: {owned}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                    {sp.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuySpell(sp.id)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500 py-1.5 text-xs font-black text-slate-950 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500"
                >
                  <Gem className="h-3.5 w-3.5" />
                  Mua ({sp.gemCost} Gems)
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

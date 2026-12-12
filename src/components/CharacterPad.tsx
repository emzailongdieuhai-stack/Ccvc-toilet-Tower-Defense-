import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';

interface CharacterPadProps {
  onMove: (x: number, z: number) => void;
  onTriggerSkill?: () => void;
  skillCooldown?: number;
  skillMaxCooldown?: number;
  showSkill?: boolean;
}

export const CharacterPad: React.FC<CharacterPadProps> = ({
  onMove,
  onTriggerSkill,
  skillCooldown = 0,
  skillMaxCooldown = 10,
  showSkill = true,
}) => {
  const activeDirs = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [pressedDir, setPressedDir] = useState<string | null>(null);

  const syncMove = () => {
    const d = activeDirs.current;
    const x = (d.right ? 1 : 0) - (d.left ? 1 : 0);
    const z = (d.down ? 1 : 0) - (d.up ? 1 : 0);
    onMove(x, z);
  };

  const setDir = (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
    activeDirs.current[dir] = active;
    setPressedDir(active ? dir : null);
    syncMove();
  };

  const bindBtn = (dir: 'up' | 'down' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setDir(dir, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      setDir(dir, false);
    },
    onPointerCancel: () => setDir(dir, false),
    onPointerLeave: () => {
      if (activeDirs.current[dir]) setDir(dir, false);
    },
  });

  const skillReady = skillCooldown <= 0;

  return (
    <div className="pointer-events-auto flex items-end gap-1.5 select-none touch-none sm:gap-2">
      {/* Compact D-Pad */}
      <div className="rounded-2xl border border-slate-700/90 bg-slate-900/92 p-1.5 shadow-xl sm:p-2">
        <div className="mb-0.5 hidden text-center text-[9px] font-bold tracking-wider text-sky-300 uppercase sm:block">
          Điều Khiển (WASD)
        </div>
        <div className="grid grid-cols-3 gap-1">
          <div />
          <button
            type="button"
            aria-label="Đi lên"
            {...bindBtn('up')}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-transform active:scale-95 sm:h-9 sm:w-9 ${
              pressedDir === 'up'
                ? 'border-sky-400 bg-sky-500 text-slate-950'
                : 'border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />

          <button
            type="button"
            aria-label="Sang trái"
            {...bindBtn('left')}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-transform active:scale-95 sm:h-9 sm:w-9 ${
              pressedDir === 'left'
                ? 'border-sky-400 bg-sky-500 text-slate-950'
                : 'border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label="Đi xuống"
            {...bindBtn('down')}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-transform active:scale-95 sm:h-9 sm:w-9 ${
              pressedDir === 'down'
                ? 'border-sky-400 bg-sky-500 text-slate-950'
                : 'border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <ArrowDown className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label="Sang phải"
            {...bindBtn('right')}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-transform active:scale-95 sm:h-9 sm:w-9 ${
              pressedDir === 'right'
                ? 'border-sky-400 bg-sky-500 text-slate-950'
                : 'border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Commander Shockwave Skill Button */}
      {showSkill && onTriggerSkill && (
        <button
          type="button"
          onClick={onTriggerSkill}
          disabled={!skillReady}
          title="Sóng Xung Kích Chỉ Huy (Phím Space)"
          className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border px-1.5 text-center shadow-xl transition-transform active:scale-95 sm:h-20 sm:w-20 ${
            skillReady
              ? 'border-cyan-400 bg-cyan-950/95 text-cyan-200 hover:bg-cyan-900'
              : 'cursor-not-allowed border-slate-700 bg-slate-900/90 text-slate-400'
          }`}
        >
          <Zap className={`h-4 w-4 sm:h-5 sm:w-5 ${skillReady ? 'text-cyan-300' : 'text-slate-500'}`} />
          <span className="mt-0.5 text-[10px] leading-tight font-bold sm:text-[11px]">
            {skillReady ? 'Xung Kích' : `${skillCooldown}s`}
          </span>
          <span className="hidden text-[9px] text-slate-400 sm:block">
            {skillReady ? '[Space]' : `/${skillMaxCooldown}s`}
          </span>
        </button>
      )}
    </div>
  );
};

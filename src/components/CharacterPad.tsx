import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Move, Zap } from 'lucide-react';

interface CharacterPadProps {
  onMove: (x: number, z: number) => void;
  onTriggerSkill?: () => void;
  skillCooldown?: number;
  skillMaxCooldown?: number;
  showSkill?: boolean;
  variant?: 'battle' | 'lobby';
}

const DEADZONE = 0.1;

export const CharacterPad: React.FC<CharacterPadProps> = ({
  onMove,
  onTriggerSkill,
  skillCooldown = 0,
  skillMaxCooldown = 10,
  showSkill = true,
  variant = 'battle',
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tiltVector, setTiltVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const emitMove = useCallback(
    (nx: number, ny: number) => {
      const prev = lastSentRef.current;
      if (Math.abs(prev.x - nx) < 0.005 && Math.abs(prev.y - ny) < 0.005) return;
      lastSentRef.current = { x: nx, y: ny };
      onMove(nx, ny);
    },
    [onMove],
  );

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    setDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    setTiltVector({ x: 0, y: 0 });
    emitMove(0, 0);
  }, [emitMove]);

  useEffect(() => {
    const handleBlur = () => resetStick();
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      lastSentRef.current = { x: 0, y: 0 };
      onMove(0, 0);
    };
  }, [onMove, resetStick]);

  const updateFromClientPos = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width * 0.5;
      const centerY = rect.top + rect.height * 0.5;
      const maxRadius = Math.max(24, rect.width * 0.34);

      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);

      if (dist <= 0.001) {
        setKnobOffset({ x: 0, y: 0 });
        setTiltVector({ x: 0, y: 0 });
        emitMove(0, 0);
        return;
      }

      const clampedDist = Math.min(dist, maxRadius);
      const dirX = dx / dist;
      const dirY = dy / dist;
      const knobX = dirX * clampedDist;
      const knobY = dirY * clampedDist;
      setKnobOffset({ x: knobX, y: knobY });

      const rawNorm = clampedDist / maxRadius;
      if (rawNorm <= DEADZONE) {
        setTiltVector({ x: 0, y: 0 });
        emitMove(0, 0);
        return;
      }

      const scaledMag = (rawNorm - DEADZONE) / (1 - DEADZONE);
      const outX = dirX * scaledMag;
      const outY = dirY * scaledMag;
      setTiltVector({ x: outX, y: outY });
      emitMove(outX, outY);
    },
    [emitMove],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (activePointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture fallback
    }
    setDragging(true);
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    resetStick();
  };

  const skillReady = skillCooldown <= 0;
  const tiltMag = Math.hypot(tiltVector.x, tiltVector.y);
  const tiltDeg = (Math.atan2(tiltVector.y, tiltVector.x) * 180) / Math.PI;

  return (
    <div className="pointer-events-auto flex items-end gap-2 select-none touch-none sm:gap-3">
      {/* 360° Smooth Analog Virtual Joystick */}
      <div className="flex flex-col items-center gap-1">
        <div
          ref={padRef}
          role="slider"
          aria-label="Cần gạt di chuyển 360 độ"
          aria-valuetext={tiltMag > 0.1 ? 'Đang di chuyển' : 'Đứng yên'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={() => {
            if (activePointerIdRef.current !== null) resetStick();
          }}
          className={`relative flex items-center justify-center rounded-full touch-none select-none ${
            variant === 'lobby'
              ? `h-[84px] w-[84px] border-2 shadow-xl backdrop-blur-xs lg:h-[104px] lg:w-[104px] ${
                  dragging
                    ? 'cursor-grabbing border-sky-300/80 bg-slate-900/60'
                    : 'cursor-grab border-slate-200/40 bg-slate-900/45 hover:border-slate-200/65'
                }`
              : `h-[106px] w-[106px] border-2 shadow-2xl sm:h-[124px] sm:w-[124px] ${
                  dragging
                    ? 'cursor-grabbing border-sky-400 bg-slate-950/92 shadow-sky-500/25'
                    : 'cursor-grab border-slate-600/90 bg-slate-950/88 hover:border-sky-400/70'
                }`
          }`}
        >
          {/* Inner precision ring */}
          <div
            className={`pointer-events-none absolute inset-2.5 rounded-full border lg:inset-3 ${
              variant === 'lobby' ? 'border-white/15' : 'border-slate-700/80'
            }`}
          />

          {variant === 'battle' && (
            <>
              {/* Cardinal orientation ticks */}
              <div className="pointer-events-none absolute top-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 bg-sky-400/70" />
              <div className="pointer-events-none absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 bg-slate-500/70" />
              <div className="pointer-events-none absolute top-1/2 left-1.5 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-slate-500/70" />
              <div className="pointer-events-none absolute top-1/2 right-1.5 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-slate-500/70" />
            </>
          )}

          {/* Directional vector beam when tilted */}
          {tiltMag > 0.05 && (
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 h-1.5 origin-left rounded-full bg-gradient-to-r from-sky-400/30 to-cyan-300"
              style={{
                width: `${Math.round(tiltMag * 38)}px`,
                transform: `translate(0, -50%) rotate(${tiltDeg}deg)`,
              }}
            />
          )}

          {/* Movable Thumb Knob */}
          <div
            className={`pointer-events-none relative flex items-center justify-center rounded-full shadow-lg ${
              variant === 'lobby'
                ? `h-9 w-9 border lg:h-11 lg:w-11 ${
                    dragging
                      ? 'transition-none border-sky-200 bg-sky-400/85'
                      : 'transition-transform duration-150 ease-out border-white/25 bg-slate-700/75'
                  }`
                : `h-11 w-11 border-2 sm:h-12 sm:w-12 ${
                    dragging
                      ? 'transition-none border-cyan-200 bg-gradient-to-b from-sky-400 to-cyan-600 shadow-sky-400/50'
                      : 'transition-transform duration-150 ease-out border-sky-400/80 bg-gradient-to-b from-slate-700 to-slate-800'
                  }`
            }`}
            style={{
              transform: `translate3d(${knobOffset.x.toFixed(1)}px, ${knobOffset.y.toFixed(1)}px, 0)`,
            }}
          >
            {variant === 'lobby' ? (
              <ArrowUp
                className={`h-4 w-4 sm:h-5 sm:w-5 ${dragging ? 'text-slate-950' : 'text-slate-200/90'}`}
              />
            ) : (
              <Move
                className={`h-4 w-4 sm:h-5 sm:w-5 ${dragging ? 'text-slate-950' : 'text-sky-300'}`}
              />
            )}
          </div>
        </div>
        {variant === 'battle' && (
          <span className="hidden rounded-md bg-slate-950/85 px-2 py-0.5 text-[9px] font-bold tracking-wider text-sky-300 uppercase sm:block">
            Di chuyển · WASD
          </span>
        )}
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

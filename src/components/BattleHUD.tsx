import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Clock,
  CloudLightning,
  Coins,
  Crosshair,
  DollarSign,
  FastForward,
  Flame,
  Focus,
  Gem,
  Globe,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Skull,
  Snowflake,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  formatCompactDamage,
  formatRemainingDuration,
  RARITY_META,
  SPELL_LIST,
  UNITS,
} from '../game/catalog';
import {
  ActiveWeatherState,
  AdminSessionInfo,
  BattleSnapshot,
  SPEED_MULTIPLIERS,
  SpeedMultiplier,
  SpellId,
  TargetMode,
  UnitId,
  WalletSnapshot,
} from '../game/types';
import { CharacterPad } from './CharacterPad';
import { UnitPortrait } from './UnitPortrait';

interface BattleHUDProps {
  snapshot: BattleSnapshot;
  equippedUnits: UnitId[];
  wallet: WalletSnapshot;
  muted: boolean;
  adminSession?: AdminSessionInfo | null;
  activeWeather?: ActiveWeatherState | null;
  onOpenAdminPanel?: () => void;
  onStartWave: () => void;
  onToggleAutoWave: () => void;
  onToggleAutoSkill: () => void;
  onToggleSpeed: () => void;
  onSetSpeed: (speed: SpeedMultiplier) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onResetCamera: () => void;
  onSelectPlacingUnit: (unitId: UnitId | null) => void;
  onUpgradeUnit: (levels?: number) => void;
  onSellUnit: () => void;
  onCycleTargetMode: () => void;
  onCloseUnitInspector: () => void;
  onMoveCharacter: (x: number, z: number) => void;
  onTriggerSkill: () => void;
  onTriggerUnitSkill: (skillIndex?: number) => void;
  onCastSpell: (spellId: SpellId) => void;
  onRestartBattle: () => void;
  onReturnToLobby: () => void;
  hideForCutscene?: boolean;
}

const TARGET_MODE_LABELS: Record<TargetMode, string> = {
  first: 'Đi đầu',
  strongest: 'Máu cao nhất',
  closest: 'Gần nhất',
};

const SPELL_ICONS: Record<SpellId, React.ReactNode> = {
  meteor_strike: <Flame className="h-3.5 w-3.5 text-orange-400" />,
  time_freeze: <Snowflake className="h-3.5 w-3.5 text-sky-400" />,
  cash_boost: <Wallet className="h-3.5 w-3.5 text-emerald-400" />,
  heal_citadel: <Shield className="h-3.5 w-3.5 text-pink-400" />,
};

export const BattleHUD: React.FC<BattleHUDProps> = ({
  snapshot,
  equippedUnits,
  wallet,
  muted,
  adminSession,
  activeWeather,
  hideForCutscene,
  onOpenAdminPanel,
  onStartWave,
  onToggleAutoWave,
  onToggleAutoSkill,
  onToggleSpeed,
  onSetSpeed,
  onTogglePause,
  onToggleMute,
  onResetCamera,
  onSelectPlacingUnit,
  onUpgradeUnit,
  onSellUnit,
  onCycleTargetMode,
  onCloseUnitInspector,
  onMoveCharacter,
  onTriggerSkill,
  onTriggerUnitSkill,
  onCastSpell,
  onRestartBattle,
  onReturnToLobby,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!activeWeather) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeWeather]);

  const formatCash = (val: number) =>
    val >= 1_000_000 ? formatCompactDamage(val) : val.toLocaleString('vi-VN');
  const hpPct = Math.max(0, Math.min(100, (snapshot.baseHp / snapshot.maxBaseHp) * 100));
  const selected = snapshot.selectedUnit;
  const selectedDef = selected ? UNITS[selected.unitId] : null;
  const selectedMeta = selectedDef ? RARITY_META[selectedDef.rarity] : null;

  return (
    <div className="pointer-events-none safe-pad fixed inset-0 z-10 flex flex-col justify-between">
      {/* TOP BAR (Compact for mobile landscape) */}
      <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-2">
        {/* Top-Left: Base HP, Cash, Wave, Coins */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-slate-700/90 bg-slate-950/92 px-2.5 py-1.5 shadow-xl sm:px-3.5 sm:py-2">
          <div className="flex items-center gap-1.5 border-r border-slate-800 pr-2">
            <Heart className="h-3.5 w-3.5 fill-rose-500/30 text-rose-400 sm:h-4 sm:w-4" />
            <div className="w-16 sm:w-24">
              <div className="flex justify-between text-[9px] font-bold sm:text-[10px]">
                <span className="hidden text-slate-300 sm:inline">Trụ</span>
                <span className="font-mono-num text-rose-300">
                  {snapshot.baseHp}/{snapshot.maxBaseHp}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-rose-500 transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 border-r border-slate-800 pr-2">
            <DollarSign className="h-3.5 w-3.5 text-emerald-400 sm:h-4 sm:w-4" />
            <span className="font-mono-num text-xs font-black text-emerald-300 sm:text-sm">
              {formatCash(snapshot.cash)}
            </span>
          </div>

          <div className="flex items-center gap-1 border-r border-slate-800 pr-2">
            <ShieldAlert className="h-3.5 w-3.5 text-sky-400 sm:h-4 sm:w-4" />
            <span className="font-mono-num text-xs font-black text-sky-300 sm:text-sm">
              W{snapshot.wave}/{snapshot.endlessMode ? '∞' : snapshot.totalWaves}
            </span>
            {snapshot.christmasMode && (
              <span className="rounded bg-rose-500/25 px-1 py-0.5 text-[9px] font-black text-rose-200">
                Nightmare
              </span>
            )}
            {snapshot.endlessMode && (
              <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-black text-amber-300">
                Endless
              </span>
            )}
            {snapshot.waveActive && (
              <span className="rounded bg-rose-500/20 px-1 py-0.5 font-mono-num text-[9px] font-bold text-rose-300">
                {snapshot.enemiesRemaining}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono-num text-[11px] font-extrabold text-amber-300 sm:text-xs">
              +{snapshot.earnedCoins}
            </span>
          </div>

          {(snapshot.christmasMode || snapshot.earnedCandy > 0) && (
            <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              <span className="font-mono-num text-[11px] font-extrabold text-rose-300 sm:text-xs">
                +{snapshot.earnedCandy}
              </span>
            </div>
          )}

          {(snapshot.mapId === 'minecraft_overworld' || (snapshot.earnedGrassBlocks ?? 0) > 0) && (
            <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
              <img
                src="/assets/aistudio/150px-Grass_Block_JE7_BE6_2595ff2e.png"
                alt="Grass Block"
                className="h-3.5 w-3.5 object-contain"
              />
              <span className="font-mono-num text-[11px] font-extrabold text-emerald-300 sm:text-xs">
                +{snapshot.earnedGrassBlocks ?? 0}
              </span>
            </div>
          )}

          {snapshot.isOnlineMatch && snapshot.roomCode && (
            <div className="hidden items-center gap-1 border-l border-slate-800 pl-2 text-[10px] font-bold text-emerald-300 sm:flex">
              <Globe className="h-3 w-3" />
              <span>{snapshot.roomCode}</span>
            </div>
          )}
        </div>

        {/* Top-Right: Wave Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {!snapshot.waveActive && (snapshot.endlessMode || snapshot.wave < snapshot.totalWaves) && (
            <button
              type="button"
              onClick={onStartWave}
              className="flex items-center gap-1 rounded-xl bg-emerald-500 px-2.5 py-1.5 text-[11px] font-black text-slate-950 shadow-lg hover:bg-emerald-400 active:scale-95 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <Play className="h-3 w-3 fill-current sm:h-3.5 sm:w-3.5" />
              {snapshot.wave === 0 ? 'Bắt Đầu W1' : `Wave ${snapshot.wave + 1}`}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAutoWave}
            className={`rounded-xl border px-2 py-1.5 text-[10px] font-bold sm:px-3 sm:py-2 sm:text-xs ${
              snapshot.autoWave
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-950/92 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Auto: {snapshot.autoWave ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleAutoSkill}
            title="Tự động tung tuyệt chiêu Unit khi hồi chiêu"
            className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[10px] font-bold sm:px-3 sm:py-2 sm:text-xs ${
              snapshot.autoSkill
                ? 'border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100'
                : 'border-slate-700 bg-slate-950/92 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="h-3 w-3 text-fuchsia-300" />
            Skill: {snapshot.autoSkill ? 'ON' : 'OFF'}
          </button>

          <div className="flex items-center rounded-xl border border-slate-700 bg-slate-950/92 p-0.5 shadow-lg">
            <button
              type="button"
              onClick={onToggleSpeed}
              title={`Chuyển nhanh tốc độ (${snapshot.speedMultiplier}x)`}
              className="flex items-center justify-center rounded-lg px-1.5 py-1 text-slate-300 hover:bg-slate-800 hover:text-amber-300 sm:px-2"
            >
              <FastForward className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </button>
            {SPEED_MULTIPLIERS.map((spd) => {
              const active = snapshot.speedMultiplier === spd;
              const activeClass =
                spd === 1
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/60'
                  : spd === 2
                    ? 'bg-amber-500/25 text-amber-200 border border-amber-400/70'
                    : spd === 3
                      ? 'bg-orange-500/30 text-orange-200 border border-orange-400/80'
                      : spd === 4
                        ? 'bg-rose-500/30 text-rose-200 border border-rose-400/80'
                        : 'bg-fuchsia-500/35 text-fuchsia-100 border border-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.45)]';
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSetSpeed(spd)}
                  className={`rounded-lg px-1.5 py-1 font-mono-num text-[10px] font-black transition sm:px-2 sm:py-1 sm:text-xs ${
                    active
                      ? activeClass
                      : 'border border-transparent text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                  }`}
                >
                  ×{spd}
                </button>
              );
            })}
          </div>

          {adminSession && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              title="Mở Admin Panel"
              className="flex h-8 items-center gap-1 rounded-xl border border-rose-500/60 bg-rose-500/20 px-2.5 text-[11px] font-black text-rose-200 shadow-lg hover:bg-rose-500/30 sm:h-9 sm:text-xs"
            >
              <Shield className="h-3.5 w-3.5 text-rose-400" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetCamera}
            title="Về góc nhìn Chỉ Huy"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/92 text-slate-200 hover:bg-slate-800 sm:h-9 sm:w-9"
          >
            <Focus className="h-3.5 w-3.5 text-sky-400 sm:h-4 sm:w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Âm thanh"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/92 text-slate-200 hover:bg-slate-800 sm:h-9 sm:w-9"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400 sm:h-4 sm:w-4" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-sky-400 sm:h-4 sm:w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Tạm dừng"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/92 text-slate-200 hover:bg-slate-800 sm:h-9 sm:w-9"
          >
            <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      {/* Boss HP Bar & Transient Announcement / Skill Banners */}
      <div className="pointer-events-none mx-auto mt-1 flex w-full max-w-xl flex-col items-center gap-1.5 px-2">
        {snapshot.activeBoss && (
          <div className="w-full rounded-2xl border border-cyan-400/75 bg-slate-950/94 px-3.5 py-2 shadow-[0_0_26px_rgba(56,189,248,0.3)] backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <Skull className="h-4 w-4 text-cyan-300" />
                <span className="font-black tracking-wide text-white uppercase">
                  {snapshot.activeBoss.name}
                </span>
                {snapshot.activeBoss.slowedPct > 0 && (
                  <span className="rounded bg-sky-500/25 px-1.5 py-0.5 font-mono-num text-[9px] font-black text-sky-200">
                    -{snapshot.activeBoss.slowedPct}% Tốc
                  </span>
                )}
                {snapshot.activeBoss.vulnerablePct > 0 && (
                  <span className="rounded bg-rose-500/25 px-1.5 py-0.5 font-mono-num text-[9px] font-black text-rose-200">
                    +{snapshot.activeBoss.vulnerablePct}% ST nhận
                  </span>
                )}
              </div>
              <div className="font-mono-num text-[11px] font-black text-cyan-200">
                {formatCompactDamage(snapshot.activeBoss.hp)} /{' '}
                {formatCompactDamage(snapshot.activeBoss.maxHp)} (
                {Math.max(
                  0,
                  Math.min(100, (snapshot.activeBoss.hp / Math.max(1, snapshot.activeBoss.maxHp)) * 100),
                ).toFixed(1)}
                %)
              </div>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-slate-700 bg-slate-900">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-cyan-400 transition-all duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (snapshot.activeBoss.hp / Math.max(1, snapshot.activeBoss.maxHp)) * 100),
                  )}%`,
                }}
              />
            </div>
            {snapshot.activeBoss.abilityBanner && (
              <div className="mt-1 text-center text-[10px] font-black tracking-wide text-amber-300 uppercase">
                {snapshot.activeBoss.abilityBanner}
              </div>
            )}
          </div>
        )}

        {activeWeather && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-cyan-400/60 bg-slate-950/90 px-2.5 py-1 text-[10px] font-black text-cyan-100 shadow-lg">
            <CloudLightning className="h-3.5 w-3.5 text-cyan-300" />
            <span>{activeWeather.def.name}</span>
            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-num text-[9px] text-emerald-300">
              <Clock className="h-2.5 w-2.5" />
              Còn {formatRemainingDuration(activeWeather.expiresAt, nowMs)}
            </span>
            {activeWeather.def.battleDamageMultiplier !== 1 && (
              <span className="rounded bg-rose-500/20 px-1 py-0.5 font-mono-num text-[9px] text-rose-200">
                ST x{activeWeather.def.battleDamageMultiplier}
              </span>
            )}
            {activeWeather.def.battleCdMultiplier !== 1 && (
              <span className="rounded bg-sky-500/20 px-1 py-0.5 font-mono-num text-[9px] text-sky-200">
                Tốc x{activeWeather.def.battleCdMultiplier}
              </span>
            )}
            {activeWeather.def.coinRewardMultiplier > 1 && (
              <span className="rounded bg-amber-500/20 px-1 py-0.5 font-mono-num text-[9px] text-amber-300">
                Xu x{activeWeather.def.coinRewardMultiplier}
              </span>
            )}
            {(activeWeather.def.spawnsBossHp ?? 0) > 0 && (
              <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[9px] text-amber-200">
                Boss 50M HP: +50K Coin &amp; +1K Gems
              </span>
            )}
          </div>
        )}

        {snapshot.announcement && (
          <div className="rounded-xl border border-sky-400/50 bg-slate-950/90 px-3 py-1 text-center text-[11px] font-extrabold text-sky-200 shadow-lg sm:text-xs">
            {snapshot.announcement}
          </div>
        )}

        {snapshot.lastSkillBanner && (
          <div
            className="flex items-center gap-2 rounded-2xl border bg-slate-950/92 px-3 py-1.5 shadow-2xl backdrop-blur-sm sm:px-4"
            style={{
              borderColor: snapshot.lastSkillBanner.accentHex,
              boxShadow: `0 0 18px ${snapshot.lastSkillBanner.accentHex}55`,
            }}
          >
            <Zap
              className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
              style={{ color: snapshot.lastSkillBanner.accentHex }}
            />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs">
              <span className="font-black text-white">{snapshot.lastSkillBanner.unitName}</span>
              <span
                className="font-extrabold uppercase"
                style={{ color: snapshot.lastSkillBanner.accentHex }}
              >
                {snapshot.lastSkillBanner.skillName}
              </span>
              {snapshot.lastSkillBanner.damage > 0 && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono-num font-black text-amber-300">
                  {formatCompactDamage(snapshot.lastSkillBanner.damage)} DMG
                </span>
              )}
              {(snapshot.lastSkillBanner.bonusCash ?? 0) > 0 && (
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-num font-black text-emerald-300">
                  +${snapshot.lastSkillBanner.bonusCash}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM REGION */}
      <div className="mt-auto flex min-w-0 items-end justify-between gap-2">
        {/* Bottom-Left: Compact Character D-Pad + Active Skill */}
        <div className="shrink-0">
          <CharacterPad
            onMove={onMoveCharacter}
            onTriggerSkill={onTriggerSkill}
            skillCooldown={snapshot.skillCooldown}
            skillMaxCooldown={snapshot.skillMaxCooldown}
            showSkill={true}
          />
        </div>

        {/* Bottom-Center: Spells + Scrollable Equipped Unit Placement Hotbar */}
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-col items-center gap-1 md:max-w-xl">
          {/* Owned Spells Quick Bar */}
          {SPELL_LIST.some((sp) => (wallet.spells[sp.id] || 0) > 0) && (
            <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl border border-cyan-500/40 bg-slate-950/90 px-2 py-1 shadow-lg">
              {SPELL_LIST.map((sp) => {
                const charges = wallet.spells[sp.id] || 0;
                if (charges <= 0) return null;
                const cd = snapshot.spellCooldowns[sp.id] || 0;
                const disabled = cd > 0 || snapshot.status === 'paused';
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onCastSpell(sp.id)}
                    title={sp.description}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {SPELL_ICONS[sp.id]}
                    <span className="hidden sm:inline">{sp.name.split(' ')[0]}</span>
                    <span className="font-mono-num text-cyan-300">
                      {cd > 0 ? `${Math.ceil(cd)}s` : `x${charges}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {snapshot.placingUnitId && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-slate-950/92 px-2.5 py-1 text-[10px] font-bold text-emerald-200 sm:text-xs">
              <span className="truncate">Chạm bãi đất trống để đặt {UNITS[snapshot.placingUnitId].name}</span>
              <button
                type="button"
                onClick={() => onSelectPlacingUnit(null)}
                className="shrink-0 rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-300"
              >
                Hủy
              </button>
            </div>
          )}

          <div className="flex w-fit max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-700/90 bg-slate-950/92 p-1.5 shadow-2xl sm:p-2">
            {equippedUnits.map((uid, idx) => {
              const def = UNITS[uid];
              const meta = RARITY_META[def.rarity];
              const isPlacing = snapshot.placingUnitId === uid;
              const canAfford = snapshot.cash >= def.deployCost;

              return (
                <button
                  key={uid}
                  type="button"
                  onClick={() => onSelectPlacingUnit(isPlacing ? null : uid)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2 py-1.5 text-left transition-transform active:scale-95 sm:min-w-[112px] ${
                    isPlacing
                      ? 'border-emerald-400 bg-emerald-950/90 ring-2 ring-emerald-400/60'
                      : canAfford
                        ? `${meta.bgClass} ${meta.borderClass} hover:brightness-110`
                        : 'border-slate-800 bg-slate-900/80 opacity-55'
                  }`}
                >
                  <UnitPortrait unitId={uid} size={26} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="hidden rounded bg-slate-950/80 px-1 font-mono-num text-[9px] font-bold text-slate-300 sm:inline">
                        {idx + 1}
                      </span>
                      <span
                        className={`font-mono-num text-[11px] font-black ${
                          canAfford ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        ${def.deployCost}
                      </span>
                    </div>
                    <div className="max-w-[74px] truncate text-[10px] font-extrabold text-white sm:max-w-[96px] sm:text-[11px]">
                      {def.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Right / Floating Mobile Right: Selected Unit Upgrade Inspector */}
        <div
          className={
            selected && selectedDef && selectedMeta
              ? 'pointer-events-auto fixed right-2 bottom-[78px] z-20 md:static md:z-20 md:shrink-0'
              : 'pointer-events-auto shrink-0'
          }
        >
          {selected && selectedDef && selectedMeta ? (
            <div className="flex w-[min(16.75rem,calc(100vw-1rem))] max-h-[calc(100dvh-8.25rem)] flex-col overflow-hidden rounded-2xl border border-sky-400/70 bg-slate-950/95 shadow-2xl md:w-72 md:max-h-[70dvh]">
              <div className="shrink-0 border-b border-slate-800 px-2.5 pt-2.5 pb-2 sm:px-3.5 sm:pt-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <UnitPortrait unitId={selected.unitId} size={30} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className={`text-[9px] font-black uppercase ${selectedMeta.textClass}`}>
                          {selectedMeta.label}
                        </span>
                        {selected.buffedByCommander && (
                          <span className="rounded bg-cyan-500/20 px-1 text-[8px] font-extrabold text-cyan-300">
                            +15%
                          </span>
                        )}
                        {((selected.djDmgBoostPct ?? 0) > 0 || (selected.djCdReductionPct ?? 0) > 0) && (
                          <span className="rounded bg-fuchsia-500/25 px-1 text-[8px] font-extrabold text-fuchsia-200">
                            DJ +{selected.djDmgBoostPct ?? 0}% ST · -{selected.djCdReductionPct ?? 0}% CD
                          </span>
                        )}
                        {((selected.glitchDmgBoostPct ?? 0) > 0 || (selected.glitchCdReductionPct ?? 0) > 0) && (
                          <span className="rounded bg-cyan-500/25 px-1 text-[8px] font-extrabold text-cyan-200">
                            GC +{selected.glitchDmgBoostPct ?? 0}% ST · -{selected.glitchCdReductionPct ?? 0}% CD
                          </span>
                        )}
                      </div>
                      <h3 className="truncate text-xs font-black text-white sm:text-sm">
                        {selectedDef.name}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseUnitInspector}
                    aria-label="Đóng"
                    className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Level Bar */}
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-2 py-1">
                  <span className="text-[11px] font-bold text-slate-300">
                    Cấp{' '}
                    <strong className="font-mono-num text-amber-300">
                      {selected.level}/{selected.maxLevel}
                    </strong>
                  </span>
                  {selected.maxLevel <= 5 ? (
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: selected.maxLevel }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < selected.level ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center gap-1.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-fuchsia-400 transition-all duration-150"
                          style={{
                            width: `${Math.max(2, Math.min(100, (selected.level / selected.maxLevel) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono-num text-[9px] font-black text-amber-300">
                        {Math.round((selected.level / selected.maxLevel) * 100)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-1.5 sm:px-3.5">
                {/* Damage & Range */}
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-1.5">
                  <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400">
                    <Swords className="h-3 w-3 text-rose-400" /> Sát Thương
                  </div>
                  <div className="font-mono-num text-xs font-black text-white sm:text-sm">
                    {formatCompactDamage(selected.damage)}
                    {selected.nextDamage !== null && (
                      <span className="ml-1 text-[10px] font-bold text-emerald-400">
                        →{formatCompactDamage(selected.nextDamage)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-1.5">
                  <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400">
                    <Crosshair className="h-3 w-3 text-sky-400" /> Phạm Vi
                  </div>
                  <div className="font-mono-num text-xs font-black text-white sm:text-sm">
                    {selected.range}m
                    {selected.nextRange !== null && (
                      <span className="ml-1 text-[10px] font-bold text-emerald-400">
                        →{selected.nextRange}m
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {selected.isBooster && (
                <div className="mt-1.5 rounded-xl border border-fuchsia-500/50 bg-fuchsia-950/35 p-2 text-[10px]">
                  <div className="flex items-center justify-between gap-1 font-black text-fuchsia-200">
                    <span>AURA BOOSTER ({selected.range}m)</span>
                    <span className="font-mono-num text-purple-300">3–15% CD · 4–20% ST</span>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-1.5 font-mono-num">
                    <div className="rounded-lg bg-slate-900/90 px-2 py-1 text-cyan-300">
                      Hồi chiêu: <strong>-{selected.djAuraCooldownReductionPct ?? selected.level * 3}%</strong>
                      {selected.level < selected.maxLevel && (
                        <span className="ml-1 text-emerald-400">
                          →-{(selected.level + 1) * 3}%
                        </span>
                      )}
                    </div>
                    <div className="rounded-lg bg-slate-900/90 px-2 py-1 text-amber-300">
                      Sát thương: <strong>+{selected.djAuraDamageBoostPct ?? selected.level * 4}%</strong>
                      {selected.level < selected.maxLevel && (
                        <span className="ml-1 text-emerald-400">
                          →+{(selected.level + 1) * 4}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {selected.unitId === 'glitch_converter' && (
                <div className="mt-1.5 rounded-xl border border-fuchsia-400/55 bg-gradient-to-br from-fuchsia-950/45 to-cyan-950/45 p-2 text-[10px]">
                  <div className="flex items-center justify-between gap-1 font-black text-cyan-200">
                    <span>SKILL PHỤ · AURA ({selected.range}m)</span>
                    <span className="font-mono-num text-fuchsia-200">
                      +{selected.glitchAuraDamageBoostPct ?? 50}% ST · -{selected.glitchAuraCooldownReductionPct ?? 25}% CD
                    </span>
                  </div>
                  <div className="mt-1 text-[9px] leading-snug text-slate-300">
                    • Nhiễu loạn thời gian: chậm 55% (cộng dồn tối đa 75%) 12s khi chuyển đổi.
                    <br />• Không Gian Lỗi Thần: Giết kẻ địch ngay lập tức khi chuyển đổi.
                  </div>
                </div>
              )}

              <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-slate-300">
                <span>
                  Tốc đánh:{' '}
                  <strong className="font-mono-num text-sky-300">{selected.attackCooldownSec}s</strong>
                  <span className="ml-1 font-mono-num text-slate-400">({selected.fireRate}/s)</span>
                  {selected.isCustomAttackSpeed && (
                    <span className="ml-1 rounded bg-rose-500/20 px-1 text-[8px] font-black text-rose-300">
                      Admin
                    </span>
                  )}
                </span>
                {snapshot.isOnlineMatch && (
                  <span className="truncate text-slate-400">Chủ: {selected.ownerName}</span>
                )}
              </div>

              {/* Form 2 Progress / Awakened Banner (Sở Tân) */}
              {selected.form2KillsRequired !== undefined && (
                <div
                  className={`mt-1.5 rounded-xl border p-2 ${
                    selected.form2Active
                      ? 'border-amber-300/80 bg-gradient-to-r from-amber-500/20 via-white/10 to-cyan-500/20'
                      : 'border-slate-800 bg-slate-900/95'
                  }`}
                >
                  {selected.form2Active ? (
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-black text-amber-200">
                        FORM 2: CÁNH TRẮNG &amp; TỨ THÁNH THÚ
                      </span>
                      <span className="font-mono-num font-black text-emerald-300">
                        +{selected.form2DamageBonusPct ?? 7000}% ST
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-slate-300">
                          Thức tỉnh Form 2 (+{selected.form2DamageBonusPct ?? 7000}% ST)
                        </span>
                        <span className="font-mono-num font-black text-amber-300">
                          {Math.min(selected.kills, selected.form2KillsRequired)}/
                          {selected.form2KillsRequired}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 via-pink-400 to-cyan-400 transition-all duration-150"
                          style={{
                            width: `${Math.min(
                              100,
                              (selected.kills / Math.max(1, selected.form2KillsRequired)) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Tuyệt Chiêu Card(s) */}
              {selected.skillSlots && selected.skillSlots.length > 1 ? (
                <div className="mt-1.5 flex flex-col gap-1.5">
                  {selected.skillSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-1.5 ${
                        slot.unlocked
                          ? 'bg-slate-900/95'
                          : 'border-slate-800 bg-slate-950/80 opacity-65'
                      }`}
                      style={slot.unlocked ? { borderColor: `${slot.accentHex}66` } : undefined}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1">
                          <Sparkles
                            className="h-3 w-3 shrink-0"
                            style={{ color: slot.accentHex }}
                          />
                          <span className="truncate text-[10px] font-black text-white">
                            {slot.name}
                          </span>
                        </div>
                        {slot.unlocked ? (
                          <button
                            type="button"
                            disabled={slot.cooldown > 0 || snapshot.status !== 'active'}
                            onClick={() => onTriggerUnitSkill(slot.index)}
                            className="shrink-0 rounded-lg px-2 py-0.5 text-[9px] font-black text-slate-950 transition active:scale-95 disabled:bg-slate-800 disabled:text-slate-400"
                            style={
                              slot.cooldown <= 0 && snapshot.status === 'active'
                                ? { backgroundColor: slot.accentHex }
                                : undefined
                            }
                          >
                            {slot.cooldown > 0 ? `${slot.cooldown.toFixed(1)}s` : 'Tung'}
                          </button>
                        ) : (
                          <span className="shrink-0 text-[9px] font-bold text-amber-300">
                            50 mạng
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[9px]">
                        <span className="font-mono-num font-bold text-amber-300">
                          {formatCompactDamage(slot.damage)}
                        </span>
                        <span className="font-mono-num text-slate-400">
                          AOE {slot.aoeRadius}m · {slot.maxCooldown}s
                        </span>
                      </div>
                      {slot.unlocked && (
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full transition-all duration-100"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(
                                  100,
                                  ((slot.maxCooldown - slot.cooldown) /
                                    Math.max(1, slot.maxCooldown)) *
                                    100,
                                ),
                              )}%`,
                              backgroundColor: slot.accentHex,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className="mt-1.5 rounded-xl border bg-slate-900/95 p-2"
                  style={{ borderColor: `${selected.skillAccentHex}66` }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex min-w-0 items-center gap-1">
                      <Sparkles
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: selected.skillAccentHex }}
                      />
                      <span className="truncate text-[11px] font-black text-white">
                        {selected.skillName}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={selected.skillCooldown > 0 || snapshot.status !== 'active'}
                      onClick={() => onTriggerUnitSkill(0)}
                      className="shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black text-slate-950 transition active:scale-95 disabled:bg-slate-800 disabled:text-slate-400"
                      style={
                        selected.skillCooldown <= 0 && snapshot.status === 'active'
                          ? { backgroundColor: selected.skillAccentHex }
                          : undefined
                      }
                    >
                      {selected.skillCooldown > 0
                        ? `${selected.skillCooldown.toFixed(1)}s`
                        : 'Tung Skill'}
                    </button>
                  </div>

                  <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                    {selected.skillDescription}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                    {selected.skillDamage > 0 ? (
                      <span className="font-mono-num font-black text-amber-300">
                        ST Skill: {formatCompactDamage(selected.skillDamage)}
                        {selected.nextSkillDamage !== null && (
                          <span className="ml-1 text-emerald-400">
                            →{formatCompactDamage(selected.nextSkillDamage)}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="font-mono-num font-black text-emerald-300">
                        +${selected.skillBonusCash} / lần
                      </span>
                    )}
                    <span className="font-mono-num text-slate-400">
                      {selected.skillAoeRadius > 0
                        ? `AOE ${selected.skillAoeRadius}m`
                        : 'Hỗ trợ'}{' '}
                      · CD {selected.skillMaxCooldown}s
                    </span>
                  </div>

                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            ((selected.skillMaxCooldown - selected.skillCooldown) /
                              Math.max(1, selected.skillMaxCooldown)) *
                              100,
                          ),
                        )}%`,
                        backgroundColor: selected.skillAccentHex,
                      }}
                    />
                  </div>
                </div>
              )}
              </div>

              <div className="flex shrink-0 flex-col gap-1.5 border-t border-slate-800/90 bg-slate-950/98 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                <button
                  type="button"
                  onClick={onCycleTargetMode}
                  className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-800"
                >
                  <span>Mục tiêu:</span>
                  <span className="text-sky-300">{TARGET_MODE_LABELS[selected.targetMode]}</span>
                </button>

                <div className="flex flex-wrap gap-1.5">
                  {selected.level < selected.maxLevel && selected.upgradeCost !== null ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpgradeUnit(1)}
                        disabled={snapshot.cash < selected.upgradeCost}
                        className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-500 px-2 py-1.5 text-[11px] font-black text-slate-950 shadow-lg hover:bg-amber-400 active:scale-95 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        <ArrowUpCircle className="h-3.5 w-3.5" />
                        Nâng (${formatCash(selected.upgradeCost)})
                      </button>

                      {selected.maxLevel > 5 && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpgradeUnit(10)}
                            disabled={snapshot.cash < selected.upgradeCost}
                            title="Nâng nhanh tối đa +10 cấp"
                            className="rounded-xl border border-amber-400/60 bg-amber-500/20 px-2 py-1.5 font-mono-num text-[10px] font-black text-amber-200 hover:bg-amber-500/30 disabled:opacity-40"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpgradeUnit(selected.maxLevel - selected.level)}
                            disabled={snapshot.cash < selected.upgradeCost}
                            title="Nâng tối đa theo tiền hiện có"
                            className="rounded-xl border border-fuchsia-400/60 bg-fuchsia-500/20 px-2 py-1.5 font-mono-num text-[10px] font-black text-fuchsia-200 hover:bg-fuchsia-500/30 disabled:opacity-40"
                          >
                            MAX
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 px-2 py-1.5 text-[10px] font-black text-amber-300">
                      MAX LV {selected.level}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onSellUnit}
                    className="flex items-center gap-1 rounded-xl border border-rose-500/50 bg-rose-500/15 px-2 py-1.5 text-[11px] font-extrabold text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                    +${formatCash(selected.sellValue)}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden max-w-[200px] rounded-xl border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[10px] text-slate-400 lg:block">
              Ấn vào Unit để xem <strong className="text-sky-300">phạm vi</strong>, sát thương & <strong className="text-amber-300">nâng cấp</strong>.
            </div>
          )}
        </div>
      </div>

      {/* PAUSE / VICTORY / GAMEOVER MODAL */}
      {!hideForCutscene &&
        (snapshot.status === 'paused' ||
          snapshot.status === 'victory' ||
          snapshot.status === 'gameover') && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-3">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
            <h2
              className={`text-xl font-black sm:text-2xl ${
                snapshot.status === 'victory'
                  ? 'text-emerald-400'
                  : snapshot.status === 'gameover'
                    ? 'text-rose-400'
                    : 'text-sky-300'
              }`}
            >
              {snapshot.status === 'victory'
                ? 'CHIẾN THẮNG HOÀN HẢO!'
                : snapshot.status === 'gameover'
                  ? 'TRỤ CHÍNH THẤT THỦ!'
                  : 'TẠM DỪNG TRẬN ĐẤU'}
            </h2>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs">
              <div>
                <div className="text-slate-400">Wave</div>
                <div className="font-mono-num text-sm font-black text-sky-300">
                  {snapshot.wave}/{snapshot.endlessMode ? '∞' : snapshot.totalWaves}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Tiêu diệt</div>
                <div className="font-mono-num text-sm font-black text-rose-300">
                  {snapshot.kills}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Phần Thưởng</div>
                <div className="font-mono-num text-sm font-black text-amber-300">
                  +{snapshot.earnedCoins} Xu
                </div>
                {snapshot.earnedGems > 0 && (
                  <div className="mt-0.5 flex items-center justify-center gap-1 font-mono-num text-xs font-black text-cyan-300">
                    <Gem className="h-3 w-3" /> +{snapshot.earnedGems} Gems
                  </div>
                )}
                {snapshot.earnedCandy > 0 && (
                  <div className="mt-0.5 flex items-center justify-center gap-1 font-mono-num text-xs font-black text-rose-300">
                    <Flame className="h-3 w-3" /> +{snapshot.earnedCandy} Mảnh Ác Mộng
                  </div>
                )}
                {(snapshot.earnedGrassBlocks ?? 0) > 0 && (
                  <div className="mt-0.5 flex items-center justify-center gap-1 font-mono-num text-xs font-black text-emerald-300">
                    <img
                      src="/assets/aistudio/150px-Grass_Block_JE7_BE6_2595ff2e.png"
                      alt="Grass Block"
                      className="h-3.5 w-3.5 object-contain"
                    />{' '}
                    +{snapshot.earnedGrassBlocks} Grass Block
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {snapshot.status === 'paused' && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2 text-xs font-black text-slate-950 hover:bg-sky-400"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Tiếp Tục
                </button>
              )}

              {!snapshot.isOnlineMatch && (
                <button
                  type="button"
                  onClick={onRestartBattle}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/60 bg-emerald-500/15 py-2 text-xs font-extrabold text-emerald-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Chơi Lại
                </button>
              )}

              <button
                type="button"
                onClick={onReturnToLobby}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 py-2 text-xs font-extrabold text-white"
              >
                <Home className="h-3.5 w-3.5" /> Về Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

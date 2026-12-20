import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  Flame,
  Check,
  Clock,
  CloudLightning,
  Coins,
  Compass,
  Copy,
  Download,
  Filter,
  Focus,
  Gem,
  History,
  Infinity as InfinityIcon,
  Layers,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Music,
  Navigation,
  Package,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  Skull,
  Moon,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  formatCompactDamage,
  formatRemainingDuration,
  GACHA_COST_MULTI,
  GACHA_COST_SINGLE,
  GEM_GACHA_COST_MULTI,
  GEM_GACHA_COST_SINGLE,
  GEM_GACHA_POOL,
  MAPS,
  MAX_EQUIP_SLOTS,
  MINECRAFT_GRASS_ICON_PATH,
  RARITY_META,
  UNIT_LIST,
  UNITS,
} from '../game/catalog';
import {
  ActiveWeatherState,
  AdminSessionInfo,
  ChatMessage,
  GachaResultItem,
  LobbyTeleportTarget,
  LobbyZoneId,
  MapConfig,
  OnlinePlayerSummary,
  OnlineRoomSummary,
  PlayerProgress,
  Rarity,
  TradeSessionSnapshot,
  UnitId,
  WalletSnapshot,
} from '../game/types';
import { CharacterPad } from './CharacterPad';
import { UnitPortrait } from './UnitPortrait';

interface LobbyOverlayProps {
  progress: PlayerProgress;
  localPlayerId: string | null;
  wallet: WalletSnapshot;
  gachaResults: GachaResultItem[] | null;
  gachaBusy: boolean;
  gachaError: string | null;
  activeZone: LobbyZoneId;
  wsConnected: boolean;
  onlineMode?: 'ws' | 'firebase' | 'offline';
  onlinePlayers: OnlinePlayerSummary[];
  onlineRooms: OnlineRoomSummary[];
  currentRoom: OnlineRoomSummary | null;
  roomError: string | null;
  chatMessages: ChatMessage[];
  incomingTrade: TradeSessionSnapshot | null;
  tradeError: string | null;
  endlessMode: boolean;
  unreadMailCount: number;
  adminSession: AdminSessionInfo | null;
  candyBalance: number;
  grassBlockBalance: number;
  bgmEnabled: boolean;
  activeWeather?: ActiveWeatherState | null;
  onCloseGachaResults: () => void;
  onRollGacha: (count: 1 | 5) => void;
  onRollGemGacha: (count: 1 | 5) => void;
  onToggleEquip: (unitId: UnitId) => void;
  onSetEquippedUnits?: (unitIds: UnitId[]) => void;
  onSelectMap: (mapId: MapConfig['id']) => void;
  onToggleEndlessMode: () => void;
  onStartSoloBattle: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onResetCamera: () => void;
  onMoveCharacter: (x: number, z: number) => void;
  onUpdatePlayerName: (name: string) => void;
  onCreateRoom: (roomName: string, mapId: MapConfig['id'], endlessMode: boolean) => void;
  onQuickMatch?: (mapId: MapConfig['id'], endlessMode: boolean) => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onStartOnlineMatch: () => void;
  onSendChat: (text: string) => void;
  onSendTradeInvite: (target: string) => void;
  onRespondTradeInvite: (tradeId: string, accept: boolean) => void;
  onOpenSpellShop: () => void;
  onOpenTradeHistory: () => void;
  onOpenUnitGemsManager: () => void;
  onOpenMailbox: () => void;
  onOpenLeaderboard: () => void;
  onOpenAdminPanel: () => void;
  onOpenChristmasModal: () => void;
  onOpenMinecraftModal: () => void;
  onTeleportZone: (target: LobbyTeleportTarget) => void;
  authAccount?: {
    email: string | null;
    displayName: string | null;
    syncing: boolean;
    syncError?: string | null;
    lastSyncedAt?: number | null;
  } | null;
  onForceCloudSync?: () => Promise<boolean>;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => Promise<void>;
  onSignOut?: () => void;
}

type LobbyPanel = 'none' | 'gacha' | 'equip' | 'online' | 'trade' | 'chat';
type UnitFilterMode = 'all' | 'owned' | 'equipped' | 'mythic_plus';

const UNIT_FILTER_LABELS: Record<UnitFilterMode, string> = {
  all: 'Filter',
  owned: 'Đã có',
  equipped: 'Đang đeo',
  mythic_plus: 'Mythic+',
};

const TELEPORT_ZONES: {
  id: LobbyTeleportTarget;
  label: string;
  activeClass: string;
}[] = [
  { id: 'center', label: 'Trung Tâm', activeClass: 'border-sky-400 bg-sky-500/25 text-sky-100' },
  { id: 'gacha', label: 'Triệu Hồi', activeClass: 'border-amber-400 bg-amber-500/25 text-amber-100' },
  { id: 'nightmare_gacha', label: 'Nightmare', activeClass: 'border-rose-400 bg-rose-500/25 text-rose-100' },
  { id: 'armory', label: 'Trang Bị', activeClass: 'border-indigo-400 bg-indigo-500/25 text-indigo-100' },
  { id: 'online', label: 'Co-op', activeClass: 'border-emerald-400 bg-emerald-500/25 text-emerald-100' },
  { id: 'battle', label: 'Xuất Chiến', activeClass: 'border-rose-400 bg-rose-500/25 text-rose-100' },
];

const UPDATE_LOGS = [
  {
    title: 'Sự Kiện Minecraft Overworld (Mới!)',
    detail: '8 Unit khối vuông mới, tiền tệ Grass Block, Map Overworld 20 Wave đánh Boss Ender Dragon để hé lộ Minecraft Phần 2!',
    badge: 'Minecraft',
    accent: 'text-emerald-200 border-emerald-400/60 bg-emerald-950/45',
  },
  {
    title: 'Glitch Converter (Divine)',
    detail: 'Unit Hỗ trợ/AoE hình nón 5M DPS, Aura +50% ST & -25% CD cho đồng minh, cùng 3 kỹ năng điều khiển thời gian.',
    badge: 'Mới',
    accent: 'text-fuchsia-300 border-fuchsia-400/50 bg-fuchsia-950/35',
  },
  {
    title: 'Người Quạt Khổng Lồ (Divine)',
    detail: 'Cận chiến đẩy lùi 360° với sát thương 35M và 2 tuyệt chiêu Lốc Xoáy Khổng Lồ / Liên Hoàn trong vòng quay Gems.',
    badge: 'Divine',
    accent: 'text-cyan-300 border-cyan-400/50 bg-cyan-950/35',
  },
  {
    title: 'Sự Kiện Nightmare & 15 Unit Mới',
    detail: 'Nâng cấp sảnh Citadel Hắc Ám, chinh phục Cõi Ác Mộng 50 Wave hạ Chúa Tể Nhật Thực (650M HP) nhận Mảnh Ác Mộng.',
    badge: 'Nightmare',
    accent: 'text-rose-200 border-rose-500/55 bg-rose-950/45',
  },
  {
    title: 'Nâng cấp chọn Unit trong trận',
    detail: 'Nhấn trực tiếp vào bất kỳ vị trí nào trên mô hình 3D của Unit để mở bảng nâng cấp cấp độ nhanh.',
    badge: 'Tối ưu',
    accent: 'text-emerald-200 border-emerald-400/50 bg-emerald-950/35',
  },
];

function isRainbowRarity(rarity: Rarity): boolean {
  return (
    rarity === 'divine' ||
    rarity === 'super_divine' ||
    rarity === 'celestial' ||
    rarity === 'ultimate' ||
    rarity === 'secret' ||
    rarity === 'special' ||
    rarity === 'godly'
  );
}

function getRarityCardClass(rarity: Rarity): string {
  switch (rarity) {
    case 'error':
      return 'gui-card-error-border';
    case 'legendary':
      return 'gui-card-gold';
    case 'mythic':
      return 'gui-card-rose';
    case 'epic':
      return 'gui-card-purple';
    case 'rare':
      return 'gui-card-sky';
    case 'special':
      return 'gui-card-emerald';
    default:
      return 'gui-card-slate';
  }
}

interface NeonDockTileProps {
  label: string;
  tileClass: string;
  iconColorClass: string;
  active?: boolean;
  badgeCount?: number;
  onClick: () => void;
  icon: React.ReactNode;
}

const NeonDockTile: React.FC<NeonDockTileProps> = ({
  label,
  tileClass,
  iconColorClass,
  active = false,
  badgeCount = 0,
  onClick,
  icon,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`gui-dock-tile group relative flex h-10 w-10 flex-col items-center justify-between overflow-visible rounded-xl border-[2.5px] bg-[#070a12]/95 px-0.5 pt-1 pb-0.5 transition-transform hover:scale-105 active:scale-95 md:h-12 md:w-12 lg:h-14 lg:w-14 ${tileClass} ${
      active ? 'ring-2 ring-white/90' : ''
    }`}
  >
    <div className={`flex flex-1 items-center justify-center ${iconColorClass}`}>{icon}</div>
    <span className="gui-dock-tile-label hud-stroke -mb-1 block w-full truncate text-center text-[9px] leading-none font-black tracking-tight text-white md:text-[10px] lg:text-[11px]">
      {label}
    </span>
    {badgeCount > 0 && (
      <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-slate-950 bg-rose-500 px-1 font-mono-num text-[9px] font-black text-white shadow">
        {badgeCount}
      </span>
    )}
  </button>
);

interface SkewedGuiModalProps {
  title: string;
  rightText?: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const SkewedGuiModal: React.FC<SkewedGuiModalProps> = ({
  title,
  rightText,
  maxWidthClass = 'w-[min(90vw,720px)]',
  onClose,
  children,
}) => (
  <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[1px]">
    <div className={`relative ${maxWidthClass} max-h-[82dvh] overflow-visible`}>
      {/* Overhanging Skewed Orange-Gold Ribbon Header */}
      <div className="gui-ribbon-halftone absolute -top-3.5 -left-2 z-20 flex h-8 min-w-[148px] -skew-x-12 items-center border-2 border-slate-950 px-5 shadow-[0_4px_14px_rgba(245,158,11,0.5)] sm:h-9 sm:min-w-[190px] sm:px-6">
        <span className="hud-stroke skew-x-12 text-base font-black tracking-wide text-white sm:text-lg">
          {title}
        </span>
      </div>

      {/* Overhanging Red Close X Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="absolute -top-3 -right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-lg border-2 border-slate-950 bg-gradient-to-b from-rose-500 to-red-700 text-white shadow-[0_3px_10px_rgba(239,68,68,0.55)] transition-transform hover:scale-105 active:scale-95"
      >
        <X className="h-4.5 w-4.5 stroke-[3]" />
      </button>

      {/* Main Dark Glowing Frame */}
      <div className="gui-panel-frame flex max-h-[82dvh] flex-col overflow-hidden rounded-xl pt-6 pb-3 px-3 sm:px-4">
        {rightText && (
          <div className="mb-2 flex items-center justify-end pr-5">
            <span className="hud-stroke font-mono-num text-xs font-black text-white sm:text-sm">
              {rightText}
            </span>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">{children}</div>
      </div>
    </div>
  </div>
);

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  progress,
  localPlayerId,
  wallet,
  gachaResults,
  gachaBusy,
  gachaError,
  activeZone,
  wsConnected,
  onlinePlayers,
  onlineRooms,
  currentRoom,
  roomError,
  onlineMode,
  chatMessages,
  incomingTrade,
  tradeError,
  endlessMode,
  unreadMailCount,
  adminSession,
  candyBalance,
  grassBlockBalance,
  bgmEnabled,
  activeWeather,
  onCloseGachaResults,
  onRollGacha,
  onRollGemGacha,
  onToggleEquip,
  onSetEquippedUnits,
  onSelectMap,
  onToggleEndlessMode,
  onStartSoloBattle,
  onToggleMute,
  onToggleBgm,
  onResetCamera,
  onMoveCharacter,
  onUpdatePlayerName,
  onCreateRoom,
  onQuickMatch,
  onJoinRoom,
  onLeaveRoom,
  onStartOnlineMatch,
  onSendChat,
  onSendTradeInvite,
  onRespondTradeInvite,
  onOpenSpellShop,
  onOpenTradeHistory,
  onOpenUnitGemsManager,
  onOpenMailbox,
  onOpenLeaderboard,
  onOpenAdminPanel,
  onOpenChristmasModal,
  onOpenMinecraftModal,
  onTeleportZone,
  authAccount,
  onForceCloudSync,
  onExportBackup,
  onImportBackup,
  onSignOut,
}) => {
  const [activePanel, setActivePanel] = useState<LobbyPanel>('none');
  const [showUpdateLog, setShowUpdateLog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [roomNameInput, setRoomNameInput] = useState('');
  const [nameInput, setNameInput] = useState(progress.playerName);
  const [chatInput, setChatInput] = useState('');
  const [tradeTargetInput, setTradeTargetInput] = useState('');
  const [roomEndless, setRoomEndless] = useState(false);
  const [gachaCurrency, setGachaCurrency] = useState<'coins' | 'gems'>('coins');
  const [unitSearch, setUnitSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<UnitFilterMode>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!activeWeather) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeWeather]);

  const selectedMap = MAPS.find((m) => m.id === progress.selectedMapId) || MAPS[0];
  const isMinecraftSelected = selectedMap.id === 'minecraft_overworld';
  const isNightmareSelected =
    selectedMap.id === 'nightmare_realm' ||
    selectedMap.id === 'christmas_wonderland' ||
    isMinecraftSelected;

  const ownedUnitCount = useMemo(
    () => UNIT_LIST.filter((u) => (progress.ownedUnits[u.id] || 0) > 0).length,
    [progress.ownedUnits],
  );

  const filteredUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    return [...UNIT_LIST]
      .filter((u) => {
        const isOwned = (progress.ownedUnits[u.id] || 0) > 0;
        const isEquipped = progress.equippedUnits.includes(u.id);
        const rank = RARITY_META[u.rarity]?.rank ?? 1;

        if (unitFilter === 'owned' && !isOwned) return false;
        if (unitFilter === 'equipped' && !isEquipped) return false;
        if (unitFilter === 'mythic_plus' && rank < 5) return false;

        if (q) {
          const matchesName = u.name.toLowerCase().includes(q);
          const matchesRarity = RARITY_META[u.rarity].label.toLowerCase().includes(q);
          if (!matchesName && !matchesRarity) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const eqA = progress.equippedUnits.includes(a.id) ? 1 : 0;
        const eqB = progress.equippedUnits.includes(b.id) ? 1 : 0;
        if (eqA !== eqB) return eqB - eqA;

        const oa = (progress.ownedUnits[a.id] || 0) > 0 ? 1 : 0;
        const ob = (progress.ownedUnits[b.id] || 0) > 0 ? 1 : 0;
        if (oa !== ob) return ob - oa;

        const ra = RARITY_META[a.rarity]?.rank ?? 1;
        const rb = RARITY_META[b.rarity]?.rank ?? 1;
        if (ra !== rb) return rb - ra;

        return b.baseDamage - a.baseDamage;
      });
  }, [progress.ownedUnits, progress.equippedUnits, unitSearch, unitFilter]);

  const togglePanel = (panel: LobbyPanel) => {
    setShowSettings(false);
    setShowUpdateLog(false);
    setShowMapPicker(false);
    setActivePanel((prev) => (prev === panel ? 'none' : panel));
  };

  const handleUnequipAll = () => {
    if (onSetEquippedUnits) {
      onSetEquippedUnits([]);
      return;
    }
    for (const id of progress.equippedUnits) {
      onToggleEquip(id);
    }
  };

  const handleBestTeam = () => {
    const bestOwned = [...UNIT_LIST]
      .filter((u) => (progress.ownedUnits[u.id] || 0) > 0)
      .sort((a, b) => {
        const ra = RARITY_META[a.rarity]?.rank ?? 1;
        const rb = RARITY_META[b.rarity]?.rank ?? 1;
        if (ra !== rb) return rb - ra;
        const dpsA = a.baseDamage * Math.max(0.1, a.baseFireRate);
        const dpsB = b.baseDamage * Math.max(0.1, b.baseFireRate);
        return dpsB - dpsA;
      })
      .slice(0, MAX_EQUIP_SLOTS)
      .map((u) => u.id);

    if (onSetEquippedUnits) {
      onSetEquippedUnits(bestOwned);
    }
  };

  const cycleUnitFilter = () => {
    const order: UnitFilterMode[] = ['all', 'owned', 'equipped', 'mythic_plus'];
    const nextIdx = (order.indexOf(unitFilter) + 1) % order.length;
    setUnitFilter(order[nextIdx]);
  };

  const giftReady = unreadMailCount > 0 || !wallet.dailyCheckinClaimed;

  const panelTitle =
    activePanel === 'equip'
      ? 'Units'
      : activePanel === 'gacha'
        ? 'Summon'
        : activePanel === 'online'
          ? 'Co-op'
          : activePanel === 'trade'
            ? 'Trading'
            : 'Codes';

  const panelRightCounter =
    activePanel === 'equip'
      ? `Units:${ownedUnitCount}/${UNIT_LIST.length}`
      : activePanel === 'gacha'
        ? `${wallet.coins.toLocaleString('vi-VN')} Xu · ${wallet.gemsAvailable.toLocaleString('vi-VN')} Gems`
        : activePanel === 'online'
          ? `Online: ${onlinePlayers.length} · Phòng: ${onlineRooms.length}`
          : activePanel === 'trade'
            ? `ID: ${localPlayerId || '...'}`
            : `Chat (${onlinePlayers.length})`;

  return (
    <div className="pointer-events-none safe-pad fixed inset-0 z-10 overflow-hidden">
      {/* TOP BAR: Left Player Status + Weather Status + Top-Right Admin Access */}
      <div className="pointer-events-none relative z-25 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border-2 border-amber-400/75 bg-[#070a12]/90 px-2.5 py-1 shadow-[0_0_12px_rgba(245,158,11,0.3)] backdrop-blur-xs">
            <span className="max-w-[110px] truncate text-xs font-extrabold text-white sm:max-w-[160px]">
              {progress.playerName}
            </span>
            <span className="text-slate-600">·</span>
            <span
              className={`flex items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
                wsConnected ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span className="font-mono-num">{onlinePlayers.length}</span>
            </span>
            <span className="hidden text-slate-600 sm:inline">·</span>
            <span className="hidden font-mono-num text-[11px] font-bold text-amber-300 sm:inline whitespace-nowrap">
              Best W{progress.bestWave}
            </span>
          </div>

          {activeWeather && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-cyan-400/70 bg-slate-950/92 px-2.5 py-1 text-[10px] font-black text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.35)]">
              <CloudLightning className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span className="truncate max-w-[115px] sm:max-w-none">{activeWeather.def.name}</span>
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1 py-0.5 font-mono-num text-[9px] text-emerald-300">
                <Clock className="h-2.5 w-2.5" />
                {formatRemainingDuration(activeWeather.expiresAt, nowMs)}
              </span>
              {activeWeather.def.gachaLuckMultiplier > 1 && (
                <span className="rounded bg-amber-400/20 px-1 py-0.5 font-mono-num text-[9px] text-amber-300">
                  Luck x{activeWeather.def.gachaLuckMultiplier}
                </span>
              )}
              {(activeWeather.def.spawnsBossHp ?? 0) > 0 && (
                <span className="hidden items-center gap-0.5 rounded bg-rose-500/25 px-1 py-0.5 font-mono-num text-[9px] text-rose-200 sm:inline-flex">
                  <Skull className="h-2.5 w-2.5" /> Boss 50M
                </span>
              )}
            </div>
          )}
        </div>

        {adminSession && (
          <button
            type="button"
            onClick={() => {
              setActivePanel('none');
              setShowSettings(false);
              setShowUpdateLog(false);
              setShowMapPicker(false);
              onOpenAdminPanel();
            }}
            className="gui-tile-rose pointer-events-auto flex h-8 items-center gap-1.5 rounded-xl border-2 bg-[#070a12]/95 px-3 text-xs font-black text-rose-200 shadow-lg transition hover:scale-105 active:scale-95 whitespace-nowrap"
          >
            <Shield className="h-3.5 w-3.5 text-rose-400" />
            <span className="hud-stroke text-white">Admin</span>
          </button>
        )}
      </div>

      {/* LEFT 2-COLUMN NEON ICON DOCK */}
      <div className="pointer-events-auto absolute top-[40px] left-2 z-20 grid grid-cols-2 gap-1 sm:top-[48px] sm:left-3 sm:gap-1.5">
        <NeonDockTile
          label="Units"
          tileClass="gui-tile-amber"
          iconColorClass="text-amber-400"
          active={activePanel === 'equip'}
          onClick={() => togglePanel('equip')}
          icon={<Star className="h-4.5 w-4.5 fill-amber-400/30 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Store"
          tileClass="gui-tile-sky"
          iconColorClass="text-sky-400"
          onClick={onOpenUnitGemsManager}
          icon={<Gem className="h-4.5 w-4.5 fill-sky-400/30 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Items"
          tileClass="gui-tile-emerald"
          iconColorClass="text-emerald-400"
          onClick={onOpenSpellShop}
          icon={<Package className="h-4.5 w-4.5 fill-emerald-400/25 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Play"
          tileClass="gui-tile-orange"
          iconColorClass="text-orange-400"
          onClick={onStartSoloBattle}
          icon={<Swords className="h-4.5 w-4.5 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Areas"
          tileClass="gui-tile-purple"
          iconColorClass="text-fuchsia-400"
          active={showMapPicker}
          onClick={() => {
            setActivePanel('none');
            setShowSettings(false);
            setShowUpdateLog(false);
            setShowMapPicker((v) => !v);
          }}
          icon={<Compass className="h-4.5 w-4.5 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Summon"
          tileClass="gui-tile-sky"
          iconColorClass="text-cyan-300"
          active={activePanel === 'gacha'}
          onClick={() => togglePanel('gacha')}
          icon={<Sparkles className="h-4.5 w-4.5 fill-cyan-300/30 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Trade"
          tileClass="gui-tile-orange"
          iconColorClass="text-rose-400"
          active={activePanel === 'trade'}
          onClick={() => togglePanel('trade')}
          icon={<ArrowLeftRight className="h-4.5 w-4.5 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Online"
          tileClass="gui-tile-cyan"
          iconColorClass="text-teal-300"
          active={activePanel === 'online'}
          onClick={() => togglePanel('online')}
          icon={<Shield className="h-4.5 w-4.5 fill-teal-300/25 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
      </div>

      {/* RIGHT 1-COLUMN NEON ICON DOCK */}
      <div className="pointer-events-auto absolute top-[44px] right-2 z-20 flex flex-col gap-1 sm:top-[52px] sm:right-3 sm:gap-1.5">
        <NeonDockTile
          label="Codes"
          tileClass="gui-tile-cyan"
          iconColorClass="text-teal-300"
          active={activePanel === 'chat'}
          onClick={() => togglePanel('chat')}
          icon={<MessageSquare className="h-4.5 w-4.5 fill-teal-300/20 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Seasonal"
          tileClass="gui-tile-purple"
          iconColorClass="text-fuchsia-400"
          onClick={onOpenChristmasModal}
          icon={<Calendar className="h-4.5 w-4.5 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Goals"
          tileClass="gui-tile-amber"
          iconColorClass="text-amber-400"
          onClick={onOpenLeaderboard}
          icon={<Trophy className="h-4.5 w-4.5 fill-amber-400/25 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label={giftReady ? 'Mail!' : 'Mail'}
          tileClass="gui-tile-amber"
          iconColorClass="text-yellow-300"
          badgeCount={unreadMailCount}
          onClick={onOpenMailbox}
          icon={<Mail className="h-4.5 w-4.5 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
        <NeonDockTile
          label="Log"
          tileClass="gui-tile-sky"
          iconColorClass="text-sky-300"
          active={showUpdateLog}
          onClick={() => {
            setActivePanel('none');
            setShowSettings(false);
            setShowMapPicker(false);
            setShowUpdateLog((v) => !v);
          }}
          icon={<BookOpen className="h-4.5 w-4.5 md:h-6 md:w-6 lg:h-7 lg:w-7" />}
        />
      </div>

      {/* CENTER FLOATING MODAL (Units / Summon / Co-op / Trading / Codes) */}
      {activePanel !== 'none' && (
        <SkewedGuiModal
          title={panelTitle}
          rightText={panelRightCounter}
          onClose={() => setActivePanel('none')}
        >
          {/* UNITS TAB (Matches Reference Screenshot) */}
          {activePanel === 'equip' && (
            <div className="space-y-2.5">
              {/* Top Action Toolbar */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleUnequipAll}
                  className="hud-stroke rounded-lg border-2 border-slate-950 bg-gradient-to-b from-rose-500 to-red-600 px-2.5 py-1 text-[11px] font-black text-white shadow transition hover:brightness-110 active:scale-95 sm:px-3 sm:text-xs whitespace-nowrap"
                >
                  Unequip All
                </button>
                <button
                  type="button"
                  onClick={handleBestTeam}
                  className="hud-stroke rounded-lg border-2 border-slate-950 bg-gradient-to-b from-lime-400 to-emerald-600 px-2.5 py-1 text-[11px] font-black text-white shadow transition hover:brightness-110 active:scale-95 sm:px-3 sm:text-xs whitespace-nowrap"
                >
                  Teams
                </button>
                <button
                  type="button"
                  onClick={cycleUnitFilter}
                  className="hud-stroke flex items-center gap-1 rounded-lg border-2 border-slate-950 bg-gradient-to-b from-purple-500 to-fuchsia-700 px-2.5 py-1 text-[11px] font-black text-white shadow transition hover:brightness-110 active:scale-95 sm:px-3 sm:text-xs whitespace-nowrap"
                >
                  <Filter className="h-3 w-3" />
                  {UNIT_FILTER_LABELS[unitFilter]}
                </button>

                <div className="relative flex min-w-[130px] flex-1 items-center">
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={unitSearch}
                    onChange={(e) => setUnitSearch(e.target.value)}
                    placeholder="Search Unit..."
                    className="w-full rounded-lg border border-slate-500/75 bg-[#0e131e] py-1 pr-2.5 pl-8 text-xs font-semibold text-white placeholder-slate-400 outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActivePanel('none');
                    onOpenUnitGemsManager();
                  }}
                  className="flex items-center gap-1 rounded-lg border border-fuchsia-400/70 bg-fuchsia-950/60 px-2.5 py-1 text-[11px] font-black text-fuchsia-200 hover:bg-fuchsia-900/70 whitespace-nowrap"
                >
                  <Layers className="h-3 w-3" /> Kho Gems
                </button>
              </div>

              {/* Compact Equipped Team Strip (5 Slots) */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0b0f18] p-1.5">
                <span className="px-1 font-mono-num text-[10px] font-extrabold text-amber-300">
                  Đội ({progress.equippedUnits.length}/{MAX_EQUIP_SLOTS}):
                </span>
                {Array.from({ length: MAX_EQUIP_SLOTS }).map((_, idx) => {
                  const uid = progress.equippedUnits[idx];
                  const def = uid ? UNITS[uid] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!def}
                      onClick={() => def && onToggleEquip(def.id)}
                      className={`flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-left transition ${
                        def
                          ? 'border-amber-400/70 bg-[#121826] hover:border-rose-400'
                          : 'border-dashed border-slate-700 bg-[#090d16] text-slate-500'
                      }`}
                    >
                      {def ? (
                        <>
                          <UnitPortrait unitId={def.id} size={20} />
                          <span className="max-w-[78px] truncate text-[10px] font-bold text-white">
                            {def.name}
                          </span>
                          <X className="h-3 w-3 text-slate-400" />
                        </>
                      ) : (
                        <span className="px-1.5 py-0.5 text-[10px]">Ô {idx + 1}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 5-Column Neon Halftone Unit Card Grid */}
              {filteredUnits.length === 0 ? (
                <div className="py-8 text-center text-xs font-bold text-slate-400">
                  Không tìm thấy Unit phù hợp.
                </div>
              ) : (
                <div className="grid max-h-[48dvh] grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-4 md:grid-cols-5">
                  {filteredUnits.map((u) => {
                    const isOwned = (progress.ownedUnits[u.id] || 0) > 0;
                    const isEquipped = progress.equippedUnits.includes(u.id);
                    const meta = RARITY_META[u.rarity];
                    const isError = u.rarity === 'error';
                    const rainbow = isRainbowRarity(u.rarity);
                    const hasGradFrame = isError || rainbow;
                    const cardInner = (
                      <div
                        className={`gui-halftone relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[9px] p-1.5 text-left ${
                          hasGradFrame ? '' : `border-2 ${getRarityCardClass(u.rarity)}`
                        } ${!isOwned ? 'opacity-40 grayscale-[55%]' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className={`truncate text-[8px] font-black uppercase ${meta.textClass}`}>
                            {meta.label}
                          </span>
                        </div>

                        <div className="my-0.5 flex items-center justify-center">
                          <UnitPortrait unitId={u.id} size={42} />
                        </div>

                        <div className="min-w-0">
                          <div className="hud-stroke font-mono-num text-[10px] leading-tight font-black text-amber-300">
                            {u.deployCost.toLocaleString('en-US')}
                            <span className="ml-1 text-[8px] text-slate-300">
                              · {formatCompactDamage(u.baseDamage)}
                            </span>
                          </div>
                          <div className="hud-stroke truncate text-[11px] leading-tight font-black text-white">
                            {u.name}
                          </div>
                        </div>
                      </div>
                    );

                    return (
                      <button
                        key={u.id}
                        type="button"
                        disabled={!isOwned}
                        onClick={() => isOwned && onToggleEquip(u.id)}
                        className="group relative h-[106px] overflow-visible rounded-[11px] transition-transform hover:scale-[1.03] active:scale-95 disabled:cursor-not-allowed sm:h-[114px]"
                      >
                        {hasGradFrame ? (
                          <div
                            className={`${isError ? 'gui-card-error' : 'gui-card-rainbow'} h-full w-full rounded-[11px] p-[2.5px] ${
                              !isOwned ? 'opacity-45 grayscale-[55%]' : ''
                            }`}
                          >
                            {cardInner}
                          </div>
                        ) : (
                          cardInner
                        )}

                        {isEquipped && (
                          <span className="absolute -top-1.5 -right-1 z-10 flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-950 bg-lime-400 text-slate-950 shadow">
                            <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUMMON / GACHA TAB */}
          {activePanel === 'gacha' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGachaCurrency('coins')}
                    className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-1 text-[11px] font-black transition ${
                      gachaCurrency === 'coins'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-[#0d121d] text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5 text-amber-400" />
                    Random Xu
                  </button>
                  <button
                    type="button"
                    onClick={() => setGachaCurrency('gems')}
                    className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-1 text-[11px] font-black transition ${
                      gachaCurrency === 'gems'
                        ? 'border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100'
                        : 'border-slate-700 bg-[#0d121d] text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Gem className="h-3.5 w-3.5 text-fuchsia-300" />
                    Random Gems · Divine 0.1%
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActivePanel('none');
                    onOpenSpellShop();
                  }}
                  className="flex items-center gap-1 rounded-lg border border-pink-400/60 bg-pink-500/20 px-2.5 py-1 text-[11px] font-black text-pink-200 hover:bg-pink-500/30"
                >
                  <Wand2 className="h-3.5 w-3.5" /> Shop Spell
                </button>
              </div>

              {activeWeather && activeWeather.def.gachaLuckMultiplier > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/60 bg-cyan-950/45 px-2.5 py-1.5 text-[11px] font-black text-cyan-100">
                  <span className="flex items-center gap-1.5">
                    <CloudLightning className="h-3.5 w-3.5 text-cyan-300" />
                    Thời tiết {activeWeather.def.name}: Tỉ lệ may mắn hiện tại x{activeWeather.def.gachaLuckMultiplier}
                  </span>
                  <span className="font-mono-num text-[10px] text-emerald-300">
                    Còn lại: {formatRemainingDuration(activeWeather.expiresAt, nowMs)}
                  </span>
                </div>
              )}

              {gachaCurrency === 'coins' ? (
                <div className="grid gap-2.5 md:grid-cols-12">
                  <div className="gui-halftone flex flex-col justify-between rounded-xl border border-amber-500/40 p-2.5 md:col-span-5">
                    <div>
                      <p className="text-[11px] text-slate-300">
                        Quay ngẫu nhiên bằng Xu để nhận Unit mới vào Kho!
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
                        <div className="rounded bg-slate-950 px-1.5 py-1 text-sky-300">Thường: 50%</div>
                        <div className="rounded bg-slate-950 px-1.5 py-1 text-purple-300">Hiếm: 30%</div>
                        <div className="rounded bg-slate-950 px-1.5 py-1 text-amber-300">Sử Thi: 15%</div>
                        <div className="rounded bg-slate-950 px-1.5 py-1 text-rose-300">Thần Thoại: 5%</div>
                        <div className="col-span-2 rounded border border-yellow-400/50 bg-yellow-500/10 px-1.5 py-1 text-center font-bold text-yellow-300">
                          Secret (Sở Hiên Viên): 0.25%
                        </div>
                        <div className="col-span-2 rounded border border-sky-300/70 bg-gradient-to-r from-sky-500/20 via-amber-400/15 to-emerald-400/20 px-1.5 py-1 text-center font-black text-sky-200">
                          Divine (Trường Sinh Điếu Đế / Long Điếu Thiên): 0.08%
                        </div>
                        <div className="col-span-2 rounded border border-amber-300/90 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-cyan-500/20 px-1.5 py-1 text-center font-black text-amber-200">
                          Super Divine (Sở Tân · Max LV 500): 0.02%
                        </div>
                      </div>
                      {gachaError && (
                        <div className="mt-2 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-200">
                          {gachaError}
                        </div>
                      )}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRollGacha(1)}
                        disabled={gachaBusy || wallet.coins < GACHA_COST_SINGLE}
                        className="flex flex-1 flex-col items-center rounded-xl border border-sky-400/60 bg-sky-500/15 py-1.5 hover:bg-sky-500/25 disabled:opacity-40"
                      >
                        <span className="text-xs font-extrabold text-white">Quay x1</span>
                        <span className="font-mono-num text-[10px] font-bold text-amber-300">
                          {GACHA_COST_SINGLE} Xu
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRollGacha(5)}
                        disabled={gachaBusy || wallet.coins < GACHA_COST_MULTI}
                        className="flex flex-1 flex-col items-center rounded-xl border border-amber-400 bg-amber-500 py-1.5 text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                      >
                        <span className="text-xs font-black">Quay x5</span>
                        <span className="font-mono-num text-[10px] font-extrabold">
                          {GACHA_COST_MULTI} Xu
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:col-span-7">
                    {UNIT_LIST.filter((u) => u.status === 'available' && !u.isGemRandomOnly).map((u) => {
                      const meta = RARITY_META[u.rarity];
                      const owned = progress.ownedUnits[u.id] > 0;
                      return (
                        <div
                          key={u.id}
                          className={`gui-halftone flex items-center gap-2 rounded-xl border-2 p-1.5 ${getRarityCardClass(u.rarity)}`}
                        >
                          <UnitPortrait unitId={u.id} size={30} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                                {meta.label} · {u.metaTier}
                              </span>
                              {owned && <Check className="h-3 w-3 text-emerald-400" />}
                            </div>
                            <div className="truncate text-[11px] font-bold text-white">{u.name}</div>
                            <div className="font-mono-num text-[9px] text-slate-300">
                              DMG {formatCompactDamage(u.baseDamage)} · ${u.deployCost}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid gap-2.5 md:grid-cols-12">
                  <div className="gui-halftone flex flex-col justify-between rounded-xl border border-fuchsia-500/40 p-2.5 md:col-span-5">
                    <div>
                      <p className="text-[11px] text-slate-300">
                        Dùng <strong className="text-cyan-300">Gems</strong> để Random Unit đặc biệt! Cơ hội nhận{' '}
                        <strong className="text-fuchsia-300">Glitch Converter</strong>,{' '}
                        <strong className="text-cyan-300">Người Quạt Khổng Lồ</strong> &{' '}
                        <strong className="text-fuchsia-300">Dj Tv Man</strong> (0,1%).
                      </p>
                      <div className="mt-2 space-y-1 text-[10px]">
                        <div className="rounded border border-fuchsia-400/75 bg-gradient-to-r from-fuchsia-950/60 to-cyan-950/50 px-2 py-1 font-black text-fuchsia-200">
                          Glitch Converter (Divine): 0.1% · 5M DPS · Aura +50% ST/-25% CD
                        </div>
                        <div className="rounded border border-cyan-400/70 bg-cyan-500/15 px-2 py-1 font-black text-cyan-200">
                          Người Quạt Khổng Lồ (Divine): 0.1% · 35M ST · 2 Skill Lốc Xoáy
                        </div>
                        <div className="rounded border border-fuchsia-400/70 bg-fuchsia-500/20 px-2 py-1 font-black text-fuchsia-200">
                          Dj Tv Man (Booster · 5 Cấp): 0.1% · Buff CD 3–15% & ST 4–20%
                        </div>
                      </div>
                      {gachaError && (
                        <div className="mt-2 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-200">
                          {gachaError}
                        </div>
                      )}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRollGemGacha(1)}
                        disabled={gachaBusy || wallet.gemsAvailable < GEM_GACHA_COST_SINGLE}
                        className="flex flex-1 flex-col items-center rounded-xl border border-cyan-400/60 bg-cyan-500/15 py-1.5 hover:bg-cyan-500/25 disabled:opacity-40"
                      >
                        <span className="text-xs font-extrabold text-white">Quay x1</span>
                        <span className="font-mono-num text-[10px] font-bold text-cyan-300">
                          {GEM_GACHA_COST_SINGLE} Gems
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRollGemGacha(5)}
                        disabled={gachaBusy || wallet.gemsAvailable < GEM_GACHA_COST_MULTI}
                        className="flex flex-1 flex-col items-center rounded-xl border border-fuchsia-400 bg-fuchsia-500 py-1.5 text-slate-950 hover:bg-fuchsia-400 disabled:opacity-40"
                      >
                        <span className="text-xs font-black">Quay x5</span>
                        <span className="font-mono-num text-[10px] font-extrabold">
                          {GEM_GACHA_COST_MULTI} Gems
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:col-span-7">
                    {GEM_GACHA_POOL.map((entry) => {
                      const u = UNITS[entry.unitId];
                      const meta = RARITY_META[u.rarity];
                      const owned = progress.ownedUnits[u.id] > 0;
                      const pct = ((entry.weight / 1000) * 100).toFixed(entry.weight < 10 ? 1 : 0);
                      return (
                        <div
                          key={u.id}
                          className={`gui-halftone flex items-center gap-2 rounded-xl border-2 p-1.5 ${
                            u.id === 'glitch_converter'
                              ? 'gui-card-purple'
                              : u.id === 'titan_fanman'
                                ? 'gui-card-sky'
                                : u.id === 'dj_tv_man'
                                  ? 'gui-card-purple'
                                  : getRarityCardClass(u.rarity)
                          }`}
                        >
                          <UnitPortrait unitId={u.id} size={30} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                                {pct}% · {u.unitClass}
                              </span>
                              {owned && <Check className="h-3 w-3 text-emerald-400" />}
                            </div>
                            <div className="truncate text-[11px] font-bold text-white">{u.name}</div>
                            <div className="font-mono-num text-[9px] text-slate-300">
                              {u.isBooster ? 'Buff 3-15% CD · 4-20% ST' : `DMG ${formatCompactDamage(u.baseDamage)}`} · ${u.deployCost}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ONLINE CO-OP TAB */}
          {activePanel === 'online' && (
            <div className="space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-950/75 px-3 py-1.5 text-[11px]">
                <span className="font-bold text-slate-200">
                  Multiplayer sẵn sàng (Tối đa 4 người · Real-time)
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
                    onlineMode === 'firebase' || onlineMode === 'ws' || wsConnected
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {onlineMode === 'firebase' || onlineMode === 'ws' || wsConnected
                    ? 'Online Sẵn'
                    : 'Đang kết nối...'}
                </span>
              </div>

              {!currentRoom && onQuickMatch && (
                <button
                  type="button"
                  onClick={() => onQuickMatch(progress.selectedMapId, roomEndless)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/60 bg-gradient-to-r from-sky-500 via-cyan-500 to-emerald-500 py-2 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Sparkles className="h-4 w-4" />
                  Chơi Nhanh (Tự ghép phòng hoặc Tạo mới)
                </button>
              )}

              {roomError && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300">
                  {roomError}
                </div>
              )}

              {currentRoom ? (
                <div className="gui-halftone rounded-xl border border-emerald-500/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div>
                      <div className="text-sm font-black text-white">{currentRoom.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-emerald-300">
                        <span>
                          Mã phòng: <strong className="font-mono-num text-amber-300">{currentRoom.code}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!navigator.clipboard) return;
                            void navigator.clipboard.writeText(currentRoom.code).then(() => {
                              setCopiedCode(true);
                              window.setTimeout(() => setCopiedCode(false), 1800);
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-200 hover:bg-amber-400/30"
                        >
                          <Copy className="h-2.5 w-2.5" />
                          {copiedCode ? 'Đã chép' : 'Chép mã'}
                        </button>
                        <span>· {MAPS.find((m) => m.id === currentRoom.mapId)?.name}</span>
                        {currentRoom.endlessMode && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                            ENDLESS
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Rời Phòng
                    </button>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {currentRoom.players.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5"
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                        <span className="truncate text-[11px] font-bold text-white">
                          {p.name}
                          {p.id === currentRoom.hostId ? ' (Chủ)' : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-300">
                      {localPlayerId && currentRoom.hostId !== localPlayerId
                        ? 'Đang chờ chủ phòng bắt đầu trận...'
                        : 'Gửi mã phòng cho bạn bè để vào cùng!'}
                    </span>
                    <button
                      type="button"
                      disabled={Boolean(localPlayerId && currentRoom.hostId !== localPlayerId)}
                      onClick={onStartOnlineMatch}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Bắt Đầu Trận Co-op
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2.5 md:grid-cols-2">
                  <div className="gui-halftone space-y-2 rounded-xl border border-slate-700 p-2.5">
                    <div className="font-extrabold text-sky-300">Tạo Phòng Mới</div>
                    <input
                      type="text"
                      placeholder="Tên phòng (tùy chọn)..."
                      value={roomNameInput}
                      maxLength={24}
                      onChange={(e) => setRoomNameInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                    />
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-[11px]">
                      <span className="font-bold text-amber-300">Chế độ Endless Vô Tận</span>
                      <input
                        type="checkbox"
                        checked={roomEndless}
                        onChange={(e) => setRoomEndless(e.target.checked)}
                        className="accent-amber-400"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => onCreateRoom(roomNameInput, progress.selectedMapId, roomEndless)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-400"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tạo Phòng ({selectedMap.name})
                    </button>

                    <div className="flex gap-1.5 border-t border-slate-800 pt-1">
                      <input
                        type="text"
                        placeholder="Nhập mã phòng (VD: AB12)"
                        value={joinCode}
                        maxLength={6}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono-num text-xs text-white uppercase outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        onClick={() => joinCode && onJoinRoom(joinCode)}
                        className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-black text-slate-950"
                      >
                        Vào
                      </button>
                    </div>
                  </div>

                  <div className="gui-halftone rounded-xl border border-slate-700 p-2.5">
                    <div className="mb-1.5 font-extrabold text-amber-300">
                      Phòng Đang Mở ({onlineRooms.length})
                    </div>
                    {onlineRooms.length === 0 ? (
                      <div className="py-5 text-center text-[11px] text-slate-400">
                        Chưa có phòng nào đang mở. Hãy tạo phòng mới để chơi cùng bạn bè!
                      </div>
                    ) : (
                      <div className="max-h-32 space-y-1.5 overflow-y-auto">
                        {onlineRooms.map((r) => (
                          <div
                            key={r.code}
                            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[11px] font-bold text-white">{r.name}</div>
                              <div className="text-[10px] text-slate-400">
                                Mã: <span className="font-mono-num text-amber-300">{r.code}</span> · {r.players.length}/{r.maxPlayers}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={r.players.length >= r.maxPlayers}
                              onClick={() => onJoinRoom(r.code)}
                              className="rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-black text-slate-950 disabled:opacity-40"
                            >
                              Vào
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TRADING TAB */}
          {activePanel === 'trade' && (
            <div className="space-y-2.5 text-xs">
              <div className="gui-halftone flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 p-2.5">
                <div>
                  <div className="font-bold text-slate-300">
                    ID của bạn: <strong className="font-mono-num text-cyan-300">{localPlayerId || '...'}</strong> ·{' '}
                    <strong className="text-white">{progress.playerName}</strong>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Kiếm +120 Gems mỗi lần thắng Map Tử Địa để Trade hoặc nâng cấp!
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenTradeHistory}
                  className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-extrabold text-sky-200 hover:bg-sky-500/25"
                >
                  <History className="h-3.5 w-3.5" /> Lịch Sử Trade
                </button>
              </div>

              {tradeError && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200">
                  {tradeError}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (tradeTargetInput.trim()) onSendTradeInvite(tradeTargetInput.trim());
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={tradeTargetInput}
                  onChange={(e) => setTradeTargetInput(e.target.value)}
                  placeholder="Nhập ID (VD: p_2) hoặc tên người chơi..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-black text-slate-950 hover:bg-cyan-400"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Mời Trade
                </button>
              </form>

              <div className="gui-halftone rounded-xl border border-slate-700 p-2.5">
                <div className="mb-1.5 font-extrabold text-emerald-300">
                  Người chơi đang Online ({onlinePlayers.filter((p) => p.id !== localPlayerId).length})
                </div>
                {onlinePlayers.filter((p) => p.id !== localPlayerId).length === 0 ? (
                  <div className="py-4 text-center text-[11px] text-slate-400">
                    Chưa có người chơi khác online trong sảnh.
                  </div>
                ) : (
                  <div className="grid max-h-32 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {onlinePlayers
                      .filter((p) => p.id !== localPlayerId)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                            <div className="min-w-0">
                              <div className="truncate text-[11px] font-bold text-white">{p.name}</div>
                              <div className="font-mono-num text-[9px] text-slate-400">ID: {p.id}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSendTradeInvite(p.id)}
                            className="rounded-lg bg-cyan-500 px-2.5 py-1 text-[10px] font-black text-slate-950 hover:bg-cyan-400"
                          >
                            Mời Trade
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CODE & CHAT TAB */}
          {activePanel === 'chat' && (
            <div className="space-y-2 text-xs">
              <div className="gui-halftone max-h-40 space-y-1 overflow-y-auto rounded-xl border border-slate-700 p-2.5">
                {chatMessages.length === 0 ? (
                  <div className="py-3 text-center text-slate-500">Chưa có tin nhắn nào...</div>
                ) : (
                  chatMessages.map((m) => (
                    <div key={m.id} className="leading-snug">
                      <span className="font-bold" style={{ color: m.senderColor }}>
                        {m.senderName}:{' '}
                      </span>
                      <span className="text-slate-200">{m.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (chatInput.trim()) {
                    onSendChat(chatInput);
                    setChatInput('');
                  }
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={chatInput}
                  maxLength={140}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập tin nhắn hoặc mã /code bí mật..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-black text-slate-950"
                >
                  <Send className="h-3.5 w-3.5" /> Gửi
                </button>
              </form>
            </div>
          )}
        </SkewedGuiModal>
      )}

      {/* BOTTOM REGION: Bottom-Left Settings + Joystick | Bottom-Center Currencies + 5 Unit Slots + Play */}
      <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex items-end justify-between gap-2 sm:inset-x-3 sm:bottom-3">
        {/* Bottom-Left: Settings Gear Button (like reference) + Lobby Joystick */}
        <div className="pointer-events-auto flex shrink-0 items-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setActivePanel('none');
              setShowUpdateLog(false);
              setShowMapPicker(false);
              setShowSettings((v) => !v);
            }}
            title="Cài Đặt"
            aria-label="Cài Đặt"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 bg-[#070a12]/95 shadow-lg transition hover:scale-105 active:scale-95 sm:h-10 sm:w-10 ${
              showSettings ? 'border-sky-400 text-sky-300' : 'border-slate-500/80 text-white'
            }`}
          >
            <Settings className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </button>

          <CharacterPad onMove={onMoveCharacter} showSkill={false} variant="lobby" />
        </div>

        {/* Bottom-Center Stack */}
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-col items-center gap-1.5">
          {currentRoom && activePanel !== 'online' && (
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/70 bg-[#070a12]/95 px-3 py-0.5 text-[11px] font-bold text-emerald-200 shadow-xl sm:text-xs">
              <span>
                Phòng <strong className="font-mono-num text-white">{currentRoom.code}</strong> ({currentRoom.players.length}/{currentRoom.maxPlayers})
              </span>
              <button
                type="button"
                onClick={() => setActivePanel('online')}
                className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-slate-950"
              >
                Mở Phòng
              </button>
            </div>
          )}

          {incomingTrade && incomingTrade.status === 'PENDING' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-cyan-400 bg-[#070a12]/95 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xl sm:text-xs">
              <ArrowLeftRight className="h-3.5 w-3.5 text-cyan-400" />
              <span>
                <strong className="text-emerald-300">{incomingTrade.sideA.playerName}</strong> mời Giao Dịch!
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onRespondTradeInvite(incomingTrade.id, true)}
                  className="rounded-lg bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-slate-950 hover:bg-emerald-400"
                >
                  Chấp Nhận
                </button>
                <button
                  type="button"
                  onClick={() => onRespondTradeInvite(incomingTrade.id, false)}
                  className="rounded-lg border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200 hover:bg-rose-500/30"
                >
                  Từ Chối
                </button>
              </div>
            </div>
          )}

          {/* Row 1: Compact Glossy Dark Currency Bar (Coins, Gems, Candy) */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <div className="gui-tile-amber flex h-6 items-center gap-1.5 rounded-lg border-2 bg-[#070a12]/95 px-2.5 shadow lg:h-7">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span className="hud-stroke font-mono-num text-[11px] font-black text-amber-300 lg:text-xs">
                {wallet.coins.toLocaleString('vi-VN')}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenUnitGemsManager}
              title="Mở Kho Unit & Ví Gems"
              className="gui-tile-sky flex h-6 items-center gap-1.5 rounded-lg border-2 bg-[#070a12]/95 px-2.5 shadow transition hover:scale-105 lg:h-7"
            >
              <Gem className="h-3.5 w-3.5 text-cyan-300" />
              <span className="hud-stroke font-mono-num text-[11px] font-black text-cyan-200 lg:text-xs">
                {wallet.gemsAvailable.toLocaleString('vi-VN')}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenChristmasModal}
              title="Mở Sự Kiện Nightmare (Mảnh Ác Mộng)"
              className="gui-tile-rose flex h-6 items-center gap-1.5 rounded-lg border-2 bg-[#070a12]/95 px-2.5 shadow transition hover:scale-105 lg:h-7"
            >
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              <span className="hud-stroke font-mono-num text-[11px] font-black text-rose-200 lg:text-xs">
                {candyBalance.toLocaleString('vi-VN')}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenMinecraftModal}
              title="Mở Sự Kiện Minecraft (Grass Block)"
              className="flex h-6 items-center gap-1.5 rounded-lg border-2 border-emerald-400/80 bg-[#07180a]/95 px-2.5 shadow transition hover:scale-105 lg:h-7"
            >
              <img
                src={MINECRAFT_GRASS_ICON_PATH}
                alt="Grass Block"
                className="h-3.5 w-3.5 object-contain"
              />
              <span className="hud-stroke font-mono-num text-[11px] font-black text-emerald-200 lg:text-xs">
                {grassBlockBalance.toLocaleString('vi-VN')}
              </span>
            </button>
          </div>

          {/* Map Picker Popover */}
          {showMapPicker && (
            <div className="gui-panel-frame flex flex-wrap items-center justify-center gap-1.5 rounded-xl p-2">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectMap(m.id);
                    setShowMapPicker(false);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-black transition ${
                    progress.selectedMapId === m.id
                      ? m.id === 'hell_abyss'
                        ? 'bg-rose-500 text-white'
                        : m.id === 'nightmare_realm'
                          ? 'bg-gradient-to-r from-rose-600 via-fuchsia-600 to-purple-600 text-white'
                          : m.id === 'minecraft_overworld'
                            ? 'bg-gradient-to-r from-emerald-500 to-lime-500 text-slate-950'
                            : 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {m.id === 'hell_abyss'
                    ? 'Tử Địa (+120G)'
                    : m.id === 'nightmare_realm'
                      ? 'Cõi Ác Mộng (50W · +500 Mảnh)'
                      : m.id === 'minecraft_overworld'
                        ? 'Minecraft (20W · +300 Grass)'
                        : m.name}
                </button>
              ))}
              <button
                type="button"
                disabled={isNightmareSelected}
                onClick={onToggleEndlessMode}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-black ${
                  isNightmareSelected
                    ? isMinecraftSelected
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                    : endlessMode
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {isNightmareSelected ? (
                  isMinecraftSelected ? (
                    <img src={MINECRAFT_GRASS_ICON_PATH} alt="" className="h-3.5 w-3.5 object-contain" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-rose-300" />
                  )
                ) : (
                  <InfinityIcon className="h-3.5 w-3.5 text-amber-400" />
                )}
                {isMinecraftSelected
                  ? '20W Boss'
                  : isNightmareSelected
                    ? '50W Boss'
                    : endlessMode
                      ? 'Endless ∞'
                      : '10 Wave'}
              </button>
            </div>
          )}

          {/* Row 2: 5 Neon-Framed Unit Loadout Slots + Map + Play Launch */}
          <div className="flex max-w-full items-center gap-1 overflow-x-auto pb-0.5 sm:gap-1.5">
            {Array.from({ length: MAX_EQUIP_SLOTS }).map((_, idx) => {
              const uid = progress.equippedUnits[idx];
              const def = uid ? UNITS[uid] : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => togglePanel('equip')}
                  title={def ? `${def.name} ($${def.deployCost}) — Bấm để đổi đội` : `Ô trống ${idx + 1} — Bấm để chọn Unit`}
                  className={`gui-halftone relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition-transform hover:scale-105 active:scale-95 lg:h-12 lg:w-12 ${
                    def
                      ? getRarityCardClass(def.rarity)
                      : 'border-slate-700/80 opacity-80 hover:border-slate-500'
                  }`}
                >
                  {def && uid ? (
                    <>
                      <UnitPortrait unitId={uid} size={32} />
                      <span className="hud-stroke absolute -bottom-1 left-0.5 font-mono-num text-[9px] font-black text-amber-300 lg:text-[10px]">
                        ${def.deployCost}
                      </span>
                    </>
                  ) : null}
                </button>
              );
            })}

            <div className="ml-0.5 flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setShowMapPicker((v) => !v)}
                title="Chọn bản đồ & chế độ"
                className="gui-tile-purple flex h-9 items-center gap-1 rounded-xl border-2 bg-[#070a12]/95 px-2 text-[10px] font-extrabold text-slate-100 shadow-lg hover:bg-slate-800 lg:h-11 lg:px-3 lg:text-xs whitespace-nowrap"
              >
                <MapPin className="h-3.5 w-3.5 text-fuchsia-400" />
                <span className="hidden lg:inline">
                  {isNightmareSelected ? 'Ác Mộng' : selectedMap.id === 'hell_abyss' ? 'Tử Địa' : 'Thành Phố'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActivePanel('online')}
                title="Chơi Online · Tạo phòng / Vào phòng"
                className="hud-stroke flex h-9 items-center gap-1 rounded-xl border-2 border-cyan-300/80 bg-gradient-to-b from-sky-500 to-indigo-700 px-2.5 text-[10px] font-black text-white shadow-[0_0_12px_rgba(56,189,248,0.4)] transition-transform hover:scale-105 active:scale-95 lg:h-11 lg:px-3.5 lg:text-xs whitespace-nowrap"
              >
                <Wifi className="h-3.5 w-3.5" />
                <span>ONLINE</span>
              </button>

              <button
                type="button"
                onClick={onStartSoloBattle}
                disabled={progress.equippedUnits.length === 0}
                className={`hud-stroke flex h-9 items-center gap-1 rounded-xl border-2 border-slate-950 px-3 text-[11px] font-black text-white shadow-[0_0_14px_rgba(244,63,94,0.45)] transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 lg:h-11 lg:px-4 lg:text-sm whitespace-nowrap ${
                  isNightmareSelected
                    ? 'bg-gradient-to-b from-rose-500 to-purple-700'
                    : 'bg-gradient-to-b from-lime-400 to-emerald-600'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isNightmareSelected ? 'ÁC MỘNG 50W' : 'VÀO TRẬN'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Balance Spacer on large screens so bottom bar stays centered */}
        <div className="hidden lg:block lg:w-[96px] lg:shrink-0" />
      </div>

      {/* UPDATE LOG MODAL */}
      {showUpdateLog && (
        <SkewedGuiModal
          title="Update Log"
          maxWidthClass="w-[min(90vw,540px)]"
          onClose={() => setShowUpdateLog(false)}
        >
          <div className="space-y-2">
            {UPDATE_LOGS.map((item) => (
              <div key={item.title} className={`rounded-xl border p-2.5 ${item.accent}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">{item.title}</span>
                  <span className="text-[10px] font-extrabold uppercase opacity-90">{item.badge}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-200">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
            <button
              type="button"
              onClick={() => {
                setShowUpdateLog(false);
                onOpenLeaderboard();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-200 hover:bg-amber-500/25"
            >
              <Trophy className="h-3.5 w-3.5" /> Bảng Xếp Hạng
            </button>
            <button
              type="button"
              onClick={() => setShowUpdateLog(false)}
              className="rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-300"
            >
              Đóng
            </button>
          </div>
        </SkewedGuiModal>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <SkewedGuiModal
          title="Settings"
          maxWidthClass="w-[min(90vw,460px)]"
          onClose={() => setShowSettings(false)}
        >
          <div className="space-y-3 text-xs">
            <div className="gui-halftone rounded-xl border border-slate-700 p-2.5">
              <label className="block text-[11px] font-bold text-slate-300">Tên hiển thị</label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="text"
                  value={nameInput}
                  maxLength={18}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => onUpdatePlayerName(nameInput)}
                  className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-sky-400"
                >
                  Lưu
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 font-bold ${
                  !progress.muted
                    ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                }`}
              >
                {progress.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>{progress.muted ? 'Đang tắt' : 'Âm thanh'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleBgm}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 font-bold ${
                  bgmEnabled && !progress.muted
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                <Music className="h-4 w-4" />
                <span>Nhạc Sảnh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetCamera();
                  setShowSettings(false);
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-2.5 font-bold text-slate-200 hover:bg-slate-800"
              >
                <Focus className="h-4 w-4 text-sky-400" />
                <span>Camera</span>
              </button>
            </div>

            {authAccount && (
              <AccountSyncBackupCard
                authAccount={authAccount}
                onForceCloudSync={onForceCloudSync}
                onExportBackup={onExportBackup}
                onImportBackup={onImportBackup}
                onSignOut={() => {
                  setShowSettings(false);
                  onSignOut?.();
                }}
              />
            )}

            <div className="gui-halftone rounded-xl border border-slate-700 p-2.5">
              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-slate-300">
                <Navigation className="h-3.5 w-3.5 text-sky-400" /> Di chuyển nhanh tới khu vực
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TELEPORT_ZONES.map((z) => {
                  const isHere = z.id === 'center' ? activeZone === null : activeZone === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        onTeleportZone(z.id);
                        setShowSettings(false);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        isHere
                          ? z.activeClass
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </SkewedGuiModal>
      )}

      {/* GACHA SUMMON RESULT MODAL */}
      {gachaResults && (
        <SkewedGuiModal
          title="Summon Results"
          rightText={`Nhận ${gachaResults.length} Unit`}
          maxWidthClass="w-[min(90vw,580px)]"
          onClose={onCloseGachaResults}
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {gachaResults.map((res, i) => {
              const def = UNITS[res.unitId];
              const meta = RARITY_META[def.rarity];
              return (
                <div
                  key={i}
                  className={`gui-halftone flex items-center gap-2.5 rounded-xl border-2 p-2.5 ${getRarityCardClass(def.rarity)}`}
                >
                  <UnitPortrait unitId={res.unitId} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                        {meta.label}
                      </span>
                      {res.isNew ? (
                        <span className="rounded bg-emerald-500 px-1 py-0.5 text-[8px] font-black text-slate-950">
                          MỚI!
                        </span>
                      ) : (
                        <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[8px] font-bold text-sky-300">
                          +1 Bản sao
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs font-black text-white">{def.name}</div>
                    <div className="font-mono-num text-[10px] text-slate-300">
                      DMG {formatCompactDamage(def.baseDamage)} · ${def.deployCost}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onCloseGachaResults}
              className="rounded-xl bg-amber-400 px-5 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-300"
            >
              Xác Nhận
            </button>
          </div>
        </SkewedGuiModal>
      )}
    </div>
  );
};

interface AccountSyncBackupCardProps {
  authAccount: {
    email: string | null;
    displayName: string | null;
    syncing: boolean;
    syncError?: string | null;
    lastSyncedAt?: number | null;
  };
  onForceCloudSync?: () => Promise<boolean>;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => Promise<void>;
  onSignOut?: () => void;
}

const AccountSyncBackupCard: React.FC<AccountSyncBackupCardProps> = ({
  authAccount,
  onForceCloudSync,
  onExportBackup,
  onImportBackup,
  onSignOut,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleSyncClick = async () => {
    if (!onForceCloudSync || backupBusy) return;
    setBackupBusy(true);
    setBackupMsg(null);
    try {
      const ok = await onForceCloudSync();
      setBackupMsg(
        ok
          ? { kind: 'ok', text: 'Đã đồng bộ dữ liệu lên Cloud an toàn!' }
          : { kind: 'err', text: 'Đồng bộ chưa thành công, hệ thống sẽ tự thử lại.' },
      );
    } catch (err) {
      setBackupMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Lỗi đồng bộ dữ liệu Cloud.',
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackup) return;
    setBackupBusy(true);
    setBackupMsg(null);
    try {
      const rawText = await file.text();
      await onImportBackup(rawText);
      setBackupMsg({
        kind: 'ok',
        text: 'Đã khôi phục & đồng bộ toàn bộ dữ liệu cũ lên tài khoản Google!',
      });
    } catch (err) {
      setBackupMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Không thể đọc file sao lưu.',
      });
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <div
      className={`space-y-2 rounded-xl border p-2.5 ${
        authAccount.syncError
          ? 'border-rose-500/50 bg-rose-950/30'
          : 'border-emerald-500/40 bg-emerald-950/30'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div
            className={`text-[11px] font-extrabold ${
              authAccount.syncError ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {authAccount.syncing
              ? 'Đang đồng bộ dữ liệu lên Cloud...'
              : authAccount.syncError
                ? 'Lỗi đồng bộ Cloud — bấm Lưu Cloud ngay'
                : 'Đã lưu tự động qua Google & Cloud'}
          </div>
          <div className="truncate text-xs font-bold text-white">
            {authAccount.email || authAccount.displayName || 'Tài khoản Google'}
          </div>
          {authAccount.lastSyncedAt && !authAccount.syncError && (
            <div className="text-[10px] text-slate-300">
              Lưu gần nhất: {new Date(authAccount.lastSyncedAt).toLocaleTimeString('vi-VN')}
            </div>
          )}
        </div>
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-black text-rose-200 hover:bg-rose-500/25"
          >
            <LogOut className="h-3.5 w-3.5" /> Đăng xuất
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
        {onForceCloudSync && (
          <button
            type="button"
            disabled={backupBusy || authAccount.syncing}
            onClick={() => void handleSyncClick()}
            className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-1 text-[10px] font-black text-sky-200 hover:bg-sky-500/30 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${authAccount.syncing ? 'animate-spin' : ''}`} />
            Lưu Cloud Ngay
          </button>
        )}
        {onExportBackup && (
          <button
            type="button"
            disabled={backupBusy}
            onClick={onExportBackup}
            className="flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-[10px] font-black text-amber-200 hover:bg-amber-500/30 disabled:opacity-50"
          >
            <Download className="h-3 w-3" />
            Tải Sao Lưu (.json)
          </button>
        )}
        {onImportBackup && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <button
              type="button"
              disabled={backupBusy}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-[10px] font-black text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              <Upload className="h-3 w-3" />
              Khôi Phục (.json)
            </button>
          </>
        )}
      </div>

      {(backupMsg || authAccount.syncError) && (
        <div
          className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
            backupMsg?.kind === 'ok'
              ? 'bg-emerald-500/20 text-emerald-200'
              : 'bg-rose-500/20 text-rose-200'
          }`}
        >
          {backupMsg?.text || authAccount.syncError}
        </div>
      )}
    </div>
  );
};


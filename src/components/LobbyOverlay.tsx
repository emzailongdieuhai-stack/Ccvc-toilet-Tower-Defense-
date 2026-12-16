import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Candy,
  Check,
  ChevronDown,
  Coins,
  Focus,
  Gem,
  Globe,
  History,
  Infinity as InfinityIcon,
  Layers,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Music,
  Navigation,
  Play,
  Plus,
  Send,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  formatCompactDamage,
  GACHA_COST_MULTI,
  GACHA_COST_SINGLE,
  GEM_GACHA_COST_MULTI,
  GEM_GACHA_COST_SINGLE,
  GEM_GACHA_POOL,
  MAPS,
  MAX_EQUIP_SLOTS,
  RARITY_META,
  UNIT_LIST,
  UNITS,
} from '../game/catalog';
import {
  AdminSessionInfo,
  ChatMessage,
  GachaResultItem,
  LobbyTeleportTarget,
  LobbyZoneId,
  MapConfig,
  OnlinePlayerSummary,
  OnlineRoomSummary,
  PlayerProgress,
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
  bgmEnabled: boolean;
  onCloseGachaResults: () => void;
  onRollGacha: (count: 1 | 5) => void;
  onRollGemGacha: (count: 1 | 5) => void;
  onToggleEquip: (unitId: UnitId) => void;
  onSelectMap: (mapId: MapConfig['id']) => void;
  onToggleEndlessMode: () => void;
  onStartSoloBattle: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onResetCamera: () => void;
  onMoveCharacter: (x: number, z: number) => void;
  onUpdatePlayerName: (name: string) => void;
  onCreateRoom: (roomName: string, mapId: MapConfig['id'], endlessMode: boolean) => void;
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
  onTeleportZone: (target: LobbyTeleportTarget) => void;
  authAccount?: { email: string | null; displayName: string | null; syncing: boolean } | null;
  onSignOut?: () => void;
}

type LobbyPanel = 'none' | 'gacha' | 'equip' | 'online' | 'trade' | 'chat';

const TELEPORT_ZONES: {
  id: LobbyTeleportTarget;
  label: string;
  activeClass: string;
}[] = [
  { id: 'center', label: 'Trung Tâm', activeClass: 'border-sky-400 bg-sky-500/25 text-sky-100' },
  { id: 'gacha', label: 'Triệu Hồi', activeClass: 'border-amber-400 bg-amber-500/25 text-amber-100' },
  { id: 'christmas_gacha', label: 'Giáng Sinh', activeClass: 'border-cyan-400 bg-cyan-500/25 text-cyan-100' },
  { id: 'armory', label: 'Trang Bị', activeClass: 'border-indigo-400 bg-indigo-500/25 text-indigo-100' },
  { id: 'online', label: 'Co-op', activeClass: 'border-emerald-400 bg-emerald-500/25 text-emerald-100' },
  { id: 'battle', label: 'Xuất Chiến', activeClass: 'border-rose-400 bg-rose-500/25 text-rose-100' },
];

const UPDATE_LOGS = [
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
    title: 'Sự Kiện Giáng Sinh (50 Wave)',
    detail: 'Chinh phục Xứ Tuyết, hạ Boss Frost Skull Toilet, nhận Candy đổi rương Noel, Pass & Shop đặc biệt.',
    badge: 'Event',
    accent: 'text-rose-200 border-rose-400/50 bg-rose-950/35',
  },
  {
    title: 'Nâng cấp chọn Unit trong trận',
    detail: 'Nhấn trực tiếp vào bất kỳ vị trí nào trên mô hình 3D của Unit để mở bảng nâng cấp cấp độ nhanh.',
    badge: 'Tối ưu',
    accent: 'text-emerald-200 border-emerald-400/50 bg-emerald-950/35',
  },
];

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
  chatMessages,
  incomingTrade,
  tradeError,
  endlessMode,
  unreadMailCount,
  adminSession,
  candyBalance,
  bgmEnabled,
  onCloseGachaResults,
  onRollGacha,
  onRollGemGacha,
  onToggleEquip,
  onSelectMap,
  onToggleEndlessMode,
  onStartSoloBattle,
  onToggleMute,
  onToggleBgm,
  onResetCamera,
  onMoveCharacter,
  onUpdatePlayerName,
  onCreateRoom,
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
  onTeleportZone,
  authAccount,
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

  const selectedMap = MAPS.find((m) => m.id === progress.selectedMapId) || MAPS[0];
  const isChristmasSelected = selectedMap.id === 'christmas_wonderland';

  const handleZoneTrigger = () => {
    if (activeZone === 'gacha') setActivePanel('gacha');
    else if (activeZone === 'christmas_gacha') onOpenChristmasModal();
    else if (activeZone === 'armory') setActivePanel('equip');
    else if (activeZone === 'online') setActivePanel('online');
    else if (activeZone === 'battle') onStartSoloBattle();
  };

  const zoneLabel =
    activeZone === 'gacha'
      ? 'Cổng Triệu Hồi · Chạm để Quay Unit'
      : activeZone === 'christmas_gacha'
        ? 'Khu Giáng Sinh · Chạm để Mở Rương Noel'
        : activeZone === 'armory'
          ? 'Kho Trang Bị · Chạm để Đổi Đội Hình'
          : activeZone === 'online'
            ? 'Cổng Co-op · Chạm để Ghép Phòng'
            : activeZone === 'battle'
              ? 'Cổng Xuất Kích · Chạm để Vào Trận'
              : null;

  const togglePanel = (panel: LobbyPanel) => {
    setShowSettings(false);
    setShowUpdateLog(false);
    setShowMapPicker(false);
    setActivePanel((prev) => (prev === panel ? 'none' : panel));
  };

  const giftReady = unreadMailCount > 0 || !wallet.dailyCheckinClaimed;

  return (
    <div className="pointer-events-none safe-pad fixed inset-0 z-10 overflow-hidden">
      {/* TOP BAR */}
      <div className="relative z-20 flex items-start justify-between gap-2">
        {/* Top-Left: Subtle Player & Online Status Pill */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/75 px-3 py-1.5 backdrop-blur-xs shadow-lg">
          <span className="max-w-[110px] truncate text-xs font-extrabold text-white sm:max-w-[160px]">
            {progress.playerName}
          </span>
          <span className="text-slate-500">·</span>
          <span
            className={`flex items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
              wsConnected ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span className="font-mono-num">{onlinePlayers.length}</span>
          </span>
          <span className="hidden text-slate-500 sm:inline">·</span>
          <span className="hidden font-mono-num text-[11px] font-bold text-amber-300 sm:inline whitespace-nowrap">
            Best W{progress.bestWave}
          </span>
        </div>

        {/* Top-Center: Circular Golden READY Gift Button (Mailbox / Daily Rewards) */}
        <div className="pointer-events-auto absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <button
            type="button"
            onClick={onOpenMailbox}
            title="Hộp Thư & Quà Tặng"
            className="group relative flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-slate-950 bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 shadow-[0_4px_0_rgba(2,6,23,0.65)] transition-transform hover:scale-105 active:scale-95 sm:h-12 sm:w-12"
          >
            {/* Red Ribbon Gift Box Icon */}
            <svg viewBox="0 0 32 32" className="h-7 w-7 drop-shadow-sm" fill="none">
              <rect x="6" y="13" width="20" height="14" rx="2" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
              <rect x="4" y="9" width="24" height="5" rx="1.5" fill="#fde047" stroke="#0f172a" strokeWidth="2" />
              <rect x="14" y="9" width="4" height="18" fill="#ef4444" stroke="#0f172a" strokeWidth="1.4" />
              <path d="M16 9C13.5 5 9 5.5 10.5 9H16ZM16 9C18.5 5 23 5.5 21.5 9H16Z" fill="#ef4444" stroke="#0f172a" strokeWidth="1.6" />
            </svg>
            {unreadMailCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-slate-950 bg-rose-500 px-1 font-mono-num text-[10px] font-black text-white">
                {unreadMailCount}
              </span>
            )}
          </button>
          <span
            className={`hud-stroke -mt-1 text-[10px] font-black tracking-wider uppercase sm:text-[11px] ${
              giftReady ? 'text-white' : 'text-amber-200'
            }`}
          >
            {unreadMailCount > 0 ? 'READY' : 'QUÀ'}
          </span>
        </div>

        {/* Top-Right: Code (Chat/Commands), Update Log, Leaderboard, Settings */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {adminSession && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="flex h-9 items-center gap-1 rounded-full border border-rose-400/60 bg-rose-950/85 px-3 text-xs font-black text-rose-200 shadow-lg hover:bg-rose-900/90 whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5 text-rose-400" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => togglePanel('chat')}
            className={`flex h-9 items-center justify-center rounded-full border px-3 text-xs font-semibold shadow-lg transition whitespace-nowrap shrink-0 sm:h-10 sm:px-4 sm:text-sm ${
              activePanel === 'chat'
                ? 'border-sky-400 bg-sky-950/90 text-sky-200'
                : 'border-white/15 bg-slate-900/80 text-white hover:bg-slate-800/90'
            }`}
          >
            Code
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSettings(false);
              setShowUpdateLog((v) => !v);
            }}
            className={`flex h-9 items-center justify-center rounded-full border px-3.5 text-xs font-semibold shadow-lg transition whitespace-nowrap shrink-0 sm:h-10 sm:px-5 sm:text-sm ${
              showUpdateLog
                ? 'border-amber-400 bg-slate-800 text-amber-200'
                : 'border-white/15 bg-slate-900/80 text-white hover:bg-slate-800/90'
            }`}
          >
            Update Log
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            title="Bảng Xếp Hạng Endless"
            aria-label="Bảng Xếp Hạng"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-900/80 text-amber-300 shadow-lg transition hover:bg-slate-800/90 sm:h-10 sm:w-10 shrink-0"
          >
            <Trophy className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowUpdateLog(false);
              setShowSettings((v) => !v);
            }}
            title="Cài Đặt"
            aria-label="Cài Đặt"
            className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-lg transition sm:h-10 sm:w-10 shrink-0 ${
              showSettings
                ? 'border-sky-400 bg-slate-800 text-sky-300'
                : 'border-white/15 bg-slate-900/80 text-white hover:bg-slate-800/90'
            }`}
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      {/* MIDDLE LEFT VERTICAL ACTION STACK: Units, Shop, Trading */}
      <div className="pointer-events-auto absolute top-[54px] left-2 z-15 flex flex-col items-start gap-1 sm:top-[60px] sm:left-3 sm:gap-1.5">
        {/* Units (Blue Circle) */}
        <button
          type="button"
          onClick={() => togglePanel('equip')}
          className="group flex flex-col items-center focus:outline-none"
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-slate-950 bg-gradient-to-b from-sky-400 to-blue-600 shadow-[0_3px_0_rgba(2,6,23,0.7)] transition-transform group-hover:scale-105 group-active:scale-95 lg:h-13 lg:w-13 ${
              activePanel === 'equip' ? 'ring-2 ring-white' : ''
            }`}
          >
            <svg viewBox="0 0 40 40" className="h-7 w-7 lg:h-9 lg:w-9" fill="none">
              <path d="M12 34L14 22H26L28 34H12Z" fill="#334155" stroke="#020617" strokeWidth="2" />
              <path d="M17 22L20 29L23 22" fill="#e2e8f0" />
              <rect x="11" y="9" width="18" height="12" rx="2.5" fill="#e2e8f0" stroke="#020617" strokeWidth="2" />
              <circle cx="20" cy="15" r="4" fill="#0f172a" stroke="#020617" strokeWidth="1.5" />
              <circle cx="20" cy="15" r="1.8" fill="#38bdf8" />
              <rect x="27" y="12" width="4" height="6" rx="1" fill="#64748b" stroke="#020617" strokeWidth="1.5" />
            </svg>
          </div>
          <span className="hud-stroke -mt-1 text-[10px] font-black tracking-wide text-white lg:text-xs">
            Units
          </span>
        </button>

        {/* Shop (Green Circle -> Summon & Spell Shop) */}
        <button
          type="button"
          onClick={() => togglePanel('gacha')}
          className="group flex flex-col items-center focus:outline-none"
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-slate-950 bg-gradient-to-b from-lime-400 to-emerald-600 shadow-[0_3px_0_rgba(2,6,23,0.7)] transition-transform group-hover:scale-105 group-active:scale-95 lg:h-13 lg:w-13 ${
              activePanel === 'gacha' ? 'ring-2 ring-white' : ''
            }`}
          >
            <svg viewBox="0 0 40 40" className="h-7 w-7 lg:h-9 lg:w-9" fill="none">
              <path d="M8 17H32L29 31H11L8 17Z" fill="#ef4444" stroke="#020617" strokeWidth="2" strokeLinejoin="round" />
              <path d="M6 17H34" stroke="#020617" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M13 17L17 9M27 17L23 9" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M15 21V27M20 21V27M25 21V27" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="hud-stroke -mt-1 text-[10px] font-black tracking-wide text-white lg:text-xs">
            Shop
          </span>
        </button>

        {/* Trading (Yellow Circle) */}
        <button
          type="button"
          onClick={() => togglePanel('trade')}
          className="group flex flex-col items-center focus:outline-none"
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-slate-950 bg-gradient-to-b from-yellow-300 to-amber-500 shadow-[0_3px_0_rgba(2,6,23,0.7)] transition-transform group-hover:scale-105 group-active:scale-95 lg:h-13 lg:w-13 ${
              activePanel === 'trade' ? 'ring-2 ring-white' : ''
            }`}
          >
            <svg viewBox="0 0 40 40" className="h-7 w-7 lg:h-9 lg:w-9" fill="none">
              <path d="M9 15H24V11L32 17L24 23V19H9V15Z" fill="#22c55e" stroke="#020617" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M31 25H16V29L8 23L16 17V21H31V25Z" fill="#ef4444" stroke="#020617" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="hud-stroke -mt-1 text-[10px] font-black tracking-wide text-white lg:text-xs">
            Trading
          </span>
        </button>
      </div>

      {/* RIGHT FLOATING MEDALLION: Christmas Event (Cyan Circle) */}
      <div className="pointer-events-auto absolute top-1/2 right-2 z-15 flex -translate-y-1/2 flex-col items-center sm:right-3">
        <button
          type="button"
          onClick={onOpenChristmasModal}
          className="group flex flex-col items-center focus:outline-none"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-slate-950 bg-gradient-to-b from-cyan-300 via-cyan-400 to-sky-500 shadow-[0_4px_0_rgba(2,6,23,0.7)] transition-transform group-hover:scale-105 group-active:scale-95 lg:h-15 lg:w-15">
            <svg viewBox="0 0 40 40" className="h-8 w-8 lg:h-10 lg:w-10" fill="none">
              <rect x="17.5" y="29" width="5" height="6" rx="1" fill="#78350f" stroke="#020617" strokeWidth="1.6" />
              <path d="M9 30L20 17L31 30H9Z" fill="#15803d" stroke="#020617" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M11 23L20 12L29 23H11Z" fill="#16a34a" stroke="#020617" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M14 16L20 7L26 16H14Z" fill="#22c55e" stroke="#020617" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M20 4L21.3 6.8L24.4 7.1L22 9.1L22.7 12L20 10.4L17.3 12L18 9.1L15.6 7.1L18.7 6.8L20 4Z" fill="#facc15" stroke="#020617" strokeWidth="1.2" />
              <circle cx="17" cy="20" r="1.7" fill="#ef4444" />
              <circle cx="23" cy="25" r="1.7" fill="#facc15" />
              <circle cx="15" cy="27" r="1.7" fill="#38bdf8" />
              <circle cx="22" cy="17" r="1.5" fill="#fb7185" />
            </svg>
          </div>
          <span className="hud-stroke -mt-1 text-center text-[10px] leading-tight font-black text-white lg:text-[11px]">
            Christmas
            <br />
            Event
          </span>
        </button>
      </div>

      {/* Center Floating Panel Overlay (when Units / Shop / Trading / Co-op / Code is open) */}
      {activePanel !== 'none' && (
        <div className="pointer-events-auto fixed inset-0 z-25 flex items-center justify-center bg-slate-950/55 p-3">
          <div className="w-[min(94vw,740px)] max-h-[78dvh] overflow-y-auto rounded-2xl border-2 border-slate-950 bg-slate-950/95 p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-wide text-white uppercase sm:text-sm">
                  {activePanel === 'gacha'
                    ? 'Shop & Cổng Triệu Hồi Unit'
                    : activePanel === 'equip'
                      ? `Quản Lý Đội Hình (${progress.equippedUnits.length}/${MAX_EQUIP_SLOTS})`
                      : activePanel === 'online'
                        ? 'Phòng Chơi Co-op Online'
                        : activePanel === 'trade'
                          ? 'Giao Dịch Người Chơi'
                          : 'Code & Chat Sảnh Chung'}
                </span>
                {activePanel === 'equip' && (
                  <button
                    type="button"
                    onClick={onOpenUnitGemsManager}
                    className="flex items-center gap-1 rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-black text-fuchsia-200 hover:bg-fuchsia-500/30"
                  >
                    <Layers className="h-3 w-3" /> Kho Index &amp; Gems
                  </button>
                )}
                {activePanel === 'gacha' && (
                  <button
                    type="button"
                    onClick={onOpenSpellShop}
                    className="flex items-center gap-1 rounded-lg border border-pink-400/50 bg-pink-500/20 px-2 py-0.5 text-[10px] font-black text-pink-200 hover:bg-pink-500/30"
                  >
                    <Wand2 className="h-3 w-3" /> Shop Spell
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-300 hover:bg-slate-700"
              >
                <ChevronDown className="h-3.5 w-3.5" /> Đóng
              </button>
            </div>

            {/* GACHA / SHOP TAB */}
            {activePanel === 'gacha' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGachaCurrency('coins')}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-black transition ${
                      gachaCurrency === 'coins'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5 text-amber-400" />
                    Random Xu
                  </button>
                  <button
                    type="button"
                    onClick={() => setGachaCurrency('gems')}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-black transition ${
                      gachaCurrency === 'gems'
                        ? 'border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Gem className="h-3.5 w-3.5 text-fuchsia-300" />
                    Random Gems · Divine 0.1%
                  </button>
                </div>

                {gachaCurrency === 'coins' ? (
                  <div className="grid gap-2.5 md:grid-cols-12">
                    <div className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-slate-900 p-2.5 md:col-span-5">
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

                    <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:col-span-7">
                      {UNIT_LIST.filter((u) => u.status === 'available' && !u.isGemRandomOnly).map((u) => {
                        const meta = RARITY_META[u.rarity];
                        const owned = progress.ownedUnits[u.id] > 0;
                        return (
                          <div
                            key={u.id}
                            className={`flex items-center gap-2 rounded-xl border p-1.5 ${meta.bgClass} ${meta.borderClass}`}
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
                    <div className="flex flex-col justify-between rounded-xl border border-fuchsia-500/40 bg-slate-900 p-2.5 md:col-span-5">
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

                    <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:col-span-7">
                      {GEM_GACHA_POOL.map((entry) => {
                        const u = UNITS[entry.unitId];
                        const meta = RARITY_META[u.rarity];
                        const owned = progress.ownedUnits[u.id] > 0;
                        const pct = ((entry.weight / 1000) * 100).toFixed(entry.weight < 10 ? 1 : 0);
                        return (
                          <div
                            key={u.id}
                            className={`flex items-center gap-2 rounded-xl border p-1.5 ${
                              u.id === 'glitch_converter'
                                ? 'border-fuchsia-300 bg-gradient-to-br from-fuchsia-950/80 via-slate-900 to-cyan-950/60'
                                : u.id === 'titan_fanman'
                                  ? 'border-cyan-300 bg-gradient-to-br from-cyan-950/75 via-slate-900 to-orange-950/55'
                                  : u.id === 'dj_tv_man'
                                    ? 'border-fuchsia-400 bg-fuchsia-950/50'
                                    : `${meta.bgClass} ${meta.borderClass}`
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

            {/* EQUIP / UNITS TAB */}
            {activePanel === 'equip' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-2">
                  {Array.from({ length: MAX_EQUIP_SLOTS }).map((_, idx) => {
                    const uid = progress.equippedUnits[idx];
                    const def = uid ? UNITS[uid] : null;
                    const meta = def ? RARITY_META[def.rarity] : null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!def}
                        onClick={() => def && onToggleEquip(def.id)}
                        className={`flex items-center gap-1.5 rounded-xl border px-2 py-1 text-left ${
                          def && meta
                            ? `${meta.bgClass} ${meta.borderClass}`
                            : 'border-dashed border-slate-700 bg-slate-950/60 text-slate-500'
                        }`}
                      >
                        {def ? (
                          <>
                            <UnitPortrait unitId={def.id} size={24} />
                            <div className="max-w-[92px]">
                              <div className="truncate text-[10px] font-bold text-white">{def.name}</div>
                              <div className="font-mono-num text-[9px] text-emerald-300">${def.deployCost}</div>
                            </div>
                            <X className="h-3 w-3 text-slate-300" />
                          </>
                        ) : (
                          <span className="px-2 py-1 text-[10px]">Ô {idx + 1}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-4">
                  {[...UNIT_LIST]
                    .sort((a, b) => {
                      const oa = (progress.ownedUnits[a.id] || 0) > 0 ? 1 : 0;
                      const ob = (progress.ownedUnits[b.id] || 0) > 0 ? 1 : 0;
                      return ob - oa;
                    })
                    .map((u) => {
                      const isOwned = (progress.ownedUnits[u.id] || 0) > 0;
                      const isEquipped = progress.equippedUnits.includes(u.id);
                      const meta = RARITY_META[u.rarity];
                      return (
                        <button
                          key={u.id}
                          type="button"
                          disabled={!isOwned}
                          onClick={() => isOwned && onToggleEquip(u.id)}
                          className={`flex items-center gap-2 rounded-xl border p-2 text-left ${
                            !isOwned
                              ? 'border-slate-800 bg-slate-900/40 opacity-45'
                              : isEquipped
                                ? 'border-emerald-400 bg-emerald-950/60'
                                : `${meta.bgClass} ${meta.borderClass}`
                          }`}
                        >
                          <UnitPortrait unitId={u.id} size={30} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className={`text-[9px] font-black uppercase ${meta.textClass}`}>
                                {meta.label}
                              </span>
                              {isEquipped && (
                                <span className="rounded bg-emerald-500 px-1 text-[8px] font-black text-slate-950">
                                  ĐEO
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[11px] font-bold text-white">{u.name}</div>
                            <div className="flex items-center gap-2 font-mono-num text-[9px] text-slate-300">
                              <span className="flex items-center gap-0.5">
                                <Swords className="h-2.5 w-2.5 text-rose-400" /> {formatCompactDamage(u.baseDamage)}
                              </span>
                              <span className="text-emerald-300">${u.deployCost}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* ONLINE CO-OP TAB */}
            {activePanel === 'online' && (
              <div className="space-y-2.5 text-xs">
                {roomError && (
                  <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300">
                    {roomError}
                  </div>
                )}

                {currentRoom ? (
                  <div className="rounded-xl border border-emerald-500/50 bg-slate-900 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div>
                        <div className="text-sm font-black text-white">{currentRoom.name}</div>
                        <div className="text-[11px] text-emerald-300">
                          Mã phòng: <strong className="font-mono-num text-amber-300">{currentRoom.code}</strong> ·{' '}
                          {MAPS.find((m) => m.id === currentRoom.mapId)?.name}
                          {currentRoom.endlessMode && (
                            <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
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

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={onStartOnlineMatch}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Bắt Đầu Trận Co-op
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-2.5 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-2.5">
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

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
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
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 p-2.5">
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

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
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
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-2">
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
          </div>
        </div>
      )}

      {/* BOTTOM REGION: Bottom-Left Movement Pad + Co-op/Kho Gems | Bottom-Center Currencies + 5 Slots + Play */}
      <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex items-end justify-between gap-2 sm:inset-x-3 sm:bottom-3">
        {/* Bottom-Left: Movement Joystick Pad + Co-op & Kho Gems */}
        <div className="pointer-events-auto flex shrink-0 items-end gap-1.5 sm:gap-2">
          <CharacterPad onMove={onMoveCharacter} showSkill={false} variant="lobby" />
          <div className="flex flex-col gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => togglePanel('online')}
              className={`flex h-7 min-w-[78px] items-center gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-gradient-to-b from-sky-400 to-blue-600 px-2 shadow-[0_3px_0_rgba(2,6,23,0.7)] transition-transform hover:scale-105 active:scale-95 lg:h-8 lg:min-w-[96px] lg:px-2.5 ${
                activePanel === 'online' ? 'ring-2 ring-white' : ''
              }`}
            >
              <Shield className="h-3.5 w-3.5 shrink-0 fill-white/25 text-white" />
              <span className="hud-stroke text-[11px] font-black text-white whitespace-nowrap">
                Co-op
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUnitGemsManager}
              className="flex h-7 min-w-[78px] items-center gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-gradient-to-b from-fuchsia-400 to-purple-600 px-2 shadow-[0_3px_0_rgba(2,6,23,0.7)] transition-transform hover:scale-105 active:scale-95 lg:h-8 lg:min-w-[96px] lg:px-2.5"
            >
              <Gem className="h-3.5 w-3.5 shrink-0 fill-white/25 text-white" />
              <span className="hud-stroke text-[11px] font-black text-white whitespace-nowrap">
                Kho Gems
              </span>
            </button>
          </div>
        </div>

        {/* Bottom-Center Stack (Contextual Banner + 3 Currencies + Rainbow + 5 Circular Slots + Play/Map) */}
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-col items-center gap-1.5">
          {/* Contextual Zone Prompt, Active Room & Trade Invite */}
          {zoneLabel && activePanel === 'none' && (
            <button
              type="button"
              onClick={handleZoneTrigger}
              className="rounded-full border-2 border-slate-950 bg-amber-400 px-3.5 py-0.5 text-[11px] font-black text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-95 sm:px-4 sm:py-1 sm:text-xs"
            >
              {zoneLabel}
            </button>
          )}

          {currentRoom && activePanel !== 'online' && (
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/70 bg-slate-950/90 px-3 py-0.5 text-[11px] font-bold text-emerald-200 shadow-xl sm:text-xs">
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
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-cyan-400 bg-slate-950/95 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xl sm:text-xs">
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

          {/* Row 1: 3 White Outlined Currency Pills (Coins, Gems, Candy) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4">
            {/* Gold Coins */}
            <div className="relative flex h-5.5 min-w-[78px] items-center rounded-full border-2 border-amber-400 bg-white/95 pr-2.5 pl-6 shadow-md lg:h-7 lg:min-w-[104px] lg:pl-7">
              <div className="absolute -left-1.5 flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-amber-600 bg-gradient-to-b from-yellow-300 to-amber-500 shadow lg:h-8 lg:w-8">
                <Coins className="h-3.5 w-3.5 text-amber-950 lg:h-4 lg:w-4" />
              </div>
              <span className="font-mono-num text-[11px] font-black text-amber-600 lg:text-sm">
                {wallet.coins.toLocaleString('vi-VN')}
              </span>
            </div>

            {/* Cyan Gems */}
            <button
              type="button"
              onClick={onOpenUnitGemsManager}
              title="Mở Kho Unit & Ví Gems"
              className="relative flex h-5.5 min-w-[78px] items-center rounded-full border-2 border-cyan-400 bg-white/95 pr-2.5 pl-6 shadow-md transition hover:scale-105 lg:h-7 lg:min-w-[104px] lg:pl-7"
            >
              <div className="absolute -left-1.5 flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-cyan-700 bg-gradient-to-b from-cyan-300 to-sky-500 shadow lg:h-8 lg:w-8">
                <Gem className="h-3.5 w-3.5 text-white lg:h-4 lg:w-4" />
              </div>
              <span className="font-mono-num text-[11px] font-black text-sky-600 lg:text-sm">
                {wallet.gemsAvailable.toLocaleString('vi-VN')}
              </span>
            </button>

            {/* Red/Rose Candy Gift */}
            <button
              type="button"
              onClick={onOpenChristmasModal}
              title="Mở Sự Kiện Giáng Sinh"
              className="relative flex h-5.5 min-w-[78px] items-center rounded-full border-2 border-rose-400 bg-white/95 pr-2.5 pl-6 shadow-md transition hover:scale-105 lg:h-7 lg:min-w-[104px] lg:pl-7"
            >
              <div className="absolute -left-1.5 flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-rose-700 bg-gradient-to-b from-rose-400 to-red-600 shadow lg:h-8 lg:w-8">
                <Candy className="h-3.5 w-3.5 text-white lg:h-4 lg:w-4" />
              </div>
              <span className="font-mono-num text-[11px] font-black text-rose-600 lg:text-sm">
                {candyBalance.toLocaleString('vi-VN')}
              </span>
            </button>
          </div>

          {/* Map Picker Popover (above loadout when toggled) */}
          {showMapPicker && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-950 bg-slate-950/95 p-2 shadow-2xl">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectMap(m.id);
                    setShowMapPicker(false);
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-black transition ${
                    progress.selectedMapId === m.id
                      ? m.id === 'hell_abyss'
                        ? 'bg-rose-500 text-white'
                        : m.id === 'christmas_wonderland'
                          ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950'
                          : 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {m.id === 'hell_abyss'
                    ? 'Tử Địa (+120G)'
                    : m.id === 'christmas_wonderland'
                      ? 'Xứ Tuyết (50W · +500 Candy)'
                      : m.name}
                </button>
              ))}
              <button
                type="button"
                disabled={isChristmasSelected}
                onClick={onToggleEndlessMode}
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-black ${
                  isChristmasSelected
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : endlessMode
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {isChristmasSelected ? (
                  <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
                ) : (
                  <InfinityIcon className="h-3.5 w-3.5 text-amber-400" />
                )}
                {isChristmasSelected ? '50W Boss' : endlessMode ? 'Endless ∞' : '10 Wave'}
              </button>
            </div>
          )}

          {/* Row 2: Rainbow Wheel + 5 Circular Unit Loadout Slots + Play / Map Launch */}
          <div className="flex max-w-full items-center gap-1 overflow-x-auto pb-0.5 sm:gap-2">
            {/* Rainbow Summon Circle */}
            <button
              type="button"
              onClick={() => togglePanel('gacha')}
              title="Triệu Hồi Unit (Gacha)"
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-slate-950 bg-[conic-gradient(from_0deg,#ef4444,#f59e0b,#22c55e,#38bdf8,#a855f7,#ef4444)] p-1 shadow-[0_3px_0_rgba(2,6,23,0.75)] transition-transform hover:scale-105 active:scale-95 lg:h-13 lg:w-13"
            >
              <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-950/35">
                <Sparkles className="h-4 w-4 text-white drop-shadow lg:h-5 lg:w-5" />
              </div>
            </button>

            {/* 5 Circular Unit Loadout Slots */}
            <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2">
              {Array.from({ length: MAX_EQUIP_SLOTS }).map((_, idx) => {
                const uid = progress.equippedUnits[idx];
                const def = uid ? UNITS[uid] : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => togglePanel('equip')}
                    title={def ? `${def.name} ($${def.deployCost}) — Bấm để đổi đội` : `Ô trống ${idx + 1} — Bấm để chọn Unit`}
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[2.5px] transition-transform hover:scale-105 active:scale-95 lg:h-13 lg:w-13 ${
                      def
                        ? 'border-slate-950 bg-slate-800/85 shadow-[0_3px_0_rgba(2,6,23,0.65)]'
                        : 'border-slate-600/50 bg-slate-900/50 hover:border-slate-400/70'
                    }`}
                  >
                    {def && uid ? (
                      <>
                        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full p-0.5">
                          <UnitPortrait unitId={uid} size={38} />
                        </div>
                        <span className="hud-stroke absolute -bottom-1 -left-0.5 font-mono-num text-[9px] font-black text-emerald-400 lg:text-[11px]">
                          ${def.deployCost}
                        </span>
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Map Chip + Battle Launch Button */}
            <div className="ml-0.5 flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setShowMapPicker((v) => !v)}
                title="Chọn bản đồ & chế độ"
                className="flex h-9 items-center gap-1 rounded-full border-2 border-slate-950 bg-slate-900/85 px-2 text-[10px] font-extrabold text-slate-100 shadow-lg hover:bg-slate-800 lg:h-11 lg:px-3 lg:text-xs whitespace-nowrap"
              >
                <MapPin className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden lg:inline">
                  {isChristmasSelected ? 'Xứ Tuyết' : selectedMap.id === 'hell_abyss' ? 'Tử Địa' : 'Thành Phố'}
                </span>
              </button>

              <button
                type="button"
                onClick={onStartSoloBattle}
                disabled={progress.equippedUnits.length === 0}
                className={`flex h-9 items-center gap-1 rounded-full border-[2.5px] border-slate-950 px-2.5 text-[11px] font-black shadow-[0_3px_0_rgba(2,6,23,0.75)] transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 lg:h-11 lg:px-4 lg:text-sm whitespace-nowrap ${
                  isChristmasSelected
                    ? 'bg-gradient-to-r from-cyan-400 to-rose-400 text-slate-950'
                    : 'bg-gradient-to-b from-emerald-400 to-green-600 text-slate-950'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isChristmasSelected ? 'NOEL 50W' : 'VÀO TRẬN'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Balance Spacer on large screens so center bar stays centered */}
        <div className="hidden lg:block lg:w-[200px] lg:shrink-0" />
      </div>

      {/* UPDATE LOG MODAL */}
      {showUpdateLog && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-3">
          <div className="w-full max-w-lg rounded-2xl border-2 border-slate-700 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-black text-white sm:text-base">NHẬT KÝ CẬP NHẬT</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowUpdateLog(false)}
                className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-[55dvh] space-y-2 overflow-y-auto pr-1">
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
                <Trophy className="h-3.5 w-3.5" /> Bảng Xếp Hạng Endless
              </button>
              <button
                type="button"
                onClick={() => setShowUpdateLog(false)}
                className="rounded-xl bg-sky-500 px-4 py-1.5 text-xs font-black text-slate-950 hover:bg-sky-400"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-3">
          <div className="w-full max-w-md rounded-2xl border-2 border-slate-700 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-sky-400" />
                <h2 className="text-sm font-black text-white sm:text-base">CÀI ĐẶT SẢNH</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3 text-xs">
              {/* Player Name */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-2.5">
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

              {/* Audio & Camera Controls */}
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
                  <span>Nhạc Noel</span>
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

              {/* Google Account & Cloud Save */}
              {authAccount && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-2.5">
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-emerald-300">
                      {authAccount.syncing ? 'Đang đồng bộ dữ liệu...' : 'Đã lưu tự động qua Google & Cookie'}
                    </div>
                    <div className="truncate text-xs font-bold text-white">
                      {authAccount.email || authAccount.displayName || 'Tài khoản Google'}
                    </div>
                  </div>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettings(false);
                        onSignOut();
                      }}
                      className="flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-black text-rose-200 hover:bg-rose-500/25"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Đăng xuất
                    </button>
                  )}
                </div>
              )}

              {/* Quick Teleport Zones */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-2.5">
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

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="rounded-xl bg-sky-500 px-4 py-1.5 text-xs font-black text-slate-950 hover:bg-sky-400"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gacha Summon Result Modal */}
      {gachaResults && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-3">
          <div className="w-full max-w-xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-amber-400/60 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-black text-white sm:text-base">KẾT QUẢ TRIỆU HỒI UNIT</h2>
              </div>
              <button
                type="button"
                onClick={onCloseGachaResults}
                className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {gachaResults.map((res, i) => {
                const def = UNITS[res.unitId];
                const meta = RARITY_META[def.rarity];
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${meta.bgClass} ${meta.borderClass}`}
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
                className="rounded-xl bg-sky-500 px-5 py-1.5 text-xs font-black text-slate-950 hover:bg-sky-400"
              >
                Xác Nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

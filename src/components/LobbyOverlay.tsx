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
}

type LobbyPanel = 'none' | 'gacha' | 'equip' | 'online' | 'trade' | 'chat';

const TELEPORT_ZONES: {
  id: LobbyTeleportTarget;
  label: string;
  activeClass: string;
  idleDot: string;
}[] = [
  {
    id: 'center',
    label: 'Trung Tâm',
    activeClass: 'border-sky-400 bg-sky-500/25 text-sky-100',
    idleDot: 'bg-sky-400',
  },
  {
    id: 'gacha',
    label: 'Triệu Hồi',
    activeClass: 'border-amber-400 bg-amber-500/25 text-amber-100',
    idleDot: 'bg-amber-400',
  },
  {
    id: 'christmas_gacha',
    label: 'Giáng Sinh',
    activeClass: 'border-cyan-400 bg-cyan-500/25 text-cyan-100',
    idleDot: 'bg-cyan-300',
  },
  {
    id: 'armory',
    label: 'Trang Bị',
    activeClass: 'border-indigo-400 bg-indigo-500/25 text-indigo-100',
    idleDot: 'bg-indigo-400',
  },
  {
    id: 'online',
    label: 'Co-op',
    activeClass: 'border-emerald-400 bg-emerald-500/25 text-emerald-100',
    idleDot: 'bg-emerald-400',
  },
  {
    id: 'battle',
    label: 'Xuất Chiến',
    activeClass: 'border-rose-400 bg-rose-500/25 text-rose-100',
    idleDot: 'bg-rose-400',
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
}) => {
  const [activePanel, setActivePanel] = useState<LobbyPanel>('none');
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
      ? 'Đang ở Cổng Triệu Hồi — Bấm để Random Unit'
      : activeZone === 'christmas_gacha'
        ? 'Đang ở Khu Vực Random Unit Christmas — Bấm để Quay Rương Noel'
        : activeZone === 'armory'
          ? 'Đang ở Kho Vũ Khí — Bấm để Trang Bị Đội Hình'
          : activeZone === 'online'
            ? 'Đang ở Cổng Online — Bấm để Ghép Phòng Co-op'
            : activeZone === 'battle'
              ? 'Đang ở Cổng Xuất Kích — Bấm để Vào Trận'
              : null;

  return (
    <div className="pointer-events-none safe-pad fixed inset-0 z-10 flex flex-col justify-between">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-slate-700/90 bg-slate-950/92 px-3 py-1.5 shadow-xl">
          <svg
            width="30"
            height="30"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
          >
            <rect width="40" height="40" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
            <path
              d="M12 13H28V20C28 24.4183 24.4183 28 20 28C15.5817 28 12 24.4183 12 20V13Z"
              fill="#38bdf8"
              fillOpacity="0.2"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <circle cx="20" cy="19" r="3.5" fill="#facc15" />
            <path d="M15 31H25" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xs font-black tracking-tight text-white sm:text-base">
                TOILET DEFENSE <span className="text-sky-400">3D</span>
              </h1>
              <span
                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                  wsConnected
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                <span className="font-mono-num">{onlinePlayers.length}</span> Online
              </span>
            </div>
            <p className="hidden text-[10px] font-medium text-slate-400 sm:block">
              Sảnh Chỉ Huy Mở Rộng · Kỷ lục Wave {progress.bestWave}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-slate-950/92 px-2.5 py-1.5 shadow-lg">
            <Coins className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" />
            <span className="font-mono-num text-xs font-extrabold text-amber-300 sm:text-sm">
              {wallet.coins.toLocaleString('vi-VN')}
            </span>
            <span className="text-[10px] font-semibold text-amber-200/80">Xu</span>
          </div>

          <button
            type="button"
            onClick={onOpenSpellShop}
            title="Cửa hàng Spell (Kiếm Gems từ Map Tử Địa)"
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/50 bg-slate-950/92 px-2.5 py-1.5 shadow-lg hover:bg-slate-900"
          >
            <Gem className="h-3.5 w-3.5 text-cyan-400 sm:h-4 sm:w-4" />
            <span className="font-mono-num text-xs font-extrabold text-cyan-300 sm:text-sm">
              {wallet.gemsAvailable.toLocaleString('vi-VN')}
            </span>
            <span className="text-[10px] font-semibold text-cyan-200/80">Gems</span>
            {wallet.gemsFrozen > 0 && (
              <span className="rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-300">
                +{wallet.gemsFrozen} Freeze
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenChristmasModal}
            title="Candy Christmas — Mở bảng Quay Rương Giáng Sinh, Pass & Shop"
            className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-gradient-to-r from-rose-950/90 to-slate-950/95 px-2.5 py-1.5 shadow-lg hover:brightness-110"
          >
            <Candy className="h-3.5 w-3.5 text-rose-400 sm:h-4 sm:w-4" />
            <span className="font-mono-num text-xs font-extrabold text-rose-200 sm:text-sm">
              {candyBalance.toLocaleString('vi-VN')}
            </span>
            <span className="text-[10px] font-semibold text-rose-300/90">Candy</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            title="Bảng Xếp Hạng Wave Endless"
            className="flex items-center gap-1 rounded-xl border border-amber-500/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-slate-900"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">BXH</span>
          </button>

          <button
            type="button"
            onClick={onOpenMailbox}
            title="Hộp Thư Quà Tặng"
            className="relative flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-slate-950/92 px-2.5 py-1.5 text-xs font-extrabold text-emerald-300 hover:bg-slate-900"
          >
            <Mail className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Thư</span>
            {unreadMailCount > 0 && (
              <span className="rounded-md bg-rose-500 px-1 font-mono-num text-[9px] font-black text-white">
                {unreadMailCount}
              </span>
            )}
          </button>

          {adminSession && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="flex items-center gap-1 rounded-xl border border-rose-500/60 bg-rose-500/20 px-2.5 py-1.5 text-xs font-black text-rose-200 hover:bg-rose-500/30"
            >
              <Shield className="h-3.5 w-3.5 text-rose-400" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetCamera}
            title="Về nhân vật"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/92 text-slate-200 hover:bg-slate-800 sm:h-9 sm:w-9"
          >
            <Focus className="h-4 w-4 text-sky-400" />
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            title={bgmEnabled ? 'Tắt nhạc nền Giáng Sinh' : 'Bật nhạc nền Giáng Sinh'}
            className={`flex h-8 items-center gap-1 rounded-xl border px-2 text-[11px] font-bold sm:h-9 ${
              bgmEnabled && !progress.muted
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                : 'border-slate-700 bg-slate-950/92 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Noel</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Âm thanh"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/92 text-slate-200 hover:bg-slate-800 sm:h-9 sm:w-9"
          >
            {progress.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-sky-400" />
            )}
          </button>
        </div>
      </div>

      {/* Contextual Wide-Lobby Zone Prompt */}
      {zoneLabel && activePanel === 'none' && (
        <div className="pointer-events-auto mx-auto mt-1">
          <button
            type="button"
            onClick={handleZoneTrigger}
            className="rounded-xl border border-amber-400 bg-slate-950/95 px-4 py-1.5 text-xs font-extrabold text-amber-200 shadow-xl hover:bg-slate-900"
          >
            {zoneLabel}
          </button>
        </div>
      )}

      {/* Active Waiting Room Banner (when in an online room & drawer closed) */}
      {currentRoom && activePanel !== 'online' && (
        <div className="pointer-events-auto mx-auto mt-1 flex items-center gap-2 rounded-xl border border-emerald-400/70 bg-slate-950/95 px-3 py-1.5 text-xs font-bold text-emerald-200 shadow-xl">
          <span>
            Phòng <strong className="font-mono-num text-white">{currentRoom.code}</strong> ({currentRoom.players.length}/{currentRoom.maxPlayers})
          </span>
          <button
            type="button"
            onClick={() => setActivePanel('online')}
            className="rounded-lg bg-emerald-500 px-2 py-0.5 text-[11px] font-black text-slate-950"
          >
            Mở Phòng
          </button>
        </div>
      )}

      {/* Incoming Trade Invite Banner */}
      {incomingTrade && incomingTrade.status === 'PENDING' && (
        <div className="pointer-events-auto mx-auto mt-1 flex flex-wrap items-center gap-2.5 rounded-xl border border-cyan-400 bg-slate-950/95 px-3.5 py-2 text-xs font-bold text-white shadow-2xl">
          <ArrowLeftRight className="h-4 w-4 text-cyan-400" />
          <span>
            <strong className="text-emerald-300">{incomingTrade.sideA.playerName}</strong> (
            {incomingTrade.sideA.playerId}) mời bạn Giao Dịch!
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRespondTradeInvite(incomingTrade.id, true)}
              className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-emerald-400"
            >
              Chấp Nhận
            </button>
            <button
              type="button"
              onClick={() => onRespondTradeInvite(incomingTrade.id, false)}
              className="rounded-lg border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30"
            >
              Từ Chối
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM REGION: CharacterPad (always visible) + Compact Dock */}
      <div className="mt-auto flex items-end justify-between gap-2">
        <CharacterPad onMove={onMoveCharacter} showSkill={false} />

        {/* Compact Lobby Action Dock */}
        <div className="pointer-events-auto flex max-w-[calc(100vw-134px)] flex-col items-end gap-1.5 sm:max-w-4xl sm:gap-2">
          {/* Quick-Teleport Zone Bar */}
          {activePanel === 'none' && (
            <div className="flex flex-wrap items-center justify-end gap-1 rounded-xl border border-slate-700/80 bg-slate-950/90 px-2 py-1 shadow-xl">
              <span className="mr-0.5 hidden items-center gap-1 text-[10px] font-bold text-slate-400 sm:flex">
                <Navigation className="h-3 w-3 text-sky-400" />
                Đến nhanh:
              </span>
              {TELEPORT_ZONES.map((z) => {
                const isHere =
                  z.id === 'center' ? activeZone === null : activeZone === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => onTeleportZone(z.id)}
                    className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-transform active:scale-95 sm:text-[11px] ${
                      isHere
                        ? z.activeClass
                        : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${z.idleDot}`} />
                    {z.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Expandable Drawer Content */}
          {activePanel !== 'none' && (
            <div className="w-[min(92vw,740px)] max-h-[54dvh] overflow-y-auto rounded-2xl border border-slate-700/90 bg-slate-950/95 p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="text-xs font-black tracking-wide text-white uppercase">
                  {activePanel === 'gacha'
                    ? 'Cổng Triệu Hồi Unit (Random)'
                    : activePanel === 'equip'
                      ? `Trang Bị Đội Hình (${progress.equippedUnits.length}/${MAX_EQUIP_SLOTS})`
                      : activePanel === 'online'
                        ? 'Chơi Online (Phòng Co-op)'
                        : activePanel === 'trade'
                          ? 'Giao Dịch Người Chơi (Vật Phẩm & Gems)'
                          : 'Trò Chuyện Sảnh Chung'}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-300 hover:bg-slate-700"
                >
                  <ChevronDown className="h-3.5 w-3.5" /> Thu gọn
                </button>
              </div>

              {/* GACHA TAB */}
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
                      Random Gems · Dj Tv Man 0.1%
                    </button>
                  </div>

                  {gachaCurrency === 'coins' ? (
                    <div className="grid gap-2.5 md:grid-cols-12">
                      <div className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-slate-900 p-2.5 md:col-span-5">
                        <div>
                          <p className="text-[11px] text-slate-300">
                            Quay ngẫu nhiên bằng Xu (xác thực ACID trên máy chủ) để nhận Unit kèm Index mới!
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
                            <div className="col-span-2 rounded border border-amber-300/90 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-cyan-500/20 px-1.5 py-1 text-center font-black text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]">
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
                            Dùng <strong className="text-cyan-300">Gems</strong> để Random Unit đặc biệt! Cơ hội sở hữu{' '}
                            <strong className="text-cyan-300">Người Quạt Khổng Lồ (Divine)</strong> &{' '}
                            <strong className="text-fuchsia-300">Dj Tv Man (Booster)</strong> với tỉ lệ{' '}
                            <strong className="text-amber-300">0,1%</strong>.
                          </p>
                          <div className="mt-2 space-y-1 text-[10px]">
                            <div className="rounded border border-fuchsia-400/75 bg-gradient-to-r from-fuchsia-950/60 to-cyan-950/50 px-2 py-1 font-black text-fuchsia-200">
                              Glitch Converter (Divine): 0.1% · 5M DPS · Buff +50% ST/-25% CD · 3 Skill
                            </div>
                            <div className="rounded border border-cyan-400/70 bg-cyan-500/15 px-2 py-1 font-black text-cyan-200">
                              Người Quạt Khổng Lồ (Divine): 0.1% · 35M ST · Đẩy lùi 360° & 2 Skill Lốc Xoáy
                            </div>
                            <div className="rounded border border-fuchsia-400/70 bg-fuchsia-500/20 px-2 py-1 font-black text-fuchsia-200">
                              Dj Tv Man (Booster · 5 Cấp): 0.1% · Buff CD 3–15% & ST 4–20%
                            </div>
                            <div className="rounded bg-slate-950 px-2 py-1 text-slate-300">
                              Titan / Godly / Mythic Pool: 99.7%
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
                                  ? 'border-fuchsia-300 bg-gradient-to-br from-fuchsia-950/80 via-slate-900 to-cyan-950/60 shadow-[0_0_12px_rgba(232,121,249,0.32)]'
                                  : u.id === 'titan_fanman'
                                    ? 'border-cyan-300 bg-gradient-to-br from-cyan-950/75 via-slate-900 to-orange-950/55 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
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

              {/* EQUIP TAB */}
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
                                <div className="truncate text-[10px] font-bold text-white">
                                  {def.name}
                                </div>
                                <div className="font-mono-num text-[9px] text-emerald-300">
                                  ${def.deployCost}
                                </div>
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
                                <span className="flex items-center gap-0.5">
                                  <Shield className="h-2.5 w-2.5 text-sky-400" /> {u.baseRange}m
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

              {/* ONLINE MULTIPLAYER TAB */}
              {activePanel === 'online' && (
                <div className="space-y-2.5 text-xs">
                  {/* Player Name Editor */}
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-2">
                    <span className="font-bold text-slate-300">Tên của bạn:</span>
                    <input
                      type="text"
                      value={nameInput}
                      maxLength={18}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-white outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdatePlayerName(nameInput)}
                      className="rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-black text-slate-950"
                    >
                      Lưu Tên
                    </button>
                  </div>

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
                            Mã phòng: <strong className="font-mono-num text-amber-300">{currentRoom.code}</strong> · Bản đồ:{' '}
                            {MAPS.find((m) => m.id === currentRoom.mapId)?.name}
                            {currentRoom.endlessMode && (
                              <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                                ENDLESS ∞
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
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: p.color }}
                            />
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
                      {/* Create & Join by Code */}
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

                        <div className="flex gap-1.5 pt-1 border-t border-slate-800">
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

                      {/* Open Room List */}
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                        <div className="mb-1.5 font-extrabold text-amber-300">
                          Phòng Đang Mở ({onlineRooms.length})
                        </div>
                        {onlineRooms.length === 0 ? (
                          <div className="py-5 text-center text-[11px] text-slate-400">
                            Chưa có phòng nào. Hãy tạo phòng mới để rủ bạn bè cùng chơi!
                          </div>
                        ) : (
                          <div className="max-h-32 space-y-1.5 overflow-y-auto">
                            {onlineRooms.map((r) => (
                              <div
                                key={r.code}
                                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5"
                              >
                                <div className="min-w-0">
                                  <div className="truncate text-[11px] font-bold text-white">
                                    {r.name}{' '}
                                    {r.endlessMode && (
                                      <span className="rounded bg-amber-500/20 px-1 text-[9px] font-black text-amber-300">
                                        ENDLESS
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    Mã: <span className="font-mono-num text-amber-300">{r.code}</span> ·{' '}
                                    {r.players.length}/{r.maxPlayers} người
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

              {/* TRADE INVITE & PLAYER PICKER TAB */}
              {activePanel === 'trade' && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                    <div>
                      <div className="font-bold text-slate-300">
                        ID của bạn: <strong className="font-mono-num text-cyan-300">{localPlayerId || '...'}</strong> ·
                        Tên: <strong className="text-white">{progress.playerName}</strong>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Kiếm +120 Gems mỗi lần thắng <strong className="text-rose-300">Map Tử Địa</strong> để mua Spell hoặc Trade!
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
                      if (tradeTargetInput.trim()) {
                        onSendTradeInvite(tradeTargetInput.trim());
                      }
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
                        Chưa có người chơi khác online. Mở thêm 1 tab trình duyệt để thử Trade 2 người ngay!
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
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: p.color }}
                                />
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

              {/* CHAT TAB */}
              {activePanel === 'chat' && (
                <div className="space-y-2 text-xs">
                  <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-2">
                    {chatMessages.length === 0 ? (
                      <div className="text-center text-slate-500 py-3">Chưa có tin nhắn nào...</div>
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
                      placeholder="Nhắn tin với người chơi khác (lệnh '/' gửi riêng tư)..."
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
          )}

          {/* Compact Bottom Control Bar */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-2xl border border-slate-700/90 bg-slate-950/92 p-1.5 shadow-2xl sm:gap-2 sm:p-2">
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'gacha' ? 'none' : 'gacha')}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold sm:text-xs ${
                activePanel === 'gacha'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Quay
            </button>

            <button
              type="button"
              onClick={onOpenChristmasModal}
              title="Random Unit Christmas (Rương Tuyết, Krampus, Pass & Shop)"
              className="flex items-center gap-1 rounded-xl border border-cyan-400/70 bg-gradient-to-r from-sky-500/20 to-rose-500/20 px-2.5 py-1.5 text-[11px] font-black text-cyan-100 hover:brightness-110 sm:text-xs"
            >
              <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
              Noel
            </button>

            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'equip' ? 'none' : 'equip')}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold sm:text-xs ${
                activePanel === 'equip'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Users className="h-3.5 w-3.5 text-sky-400" />
              Đội ({progress.equippedUnits.length}/5)
            </button>

            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'online' ? 'none' : 'online')}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold sm:text-xs ${
                activePanel === 'online'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              Co-op
            </button>

            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'trade' ? 'none' : 'trade')}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold sm:text-xs ${
                activePanel === 'trade'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-cyan-400" />
              Trade
            </button>

            <button
              type="button"
              onClick={onOpenUnitGemsManager}
              title="Quản lý Kho Unit Index (#001...), Catalog 43 Unit, Ví Gems & Nhật Ký"
              className="flex items-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2 py-1.5 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/25 sm:text-xs"
            >
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              Kho & Gems
            </button>

            <button
              type="button"
              onClick={onOpenSpellShop}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-800 sm:text-xs"
            >
              <Wand2 className="h-3.5 w-3.5 text-pink-400" />
              Spell
            </button>

            <button
              type="button"
              onClick={onOpenTradeHistory}
              title="Lịch sử giao dịch"
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-800 sm:text-xs"
            >
              <History className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden lg:inline">Lịch sử</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'chat' ? 'none' : 'chat')}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold sm:text-xs ${
                activePanel === 'chat'
                  ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 text-purple-400" />
            </button>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 p-0.5">
              <MapPin className="ml-1 hidden h-3.5 w-3.5 text-emerald-400 sm:block" />
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMap(m.id)}
                  title={m.subtitle}
                  className={`rounded-lg px-2 py-1 text-[10px] font-semibold sm:text-[11px] ${
                    progress.selectedMapId === m.id
                      ? m.id === 'hell_abyss'
                        ? 'bg-rose-500 font-black text-white'
                        : m.id === 'christmas_wonderland'
                          ? 'bg-gradient-to-r from-cyan-400 to-sky-500 font-black text-slate-950'
                          : 'bg-emerald-500 font-bold text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {m.id === 'hell_abyss'
                    ? 'Tử Địa (+120G)'
                    : m.id === 'christmas_wonderland'
                      ? 'Xứ Tuyết (50W · +500 Candy)'
                      : m.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={isChristmasSelected}
              onClick={onToggleEndlessMode}
              title={
                isChristmasSelected
                  ? 'Map Giáng Sinh sử dụng chế độ 50 Wave + Boss Frost Skull Toilet'
                  : 'Bật/Tắt chế độ Endless Wave Vô Tận'
              }
              className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[10px] font-extrabold sm:text-[11px] ${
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

            <button
              type="button"
              onClick={onStartSoloBattle}
              disabled={progress.equippedUnits.length === 0}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black shadow-lg active:scale-95 disabled:opacity-50 sm:px-4 sm:text-sm ${
                isChristmasSelected
                  ? 'bg-gradient-to-r from-cyan-400 to-rose-400 text-slate-950 hover:brightness-110'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {isChristmasSelected ? 'VÀO NOEL 50W' : endlessMode ? 'VÀO ENDLESS' : 'VÀO TRẬN'}
            </button>
          </div>
        </div>
      </div>

      {/* Gacha Summon Result Modal */}
      {gachaResults && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-3">
          <div className="w-full max-w-xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-amber-400/60 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-black text-white sm:text-base">
                  KẾT QUẢ TRIỆU HỒI UNIT
                </h2>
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

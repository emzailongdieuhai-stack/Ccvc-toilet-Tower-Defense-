import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Gem, Layers, Mail, Megaphone, ShieldAlert, X } from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthGateOverlay } from './components/AuthGateOverlay';
import { BattleHUD } from './components/BattleHUD';
import { ChristmasRandomModal } from './components/ChristmasRandomModal';
import { LandscapeGuard } from './components/LandscapeGuard';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LobbyOverlay } from './components/LobbyOverlay';
import { MailboxModal } from './components/MailboxModal';
import { MinecraftEventModal } from './components/MinecraftEventModal';
import { SpellShopModal } from './components/SpellShopModal';
import { TradeHistoryModal } from './components/TradeHistoryModal';
import { TradeModal } from './components/TradeModal';
import { UnitGemsManagerModal } from './components/UnitGemsManagerModal';
import { auth, authPersistenceReady, signInWithGoogle, signOutGoogle } from './firebase';
import { soundEngine } from './game/audio';
import {
  createDefaultOwnedUnitsRecord,
  DAILY_GEMS_CAP,
  formatCompactDamage,
  MAX_EQUIP_SLOTS,
  MINECRAFT_CRATES,
  MINECRAFT_GRASS_PER_WAVE,
  MINECRAFT_WIN_GRASS_BLOCKS,
  rollMinecraftCrateUnit,
  UNITS,
} from './game/catalog';
import { acceptCookies, hasAcceptedCookies } from './game/cookieConsent';
import { FirestoreMultiplayerService } from './game/firestoreMultiplayer';
import { MultiplayerClient } from './game/multiplayer';
import {
  buildProfileSignature,
  buildUnitSignature,
  CloudPlayerSave,
  exportCloudSaveBackupJson,
  loadPlayerSaveFromFirestore,
  parseCloudSaveBackupJson,
  sanitizeCloudSavePayload,
  savePlayerProfileToFirestore,
  syncPlayerUnitsDiffToFirestore,
  syncPrivateAccountDoc,
} from './game/playerFirestore';
import {
  getDefaultMinecraftState,
  getDefaultProgress,
  hasMeaningfulProgress,
  hasMeaningfulSaveData,
  loadFullCloudSnapshotLocal,
  loadMinecraftState,
  loadProgress,
  saveFullCloudSnapshotLocal,
  saveMinecraftState,
  saveProgress,
} from './game/storage';
import { ThreeEngine } from './game/ThreeEngine';
import {
  ActiveWeatherState,
  AdminSessionInfo,
  AppNotification,
  BattleSnapshot,
  CandyWalletSnapshot,
  ChatMessage,
  ChristmasCrateType,
  ChristmasPassState,
  GachaResultItem,
  GameScreen,
  GlobalAnnouncement,
  GlobalAnnouncementTheme,
  InventoryItemRecord,
  LobbyZoneId,
  MapConfig,
  MinecraftCrateType,
  MinecraftEventState,
  OnlinePlayerSummary,
  OnlineRoomSummary,
  PlayerProgress,
  SpellId,
  TradeSessionSnapshot,
  UnitBattleOverride,
  UnitId,
  WalletSnapshot,
} from './game/types';

function computeUnitBattleOverrides(
  items: InventoryItemRecord[],
): Partial<Record<UnitId, UnitBattleOverride>> {
  const map: Partial<Record<UnitId, UnitBattleOverride>> = {};
  for (const item of items) {
    const prev = map[item.unitId];
    const nextLv = Math.max(prev?.levelBonus ?? 1, item.level);
    let nextCd = prev?.attackCooldownSec ?? null;
    if (item.attackCooldownSec && item.attackCooldownSec > 0) {
      nextCd = nextCd === null ? item.attackCooldownSec : Math.min(nextCd, item.attackCooldownSec);
    }
    map[item.unitId] = {
      levelBonus: nextLv,
      attackCooldownSec: nextCd,
    };
  }
  return map;
}

const INITIAL_BATTLE_SNAPSHOT: BattleSnapshot = {
  status: 'idle',
  cash: 420,
  baseHp: 100,
  maxBaseHp: 100,
  wave: 0,
  totalWaves: 10,
  endlessMode: false,
  christmasMode: false,
  waveActive: false,
  enemiesRemaining: 0,
  earnedCoins: 0,
  earnedGems: 0,
  earnedCandy: 0,
  kills: 0,
  speedMultiplier: 1,
  autoWave: false,
  autoSkill: true,
  placingUnitId: null,
  selectedUnit: null,
  lastSkillBanner: null,
  skillCooldown: 0,
  skillMaxCooldown: 10,
  spellCooldowns: {
    meteor_strike: 0,
    time_freeze: 0,
    cash_boost: 0,
    heal_citadel: 0,
  },
  commanderBuffActive: false,
  activeBoss: null,
  announcement: null,
  isOnlineMatch: false,
  roomCode: null,
  teammatesCount: 1,
  mapId: 'city_avenue',
};

const INITIAL_WALLET: WalletSnapshot = {
  playerId: 'local',
  coins: 500,
  candy: 0,
  gemsAvailable: 0,
  gemsFrozen: 0,
  dailyEarned: 0,
  dailyCap: DAILY_GEMS_CAP,
  dailyCheckinClaimed: false,
  nextUnitIndex: 1,
  version: 1,
  spells: {
    meteor_strike: 0,
    time_freeze: 0,
    cash_boost: 0,
    heal_citadel: 0,
  },
};

const INITIAL_CANDY_WALLET: CandyWalletSnapshot = {
  playerId: 'local',
  candyBalance: 0,
  totalCandyEarned: 0,
  totalCandySpent: 0,
  christmasBestWave: 0,
  christmasWins: 0,
  updatedAt: 0,
};

const INITIAL_CHRISTMAS_PASS: ChristmasPassState = {
  points: 0,
  claimedTiers: [],
  purchasedShopUnits: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ThreeEngine | null>(null);
  const mpRef = useRef<MultiplayerClient | null>(null);
  const fsMpRef = useRef<FirestoreMultiplayerService | null>(null);
  const wsConnectedRef = useRef(false);

  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });
  const [screen, setScreen] = useState<GameScreen>('lobby');
  const [gachaResults, setGachaResults] = useState<GachaResultItem[] | null>(null);
  const [activeLobbyZone, setActiveLobbyZone] = useState<LobbyZoneId>(null);
  const [battleSnapshot, setBattleSnapshot] = useState<BattleSnapshot>(INITIAL_BATTLE_SNAPSHOT);

  // Online Multiplayer State
  const [wsConnected, setWsConnected] = useState(false);
  const [fsMpConnected, setFsMpConnected] = useState(false);
  wsConnectedRef.current = wsConnected;
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayerSummary[]>([]);
  const [onlineRooms, setOnlineRooms] = useState<OnlineRoomSummary[]>([]);
  const [currentRoom, setCurrentRoom] = useState<OnlineRoomSummary | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Wallet, Inventory, Trade & Spells State
  const [wallet, setWallet] = useState<WalletSnapshot>(INITIAL_WALLET);
  const [inventory, setInventory] = useState<InventoryItemRecord[]>([]);
  const [activeTrade, setActiveTrade] = useState<TradeSessionSnapshot | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<TradeSessionSnapshot | null>(null);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [tradeBusy, setTradeBusy] = useState(false);
  const [showSpellShop, setShowSpellShop] = useState(false);
  const [spellShopError, setSpellShopError] = useState<string | null>(null);
  const [showTradeHistory, setShowTradeHistory] = useState(false);
  const [showUnitGemsManager, setShowUnitGemsManager] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Hidden Admin, Mailbox, Endless & Leaderboard State
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showMailbox, setShowMailbox] = useState(false);
  const [unreadMailCount, setUnreadMailCount] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showChristmasModal, setShowChristmasModal] = useState(false);
  const [showMinecraftModal, setShowMinecraftModal] = useState(false);
  const [mcCutscene, setMcCutscene] = useState<{
    active: boolean;
    phase: number;
    caption: string | null;
  }>({ active: false, phase: 0, caption: null });
  const [mcState, setMcState] = useState<MinecraftEventState>(() => getDefaultMinecraftState());
  const mcStateRef = useRef<MinecraftEventState>(mcState);
  mcStateRef.current = mcState;
  const [candyWallet, setCandyWallet] = useState<CandyWalletSnapshot>(INITIAL_CANDY_WALLET);
  const [christmasPass, setChristmasPass] = useState<ChristmasPassState>(INITIAL_CHRISTMAS_PASS);
  const [bgmEnabled, setBgmEnabled] = useState(() => soundEngine.isBgmEnabled());
  const [endlessMode, setEndlessMode] = useState(false);
  const [gachaBusy, setGachaBusy] = useState(false);
  const [gachaError, setGachaError] = useState<string | null>(null);
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);
  const [activeWeather, setActiveWeather] = useState<ActiveWeatherState | null>(null);
  const [globalAnnouncement, setGlobalAnnouncement] = useState<GlobalAnnouncement | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cookieAccepted, setCookieAccepted] = useState(() => hasAcceptedCookies());
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<number | null>(null);
  const [cloudRetryTick, setCloudRetryTick] = useState(0);

  const rewardBankedRef = useRef(false);
  const matchTokenRef = useRef<string | null>(null);
  const endlessMatchRef = useRef(false);
  const prevLobbyZoneRef = useRef<LobbyZoneId>(null);
  const inventoryRef = useRef<InventoryItemRecord[]>([]);
  inventoryRef.current = inventory;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const walletRef = useRef(wallet);
  walletRef.current = wallet;
  const candyWalletRef = useRef(candyWallet);
  candyWalletRef.current = candyWallet;
  const christmasPassRef = useRef(christmasPass);
  christmasPassRef.current = christmasPass;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const currentRoomRef = useRef(currentRoom);
  currentRoomRef.current = currentRoom;
  const firebaseUserRef = useRef<User | null>(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const cookieAcceptedRef = useRef(cookieAccepted);
  cookieAcceptedRef.current = cookieAccepted;
  const cloudReadyRef = useRef(cloudReady);
  cloudReadyRef.current = cloudReady;

  const cloudSaveRef = useRef<CloudPlayerSave | null>(null);
  const cloudLoadStatusRef = useRef<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const profileExistsRef = useRef(false);
  const allowMassUnitDeleteRef = useRef(false);
  const lastProfileSigRef = useRef('');
  const lastUnitsSigRef = useRef<Map<string, string>>(new Map());
  const saveTimerRef = useRef<number | null>(null);
  const retrySaveTimerRef = useRef<number | null>(null);
  const retrySaveAttemptRef = useRef(0);
  const savingInFlightRef = useRef(false);

  const pushNotification = useCallback(
    (kind: AppNotification['kind'], title: string, detail: string) => {
      const id = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setNotifications((prev) => [{ id, kind, title, detail, ts: Date.now() }, ...prev].slice(0, 4));
      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }, 4500);
    },
    [],
  );

  const updateProgress = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next, firebaseUserRef.current?.uid, firebaseUserRef.current?.email);
      return next;
    });
  }, []);

  const syncWalletToProgress = useCallback(
    (w: WalletSnapshot) => {
      setWallet(w);
      updateProgress((prev) => ({
        ...prev,
        coins: w.coins,
        gems: w.gemsAvailable,
        ownedSpells: { ...w.spells },
      }));
    },
    [updateProgress],
  );

  const syncInventoryOwned = useCallback(
    (items: InventoryItemRecord[]) => {
      setInventory(items);
      updateProgress((prev) => {
        const nextOwned = { ...prev.ownedUnits };
        for (const item of items) {
          nextOwned[item.unitId] = Math.max(nextOwned[item.unitId] || 0, 1);
        }
        return { ...prev, ownedUnits: nextOwned };
      });
    },
    [updateProgress],
  );

  const buildLiveCloudSavePayload = useCallback((uid: string): CloudPlayerSave => {
    const p = progressRef.current;
    const w = walletRef.current;
    const cw = candyWalletRef.current;
    const cp = christmasPassRef.current;
    const inv = inventoryRef.current;
    return {
      ownerUid: uid,
      playerName: p.playerName,
      coins: w.coins,
      gemsAvailable: w.gemsAvailable,
      candyBalance: cw.candyBalance,
      totalCandyEarned: cw.totalCandyEarned,
      totalCandySpent: cw.totalCandySpent,
      dailyEarned: w.dailyEarned,
      dailyCheckinClaimed: w.dailyCheckinClaimed,
      nextUnitIndex: w.nextUnitIndex,
      bestWave: p.bestWave,
      christmasBestWave: cw.christmasBestWave,
      christmasWins: cw.christmasWins,
      totalWins: p.totalWins,
      selectedMapId: p.selectedMapId,
      equippedUnits: p.equippedUnits,
      spells: { ...w.spells },
      christmasPassPoints: cp.points,
      christmasClaimedTiers: [...cp.claimedTiers],
      christmasPurchasedShop: [...cp.purchasedShopUnits],
      muted: p.muted,
      units: [...inv],
    };
  }, []);

  const flushCloudSave = useCallback(async (forceNow = false): Promise<boolean> => {
    const user = firebaseUserRef.current;
    if (!user || !cookieAcceptedRef.current || !cloudReadyRef.current) {
      return false;
    }
    if (cloudLoadStatusRef.current !== 'loaded') {
      return false;
    }
    if (savingInFlightRef.current) {
      return false;
    }
    const uid = user.uid;
    const p = progressRef.current;
    const w = walletRef.current;
    const cw = candyWalletRef.current;
    const cp = christmasPassRef.current;
    const inv = inventoryRef.current;

    const livePayload = buildLiveCloudSavePayload(uid);
    saveFullCloudSnapshotLocal(uid, user.email, livePayload as unknown as Record<string, unknown>);

    const nextSig = buildProfileSignature({
      uid,
      progress: p,
      wallet: w,
      candyWallet: cw,
      christmasPass: cp,
    });

    const unitsNeedSync =
      inv.length !== lastUnitsSigRef.current.size ||
      inv.some((it) => lastUnitsSigRef.current.get(it.instanceId) !== buildUnitSignature(it));

    if (!forceNow && profileExistsRef.current && nextSig === lastProfileSigRef.current && !unitsNeedSync) {
      return true;
    }

    if (retrySaveTimerRef.current !== null) {
      window.clearTimeout(retrySaveTimerRef.current);
      retrySaveTimerRef.current = null;
    }

    savingInFlightRef.current = true;
    setCloudSyncing(true);
    try {
      if (forceNow || !profileExistsRef.current || nextSig !== lastProfileSigRef.current) {
        await savePlayerProfileToFirestore({
          user,
          progress: p,
          wallet: w,
          candyWallet: cw,
          christmasPass: cp,
          profileExists: profileExistsRef.current,
          cookieAccepted: true,
        });
        profileExistsRef.current = true;
        lastProfileSigRef.current = nextSig;
      }
      if (unitsNeedSync) {
        const allowMass = allowMassUnitDeleteRef.current;
        allowMassUnitDeleteRef.current = false;
        lastUnitsSigRef.current = await syncPlayerUnitsDiffToFirestore(
          uid,
          inv,
          lastUnitsSigRef.current,
          {
            allowMassDelete: allowMass,
            onChunkCommitted: (committed) => {
              lastUnitsSigRef.current = committed;
            },
          },
        );
      }
      cloudSaveRef.current = buildLiveCloudSavePayload(uid);
      retrySaveAttemptRef.current = 0;
      setCloudSyncError(null);
      setCloudLastSyncedAt(Date.now());
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi đồng bộ dữ liệu Cloud.';
      console.error('Failed to sync player save to Firestore:', err);
      setCloudSyncError(msg);
      const attempt = retrySaveAttemptRef.current;
      if (attempt < 4) {
        retrySaveAttemptRef.current = attempt + 1;
        const backoffMs = Math.min(12000, 1500 * Math.pow(2, attempt));
        retrySaveTimerRef.current = window.setTimeout(() => {
          retrySaveTimerRef.current = null;
          void flushCloudSave(true);
        }, backoffMs);
      }
      return false;
    } finally {
      savingInFlightRef.current = false;
      setCloudSyncing(false);
    }
  }, [buildLiveCloudSavePayload]);

  // Subscribe to Firebase Auth persistence state so signed-in users auto-enter immediately
  useEffect(() => {
    let active = true;
    let unsub: (() => void) | null = null;
    void authPersistenceReady.finally(() => {
      if (!active) return;
      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setAuthReady(true);
      });
    });
    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, []);

  // Initialize ThreeEngine once for the lifetime of App
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const mp = new MultiplayerClient();
    mpRef.current = mp;

    const engine = new ThreeEngine(container, {
      onBattleSnapshot: (snap) => setBattleSnapshot(snap),
      onWaveCleared: (waveReached, waveCoins, isEndless) => {
        updateProgress((prev) => ({
          ...prev,
          bestWave: Math.max(prev.bestWave, waveReached),
        }));
        const ticket = matchTokenRef.current;
        if (!ticket) return;
        mp.reportWaveCheckpoint(ticket, waveReached, waveCoins, isEndless)
          .then((res) => {
            syncWalletToProgress(res.wallet);
            if (res.milestoneGemsAwarded > 0 || res.milestoneCoinsAwarded > 0) {
              pushNotification(
                'gems',
                res.milestoneLabel || `Mốc Endless Wave ${waveReached}`,
                `+${res.milestoneCoinsAwarded.toLocaleString('vi-VN')} Xu · +${res.milestoneGemsAwarded} Gems`,
              );
            } else if (res.newRecord && isEndless) {
              pushNotification(
                'info',
                `Kỷ lục mới Wave ${res.bestWave}!`,
                'Thành tích đã được ghi lên Bảng Xếp Hạng.',
              );
            }
          })
          .catch(() => {});
      },
      onBattleEndReward: (unbankedCoins, waveReached, won) => {
        if (rewardBankedRef.current) return;
        rewardBankedRef.current = true;
        updateProgress((prev) => ({
          ...prev,
          bestWave: Math.max(prev.bestWave, waveReached),
          totalWins: prev.totalWins + (won ? 1 : 0),
        }));

        // Minecraft Overworld rewards + MC Part 2 teaser reveal on victory!
        if (progressRef.current.selectedMapId === 'minecraft_overworld') {
          const earnedGrass = won
            ? waveReached * MINECRAFT_GRASS_PER_WAVE + MINECRAFT_WIN_GRASS_BLOCKS
            : Math.min(280, waveReached * MINECRAFT_GRASS_PER_WAVE);
          setMcState((prev) => {
            const next: MinecraftEventState = {
              ...prev,
              grassBlocks: prev.grassBlocks + earnedGrass,
              totalGrassEarned: prev.totalGrassEarned + earnedGrass,
              bestWave: Math.max(prev.bestWave, waveReached),
              wins: prev.wins + (won ? 1 : 0),
              part2Revealed: prev.part2Revealed || won,
              part2FirstRevealedAt:
                prev.part2FirstRevealedAt || (won ? Date.now() : null),
              updatedAt: Date.now(),
            };
            saveMinecraftState(next, firebaseUserRef.current?.uid, firebaseUserRef.current?.email);
            return next;
          });
          if (earnedGrass > 0) {
            pushNotification(
              'unit',
              `+${earnedGrass} Grass Block (Minecraft Event)!`,
              won
                ? 'Đã chiến thắng Overworld! Một vết gãy bí ẩn đã xuất hiện...'
                : 'Dùng Grass Block để quay Rương hoặc mua Unit Minecraft.',
            );
          }
        }

        const ticket = matchTokenRef.current;
        matchTokenRef.current = null;
        if (ticket) {
          mp.completeMatchTicket(ticket, won, waveReached, unbankedCoins)
            .then((res) => {
              syncWalletToProgress(res.wallet);
              mp.getCandyBalance()
                .then((cRes) => {
                  setCandyWallet(cRes.candyWallet);
                  setChristmasPass(cRes.passState);
                })
                .catch(() => {});
              if (res.gemsAwarded > 0) {
                pushNotification(
                  'gems',
                  `+${res.gemsAwarded} Gems thưởng trận đấu`,
                  `Số dư mới: ${res.wallet.gemsAvailable.toLocaleString('vi-VN')} Gems`,
                );
              }
              if (res.candyAwarded > 0) {
                pushNotification(
                  'unit',
                  `+${res.candyAwarded} Candy Christmas!`,
                  `Tổng Candy: ${res.wallet.candy.toLocaleString('vi-VN')} Candy`,
                );
              }
            })
            .catch(() => {
              // ignore network errors on match close
            });
        }
      },
      onLobbyZoneChange: (zone) => setActiveLobbyZone(zone),
      onLocalMove: (x, z, yaw) => {
        fsMpRef.current?.sendMove(x, z, yaw);
      },
      onWeatherBossDefeated: (weatherEventId) => {
        mp.claimWeatherBossReward(weatherEventId)
          .then((res) => {
            syncWalletToProgress(res.wallet);
            pushNotification(
              'gems',
              `Hạ gục ${res.bossName}!`,
              `+${res.coinsAwarded.toLocaleString('vi-VN')} Coin & +${res.gemsAwarded.toLocaleString('vi-VN')} Gems (${res.weatherName})`,
            );
          })
          .catch(() => {});
      },
      onMcCutsceneChange: (state) => setMcCutscene(state),
      onMcCutsceneComplete: () => {
        setMcCutscene({ active: false, phase: 0, caption: null });
      },
      onOnlineAction: {
        unitPlace: (unit) => {
          void fsMpRef.current?.sendUnitPlace(unit);
        },
        unitUpgrade: (uid, level, totalInvested) => {
          void fsMpRef.current?.sendUnitUpgrade(uid, level, totalInvested);
        },
        unitTarget: (uid, mode) => {
          void fsMpRef.current?.sendUnitTarget(uid, mode);
        },
        unitSell: (uid) => {
          void fsMpRef.current?.sendUnitSell(uid);
        },
        unitSkill: (uid, x, z, skillIndex) => {
          void fsMpRef.current?.sendUnitSkill(uid, x, z, skillIndex);
        },
        waveStart: (wave) => {
          void fsMpRef.current?.sendWaveStart(wave);
        },
        speedToggle: (speed) => {
          void fsMpRef.current?.sendSpeedToggle(speed);
        },
        pulse: () => {
          void fsMpRef.current?.sendPulse();
        },
      },
    });
    engineRef.current = engine;
    engine.updateLobbyLoadout(progressRef.current.equippedUnits);

    const unsubStatus = mp.onStatus((c) => {
      wsConnectedRef.current = c;
      setWsConnected(c);
    });
    const unsubEvents = mp.onEvent((ev) => {
      if (ev.type === 'auth:error') {
        setAuthError(ev.error || 'Xác thực Google thất bại.');
      } else if (ev.type === 'welcome') {
        setLocalPlayerId(ev.playerId);
        if (ev.adminSession) {
          setAdminSession(ev.adminSession);
          setShowAdminPanel(true);
        } else {
          setAdminSession(null);
          setShowAdminPanel(false);
        }
        engine.setLocalIdentity(ev.playerId, progressRef.current.playerName);
        setUnreadMailCount(ev.unreadMailCount || 0);
        setActiveWeather(ev.activeWeather ?? null);
        setGlobalAnnouncement(ev.activeAnnouncement ?? null);
        engine.setWorldWeather(ev.activeWeather ?? null);

        if (cloudLoadStatusRef.current !== 'loaded') {
          setAuthError('Dữ liệu Cloud chưa sẵn sàng. Hãy thử kết nối lại.');
          return;
        }

        const hydrateSource: CloudPlayerSave | null = cloudReadyRef.current
          ? buildLiveCloudSavePayload(ev.playerId)
          : cloudSaveRef.current;

        const hydrateWithRetry = async (payload: CloudPlayerSave, attemptsLeft = 3) => {
          try {
            return await mp.hydratePlayerState(payload);
          } catch (err) {
            if (attemptsLeft <= 1) throw err;
            await new Promise((r) => window.setTimeout(r, (4 - attemptsLeft) * 900));
            return hydrateWithRetry(payload, attemptsLeft - 1);
          }
        };

        if (hydrateSource) {
          hydrateWithRetry(hydrateSource)
            .then((res) => {
              syncWalletToProgress(res.wallet);
              syncInventoryOwned(res.inventory);
              setCandyWallet(res.candyWallet);
              setChristmasPass(res.passState);
              lastProfileSigRef.current = buildProfileSignature({
                uid: ev.playerId,
                progress: {
                  ...progressRef.current,
                  coins: res.wallet.coins,
                  gems: res.wallet.gemsAvailable,
                  ownedSpells: { ...res.wallet.spells },
                },
                wallet: res.wallet,
                candyWallet: res.candyWallet,
                christmasPass: res.passState,
              });
              setAuthError(null);
              setCloudReady(true);
            })
            .catch((err) => {
              setCloudReady(false);
              setAuthError(
                err instanceof Error
                  ? `Không thể nạp dữ liệu cũ lên máy chủ (${err.message}). Dữ liệu Cloud được giữ nguyên — hãy bấm Thử Tải Lại.`
                  : 'Không thể nạp dữ liệu cũ lên máy chủ. Dữ liệu Cloud vẫn được bảo vệ.',
              );
            });
        } else if (hasMeaningfulProgress(progressRef.current)) {
          const localP = progressRef.current;
          const seedSave: CloudPlayerSave = {
            ownerUid: ev.playerId,
            playerName: localP.playerName,
            coins: localP.coins,
            gemsAvailable: localP.gems,
            candyBalance: 0,
            totalCandyEarned: 0,
            totalCandySpent: 0,
            dailyEarned: 0,
            dailyCheckinClaimed: false,
            nextUnitIndex: 1,
            bestWave: localP.bestWave,
            christmasBestWave: 0,
            christmasWins: 0,
            totalWins: localP.totalWins,
            selectedMapId: localP.selectedMapId,
            equippedUnits: localP.equippedUnits,
            spells: { ...localP.ownedSpells },
            christmasPassPoints: 0,
            christmasClaimedTiers: [],
            christmasPurchasedShop: [],
            muted: localP.muted,
            units: [],
          };
          hydrateWithRetry(seedSave)
            .then(async (res) => {
              try {
                const synced = await mp.syncInitialUnits(localP.ownedUnits);
                syncWalletToProgress(synced.wallet);
                syncInventoryOwned(synced.inventory);
              } catch {
                syncWalletToProgress(res.wallet);
                syncInventoryOwned(res.inventory);
              }
              setCandyWallet(res.candyWallet);
              setChristmasPass(res.passState);
              setAuthError(null);
              setCloudReady(true);
            })
            .catch((err) => {
              setCloudReady(false);
              setAuthError(
                err instanceof Error
                  ? `Không thể đồng bộ dữ liệu khởi tạo (${err.message}). Hãy bấm Thử Tải Lại.`
                  : 'Không thể đồng bộ dữ liệu khởi tạo lên máy chủ.',
              );
            });
        } else {
          syncWalletToProgress(ev.wallet);
          syncInventoryOwned(ev.inventory);
          mp.getCandyBalance()
            .then((res) => {
              setCandyWallet(res.candyWallet);
              setChristmasPass(res.passState);
              setAuthError(null);
              setCloudReady(true);
            })
            .catch(() => {
              // Fresh brand-new account: safe to finish initialization even if optional candy balance call retried
              setCloudReady(true);
            });
        }
      } else if (
        ev.type === 'player:joined' ||
        ev.type === 'player:updated' ||
        ev.type === 'player:moved' ||
        ev.type === 'player:left' ||
        ev.type === 'rooms:list' ||
        ev.type === 'room:joined' ||
        ev.type === 'room:update' ||
        ev.type === 'room:left' ||
        ev.type === 'room:error' ||
        ev.type === 'match:started' ||
        ev.type === 'match:unit_placed' ||
        ev.type === 'match:unit_upgraded' ||
        ev.type === 'match:unit_targeted' ||
        ev.type === 'match:unit_sold' ||
        ev.type === 'match:unit_skill' ||
        ev.type === 'match:wave_started' ||
        ev.type === 'match:speed_changed' ||
        ev.type === 'match:commander_pulse' ||
        ev.type === 'chat:msg'
      ) {
        // Unified live multiplayer (presence, rooms, units, waves, chat) is powered directly by FirestoreMultiplayerService.
        return;
      } else if (ev.type === 'chat:system_private') {
        pushNotification('info', 'Thông báo riêng tư', ev.text);
      } else if (ev.type === 'admin:unlocked') {
        setAdminSession(ev.session);
        setShowAdminPanel(true);
        pushNotification(
          'info',
          'Đã kích hoạt Admin Panel',
          'Bảng quản trị ẩn chỉ hiển thị cho riêng bạn.',
        );
      } else if (ev.type === 'admin:add_money') {
        if (ev.playerId === mp.playerId) {
          engine.addBattleCash(ev.amount, ev.reason);
          const absAmt = Math.abs(ev.amount);
          const amtLabel =
            absAmt >= 1_000_000 ? formatCompactDamage(absAmt) : absAmt.toLocaleString('vi-VN');
          pushNotification(
            'info',
            `Admin ${ev.amount >= 0 ? 'bơm' : 'trừ'} $${amtLabel}`,
            ev.reason || 'Tiền đặt & nâng cấp Unit đã được cộng.',
          );
        }
      } else if (ev.type === 'trade:invited') {
        setTradeError(null);
        if (ev.trade.sideB.playerId === mp.playerId) {
          setIncomingTrade(ev.trade);
        } else {
          setActiveTrade(ev.trade);
        }
      } else if (ev.type === 'trade:state') {
        setIncomingTrade(null);
        setActiveTrade(ev.trade);
        mp.fetchWalletAndInventory()
          .then((res) => {
            syncWalletToProgress(res.wallet);
            syncInventoryOwned(res.inventory);
          })
          .catch(() => {});
      } else if (ev.type === 'trade:closed') {
        setIncomingTrade((prev) => (prev?.id === ev.trade.id ? null : prev));
        setActiveTrade((prev) =>
          prev?.id === ev.trade.id || ev.trade.status === 'COMPLETED' ? ev.trade : prev,
        );
        mp.fetchWalletAndInventory()
          .then((res) => {
            syncWalletToProgress(res.wallet);
            syncInventoryOwned(res.inventory);
            if (ev.trade.status === 'COMPLETED') {
              pushNotification(
                'unit',
                'Giao dịch hoàn tất!',
                `Kho Unit Index và Ví Gems (${res.wallet.gemsAvailable.toLocaleString('vi-VN')}G) đã được cập nhật.`,
              );
            }
          })
          .catch(() => {});
      } else if (ev.type === 'wallet:updated') {
        if (ev.playerId === mp.playerId) {
          syncWalletToProgress(ev.wallet);
          mp.getCandyBalance()
            .then((res) => {
              setCandyWallet(res.candyWallet);
              setChristmasPass(res.passState);
            })
            .catch(() => {});
        }
      } else if (ev.type === 'inventory:updated') {
        if (ev.playerId === mp.playerId) {
          mp.fetchWalletAndInventory()
            .then((res) => {
              syncWalletToProgress(res.wallet);
              syncInventoryOwned(res.inventory);
            })
            .catch(() => {});
        }
      } else if (ev.type === 'mail:received') {
        setUnreadMailCount((c) => c + 1);
        pushNotification(
          'mail',
          `Thư mới: ${ev.mail.title}`,
          ev.mail.gems > 0 || ev.mail.coins > 0 || ev.mail.units.length > 0
            ? 'Có phần thưởng đính kèm! Mở Hộp Thư để nhận.'
            : ev.mail.body,
        );
      } else if (ev.type === 'weather:updated') {
        setActiveWeather(ev.weather);
        engine.setWorldWeather(ev.weather);
        if (ev.weather) {
          pushNotification(
            'info',
            `Thời tiết: ${ev.weather.def.name}`,
            (ev.weather.def.spawnsBossHp ?? 0) > 0
              ? 'Boss 50M HP xuất hiện trong trận! Hạ gục để nhận +50,000 Coin & +1,000 Gems.'
              : ev.weather.def.description,
          );
        } else {
          pushNotification('info', 'Thời tiết đã kết thúc', 'Bầu trời trở lại trạng thái bình thường.');
        }
      } else if (ev.type === 'announcement:global') {
        setGlobalAnnouncement(ev.announcement);
      } else if (ev.type === 'player:moderated') {
        if (ev.playerId === mp.playerId && (ev.action === 'kick' || ev.action === 'ban')) {
          mp.clearAdminToken();
          setAdminSession(null);
          setShowAdminPanel(false);
          setModerationNotice(
            `${ev.action === 'ban' ? 'Tài khoản/IP đã bị khóa' : 'Bạn đã bị kick khỏi máy chủ'}: ${ev.reason}`,
          );
        }
      }
    });

    return () => {
      unsubStatus();
      unsubEvents();
      mp.dispose();
      engine.dispose();
      mpRef.current = null;
      engineRef.current = null;
    };
  }, [buildLiveCloudSavePayload, pushNotification, syncInventoryOwned, syncWalletToProgress, updateProgress]);

  // Built-in Firestore Multiplayer — always active immediately on sign-in (works identically on AI Studio & Cloudflare Workers with zero setup)
  useEffect(() => {
    if (!firebaseUser || !cookieAccepted) {
      if (fsMpRef.current) {
        fsMpRef.current.dispose();
        fsMpRef.current = null;
        setFsMpConnected(false);
      }
      return;
    }

    const engine = engineRef.current;
    const fsMp = new FirestoreMultiplayerService({
      onStatus: (connected) => setFsMpConnected(connected),
      onPlayers: (players) => {
        setOnlinePlayers(players);
        setLocalPlayerId(firebaseUser.uid);
        engineRef.current?.setLocalIdentity(firebaseUser.uid, progressRef.current.playerName);
        engineRef.current?.syncRemotePlayers(players, firebaseUser.uid);
      },
      onRooms: (rooms) => setOnlineRooms(rooms),
      onChatHistory: (msgs) => setChatMessages(msgs),
      onChatMessage: (msg) => setChatMessages((prev) => [...prev.slice(-34), msg]),
      onRoomJoined: (room, units, _wave, speedMultiplier) => {
        setRoomError(null);
        setCurrentRoom(room);
        if (room.status === 'playing') {
          const isEndless = Boolean(room.endlessMode);
          endlessMatchRef.current = isEndless;
          rewardBankedRef.current = false;
          setGachaResults(null);
          setScreen('playing');
          engineRef.current?.setScreen(
            'playing',
            progressRef.current.equippedUnits,
            room.mapId,
            true,
            room.code,
            room.players.length,
            isEndless,
            computeUnitBattleOverrides(inventoryRef.current),
          );
          units.forEach((u) => engineRef.current?.applyRemoteUnitPlace(u));
          if (speedMultiplier) engineRef.current?.toggleSpeed(true, speedMultiplier);
        }
      },
      onRoomUpdate: (room) => setCurrentRoom(room),
      onRoomLeft: () => setCurrentRoom(null),
      onRoomError: (err) => setRoomError(err),
      onMatchStarted: (room, mapId, isEndless) => {
        endlessMatchRef.current = isEndless;
        setCurrentRoom(room);
        rewardBankedRef.current = false;
        setGachaResults(null);
        setScreen('playing');
        engineRef.current?.setScreen(
          'playing',
          progressRef.current.equippedUnits,
          mapId,
          true,
          room.code,
          room.players.length,
          isEndless,
          computeUnitBattleOverrides(inventoryRef.current),
        );
      },
      onPlayerMoved: (id, x, z, yaw) => {
        engineRef.current?.moveRemotePlayer(id, x, z, yaw);
      },
      onUnitPlaced: (unit) => engineRef.current?.applyRemoteUnitPlace(unit),
      onUnitUpgraded: (uid, level, totalInvested) =>
        engineRef.current?.applyRemoteUnitUpgrade(uid, level, totalInvested),
      onUnitTargeted: (uid, mode) => engineRef.current?.applyRemoteUnitTarget(uid, mode),
      onUnitSold: (uid) => engineRef.current?.applyRemoteUnitSell(uid),
      onUnitSkill: (uid, x, z, skillIndex) =>
        engineRef.current?.applyRemoteUnitSkill(uid, x, z, skillIndex),
      onWaveStarted: (wave) => engineRef.current?.startNextWave(true, wave),
      onSpeedChanged: (speed) => engineRef.current?.toggleSpeed(true, speed),
      onCommanderPulse: (_pid, x, z) => engineRef.current?.applyRemotePulse(x, z),
    });
    fsMpRef.current = fsMp;
    if (engine) {
      engine.setLocalIdentity(firebaseUser.uid, progressRef.current.playerName);
    }
    fsMp.start(firebaseUser, progressRef.current.playerName);

    return () => {
      if (fsMpRef.current === fsMp) {
        fsMp.dispose();
        fsMpRef.current = null;
        setFsMpConnected(false);
      }
    };
  }, [firebaseUser, cookieAccepted]);

  // Periodically sync host match stats (wave, baseHp, score, kills) during online matches
  useEffect(() => {
    if (screen !== 'playing' || !currentRoom || !fsMpRef.current?.isConnected) return;
    void fsMpRef.current.syncMatchStats({
      wave: battleSnapshot.wave,
      baseHp: battleSnapshot.baseHp,
      score: battleSnapshot.kills * 100 + battleSnapshot.wave * 250,
      kills: battleSnapshot.kills,
    });
  }, [screen, currentRoom, battleSnapshot.wave, battleSnapshot.baseHp, battleSnapshot.kills]);

  // Keep engine synced & auto-expire server Weather / Global Announcement timers
  useEffect(() => {
    engineRef.current?.setWorldWeather(activeWeather);
  }, [activeWeather]);

  useEffect(() => {
    if (!activeWeather && !globalAnnouncement) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      if (activeWeather && activeWeather.expiresAt <= now) {
        setActiveWeather(null);
      }
      if (globalAnnouncement && globalAnnouncement.expiresAt <= now) {
        setGlobalAnnouncement(null);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeWeather, globalAnnouncement]);

  // Load player's saved Firestore data & authenticate WebSocket when Google + Cookie ready
  useEffect(() => {
    const mp = mpRef.current;
    if (!mp) return;

    setCloudReady(false);
    setCloudSyncError(null);
    cloudLoadStatusRef.current = 'idle';
    profileExistsRef.current = false;
    allowMassUnitDeleteRef.current = false;
    lastProfileSigRef.current = '';
    lastUnitsSigRef.current = new Map();
    cloudSaveRef.current = null;

    if (!authReady || !firebaseUser || !cookieAccepted) {
      mp.dispose();
      setLocalPlayerId(null);
      return;
    }

    let cancelled = false;
    cloudLoadStatusRef.current = 'loading';
    const cached = loadProgress(firebaseUser.uid, firebaseUser.displayName, firebaseUser.email);
    soundEngine.setMuted(cached.muted);
    setProgress(cached);
    setMcState(loadMinecraftState(firebaseUser.uid, firebaseUser.email));

    (async () => {
      try {
        const remoteSave = await loadPlayerSaveFromFirestore(firebaseUser.uid);
        if (cancelled) return;

        let effectiveSave = remoteSave;
        profileExistsRef.current = Boolean(remoteSave);

        if (!remoteSave || !hasMeaningfulSaveData(remoteSave as unknown as Record<string, unknown>)) {
          const localSnapshot = loadFullCloudSnapshotLocal(firebaseUser.uid, firebaseUser.email);
          if (localSnapshot && hasMeaningfulSaveData(localSnapshot.save)) {
            effectiveSave = sanitizeCloudSavePayload(
              firebaseUser.uid,
              localSnapshot.save,
              firebaseUser.displayName,
            );
          }
        }

        cloudSaveRef.current = effectiveSave;
        cloudLoadStatusRef.current = 'loaded';
        setAuthError(null);

        if (effectiveSave) {
          const nextOwned = createDefaultOwnedUnitsRecord();
          for (const item of effectiveSave.units) {
            nextOwned[item.unitId] = (nextOwned[item.unitId] || 0) + 1;
          }
          const restoredProgress: PlayerProgress = {
            playerName: effectiveSave.playerName,
            coins: effectiveSave.coins,
            gems: effectiveSave.gemsAvailable,
            ownedUnits: nextOwned,
            ownedSpells: { ...effectiveSave.spells },
            equippedUnits: effectiveSave.equippedUnits,
            selectedMapId: effectiveSave.selectedMapId,
            bestWave: effectiveSave.bestWave,
            totalWins: effectiveSave.totalWins,
            muted: effectiveSave.muted,
          };
          soundEngine.setMuted(restoredProgress.muted);
          setProgress(restoredProgress);
          saveProgress(restoredProgress, firebaseUser.uid, firebaseUser.email);

          const unitSigs = new Map<string, string>();
          if (remoteSave) {
            for (const item of remoteSave.units) {
              unitSigs.set(item.instanceId, buildUnitSignature(item));
            }
          }
          lastUnitsSigRef.current = unitSigs;

          void syncPrivateAccountDoc(firebaseUser, true).catch(() => {});
          setWallet({
            playerId: firebaseUser.uid,
            coins: effectiveSave.coins,
            gemsAvailable: effectiveSave.gemsAvailable,
            gemsFrozen: 0,
            candy: effectiveSave.candyBalance,
            dailyEarned: effectiveSave.dailyEarned,
            dailyCap: DAILY_GEMS_CAP,
            dailyCheckinClaimed: effectiveSave.dailyCheckinClaimed,
            nextUnitIndex: effectiveSave.nextUnitIndex,
            version: 1,
            spells: { ...effectiveSave.spells },
          });
          setInventory([...effectiveSave.units]);
          setCandyWallet({
            playerId: firebaseUser.uid,
            candyBalance: effectiveSave.candyBalance,
            totalCandyEarned: effectiveSave.totalCandyEarned,
            totalCandySpent: effectiveSave.totalCandySpent,
            christmasBestWave: effectiveSave.christmasBestWave,
            christmasWins: effectiveSave.christmasWins,
            updatedAt: Date.now(),
          });
          setChristmasPass({
            points: effectiveSave.christmasPassPoints,
            claimedTiers: [...effectiveSave.christmasClaimedTiers],
            purchasedShopUnits: [...effectiveSave.christmasPurchasedShop],
          });
          mp.connect(restoredProgress.playerName, () => firebaseUser.getIdToken());
        } else {
          const fallbackSeed = hasMeaningfulProgress(cached) ? cached : getDefaultProgress(firebaseUser.displayName);
          mp.connect(fallbackSeed.playerName, () => firebaseUser.getIdToken());
        }
        // Static hosting fallback (e.g., Cloudflare Workers without /ws backend):
        // allow direct Firestore auto-save after 2.5s if WebSocket welcome never arrives.
        window.setTimeout(() => {
          if (!cancelled && !mp.connected && cloudLoadStatusRef.current === 'loaded') {
            setCloudReady(true);
          }
        }, 2500);
      } catch (err) {
        if (!cancelled) {
          cloudLoadStatusRef.current = 'error';
          setCloudReady(false);
          setAuthError(
            err instanceof Error
              ? `Không thể đọc dữ liệu Cloud (${err.message}). Dữ liệu cũ vẫn an toàn — bấm Thử Tải Lại.`
              : 'Không thể tải dữ liệu người chơi từ Cloud.',
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, cookieAccepted, cloudRetryTick]);

  // Debounced auto-save to Firestore whenever player state changes
  useEffect(() => {
    if (!cloudReady || !firebaseUser || !cookieAccepted) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    const delayMs = profileExistsRef.current ? 150 : 80;
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void flushCloudSave();
    }, delayMs);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [cloudReady, firebaseUser, cookieAccepted, progress, wallet, inventory, candyWallet, christmasPass, flushCloudSave]);

  // Flush pending cloud save when tab goes hidden or page closes
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        void flushCloudSave();
      }
    };
    const onBeforeUnload = () => {
      void flushCloudSave();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onBeforeUnload);
      if (retrySaveTimerRef.current !== null) {
        window.clearTimeout(retrySaveTimerRef.current);
        retrySaveTimerRef.current = null;
      }
    };
  }, [flushCloudSave]);

  useEffect(() => {
    if (screen === 'lobby') {
      engineRef.current?.updateLobbyLoadout(progress.equippedUnits);
    }
  }, [progress.equippedUnits, screen]);

  // Auto-open Christmas Random UI when walking into the Christmas zone
  useEffect(() => {
    if (
      screen === 'lobby' &&
      activeLobbyZone === 'christmas_gacha' &&
      prevLobbyZoneRef.current !== 'christmas_gacha'
    ) {
      setShowChristmasModal(true);
    }
    prevLobbyZoneRef.current = activeLobbyZone;
  }, [activeLobbyZone, screen]);

  // Christmas Lobby Background Music lifecycle
  useEffect(() => {
    if (screen === 'lobby' && !progress.muted && bgmEnabled) {
      soundEngine.startChristmasBgm();
      const wakeAudio = () => {
        if (screenRef.current === 'lobby' && !progressRef.current.muted && soundEngine.isBgmEnabled()) {
          soundEngine.startChristmasBgm();
        }
      };
      window.addEventListener('pointerdown', wakeAudio, { once: true });
      window.addEventListener('keydown', wakeAudio, { once: true });
      return () => {
        window.removeEventListener('pointerdown', wakeAudio);
        window.removeEventListener('keydown', wakeAudio);
      };
    }
    soundEngine.stopChristmasBgm();
    return undefined;
  }, [screen, progress.muted, bgmEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== 'playing') return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < 5) {
        const uid = progressRef.current.equippedUnits[idx];
        if (uid) {
          engineRef.current?.setPlacingUnit(uid);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleRollGacha = async (count: 1 | 5) => {
    if (!mpRef.current || gachaBusy) return;
    setGachaError(null);
    setGachaBusy(true);
    soundEngine.playGachaSpin();
    const idempotencyKey = `roll_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      const res = await mpRef.current.rollCoinsRandom(count, idempotencyKey);
      syncWalletToProgress(res.wallet);
      syncInventoryOwned(res.inventory);
      setGachaResults(res.results);

      if (res.createdItems.length > 0) {
        const newest = res.createdItems[res.createdItems.length - 1];
        pushNotification(
          'unit',
          `Quay Random -${res.cost} Xu`,
          `Nhận ${res.createdItems.length} Unit (${newest.unitIndex} ${newest.name}) · Còn ${res.balanceAfter.toLocaleString('vi-VN')} Xu`,
        );
      }

      const hasHigh = res.createdItems.some(
        (u) =>
          u.rarity === 'epic' ||
          u.rarity === 'mythic' ||
          u.rarity === 'special' ||
          u.rarity === 'secret' ||
          u.rarity === 'divine' ||
          u.rarity === 'super_divine' ||
          u.rarity === 'error',
      );
      setTimeout(() => {
        soundEngine.playGachaReveal(hasHigh);
      }, 150);
    } catch (err) {
      setGachaError(err instanceof Error ? err.message : 'Không thể quay Random Unit.');
    } finally {
      setGachaBusy(false);
    }
  };

  const handleRollGemGacha = async (count: 1 | 5) => {
    if (!mpRef.current || gachaBusy) return;
    setGachaError(null);
    setGachaBusy(true);
    soundEngine.playGachaSpin();
    const idempotencyKey = `gemroll_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      const res = await mpRef.current.rollGemsRandom(count, idempotencyKey);
      syncWalletToProgress(res.wallet);
      syncInventoryOwned(res.inventory);
      setGachaResults(res.results);

      if (res.createdItems.length > 0) {
        const newest = res.createdItems[res.createdItems.length - 1];
        pushNotification(
          'unit',
          `Quay Gems -${res.cost} Gems`,
          `Nhận ${res.createdItems.length} Unit (${newest.unitIndex} ${newest.name}) · Còn ${res.balanceAfter.toLocaleString('vi-VN')} Gems`,
        );
      }

      const hasHigh = res.createdItems.some(
        (u) =>
          u.unitId === 'dj_tv_man' ||
          u.unitId === 'titan_fanman' ||
          u.rarity === 'godly' ||
          u.rarity === 'mythic' ||
          u.rarity === 'special' ||
          u.rarity === 'divine' ||
          u.rarity === 'super_divine' ||
          u.rarity === 'error',
      );
      setTimeout(() => {
        soundEngine.playGachaReveal(hasHigh);
      }, 150);
    } catch (err) {
      setGachaError(err instanceof Error ? err.message : 'Không thể quay Random Gems.');
    } finally {
      setGachaBusy(false);
    }
  };

  const handleToggleEquip = (unitId: UnitId) => {
    updateProgress((prev) => {
      const exists = prev.equippedUnits.includes(unitId);
      if (exists) {
        return {
          ...prev,
          equippedUnits: prev.equippedUnits.filter((id) => id !== unitId),
        };
      }
      if (prev.equippedUnits.length >= MAX_EQUIP_SLOTS) {
        return {
          ...prev,
          equippedUnits: [...prev.equippedUnits.slice(0, MAX_EQUIP_SLOTS - 1), unitId],
        };
      }
      return { ...prev, equippedUnits: [...prev.equippedUnits, unitId] };
    });
  };

  const handleSetEquippedUnits = (unitIds: UnitId[]) => {
    updateProgress((prev) => {
      const next = unitIds
        .filter((id) => (prev.ownedUnits[id] || 0) > 0)
        .slice(0, MAX_EQUIP_SLOTS);
      return { ...prev, equippedUnits: next };
    });
  };

  const handleSelectMap = (mapId: MapConfig['id']) => {
    updateProgress((prev) => ({ ...prev, selectedMapId: mapId }));
  };

  const handleToggleMute = () => {
    updateProgress((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  };

  const handleToggleBgm = () => {
    setBgmEnabled((prev) => {
      const next = !prev;
      soundEngine.setBgmEnabled(next);
      if (next && screenRef.current === 'lobby' && !progressRef.current.muted) {
        soundEngine.startChristmasBgm();
      } else {
        soundEngine.stopChristmasBgm();
      }
      return next;
    });
  };

  const handleRollChristmasCrate = async (
    crateType: ChristmasCrateType,
    count: 1 | 5,
    requestId: string,
  ) => {
    if (!mpRef.current) throw new Error('Chưa kết nối máy chủ.');
    soundEngine.playGachaSpin();
    const res = await mpRef.current.rollChristmasUnit(crateType, count, requestId);
    syncWalletToProgress(res.wallet);
    setCandyWallet(res.candyWallet);
    syncInventoryOwned(res.inventory);

    const hasHigh = res.createdItems.some(
      (u) =>
        u.rarity === 'mythic' ||
        u.rarity === 'godly' ||
        u.rarity === 'ultimate' ||
        u.rarity === 'celestial',
    );
    window.setTimeout(() => {
      soundEngine.playGachaReveal(hasHigh);
    }, 150);

    if (res.createdItems.length > 0) {
      const newest = res.createdItems[res.createdItems.length - 1];
      pushNotification(
        'unit',
        `Quay Noel -${res.costCandy} Candy`,
        `Nhận ${res.createdItems.length} Unit (${newest.unitIndex} ${newest.name}) · Còn ${res.balanceAfter.toLocaleString('vi-VN')} Candy`,
      );
    }
    return res;
  };

  const handleClaimChristmasPass = async (tier: number) => {
    if (!mpRef.current) return;
    const res = await mpRef.current.claimChristmasPassTier(tier);
    syncWalletToProgress(res.wallet);
    setChristmasPass(res.passState);
    syncInventoryOwned(res.inventory);
    soundEngine.playGachaReveal(true);
    pushNotification(
      'unit',
      `Nhận Christmas Pass Tier ${tier}`,
      `Đã mở khóa ${res.item.unitIndex} ${res.item.name}!`,
    );
  };

  const handlePurchaseChristmasShop = async (unitId: UnitId, currency: 'candy' | 'gems') => {
    if (!mpRef.current) return;
    const res = await mpRef.current.purchaseChristmasShopUnit(unitId, currency);
    syncWalletToProgress(res.wallet);
    setCandyWallet(res.candyWallet);
    setChristmasPass(res.passState);
    syncInventoryOwned(res.inventory);
    soundEngine.playGachaReveal(true);
    pushNotification(
      'unit',
      `Mua thành công ${res.item.name}`,
      `Đã thêm ${res.item.unitIndex} vào Kho Unit Index.`,
    );
  };

  const handleUpdatePlayerName = (name: string) => {
    const clean = name.trim().slice(0, 18);
    if (!clean) return;
    updateProgress((prev) => ({ ...prev, playerName: clean }));
    mpRef.current?.setName(clean);
    fsMpRef.current?.setPlayerName(clean);
    const activePid = mpRef.current?.playerId || fsMpRef.current?.localPlayerId;
    if (activePid) {
      engineRef.current?.setLocalIdentity(activePid, clean);
    }
  };

  const handleStartSoloBattle = () => {
    if (progress.equippedUnits.length === 0) return;
    if (currentRoomRef.current) {
      void fsMpRef.current?.leaveRoom();
      setCurrentRoom(null);
    }
    const effectiveEndless =
      progress.selectedMapId === 'nightmare_realm' ||
      progress.selectedMapId === 'christmas_wonderland' ||
      progress.selectedMapId === 'minecraft_overworld'
        ? false
        : endlessMode;
    endlessMatchRef.current = effectiveEndless;
    rewardBankedRef.current = false;
    setGachaResults(null);
    setShowChristmasModal(false);
    setScreen('playing');
    mpRef.current
      ?.startMatchTicket(progress.selectedMapId, effectiveEndless)
      .then((res) => {
        matchTokenRef.current = res.matchToken;
      })
      .catch(() => {});
    engineRef.current?.setScreen(
      'playing',
      progress.equippedUnits,
      progress.selectedMapId,
      false,
      null,
      1,
      effectiveEndless,
      computeUnitBattleOverrides(inventoryRef.current),
    );
  };

  const handleRestartBattle = () => {
    const unbanked = engineRef.current?.getUnbankedCoins() || 0;
    const prevTicket = matchTokenRef.current;
    matchTokenRef.current = null;
    if (!rewardBankedRef.current && prevTicket && unbanked > 0) {
      mpRef.current
        ?.completeMatchTicket(prevTicket, false, Math.max(0, battleSnapshot.wave - 1), unbanked)
        .then((res) => syncWalletToProgress(res.wallet))
        .catch(() => {});
    }
    rewardBankedRef.current = false;
    mpRef.current
      ?.startMatchTicket(progressRef.current.selectedMapId, endlessMatchRef.current)
      .then((res) => {
        matchTokenRef.current = res.matchToken;
      })
      .catch(() => {});
    engineRef.current?.restartBattle();
  };

  const handleReturnToLobby = () => {
    const unbanked = engineRef.current?.getUnbankedCoins() || 0;
    const prevTicket = matchTokenRef.current;
    matchTokenRef.current = null;
    if (!rewardBankedRef.current && prevTicket) {
      rewardBankedRef.current = true;
      mpRef.current
        ?.completeMatchTicket(prevTicket, false, Math.max(0, battleSnapshot.wave - 1), unbanked)
        .then((res) => {
          syncWalletToProgress(res.wallet);
          mpRef.current
            ?.getCandyBalance()
            .then((cRes) => {
              setCandyWallet(cRes.candyWallet);
              setChristmasPass(cRes.passState);
            })
            .catch(() => {});
          if (res.candyAwarded > 0) {
            pushNotification(
              'unit',
              `+${res.candyAwarded} Candy Christmas!`,
              `Tổng Candy: ${res.wallet.candy.toLocaleString('vi-VN')} Candy`,
            );
          }
        })
        .catch(() => {});
    }
    if (currentRoomRef.current) {
      void fsMpRef.current?.leaveRoom();
      setCurrentRoom(null);
    }
    setScreen('lobby');
    engineRef.current?.setScreen(
      'lobby',
      progressRef.current.equippedUnits,
      progressRef.current.selectedMapId,
      false,
      null,
      1,
      false,
      {},
    );
    engineRef.current?.syncRemotePlayers(
      onlinePlayers,
      mpRef.current?.playerId || fsMpRef.current?.localPlayerId || null,
    );
  };

  // --- Trade & Spell Handlers ---

  const handleSendTradeInvite = async (target: string) => {
    if (!mpRef.current) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.inviteTrade(target);
      setActiveTrade(res.trade);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Không thể gửi lời mời trade.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleRespondTradeInvite = async (tradeId: string, accept: boolean) => {
    if (!mpRef.current) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.respondTrade(tradeId, accept);
      setIncomingTrade(null);
      if (accept) {
        setActiveTrade(res.trade);
      }
    } catch (err) {
      setIncomingTrade(null);
      setTradeError(err instanceof Error ? err.message : 'Không thể phản hồi lời mời.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleTradeAddItem = async (instanceId: string) => {
    if (!mpRef.current || !activeTrade) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.modifyTradeItem(activeTrade.id, 'add', instanceId);
      setActiveTrade(res.trade);
      setInventory(res.inventory);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Không thể thêm vật phẩm.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleTradeRemoveItem = async (instanceId: string) => {
    if (!mpRef.current || !activeTrade) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.modifyTradeItem(activeTrade.id, 'remove', instanceId);
      setActiveTrade(res.trade);
      setInventory(res.inventory);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Không thể gỡ vật phẩm.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleTradeSetGems = async (amount: number) => {
    if (!mpRef.current || !activeTrade) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.setTradeGems(activeTrade.id, amount);
      setActiveTrade(res.trade);
      syncWalletToProgress(res.wallet);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Không thể cập nhật số Gems.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleTradeSetLock = async (locked: boolean) => {
    if (!mpRef.current || !activeTrade) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.setTradeLock(activeTrade.id, locked);
      setActiveTrade(res.trade);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Không thể khóa giao dịch.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleTradeConfirm = async () => {
    if (!mpRef.current || !activeTrade) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.confirmTrade(activeTrade.id);
      setActiveTrade(res.trade);
      syncWalletToProgress(res.wallet);
      setInventory(res.inventory);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Không thể xác nhận giao dịch.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleTradeCancel = async () => {
    if (!mpRef.current || !activeTrade) return;
    setTradeError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.cancelTrade(activeTrade.id);
      setActiveTrade(res.trade);
      syncWalletToProgress(res.wallet);
      setInventory(res.inventory);
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : 'Lỗi khi hủy giao dịch.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleBuySpell = async (spellId: SpellId) => {
    if (!mpRef.current) return;
    setSpellShopError(null);
    setTradeBusy(true);
    try {
      const res = await mpRef.current.buySpell(spellId);
      syncWalletToProgress(res.wallet);
    } catch (err) {
      setSpellShopError(err instanceof Error ? err.message : 'Không thể mua Spell.');
    } finally {
      setTradeBusy(false);
    }
  };

  const handleCastSpell = async (spellId: SpellId) => {
    if (!mpRef.current || !engineRef.current) return;
    if ((wallet.spells[spellId] || 0) <= 0) return;
    const fired = engineRef.current.castSpell(spellId);
    if (!fired) return;
    try {
      const res = await mpRef.current.consumeSpell(spellId);
      syncWalletToProgress(res.wallet);
    } catch {
      // ignore if disconnected mid-cast
    }
  };

  // --- Unit Catalog Recruit, ACID Upgrade & Daily Check-in Handlers ---

  const handleRecruitUnit = async (unitId: UnitId) => {
    if (!mpRef.current) return;
    setTradeBusy(true);
    try {
      const res = await mpRef.current.recruitUnitWithGems(unitId);
      syncWalletToProgress(res.wallet);
      setInventory(res.inventory);
      updateProgress((prev) => ({
        ...prev,
        ownedUnits: {
          ...prev.ownedUnits,
          [res.item.unitId]: Math.max(prev.ownedUnits[res.item.unitId] || 0, 1),
        },
      }));
      pushNotification(
        'unit',
        `Chiêu mộ thành công ${res.item.unitIndex}`,
        `${res.item.name} (-${res.cost} Gems)`,
      );
    } finally {
      setTradeBusy(false);
    }
  };

  const handleUpgradeUnit = async (instanceId: string) => {
    if (!mpRef.current) return;
    setTradeBusy(true);
    try {
      const res = await mpRef.current.upgradeUnitWithGems(instanceId);
      syncWalletToProgress(res.wallet);
      setInventory(res.inventory);
      pushNotification(
        'unit',
        `Nâng cấp ${res.item.unitIndex} lên LV ${res.item.level}`,
        `${res.item.name} · DMG ${res.item.damage} (-${res.cost} Gems)`,
      );
    } finally {
      setTradeBusy(false);
    }
  };

  const handleClaimDailyCheckin = async () => {
    if (!mpRef.current) return;
    setTradeBusy(true);
    try {
      const res = await mpRef.current.claimDailyCheckin();
      syncWalletToProgress(res.wallet);
      pushNotification(
        'gems',
        `Điểm danh +${res.gemsAwarded} Gems`,
        `Số dư hiện tại: ${res.wallet.gemsAvailable.toLocaleString('vi-VN')} Gems`,
      );
    } finally {
      setTradeBusy(false);
    }
  };

  const handleGoogleLoginAndAcceptCookies = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      acceptCookies();
      setCookieAccepted(true);
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError('Firebase: Error (auth/unauthorized-domain). Hãy thêm domain website này vào Firebase Authentication.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Trình duyệt đang chặn cửa sổ đăng nhập Google. Hãy bật cho phép Pop-up và thử lại.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Bạn đã đóng cửa sổ đăng nhập Google.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Lỗi kết nối mạng tới Google/Firebase. Hãy kiểm tra internet và thử lại.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAcceptCookiesOnly = () => {
    acceptCookies();
    setCookieAccepted(true);
    setAuthError(null);
    if (firebaseUser && profileExistsRef.current) {
      void syncPrivateAccountDoc(firebaseUser, true).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    try {
      await flushCloudSave(true);
    } catch {
      // ignore flush error on logout
    }
    mpRef.current?.dispose();
    fsMpRef.current?.dispose();
    fsMpRef.current = null;
    setFsMpConnected(false);
    setAdminSession(null);
    setShowAdminPanel(false);
    setCurrentRoom(null);
    setActiveTrade(null);
    setIncomingTrade(null);
    setScreen('lobby');
    await signOutGoogle();
  };

  const handleExportBackup = useCallback(() => {
    const user = firebaseUserRef.current;
    if (!user) return;
    const payload = buildLiveCloudSavePayload(user.uid);
    const json = exportCloudSaveBackupJson(payload, user.email);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (payload.playerName || 'commander').replace(/[^a-zA-Z0-9_-]+/g, '_');
    a.href = url;
    a.download = `toilet-defense-backup-${safeName}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushNotification('info', 'Đã xuất file sao lưu', 'Giữ file .json này để khôi phục sang bất kỳ tài khoản AI Studio nào.');
  }, [buildLiveCloudSavePayload, pushNotification]);

  const handleImportBackup = useCallback(
    async (rawJson: string) => {
      const user = firebaseUserRef.current;
      const mp = mpRef.current;
      if (!user || !mp) {
        throw new Error('Cần đăng nhập Google trước khi khôi phục dữ liệu.');
      }
      const parsedSave = parseCloudSaveBackupJson(rawJson, user.uid, user.displayName);
      const res = await mp.hydratePlayerState({
        ...parsedSave,
        forceRestore: true,
      });

      const nextOwned = createDefaultOwnedUnitsRecord();
      for (const item of res.inventory) {
        nextOwned[item.unitId] = (nextOwned[item.unitId] || 0) + 1;
      }
      const restoredProgress: PlayerProgress = {
        playerName: parsedSave.playerName,
        coins: res.wallet.coins,
        gems: res.wallet.gemsAvailable,
        ownedUnits: nextOwned,
        ownedSpells: { ...res.wallet.spells },
        equippedUnits: parsedSave.equippedUnits,
        selectedMapId: parsedSave.selectedMapId,
        bestWave: parsedSave.bestWave,
        totalWins: parsedSave.totalWins,
        muted: parsedSave.muted,
      };
      soundEngine.setMuted(restoredProgress.muted);
      setProgress(restoredProgress);
      progressRef.current = restoredProgress;
      setWallet(res.wallet);
      walletRef.current = res.wallet;
      setInventory(res.inventory);
      inventoryRef.current = res.inventory;
      setCandyWallet(res.candyWallet);
      candyWalletRef.current = res.candyWallet;
      setChristmasPass(res.passState);
      christmasPassRef.current = res.passState;

      saveProgress(restoredProgress, user.uid, user.email);
      saveFullCloudSnapshotLocal(user.uid, user.email, parsedSave as unknown as Record<string, unknown>);
      cloudSaveRef.current = parsedSave;
      cloudLoadStatusRef.current = 'loaded';
      allowMassUnitDeleteRef.current = true;
      setCloudReady(true);
      cloudReadyRef.current = true;

      await flushCloudSave(true);
      pushNotification(
        'unit',
        'Khôi phục thành công!',
        `${res.wallet.coins.toLocaleString('vi-VN')} Xu · ${res.wallet.gemsAvailable.toLocaleString('vi-VN')} Gems · ${res.inventory.length} Unit đã lưu lên Cloud.`,
      );
    },
    [flushCloudSave, pushNotification],
  );

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-slate-950">
      <LandscapeGuard />

      <AuthGateOverlay
        authReady={authReady}
        user={firebaseUser}
        cookieAccepted={cookieAccepted}
        busy={authBusy}
        error={authError}
        onGoogleLoginAndAcceptCookies={handleGoogleLoginAndAcceptCookies}
        onAcceptCookiesOnly={handleAcceptCookiesOnly}
        onSwitchAccount={() => {
          void handleSignOut();
        }}
        onRetryCloudSync={() => {
          setAuthError(null);
          setCloudRetryTick((t) => t + 1);
        }}
      />

      {/* Isolated Full-Viewport WebGL Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full touch-none" />

      {screen === 'lobby' ? (
        <LobbyOverlay
          progress={progress}
          localPlayerId={localPlayerId}
          wallet={wallet}
          gachaResults={gachaResults}
          gachaBusy={gachaBusy}
          gachaError={gachaError}
          activeZone={activeLobbyZone}
          wsConnected={fsMpConnected || wsConnected}
          onlineMode={fsMpConnected ? 'firebase' : wsConnected ? 'ws' : 'offline'}
          onlinePlayers={onlinePlayers}
          onlineRooms={onlineRooms}
          currentRoom={currentRoom}
          roomError={roomError}
          chatMessages={chatMessages}
          incomingTrade={incomingTrade}
          tradeError={tradeError}
          endlessMode={endlessMode}
          unreadMailCount={unreadMailCount}
          adminSession={adminSession}
          candyBalance={candyWallet.candyBalance}
          grassBlockBalance={mcState.grassBlocks}
          bgmEnabled={bgmEnabled}
          activeWeather={activeWeather}
          onCloseGachaResults={() => setGachaResults(null)}
          onRollGacha={handleRollGacha}
          onRollGemGacha={handleRollGemGacha}
          onToggleEquip={handleToggleEquip}
          onSetEquippedUnits={handleSetEquippedUnits}
          onSelectMap={handleSelectMap}
          onToggleEndlessMode={() => setEndlessMode((v) => !v)}
          onStartSoloBattle={handleStartSoloBattle}
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onResetCamera={() => engineRef.current?.resetCameraToCommander()}
          onMoveCharacter={(x, z) => engineRef.current?.setVirtualMove(x, z)}
          onUpdatePlayerName={handleUpdatePlayerName}
          onCreateRoom={(name, mapId, endless) => {
            const safeEndless =
              mapId === 'nightmare_realm' ||
              mapId === 'christmas_wonderland' ||
              mapId === 'minecraft_overworld'
                ? false
                : endless;
            void fsMpRef.current?.createRoom(name, mapId, safeEndless);
          }}
          onQuickMatch={(mapId, endless) => {
            const safeEndless =
              mapId === 'nightmare_realm' ||
              mapId === 'christmas_wonderland' ||
              mapId === 'minecraft_overworld'
                ? false
                : endless;
            void fsMpRef.current?.quickMatch(mapId, safeEndless);
          }}
          onJoinRoom={(code) => {
            void fsMpRef.current?.joinRoom(code);
          }}
          onLeaveRoom={() => {
            void fsMpRef.current?.leaveRoom();
          }}
          onStartOnlineMatch={() => {
            void fsMpRef.current?.startRoomMatch();
          }}
          onSendChat={(text) => {
            void fsMpRef.current?.sendChat(text);
          }}
          onSendTradeInvite={handleSendTradeInvite}
          onRespondTradeInvite={handleRespondTradeInvite}
          onOpenSpellShop={() => {
            setSpellShopError(null);
            setShowSpellShop(true);
          }}
          onOpenTradeHistory={() => setShowTradeHistory(true)}
          onOpenUnitGemsManager={() => setShowUnitGemsManager(true)}
          onOpenMailbox={() => setShowMailbox(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenAdminPanel={() => {
            if (adminSession) setShowAdminPanel(true);
          }}
          onOpenChristmasModal={() => setShowChristmasModal(true)}
          onOpenMinecraftModal={() => setShowMinecraftModal(true)}
          onTeleportZone={(zone) => engineRef.current?.teleportCommanderToZone(zone)}
          authAccount={
            firebaseUser
              ? {
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  syncing: cloudSyncing,
                  syncError: cloudSyncError,
                  lastSyncedAt: cloudLastSyncedAt,
                }
              : null
          }
          onForceCloudSync={() => flushCloudSave(true)}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onSignOut={() => {
            void handleSignOut();
          }}
        />
      ) : (
        <BattleHUD
          snapshot={battleSnapshot}
          equippedUnits={progress.equippedUnits}
          wallet={wallet}
          muted={progress.muted}
          adminSession={adminSession}
          activeWeather={activeWeather}
          hideForCutscene={mcCutscene.active}
          onOpenAdminPanel={() => {
            if (adminSession) setShowAdminPanel(true);
          }}
          onStartWave={() => engineRef.current?.startNextWave()}
          onToggleAutoWave={() => engineRef.current?.toggleAutoWave()}
          onToggleAutoSkill={() => engineRef.current?.toggleAutoSkill()}
          onToggleSpeed={() => engineRef.current?.toggleSpeed()}
          onSetSpeed={(speed) => engineRef.current?.toggleSpeed(false, speed)}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={handleToggleMute}
          onResetCamera={() => engineRef.current?.resetCameraToCommander()}
          onSelectPlacingUnit={(uid) => engineRef.current?.setPlacingUnit(uid)}
          onUpgradeUnit={(levels = 1) => engineRef.current?.upgradeSelectedUnit(levels)}
          onSellUnit={() => engineRef.current?.sellSelectedUnit()}
          onCycleTargetMode={() => engineRef.current?.cycleSelectedTargetMode()}
          onCloseUnitInspector={() => engineRef.current?.selectPlacedUnit(null)}
          onMoveCharacter={(x, z) => engineRef.current?.setVirtualMove(x, z)}
          onTriggerSkill={() => engineRef.current?.triggerCommanderPulse()}
          onTriggerUnitSkill={(skillIndex) =>
            engineRef.current?.triggerSelectedUnitSkill(skillIndex)
          }
          onCastSpell={handleCastSpell}
          onRestartBattle={handleRestartBattle}
          onReturnToLobby={handleReturnToLobby}
        />
      )}

      {/* Dual-Pane Trade Modal */}
      {activeTrade && localPlayerId && (
        <TradeModal
          trade={activeTrade}
          localPlayerId={localPlayerId}
          wallet={wallet}
          inventory={inventory}
          busy={tradeBusy}
          error={tradeError}
          onAddItem={handleTradeAddItem}
          onRemoveItem={handleTradeRemoveItem}
          onSetGems={handleTradeSetGems}
          onSetLock={handleTradeSetLock}
          onConfirm={handleTradeConfirm}
          onCancel={handleTradeCancel}
          onCloseFinished={() => {
            setActiveTrade(null);
            setTradeError(null);
          }}
        />
      )}

      {/* Trade History Modal */}
      {showTradeHistory && mpRef.current && (
        <TradeHistoryModal
          onClose={() => setShowTradeHistory(false)}
          onFetchHistory={(params) => mpRef.current!.fetchTradeHistory(params)}
        />
      )}

      {/* Spell Shop Modal */}
      {showSpellShop && (
        <SpellShopModal
          wallet={wallet}
          busy={tradeBusy}
          error={spellShopError}
          onBuySpell={handleBuySpell}
          onClose={() => setShowSpellShop(false)}
        />
      )}

      {/* Unit Index, 43-Unit Catalog, Gems Wallet & Audit Logs Modal */}
      {showUnitGemsManager && mpRef.current && (
        <UnitGemsManagerModal
          wallet={wallet}
          inventory={inventory}
          equippedUnits={progress.equippedUnits}
          busy={tradeBusy}
          onClose={() => setShowUnitGemsManager(false)}
          onFetchCatalog={(params) => mpRef.current!.fetchUnitCatalog(params)}
          onFetchInventory={(params) => mpRef.current!.fetchIndexedInventory(params)}
          onRecruitUnit={handleRecruitUnit}
          onUpgradeUnit={handleUpgradeUnit}
          onClaimDailyCheckin={handleClaimDailyCheckin}
          onToggleEquip={handleToggleEquip}
          onFetchAuditLogs={(params) => mpRef.current!.fetchAuditLogs(params)}
          onFetchAuditLogDetail={(id) => mpRef.current!.fetchAuditLogDetail(id)}
        />
      )}

      {/* Player Mailbox Modal */}
      {showMailbox && mpRef.current && (
        <MailboxModal
          onClose={() => setShowMailbox(false)}
          onFetchMailbox={async (page, limit) => {
            const res = await mpRef.current!.fetchMailbox(page, limit);
            setUnreadMailCount(res.unreadCount);
            return res;
          }}
          onMarkRead={async (mailId) => {
            await mpRef.current!.markMailRead(mailId);
            setUnreadMailCount((c) => Math.max(0, c - 1));
          }}
          onClaimMail={async (mailId) => {
            const res = await mpRef.current!.claimMail(mailId);
            syncWalletToProgress(res.wallet);
            syncInventoryOwned(res.inventory);
            pushNotification('mail', `Đã nhận thư: ${res.mail.title}`, 'Phần thưởng đã vào kho & ví.');
          }}
          onClaimAll={async () => {
            const res = await mpRef.current!.claimAllMails();
            syncWalletToProgress(res.wallet);
            syncInventoryOwned(res.inventory);
            pushNotification(
              'mail',
              `Đã nhận ${res.claimedCount} thư quà!`,
              `+${res.coinsClaimed.toLocaleString('vi-VN')} Xu · +${res.gemsClaimed.toLocaleString('vi-VN')} Gems · +${res.unitsClaimed} Unit`,
            );
          }}
        />
      )}

      {/* Global Endless & Wealth Leaderboard Modal */}
      {showLeaderboard && mpRef.current && (
        <LeaderboardModal
          localPlayerId={localPlayerId}
          onClose={() => setShowLeaderboard(false)}
          onFetchLeaderboard={(seasonId, limit) => mpRef.current!.fetchLeaderboard(seasonId, limit)}
          onFetchWealthLeaderboard={(category, limit) =>
            mpRef.current!.fetchWealthLeaderboard(category, limit)
          }
        />
      )}

      {/* Christmas Event Random, Pass, Shop & Leaderboard Modal */}
      {showChristmasModal && mpRef.current && (
        <ChristmasRandomModal
          localPlayerId={localPlayerId}
          wallet={wallet}
          candyWallet={candyWallet}
          passState={christmasPass}
          equippedUnits={progress.equippedUnits}
          onClose={() => setShowChristmasModal(false)}
          onRollCrate={handleRollChristmasCrate}
          onFetchHistory={(limit) => mpRef.current!.getChristmasRollHistory(limit)}
          onFetchLeaderboard={(limit) => mpRef.current!.getChristmasLeaderboard(limit)}
          onClaimPassTier={handleClaimChristmasPass}
          onPurchaseShopUnit={handlePurchaseChristmasShop}
          onToggleEquip={handleToggleEquip}
          onSelectChristmasMap={() => handleSelectMap('nightmare_realm')}
        />
      )}

      {/* Minecraft Event Modal (Grass Block Crates, Shop, 8 Units & MC Part 2 Teaser) */}
      {showMinecraftModal && (
        <MinecraftEventModal
          mcState={mcState}
          ownedUnits={progress.ownedUnits}
          equippedUnits={progress.equippedUnits}
          onClose={() => setShowMinecraftModal(false)}
          onRollCrate={(crateType: MinecraftCrateType, count: 1 | 5) => {
            const crate = MINECRAFT_CRATES[crateType];
            const cost = count === 5 ? crate.costGrassMulti : crate.costGrassSingle;
            if (mcStateRef.current.grassBlocks < cost) return [];
            const luck = activeWeather?.def.gachaLuckMultiplier ?? 1;
            const rolled: UnitId[] = [];
            for (let i = 0; i < count; i++) {
              rolled.push(rollMinecraftCrateUnit(crateType, Math.random, luck));
            }
            setMcState((prev) => {
              const newHist = [
                ...rolled.map((uid, idx) => ({
                  id: `mc_${Date.now()}_${idx}`,
                  crateType,
                  unitId: uid,
                  unitName: UNITS[uid].name,
                  rarity: UNITS[uid].rarity,
                  costGrass: Math.round(cost / count),
                  timestamp: Date.now(),
                })),
                ...prev.rollHistory,
              ].slice(0, 40);
              const next: MinecraftEventState = {
                ...prev,
                grassBlocks: Math.max(0, prev.grassBlocks - cost),
                totalGrassSpent: prev.totalGrassSpent + cost,
                rollHistory: newHist,
                updatedAt: Date.now(),
              };
              saveMinecraftState(next, firebaseUserRef.current?.uid, firebaseUserRef.current?.email);
              return next;
            });
            updateProgress((prev) => {
              const nextOwned = { ...prev.ownedUnits };
              for (const uid of rolled) {
                nextOwned[uid] = (nextOwned[uid] || 0) + 1;
              }
              return { ...prev, ownedUnits: nextOwned };
            });
            return rolled;
          }}
          onBuyShopUnit={(unitId: UnitId, grassCost: number) => {
            if (mcStateRef.current.grassBlocks < grassCost) return false;
            setMcState((prev) => {
              const next: MinecraftEventState = {
                ...prev,
                grassBlocks: Math.max(0, prev.grassBlocks - grassCost),
                totalGrassSpent: prev.totalGrassSpent + grassCost,
                purchasedShopUnits: prev.purchasedShopUnits.includes(unitId)
                  ? prev.purchasedShopUnits
                  : [...prev.purchasedShopUnits, unitId],
                updatedAt: Date.now(),
              };
              saveMinecraftState(next, firebaseUserRef.current?.uid, firebaseUserRef.current?.email);
              return next;
            });
            updateProgress((prev) => ({
              ...prev,
              ownedUnits: {
                ...prev.ownedUnits,
                [unitId]: (prev.ownedUnits[unitId] || 0) + 1,
              },
            }));
            pushNotification(
              'unit',
              `Nhận ${UNITS[unitId].name}!`,
              `Đã mua bằng ${grassCost} Grass Block trong Cửa Hàng Minecraft.`,
            );
            return true;
          }}
          onToggleEquip={handleToggleEquip}
          onSelectMinecraftMap={() => handleSelectMap('minecraft_overworld')}
        />
      )}

      {/* Cinematic Letterbox Overlay for Minecraft Dimensional Fracture Cutscene */}
      {mcCutscene.active && (
        <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between">
          {/* Top Cinema Bar */}
          <div className="h-[10.5vh] w-full bg-gradient-to-b from-black via-black/95 to-transparent transition-all duration-700" />
          {/* Eerie Radial Vignette */}
          <div
            className="fixed inset-0 -z-10 transition-opacity duration-1000"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(14,165,233,0.0) 30%, rgba(2,2,8,0.62) 78%, rgba(0,0,0,0.92) 100%)',
            }}
          />
          {/* Bottom Cinema Bar + Mysterious Caption + Skip */}
          <div className="relative flex h-[14.5vh] w-full flex-col items-center justify-center bg-gradient-to-t from-black via-black/95 to-transparent px-4 pb-3">
            {mcCutscene.caption && (
              <p
                key={mcCutscene.phase}
                className={`text-center text-sm font-bold tracking-[0.16em] uppercase transition-all duration-700 sm:text-base ${
                  mcCutscene.phase >= 4
                    ? 'text-cyan-100 drop-shadow-[0_0_18px_rgba(34,211,238,0.9)]'
                    : mcCutscene.phase >= 3
                      ? 'text-cyan-200 drop-shadow-[0_0_14px_rgba(34,211,238,0.65)]'
                      : 'text-slate-200 drop-shadow-[0_0_12px_rgba(168,85,247,0.55)]'
                }`}
              >
                {mcCutscene.caption}
              </p>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.skipMcRiftCutscene()}
              className="pointer-events-auto absolute right-4 bottom-4 rounded-lg border border-slate-600/80 bg-black/85 px-3 py-1.5 text-[11px] font-black tracking-wider text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
            >
              Bỏ qua ▸
            </button>
          </div>
        </div>
      )}

      {/* Hidden Admin Panel — STRICTLY ONLY rendered when server issued an Admin session */}
      {adminSession && showAdminPanel && mpRef.current && (
        <AdminPanelModal
          session={adminSession}
          onClose={() => setShowAdminPanel(false)}
          onLogoutAdmin={() => {
            mpRef.current?.clearAdminToken();
            setAdminSession(null);
            setShowAdminPanel(false);
          }}
          onListPlayers={() => mpRef.current!.adminListPlayers()}
          onGetPlayerInventory={(targetId, page, limit, search) =>
            mpRef.current!.adminGetPlayerInventory(targetId, page, limit, search)
          }
          onGetPlayerLogs={(targetId, page, limit, cat) =>
            mpRef.current!.adminGetPlayerLogs(targetId, page, limit, cat)
          }
          onGiveUnit={(payload) => mpRef.current!.adminGiveUnit(payload)}
          onGiveGems={(payload) => mpRef.current!.adminGiveGems(payload)}
          onGiveMoney={(payload) => mpRef.current!.adminGiveMoney(payload)}
          onRevokeUnit={(instanceId, reason) => mpRef.current!.adminRevokeUnit(instanceId, reason)}
          onModeratePlayer={(targetId, action, reason) =>
            mpRef.current!.adminModeratePlayer(targetId, action, reason)
          }
          onSendMail={(payload) => mpRef.current!.adminSendMail(payload)}
          onResetLeaderboardSeason={(seasonName) =>
            mpRef.current!.adminResetLeaderboardSeason(seasonName)
          }
          activeWeather={activeWeather}
          activeAnnouncement={globalAnnouncement}
          onSetWeather={(weatherId, durationMinutes, durationSeconds) =>
            mpRef.current!.adminSetWeather(weatherId, durationMinutes, durationSeconds)
          }
          onClearWeather={() => mpRef.current!.adminClearWeather()}
          onSendAnnouncement={(payload) => mpRef.current!.adminSendAnnouncement(payload)}
          onClearAnnouncement={() => mpRef.current!.adminClearAnnouncement()}
        />
      )}

      {/* Server-Wide Global Announcement Banner */}
      {globalAnnouncement && (
        <div className="pointer-events-none fixed top-2.5 left-1/2 z-40 w-[min(92vw,540px)] -translate-x-1/2 px-2">
          <div
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border-2 px-3.5 py-2 shadow-2xl backdrop-blur-md ${
              globalAnnouncement.theme === 'rose'
                ? 'border-rose-400 bg-rose-950/92 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
                : globalAnnouncement.theme === 'sky'
                  ? 'border-sky-400 bg-sky-950/92 text-sky-100 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
                  : globalAnnouncement.theme === 'fuchsia'
                    ? 'border-fuchsia-400 bg-fuchsia-950/92 text-fuchsia-100 shadow-[0_0_24px_rgba(217,70,239,0.45)]'
                    : globalAnnouncement.theme === 'emerald'
                      ? 'border-emerald-400 bg-emerald-950/92 text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.45)]'
                      : 'border-amber-400 bg-slate-950/95 text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.5)]'
            }`}
          >
            <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide">
                <span className="truncate">{globalAnnouncement.title}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-white/80">
                  {globalAnnouncement.senderName}
                </span>
              </div>
              <div className="mt-0.5 text-xs font-bold leading-snug text-white">
                {globalAnnouncement.message}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGlobalAnnouncement(null)}
              aria-label="Đóng thông báo"
              className="shrink-0 rounded-lg p-0.5 text-white/75 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Moderation Notice Overlay (Kick / Ban) */}
      {moderationNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/60 bg-slate-900 p-5 text-center shadow-2xl">
            <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" />
            <h2 className="mt-2 text-base font-black text-white">THÔNG BÁO HỆ THỐNG</h2>
            <p className="mt-2 text-xs text-rose-200">{moderationNotice}</p>
            <button
              type="button"
              onClick={() => setModerationNotice(null)}
              className="mt-4 rounded-xl bg-rose-500 px-5 py-2 text-xs font-black text-white hover:bg-rose-400"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Acquisition & Gems Toast Notifications */}
      {notifications.length > 0 && (
        <div className="pointer-events-none fixed top-2 left-1/2 z-50 flex w-72 -translate-x-1/2 flex-col gap-1.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2 text-xs shadow-xl ${
                n.kind === 'gems'
                  ? 'border-cyan-400/60 bg-slate-950 text-cyan-100'
                  : n.kind === 'mail'
                    ? 'border-emerald-400/60 bg-slate-950 text-emerald-100'
                    : 'border-amber-400/60 bg-slate-950 text-amber-100'
              }`}
            >
              {n.kind === 'gems' ? (
                <Gem className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              ) : n.kind === 'mail' ? (
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              )}
              <div className="min-w-0 flex-1">
                <div className="font-black text-white">{n.title}</div>
                <div className="text-[11px] text-slate-300">{n.detail}</div>
              </div>
              <button
                type="button"
                onClick={() => setNotifications((prev) => prev.filter((x) => x.id !== n.id))}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

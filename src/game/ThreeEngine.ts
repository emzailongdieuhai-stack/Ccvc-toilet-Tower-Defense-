import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import {
  CHRISTMAS_PARTIAL_CANDY_PER_WAVE,
  CHRISTMAS_TOTAL_WAVES,
  CHRISTMAS_WIN_CANDY,
  ENEMIES,
  formatCompactDamage,
  generateChristmasWaveConfig,
  generateEndlessWaveConfig,
  generateMinecraftWaveConfig,
  generateNightmareWaveConfig,
  getChristmasWaveHpMultiplier,
  getMinecraftWaveHpMultiplier,
  getNightmareWaveHpMultiplier,
  getDjTvManBuffAtLevel,
  getEndlessDamageMultiplier,
  getEndlessHpMultiplier,
  getEndlessMilestoneForWave,
  getUnitAllSkills,
  getUnitMaxLevel,
  getUnitSkillDamageAtLevel,
  getUnitStatsAtLevel,
  MAPS,
  MAX_UNIT_LEVEL,
  MINECRAFT_GRASS_PER_WAVE,
  MINECRAFT_TOTAL_WAVES,
  MINECRAFT_WIN_GRASS_BLOCKS,
  NIGHTMARE_PARTIAL_SHARDS_PER_WAVE,
  NIGHTMARE_TOTAL_WAVES,
  NIGHTMARE_WIN_SHARDS,
  SO_TAN_FORM2_BONUS_PCT,
  SO_TAN_FORM2_KILLS_REQUIRED,
  SO_TAN_FORM2_MULTIPLIER,
  SPELLS,
  UNIT_SKILLS,
  UNITS,
  WAVES,
} from './catalog';
import { buildWideLobbyScene, LobbyAnimatedHandles } from './lobbyBuilder';
import {
  AnimatedEnemyRig,
  AnimatedUnitRig,
  buildCommanderModel,
  buildEnemyModel,
  buildUnitModel,
  CommanderRig,
} from './models';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  ActiveWeatherState,
  BattleSnapshot,
  EnemyType,
  GameScreen,
  LobbyTeleportTarget,
  LobbyZoneId,
  MapConfig,
  OnlinePlayerSummary,
  PlacedUnitInfo,
  PlayStatus,
  RemoteUnitData,
  SPEED_MULTIPLIERS,
  SpeedMultiplier,
  SpellId,
  SkillCastBanner,
  SkillEffectType,
  TargetMode,
  UnitBattleOverride,
  UnitId,
} from './types';

interface PlacedUnitEntity {
  uid: string;
  unitId: UnitId;
  ownerId: string;
  ownerName: string;
  x: number;
  z: number;
  level: number;
  maxLevelCap: number;
  customCooldownSec: number | null;
  totalInvested: number;
  totalDamageDealt: number;
  kills: number;
  cooldown: number;
  skillCooldown: number;
  skillCooldowns: number[];
  autoSkillCycleIdx: number;
  autoSkillStagger: number;
  form2Active: boolean;
  targetMode: TargetMode;
  buffed: boolean;
  djDmgBoostPct: number;
  djCdReductionPct: number;
  glitchDmgBoostPct: number;
  glitchCdReductionPct: number;
  coneVfxCooldown: number;
  recoil: number;
  spawnAnim: number;
  farmTimer: number;
  spawnerTimer: number;
  stunTimer: number;
  chillTimer: number;
  hasteTimer: number;
  hasteFactor: number;
  rig: AnimatedUnitRig;
}

interface EnemyEntity {
  id: number;
  type: EnemyType;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  waypointIndex: number;
  distanceTraveled: number;
  slowTimer: number;
  slowAmount: number;
  freezeTimer: number;
  postFreezeSlowTimer: number;
  postFreezeSlowAmount: number;
  distortionSlowTimer: number;
  distortionSlowAmount: number;
  vulnerabilityTimer: number;
  vulnerabilityMultiplier: number;
  bossSkillTimer: number;
  bossAbilityBanner: string | null;
  bossAbilityBannerTimer: number;
  bossSkillToggle: boolean;
  hitFlashTimer: number;
  bobPhase: number;
  customName?: string;
  weatherEventId?: string;
  rig: AnimatedEnemyRig;
}

interface ActiveBlizzardZone {
  x: number;
  z: number;
  radius: number;
  remainingSec: number;
  tickTimer: number;
  vfxTimer: number;
  damagePerTick: number;
  freezeNonBossSec: number;
  bossSlowFactor: number;
  vulnerabilityBonus: number;
  sourceUnitUid: string;
}

interface ProjectileEntity {
  active: boolean;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  targetEnemyId: number;
  lastTargetPos: THREE.Vector3;
  speed: number;
  damage: number;
  aoeRadius: number;
  slowFactor: number;
  slowDuration: number;
  sourceUnitUid: string;
}

interface PooledRing {
  active: boolean;
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface PooledParticle {
  active: boolean;
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  delay: number;
}

interface PooledBeam {
  active: boolean;
  group: THREE.Group;
  outerMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  age: number;
  maxAge: number;
  delay: number;
  maxWidth: number;
}

interface PooledNova {
  active: boolean;
  group: THREE.Group;
  outerMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  age: number;
  maxAge: number;
  delay: number;
  maxRadius: number;
}

interface PooledSlash {
  active: boolean;
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  delay: number;
  maxRadius: number;
  spinSpeed: number;
}

interface PooledTaiChi {
  active: boolean;
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface PooledDivineMandala {
  active: boolean;
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface PooledCosmicRod {
  active: boolean;
  group: THREE.Group;
  rodGroup: THREE.Group;
  portalMesh: THREE.Mesh;
  age: number;
  maxAge: number;
  targetX: number;
  targetZ: number;
}

interface PooledAuspiciousCloudRod {
  active: boolean;
  group: THREE.Group;
  cloudGroup: THREE.Group;
  rodGroup: THREE.Group;
  cloudMeshes: THREE.Mesh[];
  rodMeshes: THREE.Mesh[];
  age: number;
  maxAge: number;
  delay: number;
  startY: number;
  targetY: number;
}

interface PooledCuuNguSeal {
  active: boolean;
  group: THREE.Group;
  discMesh: THREE.Mesh;
  torusRings: THREE.Mesh[];
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface PooledBeastStrike {
  active: boolean;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  trailMesh: THREE.Mesh;
  age: number;
  maxAge: number;
  delay: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  orbitSpin: number;
}

interface PooledWhiteDragonCleave {
  active: boolean;
  group: THREE.Group;
  seaSealMesh: THREE.Mesh;
  leftWaveWall: THREE.Group;
  rightWaveWall: THREE.Group;
  cleaveArcMesh: THREE.Mesh;
  dragonDiveGroup: THREE.Group;
  dragonSegments: THREE.Mesh[];
  age: number;
  maxAge: number;
  maxRadius: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  dirAngle: number;
}

interface PooledTornado {
  active: boolean;
  group: THREE.Group;
  rings: THREE.Mesh[];
  coreCone: THREE.Mesh;
  baseSeal: THREE.Mesh;
  age: number;
  maxAge: number;
  delay: number;
  maxRadius: number;
  maxHeight: number;
}

interface PooledSantaAvatar {
  active: boolean;
  group: THREE.Group;
  avatarGroup: THREE.Group;
  rings: THREE.Object3D[];
  haloMesh: THREE.Mesh;
  age: number;
  maxAge: number;
  targetX: number;
  targetZ: number;
}

interface PooledSkyRift {
  active: boolean;
  group: THREE.Group;
  outerCrack: THREE.Mesh;
  innerCrack: THREE.Mesh;
  voidCore: THREE.Mesh;
  hellPillar: THREE.Mesh;
  hellCore: THREE.Mesh;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface SpawnQueueItem {
  enemyType: EnemyType;
  waitTime: number;
}

interface RemotePlayerVisual {
  id: string;
  name: string;
  color: string;
  roomCode: string | null;
  rig: CommanderRig;
  targetPos: THREE.Vector3;
  targetYaw: number;
  walkCycle: number;
  nameSprite: THREE.Sprite;
}

export interface EngineCallbacks {
  onBattleSnapshot: (snap: BattleSnapshot) => void;
  onWaveCleared?: (waveReached: number, waveCoins: number, endlessMode: boolean) => void;
  onBattleEndReward: (coins: number, waveReached: number, won: boolean, gemsEarned: number) => void;
  onWeatherBossDefeated?: (weatherEventId: string) => void;
  onMcCutsceneChange?: (state: { active: boolean; phase: number; caption: string | null }) => void;
  onMcCutsceneComplete?: () => void;
  onLobbyZoneChange: (zone: LobbyZoneId) => void;
  onLocalMove: (x: number, z: number, yaw: number) => void;
  onOnlineAction?: {
    unitPlace: (unit: {
      uid: string;
      unitId: UnitId;
      x: number;
      z: number;
      level?: number;
      totalInvested: number;
      attackCooldownSec?: number | null;
    }) => void;
    unitUpgrade: (uid: string, level: number, totalInvested: number) => void;
    unitTarget: (uid: string, targetMode: TargetMode) => void;
    unitSell: (uid: string) => void;
    waveStart: (wave: number) => void;
    speedToggle: (speed: SpeedMultiplier) => void;
    pulse: () => void;
    unitSkill: (uid: string, targetX: number, targetZ: number, skillIndex?: number) => void;
  };
}

// Pre-allocated scratch objects (Zero GC inside rAF)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _v3C = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function distPointToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.0001) return Math.hypot(px - ax, pz - az);
  let t = (wx * vx + wz * vz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function makeNameTagSprite(name: string, colorHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 14);
  ctx.fill();
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 16), 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  sprite.position.set(0, 2.45, 0);
  return sprite;
}

export class ThreeEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextures;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private raycaster = new THREE.Raycaster();

  // Scene groups
  private lobbyGroup = new THREE.Group();
  private lobbyPedestalGroup = new THREE.Group();
  private battleGroup = new THREE.Group();
  private lobbyHandles: LobbyAnimatedHandles | null = null;
  private lobbyPedestalUnits: THREE.Group[] = [];
  private lobbyPedestalRigs: AnimatedUnitRig[] = [];
  private battleSnowPoints: THREE.Points | null = null;
  private weatherPoints: THREE.Points | null = null;
  private activeWeather: ActiveWeatherState | null = null;
  private spawnedWeatherBossEvents = new Set<string>();
  private battlePortalRings: THREE.Mesh[] = [];
  private battleCoreCrystal: THREE.Mesh | null = null;

  // Commander
  private localPlayerId = 'local';
  private localPlayerName = 'Chỉ Huy';
  private commander: CommanderRig;
  private commanderPos = new THREE.Vector3(0, 0, 5.5);
  private commanderYaw = Math.PI;
  private walkCycle = 0;
  private keysHeld: Record<string, boolean> = {};
  private virtualMove = new THREE.Vector2(0, 0);
  private cameraGlideActive = false;
  private skillCooldown = 0;
  private readonly skillMaxCooldown = 10;
  private pulseAnimTimer = 0;
  private activeLobbyZone: LobbyZoneId = null;

  // Remote Players
  private remotePlayers = new Map<string, RemotePlayerVisual>();

  // Online Match State
  private isOnlineMatch = false;
  private activeRoomCode: string | null = null;
  private teammatesCount = 1;

  // Game mode & map
  private screen: GameScreen = 'lobby';
  private mapConfig: MapConfig = MAPS[0];
  private endlessMode = false;
  private unitOverrides: Partial<Record<UnitId, UnitBattleOverride>> = {};
  private status: PlayStatus = 'idle';
  private cash = 420;
  private pendingAdminCashBonus = 0;
  private baseHp = 100;
  private readonly maxBaseHp = 100;
  private wave = 0;
  private waveActive = false;
  private autoWave = false;
  private autoWaveCountdown = 0;
  private autoSkill = true;
  private speedMultiplier: SpeedMultiplier = 1;
  private earnedCoins = 0;
  private bankedCoins = 0;
  private earnedGems = 0;
  private earnedCandy = 0;
  private earnedGrassBlocks = 0;
  private kills = 0;
  private spellCooldowns: Record<SpellId, number> = {
    meteor_strike: 0,
    time_freeze: 0,
    cash_boost: 0,
    heal_citadel: 0,
  };
  private announcement: string | null = null;
  private announcementTimer = 0;
  private lastSkillBanner: SkillCastBanner | null = null;
  private skillBannerTimer = 0;
  private nextSkillBannerSeq = 1;
  private cameraShakeTimer = 0;
  private cameraShakeStrength = 0;

  // Minecraft Victory Dimensional Rift Cutscene State
  private mcRiftGroup: THREE.Group | null = null;
  private mcRiftPortalMat: THREE.ShaderMaterial | null = null;
  private mcRiftHaloMat: THREE.ShaderMaterial | null = null;
  private mcRiftCracks: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    tipMat?: THREE.MeshBasicMaterial;
    tipMesh?: THREE.Mesh;
    order: number;
    delay: number;
    fullScale: number;
  }[] = [];
  private mcRiftGroundCracks: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    delay: number;
  }[] = [];
  private mcRiftShards: {
    mesh: THREE.Mesh;
    origin: THREE.Vector3;
    dir: THREE.Vector3;
    maxDist: number;
    rotSpeed: THREE.Vector3;
    phase: number;
  }[] = [];
  private mcRiftRings: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    startTime: number;
    duration: number;
    maxScale: number;
  }[] = [];
  private mcRiftParticles: THREE.Points | null = null;
  private mcRiftParticleBase: Float32Array | null = null;
  private mcRiftLight: THREE.PointLight | null = null;
  private mcRiftRimLight: THREE.PointLight | null = null;
  private mcRiftFlashLight: THREE.PointLight | null = null;
  private mcShadowRig: {
    root: THREE.Group;
    pelvis: THREE.Group;
    torso: THREE.Group;
    head: THREE.Group;
    chestCoreMat: THREE.MeshBasicMaterial;
    eyeMat: THREE.MeshBasicMaterial;
    eyeFlareMat: THREE.MeshBasicMaterial;
    leftEye: THREE.Mesh;
    rightEye: THREE.Mesh;
    leftFlare: THREE.Mesh;
    rightFlare: THREE.Mesh;
    rimHornMat: THREE.MeshStandardMaterial;
    leftShoulder: THREE.Group;
    leftElbow: THREE.Group;
    leftClaws: THREE.Mesh[];
    rightShoulder: THREE.Group;
    rightElbow: THREE.Group;
    rightClaws: THREE.Mesh[];
    leftHip: THREE.Group;
    leftKnee: THREE.Group;
    rightHip: THREE.Group;
    rightKnee: THREE.Group;
    cloakStrips: { upper: THREE.Group; lower: THREE.Group; phase: number; baseSpread: number }[];
    auraShards: { mesh: THREE.Mesh; radius: number; baseY: number; speed: number; phase: number }[];
  } | null = null;
  private mcCutsceneActive = false;
  private mcCutsceneTime = 0;
  private mcCutscenePhase = 0;
  private mcCutsceneDuration = 10.2;
  private mcCutsceneStartPos = new THREE.Vector3();
  private mcCutsceneStartTarget = new THREE.Vector3();
  private mcCutsceneStartFov = 52;
  private mcCutsceneStartBg = new THREE.Color(0x87ceeb);
  private mcCutsceneStartFog = new THREE.Color(0x7ec8e3);
  private mcCutsceneStartFogDensity = 0.0105;
  private mcCutsceneBeats = {
    rumble: false,
    crack: false,
    pry: false,
    step1: false,
    step2: false,
    step3: false,
    heartbeat1: false,
    reveal: false,
    heartbeat2: false,
  };
  private mcCamTmpPos = new THREE.Vector3();
  private mcCamTmpLook = new THREE.Vector3();
  private mcRiftFocus = new THREE.Vector3(0, 3.85, -14.8);
  private mcMidCtrlPos = new THREE.Vector3(6.6, 8.2, 2.2);
  private mcGlideEndPos = new THREE.Vector3(1.1, 3.35, -4.6);
  private mcPushEndPos = new THREE.Vector3(-0.35, 3.1, -6.95);
  private mcEerieBgColor = new THREE.Color(0x04030b);
  private mcEerieFogColor = new THREE.Color(0x070514);

  // Entities & Object Pools
  private placedUnits: PlacedUnitEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private activeBlizzards: ActiveBlizzardZone[] = [];
  private nextEnemyId = 1;
  private nextUnitNum = 1;
  private spawnQueue: SpawnQueueItem[] = [];
  private spawnTimer = 0;
  private projectiles: ProjectileEntity[] = [];
  private ringPool: PooledRing[] = [];
  private particlePool: PooledParticle[] = [];
  private beamPool: PooledBeam[] = [];
  private novaPool: PooledNova[] = [];
  private slashPool: PooledSlash[] = [];
  private taiChiPool: PooledTaiChi[] = [];
  private divineMandalaPool: PooledDivineMandala[] = [];
  private cosmicRodPool: PooledCosmicRod[] = [];
  private auspiciousCloudPool: PooledAuspiciousCloudRod[] = [];
  private cuuNguSealPool: PooledCuuNguSeal[] = [];
  private beastStrikePool: PooledBeastStrike[] = [];
  private whiteDragonCleavePool: PooledWhiteDragonCleave[] = [];
  private tornadoPool: PooledTornado[] = [];
  private santaAvatarPool: PooledSantaAvatar[] = [];
  private skyRiftPool: PooledSkyRift[] = [];

  // Placement & Selection visuals
  private placingUnitId: UnitId | null = null;
  private placementGhostGroup: THREE.Group | null = null;
  private placementRangeRing: THREE.Mesh;
  private placementRangeFill: THREE.Mesh;
  private cursorGroundPos = new THREE.Vector3(0, 0, 0);
  private cursorOnGround = false;
  private placementValid = false;

  private selectedUnitUid: string | null = null;
  private selectedRangeGroup = new THREE.Group();
  private selectedRangeOuter: THREE.Mesh;
  private selectedRangeInner: THREE.Mesh;
  private selectedRangeTicks: THREE.Mesh;

  private callbacks: EngineCallbacks;
  private lastSnapshotEmit = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private pointerDownId: number | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const isCompactDevice = window.innerWidth < 900 || window.innerHeight < 520;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !isCompactDevice,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    // Cap pixel ratio to 1.5 for crisp visuals without mobile GPU lag
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isCompactDevice ? 1.25 : 1.5),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = isCompactDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111a2e);
    this.scene.fog = new THREE.FogExp2(0x111a2e, 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.textures = createProceduralTextures(
      Math.min(4, this.renderer.capabilities.getMaxAnisotropy()),
    );

    const aspect =
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 190);
    this.camera.position.set(0, 12, 20);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.43;
    this.controls.minPolarAngle = 0.28;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 46;
    this.controls.target.set(0, 1.0, 2.0);
    this.controls.addEventListener('start', () => {
      this.cameraGlideActive = false;
    });

    // 3-Point Lighting Rig (1024 shadow map for zero lag)
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.78);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.95);
    keyLight.position.set(20, 30, 18);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 80;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.72);
    rimLight.position.set(-18, 14, -18);
    this.scene.add(rimLight);

    // Local Commander
    this.commander = buildCommanderModel(this.textures, '#38bdf8', true);
    this.commander.group.position.copy(this.commanderPos);
    this.scene.add(this.commander.group);

    // Placement indicators
    this.placementRangeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1.0, 48),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    this.placementRangeRing.rotation.x = -Math.PI / 2;
    this.placementRangeRing.position.y = 0.06;
    this.placementRangeRing.visible = false;
    this.scene.add(this.placementRangeRing);

    this.placementRangeFill = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 40),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    this.placementRangeFill.rotation.x = -Math.PI / 2;
    this.placementRangeFill.position.y = 0.05;
    this.placementRangeFill.visible = false;
    this.scene.add(this.placementRangeFill);

    // Selected Unit Range Indicator
    this.selectedRangeOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      }),
    );
    this.selectedRangeOuter.rotation.x = -Math.PI / 2;
    this.selectedRangeOuter.position.y = 0.065;

    this.selectedRangeInner = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 40),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    );
    this.selectedRangeInner.rotation.x = -Math.PI / 2;
    this.selectedRangeInner.position.y = 0.055;

    this.selectedRangeTicks = new THREE.Mesh(
      new THREE.RingGeometry(0.87, 0.91, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
        wireframe: true,
        depthWrite: false,
      }),
    );
    this.selectedRangeTicks.rotation.x = -Math.PI / 2;
    this.selectedRangeTicks.position.y = 0.07;

    this.selectedRangeGroup.add(
      this.selectedRangeInner,
      this.selectedRangeOuter,
      this.selectedRangeTicks,
    );
    this.selectedRangeGroup.visible = false;
    this.scene.add(this.selectedRangeGroup);

    // Pre-allocate Projectile Pool (64)
    const projGeo = new THREE.SphereGeometry(0.18, 8, 6);
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        mesh,
        pos: new THREE.Vector3(),
        targetEnemyId: -1,
        lastTargetPos: new THREE.Vector3(),
        speed: 26,
        damage: 10,
        aoeRadius: 0,
        slowFactor: 0,
        slowDuration: 0,
        sourceUnitUid: '',
      });
    }

    // Pre-allocate Shock Ring Pool (36) — zero runtime allocation!
    const ringGeo = new THREE.RingGeometry(0.68, 1.0, 28);
    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.ringPool.push({ active: false, mesh, age: 0, maxAge: 0.36, maxRadius: 2 });
    }

    // Pre-allocate Particle Pool (160) — zero runtime allocation!
    const ptGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (let i = 0; i < 160; i++) {
      const mesh = new THREE.Mesh(
        ptGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({
        active: false,
        mesh,
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 0.45,
        delay: 0,
      });
    }

    // Pre-allocate Vertical Sky Beam Pool (16)
    const beamOuterGeo = new THREE.CylinderGeometry(0.65, 1.05, 16, 18, 1, true);
    const beamCoreGeo = new THREE.CylinderGeometry(0.24, 0.36, 16, 12, 1, true);
    for (let i = 0; i < 16; i++) {
      const group = new THREE.Group();
      const outerMesh = new THREE.Mesh(
        beamOuterGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      outerMesh.position.y = 8;
      const coreMesh = new THREE.Mesh(
        beamCoreGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      coreMesh.position.y = 8;
      group.add(outerMesh, coreMesh);
      group.visible = false;
      this.scene.add(group);
      this.beamPool.push({
        active: false,
        group,
        outerMesh,
        coreMesh,
        age: 0,
        maxAge: 0.55,
        delay: 0,
        maxWidth: 1.5,
      });
    }

    // Pre-allocate Expanding Nova / Nuke Dome Pool (14)
    const novaGeo = new THREE.SphereGeometry(1, 18, 14);
    for (let i = 0; i < 14; i++) {
      const group = new THREE.Group();
      const outerMesh = new THREE.Mesh(
        novaGeo,
        new THREE.MeshBasicMaterial({
          color: 0xd946ef,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const coreMesh = new THREE.Mesh(
        novaGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      coreMesh.scale.setScalar(0.55);
      group.add(outerMesh, coreMesh);
      group.visible = false;
      this.scene.add(group);
      this.novaPool.push({
        active: false,
        group,
        outerMesh,
        coreMesh,
        age: 0,
        maxAge: 0.6,
        delay: 0,
        maxRadius: 4,
      });
    }

    // Pre-allocate Spinning Crescent Slash / Clockwork Arc Pool (20)
    const slashGeo = new THREE.TorusGeometry(1, 0.085, 8, 28, Math.PI * 1.45);
    for (let i = 0; i < 20; i++) {
      const mesh = new THREE.Mesh(
        slashGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfb7185,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.slashPool.push({
        active: false,
        mesh,
        age: 0,
        maxAge: 0.45,
        delay: 0,
        maxRadius: 4,
        spinSpeed: 10,
      });
    }

    // Pre-allocate Tai Chi Yin-Yang Ground Domain Pool (8)
    const taiChiGeo = new THREE.PlaneGeometry(2, 2);
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(
        taiChiGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.taiChiSeal,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.taiChiPool.push({
        active: false,
        mesh,
        age: 0,
        maxAge: 1.0,
        maxRadius: 9,
      });
    }

    // Pre-allocate Divine Lotus Mandala Ground Domain Pool (6)
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(
        taiChiGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.divineMandala,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.divineMandalaPool.push({
        active: false,
        mesh,
        age: 0,
        maxAge: 1.35,
        maxRadius: 12,
      });
    }

    // Pre-allocate Cosmic Descending Heavenly Mandate Fishing Rod Pool (4) for Sở Tân
    const rodShaftGeo = new THREE.CylinderGeometry(0.18, 0.28, 12.0, 12);
    const rodAuraGeo = new THREE.CylinderGeometry(0.55, 0.72, 12.2, 12, 1, true);
    const rodReelGeo = new THREE.OctahedronGeometry(0.85, 1);
    const rodHaloGeo = new THREE.TorusGeometry(1.15, 0.14, 8, 24);
    const rodHookGeo = new THREE.ConeGeometry(0.5, 1.5, 8);
    const rodLineGeo = new THREE.CylinderGeometry(0.055, 0.055, 16, 8);
    const rodPortalGeo = new THREE.CircleGeometry(3.8, 32);

    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const portalMesh = new THREE.Mesh(
        rodPortalGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.cosmicHalo,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      portalMesh.rotation.x = -Math.PI / 2;
      portalMesh.position.y = 26;
      group.add(portalMesh);

      const rodGroup = new THREE.Group();
      const shaftMesh = new THREE.Mesh(
        rodShaftGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.98,
        }),
      );
      const auraMesh = new THREE.Mesh(
        rodAuraGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const reelMesh = new THREE.Mesh(
        rodReelGeo,
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          transparent: true,
          opacity: 0.96,
        }),
      );
      reelMesh.position.y = -2.0;
      const reelRingMesh = new THREE.Mesh(
        rodHaloGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.92,
        }),
      );
      reelRingMesh.position.y = -2.0;
      reelRingMesh.rotation.x = Math.PI / 2;
      const hookMesh = new THREE.Mesh(
        rodHookGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.98,
        }),
      );
      hookMesh.rotation.x = Math.PI;
      hookMesh.position.y = -6.5;
      const lineMesh = new THREE.Mesh(
        rodLineGeo,
        new THREE.MeshBasicMaterial({
          color: 0xe879f9,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      lineMesh.position.y = 12;
      rodGroup.add(shaftMesh, auraMesh, reelMesh, reelRingMesh, hookMesh, lineMesh);
      group.add(rodGroup);

      group.visible = false;
      this.scene.add(group);
      this.cosmicRodPool.push({
        active: false,
        group,
        rodGroup,
        portalMesh,
        age: 0,
        maxAge: 1.65,
        targetX: 0,
        targetZ: 0,
      });
    }

    // Pre-allocate Auspicious Cloud + 18 Golden Rods Pool (18) for Tường Vân Thập Bát Điếu
    const cloudPuffGeo = new THREE.SphereGeometry(0.45, 10, 8);
    const miniRodGeo = new THREE.CylinderGeometry(0.055, 0.085, 4.4, 8);
    const miniAuraGeo = new THREE.CylinderGeometry(0.18, 0.24, 4.5, 8, 1, true);
    const miniTipGeo = new THREE.ConeGeometry(0.18, 0.56, 6);
    const miniRingGeo = new THREE.TorusGeometry(0.32, 0.045, 6, 16);

    for (let i = 0; i < 18; i++) {
      const group = new THREE.Group();
      const cloudGroup = new THREE.Group();
      const cloudMeshes: THREE.Mesh[] = [];
      const puffOffsets: [number, number, number, number][] = [
        [0, 0, 0, 1.15],
        [-0.45, -0.08, 0.14, 0.85],
        [0.45, -0.06, -0.14, 0.88],
        [0.08, 0.14, 0.28, 0.72],
      ];
      for (let p = 0; p < puffOffsets.length; p++) {
        const [px, py, pz, ps] = puffOffsets[p];
        const m = new THREE.Mesh(
          cloudPuffGeo,
          new THREE.MeshBasicMaterial({
            color: p % 2 === 0 ? 0xfef08a : 0xf9a8d4,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        m.position.set(px, py, pz);
        m.scale.set(ps * 1.25, ps * 0.72, ps);
        cloudGroup.add(m);
        cloudMeshes.push(m);
      }
      group.add(cloudGroup);

      const rodGroup = new THREE.Group();
      const rodMeshes: THREE.Mesh[] = [];
      const mShaft = new THREE.Mesh(
        miniRodGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.96,
        }),
      );
      const mAura = new THREE.Mesh(
        miniAuraGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfb923c,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const mTip = new THREE.Mesh(
        miniTipGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.98,
        }),
      );
      mTip.rotation.x = Math.PI;
      mTip.position.y = -2.42;
      const mRing = new THREE.Mesh(
        miniRingGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mRing.rotation.x = Math.PI / 2;
      mRing.position.y = 1.6;
      rodGroup.add(mShaft, mAura, mTip, mRing);
      rodMeshes.push(mShaft, mAura, mTip, mRing);
      group.add(rodGroup);

      group.visible = false;
      this.scene.add(group);
      this.auspiciousCloudPool.push({
        active: false,
        group,
        cloudGroup,
        rodGroup,
        cloudMeshes,
        rodMeshes,
        age: 0,
        maxAge: 1.15,
        delay: 0,
        startY: 11,
        targetY: 2.3,
      });
    }

    // Pre-allocate Cửu Ngũ Chí Tôn 3D Seal + Rotating Concentric Dragon Rings Pool (4)
    const cnDiscGeo = new THREE.PlaneGeometry(2, 2);
    const cnRingGeo1 = new THREE.TorusGeometry(0.95, 0.045, 8, 36);
    const cnRingGeo2 = new THREE.TorusGeometry(0.72, 0.04, 8, 32);
    const cnRingGeo3 = new THREE.TorusGeometry(0.5, 0.035, 8, 28);
    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const discMesh = new THREE.Mesh(
        cnDiscGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.cuuNguSeal,
          transparent: true,
          opacity: 0.98,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      discMesh.rotation.x = -Math.PI / 2;
      group.add(discMesh);

      const torusRings: THREE.Mesh[] = [];
      const geos = [cnRingGeo1, cnRingGeo2, cnRingGeo3];
      const cols = [0xfde047, 0xf97316, 0x38bdf8];
      for (let t = 0; t < 3; t++) {
        const tm = new THREE.Mesh(
          geos[t],
          new THREE.MeshBasicMaterial({
            color: cols[t],
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        tm.position.y = 0.32 + t * 0.28;
        tm.rotation.x = Math.PI / 2 + (t === 1 ? 0.38 : t === 2 ? -0.35 : 0);
        group.add(tm);
        torusRings.push(tm);
      }

      group.visible = false;
      this.scene.add(group);
      this.cuuNguSealPool.push({
        active: false,
        group,
        discMesh,
        torusRings,
        age: 0,
        maxAge: 1.45,
        maxRadius: 11,
      });
    }

    // Pre-allocate Tứ Thánh Thú Flying Spirit Strikes Pool (8)
    const bsCoreGeo = new THREE.OctahedronGeometry(0.48, 1);
    const bsHaloGeo = new THREE.TorusGeometry(0.75, 0.08, 8, 24);
    const bsTrailGeo = new THREE.ConeGeometry(0.36, 2.2, 8);
    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      const coreMesh = new THREE.Mesh(
        bsCoreGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.96,
        }),
      );
      const haloMesh = new THREE.Mesh(
        bsHaloGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const trailMesh = new THREE.Mesh(
        bsTrailGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      trailMesh.rotation.x = -Math.PI / 2;
      trailMesh.position.z = -1.0;
      group.add(coreMesh, haloMesh, trailMesh);
      group.visible = false;
      this.scene.add(group);
      this.beastStrikePool.push({
        active: false,
        group,
        coreMesh,
        haloMesh,
        trailMesh,
        age: 0,
        maxAge: 0.68,
        delay: 0,
        startX: 0,
        startY: 2,
        startZ: 0,
        endX: 0,
        endY: 1,
        endZ: 0,
        orbitSpin: 0,
      });
    }

    // Pre-allocate Long Hồn Đoạn Hải (White Dragon Ocean-Cleaving) Pool (4)
    const wdSealGeo = new THREE.PlaneGeometry(2, 2);
    const wdWaveBodyGeo = new THREE.BoxGeometry(1.15, 3.2, 12.0);
    const wdWaveCrestGeo = new THREE.CylinderGeometry(0.42, 0.72, 12.2, 10);
    const wdCleaveArcGeo = new THREE.RingGeometry(0.68, 1.0, 32, 1, 0, Math.PI * 1.45);
    const wdDiveHeadGeo = new THREE.BoxGeometry(0.95, 0.72, 1.15);
    const wdDiveSnoutGeo = new THREE.BoxGeometry(0.62, 0.44, 0.85);
    const wdDiveHornGeo = new THREE.ConeGeometry(0.14, 1.15, 7);
    const wdDiveHaloGeo = new THREE.TorusGeometry(1.35, 0.11, 8, 28);
    const wdDiveSegGeo = new THREE.SphereGeometry(0.55, 12, 10);
    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();

      const seaSealMesh = new THREE.Mesh(
        wdSealGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.whiteDragonSeaSeal,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      seaSealMesh.rotation.x = -Math.PI / 2;
      seaSealMesh.position.y = 0.12;
      group.add(seaSealMesh);

      const makeWaveWall = (side: -1 | 1) => {
        const wall = new THREE.Group();
        const body = new THREE.Mesh(
          wdWaveBodyGeo,
          new THREE.MeshBasicMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        body.position.y = 1.5;
        body.rotation.z = side * 0.24;
        const foam = new THREE.Mesh(
          wdWaveCrestGeo,
          new THREE.MeshBasicMaterial({
            color: 0xf8fafc,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        foam.rotation.x = Math.PI / 2;
        foam.position.set(side * 0.35, 3.05, 0);
        wall.add(body, foam);
        return wall;
      };
      const leftWaveWall = makeWaveWall(-1);
      const rightWaveWall = makeWaveWall(1);
      group.add(leftWaveWall, rightWaveWall);

      const cleaveArcMesh = new THREE.Mesh(
        wdCleaveArcGeo,
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      cleaveArcMesh.rotation.x = -Math.PI / 2;
      cleaveArcMesh.position.y = 0.45;
      group.add(cleaveArcMesh);

      const dragonDiveGroup = new THREE.Group();
      const dHead = new THREE.Mesh(
        wdDiveHeadGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf8fafc,
          transparent: true,
          opacity: 0.98,
        }),
      );
      const dSnout = new THREE.Mesh(
        wdDiveSnoutGeo,
        new THREE.MeshBasicMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.96,
        }),
      );
      dSnout.position.set(0, -0.04, 0.85);
      const dHornL = new THREE.Mesh(
        wdDiveHornGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.95,
        }),
      );
      dHornL.position.set(-0.3, 0.72, -0.25);
      dHornL.rotation.set(-0.65, 0, 0.28);
      const dHornR = new THREE.Mesh(
        wdDiveHornGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.95,
        }),
      );
      dHornR.position.set(0.3, 0.72, -0.25);
      dHornR.rotation.set(-0.65, 0, -0.28);
      const dHalo = new THREE.Mesh(
        wdDiveHaloGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      dHalo.position.set(0, 0.1, -0.35);
      dragonDiveGroup.add(dHead, dSnout, dHornL, dHornR, dHalo);

      const dragonSegments: THREE.Mesh[] = [];
      for (let s = 1; s <= 7; s++) {
        const seg = new THREE.Mesh(
          wdDiveSegGeo,
          new THREE.MeshBasicMaterial({
            color: s % 2 === 0 ? 0x7dd3fc : 0xf8fafc,
            transparent: true,
            opacity: 0.95 - s * 0.06,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        seg.scale.setScalar(1.05 - s * 0.1);
        seg.position.set(0, s * 0.18, -s * 0.92);
        dragonDiveGroup.add(seg);
        dragonSegments.push(seg);
      }
      group.add(dragonDiveGroup);

      group.visible = false;
      this.scene.add(group);
      this.whiteDragonCleavePool.push({
        active: false,
        group,
        seaSealMesh,
        leftWaveWall,
        rightWaveWall,
        cleaveArcMesh,
        dragonDiveGroup,
        dragonSegments,
        age: 0,
        maxAge: 1.55,
        maxRadius: 12,
        startX: 0,
        startZ: 0,
        targetX: 0,
        targetZ: 0,
        dirAngle: 0,
      });
    }

    // Pre-allocate 3D Swirling Cyclone / Tornado Pool (10) for Titan Fanman
    const tornConeGeo = new THREE.CylinderGeometry(1.35, 0.24, 1.0, 18, 1, true);
    tornConeGeo.translate(0, 0.5, 0);
    const tornRingGeo = new THREE.TorusGeometry(1.0, 0.085, 8, 28);
    const tornSealGeo = new THREE.PlaneGeometry(2.2, 2.2);
    for (let i = 0; i < 10; i++) {
      const group = new THREE.Group();

      const baseSeal = new THREE.Mesh(
        tornSealGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.titanFanSeal,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      baseSeal.rotation.x = -Math.PI / 2;
      baseSeal.position.y = 0.12;
      group.add(baseSeal);

      const coreCone = new THREE.Mesh(
        tornConeGeo,
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      group.add(coreCone);

      const rings: THREE.Mesh[] = [];
      for (let r = 0; r < 6; r++) {
        const ring = new THREE.Mesh(
          tornRingGeo,
          new THREE.MeshBasicMaterial({
            color: r % 3 === 2 ? 0xf97316 : r % 2 === 0 ? 0x22d3ee : 0xe0f2fe,
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        const hFrac = (r + 0.5) / 6;
        ring.position.y = hFrac;
        const rad = 0.3 + hFrac * 1.15;
        ring.scale.setScalar(rad);
        ring.rotation.x = Math.PI / 2 + (r % 2 === 0 ? 0.14 : -0.14);
        group.add(ring);
        rings.push(ring);
      }

      group.visible = false;
      this.scene.add(group);
      this.tornadoPool.push({
        active: false,
        group,
        rings,
        coreCone,
        baseSeal,
        age: 0,
        maxAge: 1.45,
        delay: 0,
        maxRadius: 3.0,
        maxHeight: 8.0,
      });
    }

    // Pooled Summoned Santa Avatar for "Triệu hồi Santa" skill
    const summonHaloGeo = new THREE.RingGeometry(1.1, 3.2, 48);
    for (let i = 0; i < 3; i++) {
      const group = new THREE.Group();
      const avatarRig = buildUnitModel('santa_tv_man_error', this.textures);
      avatarRig.auraBase.visible = false;
      avatarRig.group.scale.multiplyScalar(1.38);
      group.add(avatarRig.group);

      const haloMesh = new THREE.Mesh(
        summonHaloGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.santaErrorSeal,
          color: 0xff2a55,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.y = 0.16;
      group.add(haloMesh);

      group.visible = false;
      this.scene.add(group);
      this.santaAvatarPool.push({
        active: false,
        group,
        avatarGroup: avatarRig.group,
        rings: avatarRig.santaErrorRings ?? [],
        haloMesh,
        age: 0,
        maxAge: 2.05,
        targetX: 0,
        targetZ: 0,
      });
    }

    // Pooled Torn Dimensional Sky Rift for "Xé rách không gian" skill
    const riftCrackGeo = new THREE.BoxGeometry(10.5, 0.42, 0.45);
    const riftInnerGeo = new THREE.BoxGeometry(9.6, 0.18, 0.56);
    const riftVoidGeo = new THREE.PlaneGeometry(8.8, 1.45);
    const hellPillarGeo = new THREE.CylinderGeometry(1.15, 2.35, 11.4, 24, 1, true);
    const hellCoreGeo = new THREE.CylinderGeometry(0.45, 0.95, 11.4, 18, 1, true);
    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();

      const voidCore = new THREE.Mesh(
        riftVoidGeo,
        new THREE.MeshBasicMaterial({
          color: 0x090208,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      voidCore.position.set(0, 10.6, 0);
      voidCore.rotation.z = 0.24;
      group.add(voidCore);

      const outerCrack = new THREE.Mesh(
        riftCrackGeo,
        new THREE.MeshBasicMaterial({
          color: 0xff2a55,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      outerCrack.position.set(0, 10.6, 0);
      outerCrack.rotation.z = 0.24;
      group.add(outerCrack);

      const innerCrack = new THREE.Mesh(
        riftInnerGeo,
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      innerCrack.position.set(0, 10.6, 0);
      innerCrack.rotation.z = 0.24;
      group.add(innerCrack);

      const hellPillar = new THREE.Mesh(
        hellPillarGeo,
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      hellPillar.position.set(0, 5.2, 0);
      group.add(hellPillar);

      const hellCore = new THREE.Mesh(
        hellCoreGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      hellCore.position.set(0, 5.2, 0);
      group.add(hellCore);

      group.visible = false;
      this.scene.add(group);
      this.skyRiftPool.push({
        active: false,
        group,
        outerCrack,
        innerCrack,
        voidCore,
        hellPillar,
        hellCore,
        age: 0,
        maxAge: 1.55,
        maxRadius: 4.0,
      });
    }

    this.scene.add(this.lobbyGroup);
    this.lobbyGroup.add(this.lobbyPedestalGroup);
    this.scene.add(this.battleGroup);

    this.lobbyHandles = buildWideLobbyScene(this.lobbyGroup, this.textures, this.isSoftwareGl);
    this.setScreen('lobby', ['cameraman_basic', 'speakerman_mini'], MAPS[0].id, false, null, 1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = () => {
    this.keysHeld = {};
    this.virtualMove.set(0, 0);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    // Ignore typing in chat/name inputs
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.keysHeld[e.code] = true;
    if (this.screen === 'playing') {
      if (e.code === 'Space') {
        e.preventDefault();
        this.triggerCommanderPulse();
      } else if (e.code === 'Escape') {
        if (this.placingUnitId) {
          this.setPlacingUnit(null);
        } else if (this.selectedUnitUid) {
          this.selectPlacedUnit(null);
        } else if (this.status === 'active' || this.status === 'idle' || this.status === 'paused') {
          this.togglePause();
        }
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld[e.code] = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.placingUnitId) {
      e.preventDefault();
      this.setPlacingUnit(null);
    }
  };

  private updateRayFromEvent(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_mouseNdc, this.camera);
  }

  private onPointerMove = (e: PointerEvent) => {
    if (this.screen !== 'playing' || !this.placingUnitId) return;
    this.updateRayFromEvent(e);
    const hit = this.raycaster.ray.intersectPlane(_groundPlane, _v3A);
    if (hit) {
      this.cursorGroundPos.copy(hit);
      this.cursorOnGround = true;
      this.updatePlacementPreview();
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    this.pointerDownId = e.pointerId;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (this.pointerDownId === e.pointerId) {
      this.pointerDownId = null;
    }
  };

  private findClickedPlacedUnit(): PlacedUnitEntity | null {
    if (this.placedUnits.length === 0) return null;

    // 1. Direct 3D mesh raycast against unit rigs (clicking torso, head, wings, fans, weapons, etc.)
    this.battleGroup.updateMatrixWorld(true);
    const groupToUnit = new Map<THREE.Object3D, PlacedUnitEntity>();
    const unitGroups: THREE.Object3D[] = [];
    for (const u of this.placedUnits) {
      groupToUnit.set(u.rig.group, u);
      unitGroups.push(u.rig.group);
    }

    const meshHits = this.raycaster.intersectObjects(unitGroups, true);
    for (const hit of meshHits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        const matched = groupToUnit.get(cur);
        if (matched) return matched;
        cur = cur.parent;
      }
    }

    // 2. Vertical cylinder proximity fallback (handles gaps between limbs or silhouette edges)
    let bestRayUnit: PlacedUnitEntity | null = null;
    let bestRayDistSq = Infinity;
    for (const u of this.placedUnits) {
      const scale = Math.max(1, u.rig.group.scale.x);
      const radius = 1.05 * scale;
      _v3B.set(u.x, 0, u.z);
      _v3C.set(u.x, 3.1 * scale, u.z);
      const distSq = this.raycaster.ray.distanceSqToSegment(_v3B, _v3C);
      if (distSq <= radius * radius && distSq < bestRayDistSq) {
        bestRayDistSq = distSq;
        bestRayUnit = u;
      }
    }
    if (bestRayUnit) return bestRayUnit;

    // 3. Ground-plane footprint fallback
    const groundHit = this.raycaster.ray.intersectPlane(_groundPlane, _v3A);
    if (groundHit) {
      let clickedUnit: PlacedUnitEntity | null = null;
      let bestDist = Infinity;
      for (const u of this.placedUnits) {
        const scale = Math.max(1, u.rig.group.scale.x);
        const maxDist = Math.max(1.65, 1.35 * scale);
        const d = Math.hypot(groundHit.x - u.x, groundHit.z - u.z);
        if (d <= maxDist && d < bestDist) {
          bestDist = d;
          clickedUnit = u;
        }
      }
      if (clickedUnit) return clickedUnit;
    }

    return null;
  }

  private onPointerUp = (e: PointerEvent) => {
    if (this.screen !== 'playing') return;
    if (e.button === 2) {
      if (this.placingUnitId) this.setPlacingUnit(null);
      return;
    }
    if (this.pointerDownId !== null && e.pointerId !== this.pointerDownId) return;
    this.pointerDownId = null;

    const moveDist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    const maxTapMove = e.pointerType === 'touch' ? 20 : 12;
    if (moveDist > maxTapMove) return;

    this.updateRayFromEvent(e);

    if (this.placingUnitId) {
      const hit = this.raycaster.ray.intersectPlane(_groundPlane, _v3A);
      if (!hit) return;
      this.cursorGroundPos.copy(hit);
      this.cursorOnGround = true;
      this.updatePlacementPreview();
      if (this.placementValid) {
        this.placeUnitAt(this.placingUnitId, hit.x, hit.z);
      }
      return;
    }

    // Select placed unit on click/tap
    const clickedUnit = this.findClickedPlacedUnit();
    this.selectPlacedUnit(clickedUnit ? clickedUnit.uid : null);
  };

  // --- Public API ---

  public setLocalIdentity(id: string, name: string) {
    this.localPlayerId = id;
    this.localPlayerName = name;
  }

  public setVirtualMove(x: number, z: number) {
    this.virtualMove.set(x, z);
  }

  public syncRemotePlayers(players: OnlinePlayerSummary[], localId: string | null) {
    const incomingIds = new Set<string>();
    for (const p of players) {
      if (p.id === localId) continue;
      // Show players in lobby when we are in lobby, or in the same room when in battle
      const visibleInCurrentContext =
        this.screen === 'lobby'
          ? !p.roomCode || p.roomCode === this.activeRoomCode
          : Boolean(this.activeRoomCode && p.roomCode === this.activeRoomCode);

      if (!visibleInCurrentContext) continue;
      incomingIds.add(p.id);

      let vis = this.remotePlayers.get(p.id);
      if (!vis) {
        const rig = buildCommanderModel(this.textures, p.color, false);
        rig.auraRing.visible = false;
        const nameSprite = makeNameTagSprite(p.name, p.color);
        rig.group.add(nameSprite);
        rig.group.position.set(p.x, 0, p.z);
        this.scene.add(rig.group);
        vis = {
          id: p.id,
          name: p.name,
          color: p.color,
          roomCode: p.roomCode,
          rig,
          targetPos: new THREE.Vector3(p.x, 0, p.z),
          targetYaw: p.yaw,
          walkCycle: 0,
          nameSprite,
        };
        this.remotePlayers.set(p.id, vis);
      } else {
        vis.targetPos.set(p.x, 0, p.z);
        vis.targetYaw = p.yaw;
        vis.roomCode = p.roomCode;
      }
    }

    for (const [id, vis] of this.remotePlayers) {
      if (!incomingIds.has(id)) {
        this.scene.remove(vis.rig.group);
        vis.nameSprite.material.map?.dispose();
        vis.nameSprite.material.dispose();
        this.remotePlayers.delete(id);
      }
    }
  }

  public moveRemotePlayer(id: string, x: number, z: number, yaw: number) {
    const vis = this.remotePlayers.get(id);
    if (vis) {
      vis.targetPos.set(x, 0, z);
      vis.targetYaw = yaw;
    }
  }

  public setScreen(
    screen: GameScreen,
    equippedUnits: UnitId[],
    mapId: MapConfig['id'],
    isOnlineMatch = false,
    roomCode: string | null = null,
    teammatesCount = 1,
    endlessMode = false,
    unitOverrides: Partial<Record<UnitId, UnitBattleOverride>> = {},
  ) {
    this.screen = screen;
    this.mapConfig = MAPS.find((m) => m.id === mapId) || MAPS[0];
    this.isOnlineMatch = isOnlineMatch;
    this.activeRoomCode = roomCode;
    this.teammatesCount = teammatesCount;
    this.endlessMode = endlessMode;
    this.unitOverrides = unitOverrides;

    if (screen === 'lobby') {
      this.clearBattleEntities();
      this.lobbyGroup.visible = true;
      this.battleGroup.visible = false;
      this.setPlacingUnit(null);
      this.selectPlacedUnit(null);
      this.stopMcRiftCutscene(false);
      this.applySceneAtmosphere();
      this.updateLobbyLoadout(equippedUnits);

      this.commanderPos.set(0, 0, 5.5);
      this.commanderYaw = Math.PI;
      this.commander.group.position.copy(this.commanderPos);
      this.commander.group.rotation.y = this.commanderYaw;
      this.commander.auraRing.visible = false;
      this.cameraGlideActive = false;

      this.controls.target.set(0, 1.3, 2.5);
      this.camera.position.set(0, 9.5, 19.5);
      this.controls.update();
    } else {
      this.lobbyGroup.visible = false;
      this.battleGroup.visible = true;
      this.buildBattleMap(this.mapConfig);
      this.resetBattleState();

      this.commander.auraRing.visible = true;
      this.commanderPos.set(0, 0, 2.5);
      this.commanderYaw = Math.PI;
      this.commander.group.position.copy(this.commanderPos);
      this.commander.group.rotation.y = this.commanderYaw;
      this.cameraGlideActive = false;

      this.controls.target.set(0, 0.5, 1.5);
      this.camera.position.set(0, 21, 21);
      this.controls.update();
      this.emitBattleSnapshot(true);
    }
  }

  public updateLobbyLoadout(equippedUnits: UnitId[]) {
    this.clearGroupChildren(this.lobbyPedestalGroup);
    this.lobbyPedestalUnits = [];
    this.lobbyPedestalRigs = [];

    // 5 Tiered Illuminated Octagonal Display Pedestals in West Armory Pavilion (-15, 0) facing East (+X)
    const pedBaseMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      map: this.textures.metalPlate,
      roughness: 0.42,
      metalness: 0.72,
    });
    const pedCapMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.24,
      metalness: 0.88,
    });
    const pedRimMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
    });
    const pedGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.22,
      metalness: 0.9,
    });
    const pedSpotMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pedBaseGeo = new THREE.CylinderGeometry(1.1, 1.28, 0.18, 8);
    const pedTopGeo = new THREE.CylinderGeometry(0.86, 0.98, 0.18, 8);
    const pedGoldGeo = new THREE.TorusGeometry(0.92, 0.035, 8, 24);
    const pedRingGeo = new THREE.RingGeometry(0.94, 1.08, 24);
    const pedBeamGeo = new THREE.ConeGeometry(1.12, 3.8, 16, 1, true);

    for (let i = 0; i < 5; i++) {
      const px = -15.2 + (i % 2 === 0 ? 0.2 : -1.35);
      const pz = (i - 2) * 2.85;

      const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
      pedBase.position.set(px, 0.09, pz);
      pedBase.rotation.y = Math.PI / 8;
      pedBase.receiveShadow = true;
      pedBase.castShadow = true;
      this.lobbyPedestalGroup.add(pedBase);

      const pedTop = new THREE.Mesh(pedTopGeo, pedCapMat);
      pedTop.position.set(px, 0.26, pz);
      pedTop.rotation.y = Math.PI / 8;
      pedTop.receiveShadow = true;
      this.lobbyPedestalGroup.add(pedTop);

      const pedGold = new THREE.Mesh(pedGoldGeo, pedGoldMat);
      pedGold.rotation.x = Math.PI / 2;
      pedGold.position.set(px, 0.19, pz);
      this.lobbyPedestalGroup.add(pedGold);

      const pedRim = new THREE.Mesh(pedRingGeo, pedRimMat);
      pedRim.rotation.x = -Math.PI / 2;
      pedRim.position.set(px, 0.355, pz);
      this.lobbyPedestalGroup.add(pedRim);

      const spotBeam = new THREE.Mesh(pedBeamGeo, pedSpotMat);
      spotBeam.position.set(px, 2.25, pz);
      this.lobbyPedestalGroup.add(spotBeam);

      const unitId = equippedUnits[i];
      if (unitId) {
        const rig = buildUnitModel(unitId, this.textures);
        rig.group.position.set(px, 0.35, pz);
        rig.group.lookAt(0, 0.35, pz);
        this.lobbyPedestalGroup.add(rig.group);
        this.lobbyPedestalUnits.push(rig.group);
        this.lobbyPedestalRigs.push(rig);
      }
    }
  }

  public teleportCommanderToZone(target: LobbyTeleportTarget) {
    if (this.screen !== 'lobby') return;

    let tx = 0;
    let tz = 4.2;
    let yaw = Math.PI;
    let ringColor = 0x38bdf8;

    switch (target) {
      case 'gacha':
        tx = 0;
        tz = -11.4;
        yaw = Math.PI;
        ringColor = 0xf59e0b;
        break;
      case 'nightmare_gacha':
      case 'christmas_gacha':
        tx = 8.2;
        tz = -8.2;
        yaw = Math.PI * 0.75;
        ringColor = 0xc084fc;
        break;
      case 'armory':
        tx = -10.8;
        tz = 0;
        yaw = -Math.PI / 2;
        ringColor = 0x38bdf8;
        break;
      case 'online':
        tx = 11.4;
        tz = 0;
        yaw = Math.PI / 2;
        ringColor = 0x22c55e;
        break;
      case 'battle':
        tx = 0;
        tz = 11.4;
        yaw = 0;
        ringColor = 0xf43f5e;
        break;
      case 'center':
      default:
        tx = 0;
        tz = 4.2;
        yaw = Math.PI;
        ringColor = 0x38bdf8;
        break;
    }

    this.commanderPos.set(tx, 0, tz);
    this.commanderYaw = yaw;
    this.commander.group.position.copy(this.commanderPos);
    this.commander.group.rotation.y = this.commanderYaw;
    this.cameraGlideActive = true;

    this.spawnShockRing(tx, tz, 2.8, ringColor);
    this.spawnBurst(tx, 0.8, tz, ringColor, 12);
    soundEngine.playPlaceUnit();

    this.callbacks.onLocalMove(tx, tz, yaw);
    const zone = this.detectLobbyZone();
    if (zone !== this.activeLobbyZone) {
      this.activeLobbyZone = zone;
      this.callbacks.onLobbyZoneChange(zone);
    }
  }

  public resetCameraToCommander() {
    this.cameraGlideActive = false;
    if (this.screen === 'playing') {
      this.controls.target.set(this.commanderPos.x, 0.6, this.commanderPos.z);
      this.camera.position.set(this.commanderPos.x, 20, this.commanderPos.z + 19);
    } else {
      this.controls.target.set(this.commanderPos.x, 1.3, this.commanderPos.z);
      this.camera.position.set(this.commanderPos.x, 9.5, this.commanderPos.z + 14);
    }
  }

  public getUnbankedCoins(): number {
    return Math.max(0, this.earnedCoins - this.bankedCoins);
  }

  private isNightmareMap(): boolean {
    return this.mapConfig.id === 'nightmare_realm';
  }

  private isChristmasMap(): boolean {
    return this.mapConfig.id === 'christmas_wonderland' || this.isNightmareMap();
  }

  private isMinecraftMap(): boolean {
    return this.mapConfig.id === 'minecraft_overworld';
  }

  private getActiveTotalWaves(): number {
    return this.isMinecraftMap()
      ? MINECRAFT_TOTAL_WAVES
      : this.isNightmareMap()
        ? NIGHTMARE_TOTAL_WAVES
        : this.isChristmasMap()
          ? CHRISTMAS_TOTAL_WAVES
          : WAVES.length;
  }

  public startNextWave(fromRemote = false, forcedWave?: number) {
    if (this.screen !== 'playing' || this.waveActive) return;
    if (this.status === 'victory' || this.status === 'gameover') return;
    if (!this.endlessMode && this.wave >= this.getActiveTotalWaves()) return;

    this.status = 'active';
    this.wave = forcedWave ?? this.wave + 1;
    this.waveActive = true;
    this.autoWaveCountdown = 0;

    if (!fromRemote && this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.waveStart(this.wave);
    }

    const waveCfg = this.isMinecraftMap()
      ? generateMinecraftWaveConfig(this.wave)
      : this.isNightmareMap()
        ? generateNightmareWaveConfig(this.wave)
        : this.isChristmasMap()
          ? generateChristmasWaveConfig(this.wave)
          : generateEndlessWaveConfig(this.wave);
    this.spawnQueue = [];
    for (const grp of waveCfg.groups) {
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push({
          enemyType: grp.enemyType,
          waitTime: i === 0 ? grp.delayBefore : grp.interval,
        });
      }
    }
    this.spawnTimer = this.spawnQueue.length > 0 ? this.spawnQueue[0].waitTime : 0;
    this.showAnnouncement(`WAVE ${waveCfg.waveNumber}: ${waveCfg.title}`, 2.4);
    soundEngine.playWaveStart();
    this.maybeSpawnActiveWeatherBoss();
    this.emitBattleSnapshot(true);
  }

  public toggleAutoWave() {
    this.autoWave = !this.autoWave;
    this.emitBattleSnapshot(true);
  }

  public toggleAutoSkill() {
    this.autoSkill = !this.autoSkill;
    this.emitBattleSnapshot(true);
  }

  public triggerSelectedUnitSkill(skillIndex = 0) {
    if (this.screen !== 'playing' || !this.selectedUnitUid) return;
    if (this.status === 'paused' || this.status === 'victory' || this.status === 'gameover') return;
    const unit = this.placedUnits.find((u) => u.uid === this.selectedUnitUid);
    if (!unit) return;

    const allSkills = getUnitAllSkills(unit.unitId);
    const safeIdx =
      skillIndex >= 0 && skillIndex < allSkills.length ? skillIndex : 0;
    const chosenVariant = allSkills[safeIdx];
    if (chosenVariant?.requiresForm2 && !unit.form2Active) {
      this.showAnnouncement(
        `${UNITS[unit.unitId].name}: Cần hạ đủ ${SO_TAN_FORM2_KILLS_REQUIRED} Skibidi để mở Form 2 (${unit.kills}/${SO_TAN_FORM2_KILLS_REQUIRED})!`,
        1.8,
      );
      return;
    }

    const slotCd = unit.skillCooldowns[safeIdx] ?? unit.skillCooldown;
    if (slotCd > 0) {
      this.showAnnouncement(
        `${chosenVariant?.name || UNITS[unit.unitId].name}: Chờ hồi chiêu ${slotCd.toFixed(1)}s`,
        1.2,
      );
      return;
    }

    const stats = getUnitStatsAtLevel(unit.unitId, unit.level, unit.maxLevelCap);
    let target: EnemyEntity | null = null;
    let bestScore = -Infinity;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      const d = Math.hypot(
        enemy.rig.group.position.x - unit.x,
        enemy.rig.group.position.z - unit.z,
      );
      if (d <= stats.range + 2.5) {
        const score = enemy.hp * 0.5 + enemy.distanceTraveled * 10;
        if (score > bestScore) {
          bestScore = score;
          target = enemy;
        }
      }
    }

    if (!target) {
      if (UNITS[unit.unitId].isBooster) {
        this.castUnitSkill(unit, unit.x, unit.z, false, safeIdx);
        this.emitBattleSnapshot(true);
        return;
      }
      this.showAnnouncement(`${UNITS[unit.unitId].name}: Chưa có mục tiêu trong tầm Skill!`, 1.3);
      return;
    }

    this.castUnitSkill(
      unit,
      target.rig.group.position.x,
      target.rig.group.position.z,
      false,
      safeIdx,
    );
    this.emitBattleSnapshot(true);
  }

  public toggleSpeed(fromRemote = false, forcedSpeed?: SpeedMultiplier) {
    if (forcedSpeed !== undefined && SPEED_MULTIPLIERS.includes(forcedSpeed)) {
      this.speedMultiplier = forcedSpeed;
    } else {
      const idx = SPEED_MULTIPLIERS.indexOf(this.speedMultiplier);
      this.speedMultiplier = SPEED_MULTIPLIERS[(idx + 1) % SPEED_MULTIPLIERS.length];
    }
    if (!fromRemote && this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.speedToggle(this.speedMultiplier);
    }
    this.emitBattleSnapshot(true);
  }

  public togglePause() {
    if (this.status === 'victory' || this.status === 'gameover') return;
    this.status = this.status === 'paused' ? (this.waveActive ? 'active' : 'idle') : 'paused';
    this.emitBattleSnapshot(true);
  }

  public restartBattle() {
    if (this.screen !== 'playing') return;
    this.clearBattleEntities();
    this.resetBattleState();
    this.emitBattleSnapshot(true);
  }

  public setPlacingUnit(unitId: UnitId | null) {
    this.placingUnitId = unitId;
    if (this.placementGhostGroup) {
      this.scene.remove(this.placementGhostGroup);
      this.placementGhostGroup = null;
    }

    if (unitId) {
      this.selectPlacedUnit(null);
      const rig = buildUnitModel(unitId, this.textures);
      rig.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = false;
          m.receiveShadow = false;
          const mat = (m.material as THREE.Material).clone();
          mat.transparent = true;
          mat.opacity = 0.56;
          m.material = mat;
        }
      });
      this.placementGhostGroup = rig.group;
      this.placementGhostGroup.position.copy(this.commanderPos);
      this.scene.add(this.placementGhostGroup);
      this.cursorGroundPos.copy(this.commanderPos);
      this.cursorOnGround = true;
      this.updatePlacementPreview();
    } else {
      this.placementRangeRing.visible = false;
      this.placementRangeFill.visible = false;
    }
    this.emitBattleSnapshot(true);
  }

  public selectPlacedUnit(uid: string | null) {
    this.selectedUnitUid = uid;
    if (!uid) {
      this.selectedRangeGroup.visible = false;
    } else {
      const unit = this.placedUnits.find((u) => u.uid === uid);
      if (unit) {
        this.syncSelectedRangeVisual(unit);
      } else {
        this.selectedUnitUid = null;
        this.selectedRangeGroup.visible = false;
      }
    }
    this.emitBattleSnapshot(true);
  }

  public addBattleCash(amount: number, reason?: string) {
    if (!Number.isFinite(amount) || amount === 0) return;
    if (this.screen !== 'playing') {
      this.pendingAdminCashBonus = Math.max(0, this.pendingAdminCashBonus + amount);
      return;
    }
    this.cash = Math.max(0, this.cash + amount);
    this.spawnBurst(this.commanderPos.x, 1.2, this.commanderPos.z, 0xfacc15, 14);
    soundEngine.playCoin();
    const label = amount > 0 ? `+$${formatCompactDamage(amount)}` : `-$${formatCompactDamage(Math.abs(amount))}`;
    this.showAnnouncement(
      reason ? `Admin ${label} Tiền Trận (${reason})` : `Admin cấp ${label} Tiền Trận!`,
      2.4,
    );
    this.emitBattleSnapshot(true);
  }

  public upgradeSelectedUnit(levelsToAdd = 1) {
    if (!this.selectedUnitUid) return;
    const unit = this.placedUnits.find((u) => u.uid === this.selectedUnitUid);
    if (!unit) return;

    const maxLv = Math.max(unit.maxLevelCap, getUnitMaxLevel(unit.unitId));
    if (unit.level >= maxLv) return;

    const targetSteps = Math.max(1, Math.floor(levelsToAdd));
    let upgradedSteps = 0;
    for (let step = 0; step < targetSteps; step++) {
      if (unit.level >= maxLv) break;
      const stats = getUnitStatsAtLevel(unit.unitId, unit.level, maxLv);
      if (stats.upgradeCost === null || this.cash < stats.upgradeCost) break;
      this.cash -= stats.upgradeCost;
      unit.totalInvested += stats.upgradeCost;
      unit.level += 1;
      upgradedSteps += 1;
    }
    if (upgradedSteps === 0) return;

    unit.maxLevelCap = maxLv;
    unit.spawnAnim = 1.0;
    this.refreshUnitLevelVisuals(unit);

    if (this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.unitUpgrade(unit.uid, unit.level, unit.totalInvested);
    }

    const newStats = getUnitStatsAtLevel(unit.unitId, unit.level, maxLv);
    this.spawnBurst(unit.x, 0.8, unit.z, 0xfacc15, 10);
    this.syncSelectedRangeVisual(unit);
    soundEngine.playUpgrade();

    if (unit.level >= maxLv) {
      this.showAnnouncement(`${UNITS[unit.unitId].name} Đạt Cấp Tối Đa (LV ${maxLv})!`, 2.0);
    } else {
      this.showAnnouncement(
        `Nâng cấp ${UNITS[unit.unitId].name} -> LV ${unit.level} (DMG ${formatCompactDamage(newStats.damage)})`,
        1.5,
      );
    }
    this.emitBattleSnapshot(true);
  }

  public cycleSelectedTargetMode() {
    if (!this.selectedUnitUid) return;
    const unit = this.placedUnits.find((u) => u.uid === this.selectedUnitUid);
    if (!unit) return;
    const order: TargetMode[] = ['first', 'strongest', 'closest'];
    unit.targetMode = order[(order.indexOf(unit.targetMode) + 1) % order.length];
    if (this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.unitTarget(unit.uid, unit.targetMode);
    }
    this.emitBattleSnapshot(true);
  }

  private getUnitSellValue(unit: PlacedUnitEntity): number {
    const sellFactor = unit.unitId === 'dj_tv_man' ? 0.5 : 0.7;
    return Math.round(unit.totalInvested * sellFactor);
  }

  public sellSelectedUnit() {
    if (!this.selectedUnitUid) return;
    const idx = this.placedUnits.findIndex((u) => u.uid === this.selectedUnitUid);
    if (idx === -1) return;
    const unit = this.placedUnits[idx];
    const refund = this.getUnitSellValue(unit);
    this.cash += refund;
    this.battleGroup.remove(unit.rig.group);
    this.placedUnits.splice(idx, 1);

    if (this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.unitSell(unit.uid);
    }

    this.selectPlacedUnit(null);
    soundEngine.playCoin();
    this.emitBattleSnapshot(true);
  }

  public triggerCommanderPulse() {
    if (this.screen !== 'playing' || this.status === 'paused') return;
    if (this.skillCooldown > 0) return;

    this.skillCooldown = this.skillMaxCooldown;
    this.pulseAnimTimer = 0.55;
    this.commander.pulseWaveMesh.visible = true;
    this.commander.pulseWaveMesh.scale.setScalar(0.5);

    if (this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.pulse();
    }

    const pulseRadius = 6.5;
    const pulseDmg = 55;
    let hits = 0;
    for (const enemy of this.enemies) {
      const d = Math.hypot(
        enemy.rig.group.position.x - this.commanderPos.x,
        enemy.rig.group.position.z - this.commanderPos.z,
      );
      if (d <= pulseRadius) {
        this.damageEnemy(enemy, pulseDmg, '');
        enemy.slowTimer = Math.max(enemy.slowTimer, 2.5);
        enemy.slowAmount = Math.max(enemy.slowAmount, 0.45);
        hits++;
      }
    }

    this.spawnBurst(this.commanderPos.x, 0.8, this.commanderPos.z, 0x22d3ee, 12);
    soundEngine.playPulseSkill();
    if (hits > 0) {
      this.showAnnouncement(`Sóng Xung Kích trúng ${hits} Skibidi Toilet!`, 1.4);
    }
    this.emitBattleSnapshot(true);
  }

  public castSpell(spellId: SpellId): boolean {
    if (this.screen !== 'playing' || this.status === 'paused' || this.status === 'victory' || this.status === 'gameover') {
      return false;
    }
    if ((this.spellCooldowns[spellId] || 0) > 0) return false;
    const def = SPELLS[spellId];
    if (!def) return false;

    this.spellCooldowns[spellId] = def.cooldownSec;

    if (spellId === 'meteor_strike') {
      // Strike at densest / furthest enemy, or in front of commander if no enemies
      let tx = this.commanderPos.x;
      let tz = this.commanderPos.z;
      if (this.enemies.length > 0) {
        let lead = this.enemies[0];
        for (const e of this.enemies) {
          if (e.distanceTraveled > lead.distanceTraveled) lead = e;
        }
        tx = lead.rig.group.position.x;
        tz = lead.rig.group.position.z;
      }
      const radius = 6.5;
      let hitCount = 0;
      for (const e of this.enemies) {
        const d = Math.hypot(e.rig.group.position.x - tx, e.rig.group.position.z - tz);
        if (d <= radius) {
          this.damageEnemy(e, 320, '');
          hitCount++;
        }
      }
      this.spawnShockRing(tx, tz, radius, 0xf97316);
      this.spawnBurst(tx, 1.2, tz, 0xf97316, 18);
      soundEngine.playShot('heavy');
      this.showAnnouncement(`Thiên Thạch giáng xuống! Đốt cháy ${hitCount} quái`, 2.0);
    } else if (spellId === 'time_freeze') {
      for (const e of this.enemies) {
        e.slowAmount = 1.0;
        e.slowTimer = Math.max(e.slowTimer, 4.0);
      }
      this.spawnShockRing(0, 0, 18, 0x38bdf8);
      soundEngine.playPulseSkill();
      this.showAnnouncement('Đóng Băng Thời Gian! Toàn bộ quái đứng yên 4 giây!', 2.2);
    } else if (spellId === 'cash_boost') {
      this.cash += 350;
      this.spawnBurst(this.commanderPos.x, 1.1, this.commanderPos.z, 0x22c55e, 14);
      soundEngine.playCoin();
      this.showAnnouncement('Kho Báu Chiến Trường: +$350 tiền mặt!', 2.0);
    } else if (spellId === 'heal_citadel') {
      this.baseHp = Math.min(this.maxBaseHp, this.baseHp + 45);
      const wps = this.mapConfig.waypoints;
      const [ex, ez] = wps[wps.length - 1];
      this.spawnShockRing(ex, ez, 4.5, 0xec4899);
      this.spawnBurst(ex, 1.4, ez, 0xec4899, 14);
      soundEngine.playUpgrade();
      this.showAnnouncement('Khiên Hồi Phục: +45 HP cho Trụ Chính!', 2.0);
    }

    this.emitBattleSnapshot(true);
    return true;
  }

  // --- Remote Match Synchronization Handlers ---

  public applyRemoteUnitPlace(data: RemoteUnitData) {
    if (this.screen !== 'playing') return;
    if (this.placedUnits.some((u) => u.uid === data.uid)) return; // idempotent

    const rig = buildUnitModel(data.unitId, this.textures);
    rig.group.position.set(data.x, 0, data.z);
    this.battleGroup.add(rig.group);

    const unitMax = getUnitMaxLevel(data.unitId);
    const maxAllowed = Math.max(100, unitMax);
    const lvl = Math.max(1, Math.min(maxAllowed, data.level || 1));
    const customCd =
      data.attackCooldownSec && data.attackCooldownSec > 0 ? data.attackCooldownSec : null;

    const allSkills = getUnitAllSkills(data.unitId);
    const entity: PlacedUnitEntity = {
      uid: data.uid,
      unitId: data.unitId,
      ownerId: data.ownerId,
      ownerName: data.ownerName,
      x: data.x,
      z: data.z,
      level: lvl,
      maxLevelCap: Math.max(unitMax, lvl),
      customCooldownSec: customCd,
      totalInvested: data.totalInvested,
      totalDamageDealt: 0,
      kills: 0,
      cooldown: customCd ? Math.min(0.2, customCd) : 0.2,
      skillCooldown: Math.min(2.5, UNIT_SKILLS[data.unitId].cooldownSec * 0.25),
      skillCooldowns: allSkills.map((s) => Math.min(2.2, s.cooldownSec * 0.2)),
      autoSkillCycleIdx: 0,
      autoSkillStagger: 0,
      form2Active: false,
      targetMode: data.targetMode || 'first',
      buffed: false,
      djDmgBoostPct: 0,
      djCdReductionPct: 0,
      glitchDmgBoostPct: 0,
      glitchCdReductionPct: 0,
      coneVfxCooldown: 0,
      recoil: 0,
      spawnAnim: 1.0,
      farmTimer: 6.5,
      spawnerTimer: 8.5,
      stunTimer: 0,
      chillTimer: 0,
      hasteTimer: 0,
      hasteFactor: 1.0,
      rig,
    };
    this.refreshUnitLevelVisuals(entity);
    this.placedUnits.push(entity);
    this.spawnBurst(data.x, 0.5, data.z, 0x38bdf8, 8);
  }

  public applyRemoteUnitSkill(uid: string, targetX: number, targetZ: number, skillIndex = 0) {
    if (this.screen !== 'playing') return;
    const unit = this.placedUnits.find((u) => u.uid === uid);
    if (!unit) return;
    const allSkills = getUnitAllSkills(unit.unitId);
    const variant = allSkills[skillIndex] || allSkills[0];
    if (variant?.requiresForm2 && !unit.form2Active) {
      this.activateSoTanForm2(unit);
    }
    this.castUnitSkill(unit, targetX, targetZ, true, skillIndex);
  }

  public applyRemoteUnitUpgrade(uid: string, level: number, totalInvested: number) {
    const unit = this.placedUnits.find((u) => u.uid === uid);
    if (!unit) return;
    const maxLv = Math.max(unit.maxLevelCap, getUnitMaxLevel(unit.unitId));
    unit.maxLevelCap = maxLv;
    unit.level = Math.max(1, Math.min(maxLv, level));
    unit.totalInvested = totalInvested;
    unit.spawnAnim = 1.0;
    this.refreshUnitLevelVisuals(unit);
    if (this.selectedUnitUid === uid) {
      this.syncSelectedRangeVisual(unit);
      this.emitBattleSnapshot(true);
    }
  }

  public applyRemoteUnitTarget(uid: string, targetMode: TargetMode) {
    const unit = this.placedUnits.find((u) => u.uid === uid);
    if (!unit) return;
    unit.targetMode = targetMode;
    if (this.selectedUnitUid === uid) this.emitBattleSnapshot(true);
  }

  public applyRemoteUnitSell(uid: string) {
    const idx = this.placedUnits.findIndex((u) => u.uid === uid);
    if (idx === -1) return;
    this.battleGroup.remove(this.placedUnits[idx].rig.group);
    this.placedUnits.splice(idx, 1);
    if (this.selectedUnitUid === uid) {
      this.selectPlacedUnit(null);
    }
  }

  public applyRemotePulse(x: number, z: number) {
    this.spawnShockRing(x, z, 6.5, 0x22d3ee);
    for (const enemy of this.enemies) {
      const d = Math.hypot(enemy.rig.group.position.x - x, enemy.rig.group.position.z - z);
      if (d <= 6.5) {
        this.damageEnemy(enemy, 55, '');
        enemy.slowTimer = Math.max(enemy.slowTimer, 2.5);
        enemy.slowAmount = Math.max(enemy.slowAmount, 0.45);
      }
    }
  }

  private refreshUnitLevelVisuals(unit: PlacedUnitEntity) {
    const maxLv = Math.max(unit.maxLevelCap, getUnitMaxLevel(unit.unitId));
    const litStars =
      maxLv > MAX_UNIT_LEVEL
        ? Math.min(5, Math.max(1, Math.ceil((unit.level / maxLv) * 5)))
        : unit.level;
    unit.rig.starPips.forEach((pip, idx) => {
      pip.visible = idx < litStars;
    });
    unit.rig.upgradeRings.forEach((ring) => {
      ring.visible = maxLv > MAX_UNIT_LEVEL ? unit.level >= 25 : unit.level >= 3;
    });
  }

  // --- Wide 3D Lobby & External Models ---

  private clearGroupChildren(group: THREE.Group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private createSnowParticleSystem(count: number, span: number): THREE.Points {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * span;
      positions[i * 3 + 1] = 0.5 + Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * span;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.28,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private updateSnowPoints(points: THREE.Points | null, dt: number, span: number) {
    if (!points) return;
    const attr = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < attr.count; i++) {
      const idx = i * 3;
      arr[idx + 1] -= (2.4 + (i % 5) * 0.45) * dt;
      arr[idx] += Math.sin(arr[idx + 1] * 0.6 + i) * 0.55 * dt;
      if (arr[idx + 1] < 0.2) {
        arr[idx + 1] = 18.5;
        arr[idx] = (Math.random() - 0.5) * span;
        arr[idx + 2] = (Math.random() - 0.5) * span;
      }
    }
    attr.needsUpdate = true;
  }

  private updateLobbySummonMotes(points: THREE.Points | null, dt: number, elapsed: number) {
    if (!points) return;
    const attr = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < attr.count; i++) {
      const idx = i * 3;
      arr[idx + 1] += (0.8 + (i % 4) * 0.25) * dt;
      arr[idx] += Math.sin(elapsed * 1.4 + i) * 0.14 * dt;
      if (arr[idx + 1] > 8.6) {
        arr[idx + 1] = 0.55;
      }
    }
    attr.needsUpdate = true;
  }

  private getWeatherBattleDmgMult(): number {
    return this.activeWeather?.def.battleDamageMultiplier ?? 1;
  }

  private getWeatherBattleCdMult(): number {
    return this.activeWeather?.def.battleCdMultiplier ?? 1;
  }

  private getWeatherCoinMult(): number {
    return this.activeWeather?.def.coinRewardMultiplier ?? 1;
  }

  private getWeatherEnemySlow(): number {
    return this.activeWeather?.def.enemySlowFactor ?? 0;
  }

  public setWorldWeather(weather: ActiveWeatherState | null) {
    this.activeWeather = weather;
    this.applySceneAtmosphere();
    this.syncWeatherParticles();
    if (weather && this.screen === 'playing') {
      this.showAnnouncement(
        `THỜI TIẾT: ${weather.def.name} — ${weather.def.badge}`,
        4.2,
      );
      if (this.wave >= 1) {
        this.maybeSpawnActiveWeatherBoss();
      }
    }
  }

  private applySceneAtmosphere() {
    if (this.activeWeather) {
      this.scene.background = new THREE.Color(this.activeWeather.def.skyColor);
      this.scene.fog = new THREE.FogExp2(
        this.activeWeather.def.fogColor,
        0.0115,
      );
    } else if (this.screen === 'lobby') {
      this.scene.background = new THREE.Color(0x07030e);
      this.scene.fog = new THREE.FogExp2(0x0c0416, 0.0068);
    } else {
      this.scene.background = new THREE.Color(this.mapConfig.skyColor);
      this.scene.fog = new THREE.FogExp2(this.mapConfig.fogColor, 0.0105);
    }
  }

  private syncWeatherParticles() {
    if (!this.activeWeather) {
      if (this.weatherPoints) {
        this.scene.remove(this.weatherPoints);
        this.weatherPoints.geometry.dispose();
        (this.weatherPoints.material as THREE.Material).dispose();
        this.weatherPoints = null;
      }
      return;
    }

    const def = this.activeWeather.def;
    const size =
      def.particleStyle === 'rain' ? 0.24 : def.particleStyle === 'snow' ? 0.34 : 0.32;

    if (!this.weatherPoints) {
      const count = 220;
      const span = 62;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * span;
        positions[i * 3 + 1] = 0.5 + Math.random() * 20;
        positions[i * 3 + 2] = (Math.random() - 0.5) * span;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: def.particleColor,
        size,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      this.weatherPoints = new THREE.Points(geo, mat);
      this.scene.add(this.weatherPoints);
    } else {
      const mat = this.weatherPoints.material as THREE.PointsMaterial;
      mat.color.setHex(def.particleColor);
      mat.size = size;
    }
  }

  private updateWeatherPoints(dt: number, elapsed: number) {
    if (!this.weatherPoints || !this.activeWeather) return;
    const style = this.activeWeather.def.particleStyle;
    const attr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const span = 62;

    for (let i = 0; i < attr.count; i++) {
      const idx = i * 3;
      if (style === 'rain') {
        arr[idx + 1] -= (13.5 + (i % 5) * 1.4) * dt;
        arr[idx] -= 1.2 * dt;
        if (arr[idx + 1] < 0.2) {
          arr[idx + 1] = 20.5;
          arr[idx] = (Math.random() - 0.5) * span;
          arr[idx + 2] = (Math.random() - 0.5) * span;
        }
      } else if (style === 'embers' || style === 'void') {
        arr[idx + 1] += (2.2 + (i % 4) * 0.55) * dt;
        arr[idx] += Math.sin(elapsed * 2.1 + i) * 0.75 * dt;
        arr[idx + 2] += Math.cos(elapsed * 1.8 + i) * 0.75 * dt;
        if (arr[idx + 1] > 20.5) {
          arr[idx + 1] = 0.4;
          arr[idx] = (Math.random() - 0.5) * span;
          arr[idx + 2] = (Math.random() - 0.5) * span;
        }
      } else if (style === 'stardust') {
        arr[idx + 1] -= (4.4 + (i % 5) * 0.65) * dt;
        arr[idx] += Math.cos(elapsed * 1.9 + i) * 0.85 * dt;
        if (arr[idx + 1] < 0.2) {
          arr[idx + 1] = 20.5;
          arr[idx] = (Math.random() - 0.5) * span;
          arr[idx + 2] = (Math.random() - 0.5) * span;
        }
      } else {
        arr[idx + 1] -= (2.5 + (i % 5) * 0.45) * dt;
        arr[idx] += Math.sin(arr[idx + 1] * 0.6 + i) * 0.55 * dt;
        if (arr[idx + 1] < 0.2) {
          arr[idx + 1] = 20.5;
          arr[idx] = (Math.random() - 0.5) * span;
          arr[idx + 2] = (Math.random() - 0.5) * span;
        }
      }
    }
    attr.needsUpdate = true;
  }

  private maybeSpawnActiveWeatherBoss() {
    if (this.screen !== 'playing') return;
    if (this.status === 'victory' || this.status === 'gameover') return;
    if (this.wave < 1) return;
    const w = this.activeWeather;
    if (!w || !w.def.spawnsBossHp) return;
    if (this.spawnedWeatherBossEvents.has(w.eventId)) return;
    this.spawnWeatherBoss(w);
  }

  private spawnWeatherBoss(weather: ActiveWeatherState) {
    this.spawnedWeatherBossEvents.add(weather.eventId);
    const rig = buildEnemyModel('weather_boss_50m', this.textures);
    const [sx, sz] = this.mapConfig.waypoints[0];
    rig.group.position.set(sx, 0, sz);
    this.battleGroup.add(rig.group);

    const def = ENEMIES.weather_boss_50m;
    const maxHp = weather.def.spawnsBossHp ?? def.maxHp;
    const bossName = weather.def.bossName || def.name;

    this.enemies.push({
      id: this.nextEnemyId++,
      type: 'weather_boss_50m',
      hp: maxHp,
      maxHp,
      baseSpeed: def.speed * this.mapConfig.speedMultiplier,
      waypointIndex: 1,
      distanceTraveled: 0,
      slowTimer: 0,
      slowAmount: 0,
      freezeTimer: 0,
      postFreezeSlowTimer: 0,
      postFreezeSlowAmount: 0,
      distortionSlowTimer: 0,
      distortionSlowAmount: 0,
      vulnerabilityTimer: 0,
      vulnerabilityMultiplier: 1.0,
      bossSkillTimer: 0,
      bossAbilityBanner: `Hạ gục nhận +${weather.def.bossRewardCoins.toLocaleString()} Xu & +${weather.def.bossRewardGems.toLocaleString()} Gems!`,
      bossAbilityBannerTimer: 7.0,
      bossSkillToggle: false,
      hitFlashTimer: 0,
      bobPhase: 0,
      customName: bossName,
      weatherEventId: weather.eventId,
      rig,
    });

    this.spawnShockRing(sx, sz, 9.5, 0xf43f5e);
    this.spawnBeam(sx, sz, 2.2, 0xf43f5e, 0xfacc15, 1.1, 0);
    this.cameraShakeTimer = 0.55;
    this.cameraShakeStrength = 0.45;
    soundEngine.playBossSkill();
    this.showAnnouncement(
      `${bossName} (50M HP) ĐÃ XUẤT HIỆN! Hạ gục để nhận +50,000 Coin & +1,000 Gems!`,
      5.0,
    );
    this.emitBattleSnapshot(true);
  }

  // --- Battle Map Builder ---

  private buildBattleMap(mapCfg: MapConfig) {
    this.clearGroupChildren(this.battleGroup);
    this.battlePortalRings = [];
    this.battleCoreCrystal = null;

    this.applySceneAtmosphere();

    const groundMat = new THREE.MeshStandardMaterial({
      color: mapCfg.groundColor,
      map: this.textures.groundTile,
      roughness: 0.82,
      metalness: 0.12,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.battleGroup.add(ground);

    const borderMat = new THREE.MeshStandardMaterial({
      color: mapCfg.id === 'hell_abyss' ? 0x991b1b : 0x334155,
      roughness: 0.45,
      metalness: 0.65,
    });
    const borderPositions: [number, number, number, number][] = [
      [0, -16.5, 42, 0.7],
      [0, 16.5, 42, 0.7],
      [-20.5, 0, 0.7, 33],
      [20.5, 0, 0.7, 33],
    ];
    for (const [bx, bz, bw, bd] of borderPositions) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.45, bd), borderMat);
      bar.position.set(bx, 0.22, bz);
      bar.receiveShadow = true;
      this.battleGroup.add(bar);
    }

    // Winding Road (Zero texture cloning — shared road material!)
    const wps = mapCfg.waypoints;
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.roadAsphalt,
      roughness: 0.78,
      metalness: 0.1,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x182130,
      roughness: 0.8,
      metalness: 0.1,
    });
    const jointGeo = new THREE.CylinderGeometry(1.26, 1.26, 0.065, 16);

    for (let i = 0; i < wps.length - 1; i++) {
      const [x1, z1] = wps[i];
      const [x2, z2] = wps[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const angle = Math.atan2(x2 - x1, z2 - z1);

      const segGeo = new THREE.BoxGeometry(len, 0.06, 2.5);
      // Scale UVs cleanly without cloning textures
      const uv = segGeo.attributes.uv;
      const rep = Math.max(1, Math.round(len / 3.2));
      for (let k = 0; k < uv.count; k++) {
        uv.setX(k, uv.getX(k) * rep);
      }
      const roadSeg = new THREE.Mesh(segGeo, roadMat);
      roadSeg.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2);
      roadSeg.rotation.y = angle - Math.PI / 2;
      roadSeg.receiveShadow = true;
      this.battleGroup.add(roadSeg);

      const joint = new THREE.Mesh(jointGeo, jointMat);
      joint.position.set(x1, 0.032, z1);
      joint.receiveShadow = true;
      this.battleGroup.add(joint);
    }

    // Spawn Portal
    const [sx, sz] = wps[0];
    const spawnGroup = new THREE.Group();
    spawnGroup.position.set(sx, 0, sz);
    this.battleGroup.add(spawnGroup);

    const archMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.35,
      metalness: 0.7,
    });
    const pillarGeo = new THREE.BoxGeometry(0.45, 3.1, 0.45);
    const spL = new THREE.Mesh(pillarGeo, archMat);
    spL.position.set(-1.3, 1.55, 0);
    spawnGroup.add(spL);
    const spR = new THREE.Mesh(pillarGeo, archMat);
    spR.position.set(1.3, 1.55, 0);
    spawnGroup.add(spR);
    const spTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.6), archMat);
    spTop.position.set(0, 3.1, 0);
    spawnGroup.add(spTop);

    const vortexRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.08, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    vortexRing.position.set(0, 1.6, 0);
    spawnGroup.add(vortexRing);
    this.battlePortalRings.push(vortexRing);

    // Camera Core Base
    const [ex, ez] = wps[wps.length - 1];
    const baseGroup = new THREE.Group();
    baseGroup.position.set(ex, 0, ez);
    this.battleGroup.add(baseGroup);

    const citadelBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 2.0, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.78 }),
    );
    citadelBase.position.y = 0.425;
    citadelBase.receiveShadow = true;
    baseGroup.add(citadelBase);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.0,
        roughness: 0.15,
        metalness: 0.6,
      }),
    );
    crystal.position.y = 2.05;
    baseGroup.add(crystal);
    this.battleCoreCrystal = crystal;

    // Instanced Perimeter Skyline (Single Draw Call!)
    const bldgCount = 20;
    const bldgMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3.4, 1, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82, metalness: 0.25 }),
      bldgCount,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bldgCount; i++) {
      const a = (i / bldgCount) * Math.PI * 2;
      const dist = 27 + (i % 3) * 5;
      const h = 6 + (i % 5) * 3.5;
      dummy.position.set(Math.cos(a) * dist, h / 2, Math.sin(a) * dist * 0.82);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      bldgMesh.setMatrixAt(i, dummy.matrix);
    }
    bldgMesh.computeBoundingSphere();
    this.battleGroup.add(bldgMesh);

    this.battleSnowPoints = null;
    if (mapCfg.id === 'nightmare_realm' || mapCfg.id === 'christmas_wonderland') {
      this.battleSnowPoints = this.createSnowParticleSystem(240, 44);
      const ptsMat = this.battleSnowPoints.material as THREE.PointsMaterial;
      ptsMat.color.setHex(mapCfg.id === 'nightmare_realm' ? 0xc084fc : 0xe0f2fe);
      this.battleGroup.add(this.battleSnowPoints);

      // Perimeter obsidian obelisks & glowing nightmare crystals
      const nmObsMat = new THREE.MeshStandardMaterial({
        color: mapCfg.id === 'nightmare_realm' ? 0x160c26 : 0x0f5132,
        roughness: 0.4,
        metalness: 0.72,
      });
      const nmGlowMat = new THREE.MeshStandardMaterial({
        color: mapCfg.id === 'nightmare_realm' ? 0xf43f5e : 0x38bdf8,
        emissive: mapCfg.id === 'nightmare_realm' ? 0x9333ea : 0x0ea5e9,
        emissiveIntensity: 1.25,
      });
      const spots: [number, number][] = [
        [-17, -13],
        [17, -13],
        [-17, 13],
        [17, 13],
        [-17.5, 0],
        [17.5, 0],
      ];
      for (const [px, pz] of spots) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 2.8, 6), nmObsMat);
        pillar.position.set(px, 1.4, pz);
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), nmGlowMat);
        cap.position.set(px, 3.25, pz);
        this.battleGroup.add(pillar, cap);
      }
    } else if (mapCfg.id === 'minecraft_overworld') {
      // Blocky Minecraft oak trees, grass/dirt blocks & floating pixel clouds
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f8f32, roughness: 0.85 });
      const grassSideMat = new THREE.MeshStandardMaterial({ color: 0x7c5332, roughness: 0.94 });
      const grassTopMat = new THREE.MeshStandardMaterial({ color: 0x4ca647, roughness: 0.85 });
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 });
      const treeGeo = new THREE.BoxGeometry(1, 1, 1);
      const treeSpots: [number, number][] = [
        [-19, -15],
        [-12, -16],
        [4, -15.5],
        [18, -14.5],
        [20, -4],
        [19.5, 11],
        [-20, 4],
        [-18.5, 16],
        [10, 16],
      ];
      for (const [tx, tz] of treeSpots) {
        const trunk = new THREE.Mesh(treeGeo, trunkMat);
        trunk.scale.set(0.95, 3.4, 0.95);
        trunk.position.set(tx, 1.7, tz);
        const foliageLow = new THREE.Mesh(treeGeo, leafMat);
        foliageLow.scale.set(3.2, 1.6, 3.2);
        foliageLow.position.set(tx, 3.8, tz);
        const foliageTop = new THREE.Mesh(treeGeo, leafMat);
        foliageTop.scale.set(1.9, 1.1, 1.9);
        foliageTop.position.set(tx, 5.05, tz);
        this.battleGroup.add(trunk, foliageLow, foliageTop);
      }
      const blockSpots: [number, number, number][] = [
        [-14, 0.5, -14],
        [9, 0.5, -14],
        [-16, 0.5, 10],
        [17, 0.5, 4],
      ];
      for (const [bx, by, bz] of blockSpots) {
        const dirt = new THREE.Mesh(treeGeo, grassSideMat);
        dirt.scale.set(1.2, 0.9, 1.2);
        dirt.position.set(bx, by - 0.05, bz);
        const grass = new THREE.Mesh(treeGeo, grassTopMat);
        grass.scale.set(1.24, 0.25, 1.24);
        grass.position.set(bx, by + 0.5, bz);
        this.battleGroup.add(dirt, grass);
      }
      const cloudSpots: [number, number, number][] = [
        [-16, 15, -18],
        [6, 16.5, -20],
        [18, 15.5, -6],
        [-10, 17, 16],
      ];
      for (const [cx, cy, cz] of cloudSpots) {
        const cloud = new THREE.Mesh(treeGeo, cloudMat);
        cloud.scale.set(6.5, 1.1, 3.2);
        cloud.position.set(cx, cy, cz);
        this.battleGroup.add(cloud);
      }

      // Dimensional Fracture ("Vết Gãy") & Mysterious Dark Silhouette for MC Victory Cutscene
      this.buildMcRiftCutsceneRig();
    }
  }

  private buildMcRiftCutsceneRig() {
    this.mcRiftCracks = [];
    this.mcRiftGroundCracks = [];
    this.mcRiftShards = [];
    this.mcRiftRings = [];
    this.mcRiftPortalMat = null;
    this.mcRiftHaloMat = null;
    this.mcShadowRig = null;

    const riftGroup = new THREE.Group();
    riftGroup.position.set(0, 0.0, -15.6);
    riftGroup.visible = false;
    this.battleGroup.add(riftGroup);
    this.mcRiftGroup = riftGroup;

    // ─── 1. Soft Volumetric Outer Aura Shader (no hard polygon edge) ───
    const haloMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uSurge: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpen;
        uniform float uSurge;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          p.x *= 1.25;
          float d = length(p);
          float pulse = 0.92 + 0.08 * sin(uTime * 3.1);
          float glow = exp(-d * d * 2.6) * uOpen * pulse;
          float rim = exp(-abs(d - 0.48) * 6.0) * uOpen * 0.45;
          vec3 colA = vec3(0.06, 0.52, 0.85);
          vec3 colB = vec3(0.46, 0.16, 0.88);
          vec3 col = mix(colB, colA, smoothstep(0.95, 0.12, d));
          col += vec3(0.45, 0.92, 1.0) * (rim + uSurge * exp(-d * d * 3.2) * 0.85);
          float alpha = clamp((glow * 0.65 + rim * 0.42 + uSurge * exp(-d * d * 3.5) * 0.45), 0.0, 0.92);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const haloMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), haloMat);
    haloMesh.position.set(0, 4.15, -0.75);
    riftGroup.add(haloMesh);
    this.mcRiftHaloMat = haloMat;

    // ─── 2. Realistic Jagged Spacetime Tear Core (GLSL Domain-Warped FBM Shader) ───
    const portalMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uWiden: { value: 0 },
        uSurge: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpen;
        uniform float uWiden;
        uniform float uSurge;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = p * 2.08 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = vUv * 2.0 - 1.0;
          // Tapered vertical dimensional crack mask
          float yFade = 1.0 - smoothstep(0.58, 0.98, abs(uv.y));
          float yNorm = clamp(abs(uv.y), 0.0, 1.0);
          float jagged = (fbm(vec2(uv.y * 5.2, uTime * 0.45)) - 0.5) * 0.55;
          jagged += (noise(vec2(uv.y * 14.0, uTime * 1.15)) - 0.5) * 0.16;

          float baseWidth = mix(0.025, 0.34, uOpen) + uWiden * 0.32;
          float halfWidth = baseWidth * (1.0 - pow(yNorm, 1.65)) + 0.008;
          // Slight vertical spine bend for natural shattered look
          float spine = sin(uv.y * 3.8) * 0.08 + jagged * (0.28 + 0.42 * (1.0 - yNorm));
          float dist = abs(uv.x - spine) / max(halfWidth, 0.015);

          float inside = smoothstep(1.08, 0.72, dist) * step(0.01, uOpen);
          float edgeBand = exp(-abs(dist - 1.0) * 8.5) * yFade * uOpen;
          float innerRim = exp(-abs(dist - 0.86) * 14.0) * yFade * uOpen;
          float corona = exp(-max(dist - 0.95, 0.0) * 2.9) * yFade * uOpen;

          // Swirling void plasma inside the tear
          vec2 warpUv = vec2(uv.x * 2.4, uv.y * 2.8);
          float n1 = fbm(warpUv + vec2(0.0, -uTime * 0.65));
          float n2 = fbm(warpUv * 1.6 + vec2(n1 * 1.7, uTime * 0.5));
          float tendrils = smoothstep(0.42, 0.88, n2) * inside;

          vec3 abyss = vec3(0.008, 0.006, 0.022);
          vec3 nebula = mix(vec3(0.18, 0.06, 0.42), vec3(0.02, 0.48, 0.78), n1);
          vec3 voidCol = mix(abyss, nebula, tendrils * 0.78);

          // Blazing electric crack edge + surge flash
          float flicker = 0.86 + 0.14 * sin(uTime * 19.0 + uv.y * 24.0);
          vec3 edgeCol = vec3(0.28, 0.88, 1.0) * edgeBand * (1.45 + uSurge * 1.6) * flicker;
          vec3 hotWhite = vec3(0.92, 0.98, 1.0) * innerRim * (1.5 + uSurge * 1.8) * flicker;
          vec3 outerViolet = vec3(0.48, 0.22, 0.95) * corona * (0.72 + uSurge * 0.65);

          vec3 finalCol = voidCol * inside + edgeCol + hotWhite + outerViolet;
          float alpha = clamp(inside * 0.98 + edgeBand * 0.95 + corona * 0.58 + innerRim * 0.95, 0.0, 1.0);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 10.6, 1, 1), portalMat);
    portalMesh.position.set(0, 4.15, -0.25);
    riftGroup.add(portalMesh);
    this.mcRiftPortalMat = portalMat;

    // ─── 3. Multi-Branch Realistic Spiderweb Fracture Cracks (Sky + Ground) ───
    const buildJaggedBranch = (
      startX: number,
      startY: number,
      angle: number,
      length: number,
      width: number,
      segments: number,
      seed: number,
      order: number,
      delay: number,
      parentGroup: THREE.Group,
      zOffset: number,
      colorHex: number,
    ): Array<{ x: number; y: number; ang: number }> => {
      const pts: THREE.Vector2[] = [new THREE.Vector2(startX, startY)];
      let curX = startX;
      let curY = startY;
      let curAng = angle;
      const forks: Array<{ x: number; y: number; ang: number }> = [];
      const segLen = length / segments;
      for (let s = 1; s <= segments; s++) {
        const jitter = Math.sin(seed * 12.7 + s * 4.3) * 0.42;
        curAng = angle + jitter;
        curX += Math.cos(curAng) * segLen;
        curY += Math.sin(curAng) * segLen;
        pts.push(new THREE.Vector2(curX, curY));
        if (order < 2 && s === Math.floor(segments * 0.55)) {
          forks.push({ x: curX, y: curY, ang: curAng + (seed > 0 ? 0.58 : -0.58) });
        }
      }

      // Build tapered quad strip ribbon geometry relative to startX/startY so scaling grows cleanly from root!
      const positions: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const t = i / (pts.length - 1);
        const halfW = width * (1 - t * 0.86) * 0.5;
        const p = pts[i];
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const rx = p.x - startX;
        const ry = p.y - startY;
        positions.push(rx + nx * halfW, ry + ny * halfW, 0);
        positions.push(rx - nx * halfW, ry - ny * halfW, 0);
        if (i < pts.length - 1) {
          const b = i * 2;
          indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);

      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(startX, startY, zOffset);
      mesh.scale.setScalar(0.001);
      parentGroup.add(mesh);

      // Subtle hot white inner core line for realism
      let tipMesh: THREE.Mesh | undefined;
      let tipMat: THREE.MeshBasicMaterial | undefined;
      if (order === 0) {
        tipMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        tipMesh = new THREE.Mesh(geo, tipMat);
        tipMesh.position.set(startX, startY, zOffset + 0.02);
        tipMesh.scale.set(0.001, 0.001, 1);
        parentGroup.add(tipMesh);
      }

      this.mcRiftCracks.push({
        mesh,
        mat,
        tipMat,
        tipMesh,
        order,
        delay,
        fullScale: 1,
      });
      return forks;
    };

    const mainTrunks: Array<[number, number, number, number, number, number]> = [
      // [x, y, angle, length, width, delay]
      [0.45, 7.6, 0.85, 3.6, 0.16, 0.05],
      [-0.45, 7.7, 2.28, 3.9, 0.16, 0.08],
      [1.2, 5.4, 0.34, 4.4, 0.19, 0.0],
      [-1.15, 5.6, 2.78, 4.2, 0.19, 0.04],
      [1.45, 2.9, -0.14, 4.8, 0.21, 0.12],
      [-1.4, 3.1, 3.28, 4.6, 0.21, 0.1],
      [0.95, 1.35, -0.46, 3.4, 0.17, 0.18],
      [-0.95, 1.45, -2.68, 3.3, 0.17, 0.2],
      [0.05, 8.6, 1.52, 2.9, 0.14, 0.14],
    ];
    mainTrunks.forEach(([sx, sy, ang, len, wid, del], idx) => {
      const seed = (idx % 2 === 0 ? 1 : -1) * (idx + 1.3);
      const forks = buildJaggedBranch(sx, sy, ang, len, wid, 6, seed, 0, del, riftGroup, -0.05, 0x38bdf8);
      for (let f = 0; f < forks.length; f++) {
        const fk = forks[f];
        const subForks = buildJaggedBranch(
          fk.x,
          fk.y,
          fk.ang,
          len * 0.56,
          wid * 0.62,
          4,
          -seed * 1.4 + f,
          1,
          del + 0.22,
          riftGroup,
          -0.04,
          0x7dd3fc,
        );
        for (const sf of subForks) {
          buildJaggedBranch(
            sf.x,
            sf.y,
            sf.ang,
            len * 0.34,
            wid * 0.38,
            3,
            seed * 2.1,
            2,
            del + 0.42,
            riftGroup,
            -0.03,
            0xc084fc,
          );
        }
      }
    });

    // Ground fissure cracks radiating toward the camera across the arena floor
    const groundCrackGroup = new THREE.Group();
    groundCrackGroup.position.set(0, 0.06, 0.4);
    riftGroup.add(groundCrackGroup);
    const groundAngles = [0.55, 0.98, 1.32, 1.72, 2.08, 2.52, -0.35, 3.45];
    groundAngles.forEach((ang, idx) => {
      const len = 3.2 + (idx % 3) * 1.45;
      const mat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x22d3ee : 0xa855f7,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const gPts: number[] = [];
      const gIdx: number[] = [];
      let cx = 0;
      let cz = 0;
      const segs = 6;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        if (s > 0) {
          const jitter = Math.sin(idx * 9.3 + s * 5.7) * 0.28;
          cx += Math.cos(ang + jitter) * (len / segs);
          cz += Math.sin(ang + jitter) * (len / segs);
        }
        const hw = (0.14 * (1 - t * 0.85)) * 0.5;
        const nx = -Math.sin(ang);
        const nz = Math.cos(ang);
        gPts.push(cx + nx * hw, 0, cz + nz * hw);
        gPts.push(cx - nx * hw, 0, cz - nz * hw);
        if (s < segs) {
          const b = s * 2;
          gIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const gGeo = new THREE.BufferGeometry();
      gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPts, 3));
      gGeo.setIndex(gIdx);
      const gm = new THREE.Mesh(gGeo, mat);
      gm.scale.setScalar(0.01);
      groundCrackGroup.add(gm);
      this.mcRiftGroundCracks.push({ mesh: gm, mat, delay: 0.1 + idx * 0.08 });
    });

    // ─── 4. Shattered Obsidian / Reality Glass Debris Shards ───
    const shardGeo = new THREE.OctahedronGeometry(0.45, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x0b101d,
      roughness: 0.24,
      metalness: 0.86,
      emissive: 0x0284c7,
      emissiveIntensity: 0.42,
    });
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const radSpread = 0.65 + Math.random() * 0.8;
      const ox = Math.cos(ang) * 0.55;
      const oy = 3.8 + Math.sin(ang) * 1.9;
      const oz = (Math.random() - 0.3) * 0.8;
      const sm = new THREE.Mesh(shardGeo, shardMat);
      sm.scale.set(
        0.35 + Math.random() * 0.65,
        0.7 + Math.random() * 1.25,
        0.18 + Math.random() * 0.32,
      );
      sm.position.set(ox, oy, oz);
      sm.visible = false;
      riftGroup.add(sm);
      this.mcRiftShards.push({
        mesh: sm,
        origin: new THREE.Vector3(ox, oy, oz),
        dir: new THREE.Vector3(
          Math.cos(ang) * radSpread * 1.35,
          Math.sin(ang) * 0.9 + (Math.random() - 0.35) * 0.6,
          0.45 + Math.random() * 1.6,
        ).normalize(),
        maxDist: 2.2 + Math.random() * 3.8,
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 2.2,
          (Math.random() - 0.5) * 2.8,
          (Math.random() - 0.5) * 2.2,
        ),
        phase: Math.random() * Math.PI * 2,
      });
    }

    // ─── 5. Expanding Shockwave Rings Synced to Key Beats ───
    const ringSpecs = [
      { startTime: 1.35, duration: 1.5, maxScale: 4.8, color: 0x38bdf8 },
      { startTime: 3.45, duration: 1.6, maxScale: 5.4, color: 0xa855f7 },
      { startTime: 8.1, duration: 1.8, maxScale: 6.2, color: 0x7dd3fc },
    ];
    for (const rs of ringSpecs) {
      const rMat = new THREE.MeshBasicMaterial({
        color: rs.color,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.36, 56), rMat);
      rMesh.position.set(0, 3.85, 0.25);
      rMesh.scale.setScalar(0.1);
      riftGroup.add(rMesh);
      this.mcRiftRings.push({
        mesh: rMesh,
        mat: rMat,
        startTime: rs.startTime,
        duration: rs.duration,
        maxScale: rs.maxScale,
      });
    }

    // ─── 6. Swirling Vortex Void Embers ───
    const pCount = 120;
    const pPos = new Float32Array(pCount * 3);
    const pBase = new Float32Array(pCount * 3); // [angle, radius, height]
    for (let i = 0; i < pCount; i++) {
      const ang = (i / pCount) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 0.8 + Math.random() * 5.6;
      const h = 0.25 + Math.random() * 8.4;
      pBase[i * 3] = ang;
      pBase[i * 3 + 1] = rad;
      pBase[i * 3 + 2] = h;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = h;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 3.8 + 1.0;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(pGeo, pMat);
    riftGroup.add(pts);
    this.mcRiftParticles = pts;
    this.mcRiftParticleBase = pBase;

    // ─── 7. Dramatic Multi-Point Lighting (Cyan Tear + Violet Rim + Eye Flash) ───
    const riftLight = new THREE.PointLight(0x38bdf8, 0, 28, 1.35);
    riftLight.position.set(0, 4.0, 2.8);
    riftGroup.add(riftLight);
    this.mcRiftLight = riftLight;

    const rimLight = new THREE.PointLight(0x9333ea, 0, 22, 1.5);
    rimLight.position.set(0, 5.6, -1.6);
    riftGroup.add(rimLight);
    this.mcRiftRimLight = rimLight;

    const flashLight = new THREE.PointLight(0x7dd3fc, 0, 20, 1.2);
    flashLight.position.set(0, 4.9, 3.6);
    riftGroup.add(flashLight);
    this.mcRiftFlashLight = flashLight;

    // ─── 8. Articulated Hierarchical Mysterious Dark Entity ("Kẻ Bí Ẩn") ───
    const root = new THREE.Group();
    root.position.set(0, 0, -2.35);
    root.visible = false;
    riftGroup.add(root);

    // Sculpted PBR dark obsidian & sculk armor materials so rim lights carve its 3D silhouette
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x05070e,
      roughness: 0.52,
      metalness: 0.58,
      emissive: 0x020612,
      emissiveIntensity: 0.45,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x0d1526,
      roughness: 0.28,
      metalness: 0.82,
      emissive: 0x082f49,
      emissiveIntensity: 0.28,
    });
    const rimHornMat = new THREE.MeshStandardMaterial({
      color: 0x0c192c,
      roughness: 0.22,
      metalness: 0.85,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.12,
    });
    const chestCoreMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const eyeMat = new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const eyeFlareMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const makeBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
    ) => {
      const m = new THREE.Mesh(boxGeo, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };

    // Pelvis (root hip joint ~2.15 above floor)
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 2.15, 0);
    root.add(pelvis);
    makeBox(pelvis, 1.38, 0.56, 0.86, 0, 0.05, 0, bodyMat);
    makeBox(pelvis, 1.5, 0.22, 0.94, 0, 0.22, 0, armorMat); // armored belt

    // Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Boot)
    const buildLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.48, -0.05, 0);
      pelvis.add(hip);
      makeBox(hip, 0.62, 1.05, 0.64, 0, -0.52, 0, bodyMat); // thigh
      makeBox(hip, 0.68, 0.42, 0.7, 0, -0.35, 0.04, armorMat); // thigh plate

      const knee = new THREE.Group();
      knee.position.set(0, -1.04, 0);
      hip.add(knee);
      makeBox(knee, 0.56, 0.98, 0.6, 0, -0.49, -0.02, bodyMat); // shin
      makeBox(knee, 0.44, 0.28, 0.24, 0, -0.04, 0.3, armorMat); // knee guard
      makeBox(knee, 0.66, 0.34, 0.96, 0, -0.96, 0.16, armorMat); // heavy armored boot
      return { hip, knee };
    };
    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    // Torso (Upper Chest, Ribs, Pauldrons, Glowing Heart Core)
    const torso = new THREE.Group();
    torso.position.set(0, 0.32, 0);
    pelvis.add(torso);
    makeBox(torso, 1.48, 0.85, 0.86, 0, 0.42, 0, bodyMat); // lower abdomen
    makeBox(torso, 2.08, 1.25, 1.08, 0, 1.38, 0.04, bodyMat); // broad chest
    // Rib-like armor plates framing the pulsing void heart
    for (let r = 0; r < 3; r++) {
      const ry = 0.92 + r * 0.28;
      makeBox(torso, 0.58, 0.14, 0.2, -0.56, ry, 0.58, armorMat).rotation.z = 0.18;
      makeBox(torso, 0.58, 0.14, 0.2, 0.56, ry, 0.58, armorMat).rotation.z = -0.18;
    }
    // Glowing chest heart fissures
    makeBox(torso, 0.68, 0.22, 0.08, 0, 1.36, 0.58, chestCoreMat);
    makeBox(torso, 0.22, 0.72, 0.08, 0, 1.24, 0.58, chestCoreMat);
    // High menacing collar & dorsal spikes
    makeBox(torso, 1.65, 0.34, 0.92, 0, 2.05, -0.04, armorMat);
    makeBox(torso, 0.22, 0.75, 0.28, -0.45, 2.26, -0.35, rimHornMat).rotation.x = -0.32;
    makeBox(torso, 0.22, 0.75, 0.28, 0.45, 2.26, -0.35, rimHornMat).rotation.x = -0.32;
    makeBox(torso, 0.2, 0.92, 0.24, 0, 2.32, -0.44, rimHornMat).rotation.x = -0.4;

    // Head Group (Independent Pitch/Yaw/Roll + Twin Curved Horns + Eyes + Flare)
    const head = new THREE.Group();
    head.position.set(0, 2.16, 0.06);
    torso.add(head);
    makeBox(head, 1.18, 1.08, 1.08, 0, 0.54, 0, bodyMat); // main skull
    makeBox(head, 1.26, 0.24, 1.16, 0, 0.98, 0.02, armorMat); // brow ridge
    makeBox(head, 0.94, 0.22, 0.92, 0, 0.06, 0.08, armorMat); // sculpted lower jaw

    // Curved 3-segment sculk/void horns on each side
    for (const side of [-1, 1] as const) {
      const hBase = new THREE.Group();
      hBase.position.set(side * 0.58, 0.96, -0.04);
      hBase.rotation.z = side * -0.42;
      hBase.rotation.x = 0.08;
      head.add(hBase);
      makeBox(hBase, 0.26, 0.72, 0.26, 0, 0.34, 0, rimHornMat);

      const hMid = new THREE.Group();
      hMid.position.set(0, 0.66, 0);
      hMid.rotation.z = side * 0.32;
      hMid.rotation.x = -0.14;
      hBase.add(hMid);
      makeBox(hMid, 0.2, 0.62, 0.2, 0, 0.28, 0, rimHornMat);

      const hTip = new THREE.Group();
      hTip.position.set(0, 0.56, 0);
      hTip.rotation.z = side * 0.28;
      hMid.add(hTip);
      makeBox(hTip, 0.13, 0.45, 0.13, 0, 0.2, 0, rimHornMat);
    }
    // Sharp crown spikes
    makeBox(head, 0.14, 0.42, 0.14, -0.22, 1.2, 0.16, rimHornMat).rotation.z = 0.16;
    makeBox(head, 0.14, 0.42, 0.14, 0.22, 1.2, 0.16, rimHornMat).rotation.z = -0.16;

    // Piercing eyes + horizontal energy flare streaks
    const leftEye = makeBox(head, 0.28, 0.11, 0.07, -0.28, 0.58, 0.56, eyeMat);
    const rightEye = makeBox(head, 0.28, 0.11, 0.07, 0.28, 0.58, 0.56, eyeMat);
    const flareGeo = new THREE.PlaneGeometry(0.95, 0.11);
    const leftFlare = new THREE.Mesh(flareGeo, eyeFlareMat);
    leftFlare.position.set(-0.28, 0.58, 0.6);
    head.add(leftFlare);
    const rightFlare = new THREE.Mesh(flareGeo, eyeFlareMat);
    rightFlare.position.set(0.28, 0.58, 0.6);
    head.add(rightFlare);

    // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Clawed Fingers)
    const buildArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 1.26, 1.88, 0.05);
      torso.add(shoulder);
      // Heavy jagged shoulder pauldron
      makeBox(shoulder, 0.88, 0.68, 0.94, side * 0.16, 0.06, 0, armorMat).rotation.z = side * -0.18;
      makeBox(shoulder, 0.22, 0.56, 0.22, side * 0.46, 0.44, 0, rimHornMat).rotation.z = side * -0.45;
      // Upper arm
      makeBox(shoulder, 0.6, 1.18, 0.62, side * 0.16, -0.58, 0, bodyMat);

      const elbow = new THREE.Group();
      elbow.position.set(side * 0.16, -1.14, 0.04);
      shoulder.add(elbow);
      makeBox(elbow, 0.58, 1.18, 0.6, 0, -0.58, 0, armorMat); // heavy gauntlet forearm
      makeBox(elbow, 0.64, 0.32, 0.66, 0, -1.12, 0.02, bodyMat); // palm/hand

      // 3 articulated sharp claws
      const claws: THREE.Mesh[] = [];
      for (let c = -1; c <= 1; c++) {
        const claw = makeBox(elbow, 0.12, 0.46, 0.12, c * 0.18, -1.42, 0.14, rimHornMat);
        claw.rotation.x = 0.22;
        claws.push(claw);
      }
      return { shoulder, elbow, claws };
    };
    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // 5 Flowing Multi-Segment Tattered Shadow Cloak Strips
    const cloakStrips: { upper: THREE.Group; lower: THREE.Group; phase: number; baseSpread: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const norm = (i - 2) / 2; // -1 .. +1
      const upper = new THREE.Group();
      upper.position.set(norm * 0.78, 1.98, -0.56);
      torso.add(upper);
      const lenU = 1.65 + (i % 2 === 0 ? 0.25 : 0.0);
      makeBox(upper, 0.46, lenU, 0.1, 0, -lenU * 0.5, 0, bodyMat);

      const lower = new THREE.Group();
      lower.position.set(0, -lenU, 0);
      upper.add(lower);
      const lenL = 1.35 + (i === 2 ? 0.38 : 0.05);
      makeBox(lower, 0.36, lenL, 0.08, 0, -lenL * 0.5, 0, armorMat);

      cloakStrips.push({ upper, lower, phase: i * 1.15, baseSpread: norm * 0.14 });
    }

    // Orbiting dark void energy shards rising around the entity
    const auraShards: { mesh: THREE.Mesh; radius: number; baseY: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const sh = new THREE.Mesh(shardGeo, rimHornMat);
      sh.scale.set(0.18, 0.42, 0.18);
      root.add(sh);
      auraShards.push({
        mesh: sh,
        radius: 1.85 + (i % 3) * 0.52,
        baseY: 1.1 + (i / 10) * 4.4,
        speed: (i % 2 === 0 ? 1 : -1) * (0.75 + (i % 4) * 0.25),
        phase: (i / 10) * Math.PI * 2,
      });
    }

    this.mcShadowRig = {
      root,
      pelvis,
      torso,
      head,
      chestCoreMat,
      eyeMat,
      eyeFlareMat,
      leftEye,
      rightEye,
      leftFlare,
      rightFlare,
      rimHornMat,
      leftShoulder: leftArm.shoulder,
      leftElbow: leftArm.elbow,
      leftClaws: leftArm.claws,
      rightShoulder: rightArm.shoulder,
      rightElbow: rightArm.elbow,
      rightClaws: rightArm.claws,
      leftHip: leftLeg.hip,
      leftKnee: leftLeg.knee,
      rightHip: rightLeg.hip,
      rightKnee: rightLeg.knee,
      cloakStrips,
      auraShards,
    };
  }

  private startMcRiftCutscene() {
    if (!this.mcRiftGroup) {
      this.callbacks.onMcCutsceneComplete?.();
      return;
    }
    this.mcCutsceneActive = true;
    this.mcCutsceneTime = 0;
    this.mcCutscenePhase = 1;
    this.mcCutsceneBeats = {
      rumble: false,
      crack: false,
      pry: false,
      step1: false,
      step2: false,
      step3: false,
      heartbeat1: false,
      reveal: false,
      heartbeat2: false,
    };
    this.mcCutsceneStartPos.copy(this.camera.position);
    this.mcCutsceneStartTarget.copy(this.controls.target);
    this.mcCutsceneStartFov = this.camera.fov;
    if (this.scene.background instanceof THREE.Color) {
      this.mcCutsceneStartBg.copy(this.scene.background);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.mcCutsceneStartFog.copy(this.scene.fog.color);
      this.mcCutsceneStartFogDensity = this.scene.fog.density;
    }
    this.mcRiftGroup.visible = true;
    if (this.mcShadowRig) {
      this.mcShadowRig.root.visible = false;
      this.mcShadowRig.root.position.set(0, 0, -2.35);
      this.mcShadowRig.eyeMat.opacity = 0;
      this.mcShadowRig.eyeFlareMat.opacity = 0;
      this.mcShadowRig.chestCoreMat.opacity = 0;
    }
    for (const s of this.mcRiftShards) {
      s.mesh.visible = false;
    }
    this.controls.enabled = false;
    this.selectPlacedUnit(null);
    this.setPlacingUnit(null);
    this.callbacks.onMcCutsceneChange?.({
      active: true,
      phase: 1,
      caption: 'Không gian phía sau Overworld đang rung chuyển...',
    });
  }

  public skipMcRiftCutscene() {
    if (!this.mcCutsceneActive) return;
    this.stopMcRiftCutscene(true);
  }

  private stopMcRiftCutscene(fireComplete: boolean) {
    const wasActive = this.mcCutsceneActive;
    this.mcCutsceneActive = false;
    this.mcCutsceneTime = 0;
    this.mcCutscenePhase = 0;
    this.controls.enabled = true;
    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    if (wasActive) {
      this.callbacks.onMcCutsceneChange?.({ active: false, phase: 0, caption: null });
      if (fireComplete) {
        this.callbacks.onMcCutsceneComplete?.();
      }
    }
  }

  private updateMcRiftCutscene(dt: number, elapsed: number) {
    if (!this.mcCutsceneActive || !this.mcRiftGroup) return;

    this.mcCutsceneTime += dt;
    const t = this.mcCutsceneTime;
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const smooth = (v: number) => {
      const x = clamp01(v);
      return x * x * x * (x * (x * 6 - 15) + 10);
    };
    const easeOutQuart = (v: number) => {
      const x = clamp01(v);
      return 1 - Math.pow(1 - x, 4);
    };

    // ─── Choreographed Sound Effects & Subtle Camera Jolts ───
    const b = this.mcCutsceneBeats;
    if (t >= 0.12 && !b.rumble) {
      b.rumble = true;
      soundEngine.playRiftRumble();
    }
    if (t >= 1.35 && !b.crack) {
      b.crack = true;
      soundEngine.playRiftCrack();
      this.cameraShakeTimer = 0.5;
      this.cameraShakeStrength = 0.28;
    }
    if (t >= 3.45 && !b.pry) {
      b.pry = true;
      soundEngine.playCrackBranch();
      this.cameraShakeTimer = 0.32;
      this.cameraShakeStrength = 0.18;
    }
    if (t >= 4.25 && !b.step1) {
      b.step1 = true;
      soundEngine.playShadowFootstep(false);
      this.cameraShakeTimer = 0.24;
      this.cameraShakeStrength = 0.14;
    }
    if (t >= 5.05 && !b.step2) {
      b.step2 = true;
      soundEngine.playShadowFootstep(true);
      this.cameraShakeTimer = 0.28;
      this.cameraShakeStrength = 0.18;
    }
    if (t >= 5.85 && !b.step3) {
      b.step3 = true;
      soundEngine.playShadowFootstep(true);
      this.cameraShakeTimer = 0.3;
      this.cameraShakeStrength = 0.2;
    }
    if (t >= 6.85 && !b.heartbeat1) {
      b.heartbeat1 = true;
      soundEngine.playShadowHeartbeat();
    }
    if (t >= 8.1 && !b.reveal) {
      b.reveal = true;
      soundEngine.playShadowReveal();
      this.cameraShakeTimer = 0.6;
      this.cameraShakeStrength = 0.22;
    }
    if (t >= 9.05 && !b.heartbeat2) {
      b.heartbeat2 = true;
      soundEngine.playShadowHeartbeat();
    }

    // ─── Phase Captions ───
    let nextPhase = 1;
    let caption = 'Không gian phía sau Overworld đang rung chuyển...';
    if (t >= 8.0) {
      nextPhase = 4;
      caption = 'Đôi mắt ấy... vừa khóa chặt vào ngươi.';
    } else if (t >= 3.35) {
      nextPhase = 3;
      caption = 'Một bóng đen cổ đại đang xé toạc vết gãy bước ra...';
    } else if (t >= 1.35) {
      nextPhase = 2;
      caption = 'Vết nứt thực tại đã bị phá vỡ!';
    }
    if (nextPhase !== this.mcCutscenePhase) {
      this.mcCutscenePhase = nextPhase;
      this.callbacks.onMcCutsceneChange?.({ active: true, phase: nextPhase, caption });
    }

    // ─── 1. Sky & Fog Darken Smoothly into Deep Void Night ───
    const darkT = smooth(t / 3.4);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerpColors(this.mcCutsceneStartBg, this.mcEerieBgColor, darkT);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerpColors(this.mcCutsceneStartFog, this.mcEerieFogColor, darkT);
      this.scene.fog.density = this.mcCutsceneStartFogDensity + darkT * 0.0155;
    }

    // ─── 2. Dimensional Rift Shader, Cracks, Ground Fissures & Shards ───
    const hairlineT = smooth((t - 0.5) / 0.85);
    const openT = smooth((t - 1.32) / 1.45);
    const widenT = smooth((t - 3.35) / 2.2);
    const crackSurge = Math.exp(-Math.pow((t - 1.42) / 0.28, 2));
    const revealSurge = Math.exp(-Math.pow((t - 8.15) / 0.36, 2));
    const surge = Math.min(1.5, crackSurge * 1.15 + revealSurge * 1.25);

    if (this.mcRiftPortalMat) {
      this.mcRiftPortalMat.uniforms.uTime.value = elapsed;
      this.mcRiftPortalMat.uniforms.uOpen.value = hairlineT * 0.14 + openT * 0.86;
      this.mcRiftPortalMat.uniforms.uWiden.value = widenT;
      this.mcRiftPortalMat.uniforms.uSurge.value = surge;
    }
    if (this.mcRiftHaloMat) {
      this.mcRiftHaloMat.uniforms.uTime.value = elapsed;
      this.mcRiftHaloMat.uniforms.uOpen.value = openT * 0.88 + widenT * 0.22;
      this.mcRiftHaloMat.uniforms.uSurge.value = surge;
    }

    // Branching spiderweb fracture cracks grow outward sequentially
    for (let i = 0; i < this.mcRiftCracks.length; i++) {
      const c = this.mcRiftCracks[i];
      const g = easeOutQuart((t - (1.28 + c.delay)) / (c.order === 0 ? 0.55 : 0.42));
      const preFlicker = c.order === 0 && t >= 0.55 && t < 1.32 ? 0.28 + Math.sin(elapsed * 28 + i) * 0.15 : 0;
      const sc = Math.max(0.001, Math.max(preFlicker * 0.42, g) * c.fullScale);
      c.mesh.scale.set(sc, sc, 1);
      const pulse = 0.78 + Math.sin(elapsed * 11 + i * 1.9) * 0.22;
      c.mat.opacity = Math.max(preFlicker * 0.65, g * (0.68 + surge * 0.35) * pulse);
      if (c.tipMesh && c.tipMat) {
        c.tipMesh.scale.set(sc * 0.99, sc * 0.42, 1);
        c.tipMat.opacity = g * (0.55 + surge * 0.55) * pulse;
      }
    }

    // Ground fissure cracks spread along floor toward camera
    for (let i = 0; i < this.mcRiftGroundCracks.length; i++) {
      const gc = this.mcRiftGroundCracks[i];
      const g = easeOutQuart((t - (1.55 + gc.delay)) / 1.1);
      gc.mesh.scale.setScalar(Math.max(0.01, g));
      gc.mat.opacity = g * (0.65 + surge * 0.4 + Math.sin(elapsed * 5.2 + i) * 0.14);
    }

    // Shattered obsidian debris blasts outward & hangs tumbling in low gravity
    if (t >= 1.32) {
      const blastDt = t - 1.32;
      const distFactor = easeOutQuart(blastDt / 1.6);
      const hoverDrift = Math.max(0, blastDt - 1.1);
      for (const s of this.mcRiftShards) {
        s.mesh.visible = true;
        const d = s.maxDist * distFactor + Math.sin(elapsed * 0.95 + s.phase) * 0.18 * (hoverDrift > 0 ? 1 : 0);
        s.mesh.position.set(
          s.origin.x + s.dir.x * d,
          s.origin.y + s.dir.y * d + Math.sin(elapsed * 1.3 + s.phase) * 0.22,
          s.origin.z + s.dir.z * d,
        );
        s.mesh.rotation.set(
          s.phase + s.rotSpeed.x * blastDt * 0.45,
          s.phase * 1.3 + s.rotSpeed.y * blastDt * 0.45,
          s.rotSpeed.z * blastDt * 0.35,
        );
      }
    }

    // Shockwave rings
    for (const r of this.mcRiftRings) {
      const rt = (t - r.startTime) / r.duration;
      if (rt >= 0 && rt <= 1) {
        const er = easeOutQuart(rt);
        r.mesh.scale.setScalar(0.15 + er * r.maxScale);
        r.mat.opacity = (1 - rt) * 0.62;
      } else {
        r.mat.opacity = 0;
      }
    }

    // Swirling void dust embers pulled gently around the rift
    if (this.mcRiftParticles && this.mcRiftParticleBase) {
      const pMat = this.mcRiftParticles.material as THREE.PointsMaterial;
      pMat.opacity = openT * 0.85;
      const posAttr = this.mcRiftParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = this.mcRiftParticleBase;
      const count = base.length / 3;
      for (let i = 0; i < count; i++) {
        const ang = base[i * 3] + elapsed * (0.28 + (i % 4) * 0.08);
        const rad = base[i * 3 + 1] * (0.88 + 0.12 * Math.sin(elapsed * 1.2 + i));
        arr[i * 3] = Math.cos(ang) * rad;
        arr[i * 3 + 1] = ((base[i * 3 + 2] + elapsed * 0.55) % 8.8) + 0.2;
      }
      posAttr.needsUpdate = true;
    }

    // Dynamic lights sculpting the silhouette & floor
    if (this.mcRiftLight) {
      this.mcRiftLight.intensity = openT * 3.8 + widenT * 2.2 + surge * 5.0 + Math.sin(elapsed * 5.0) * 0.35;
    }
    if (this.mcRiftRimLight) {
      this.mcRiftRimLight.intensity = openT * 4.5 + widenT * 3.2 + Math.sin(elapsed * 3.2) * 0.5;
    }
    if (this.mcRiftFlashLight) {
      const eyeLit = smooth((t - 8.1) / 0.45);
      this.mcRiftFlashLight.intensity = eyeLit * 3.8 + revealSurge * 6.5;
    }

    // ─── 3. Full Articulated Mysterious Dark Entity Choreography ───
    const rig = this.mcShadowRig;
    if (rig && t >= 2.85) {
      rig.root.visible = true;

      // Movement stages
      const pryT = smooth((t - 2.95) / 0.95); // reaches forward to grip/widen rift
      const walkT = smooth((t - 3.65) / 2.55); // heavy emerging stride from -2.35 to +1.85
      const riseT = smooth((t - 5.95) / 1.85); // straightens from crouch to towering stance
      const spreadT = smooth((t - 6.35) / 1.65); // spreads arms menacingly
      const eyeLit = smooth((t - 8.1) / 0.5); // piercing cyan-white eyes ignite!
      const tiltT = smooth((t - 8.65) / 1.15); // chilling predator head tilt

      // Stride oscillation fades out cleanly when entity stops walking
      const walkActive = Math.sin(clamp01((t - 3.55) / 2.65) * Math.PI);
      const stride = Math.sin((t - 3.55) * 4.25) * walkActive;
      const stepBounce = Math.abs(Math.cos((t - 3.55) * 4.25)) * walkActive;
      const breath = Math.sin(elapsed * 2.15);

      // Root world emergence + heavy stride bob
      rig.root.position.z = THREE.MathUtils.lerp(-2.35, 1.85, walkT);
      rig.root.position.y = stepBounce * 0.16;
      const scaleEmergence = THREE.MathUtils.lerp(0.86, 1.08, walkT);
      rig.root.scale.setScalar(scaleEmergence);

      // Pelvis weight shift & stride twist
      rig.pelvis.position.y = THREE.MathUtils.lerp(1.94, 2.18, riseT) + breath * 0.035;
      rig.pelvis.rotation.y = stride * 0.16;
      rig.pelvis.rotation.z = stride * 0.055;

      // Torso: crouched leaning forward while pushing through -> towering upright chest heave
      rig.torso.rotation.x = THREE.MathUtils.lerp(0.32, -0.06, riseT) + breath * 0.035;
      rig.torso.rotation.y = -stride * 0.22;
      rig.torso.rotation.z = -stride * 0.03;

      // Articulated Legs: real knee bend + heavy step swing
      rig.leftHip.rotation.x = stride * 0.58;
      rig.leftKnee.rotation.x = Math.max(0, -stride) * 0.65 + (1 - riseT) * 0.18;
      rig.rightHip.rotation.x = -stride * 0.58;
      rig.rightKnee.rotation.x = Math.max(0, stride) * 0.65 + (1 - riseT) * 0.18;

      // Articulated Arms: reach & pry rift edge -> heavy walk swing -> menacing wide spread!
      const pryArmRaise = pryT * (1 - walkT * 0.55);
      // Right arm reaches forward FIRST to grab the tear
      rig.rightShoulder.rotation.x =
        THREE.MathUtils.lerp(0.08, -1.28, pryArmRaise) +
        stride * 0.36 -
        spreadT * 0.35 +
        breath * 0.03;
      rig.rightShoulder.rotation.z =
        -0.12 - pryArmRaise * 0.34 - spreadT * 0.58 + Math.sin(elapsed * 1.9) * 0.04;
      rig.rightElbow.rotation.x = -0.35 - pryArmRaise * 0.25 + spreadT * 0.18;

      // Left arm follows to push the opposite edge & balances stride
      const leftPry = smooth((t - 3.25) / 0.85) * (1 - walkT * 0.55);
      rig.leftShoulder.rotation.x =
        THREE.MathUtils.lerp(0.08, -1.18, leftPry) -
        stride * 0.36 -
        spreadT * 0.35 -
        breath * 0.03;
      rig.leftShoulder.rotation.z =
        0.12 + leftPry * 0.34 + spreadT * 0.58 - Math.sin(elapsed * 1.9) * 0.04;
      rig.leftElbow.rotation.x = -0.32 - leftPry * 0.22 + spreadT * 0.18;

      // Claw fingers slowly flex/spread open as energy gathers!
      const clawFlex = 0.28 + spreadT * 0.38 + Math.sin(elapsed * 3.4) * 0.08;
      for (let i = 0; i < rig.leftClaws.length; i++) {
        rig.leftClaws[i].rotation.x = clawFlex;
        rig.leftClaws[i].rotation.z = (i - 1) * (0.08 + spreadT * 0.18);
      }
      for (let i = 0; i < rig.rightClaws.length; i++) {
        rig.rightClaws[i].rotation.x = clawFlex;
        rig.rightClaws[i].rotation.z = (i - 1) * (0.08 + spreadT * 0.18);
      }

      // Head: bowed low -> slowly scans left-right -> lifts directly at camera -> chilling tilt
      const headScan = Math.sin((t - 4.1) * 1.35) * walkActive * 0.28;
      rig.head.rotation.x = THREE.MathUtils.lerp(0.46, -0.05, smooth((t - 6.8) / 1.25)) + breath * 0.025;
      rig.head.rotation.y = headScan + Math.sin(elapsed * 0.7) * 0.04;
      rig.head.rotation.z = tiltT * 0.19;

      // Heartbeat chest core & horns subtly glow as power rises
      const hb1 = Math.exp(-Math.pow((t - 6.9) / 0.16, 2)) + 0.65 * Math.exp(-Math.pow((t - 7.12) / 0.2, 2));
      const hb2 = Math.exp(-Math.pow((t - 9.1) / 0.16, 2)) + 0.65 * Math.exp(-Math.pow((t - 9.32) / 0.2, 2));
      const heartbeat = Math.max(hb1, hb2);
      rig.chestCoreMat.opacity = clamp01(walkT * 0.25 + riseT * 0.35 + heartbeat * 0.75 + eyeLit * 0.45);
      rig.rimHornMat.emissiveIntensity = 0.12 + walkT * 0.22 + eyeLit * 0.45 + heartbeat * 0.5;

      // Piercing eyes & horizontal energy flare streaks ignite at t = 8.1s
      const eyeFlicker = eyeLit > 0.05 ? 0.9 + Math.sin(elapsed * 22) * 0.1 : 1;
      rig.eyeMat.opacity = eyeLit * eyeFlicker;
      rig.eyeFlareMat.opacity = eyeLit * (0.68 + revealSurge * 0.5) * eyeFlicker;
      rig.leftFlare.scale.x = 0.2 + eyeLit * 0.95 + revealSurge * 0.9;
      rig.rightFlare.scale.x = 0.2 + eyeLit * 0.95 + revealSurge * 0.9;

      // Flowing multi-segment tattered shadow cloak billowing dynamically!
      const billowAmp = 0.14 + walkActive * 0.22 + spreadT * 0.26 + revealSurge * 0.35;
      for (const cs of rig.cloakStrips) {
        const w1 = Math.sin(elapsed * 2.9 + cs.phase);
        const w2 = Math.sin(elapsed * 2.9 + cs.phase - 1.1);
        cs.upper.rotation.x = 0.16 + walkActive * 0.25 + w1 * billowAmp;
        cs.upper.rotation.z = cs.baseSpread * (1 + spreadT * 1.4) + Math.cos(elapsed * 2.1 + cs.phase) * 0.09;
        cs.lower.rotation.x = 0.18 + w2 * (billowAmp * 1.35);
      }

      // Orbiting dark void shards swirling around the entity
      for (const sh of rig.auraShards) {
        const ang = sh.phase + elapsed * sh.speed * (0.6 + riseT * 0.9);
        const rad = sh.radius * (0.85 + spreadT * 0.3);
        sh.mesh.position.set(
          Math.cos(ang) * rad,
          sh.baseY + Math.sin(elapsed * 2.2 + sh.phase) * 0.28 + riseT * 0.3,
          Math.sin(ang) * rad * 0.72,
        );
        sh.mesh.rotation.y = elapsed * 2.4 + sh.phase;
        sh.mesh.rotation.x = elapsed * 1.5;
      }
    }

    // ─── 4. Silky-Smooth Quadratic Bezier Camera Glide & Dramatic Low-Angle Push ───
    if (t < 4.4) {
      const g = smooth(t / 4.4);
      const inv = 1 - g;
      this.mcCamTmpPos.set(
        inv * inv * this.mcCutsceneStartPos.x + 2 * inv * g * this.mcMidCtrlPos.x + g * g * this.mcGlideEndPos.x,
        inv * inv * this.mcCutsceneStartPos.y + 2 * inv * g * this.mcMidCtrlPos.y + g * g * this.mcGlideEndPos.y,
        inv * inv * this.mcCutsceneStartPos.z + 2 * inv * g * this.mcMidCtrlPos.z + g * g * this.mcGlideEndPos.z,
      );
      this.mcCamTmpLook.lerpVectors(this.mcCutsceneStartTarget, this.mcRiftFocus, g);
      this.camera.fov = THREE.MathUtils.lerp(this.mcCutsceneStartFov, 44.5, g);
    } else {
      const h = smooth((t - 4.4) / 5.4);
      this.mcCamTmpPos.lerpVectors(this.mcGlideEndPos, this.mcPushEndPos, h);
      this.mcCamTmpLook.set(
        Math.sin(t * 0.75) * 0.1,
        THREE.MathUtils.lerp(3.85, 4.35, h) + Math.cos(t * 0.55) * 0.06,
        -13.8,
      );
      this.camera.fov = THREE.MathUtils.lerp(44.5, 36.5, h);
    }

    // Subtle organic breathing camera drift
    this.mcCamTmpPos.x += Math.sin(elapsed * 0.85) * 0.07;
    this.mcCamTmpPos.y += Math.cos(elapsed * 1.1) * 0.05;

    this.camera.position.copy(this.mcCamTmpPos);
    this.camera.lookAt(this.mcCamTmpLook);
    this.camera.updateProjectionMatrix();

    if (t >= this.mcCutsceneDuration) {
      this.stopMcRiftCutscene(true);
    }
  }

  private resetBattleState() {
    this.status = 'idle';
    this.cash = 420 + this.pendingAdminCashBonus;
    this.pendingAdminCashBonus = 0;
    this.baseHp = this.maxBaseHp;
    this.wave = 0;
    this.waveActive = false;
    this.autoWaveCountdown = 0;
    this.speedMultiplier = 1;
    this.earnedCoins = 0;
    this.bankedCoins = 0;
    this.earnedGems = 0;
    this.earnedCandy = 0;
    this.earnedGrassBlocks = 0;
    this.kills = 0;
    this.skillCooldown = 0;
    this.spellCooldowns = {
      meteor_strike: 0,
      time_freeze: 0,
      cash_boost: 0,
      heal_citadel: 0,
    };
    const modeLabel = this.endlessMode
      ? ' · ENDLESS VÔ TẬN'
      : this.isMinecraftMap()
        ? ` · 20 WAVES MINECRAFT (+${MINECRAFT_WIN_GRASS_BLOCKS} GRASS BLOCK)`
        : this.isNightmareMap()
          ? ' · 50 WAVES NIGHTMARE (+500 SHARDS)'
          : this.isChristmasMap()
            ? ' · 50 WAVES SỰ KIỆN (+500 SHARDS)'
            : '';
    this.announcement = this.isOnlineMatch
      ? `Phòng ${this.activeRoomCode} (${this.mapConfig.name}${modeLabel}) — Cùng đồng đội thủ thành!`
      : `${this.mapConfig.name} (${this.mapConfig.difficulty}${modeLabel}) — Đặt Unit rồi nhấn Bắt Đầu Wave`;
    this.announcementTimer = 3.5;
    this.lastSkillBanner = null;
    this.skillBannerTimer = 0;
    this.cameraShakeTimer = 0;
    this.stopMcRiftCutscene(false);
    if (this.mcRiftGroup && this.mcRiftGroup.visible) {
      this.mcRiftGroup.visible = false;
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.mcCutsceneStartBg);
      }
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.copy(this.mcCutsceneStartFog);
        this.scene.fog.density = this.mcCutsceneStartFogDensity;
      }
    }
    this.cameraShakeStrength = 0;
    this.activeBlizzards = [];
    this.setPlacingUnit(null);
    this.selectPlacedUnit(null);
  }

  private clearBattleEntities() {
    for (const u of this.placedUnits) {
      this.battleGroup.remove(u.rig.group);
    }
    this.placedUnits = [];

    for (const e of this.enemies) {
      this.battleGroup.remove(e.rig.group);
    }
    this.enemies = [];
    this.activeBlizzards = [];
    this.spawnQueue = [];

    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const r of this.ringPool) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const pt of this.particlePool) {
      pt.active = false;
      pt.mesh.visible = false;
    }
    for (const b of this.beamPool) {
      b.active = false;
      b.group.visible = false;
    }
    for (const n of this.novaPool) {
      n.active = false;
      n.group.visible = false;
    }
    for (const s of this.slashPool) {
      s.active = false;
      s.mesh.visible = false;
    }
    for (const tc of this.taiChiPool) {
      tc.active = false;
      tc.mesh.visible = false;
    }
    for (const dm of this.divineMandalaPool) {
      dm.active = false;
      dm.mesh.visible = false;
    }
    for (const cr of this.cosmicRodPool) {
      cr.active = false;
      cr.group.visible = false;
    }
    for (const ac of this.auspiciousCloudPool) {
      ac.active = false;
      ac.group.visible = false;
    }
    for (const cn of this.cuuNguSealPool) {
      cn.active = false;
      cn.group.visible = false;
    }
    for (const bs of this.beastStrikePool) {
      bs.active = false;
      bs.group.visible = false;
    }
    for (const wd of this.whiteDragonCleavePool) {
      wd.active = false;
      wd.group.visible = false;
    }
    for (const tn of this.tornadoPool) {
      tn.active = false;
      tn.group.visible = false;
    }
    for (const sa of this.santaAvatarPool) {
      sa.active = false;
      sa.group.visible = false;
    }
    for (const sr of this.skyRiftPool) {
      sr.active = false;
      sr.group.visible = false;
    }
  }

  // --- Placement & Selection ---

  private isPlacementPositionValid(unitId: UnitId, x: number, z: number): boolean {
    const def = UNITS[unitId];
    if (this.cash < def.deployCost) return false;
    if (Math.abs(x) > 19 || Math.abs(z) > 15) return false;

    const wps = this.mapConfig.waypoints;
    for (let i = 0; i < wps.length - 1; i++) {
      if (distPointToSegment2D(x, z, wps[i][0], wps[i][1], wps[i + 1][0], wps[i + 1][1]) < 1.95) {
        return false;
      }
    }

    for (const u of this.placedUnits) {
      if (Math.hypot(x - u.x, z - u.z) < 1.85) return false;
    }

    return true;
  }

  private updatePlacementPreview() {
    if (!this.placingUnitId || !this.placementGhostGroup || !this.cursorOnGround) return;
    const ov = this.unitOverrides[this.placingUnitId];
    const unitMax = getUnitMaxLevel(this.placingUnitId);
    const previewLv = Math.max(1, Math.min(Math.max(100, unitMax), Math.floor(ov?.levelBonus ?? 1)));
    const stats = getUnitStatsAtLevel(
      this.placingUnitId,
      previewLv,
      Math.max(unitMax, previewLv),
    );
    const valid = this.isPlacementPositionValid(
      this.placingUnitId,
      this.cursorGroundPos.x,
      this.cursorGroundPos.z,
    );
    this.placementValid = valid;

    this.placementGhostGroup.position.set(this.cursorGroundPos.x, 0, this.cursorGroundPos.z);

    this.placementRangeRing.visible = true;
    this.placementRangeFill.visible = true;
    this.placementRangeRing.position.set(this.cursorGroundPos.x, 0.06, this.cursorGroundPos.z);
    this.placementRangeFill.position.set(this.cursorGroundPos.x, 0.05, this.cursorGroundPos.z);
    this.placementRangeRing.scale.setScalar(stats.range);
    this.placementRangeFill.scale.setScalar(stats.range);

    const color = valid ? 0x22c55e : 0xef4444;
    (this.placementRangeRing.material as THREE.MeshBasicMaterial).color.setHex(color);
    (this.placementRangeFill.material as THREE.MeshBasicMaterial).color.setHex(color);
  }

  private placeUnitAt(unitId: UnitId, x: number, z: number) {
    const def = UNITS[unitId];
    if (!this.isPlacementPositionValid(unitId, x, z)) return;

    this.cash -= def.deployCost;
    const rig = buildUnitModel(unitId, this.textures);
    rig.group.position.set(x, 0, z);
    this.battleGroup.add(rig.group);

    const ov = this.unitOverrides[unitId];
    const unitMax = getUnitMaxLevel(unitId);
    const initialLevel = Math.max(1, Math.min(Math.max(100, unitMax), Math.floor(ov?.levelBonus ?? 1)));
    const customCooldownSec =
      ov?.attackCooldownSec && ov.attackCooldownSec > 0 ? ov.attackCooldownSec : null;

    const uid = `${this.localPlayerId}_u_${this.nextUnitNum++}_${Date.now().toString(36).slice(-3)}`;
    const allSkills = getUnitAllSkills(unitId);
    const entity: PlacedUnitEntity = {
      uid,
      unitId,
      ownerId: this.localPlayerId,
      ownerName: this.localPlayerName,
      x,
      z,
      level: initialLevel,
      maxLevelCap: Math.max(unitMax, initialLevel),
      customCooldownSec,
      totalInvested: def.deployCost,
      totalDamageDealt: 0,
      kills: 0,
      cooldown: customCooldownSec ? Math.min(0.2, customCooldownSec) : 0.2,
      skillCooldown: Math.min(2.5, UNIT_SKILLS[unitId].cooldownSec * 0.25),
      skillCooldowns: allSkills.map((s) => Math.min(2.0, s.cooldownSec * 0.2)),
      autoSkillCycleIdx: 0,
      autoSkillStagger: 0,
      form2Active: false,
      targetMode: 'first',
      buffed: false,
      djDmgBoostPct: 0,
      djCdReductionPct: 0,
      glitchDmgBoostPct: 0,
      glitchCdReductionPct: 0,
      coneVfxCooldown: 0,
      recoil: 0,
      spawnAnim: 1.0,
      farmTimer: 6.5,
      spawnerTimer: 8.5,
      stunTimer: 0,
      chillTimer: 0,
      hasteTimer: 0,
      hasteFactor: 1.0,
      rig,
    };
    this.refreshUnitLevelVisuals(entity);

    this.placedUnits.push(entity);
    if (this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.unitPlace({
        uid,
        unitId,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        level: initialLevel,
        totalInvested: def.deployCost,
        attackCooldownSec: customCooldownSec,
      });
    }

    this.spawnBurst(x, 0.5, z, new THREE.Color(def.accentColor).getHex(), 8);
    soundEngine.playPlaceUnit();

    this.setPlacingUnit(null);
    this.selectPlacedUnit(uid);
  }

  private syncSelectedRangeVisual(unit: PlacedUnitEntity) {
    const stats = getUnitStatsAtLevel(unit.unitId, unit.level, unit.maxLevelCap);
    const accent = new THREE.Color(UNITS[unit.unitId].accentColor);
    this.selectedRangeGroup.visible = true;
    this.selectedRangeGroup.position.set(unit.x, 0, unit.z);
    this.selectedRangeOuter.scale.setScalar(stats.range);
    this.selectedRangeInner.scale.setScalar(stats.range);
    this.selectedRangeTicks.scale.setScalar(stats.range);
    (this.selectedRangeOuter.material as THREE.MeshBasicMaterial).color.copy(accent);
    (this.selectedRangeInner.material as THREE.MeshBasicMaterial).color.copy(accent);
  }

  // --- Combat & Simulation ---

  private showAnnouncement(text: string, duration = 2.2) {
    this.announcement = text;
    this.announcementTimer = duration;
  }

  private spawnEnemy(type: EnemyType) {
    const rig = buildEnemyModel(type, this.textures);
    const [sx, sz] = this.mapConfig.waypoints[0];
    rig.group.position.set(sx, 0, sz);
    this.battleGroup.add(rig.group);

    const def = ENEMIES[type];
    const coopHpScale = this.isOnlineMatch && this.teammatesCount > 1 ? 1 + (this.teammatesCount - 1) * 0.35 : 1;
    let maxHp: number;
    if (type === 'frost_skull_boss' || type === 'nightmare_eclipse_boss' || type === 'mc_ender_dragon_boss') {
      // Final Bosses already define exact HP directly
      maxHp = Math.round(def.maxHp * coopHpScale * this.mapConfig.hpMultiplier);
    } else if (this.isMinecraftMap()) {
      maxHp = Math.round(
        def.maxHp * getMinecraftWaveHpMultiplier(this.wave) * coopHpScale * this.mapConfig.hpMultiplier,
      );
    } else if (this.isNightmareMap()) {
      maxHp = Math.round(
        def.maxHp * getNightmareWaveHpMultiplier(this.wave) * coopHpScale * this.mapConfig.hpMultiplier,
      );
    } else if (this.isChristmasMap()) {
      maxHp = Math.round(
        def.maxHp * getChristmasWaveHpMultiplier(this.wave) * coopHpScale * this.mapConfig.hpMultiplier,
      );
    } else {
      maxHp = Math.round(
        def.maxHp * getEndlessHpMultiplier(this.wave) * coopHpScale * this.mapConfig.hpMultiplier,
      );
    }

    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      hp: maxHp,
      maxHp,
      baseSpeed: def.speed * this.mapConfig.speedMultiplier,
      waypointIndex: 1,
      distanceTraveled: 0,
      slowTimer: 0,
      slowAmount: 0,
      freezeTimer: 0,
      postFreezeSlowTimer: 0,
      postFreezeSlowAmount: 0,
      distortionSlowTimer: 0,
      distortionSlowAmount: 0,
      vulnerabilityTimer: 0,
      vulnerabilityMultiplier: 1.0,
      bossSkillTimer: type === 'frost_skull_boss' || type === 'nightmare_eclipse_boss' ? 8.5 : 0,
      bossAbilityBanner: null,
      bossAbilityBannerTimer: 0,
      bossSkillToggle: false,
      hitFlashTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      rig,
    });
  }

  private convertEnemyInGlitchSpace(enemy: EnemyEntity, sourceUnit: PlacedUnitEntity): boolean {
    if (enemy.hp <= 0 || ENEMIES[enemy.type]?.isBoss) return false;
    const ex = enemy.rig.group.position.x;
    const ez = enemy.rig.group.position.z;

    // Không Gian Lỗi Thần: Giết Kẻ Địch Ngay Lập Tức
    this.damageEnemy(enemy, Math.max(enemy.hp + 1, 1), sourceUnit.uid);
    this.spawnShockRing(ex, ez, 3.8, 0x22d3ee);
    this.spawnBurst(ex, 1.2, ez, 0xe879f9, 8);

    // Nhiễu Loạn Thời Gian: Khi chuyển đổi, kẻ địch xung quanh chậm 55% trong 12s, xếp chồng tối đa 75%
    for (const nearby of this.enemies) {
      if (nearby.hp <= 0) continue;
      const nd = Math.hypot(nearby.rig.group.position.x - ex, nearby.rig.group.position.z - ez);
      if (nd <= 14.0) {
        if (nearby.distortionSlowTimer > 0) {
          nearby.distortionSlowAmount = Math.min(0.75, nearby.distortionSlowAmount + 0.55);
        } else {
          nearby.distortionSlowAmount = 0.55;
        }
        nearby.distortionSlowTimer = 12.0;
        nearby.slowAmount = Math.max(nearby.slowAmount, nearby.distortionSlowAmount);
        nearby.slowTimer = Math.max(nearby.slowTimer, 12.0);
      }
    }
    return true;
  }

  private fireConeAttack(
    unit: PlacedUnitEntity,
    target: EnemyEntity,
    stats: ReturnType<typeof getUnitStatsAtLevel>,
    ticks: number,
  ) {
    const def = UNITS[unit.unitId];
    const form2Mult = unit.form2Active ? SO_TAN_FORM2_MULTIPLIER : 1;
    const allyDmgMult = 1 + ((unit.djDmgBoostPct || 0) + (unit.glitchDmgBoostPct || 0)) / 100;
    const hitDamage =
      stats.damage * form2Mult * allyDmgMult * this.getWeatherBattleDmgMult() * Math.max(1, ticks);

    const tx = target.rig.group.position.x;
    const tz = target.rig.group.position.z;
    const aimAngle = Math.atan2(tz - unit.z, tx - unit.x);
    const halfAngle = def.coneHalfAngleRad ?? 0.72;

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.rig.group.position.x - unit.x;
      const dz = e.rig.group.position.z - unit.z;
      const dist = Math.hypot(dx, dz);
      if (dist > stats.range + 0.35) continue;

      let angleDiff = Math.atan2(dz, dx) - aimAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      if (dist <= 3.5 || Math.abs(angleDiff) <= halfAngle) {
        this.damageEnemy(e, hitDamage, unit.uid);
        if (stats.slowFactor > 0) {
          e.slowAmount = Math.max(e.slowAmount, stats.slowFactor);
          e.slowTimer = Math.max(e.slowTimer, def.slowDuration ?? 2.0);
        }
        // Không Gian Lỗi Thần passive execute on critically weakened non-boss targets
        if (
          unit.unitId === 'glitch_converter' &&
          !ENEMIES[e.type]?.isBoss &&
          e.hp > 0 &&
          e.hp <= e.maxHp * 0.1
        ) {
          this.convertEnemyInGlitchSpace(e, unit);
        }
      }
    }

    unit.recoil = 1.0;
    if (unit.coneVfxCooldown <= 0) {
      unit.coneVfxCooldown = 0.095;
      const pulseDist = Math.min(stats.range * 0.48, Math.max(4.5, Math.hypot(tx - unit.x, tz - unit.z)));
      const midX = unit.x + Math.cos(aimAngle) * (pulseDist * 0.55);
      const midZ = unit.z + Math.sin(aimAngle) * (pulseDist * 0.55);
      this.spawnSlashArc(unit.x, 1.45, unit.z, pulseDist * 0.72, 0x22d3ee, Math.PI / 2, 0, 14, 0);
      this.spawnShockRing(midX, midZ, 3.2, 0xe879f9);
      this.spawnBurst(tx, 1.0, tz, 0x22d3ee, 4);
      soundEngine.playShot('laser');
    }
  }

  private fireProjectile(
    unit: PlacedUnitEntity,
    target: EnemyEntity,
    stats: ReturnType<typeof getUnitStatsAtLevel>,
  ) {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;

    const def = UNITS[unit.unitId];
    const form2Mult = unit.form2Active ? SO_TAN_FORM2_MULTIPLIER : 1;
    const djDmgMult = 1 + ((unit.djDmgBoostPct || 0) + (unit.glitchDmgBoostPct || 0)) / 100;
    slot.active = true;
    slot.targetEnemyId = target.id;
    slot.lastTargetPos.copy(target.rig.group.position);
    slot.lastTargetPos.y += 0.7;
    slot.pos.set(unit.x, 1.25, unit.z);
    slot.speed = 26;
    slot.damage = stats.damage * form2Mult * djDmgMult * this.getWeatherBattleDmgMult();
    slot.aoeRadius = stats.aoeRadius;
    slot.slowFactor = stats.slowFactor;
    slot.slowDuration = def.slowDuration ?? 0;
    slot.sourceUnitUid = unit.uid;

    slot.mesh.position.copy(slot.pos);
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(
      unit.form2Active ? 0xf8fafc : def.projectileColor,
    );
    slot.mesh.scale.setScalar(
      unit.form2Active ? 1.85 : stats.aoeRadius > 0 ? 1.45 : 1.0,
    );
    slot.mesh.visible = true;

    // Line AoE units (e.g. Wreath Camerawoman, Titan Yeti TV Man) also cleave enemies along the beam corridor
    if (def.isLineAoe) {
      const tx = target.rig.group.position.x;
      const tz = target.rig.group.position.z;
      const dirX = tx - unit.x;
      const dirZ = tz - unit.z;
      const len = Math.max(0.01, Math.hypot(dirX, dirZ));
      const endX = unit.x + (dirX / len) * Math.max(stats.range, len + 2.5);
      const endZ = unit.z + (dirZ / len) * Math.max(stats.range, len + 2.5);
      let cleaved = 0;
      for (const e of this.enemies) {
        if (e.id === target.id || e.hp <= 0) continue;
        const dLine = distPointToSegment2D(
          e.rig.group.position.x,
          e.rig.group.position.z,
          unit.x,
          unit.z,
          endX,
          endZ,
        );
        if (dLine <= 1.75) {
          this.damageEnemy(e, slot.damage * 0.72, unit.uid);
          if (slot.slowFactor > 0) {
            e.slowAmount = Math.max(e.slowAmount, slot.slowFactor);
            e.slowTimer = Math.max(e.slowTimer, slot.slowDuration || 2.0);
          }
          cleaved++;
          if (cleaved >= 6) break;
        }
      }
      this.spawnShockRing(tx, tz, 1.9, def.projectileColor);
    }

    // Titan Fanman: Blue Chest Core Blast + 360-degree Knockback Wind Pulse
    if (unit.unitId === 'titan_fanman') {
      const pulseRadius = Math.max(stats.aoeRadius, stats.range * 0.65);
      const knockDist = def.knockbackDistance ?? 2.3;
      this.spawnShockRing(unit.x, unit.z, pulseRadius, 0x00e5ff);
      this.spawnShockRing(unit.x, unit.z, pulseRadius * 0.65, 0xf97316);
      this.spawnSlashArc(unit.x, 1.15, unit.z, pulseRadius * 0.78, 0x22d3ee, Math.PI / 2, 0, 18, 0);
      this.spawnBurst(unit.x, 1.5, unit.z, 0x00d8ff, 8);
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const ed = Math.hypot(e.rig.group.position.x - unit.x, e.rig.group.position.z - unit.z);
        if (ed <= pulseRadius) {
          this.damageEnemy(e, slot.damage * 0.65, unit.uid);
          this.pushEnemyBack(e, knockDist);
          if (slot.slowFactor > 0) {
            e.slowAmount = Math.max(e.slowAmount, slot.slowFactor);
            e.slowTimer = Math.max(e.slowTimer, slot.slowDuration || 2.0);
          }
        }
      }
    }

    if (unit.unitId === 'santa_tv_man_error') {
      const tx = target.rig.group.position.x;
      const tz = target.rig.group.position.z;
      this.spawnSlashArc(tx, 1.35, tz, 3.1, 0xff2a55, 0.35, -0.35, 22, 0);
      this.spawnShockRing(tx, tz, 2.4, 0xfacc15);
      this.spawnBurst(tx, 1.2, tz, 0x22d3ee, 5);
    }

    unit.recoil = 1.0;

    if (unit.unitId.includes('speakerman')) soundEngine.playShot('sonic');
    else if (unit.unitId.startsWith('titan_') || unit.unitId.includes('titan') || unit.unitId === 'santa_tv_man_error') soundEngine.playShot('heavy');
    else soundEngine.playShot('laser');
  }

  private pushEnemyBack(enemy: EnemyEntity, distance: number) {
    if (enemy.hp <= 0 || distance <= 0) return;
    const wps = this.mapConfig.waypoints;
    if (wps.length < 2) return;

    const isBoss = Boolean(ENEMIES[enemy.type]?.isBoss);
    let remaining = isBoss ? distance * 0.42 : distance;
    const pos = enemy.rig.group.position;
    let wpIdx = Math.max(1, Math.min(wps.length - 1, enemy.waypointIndex));

    while (remaining > 0.001 && wpIdx >= 1) {
      const prevWp = wps[wpIdx - 1];
      const dx = prevWp[0] - pos.x;
      const dz = prevWp[1] - pos.z;
      const distToPrev = Math.hypot(dx, dz);

      if (distToPrev <= remaining) {
        pos.x = prevWp[0];
        pos.z = prevWp[1];
        enemy.distanceTraveled = Math.max(0, enemy.distanceTraveled - distToPrev);
        remaining -= distToPrev;
        if (wpIdx > 1) {
          wpIdx -= 1;
        } else {
          break;
        }
      } else {
        pos.x += (dx / distToPrev) * remaining;
        pos.z += (dz / distToPrev) * remaining;
        enemy.distanceTraveled = Math.max(0, enemy.distanceTraveled - remaining);
        remaining = 0;
      }
    }
    enemy.waypointIndex = wpIdx;
    const nextWp = wps[wpIdx];
    if (nextWp) {
      const fx = nextWp[0] - pos.x;
      const fz = nextWp[1] - pos.z;
      if (Math.hypot(fx, fz) > 0.01) {
        enemy.rig.group.rotation.y = Math.atan2(fx, fz);
      }
    }
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, sourceUnitUid: string) {
    if (enemy.hp <= 0) return;
    const vuln = enemy.vulnerabilityTimer > 0 ? enemy.vulnerabilityMultiplier : 1.0;
    const actualDmg = dmg * vuln;
    enemy.hp -= actualDmg;
    enemy.hitFlashTimer = 0.09;

    const source = this.placedUnits.find((u) => u.uid === sourceUnitUid);
    if (source) {
      source.totalDamageDealt += actualDmg;
    }

    if (enemy.hp <= 0) {
      if (source) {
        source.kills += 1;
        if (
          source.unitId === 'so_tan' &&
          !source.form2Active &&
          source.kills >= SO_TAN_FORM2_KILLS_REQUIRED
        ) {
          this.activateSoTanForm2(source);
        }
      }
      const def = ENEMIES[enemy.type];
      this.cash += def.rewardCash;
      this.earnedCoins += Math.round(def.rewardCoins * this.getWeatherCoinMult());
      this.kills += 1;
      const ex = enemy.rig.group.position.x;
      const ez = enemy.rig.group.position.z;
      if (enemy.type === 'frost_skull_boss' || enemy.type === 'nightmare_eclipse_boss') {
        const isNm = enemy.type === 'nightmare_eclipse_boss';
        const c1 = isNm ? 0xff2a55 : 0x38bdf8;
        const c2 = isNm ? 0xc084fc : 0xffffff;
        this.spawnNova(ex, 1.8, ez, 9.2, c1, c2, 1.2, 0);
        this.spawnNova(ex, 2.6, ez, 6.8, isNm ? 0x7e22ce : 0x0ea5e9, 0xfef08a, 1.05, 0.08);
        this.spawnBeam(ex, ez, 2.6, c1, c2, 1.15, 0);
        this.spawnShockRing(ex, ez, 13.0, c1);
        this.spawnShockRing(ex, ez, 9.5, c2);
        this.spawnShockRing(ex, ez, 6.5, 0xfacc15);
        this.spawnBurst(ex, 1.8, ez, c1, 24);
        this.spawnBurst(ex, 1.8, ez, c2, 18);
        this.cameraShakeTimer = 0.8;
        this.cameraShakeStrength = 0.65;
        soundEngine.playBossSkill();
      } else if (enemy.type === 'weather_boss_50m') {
        this.spawnNova(ex, 1.9, ez, 9.5, 0xf43f5e, 0xfacc15, 1.25, 0);
        this.spawnBeam(ex, ez, 2.6, 0xf43f5e, 0xfde047, 1.2, 0);
        this.spawnShockRing(ex, ez, 13.0, 0xfacc15);
        this.spawnShockRing(ex, ez, 9.5, 0xf43f5e);
        this.spawnBurst(ex, 1.8, ez, 0xfacc15, 22);
        this.spawnBurst(ex, 1.8, ez, 0xf43f5e, 18);
        this.cameraShakeTimer = 0.8;
        this.cameraShakeStrength = 0.62;
        soundEngine.playBossSkill();
        this.showAnnouncement(
          `ĐÃ TIÊU DIỆT ${enemy.customName || def.name}! +50,000 Coin & +1,000 Gems!`,
          5.0,
        );
        if (enemy.weatherEventId) {
          this.callbacks.onWeatherBossDefeated?.(enemy.weatherEventId);
        }
      } else {
        this.spawnBurst(
          ex,
          0.7,
          ez,
          enemy.type === 'boss' ? 0xfacc15 : 0xf8fafc,
          enemy.type === 'boss' ? 14 : 6,
        );
      }
      soundEngine.playFlushDefeat();
    }
  }

  private spawnBeam(
    x: number,
    z: number,
    maxWidth: number,
    primaryColor: number,
    secondaryColor: number,
    maxAge = 0.55,
    delay = 0,
  ) {
    const slot = this.beamPool.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.delay = delay;
    slot.maxWidth = maxWidth;
    slot.group.position.set(x, 0, z);
    slot.group.scale.set(0.15, 1, 0.15);
    (slot.outerMesh.material as THREE.MeshBasicMaterial).color.setHex(primaryColor);
    (slot.outerMesh.material as THREE.MeshBasicMaterial).opacity = 0.72;
    (slot.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(secondaryColor);
    (slot.coreMesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
    slot.group.visible = delay <= 0;
  }

  private spawnNova(
    x: number,
    y: number,
    z: number,
    maxRadius: number,
    primaryColor: number,
    secondaryColor: number,
    maxAge = 0.62,
    delay = 0,
  ) {
    const slot = this.novaPool.find((n) => !n.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.delay = delay;
    slot.maxRadius = maxRadius;
    slot.group.position.set(x, y, z);
    slot.group.scale.setScalar(0.2);
    (slot.outerMesh.material as THREE.MeshBasicMaterial).color.setHex(primaryColor);
    (slot.outerMesh.material as THREE.MeshBasicMaterial).opacity = 0.75;
    (slot.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(secondaryColor);
    (slot.coreMesh.material as THREE.MeshBasicMaterial).opacity = 0.92;
    slot.group.visible = delay <= 0;
  }

  private spawnSlashArc(
    x: number,
    y: number,
    z: number,
    maxRadius: number,
    color: number,
    tiltX: number,
    tiltZ: number,
    spinSpeed = 12,
    delay = 0,
  ) {
    const slot = this.slashPool.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.48;
    slot.delay = delay;
    slot.maxRadius = maxRadius;
    slot.spinSpeed = spinSpeed;
    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.set(tiltX, Math.random() * Math.PI * 2, tiltZ);
    slot.mesh.scale.setScalar(0.4);
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
    slot.mesh.visible = delay <= 0;
  }

  private spawnTaiChiDomain(x: number, z: number, maxRadius: number, maxAge = 1.05) {
    const slot = this.taiChiPool.find((t) => !t.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.maxRadius = maxRadius;
    slot.mesh.position.set(x, 0.08, z);
    slot.mesh.rotation.z = 0;
    slot.mesh.scale.setScalar(0.3);
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.96;
    slot.mesh.visible = true;
  }

  private spawnDivineMandala(x: number, z: number, maxRadius: number, maxAge = 1.4) {
    const slot = this.divineMandalaPool.find((d) => !d.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.maxRadius = maxRadius;
    slot.mesh.position.set(x, 0.11, z);
    slot.mesh.rotation.z = 0;
    slot.mesh.scale.setScalar(0.35);
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.98;
    slot.mesh.visible = true;
  }

  private spawnCosmicRod(x: number, z: number) {
    const slot = this.cosmicRodPool.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 1.65;
    slot.targetX = x;
    slot.targetZ = z;
    slot.group.position.set(x, 0, z);
    slot.rodGroup.position.set(0, 32, 0);
    slot.rodGroup.rotation.set(0, 0, 0);
    slot.portalMesh.scale.setScalar(0.35);
    (slot.portalMesh.material as THREE.MeshBasicMaterial).opacity = 0.96;
    slot.rodGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        (m.material as THREE.MeshBasicMaterial).opacity = 0.96;
      }
    });
    slot.group.visible = true;
  }

  private spawnAuspiciousCloudRod(
    x: number,
    z: number,
    startY = 10.5,
    cloudColor = 0xf9a8d4,
    rodColor = 0xfde047,
    delay = 0,
  ) {
    const slot = this.auspiciousCloudPool.find((c) => !c.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 1.08;
    slot.delay = delay;
    slot.startY = startY;
    slot.targetY = 2.1;
    slot.group.position.set(x, 0, z);
    slot.cloudGroup.position.set(0, startY + 2.4, 0);
    slot.cloudGroup.scale.setScalar(0.45);
    slot.rodGroup.position.set(0, startY, 0);
    slot.rodGroup.rotation.y = Math.random() * Math.PI * 2;
    for (let i = 0; i < slot.cloudMeshes.length; i++) {
      const mat = slot.cloudMeshes[i].material as THREE.MeshBasicMaterial;
      mat.color.setHex(i % 2 === 0 ? 0xfef08a : cloudColor);
      mat.opacity = 0.85;
    }
    for (let i = 0; i < slot.rodMeshes.length; i++) {
      const mat = slot.rodMeshes[i].material as THREE.MeshBasicMaterial;
      if (i === 0 || i === 3) mat.color.setHex(rodColor);
      mat.opacity = 0.96;
    }
    slot.group.visible = delay <= 0;
  }

  private spawnCuuNguSeal(x: number, z: number, maxRadius: number, maxAge = 1.48) {
    const slot = this.cuuNguSealPool.find((c) => !c.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.maxRadius = maxRadius;
    slot.group.position.set(x, 0.14, z);
    slot.group.scale.setScalar(0.32);
    (slot.discMesh.material as THREE.MeshBasicMaterial).opacity = 0.98;
    for (const tm of slot.torusRings) {
      (tm.material as THREE.MeshBasicMaterial).opacity = 0.92;
    }
    slot.group.visible = true;
  }

  private spawnBeastStrike(
    sx: number,
    sy: number,
    sz: number,
    ex: number,
    ey: number,
    ez: number,
    coreColor: number,
    haloColor: number,
    delay = 0,
    orbitSpin = 1.2,
  ) {
    const slot = this.beastStrikePool.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.68;
    slot.delay = delay;
    slot.startX = sx;
    slot.startY = sy;
    slot.startZ = sz;
    slot.endX = ex;
    slot.endY = ey;
    slot.endZ = ez;
    slot.orbitSpin = orbitSpin;
    slot.group.position.set(sx, sy, sz);
    slot.group.scale.setScalar(0.7);
    (slot.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(coreColor);
    (slot.coreMesh.material as THREE.MeshBasicMaterial).opacity = 0.98;
    (slot.haloMesh.material as THREE.MeshBasicMaterial).color.setHex(haloColor);
    (slot.haloMesh.material as THREE.MeshBasicMaterial).opacity = 0.92;
    (slot.trailMesh.material as THREE.MeshBasicMaterial).color.setHex(coreColor);
    (slot.trailMesh.material as THREE.MeshBasicMaterial).opacity = 0.78;
    slot.group.visible = delay <= 0;
  }

  private spawnWhiteDragonCleave(
    sx: number,
    sz: number,
    tx: number,
    tz: number,
    maxRadius: number,
  ) {
    const slot = this.whiteDragonCleavePool.find((w) => !w.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 1.65;
    slot.maxRadius = maxRadius;
    slot.startX = sx;
    slot.startZ = sz;
    slot.targetX = tx;
    slot.targetZ = tz;
    slot.dirAngle = Math.atan2(tx - sx, tz - sz);

    slot.group.position.set(0, 0, 0);
    slot.seaSealMesh.position.set(tx, 0.12, tz);
    slot.seaSealMesh.scale.setScalar(0.35);
    (slot.seaSealMesh.material as THREE.MeshBasicMaterial).opacity = 0.98;

    slot.cleaveArcMesh.position.set(tx, 0.55, tz);
    slot.cleaveArcMesh.rotation.set(-Math.PI / 2, 0, slot.dirAngle);
    slot.cleaveArcMesh.scale.setScalar(0.35);
    (slot.cleaveArcMesh.material as THREE.MeshBasicMaterial).opacity = 0.98;

    const midX = (sx + tx) * 0.5;
    const midZ = (sz + tz) * 0.5;
    slot.leftWaveWall.position.set(midX, 0, midZ);
    slot.leftWaveWall.rotation.y = slot.dirAngle;
    slot.rightWaveWall.position.set(midX, 0, midZ);
    slot.rightWaveWall.rotation.y = slot.dirAngle;

    slot.dragonDiveGroup.position.set(sx, 2.2, sz);
    slot.dragonDiveGroup.scale.setScalar(1.0);
    slot.group.visible = true;
  }

  private spawnTornadoVfx(
    x: number,
    z: number,
    maxRadius: number,
    maxHeight: number,
    primaryColor: number,
    secondaryColor: number,
    maxAge = 1.45,
    delay = 0,
  ) {
    const slot = this.tornadoPool.find((t) => !t.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.delay = delay;
    slot.maxRadius = maxRadius;
    slot.maxHeight = maxHeight;
    slot.group.position.set(x, 0, z);
    slot.group.scale.set(0.35, 0.25, 0.35);

    (slot.coreCone.material as THREE.MeshBasicMaterial).color.setHex(primaryColor);
    (slot.coreCone.material as THREE.MeshBasicMaterial).opacity = 0.52;
    (slot.baseSeal.material as THREE.MeshBasicMaterial).opacity = 0.92;
    slot.rings.forEach((ring, idx) => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.color.setHex(idx % 3 === 2 ? secondaryColor : idx % 2 === 0 ? primaryColor : 0xe0f2fe);
      mat.opacity = 0.9;
    });

    slot.group.visible = delay <= 0;
  }

  private spawnSantaSummonAvatar(x: number, z: number) {
    const slot = this.santaAvatarPool.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 2.1;
    slot.targetX = x;
    slot.targetZ = z;
    slot.group.position.set(x, 0, z);
    slot.avatarGroup.position.set(0, 20, 0);
    slot.avatarGroup.rotation.y = Math.random() * Math.PI * 0.5 - Math.PI * 0.25;
    slot.avatarGroup.scale.setScalar(1.38);
    slot.haloMesh.scale.setScalar(0.35);
    (slot.haloMesh.material as THREE.MeshBasicMaterial).opacity = 0.98;
    slot.group.visible = true;
  }

  private spawnSkyRift(x: number, z: number, radius: number) {
    const slot = this.skyRiftPool.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 1.55;
    slot.maxRadius = Math.max(2.5, Math.min(7.5, radius * 0.48));
    slot.group.position.set(x, 0, z);
    slot.group.rotation.y = Math.random() * Math.PI * 2;
    slot.outerCrack.scale.set(0.15, 0.4, 1);
    slot.innerCrack.scale.set(0.15, 0.4, 1);
    slot.voidCore.scale.set(0.15, 0.3, 1);
    slot.hellPillar.scale.set(0.2, 0.05, 0.2);
    slot.hellCore.scale.set(0.2, 0.05, 0.2);
    (slot.outerCrack.material as THREE.MeshBasicMaterial).opacity = 0.98;
    (slot.innerCrack.material as THREE.MeshBasicMaterial).opacity = 0.98;
    (slot.voidCore.material as THREE.MeshBasicMaterial).opacity = 0.94;
    (slot.hellPillar.material as THREE.MeshBasicMaterial).opacity = 0.88;
    (slot.hellCore.material as THREE.MeshBasicMaterial).opacity = 0.95;
    slot.group.visible = true;
  }

  private activateSoTanForm2(unit: PlacedUnitEntity) {
    if (unit.form2Active) return;
    unit.form2Active = true;
    if (unit.rig.form2Group) {
      unit.rig.form2Group.visible = true;
    }
    unit.rig.auraBase.scale.setScalar(1.55);
    (unit.rig.auraBase.material as THREE.MeshBasicMaterial).color.setHex(0xffffff);
    unit.spawnAnim = 1.0;

    // Reset Form 2 skill cooldowns immediately so players can unleash the 3 new skills right away!
    const allSkills = getUnitAllSkills(unit.unitId);
    for (let i = 0; i < allSkills.length; i++) {
      if (allSkills[i].requiresForm2) {
        unit.skillCooldowns[i] = 0;
      }
    }

    // Epic Awakening VFX
    this.spawnCuuNguSeal(unit.x, unit.z, 7.6, 1.7);
    this.spawnDivineMandala(unit.x, unit.z, 8.8, 1.8);
    this.spawnBeam(unit.x, unit.z, 2.3, 0xffffff, 0xfacc15, 1.15, 0);
    this.spawnNova(unit.x, 1.5, unit.z, 5.2, 0xffffff, 0xfde047, 0.9, 0);
    const beastColors = [0x38bdf8, 0xf8fafc, 0xfb7185, 0x4ade80];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = unit.x + Math.cos(a) * 2.2;
      const bz = unit.z + Math.sin(a) * 2.2;
      this.spawnBeam(bx, bz, 1.1, beastColors[i], 0xffffff, 0.9, i * 0.05);
      this.spawnShockRing(bx, bz, 3.8, beastColors[i]);
    }
    this.spawnShockRing(unit.x, unit.z, 8.5, 0xffffff);
    this.spawnShockRing(unit.x, unit.z, 6.2, 0xfde047);
    this.spawnBurst(unit.x, 1.8, unit.z, 0xffffff, 18);
    this.spawnBurst(unit.x, 1.8, unit.z, 0xfacc15, 14);

    this.cameraShakeTimer = 0.55;
    this.cameraShakeStrength = 0.45;
    soundEngine.playUnitSkill('so_tan_form2_supreme');
    this.showAnnouncement(
      `SỞ TÂN ĐẠT ${SO_TAN_FORM2_KILLS_REQUIRED} MẠNG — THỨC TỈNH FORM 2 (+${SO_TAN_FORM2_BONUS_PCT}% ST · ĐÔI CÁNH TRẮNG · TỨ THÁNH THÚ)!`,
      4.2,
    );
    if (this.selectedUnitUid === unit.uid) {
      this.emitBattleSnapshot(true);
    }
  }

  private playSkillVfx(
    effectType: SkillEffectType,
    unit: PlacedUnitEntity,
    tx: number,
    tz: number,
    aoeRadius: number,
    primaryColor: number,
    secondaryColor: number,
    damage: number,
  ) {
    const r = Math.max(2.6, aoeRadius);
    if (damage >= 5_000_000) {
      this.cameraShakeTimer =
        damage >= 1e30 ? 0.68 : damage >= 1_000_000_000_000 ? 0.56 : 0.32;
      this.cameraShakeStrength =
        damage >= 1e30
          ? 0.68
          : damage >= 1_000_000_000_000
            ? 0.56
            : damage >= 100_000_000
              ? 0.44
              : damage >= 30_000_000
                ? 0.32
                : 0.18;
    }

    if (effectType === 'so_tan_cosmic_rod') {
      // Cosmic Heavenly Mandate Golden Fishing Rod descending directly from outer space!
      this.spawnCosmicRod(tx, tz);
      this.spawnBeam(tx, tz, r * 0.58, 0xfacc15, 0xffffff, 1.32, 0.22);
      this.spawnTaiChiDomain(tx, tz, r * 1.35, 1.58);
      this.spawnDivineMandala(tx, tz, r * 1.5, 1.65);
      this.spawnDivineMandala(unit.x, unit.z, 4.6, 1.25);

      const tuThanhColors = [0x38bdf8, 0xf8fafc, 0xfb7185, 0x4ade80];
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const dist = r * 0.54;
        const bx = tx + Math.cos(ang) * dist;
        const bz = tz + Math.sin(ang) * dist;
        const col = tuThanhColors[i];
        const delay = 0.24 + i * 0.06;
        this.spawnBeam(bx, bz, r * 0.34, col, 0xfde047, 0.92, delay);
        this.spawnNova(bx, 0.95, bz, r * 0.52, col, 0xffffff, 0.72, delay + 0.03);
        this.spawnShockRing(bx, bz, r * 0.75, col);
      }

      this.spawnNova(tx, 1.35, tz, r * 0.95, 0xfacc15, 0xffffff, 0.96, 0.28);
      this.spawnNova(tx, 2.0, tz, r * 0.65, 0xc084fc, 0x38bdf8, 0.85, 0.34);
      this.spawnSlashArc(tx, 1.4, tz, r * 1.18, 0xfde047, 0.4, -0.4, 24, 0.22);
      this.spawnSlashArc(tx, 1.9, tz, r * 1.05, 0xc084fc, -0.4, 0.4, -26, 0.28);
      this.spawnSlashArc(tx, 0.85, tz, r * 1.22, 0x38bdf8, Math.PI / 2, 0, 16, 0.32);

      this.spawnShockRing(tx, tz, r * 1.55, 0x38bdf8);
      this.spawnShockRing(tx, tz, r * 1.25, 0xfacc15);
      this.spawnShockRing(tx, tz, r * 0.95, 0xc084fc);
      this.spawnShockRing(0, 0, 22, 0x7dd3fc);

      this.spawnBurst(tx, 1.7, tz, 0xfacc15, 16);
      this.spawnBurst(tx, 1.7, tz, 0xc084fc, 12);
      this.spawnBurst(tx, 1.5, tz, 0x38bdf8, 12);
    } else if (effectType === 'so_tan_cuu_ngu') {
      // Cửu Ngũ Chí Tôn Điếu: 9-Ring Imperial Seal + 5 Golden Sovereign Sky Pillars + Cosmic Rod!
      this.spawnCuuNguSeal(tx, tz, r * 1.48, 1.65);
      this.spawnDivineMandala(tx, tz, r * 1.32, 1.5);
      this.spawnCosmicRod(tx, tz);
      this.spawnBeam(tx, tz, r * 0.62, 0xfde047, 0xffffff, 1.25, 0.14);

      // 5 Sovereign Pillars (Ngũ Đế) in pentagram formation
      const fiveColors = [0xfde047, 0xf97316, 0x38bdf8, 0xfef08a, 0xfb7185];
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const dist = r * 0.56;
        const bx = tx + Math.cos(ang) * dist;
        const bz = tz + Math.sin(ang) * dist;
        const col = fiveColors[i];
        const delay = 0.08 + i * 0.06;
        this.spawnBeam(bx, bz, r * 0.32, col, 0xffffff, 0.95, delay);
        this.spawnNova(bx, 0.9, bz, r * 0.45, col, 0xfde047, 0.72, delay + 0.02);
        this.spawnShockRing(bx, bz, r * 0.68, col);
      }

      // 9 Expanding Imperial Golden Slash Rings (Cửu Long Triều Tông)
      for (let k = 0; k < 6; k++) {
        const y = 0.8 + k * 0.52;
        const col = k % 2 === 0 ? 0xfde047 : 0xf97316;
        this.spawnSlashArc(tx, y, tz, r * (1.28 - k * 0.09), col, 0.25 * (k % 2 === 0 ? 1 : -1), 0.15, (k % 2 === 0 ? 1 : -1) * (18 + k * 2), k * 0.045);
      }

      this.spawnNova(tx, 1.4, tz, r * 0.95, 0xfde047, 0xffffff, 0.96, 0.22);
      this.spawnShockRing(tx, tz, r * 1.65, 0xfde047);
      this.spawnShockRing(tx, tz, r * 1.3, 0xf97316);
      this.spawnShockRing(tx, tz, r * 0.95, 0xffffff);
      this.spawnBurst(tx, 1.8, tz, 0xfde047, 18);
      this.spawnBurst(tx, 1.6, tz, 0xf97316, 14);
    } else if (effectType === 'so_tan_tuong_van') {
      // Tường Vân Thập Bát Điếu: Auspicious Rainbow Clouds + 18 Descending Golden Rods!
      this.spawnDivineMandala(tx, tz, r * 1.5, 1.65);
      this.spawnCuuNguSeal(tx, tz, r * 1.25, 1.4);

      const cloudPalette = [0xf472b6, 0x38bdf8, 0xfde047, 0xc084fc, 0x4ade80];
      // 18 Auspicious Clouds & Golden Rods spiraling inward across the target zone
      for (let i = 0; i < 18; i++) {
        const ringRatio = i < 6 ? 0.24 : i < 12 ? 0.56 : 0.86;
        const ang = (i / 6) * Math.PI * 2 + (i >= 6 ? 0.45 : 0) + (i >= 12 ? 0.25 : 0);
        const rx = tx + Math.cos(ang) * (r * ringRatio);
        const rz = tz + Math.sin(ang) * (r * ringRatio);
        const delay = i * 0.032;
        const cCol = cloudPalette[i % cloudPalette.length];
        this.spawnAuspiciousCloudRod(rx, rz, 10.2 + (i % 3) * 1.2, cCol, 0xfde047, delay);
        if (i % 3 === 0) {
          this.spawnShockRing(rx, rz, r * 0.55, cCol);
          this.spawnNova(rx, 0.85, rz, r * 0.36, cCol, 0xfef08a, 0.58, delay + 0.34);
        }
      }

      this.spawnBeam(tx, tz, r * 0.44, 0xfef08a, 0xf472b6, 1.15, 0.16);
      this.spawnSlashArc(tx, 1.3, tz, r * 1.18, 0xf472b6, Math.PI / 2, 0, 18, 0.12);
      this.spawnSlashArc(tx, 1.8, tz, r * 1.05, 0xfde047, 0.35, -0.35, -20, 0.2);
      this.spawnShockRing(tx, tz, r * 1.6, 0xfef08a);
      this.spawnShockRing(tx, tz, r * 1.25, 0xf472b6);
      this.spawnBurst(tx, 1.6, tz, 0xfef08a, 16);
      this.spawnBurst(tx, 1.6, tz, 0xf472b6, 14);
    } else if (effectType === 'so_tan_form2_dragon') {
      // [Form 2] Thanh Long Huyền Vũ · Phá Thiên Điếu: Azure Dragon + Emerald Tortoise Flying Strikes + Vortex!
      this.spawnCuuNguSeal(tx, tz, r * 1.45, 1.65);
      this.spawnTaiChiDomain(tx, tz, r * 1.5, 1.65);
      this.spawnCosmicRod(tx, tz);

      // Flying Azure Dragon & Emerald Tortoise spirit strikes from Sở Tân's wings into target!
      this.spawnBeastStrike(unit.x - 1.1, 2.2, unit.z, tx, 1.2, tz, 0x38bdf8, 0xfde047, 0, 1.8);
      this.spawnBeastStrike(unit.x + 1.1, 1.4, unit.z, tx, 1.1, tz, 0x4ade80, 0xffffff, 0.08, -1.8);
      this.spawnBeastStrike(tx - r * 0.5, 9.0, tz - r * 0.5, tx, 1.0, tz, 0x38bdf8, 0x22d3ee, 0.16, 2.2);
      this.spawnBeastStrike(tx + r * 0.5, 9.0, tz + r * 0.5, tx, 1.0, tz, 0x4ade80, 0xfde047, 0.22, -2.2);

      this.spawnBeam(tx, tz, r * 0.58, 0x38bdf8, 0xffffff, 1.28, 0.18);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const bx = tx + Math.cos(a) * (r * 0.54);
        const bz = tz + Math.sin(a) * (r * 0.54);
        const col = i % 2 === 0 ? 0x38bdf8 : 0x4ade80;
        this.spawnBeam(bx, bz, r * 0.34, col, 0xffffff, 0.96, 0.12 + i * 0.05);
        this.spawnNova(bx, 1.0, bz, r * 0.48, col, 0xfef08a, 0.72, 0.14 + i * 0.05);
      }

      this.spawnNova(tx, 1.5, tz, r * 0.95, 0x38bdf8, 0x4ade80, 0.92, 0.22);
      this.spawnSlashArc(tx, 1.4, tz, r * 1.25, 0x38bdf8, 0.42, -0.42, 26, 0.08);
      this.spawnSlashArc(tx, 1.8, tz, r * 1.18, 0x4ade80, -0.42, 0.42, -26, 0.14);
      this.spawnShockRing(tx, tz, r * 1.65, 0x38bdf8);
      this.spawnShockRing(tx, tz, r * 1.3, 0x4ade80);
      this.spawnShockRing(0, 0, 22, 0x22d3ee);
      this.spawnBurst(tx, 1.8, tz, 0x38bdf8, 18);
      this.spawnBurst(tx, 1.8, tz, 0x4ade80, 14);
    } else if (effectType === 'so_tan_form2_phoenix_tiger') {
      // [Form 2] Chu Tước Bạch Hổ · Phần Hoang Trảm: Vermilion Phoenix Flames + Platinum Tiger Cross-Cleave!
      this.spawnDivineMandala(tx, tz, r * 1.58, 1.68);
      this.spawnDivineMandala(unit.x, unit.z, 5.2, 1.3);

      // Flying Vermilion Phoenix & White Tiger spirit strikes!
      this.spawnBeastStrike(unit.x + 1.1, 2.3, unit.z, tx, 1.4, tz, 0xfb7185, 0xfde047, 0, 2.0);
      this.spawnBeastStrike(unit.x - 1.1, 1.4, unit.z, tx, 1.1, tz, 0xf8fafc, 0xfb7185, 0.06, -2.0);
      this.spawnBeastStrike(tx, 11.5, tz - r * 0.6, tx, 1.0, tz, 0xfb7185, 0xffffff, 0.14, 2.4);
      this.spawnBeastStrike(tx, 11.5, tz + r * 0.6, tx, 1.0, tz, 0xf8fafc, 0xfde047, 0.18, -2.4);

      // Cross-heaven Phoenix + Tiger Crescent Slashes
      this.spawnSlashArc(tx, 1.4, tz, r * 1.32, 0xfb7185, 0.65, -0.65, 28, 0.02);
      this.spawnSlashArc(tx, 1.4, tz, r * 1.32, 0xf8fafc, -0.65, 0.65, -28, 0.05);
      this.spawnSlashArc(tx, 2.1, tz, r * 1.18, 0xfde047, 0.35, 0.55, 24, 0.1);
      this.spawnSlashArc(tx, 0.9, tz, r * 1.35, 0xfb7185, Math.PI / 2, 0, -20, 0.14);

      this.spawnBeam(tx, tz, r * 0.6, 0xfb7185, 0xffffff, 1.2, 0.1);
      this.spawnNova(tx, 1.4, tz, r * 0.98, 0xfb7185, 0xffffff, 0.95, 0.14);
      this.spawnNova(tx, 2.1, tz, r * 0.72, 0xf8fafc, 0xfde047, 0.85, 0.22);

      // Auspicious blazing feathers / rods
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawnAuspiciousCloudRod(
          tx + Math.cos(a) * (r * 0.58),
          tz + Math.sin(a) * (r * 0.58),
          9.5,
          0xfb7185,
          0xf8fafc,
          0.08 + i * 0.04,
        );
      }

      this.spawnShockRing(tx, tz, r * 1.7, 0xfb7185);
      this.spawnShockRing(tx, tz, r * 1.35, 0xf8fafc);
      this.spawnShockRing(tx, tz, r * 1.0, 0xfde047);
      this.spawnBurst(tx, 1.8, tz, 0xfb7185, 18);
      this.spawnBurst(tx, 1.8, tz, 0xf8fafc, 16);
    } else if (effectType === 'so_tan_form2_supreme') {
      // [Form 2] Thái Cổ Tứ Thánh · Vạn Pháp Quy Nhất: ALL VFX Converge!
      this.spawnCosmicRod(tx, tz);
      this.spawnCuuNguSeal(tx, tz, r * 1.65, 1.85);
      this.spawnDivineMandala(tx, tz, r * 1.75, 1.9);
      this.spawnTaiChiDomain(tx, tz, r * 1.45, 1.85);
      this.spawnDivineMandala(unit.x, unit.z, 5.8, 1.45);

      // All 4 Sacred Beasts streak from Sở Tân into the sky & slam target!
      const beastCols: [number, number][] = [
        [0x38bdf8, 0xfde047], // Thanh Long
        [0xf8fafc, 0x38bdf8], // Bạch Hổ
        [0xfb7185, 0xfde047], // Chu Tước
        [0x4ade80, 0xffffff], // Huyền Vũ
      ];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const bx = tx + Math.cos(a) * (r * 0.55);
        const bz = tz + Math.sin(a) * (r * 0.55);
        const [c1, c2] = beastCols[i];
        this.spawnBeastStrike(unit.x, 2.0, unit.z, bx, 1.1, bz, c1, c2, i * 0.05, i % 2 === 0 ? 2 : -2);
        this.spawnBeam(bx, bz, r * 0.4, c1, 0xffffff, 1.18, 0.16 + i * 0.05);
        this.spawnNova(bx, 1.0, bz, r * 0.56, c1, c2, 0.82, 0.2 + i * 0.05);
        this.spawnShockRing(bx, bz, r * 0.85, c1);
      }

      // 12 Rainbow Auspicious Cloud Golden Rods raining around outer circle!
      const cloudPalette = [0xfde047, 0xfb7185, 0x38bdf8, 0x4ade80, 0xc084fc, 0xf8fafc];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const dist = r * (i % 2 === 0 ? 0.78 : 0.42);
        this.spawnAuspiciousCloudRod(
          tx + Math.cos(a) * dist,
          tz + Math.sin(a) * dist,
          11.2,
          cloudPalette[i % cloudPalette.length],
          0xfde047,
          0.08 + i * 0.03,
        );
      }

      this.spawnBeam(tx, tz, r * 0.7, 0xfde047, 0xffffff, 1.45, 0.2);
      this.spawnNova(tx, 1.5, tz, r * 1.08, 0xfde047, 0xffffff, 1.05, 0.26);
      this.spawnNova(tx, 2.2, tz, r * 0.78, 0xc084fc, 0x38bdf8, 0.92, 0.34);
      this.spawnSlashArc(tx, 1.4, tz, r * 1.38, 0xfde047, 0.5, -0.5, 28, 0.14);
      this.spawnSlashArc(tx, 1.9, tz, r * 1.25, 0xc084fc, -0.5, 0.5, -28, 0.2);
      this.spawnSlashArc(tx, 0.9, tz, r * 1.42, 0xf8fafc, Math.PI / 2, 0, 18, 0.24);

      this.spawnShockRing(tx, tz, r * 1.8, 0xfde047);
      this.spawnShockRing(tx, tz, r * 1.45, 0xc084fc);
      this.spawnShockRing(0, 0, 24, 0x38bdf8);
      this.spawnBurst(tx, 1.9, tz, 0xfde047, 20);
      this.spawnBurst(tx, 1.9, tz, 0xf8fafc, 16);
      this.spawnBurst(tx, 1.7, tz, 0xc084fc, 14);
    } else if (effectType === 'white_dragon_sea_cleave') {
      // Phase 1: Bạch Long Khởi Hải — 3D White Dragon skyward dive + parting tidal walls + ocean seal
      this.spawnWhiteDragonCleave(unit.x, unit.z, tx, tz, r);
      this.spawnDivineMandala(tx, tz, r * 1.45, 1.55);
      this.spawnTaiChiDomain(unit.x, unit.z, 4.6, 1.3);

      // Phase 2: Long Hồn Đoạn Hải — Central soaring azure-white sky pillar + 6 twin sea-parting corridor pillars
      this.spawnBeam(tx, tz, r * 0.54, 0x38bdf8, 0xffffff, 1.18, 0.18);
      const dirX = tx - unit.x;
      const dirZ = tz - unit.z;
      const len = Math.max(0.1, Math.hypot(dirX, dirZ));
      const nx = dirX / len;
      const nz = dirZ / len;
      const px = -nz;
      const pz = nx;
      for (let i = 1; i <= 3; i++) {
        const stepDist = (len * i) / 3.4;
        const lateral = 1.9 + i * 0.75;
        const delay = 0.08 + i * 0.07;
        const lx = unit.x + nx * stepDist + px * lateral;
        const lz = unit.z + nz * stepDist + pz * lateral;
        const rx = unit.x + nx * stepDist - px * lateral;
        const rz = unit.z + nz * stepDist - pz * lateral;
        this.spawnBeam(lx, lz, r * 0.24, 0x7dd3fc, 0xf8fafc, 0.72, delay);
        this.spawnBeam(rx, rz, r * 0.24, 0x0ea5e9, 0xf8fafc, 0.72, delay);
        this.spawnShockRing(lx, lz, r * 0.42, 0xe0f2fe);
        this.spawnShockRing(rx, rz, r * 0.42, 0x38bdf8);
      }

      // Phase 3: Vạn Triều Trảm — Multi-angle silver-white & ocean-azure crescent slashes + twin novas
      this.spawnNova(tx, 1.35, tz, r * 0.92, 0x38bdf8, 0xffffff, 0.95, 0.22);
      this.spawnNova(tx, 2.05, tz, r * 0.62, 0xe0f2fe, 0xfde047, 0.85, 0.3);
      this.spawnSlashArc(tx, 1.2, tz, r * 1.24, 0xf8fafc, 0.35, -0.45, 24, 0.14);
      this.spawnSlashArc(tx, 1.7, tz, r * 1.12, 0x38bdf8, -0.35, 0.45, -24, 0.18);
      this.spawnSlashArc(tx, 0.9, tz, r * 1.28, 0x7dd3fc, Math.PI / 2, 0, 18, 0.24);
      this.spawnSlashArc(tx, 2.2, tz, r * 0.88, 0xfde047, 0.55, 0.3, -20, 0.28);
      this.spawnSlashArc(tx, 1.45, tz, r * 1.0, 0xffffff, Math.PI / 2, 0, -22, 0.34);

      // Phase 4: Bạch Long Chấn Hải — 4 Dragon Spirit Pearl Strikes + 4 Shockrings + Sea Foam Bursts
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.35;
        const sx = unit.x + Math.cos(ang) * 2.2;
        const sz = unit.z + Math.sin(ang) * 2.2;
        this.spawnBeastStrike(
          sx,
          2.6,
          sz,
          tx + Math.cos(ang + 1.1) * (r * 0.18),
          1.1,
          tz + Math.sin(ang + 1.1) * (r * 0.18),
          i % 2 === 0 ? 0xf8fafc : 0x38bdf8,
          0xfde047,
          0.06 + i * 0.06,
          i % 2 === 0 ? 1.4 : -1.4,
        );
      }

      this.spawnShockRing(tx, tz, r * 1.48, 0x38bdf8);
      this.spawnShockRing(tx, tz, r * 1.16, 0xf8fafc);
      this.spawnShockRing(tx, tz, r * 0.84, 0x7dd3fc);
      this.spawnShockRing(unit.x, unit.z, 4.8, 0xe0f2fe);

      this.spawnBurst(tx, 1.6, tz, 0xf8fafc, 16);
      this.spawnBurst(tx, 1.6, tz, 0x38bdf8, 16);
      this.spawnBurst(tx, 1.8, tz, 0xfde047, 10);
    } else if (effectType === 'divine_trinity') {
      // Phase 1: Thái Cực Vô Địch + Divine Lotus Mandala counter-rotating realms on ground
      this.spawnTaiChiDomain(tx, tz, r * 1.25, 1.35);
      this.spawnDivineMandala(tx, tz, r * 1.45, 1.45);
      this.spawnDivineMandala(unit.x, unit.z, 4.2, 1.15);

      // Phase 2: Nhất Hoạ Khai Thiên — colossal radiant central sky pillar & dual sky-cleaving slash arcs
      this.spawnBeam(tx, tz, r * 0.48, 0xfef08a, 0xffffff, 0.95, 0);
      this.spawnSlashArc(tx, 1.65, tz, r * 1.18, 0xfef08a, 0.45, -0.45, 20, 0);
      this.spawnSlashArc(tx, 1.9, tz, r * 1.05, 0x38bdf8, -0.45, 0.45, -22, 0.04);

      // Phase 3: Tam Huyền Chân Tổ — 3 tri-colored primordial pillars + novas (Gold, Jade, Sapphire Cyan)
      const triColors = [0xfacc15, 0x4ade80, 0x38bdf8];
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const dist = r * 0.52;
        const bx = tx + Math.cos(ang) * dist;
        const bz = tz + Math.sin(ang) * dist;
        const c = triColors[i];
        const delay = 0.06 + i * 0.07;
        this.spawnBeam(bx, bz, r * 0.36, c, 0xffffff, 0.82, delay);
        this.spawnNova(bx, 0.9, bz, r * 0.52, c, 0xfef08a, 0.68, delay + 0.02);
        this.spawnShockRing(bx, bz, r * 0.72, c);
      }

      // Grand center cosmic twin novas + multi-axis divine lotus slashes + 4 shockrings + 36 sparks
      this.spawnNova(tx, 1.15, tz, r * 0.88, primaryColor, 0xffffff, 0.9, 0.05);
      this.spawnNova(tx, 1.85, tz, r * 0.58, secondaryColor, 0x4ade80, 0.78, 0.14);
      this.spawnSlashArc(tx, 0.95, tz, r * 1.08, secondaryColor, Math.PI / 2, 0, 14, 0.06);
      this.spawnSlashArc(tx, 1.25, tz, r * 0.92, 0x4ade80, Math.PI / 2, 0, -16, 0.12);
      this.spawnSlashArc(tx, 2.15, tz, r * 0.72, 0xfef08a, 0.28, 0.55, 22, 0.16);
      this.spawnSlashArc(tx, 2.15, tz, r * 0.72, 0x38bdf8, -0.28, -0.55, -22, 0.18);

      this.spawnShockRing(tx, tz, r * 1.4, secondaryColor);
      this.spawnShockRing(tx, tz, r * 1.12, primaryColor);
      this.spawnShockRing(tx, tz, r * 0.85, 0x4ade80);
      this.spawnShockRing(unit.x, unit.z, 4.4, secondaryColor);

      this.spawnBurst(tx, 1.5, tz, primaryColor, 14);
      this.spawnBurst(tx, 1.5, tz, secondaryColor, 12);
      this.spawnBurst(tx, 1.6, tz, 0x4ade80, 10);
    } else if (effectType === 'tai_chi_supreme') {
      // Thái Cực Vô Địch rotating Yin-Yang Domain on the ground
      this.spawnTaiChiDomain(tx, tz, r * 1.15, 1.1);
      // Tam Thần Điếu: 3 colossal golden-cyan sacred pillars in triangle formation
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const bx = tx + Math.cos(ang) * (r * 0.45);
        const bz = tz + Math.sin(ang) * (r * 0.45);
        this.spawnBeam(bx, bz, r * 0.34, primaryColor, secondaryColor, 0.72, i * 0.07);
        this.spawnShockRing(bx, bz, r * 0.65, i % 2 === 0 ? primaryColor : secondaryColor);
      }
      // Central Golden-Cyan Nova + Multi-angle Crescent Slashes
      this.spawnNova(tx, 1.0, tz, r * 0.78, primaryColor, 0xffffff, 0.8, 0.04);
      this.spawnNova(tx, 1.6, tz, r * 0.5, secondaryColor, primaryColor, 0.68, 0.12);
      this.spawnSlashArc(tx, 1.0, tz, r * 0.95, primaryColor, Math.PI / 2, 0, 10, 0);
      this.spawnSlashArc(tx, 1.4, tz, r * 0.76, secondaryColor, 0.35, -0.35, -16, 0.06);
      this.spawnSlashArc(tx, 1.4, tz, r * 0.76, primaryColor, -0.35, 0.35, 16, 0.1);
      this.spawnShockRing(tx, tz, r * 1.25, primaryColor);
      this.spawnShockRing(tx, tz, r * 0.92, secondaryColor);
      this.spawnShockRing(unit.x, unit.z, 3.6, primaryColor);
      this.spawnBurst(tx, 1.3, tz, primaryColor, 20);
      this.spawnBurst(tx, 1.3, tz, secondaryColor, 14);
    } else if (effectType === 'nuke') {
      this.spawnNova(tx, 0.7, tz, r * 0.72, primaryColor, secondaryColor, 0.75, 0);
      this.spawnNova(tx, 1.4, tz, r * 0.45, secondaryColor, 0xffffff, 0.62, 0.08);
      this.spawnBeam(tx, tz, r * 0.42, primaryColor, secondaryColor, 0.68, 0);
      this.spawnShockRing(tx, tz, r * 0.65, secondaryColor);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnShockRing(tx, tz, r * 1.25, secondaryColor);
      this.spawnBurst(tx, 1.1, tz, primaryColor, 18);
      this.spawnBurst(tx, 1.4, tz, secondaryColor, 12);
    } else if (effectType === 'orbital_carpet') {
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + 0.4;
        const dist = i === 0 ? 0 : r * 0.46;
        const bx = tx + Math.cos(angle) * dist;
        const bz = tz + Math.sin(angle) * dist;
        const delay = i * 0.08;
        this.spawnBeam(bx, bz, r * 0.32, primaryColor, secondaryColor, 0.56, delay);
        this.spawnNova(bx, 0.6, bz, r * 0.48, primaryColor, secondaryColor, 0.52, delay + 0.03);
        this.spawnShockRing(bx, bz, r * 0.75, i % 2 === 0 ? primaryColor : secondaryColor);
      }
      this.spawnBurst(tx, 1.2, tz, secondaryColor, 20);
    } else if (effectType === 'time_stop') {
      this.spawnBeam(tx, tz, r * 0.35, primaryColor, secondaryColor, 0.65, 0);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnShockRing(tx, tz, r * 0.72, secondaryColor);
      this.spawnSlashArc(tx, 0.55, tz, r * 0.85, primaryColor, Math.PI / 2, 0, 8, 0);
      this.spawnSlashArc(tx, 1.2, tz, r * 0.6, secondaryColor, Math.PI / 2, 0, -11, 0.06);
      this.spawnSlashArc(tx, 2.0, tz, r * 0.4, primaryColor, Math.PI / 2.3, 0.3, 14, 0.1);
      this.spawnBurst(tx, 1.0, tz, secondaryColor, 18);
    } else if (effectType === 'blade_storm') {
      this.spawnSlashArc(tx, 0.8, tz, r * 0.78, primaryColor, 0.25, 0.35, 16, 0);
      this.spawnSlashArc(tx, 1.1, tz, r * 0.88, secondaryColor, -0.35, -0.25, -18, 0.05);
      this.spawnSlashArc(tx, 1.35, tz, r * 0.7, primaryColor, 0.5, -0.4, 20, 0.1);
      this.spawnSlashArc(tx, 0.9, tz, r * 0.95, secondaryColor, Math.PI / 2, 0, -14, 0.12);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnBurst(tx, 1.0, tz, secondaryColor, 20);
    } else if (effectType === 'lucky_nova') {
      this.spawnBeam(tx, tz, r * 0.38, primaryColor, secondaryColor, 0.62, 0);
      this.spawnNova(tx, 0.85, tz, r * 0.62, primaryColor, secondaryColor, 0.6, 0);
      this.spawnSlashArc(tx, 1.1, tz, r * 0.82, secondaryColor, Math.PI / 2.2, 0.2, 12, 0.04);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnShockRing(unit.x, unit.z, 2.8, secondaryColor);
      this.spawnBurst(tx, 1.2, tz, secondaryColor, 18);
      this.spawnBurst(tx, 1.0, tz, primaryColor, 10);
    } else if (effectType === 'economy_surge') {
      this.spawnBeam(unit.x, unit.z, 1.2, secondaryColor, 0xffffff, 0.55, 0);
      this.spawnBeam(tx, tz, r * 0.32, primaryColor, secondaryColor, 0.52, 0.05);
      this.spawnShockRing(unit.x, unit.z, 3.0, secondaryColor);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnBurst(unit.x, 1.5, unit.z, secondaryColor, 12);
      this.spawnBurst(tx, 1.0, tz, primaryColor, 12);
    } else if (effectType === 'void_exec') {
      this.spawnBeam(tx, tz, r * 0.45, primaryColor, secondaryColor, 0.65, 0);
      this.spawnNova(tx, 0.9, tz, r * 0.6, primaryColor, secondaryColor, 0.58, 0.04);
      this.spawnSlashArc(tx, 1.2, tz, r * 0.72, secondaryColor, 0.45, -0.45, 16, 0);
      this.spawnSlashArc(tx, 1.2, tz, r * 0.72, primaryColor, -0.45, 0.45, -16, 0.05);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnBurst(tx, 1.1, tz, primaryColor, 22);
    } else if (effectType === 'electro_chain') {
      this.spawnShockRing(tx, tz, r * 0.55, secondaryColor);
      this.spawnShockRing(tx, tz, r * 0.9, primaryColor);
      this.spawnShockRing(tx, tz, r * 1.15, secondaryColor);
      this.spawnSlashArc(tx, 0.7, tz, r * 0.7, primaryColor, 0.3, 0.3, 18, 0);
      this.spawnSlashArc(tx, 1.1, tz, r * 0.55, secondaryColor, -0.3, -0.3, -20, 0.04);
      this.spawnBurst(tx, 0.9, tz, primaryColor, 18);
    } else if (effectType === 'barrage') {
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const off = i === 0 ? 0 : r * 0.36;
        const bx = tx + Math.cos(ang) * off;
        const bz = tz + Math.sin(ang) * off;
        this.spawnNova(bx, 0.65, bz, r * 0.42, primaryColor, secondaryColor, 0.46, i * 0.08);
        this.spawnShockRing(bx, bz, r * 0.72, primaryColor);
      }
      this.spawnBurst(tx, 1.0, tz, secondaryColor, 20);
    } else if (effectType === 'blizzard') {
      this.spawnBeam(tx, tz, r * 0.45, 0x38bdf8, 0xffffff, 1.0, 0);
      this.spawnNova(tx, 1.2, tz, r * 0.85, 0x38bdf8, 0xe0f2fe, 0.85, 0.05);
      this.spawnShockRing(tx, tz, r * 1.15, 0x7dd3fc);
      this.spawnShockRing(tx, tz, r * 0.75, 0xffffff);
      this.spawnSlashArc(tx, 1.4, tz, r * 0.95, 0x38bdf8, Math.PI / 2, 0, 14, 0);
      this.spawnBurst(tx, 1.5, tz, 0xe0f2fe, 24);
    } else if (effectType === 'chrono_overwind') {
      this.spawnDivineMandala(tx, tz, r * 1.1, 1.1);
      this.spawnBeam(unit.x, unit.z, 1.5, 0xfacc15, 0x38bdf8, 0.8, 0);
      this.spawnShockRing(tx, tz, r, 0xfacc15);
      this.spawnShockRing(unit.x, unit.z, 9.5, 0x38bdf8);
      this.spawnSlashArc(tx, 1.1, tz, r * 0.85, 0xfacc15, Math.PI / 2, 0, 18, 0);
      this.spawnBurst(tx, 1.3, tz, 0xfde047, 20);
    } else if (effectType === 'gift_bomb' || effectType === 'frost_line') {
      this.spawnNova(tx, 0.9, tz, r * 0.68, primaryColor, secondaryColor, 0.65, 0);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnShockRing(tx, tz, r * 0.65, secondaryColor);
      this.spawnBurst(tx, 1.1, tz, primaryColor, 16);
      this.spawnBurst(tx, 1.1, tz, secondaryColor, 12);
    } else if (effectType === 'dj_bass_drop') {
      this.spawnBeam(unit.x, unit.z, 1.55, 0xe879f9, 0xa855f7, 0.75, 0);
      this.spawnShockRing(unit.x, unit.z, 10.5, 0xe879f9);
      this.spawnShockRing(unit.x, unit.z, 6.2, 0xc084fc);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnNova(tx, 0.95, tz, r * 0.55, primaryColor, secondaryColor, 0.52, 0.03);
      this.spawnBurst(unit.x, 1.8, unit.z, 0xf0abfc, 16);
      this.spawnBurst(tx, 1.0, tz, primaryColor, 14);
    } else if (effectType === 'fan_giant_tornado') {
      // Lốc Xoáy Khổng Lồ: Blue core strike + giant cyan-orange 3D spinning tornado + radial knockback shockwaves
      this.spawnBeam(unit.x, unit.z, 1.4, 0x00d8ff, 0xffffff, 0.65, 0);
      this.spawnBeam(tx, tz, r * 0.36, primaryColor, secondaryColor, 1.15, 0.03);
      this.spawnTornadoVfx(tx, tz, r * 0.56, 10.5, 0x22d3ee, 0xf97316, 1.5, 0);
      this.spawnSlashArc(tx, 1.2, tz, r * 0.95, 0x22d3ee, Math.PI / 2, 0, 22, 0);
      this.spawnSlashArc(tx, 2.6, tz, r * 0.85, 0xf97316, Math.PI / 2.2, 0.25, -24, 0.05);
      this.spawnSlashArc(tx, 4.2, tz, r * 0.72, 0xe0f2fe, Math.PI / 2.1, -0.22, 26, 0.1);
      this.spawnShockRing(unit.x, unit.z, 4.5, 0x00d8ff);
      this.spawnShockRing(tx, tz, r * 1.15, 0x22d3ee);
      this.spawnShockRing(tx, tz, r * 0.8, 0xf97316);
      this.spawnNova(tx, 1.35, tz, r * 0.62, 0x22d3ee, 0xf97316, 0.82, 0.04);
      this.spawnBurst(tx, 1.8, tz, 0x22d3ee, 20);
      this.spawnBurst(tx, 2.2, tz, 0xf97316, 14);
    } else if (effectType === 'fan_chain_tornado') {
      // Lốc Xoáy Liên Hoàn: 5 chained spinning 3D tornadoes erupting sequentially + twin blue-core beams
      this.spawnBeam(unit.x, unit.z, 1.6, 0x00d8ff, 0xf97316, 0.85, 0);
      this.spawnTornadoVfx(tx, tz, r * 0.52, 12.0, 0x00e5ff, 0xf97316, 1.65, 0);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.45;
        const off = r * 0.48;
        const vx = tx + Math.cos(ang) * off;
        const vz = tz + Math.sin(ang) * off;
        const delay = 0.08 + i * 0.08;
        this.spawnTornadoVfx(vx, vz, r * 0.34, 8.6, 0x38bdf8, 0xfacc15, 1.35, delay);
        this.spawnShockRing(vx, vz, r * 0.55, i % 2 === 0 ? 0x22d3ee : 0xf97316);
      }
      this.spawnSlashArc(tx, 1.4, tz, r * 1.15, 0x00e5ff, Math.PI / 2, 0, 26, 0.02);
      this.spawnSlashArc(tx, 3.0, tz, r * 0.98, 0xf97316, Math.PI / 2, 0, -26, 0.1);
      this.spawnSlashArc(tx, 4.8, tz, r * 0.84, 0xfef08a, 0.4, -0.35, 24, 0.18);
      this.spawnShockRing(tx, tz, r * 1.32, 0x00e5ff);
      this.spawnShockRing(tx, tz, r * 0.96, 0xf97316);
      this.spawnNova(tx, 1.8, tz, r * 0.78, 0x38bdf8, 0xf97316, 0.95, 0.08);
      this.spawnBurst(tx, 2.0, tz, 0x22d3ee, 22);
      this.spawnBurst(tx, 2.4, tz, 0xf97316, 16);
    } else if (effectType === 'glitch_mass_convert') {
      // Lỗi Hóa Hàng Loạt (Bán kính 40)
      const visR = Math.min(20, r * 0.45);
      this.spawnBeam(unit.x, unit.z, 1.5, 0xe879f9, 0x22d3ee, 0.7, 0);
      this.spawnBeam(tx, tz, 2.2, 0x22d3ee, 0xffffff, 0.85, 0.04);
      this.spawnShockRing(tx, tz, visR, 0xe879f9);
      this.spawnShockRing(tx, tz, visR * 0.65, 0x22d3ee);
      this.spawnSlashArc(tx, 1.4, tz, visR * 0.85, 0x22d3ee, Math.PI / 2, 0, 20, 0);
      this.spawnSlashArc(tx, 2.4, tz, visR * 0.72, 0xe879f9, Math.PI / 2.2, 0.3, -22, 0.06);
      this.spawnNova(tx, 1.4, tz, visR * 0.52, 0xd946ef, 0x22d3ee, 0.75, 0.02);
      this.spawnBurst(tx, 1.8, tz, 0xe879f9, 20);
      this.spawnBurst(tx, 2.0, tz, 0x22d3ee, 16);
    } else if (effectType === 'glitch_time_freeze') {
      // Đóng Băng Thời Gian (Bán kính 35)
      const visR = Math.min(18, r * 0.45);
      this.spawnBeam(tx, tz, 2.0, 0x22d3ee, 0x818cf8, 0.95, 0);
      this.spawnNova(tx, 1.4, tz, visR * 0.58, 0x22d3ee, 0xe0f2fe, 0.9, 0);
      this.spawnShockRing(tx, tz, visR, 0x22d3ee);
      this.spawnShockRing(tx, tz, visR * 0.7, 0x818cf8);
      this.spawnSlashArc(tx, 1.6, tz, visR * 0.8, 0x38bdf8, Math.PI / 2, 0, 18, 0);
      this.spawnSlashArc(tx, 3.0, tz, visR * 0.65, 0xa5b4fc, Math.PI / 2, 0, -16, 0.08);
      this.spawnBurst(tx, 1.6, tz, 0xbae6fd, 22);
    } else if (effectType === 'glitch_ultimate_feedback') {
      // Phản Hồi Lỗi Tối Thượng (Bán kính 45)
      const visR = Math.min(22, r * 0.48);
      this.spawnBeam(unit.x, unit.z, 1.8, 0xf43f5e, 0xe879f9, 0.9, 0);
      this.spawnBeam(tx, tz, 2.6, 0xf43f5e, 0xffffff, 1.05, 0.03);
      this.spawnBeam(tx + 3.2, tz - 2.6, 1.5, 0x22d3ee, 0xe879f9, 0.8, 0.08);
      this.spawnNova(tx, 1.8, tz, visR * 0.72, 0xf43f5e, 0xd946ef, 0.95, 0.02);
      this.spawnShockRing(tx, tz, visR, 0xf43f5e);
      this.spawnShockRing(tx, tz, visR * 0.72, 0xe879f9);
      this.spawnShockRing(tx, tz, visR * 0.45, 0x22d3ee);
      this.spawnSlashArc(tx, 1.4, tz, visR * 0.95, 0xf43f5e, Math.PI / 2, 0, 26, 0);
      this.spawnSlashArc(tx, 2.8, tz, visR * 0.82, 0xe879f9, 0.35, 0.25, -26, 0.06);
      this.spawnSlashArc(tx, 4.0, tz, visR * 0.7, 0x22d3ee, -0.35, -0.25, 24, 0.12);
      this.spawnBurst(tx, 2.0, tz, 0xf43f5e, 24);
      this.spawnBurst(tx, 2.2, tz, 0xe879f9, 18);
      this.cameraShakeTimer = 0.45;
      this.cameraShakeStrength = 0.38;
    } else if (effectType === 'santa_summon_inferno') {
      // Triệu hồi Santa: Giant Crimson-Gold Error Santa Avatar descends onto the toilets with twin mandalas & 4 inferno pillars!
      const visR = Math.min(20, r * 0.85);
      this.spawnSantaSummonAvatar(tx, tz);
      this.spawnDivineMandala(tx, tz, visR * 1.12, 1.95);
      this.spawnCuuNguSeal(tx, tz, visR * 0.98, 1.85);
      this.spawnBeam(tx, tz, visR * 0.32, 0xff2a55, 0xfacc15, 1.38, 0.08);
      this.spawnNova(tx, 1.75, tz, visR * 0.62, 0xff2a55, 0xfacc15, 1.05, 0.14);
      const summonColors = [0xff2a55, 0xfacc15, 0x22d3ee, 0xdc2626];
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const bx = tx + Math.cos(ang) * (visR * 0.45);
        const bz = tz + Math.sin(ang) * (visR * 0.45);
        this.spawnBeam(bx, bz, 1.35, summonColors[i], 0xfde047, 1.05, 0.12 + i * 0.05);
        this.spawnShockRing(bx, bz, visR * 0.48, summonColors[i]);
      }
      this.spawnSlashArc(tx, 1.4, tz, visR * 0.92, 0xff2a55, 0.35, -0.35, 26, 0.12);
      this.spawnSlashArc(tx, 2.6, tz, visR * 0.82, 0xfacc15, -0.35, 0.35, -24, 0.18);
      this.spawnSlashArc(tx, 0.9, tz, visR * 0.96, 0x22d3ee, Math.PI / 2, 0, 18, 0.22);
      this.spawnShockRing(tx, tz, visR * 1.15, 0xff2a55);
      this.spawnShockRing(tx, tz, visR * 0.82, 0xfacc15);
      this.spawnShockRing(tx, tz, visR * 0.56, 0x22d3ee);
      this.spawnBurst(tx, 2.1, tz, 0xff2a55, 26);
      this.spawnBurst(tx, 2.3, tz, 0xfacc15, 20);
      this.spawnBurst(tx, 1.9, tz, 0x22d3ee, 14);
      this.cameraShakeTimer = 0.65;
      this.cameraShakeStrength = 0.5;
    } else if (effectType === 'santa_dimensional_slash') {
      // Xé rách không gian: Bầu trời bị chém rách giáng xuống 1 đòn địa ngục vào toilet!
      const visR = Math.min(18, r * 0.88);
      this.spawnSkyRift(tx, tz, visR);
      // High-sky diagonal dimensional slashes ripping open the heavens
      this.spawnSlashArc(tx, 10.6, tz, visR * 0.82, 0xff2a55, 0.55, 0.42, 28, 0);
      this.spawnSlashArc(tx, 10.3, tz, visR * 0.72, 0x22d3ee, -0.45, -0.38, -28, 0.04);
      this.spawnNova(tx, 10.4, tz, visR * 0.42, 0xff2a55, 0x22d3ee, 0.75, 0.02);
      // Hellfire wrath crashing onto the toilets below
      this.spawnBeam(tx, tz, visR * 0.38, 0xdc2626, 0x090208, 1.25, 0.12);
      this.spawnBeam(tx, tz, visR * 0.22, 0xff2a55, 0xfacc15, 1.1, 0.14);
      this.spawnNova(tx, 1.45, tz, visR * 0.66, 0xdc2626, 0xfacc15, 0.95, 0.14);
      this.spawnSlashArc(tx, 1.6, tz, visR * 0.95, 0xdc2626, 0.32, 0.32, 26, 0.16);
      this.spawnSlashArc(tx, 2.5, tz, visR * 0.82, 0x22d3ee, -0.32, -0.32, -24, 0.2);
      this.spawnShockRing(tx, tz, visR * 1.12, 0xdc2626);
      this.spawnShockRing(tx, tz, visR * 0.78, 0xff2a55);
      this.spawnShockRing(tx, tz, visR * 0.52, 0x22d3ee);
      this.spawnBurst(tx, 1.8, tz, 0xdc2626, 24);
      this.spawnBurst(tx, 2.2, tz, 0xfacc15, 16);
      this.spawnBurst(tx, 9.8, tz, 0x22d3ee, 14);
      this.cameraShakeTimer = 0.52;
      this.cameraShakeStrength = 0.44;
    } else if (
      effectType === 'nightmare_eclipse_nova' ||
      effectType === 'abyss_black_hole'
    ) {
      const visR = Math.min(18, r * 0.9);
      this.spawnNova(tx, 2.1, tz, visR * 0.8, 0x090410, 0xc084fc, 1.25, 0);
      this.spawnNova(tx, 2.3, tz, visR * 0.55, 0xff2a55, 0x7e22ce, 1.05, 0.08);
      this.spawnBeam(tx, tz, visR * 0.34, 0x9333ea, 0xff2a55, 1.2, 0.04);
      this.spawnSlashArc(tx, 1.8, tz, visR * 0.95, 0xc084fc, 0.35, -0.35, 24, 0.06);
      this.spawnSlashArc(tx, 2.4, tz, visR * 0.82, 0xff2a55, -0.4, 0.35, -24, 0.12);
      this.spawnShockRing(tx, tz, visR * 1.18, 0xff2a55);
      this.spawnShockRing(tx, tz, visR * 0.84, 0xc084fc);
      this.spawnBurst(tx, 2.0, tz, 0xc084fc, 24);
      this.spawnBurst(tx, 2.0, tz, 0xff2a55, 18);
      this.cameraShakeTimer = 0.6;
      this.cameraShakeStrength = 0.48;
    } else if (
      effectType === 'blood_eclipse_beam' ||
      effectType === 'sovereign_domain_slash'
    ) {
      const visR = Math.min(19, r * 0.92);
      this.spawnSkyRift(tx, tz, visR);
      this.spawnBeam(tx, tz, visR * 0.42, 0xff2a55, 0x090410, 1.3, 0.06);
      this.spawnSlashArc(tx, 1.6, tz, visR * 1.05, 0xff2a55, 0.42, 0.36, 30, 0.04);
      this.spawnSlashArc(tx, 2.8, tz, visR * 0.95, 0xe879f9, -0.38, -0.32, -28, 0.1);
      this.spawnSlashArc(tx, 1.0, tz, visR * 1.02, 0x9333ea, Math.PI / 2, 0, 22, 0.16);
      this.spawnNova(tx, 1.7, tz, visR * 0.68, 0xff2a55, 0xe879f9, 1.1, 0.1);
      this.spawnShockRing(tx, tz, visR * 1.22, 0xff2a55);
      this.spawnShockRing(tx, tz, visR * 0.86, 0xe879f9);
      this.spawnBurst(tx, 2.2, tz, 0xff2a55, 26);
      this.spawnBurst(tx, 2.2, tz, 0xe879f9, 20);
      this.cameraShakeTimer = 0.68;
      this.cameraShakeStrength = 0.54;
    } else if (effectType === 'shadow_chrono_eclipse') {
      const visR = Math.min(16, r * 0.88);
      this.spawnNova(tx, 1.6, tz, visR * 0.6, 0x7e22ce, 0xfacc15, 1.0, 0);
      this.spawnShockRing(tx, tz, visR * 1.15, 0xfacc15);
      this.spawnShockRing(tx, tz, visR * 0.85, 0x9333ea);
      this.spawnShockRing(tx, tz, visR * 0.55, 0xc084fc);
      this.spawnBurst(tx, 1.8, tz, 0xfacc15, 20);
      this.spawnBurst(tx, 1.8, tz, 0xc084fc, 16);
    } else {
      // beam
      this.spawnBeam(tx, tz, r * 0.36, primaryColor, secondaryColor, 0.58, 0);
      this.spawnNova(tx, 0.7, tz, r * 0.5, primaryColor, secondaryColor, 0.5, 0.02);
      this.spawnShockRing(tx, tz, r, primaryColor);
      this.spawnShockRing(tx, tz, r * 0.6, secondaryColor);
      this.spawnBurst(tx, 1.0, tz, secondaryColor, 16);
    }
  }

  private castUnitSkill(
    unit: PlacedUnitEntity,
    tx: number,
    tz: number,
    fromRemote: boolean,
    skillIndex = 0,
  ) {
    const def = UNITS[unit.unitId];
    const baseSkill = UNIT_SKILLS[unit.unitId];
    if (!baseSkill) return;

    const allSkills = getUnitAllSkills(unit.unitId);
    const safeIdx =
      skillIndex >= 0 && skillIndex < allSkills.length ? skillIndex : 0;
    const variant = allSkills[safeIdx];
    if (!variant) return;
    if (variant.requiresForm2 && !unit.form2Active) return;

    const unitMax = Math.max(unit.maxLevelCap, getUnitMaxLevel(unit.unitId));
    const form2Mult = unit.form2Active ? SO_TAN_FORM2_MULTIPLIER : 1;
    const djDmgMult = 1 + ((unit.djDmgBoostPct || 0) + (unit.glitchDmgBoostPct || 0)) / 100;
    const rawSkillDmg =
      variant.fixedDamage !== undefined
        ? variant.fixedDamage
        : (() => {
            const scaled =
              getUnitSkillDamageAtLevel(unit.unitId, unit.level, unitMax) * variant.damageScale;
            return Math.abs(scaled) < 1e15 ? Math.round(scaled) : scaled;
          })();
    const buffedDmg = (unit.buffed ? rawSkillDmg * 1.15 : rawSkillDmg) * djDmgMult * form2Mult * this.getWeatherBattleDmgMult();
    const rawCap =
      variant.fixedDamage !== undefined
        ? variant.fixedDamage
        : Math.max(50_000_000, baseSkill.maxLevelDamage) * variant.damageScale;
    const roundedCap = Math.abs(rawCap) < 1e15 ? Math.round(rawCap) : rawCap;
    const damageCap = roundedCap * djDmgMult * form2Mult * this.getWeatherBattleDmgMult();
    const damage = unit.level <= unitMax ? Math.min(damageCap, buffedDmg) : buffedDmg;

    const totalCdRed = Math.min(70, (unit.djCdReductionPct || 0) + (unit.glitchCdReductionPct || 0));
    const djCdScale = Math.max(0.4, 1 - totalCdRed / 100);
    const effectiveSkillCd = Number(((variant.cooldownSec * djCdScale) / this.getWeatherBattleCdMult()).toFixed(2));
    unit.skillCooldowns[safeIdx] = effectiveSkillCd;
    if (safeIdx === 0) {
      unit.skillCooldown = effectiveSkillCd;
    }
    unit.autoSkillStagger = 1.35;
    unit.recoil = 1.0;
    unit.spawnAnim = 0.85;

    let hitCount = 0;
    let extraSkillCash = 0;
    const inRadiusEnemies: EnemyEntity[] = [];
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      const dist = Math.hypot(enemy.rig.group.position.x - tx, enemy.rig.group.position.z - tz);
      if (dist <= variant.aoeRadius + 0.35) {
        inRadiusEnemies.push(enemy);
      }
    }

    if (variant.effectType === 'glitch_mass_convert') {
      // Skill 1: Lỗi Hóa Hàng Loạt — Bán kính 40, chuyển đổi 60%, làm chậm 50%. Nếu >=3 chuyển đổi -> +$100
      const nonBoss: EnemyEntity[] = [];
      for (const enemy of inRadiusEnemies) {
        this.damageEnemy(enemy, damage, unit.uid);
        if (variant.slowFactor && variant.slowDuration) {
          enemy.slowAmount = Math.max(enemy.slowAmount, variant.slowFactor);
          enemy.slowTimer = Math.max(enemy.slowTimer, variant.slowDuration);
        }
        if (enemy.hp > 0 && !ENEMIES[enemy.type]?.isBoss) {
          nonBoss.push(enemy);
        }
        hitCount++;
      }
      const targetConvert =
        nonBoss.length === 1
          ? Math.random() < 0.6
            ? 1
            : 0
          : Math.round(nonBoss.length * 0.6);
      let converted = 0;
      for (let ci = 0; ci < targetConvert && ci < nonBoss.length; ci++) {
        if (this.convertEnemyInGlitchSpace(nonBoss[ci], unit)) {
          converted++;
        }
      }
      if (converted >= 3) {
        extraSkillCash += 100;
      }
    } else if (variant.effectType === 'glitch_time_freeze') {
      // Skill 2: Đóng Băng Thời Gian — Bán kính 35, đóng băng hoàn toàn (không boss), +20% sát thương nhận. Sau đó chậm 30% thêm 2s.
      const freezeDur = variant.freezeNonBossSec || 5.0;
      for (const enemy of inRadiusEnemies) {
        this.damageEnemy(enemy, damage, unit.uid);
        if (enemy.hp > 0) {
          enemy.vulnerabilityMultiplier = Math.max(
            enemy.vulnerabilityMultiplier,
            1 + (variant.vulnerabilityBonus ?? 0.2),
          );
          enemy.vulnerabilityTimer = Math.max(enemy.vulnerabilityTimer, freezeDur);
          if (!ENEMIES[enemy.type]?.isBoss) {
            enemy.freezeTimer = Math.max(enemy.freezeTimer, freezeDur);
            enemy.postFreezeSlowAmount = Math.max(enemy.postFreezeSlowAmount, variant.slowFactor ?? 0.3);
            enemy.postFreezeSlowTimer = Math.max(enemy.postFreezeSlowTimer, variant.slowDuration ?? 2.0);
          } else {
            enemy.slowAmount = Math.max(enemy.slowAmount, variant.slowFactor ?? 0.3);
            enemy.slowTimer = Math.max(enemy.slowTimer, variant.slowDuration ?? 2.0);
          }
        }
        hitCount++;
      }
    } else if (variant.effectType === 'glitch_ultimate_feedback') {
      // Skill 3: Phản Hồi Lỗi Tối Thượng — Bán kính 45, 15,000 sát thương nổ, chuyển đổi ngay 2 kẻ địch (không boss). +$150/kẻ địch (tối đa $600), +$300 nếu diệt boss.
      let nonBossAffected = 0;
      let bossKilled = false;
      const nonBossSurvivors: EnemyEntity[] = [];
      for (const enemy of inRadiusEnemies) {
        const wasBoss = Boolean(ENEMIES[enemy.type]?.isBoss);
        this.damageEnemy(enemy, damage, unit.uid);
        if (enemy.hp <= 0) {
          if (wasBoss) bossKilled = true;
          else nonBossAffected++;
        } else {
          if (variant.slowFactor && variant.slowDuration) {
            enemy.slowAmount = Math.max(enemy.slowAmount, variant.slowFactor);
            enemy.slowTimer = Math.max(enemy.slowTimer, variant.slowDuration);
          }
          if (!wasBoss) nonBossSurvivors.push(enemy);
        }
        hitCount++;
      }
      for (let ci = 0; ci < 2 && ci < nonBossSurvivors.length; ci++) {
        if (this.convertEnemyInGlitchSpace(nonBossSurvivors[ci], unit)) {
          nonBossAffected++;
        }
      }
      extraSkillCash += Math.min(600, nonBossAffected * 150) + (bossKilled ? 300 : 0);
    } else {
      for (const enemy of inRadiusEnemies) {
        this.damageEnemy(enemy, damage, unit.uid);
        if (variant.slowFactor && variant.slowDuration) {
          enemy.slowAmount = Math.max(enemy.slowAmount, variant.slowFactor);
          enemy.slowTimer = Math.max(enemy.slowTimer, variant.slowDuration);
        }
        if (variant.knockbackDistance && variant.knockbackDistance > 0) {
          this.pushEnemyBack(enemy, variant.knockbackDistance);
        }
        if (variant.vulnerabilityBonus) {
          enemy.vulnerabilityMultiplier = Math.max(
            enemy.vulnerabilityMultiplier,
            1 + variant.vulnerabilityBonus,
          );
          enemy.vulnerabilityTimer = Math.max(enemy.vulnerabilityTimer, variant.durationSec || 8);
        }
        hitCount++;
      }
    }

    // Titan Yeti TV Man's "Blizzard": persistent 20-second Arctic Snowstorm!
    if (variant.effectType === 'blizzard') {
      const durationSec = variant.durationSec || 20;
      this.activeBlizzards.push({
        x: tx,
        z: tz,
        radius: variant.aoeRadius,
        remainingSec: durationSec,
        tickTimer: 0.5,
        vfxTimer: 0.4,
        damagePerTick: Math.max(15000, Math.round(damage * 0.14)),
        freezeNonBossSec: variant.freezeNonBossSec || 4.0,
        bossSlowFactor: variant.bossSlowFactor || 0.75,
        vulnerabilityBonus: variant.vulnerabilityBonus || 0.25,
        sourceUnitUid: unit.uid,
      });
    }

    // Titan Clockmaker's "Chrono Overwind": slows enemies 50% for 8s + hastens allied spawners & units!
    if (variant.effectType === 'chrono_overwind') {
      const boostDur = variant.spawnerBoostSec || 8.0;
      for (const ally of this.placedUnits) {
        if (Math.hypot(ally.x - unit.x, ally.z - unit.z) <= 11.5) {
          ally.hasteTimer = Math.max(ally.hasteTimer, boostDur);
          ally.hasteFactor = Math.max(ally.hasteFactor, 1.75);
        }
      }
    }

    // Sở Tân's Đóng Băng Thời Gian & Form 2 Supreme freeze every enemy across the battlefield!
    if (
      variant.effectType === 'so_tan_cosmic_rod' ||
      variant.effectType === 'so_tan_form2_supreme'
    ) {
      const freezeDur = variant.effectType === 'so_tan_form2_supreme' ? 6.0 : 4.5;
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        enemy.slowAmount = 1.0;
        enemy.slowTimer = Math.max(enemy.slowTimer, freezeDur);
      }
    }

    if (hitCount === 0 && this.enemies.length > 0) {
      let closest: EnemyEntity | null = null;
      let minD = Infinity;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.rig.group.position.x - tx, e.rig.group.position.z - tz);
        if (d < minD) {
          minD = d;
          closest = e;
        }
      }
      if (closest && minD <= variant.aoeRadius + 3.5) {
        this.damageEnemy(closest, damage, unit.uid);
        if (variant.knockbackDistance && variant.knockbackDistance > 0) {
          this.pushEnemyBack(closest, variant.knockbackDistance);
        }
      }
    }

    const baseBonusCash =
      safeIdx === 0 && baseSkill.bonusCash
        ? Math.round(baseSkill.bonusCash * (1 + (unit.level - 1) * 0.25))
        : 0;
    const bonusCash = baseBonusCash + extraSkillCash;
    if (bonusCash > 0) {
      this.cash += bonusCash;
    }

    this.playSkillVfx(
      variant.effectType,
      unit,
      tx,
      tz,
      variant.aoeRadius,
      variant.primaryColor,
      variant.secondaryColor,
      damage,
    );
    soundEngine.playUnitSkill(variant.effectType);

    this.lastSkillBanner = {
      id: this.nextSkillBannerSeq++,
      unitName: unit.form2Active ? `${def.name} [Form 2]` : def.name,
      skillName: variant.name,
      damage,
      accentHex: variant.accentHex,
      bonusCash: bonusCash > 0 ? bonusCash : undefined,
    };
    this.skillBannerTimer = 2.4;

    if (!fromRemote && this.isOnlineMatch) {
      this.callbacks.onOnlineAction?.unitSkill(
        unit.uid,
        Number(tx.toFixed(2)),
        Number(tz.toFixed(2)),
        safeIdx,
      );
    }
  }

  private spawnShockRing(x: number, z: number, radius: number, color: number) {
    const slot = this.ringPool.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.36;
    slot.maxRadius = radius;
    slot.mesh.position.set(x, 0.12, z);
    slot.mesh.scale.setScalar(0.2);
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(color);
    mat.opacity = 0.88;
    slot.mesh.visible = true;
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number) {
    let spawned = 0;
    for (const pt of this.particlePool) {
      if (pt.active) continue;
      pt.active = true;
      pt.age = 0;
      pt.delay = 0;
      pt.maxAge = 0.35 + Math.random() * 0.25;
      pt.mesh.position.set(x, y, z);
      pt.mesh.scale.setScalar(1);
      const mat = pt.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = 1;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 5.2;
      pt.vel.set(Math.cos(angle) * spd, 3.0 + Math.random() * 4.5, Math.sin(angle) * spd);
      pt.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private detectLobbyZone(): LobbyZoneId {
    const x = this.commanderPos.x;
    const z = this.commanderPos.z;
    if (Math.hypot(x - 10.5, z - -10.5) < 4.2) return 'nightmare_gacha';
    if (Math.hypot(x - 0, z - -14.5) < 4.5) return 'gacha';
    if (Math.hypot(x - -14.5, z - 0) < 5.5) return 'armory';
    if (Math.hypot(x - 14.5, z - 0) < 4.5) return 'online';
    if (Math.hypot(x - 0, z - 14.5) < 4.5) return 'battle';
    return null;
  }

  private updateCommander(dt: number, elapsed: number) {
    let rightInput =
      (this.keysHeld['KeyD'] || this.keysHeld['ArrowRight'] ? 1 : 0) -
      (this.keysHeld['KeyA'] || this.keysHeld['ArrowLeft'] ? 1 : 0) +
      this.virtualMove.x;
    let forwardInput =
      (this.keysHeld['KeyW'] || this.keysHeld['ArrowUp'] ? 1 : 0) -
      (this.keysHeld['KeyS'] || this.keysHeld['ArrowDown'] ? 1 : 0) -
      this.virtualMove.y;

    const mag = Math.hypot(rightInput, forwardInput);
    if (mag > 1) {
      rightInput /= mag;
      forwardInput /= mag;
    }

    const isMoving = mag > 0.08;
    if (isMoving) {
      this.cameraGlideActive = false;

      // Project movement onto current OrbitControls camera horizontal axes (Zero GC)
      this.camera.getWorldDirection(_v3A);
      _v3A.y = 0;
      if (_v3A.lengthSq() < 1e-6) {
        _v3A.set(0, 0, -1);
      } else {
        _v3A.normalize();
      }
      const fwdX = _v3A.x;
      const fwdZ = _v3A.z;
      const rightX = -fwdZ;
      const rightZ = fwdX;
      const moveX = rightX * rightInput + fwdX * forwardInput;
      const moveZ = rightZ * rightInput + fwdZ * forwardInput;

      const speed = this.screen === 'lobby' ? 10.6 : 8.6;
      this.commanderPos.x += moveX * speed * dt;
      this.commanderPos.z += moveZ * speed * dt;

      if (this.screen === 'lobby') {
        this.commanderPos.x = THREE.MathUtils.clamp(this.commanderPos.x, -23.2, 23.2);
        this.commanderPos.z = THREE.MathUtils.clamp(this.commanderPos.z, -23.2, 23.2);
      } else {
        this.commanderPos.x = THREE.MathUtils.clamp(this.commanderPos.x, -19.2, 19.2);
        this.commanderPos.z = THREE.MathUtils.clamp(this.commanderPos.z, -15.2, 15.2);
      }

      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.commanderYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.commanderYaw += diff * (1 - Math.exp(-15 * dt));

      const strideSpeed = 7 + Math.min(1, mag) * 5;
      this.walkCycle += dt * strideSpeed;
      const swingAmp = 0.3 + Math.min(1, mag) * 0.28;
      const swing = Math.sin(this.walkCycle) * swingAmp;
      this.commander.leftLeg.rotation.x = swing;
      this.commander.rightLeg.rotation.x = -swing;
      this.commander.leftArm.rotation.x = -swing * 0.7;
      this.commander.rightArm.rotation.x = swing * 0.7;
      this.commander.bodyPivot.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.07;

      // Follow camera smoothly in both Lobby and Battle
      const followRate = this.screen === 'lobby' ? 5.8 : 3.5;
      const followFactor = 1 - Math.exp(-followRate * dt);
      const strength = this.screen === 'lobby' ? 0.7 : 0.35;
      const dx = (this.commanderPos.x - this.controls.target.x) * followFactor * strength;
      const dz = (this.commanderPos.z - this.controls.target.z) * followFactor * strength;
      this.controls.target.x += dx;
      this.controls.target.z += dz;
      this.camera.position.x += dx;
      this.camera.position.z += dz;

      this.callbacks.onLocalMove(this.commanderPos.x, this.commanderPos.z, this.commanderYaw);
    } else {
      if (this.cameraGlideActive) {
        const remX = this.commanderPos.x - this.controls.target.x;
        const remZ = this.commanderPos.z - this.controls.target.z;
        const glideFactor = 1 - Math.exp(-8.5 * dt);
        const dx = remX * glideFactor;
        const dz = remZ * glideFactor;
        this.controls.target.x += dx;
        this.controls.target.z += dz;
        this.camera.position.x += dx;
        this.camera.position.z += dz;
        if (Math.hypot(remX, remZ) < 0.06) {
          this.cameraGlideActive = false;
        }
      }

      this.commander.leftLeg.rotation.x = THREE.MathUtils.damp(
        this.commander.leftLeg.rotation.x,
        0,
        10,
        dt,
      );
      this.commander.rightLeg.rotation.x = THREE.MathUtils.damp(
        this.commander.rightLeg.rotation.x,
        0,
        10,
        dt,
      );
      this.commander.leftArm.rotation.x = THREE.MathUtils.damp(
        this.commander.leftArm.rotation.x,
        0,
        10,
        dt,
      );
      this.commander.rightArm.rotation.x = THREE.MathUtils.damp(
        this.commander.rightArm.rotation.x,
        0,
        10,
        dt,
      );
      this.commander.bodyPivot.position.y = Math.sin(elapsed * 2.5) * 0.025;
    }

    this.commander.group.position.copy(this.commanderPos);
    this.commander.group.rotation.y = this.commanderYaw;
    this.commander.auraRing.rotation.z = elapsed * 0.4;

    if (this.screen === 'lobby') {
      const zone = this.detectLobbyZone();
      if (zone !== this.activeLobbyZone) {
        this.activeLobbyZone = zone;
        this.callbacks.onLobbyZoneChange(zone);
      }
    }

    // Update Remote Players smoothly
    for (const vis of this.remotePlayers.values()) {
      const dist = vis.rig.group.position.distanceTo(vis.targetPos);
      vis.rig.group.position.x = THREE.MathUtils.damp(
        vis.rig.group.position.x,
        vis.targetPos.x,
        10,
        dt,
      );
      vis.rig.group.position.z = THREE.MathUtils.damp(
        vis.rig.group.position.z,
        vis.targetPos.z,
        10,
        dt,
      );

      let diff = vis.targetYaw - vis.rig.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      vis.rig.group.rotation.y += diff * (1 - Math.exp(-10 * dt));

      if (dist > 0.08) {
        vis.walkCycle += dt * 10;
        const sw = Math.sin(vis.walkCycle) * 0.5;
        vis.rig.leftLeg.rotation.x = sw;
        vis.rig.rightLeg.rotation.x = -sw;
      } else {
        vis.rig.leftLeg.rotation.x = THREE.MathUtils.damp(vis.rig.leftLeg.rotation.x, 0, 10, dt);
        vis.rig.rightLeg.rotation.x = THREE.MathUtils.damp(vis.rig.rightLeg.rotation.x, 0, 10, dt);
      }
    }

    if (this.skillCooldown > 0) {
      this.skillCooldown = Math.max(0, this.skillCooldown - dt);
    }
    (['meteor_strike', 'time_freeze', 'cash_boost', 'heal_citadel'] as SpellId[]).forEach((sid) => {
      if (this.spellCooldowns[sid] > 0) {
        this.spellCooldowns[sid] = Math.max(0, this.spellCooldowns[sid] - dt);
      }
    });

    if (this.pulseAnimTimer > 0) {
      this.pulseAnimTimer -= dt;
      const p = 1 - Math.max(0, this.pulseAnimTimer) / 0.55;
      this.commander.pulseWaveMesh.scale.setScalar(0.5 + p * 6.2);
      (this.commander.pulseWaveMesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      if (this.pulseAnimTimer <= 0) {
        this.commander.pulseWaveMesh.visible = false;
      }
    }
  }

  private updateEffects(simDt: number, realDt: number) {
    for (const r of this.ringPool) {
      if (!r.active) continue;
      r.age += simDt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - t, 2);
        r.mesh.scale.setScalar(0.2 + ease * r.maxRadius);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;
      }
    }

    for (const pt of this.particlePool) {
      if (!pt.active) continue;
      if (pt.delay > 0) {
        pt.delay -= realDt;
        continue;
      }
      pt.mesh.visible = true;
      pt.age += realDt;
      if (pt.age >= pt.maxAge) {
        pt.active = false;
        pt.mesh.visible = false;
      } else {
        pt.vel.y -= 14 * realDt;
        _v3C.copy(pt.vel).multiplyScalar(realDt);
        pt.mesh.position.add(_v3C);
        pt.mesh.scale.setScalar(1 - pt.age / pt.maxAge);
      }
    }

    for (const b of this.beamPool) {
      if (!b.active) continue;
      if (b.delay > 0) {
        b.delay -= realDt;
        continue;
      }
      b.group.visible = true;
      b.age += realDt;
      const t = b.age / b.maxAge;
      if (t >= 1) {
        b.active = false;
        b.group.visible = false;
      } else {
        const width = b.maxWidth * (t < 0.25 ? t / 0.25 : 1 - (t - 0.25) * 0.45);
        b.group.scale.set(Math.max(0.05, width), 1, Math.max(0.05, width));
        b.group.rotation.y += realDt * 4.5;
        const fade = 1 - t;
        (b.outerMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.72;
        (b.coreMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.95;
      }
    }

    for (const n of this.novaPool) {
      if (!n.active) continue;
      if (n.delay > 0) {
        n.delay -= realDt;
        continue;
      }
      n.group.visible = true;
      n.age += realDt;
      const t = n.age / n.maxAge;
      if (t >= 1) {
        n.active = false;
        n.group.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        n.group.scale.setScalar(0.25 + ease * n.maxRadius);
        const fade = 1 - t;
        (n.outerMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.68;
        (n.coreMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.9;
      }
    }

    for (const s of this.slashPool) {
      if (!s.active) continue;
      if (s.delay > 0) {
        s.delay -= realDt;
        continue;
      }
      s.mesh.visible = true;
      s.age += realDt;
      const t = s.age / s.maxAge;
      if (t >= 1) {
        s.active = false;
        s.mesh.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - t, 2);
        s.mesh.scale.setScalar(0.35 + ease * s.maxRadius);
        s.mesh.rotation.y += s.spinSpeed * realDt;
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.95;
      }
    }

    for (const tc of this.taiChiPool) {
      if (!tc.active) continue;
      tc.age += realDt;
      const t = tc.age / tc.maxAge;
      if (t >= 1) {
        tc.active = false;
        tc.mesh.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        tc.mesh.scale.setScalar(0.35 + ease * tc.maxRadius);
        tc.mesh.rotation.z += realDt * 2.8;
        (tc.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.95;
      }
    }

    for (const dm of this.divineMandalaPool) {
      if (!dm.active) continue;
      dm.age += realDt;
      const t = dm.age / dm.maxAge;
      if (t >= 1) {
        dm.active = false;
        dm.mesh.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        dm.mesh.scale.setScalar(0.4 + ease * dm.maxRadius);
        dm.mesh.rotation.z -= realDt * 2.1;
        (dm.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.98;
      }
    }

    for (const cr of this.cosmicRodPool) {
      if (!cr.active) continue;
      cr.age += realDt;
      const t = cr.age / cr.maxAge;
      if (t >= 1) {
        cr.active = false;
        cr.group.visible = false;
      } else {
        const plungeDuration = 0.38;
        if (cr.age < plungeDuration) {
          const p = cr.age / plungeDuration;
          const plunge = p * p * p;
          cr.rodGroup.position.y = THREE.MathUtils.lerp(32, 6.2, plunge);
          cr.portalMesh.scale.setScalar(0.4 + Math.sin(p * Math.PI * 0.5) * 1.45);
        } else {
          const impactAge = cr.age - plungeDuration;
          const recoilBounce = Math.exp(-impactAge * 6) * Math.sin(impactAge * 32) * 0.45;
          cr.rodGroup.position.y = 6.2 + recoilBounce;
          cr.portalMesh.scale.setScalar(Math.max(0.1, 1.85 * (1 - (t - 0.23))));
        }
        cr.portalMesh.rotation.z += realDt * 3.4;
        cr.rodGroup.rotation.y += realDt * 2.4;

        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        (cr.portalMesh.material as THREE.MeshBasicMaterial).opacity = 0.95 * fade;
        cr.rodGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
            mat.opacity = fade * 0.95;
          }
        });
      }
    }

    for (const ac of this.auspiciousCloudPool) {
      if (!ac.active) continue;
      if (ac.delay > 0) {
        ac.delay -= realDt;
        continue;
      }
      ac.group.visible = true;
      ac.age += realDt;
      const t = ac.age / ac.maxAge;
      if (t >= 1) {
        ac.active = false;
        ac.group.visible = false;
      } else {
        const cloudEase = Math.min(1, t / 0.26);
        ac.cloudGroup.scale.setScalar(0.4 + cloudEase * 0.9);
        const dropProgress = Math.min(1, Math.max(0, (t - 0.14) / 0.28));
        const plunge = dropProgress * dropProgress * dropProgress;
        ac.rodGroup.position.y = THREE.MathUtils.lerp(ac.startY, ac.targetY, plunge);
        ac.rodGroup.rotation.y += realDt * 4.5;
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        for (const cm of ac.cloudMeshes) {
          (cm.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
        }
        for (const rm of ac.rodMeshes) {
          (rm.material as THREE.MeshBasicMaterial).opacity = 0.96 * fade;
        }
      }
    }

    for (const cn of this.cuuNguSealPool) {
      if (!cn.active) continue;
      cn.age += realDt;
      const t = cn.age / cn.maxAge;
      if (t >= 1) {
        cn.active = false;
        cn.group.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        cn.group.scale.setScalar(0.32 + ease * cn.maxRadius);
        cn.discMesh.rotation.z += realDt * 2.4;
        cn.torusRings.forEach((tm, idx) => {
          tm.rotation.z += realDt * (idx % 2 === 0 ? -3.4 : 4.2);
          tm.rotation.y += realDt * (1.8 + idx * 0.7);
        });
        const fade = 1 - t;
        (cn.discMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.98;
        for (const tm of cn.torusRings) {
          (tm.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
        }
      }
    }

    for (const bs of this.beastStrikePool) {
      if (!bs.active) continue;
      if (bs.delay > 0) {
        bs.delay -= realDt;
        continue;
      }
      bs.group.visible = true;
      bs.age += realDt;
      const t = bs.age / bs.maxAge;
      if (t >= 1) {
        bs.active = false;
        bs.group.visible = false;
      } else {
        const p = Math.min(1, t * 1.15);
        const arcHeight = Math.sin(p * Math.PI) * 3.8;
        const swirl = Math.sin(p * Math.PI * 2) * 1.1 * bs.orbitSpin;
        const cx = THREE.MathUtils.lerp(bs.startX, bs.endX, p) + swirl;
        const cy = THREE.MathUtils.lerp(bs.startY, bs.endY, p) + arcHeight;
        const cz = THREE.MathUtils.lerp(bs.startZ, bs.endZ, p);
        bs.group.position.set(cx, cy, cz);
        bs.group.lookAt(bs.endX, bs.endY, bs.endZ);
        bs.haloMesh.rotation.z += realDt * 9;
        bs.group.scale.setScalar(0.75 + Math.sin(p * Math.PI) * 0.7);
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        (bs.coreMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.98;
        (bs.haloMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
        (bs.trailMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.76;
      }
    }

    for (const wd of this.whiteDragonCleavePool) {
      if (!wd.active) continue;
      wd.age += realDt;
      const t = wd.age / wd.maxAge;
      if (t >= 1) {
        wd.active = false;
        wd.group.visible = false;
      } else {
        const easeOut = 1 - Math.pow(1 - t, 3);
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;

        // Expanding White Dragon Ocean Seal
        wd.seaSealMesh.scale.setScalar(0.35 + easeOut * wd.maxRadius * 1.25);
        wd.seaSealMesh.rotation.z -= realDt * 2.6;
        (wd.seaSealMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.96;

        // Sweeping Ocean-Cleaving Silver Crescent Blade
        wd.cleaveArcMesh.scale.setScalar(0.4 + easeOut * wd.maxRadius * 1.35);
        wd.cleaveArcMesh.rotation.z += realDt * 7.5;
        (wd.cleaveArcMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.95;

        // Twin Ocean Wave Walls Parting Left & Right ("Đoạn Hải")
        const midX = (wd.startX + wd.targetX) * 0.5;
        const midZ = (wd.startZ + wd.targetZ) * 0.5;
        const perpX = -Math.cos(wd.dirAngle);
        const perpZ = Math.sin(wd.dirAngle);
        const partDist = 1.4 + easeOut * (wd.maxRadius * 0.72);
        wd.leftWaveWall.position.set(midX + perpX * partDist, 0, midZ + perpZ * partDist);
        wd.rightWaveWall.position.set(midX - perpX * partDist, 0, midZ - perpZ * partDist);
        const wallScaleY = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) * 0.55;
        wd.leftWaveWall.scale.set(1, Math.max(0.1, wallScaleY * 1.3), 1.15);
        wd.rightWaveWall.scale.set(1, Math.max(0.1, wallScaleY * 1.3), 1.15);
        wd.leftWaveWall.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            ((obj as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = fade * 0.75;
          }
        });
        wd.rightWaveWall.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            ((obj as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = fade * 0.75;
          }
        });

        // Soaring 3D White Dragon Arch & Plunge onto Target
        const diveProgress = Math.min(1, t / 0.58);
        const archHeight = Math.sin(diveProgress * Math.PI) * 9.5;
        const curX = THREE.MathUtils.lerp(wd.startX, wd.targetX, diveProgress);
        const curZ = THREE.MathUtils.lerp(wd.startZ, wd.targetZ, diveProgress);
        const curY = 2.0 + archHeight;
        wd.dragonDiveGroup.position.set(curX, curY, curZ);

        const nextP = Math.min(1, diveProgress + 0.06);
        const nextY = 2.0 + Math.sin(nextP * Math.PI) * 9.5;
        const lookX = THREE.MathUtils.lerp(wd.startX, wd.targetX, nextP);
        const lookZ = THREE.MathUtils.lerp(wd.startZ, wd.targetZ, nextP);
        wd.dragonDiveGroup.lookAt(lookX, Math.max(0.8, nextY), lookZ);
        wd.dragonDiveGroup.scale.setScalar(1.0 + Math.sin(diveProgress * Math.PI) * 0.45);

        for (let s = 0; s < wd.dragonSegments.length; s++) {
          const seg = wd.dragonSegments[s];
          seg.position.x = Math.sin(wd.age * 14 - s * 0.8) * 0.42;
          seg.position.y = (s + 1) * 0.16 + Math.cos(wd.age * 12 - s * 0.7) * 0.2;
          (seg.material as THREE.MeshBasicMaterial).opacity = fade * (0.95 - s * 0.06);
        }
        wd.dragonDiveGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
            mat.opacity = Math.min(mat.opacity, fade * 0.98);
          }
        });
      }
    }

    for (const tn of this.tornadoPool) {
      if (!tn.active) continue;
      if (tn.delay > 0) {
        tn.delay -= realDt;
        continue;
      }
      tn.group.visible = true;
      tn.age += realDt;
      const t = tn.age / tn.maxAge;
      if (t >= 1) {
        tn.active = false;
        tn.group.visible = false;
      } else {
        const grow = Math.min(1, t / 0.2);
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        const curRad = tn.maxRadius * (0.45 + 0.55 * grow);
        const curH = tn.maxHeight * (0.3 + 0.7 * grow);
        tn.group.scale.set(curRad, curH, curRad);
        tn.group.rotation.y += realDt * 9.5;
        tn.baseSeal.rotation.z -= realDt * 4.5;
        (tn.coreCone.material as THREE.MeshBasicMaterial).opacity = fade * 0.45;
        (tn.baseSeal.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
        tn.rings.forEach((ring, idx) => {
          ring.rotation.z += realDt * (12 + idx * 3.5);
          ring.position.x = Math.sin(tn.age * 16 + idx * 1.1) * 0.08;
          ring.position.z = Math.cos(tn.age * 16 + idx * 1.1) * 0.08;
          (ring.material as THREE.MeshBasicMaterial).opacity = fade * 0.88;
        });
      }
    }

    for (const sa of this.santaAvatarPool) {
      if (!sa.active) continue;
      sa.age += realDt;
      const t = sa.age / sa.maxAge;
      if (t >= 1) {
        sa.active = false;
        sa.group.visible = false;
      } else {
        // Rapid meteoric descent (0..0.22), heroic ground stance (0.22..0.82), radiant fade-out (0.82..1)
        const fallT = Math.min(1, t / 0.22);
        const easedFall = 1 - Math.pow(1 - fallT, 3);
        const riseT = t > 0.82 ? (t - 0.82) / 0.18 : 0;
        sa.avatarGroup.position.y = (1 - easedFall) * 20 + riseT * 3.5;
        sa.avatarGroup.rotation.y += realDt * (t < 0.22 ? 6.5 : 1.15);
        const scalePulse = (1 - riseT * 0.45) * 1.38 * (1 + Math.sin(sa.age * 10) * 0.04);
        sa.avatarGroup.scale.setScalar(scalePulse);
        for (let rIdx = 0; rIdx < sa.rings.length; rIdx++) {
          sa.rings[rIdx].rotation.z += realDt * (rIdx % 2 === 0 ? 3.8 : -4.6);
        }
        sa.haloMesh.rotation.z -= realDt * 3.4;
        sa.haloMesh.scale.setScalar(0.5 + Math.min(1, t / 0.28) * 1.9);
        (sa.haloMesh.material as THREE.MeshBasicMaterial).opacity =
          t > 0.78 ? ((1 - t) / 0.22) * 0.96 : 0.96;
      }
    }

    for (const sr of this.skyRiftPool) {
      if (!sr.active) continue;
      sr.age += realDt;
      const t = sr.age / sr.maxAge;
      if (t >= 1) {
        sr.active = false;
        sr.group.visible = false;
      } else {
        // Sky rips open cleanly (0..0.14), hellfire pillar plunges (0.12..0.8), crack closes (0.8..1.0)
        const openT = Math.min(1, t / 0.14);
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        const crackLen = (sr.maxRadius * 0.24) * (0.25 + 0.75 * openT);
        const crackWidth = (0.65 + Math.sin(sr.age * 24) * 0.12) * fade;
        sr.outerCrack.scale.set(crackLen, crackWidth, 1);
        sr.innerCrack.scale.set(crackLen * 0.96, crackWidth * 1.15, 1);
        sr.voidCore.scale.set(crackLen, crackWidth * (0.4 + 0.6 * openT), 1);

        const plungeT = t < 0.1 ? 0 : Math.min(1, (t - 0.1) / 0.14);
        const beamScale = (sr.maxRadius * 0.36) * plungeT;
        sr.hellPillar.scale.set(beamScale, plungeT, beamScale);
        sr.hellCore.scale.set(beamScale * 0.9, plungeT, beamScale * 0.9);
        sr.hellPillar.rotation.y += realDt * 4.2;
        sr.hellCore.rotation.y -= realDt * 6.5;

        (sr.outerCrack.material as THREE.MeshBasicMaterial).opacity = fade * 0.98;
        (sr.innerCrack.material as THREE.MeshBasicMaterial).opacity = fade * 0.98;
        (sr.voidCore.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
        (sr.hellPillar.material as THREE.MeshBasicMaterial).opacity = fade * 0.84;
        (sr.hellCore.material as THREE.MeshBasicMaterial).opacity = fade * 0.94;
      }
    }
  }

  private updateBattleSimulation(simDt: number, realDt: number, elapsed: number) {
    for (const r of this.battlePortalRings) {
      r.rotation.z = elapsed * 2.6;
    }
    if (this.battleCoreCrystal) {
      this.battleCoreCrystal.rotation.y = elapsed * 1.4;
      this.battleCoreCrystal.position.y = 2.05 + Math.sin(elapsed * 2.5) * 0.14;
    }
    if (this.selectedRangeGroup.visible) {
      this.selectedRangeTicks.rotation.z = elapsed * 0.45;
    }

    if (this.announcementTimer > 0) {
      this.announcementTimer -= realDt;
      if (this.announcementTimer <= 0) {
        this.announcement = null;
      }
    }
    if (this.skillBannerTimer > 0) {
      this.skillBannerTimer -= realDt;
      if (this.skillBannerTimer <= 0) {
        this.lastSkillBanner = null;
      }
    }
    if (this.cameraShakeTimer > 0) {
      this.cameraShakeTimer = Math.max(0, this.cameraShakeTimer - realDt);
    }

    this.updateEffects(simDt, realDt);

    if (this.status === 'paused' || this.status === 'victory' || this.status === 'gameover') {
      return;
    }

    if (!this.waveActive && this.autoWave && this.wave > 0 && (this.endlessMode || this.wave < this.getActiveTotalWaves())) {
      this.autoWaveCountdown -= simDt;
      if (this.autoWaveCountdown <= 0) {
        this.startNextWave();
      }
    }

    if (this.waveActive && this.spawnQueue.length > 0) {
      this.spawnTimer -= simDt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(next.enemyType);
        if (this.spawnQueue.length > 0) {
          this.spawnTimer = this.spawnQueue[0].waitTime;
        }
      }
    }

    // Active Blizzard 20-second Arctic Storms
    for (let bi = this.activeBlizzards.length - 1; bi >= 0; bi--) {
      const bliz = this.activeBlizzards[bi];
      bliz.remainingSec -= simDt;
      bliz.tickTimer -= simDt;
      bliz.vfxTimer -= realDt;
      if (bliz.vfxTimer <= 0) {
        bliz.vfxTimer = 0.45;
        this.spawnShockRing(bliz.x, bliz.z, bliz.radius * 0.9, 0x38bdf8);
        this.spawnBurst(
          bliz.x + (Math.random() - 0.5) * bliz.radius,
          1.4,
          bliz.z + (Math.random() - 0.5) * bliz.radius,
          0xe0f2fe,
          5,
        );
      }
      if (bliz.tickTimer <= 0) {
        bliz.tickTimer = 0.5;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.rig.group.position.x - bliz.x, e.rig.group.position.z - bliz.z);
          if (d <= bliz.radius + 0.5) {
            this.damageEnemy(e, bliz.damagePerTick, bliz.sourceUnitUid);
            e.vulnerabilityMultiplier = Math.max(e.vulnerabilityMultiplier, 1 + bliz.vulnerabilityBonus);
            e.vulnerabilityTimer = Math.max(e.vulnerabilityTimer, 1.2);
            if (ENEMIES[e.type].isBoss) {
              e.slowAmount = Math.max(e.slowAmount, bliz.bossSlowFactor);
              e.slowTimer = Math.max(e.slowTimer, 1.2);
            } else {
              e.freezeTimer = Math.max(e.freezeTimer, 1.0);
            }
          }
        }
      }
      if (bliz.remainingSec <= 0) {
        this.activeBlizzards.splice(bi, 1);
      }
    }

    const wps = this.mapConfig.waypoints;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy.hp <= 0) {
        this.battleGroup.remove(enemy.rig.group);
        this.enemies.splice(i, 1);
        continue;
      }

      if (enemy.slowTimer > 0) {
        enemy.slowTimer -= simDt;
        if (enemy.slowTimer <= 0) enemy.slowAmount = 0;
      }
      if (enemy.distortionSlowTimer > 0) {
        enemy.distortionSlowTimer = Math.max(0, enemy.distortionSlowTimer - simDt);
        if (enemy.distortionSlowTimer <= 0) {
          enemy.distortionSlowAmount = 0;
        } else {
          enemy.slowAmount = Math.max(enemy.slowAmount, enemy.distortionSlowAmount);
          enemy.slowTimer = Math.max(enemy.slowTimer, enemy.distortionSlowTimer);
        }
      }
      if (enemy.freezeTimer > 0) {
        enemy.freezeTimer = Math.max(0, enemy.freezeTimer - simDt);
        if (enemy.freezeTimer === 0 && enemy.postFreezeSlowTimer > 0) {
          enemy.slowAmount = Math.max(enemy.slowAmount, enemy.postFreezeSlowAmount);
          enemy.slowTimer = Math.max(enemy.slowTimer, enemy.postFreezeSlowTimer);
          enemy.postFreezeSlowTimer = 0;
          enemy.postFreezeSlowAmount = 0;
        }
      }
      if (enemy.vulnerabilityTimer > 0) {
        enemy.vulnerabilityTimer -= simDt;
        if (enemy.vulnerabilityTimer <= 0) enemy.vulnerabilityMultiplier = 1.0;
      }
      if (enemy.bossAbilityBannerTimer > 0) {
        enemy.bossAbilityBannerTimer -= realDt;
        if (enemy.bossAbilityBannerTimer <= 0) enemy.bossAbilityBanner = null;
      }

      // Wave 50 Event Boss Skills (Nightmare Eclipse Overlord / Frost Skull Toilet)
      if (enemy.type === 'frost_skull_boss' || enemy.type === 'nightmare_eclipse_boss') {
        enemy.bossSkillTimer -= simDt;
        if (enemy.bossSkillTimer <= 0) {
          enemy.bossSkillTimer = 11.5;
          enemy.bossSkillToggle = !enemy.bossSkillToggle;
          const bx = enemy.rig.group.position.x;
          const bz = enemy.rig.group.position.z;
          const isNm = enemy.type === 'nightmare_eclipse_boss';
          if (enemy.bossSkillToggle) {
            enemy.bossAbilityBanner = isNm
              ? 'NHẬT THỰC ÁC MỘNG — Làm chậm tốc đánh Unit xung quanh!'
              : 'BĂNG GIÁ VĨNH CỬU — Đóng băng tốc đánh Unit xung quanh!';
            enemy.bossAbilityBannerTimer = 3.5;
            for (const u of this.placedUnits) {
              if (Math.hypot(u.x - bx, u.z - bz) <= 10.5) {
                u.chillTimer = Math.max(u.chillTimer, 4.5);
              }
            }
            this.spawnShockRing(bx, bz, 10.5, 0x38bdf8);
            this.spawnBurst(bx, 2.0, bz, 0xbae6fd, 16);
          } else {
            enemy.bossAbilityBanner = 'BÚA BĂNG NGHIỀN NÁT — Choáng Unit gần Boss!';
            enemy.bossAbilityBannerTimer = 3.5;
            for (const u of this.placedUnits) {
              if (Math.hypot(u.x - bx, u.z - bz) <= 7.5) {
                u.stunTimer = Math.max(u.stunTimer, 2.4);
              }
            }
            this.spawnNova(bx, 1.5, bz, 7.5, 0x0ea5e9, 0xffffff, 0.7, 0);
            this.spawnShockRing(bx, bz, 8.0, 0xf43f5e);
            this.cameraShakeTimer = 0.35;
            this.cameraShakeStrength = 0.3;
          }
          soundEngine.playBossSkill();
        }
      }

      const weatherSlow = this.getWeatherEnemySlow();
      const combinedSlow =
        weatherSlow > 0
          ? Math.min(0.85, Math.max(enemy.slowAmount, weatherSlow) + (enemy.slowAmount > 0 ? weatherSlow * 0.35 : 0))
          : enemy.slowAmount;
      const effSpeed = enemy.freezeTimer > 0 ? 0 : enemy.baseSpeed * (1 - combinedSlow);

      const targetWp = wps[enemy.waypointIndex];
      if (targetWp) {
        const pos = enemy.rig.group.position;
        const dx = targetWp[0] - pos.x;
        const dz = targetWp[1] - pos.z;
        const dist = Math.hypot(dx, dz);
        const step = effSpeed * simDt;

        if (dist <= step) {
          pos.x = targetWp[0];
          pos.z = targetWp[1];
          enemy.distanceTraveled += dist;
          enemy.waypointIndex += 1;
        } else {
          pos.x += (dx / dist) * step;
          pos.z += (dz / dist) * step;
          enemy.distanceTraveled += step;
          enemy.rig.group.rotation.y = Math.atan2(dx, dz);
        }
      }

      if (enemy.waypointIndex >= wps.length) {
        const dmg = Math.round(
          ENEMIES[enemy.type].damageToBase *
            (this.isChristmasMap() ? 1 : getEndlessDamageMultiplier(this.wave)),
        );
        this.baseHp = Math.max(0, this.baseHp - dmg);
        soundEngine.playBaseHit();
        this.battleGroup.remove(enemy.rig.group);
        this.enemies.splice(i, 1);

        if (this.baseHp <= 0) {
          this.status = 'gameover';
          const unbanked = Math.max(0, this.earnedCoins - this.bankedCoins);
          this.bankedCoins = this.earnedCoins;
          const reached = Math.max(0, this.wave - 1);
          this.earnedCandy = this.isChristmasMap()
            ? Math.min(490, reached * NIGHTMARE_PARTIAL_SHARDS_PER_WAVE)
            : 0;
          if (this.isMinecraftMap()) {
            this.earnedGrassBlocks = Math.min(280, reached * MINECRAFT_GRASS_PER_WAVE);
          }
          this.showAnnouncement('TRỤ CHÍNH ĐÃ THẤT THỦ!', 5);
          this.callbacks.onBattleEndReward(unbanked, reached, false, 0);
          this.emitBattleSnapshot(true);
          return;
        }
        continue;
      }

      enemy.bobPhase += simDt * 9;
      const headBaseY = enemy.rig.headBaseY ?? 0.78;
      enemy.rig.headGroup.position.y = headBaseY + Math.sin(enemy.bobPhase) * 0.08;
      enemy.rig.headGroup.rotation.z = Math.sin(enemy.bobPhase * 0.5) * 0.12;
      for (let t = 0; t < enemy.rig.thrusters.length; t++) {
        const th = enemy.rig.thrusters[t];
        th.scale.y = 0.85 + Math.sin(elapsed * 24 + enemy.id + t * 0.9) * 0.25;
      }
      if (enemy.rig.orbitRings) {
        for (let r = 0; r < enemy.rig.orbitRings.length; r++) {
          const ring = enemy.rig.orbitRings[r];
          ring.rotation.z += simDt * (r % 2 === 0 ? 1.85 : -1.4);
        }
      }
      if (enemy.rig.secondaryHeads) {
        for (let h = 0; h < enemy.rig.secondaryHeads.length; h++) {
          const mini = enemy.rig.secondaryHeads[h];
          const phase = enemy.bobPhase + (h === 0 ? 1.6 : 3.2);
          mini.position.y = 0.15 + Math.sin(phase) * 0.07;
          mini.rotation.z = Math.sin(phase * 0.5) * 0.16;
        }
      }
      if (enemy.rig.floatParts) {
        for (let f = 0; f < enemy.rig.floatParts.length; f++) {
          const fp = enemy.rig.floatParts[f];
          fp.obj.position.y = fp.baseY + Math.sin(elapsed * fp.speed + fp.phase + enemy.id) * fp.amp;
          if (fp.spinY) {
            fp.obj.rotation.y += simDt * fp.spinY;
          }
        }
      }
      if (enemy.rig.auraDisc) {
        enemy.rig.auraDisc.rotation.z += simDt * 0.85;
      }
      if (enemy.rig.weaponPivot) {
        enemy.rig.weaponPivot.rotation.x = Math.sin(elapsed * 2.2 + enemy.id) * 0.18;
      }

      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      enemy.rig.hpBarFill.scale.x = Math.max(0.001, ratio * Math.min(1.9, ENEMIES[enemy.type].scale));
      enemy.rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
      enemy.rig.hpBarGroup.rotateY(-enemy.rig.group.rotation.y);

      // Squash-stretch hit pulse (shared materials stay intact!)
      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer -= realDt;
        const pulse = enemy.hitFlashTimer > 0 ? 1.12 : 1.0;
        enemy.rig.group.scale.set(pulse, 2 - pulse, pulse);
      } else {
        enemy.rig.group.scale.set(1, 1, 1);
      }
    }

    if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.waveActive = false;
      const waveCfg = this.isMinecraftMap()
        ? generateMinecraftWaveConfig(this.wave)
        : this.isNightmareMap()
          ? generateNightmareWaveConfig(this.wave)
          : this.isChristmasMap()
            ? generateChristmasWaveConfig(this.wave)
            : generateEndlessWaveConfig(this.wave);
      this.cash += waveCfg.clearCashBonus;
      const boostedWaveCoins = Math.round(waveCfg.clearCoinBonus * this.getWeatherCoinMult());
      this.earnedCoins += boostedWaveCoins;
      if (this.isMinecraftMap()) {
        this.earnedGrassBlocks += MINECRAFT_GRASS_PER_WAVE;
      }
      const incrementalCoins = Math.max(0, this.earnedCoins - this.bankedCoins);
      this.bankedCoins = this.earnedCoins;
      soundEngine.playUpgrade();

      this.callbacks.onWaveCleared?.(this.wave, incrementalCoins, this.endlessMode);

      if (!this.endlessMode && this.wave >= this.getActiveTotalWaves()) {
        this.status = 'victory';
        this.earnedGems = this.mapConfig.winGemsReward;
        this.earnedCandy = this.isChristmasMap() ? NIGHTMARE_WIN_SHARDS : 0;
        if (this.isMinecraftMap()) {
          this.earnedGrassBlocks += MINECRAFT_WIN_GRASS_BLOCKS;
        }
        this.showAnnouncement(
          this.isMinecraftMap()
            ? `CHIẾN THẮNG MINECRAFT OVERWORLD! NHẬN +${this.earnedGrassBlocks} GRASS BLOCK!`
            : this.isChristmasMap()
              ? `ĐÁNH BẠI NIGHTMARE ECLIPSE OVERLORD WAVE 50! NHẬN +${NIGHTMARE_WIN_SHARDS} MẢNH ÁC MỘNG & +${this.earnedGems} GEMS!`
              : this.earnedGems > 0
                ? `CHIẾN THẮNG TỬ ĐỊA! NHẬN +${this.earnedGems} GEMS!`
                : 'CHIẾN THẮNG! ĐÃ ĐÁNH BẠI TOÀN BỘ SKIBIDI!',
          6,
        );
        this.callbacks.onBattleEndReward(0, this.wave, true, this.earnedGems);
        if (this.isMinecraftMap()) {
          this.startMcRiftCutscene();
        }
        this.emitBattleSnapshot(true);
        return;
      } else {
        const milestone = this.endlessMode ? getEndlessMilestoneForWave(this.wave) : null;
        if (milestone) {
          this.earnedGems += milestone.gems;
          this.showAnnouncement(
            `${milestone.label}! +${milestone.coins} Xu · +${milestone.gems} Gems!`,
            3.5,
          );
        } else {
          this.showAnnouncement(
            `Hoàn thành Wave ${this.wave}! +$${waveCfg.clearCashBonus} · +${waveCfg.clearCoinBonus} Xu`,
            2.6,
          );
        }
        if (this.autoWave) {
          this.autoWaveCountdown = 2.0;
        }
      }
    }

    // Recompute non-stacking DJ Tv Man & Glitch Converter ally auras across placed units
    for (const u of this.placedUnits) {
      u.djDmgBoostPct = 0;
      u.djCdReductionPct = 0;
      u.glitchDmgBoostPct = 0;
      u.glitchCdReductionPct = 0;
    }
    for (const booster of this.placedUnits) {
      if (booster.unitId !== 'dj_tv_man' || booster.stunTimer > 0) continue;
      const bStats = getUnitStatsAtLevel(booster.unitId, booster.level, booster.maxLevelCap);
      const bBuff = getDjTvManBuffAtLevel(booster.level);
      for (const ally of this.placedUnits) {
        if (ally.uid === booster.uid || UNITS[ally.unitId].isBooster) continue;
        if (Math.hypot(ally.x - booster.x, ally.z - booster.z) <= bStats.range) {
          ally.djDmgBoostPct = Math.max(ally.djDmgBoostPct, bBuff.damageBoostPct);
          ally.djCdReductionPct = Math.max(ally.djCdReductionPct, bBuff.cdReductionPct);
        }
      }
    }
    for (const converter of this.placedUnits) {
      if (converter.unitId !== 'glitch_converter' || converter.stunTimer > 0) continue;
      const cDef = UNITS[converter.unitId];
      const cStats = getUnitStatsAtLevel(converter.unitId, converter.level, converter.maxLevelCap);
      const dmgBoost = cDef.auraDamageBoostPct ?? 50;
      const cdRed = cDef.auraCdReductionPct ?? 25;
      for (const ally of this.placedUnits) {
        if (ally.uid === converter.uid) continue;
        if (Math.hypot(ally.x - converter.x, ally.z - converter.z) <= cStats.range) {
          ally.glitchDmgBoostPct = Math.max(ally.glitchDmgBoostPct, dmgBoost);
          ally.glitchCdReductionPct = Math.max(ally.glitchCdReductionPct, cdRed);
        }
      }
    }

    for (const unit of this.placedUnits) {
      if (unit.spawnAnim > 0) {
        unit.spawnAnim = Math.max(0, unit.spawnAnim - realDt * 4.5);
        const s = 1 + Math.sin(unit.spawnAnim * Math.PI) * 0.22;
        unit.rig.group.scale.set(s, 2 - s, s);
      } else {
        unit.rig.group.scale.set(1, 1, 1);
      }

      if (unit.recoil > 0) {
        unit.recoil = Math.max(0, unit.recoil - realDt * 6);
        unit.rig.weaponPivot.position.z = 0.05 - unit.recoil * 0.16;
      }

      for (const pip of unit.rig.starPips) {
        if (pip.visible) pip.rotation.y = elapsed * 2.2;
      }
      if (unit.unitId === 'so_hien_vien') {
        unit.rig.auraBase.rotation.z = elapsed * 0.75;
      } else if (unit.unitId === 'truong_sinh_dieu_de') {
        unit.rig.auraBase.rotation.z = -elapsed * 0.95;
      } else if (unit.unitId === 'dj_tv_man') {
        unit.rig.auraBase.rotation.z = elapsed * 1.4;
        if (unit.rig.djHead) {
          unit.rig.djHead.rotation.z = Math.sin(elapsed * 4.2) * 0.05;
          unit.rig.djHead.rotation.x = Math.sin(elapsed * 8.4) * 0.035;
        }
        if (unit.rig.djSpeakers) {
          for (let s = 0; s < unit.rig.djSpeakers.length; s++) {
            const spk = unit.rig.djSpeakers[s];
            const baseY = (spk.userData.baseY as number) ?? 1.25;
            spk.position.y = baseY + Math.sin(elapsed * 3.0 + s * Math.PI * 0.65) * 0.08;
            const beatScale = 1 + Math.sin(elapsed * 8.0 + s * Math.PI) * 0.04;
            spk.scale.setScalar(beatScale);
          }
        }
      } else if (unit.unitId === 'long_dieu_thien') {
        unit.rig.auraBase.rotation.z = elapsed * 1.15;
        if (unit.rig.whiteDragonSegments) {
          for (let s = 0; s < unit.rig.whiteDragonSegments.length; s++) {
            const seg = unit.rig.whiteDragonSegments[s];
            const bx = (seg.userData.baseX as number) ?? seg.position.x;
            const by = (seg.userData.baseY as number) ?? seg.position.y;
            const bz = (seg.userData.baseZ as number) ?? seg.position.z;
            seg.position.x = bx + Math.sin(elapsed * 2.6 - s * 0.55) * (s === 0 ? 0.05 : 0.08);
            seg.position.y = by + Math.cos(elapsed * 3.1 - s * 0.6) * (s === 0 ? 0.09 : 0.06);
            seg.position.z = bz + Math.sin(elapsed * 2.2 - s * 0.45) * 0.04;
            if (s === 0) {
              seg.rotation.y = Math.sin(elapsed * 1.7) * 0.16;
              seg.rotation.x = Math.sin(elapsed * 2.4) * 0.08;
            }
          }
        }
        if (unit.rig.whiteDragonPearl) {
          unit.rig.whiteDragonPearl.position.x = -0.36 + Math.cos(elapsed * 2.8) * 0.12;
          unit.rig.whiteDragonPearl.position.y = 2.02 + Math.sin(elapsed * 3.4) * 0.11;
          unit.rig.whiteDragonPearl.rotation.y = elapsed * 2.5;
        }
      } else if (unit.unitId === 'so_tan') {
        unit.rig.auraBase.rotation.z = elapsed * (unit.form2Active ? 2.4 : 1.2);
        if (unit.form2Active && unit.rig.wingLeft && unit.rig.wingRight) {
          const flap = Math.sin(elapsed * 4.4);
          unit.rig.wingLeft.rotation.y = flap * 0.24 - 0.14;
          unit.rig.wingLeft.rotation.z = flap * 0.09;
          unit.rig.wingRight.rotation.y = -flap * 0.24 + 0.14;
          unit.rig.wingRight.rotation.z = -flap * 0.09;
          if (unit.rig.sacredBeasts) {
            const baseHeights = [2.08, 0.94, 2.08, 0.94];
            for (let b = 0; b < unit.rig.sacredBeasts.length; b++) {
              const beast = unit.rig.sacredBeasts[b];
              beast.position.y = baseHeights[b] + Math.sin(elapsed * 3.1 + b * 1.55) * 0.14;
              beast.rotation.y = Math.sin(elapsed * 1.8 + b) * 0.24;
            }
          }
        }
      } else if (unit.unitId === 'titan_fanman') {
        unit.rig.auraBase.rotation.z = elapsed * 1.8;
        const spinBoost = 1 + unit.recoil * 1.9;
        if (unit.rig.fanRotors) {
          for (let r = 0; r < unit.rig.fanRotors.length; r++) {
            unit.rig.fanRotors[r].rotation.z += realDt * (14 + r * 3) * spinBoost;
          }
        }
        if (unit.rig.fanCore) {
          const corePulse = 1 + Math.sin(elapsed * 6.5) * 0.08 + unit.recoil * 0.22;
          unit.rig.fanCore.scale.setScalar(corePulse);
        }
        if (unit.rig.fanJetFlames) {
          for (let f = 0; f < unit.rig.fanJetFlames.length; f++) {
            unit.rig.fanJetFlames[f].scale.set(
              1,
              0.8 + Math.sin(elapsed * 28 + f * 1.7) * 0.28 + unit.recoil * 0.35,
              1,
            );
          }
        }
      } else if (unit.unitId === 'glitch_converter') {
        unit.rig.auraBase.rotation.z = elapsed * 1.95;
        if (unit.coneVfxCooldown > 0) {
          unit.coneVfxCooldown = Math.max(0, unit.coneVfxCooldown - realDt);
        }
        const spinBoost = 1 + unit.recoil * 1.6;
        if (unit.rig.glitchRings) {
          for (let r = 0; r < unit.rig.glitchRings.length; r++) {
            const ring = unit.rig.glitchRings[r];
            ring.rotation.z += realDt * (r % 2 === 0 ? 4.2 : -5.4) * spinBoost;
            ring.rotation.y += realDt * (r % 2 === 0 ? 2.1 : -2.6);
          }
        }
        if (unit.rig.glitchCore) {
          unit.rig.glitchCore.rotation.y += realDt * 4.5;
          unit.rig.glitchCore.rotation.x += realDt * 3.1;
          unit.rig.glitchCore.scale.setScalar(1 + Math.sin(elapsed * 8.5) * 0.1 + unit.recoil * 0.2);
        }
        if (unit.rig.glitchOrbitShards) {
          for (let s = 0; s < unit.rig.glitchOrbitShards.length; s++) {
            const shard = unit.rig.glitchOrbitShards[s];
            shard.rotation.x += realDt * (3.0 + s * 0.6);
            shard.rotation.y += realDt * (4.0 + s * 0.5);
            const by = shard.userData?.baseY as number | undefined;
            if (by !== undefined) {
              shard.position.y = by + Math.sin(elapsed * 4.5 + s * 1.3) * 0.09;
            }
          }
        }
        if (unit.rig.glitchWings) {
          for (let w = 0; w < unit.rig.glitchWings.length; w++) {
            const side = w === 0 ? -1 : 1;
            unit.rig.glitchWings[w].rotation.z =
              -side * (0.34 + Math.sin(elapsed * 3.6) * 0.05 + unit.recoil * 0.14);
          }
        }
      } else if (unit.unitId === 'santa_tv_man_error') {
        unit.rig.auraBase.rotation.z = elapsed * 2.15;
        const spinBoost = 1 + unit.recoil * 1.8;
        if (unit.rig.santaErrorRings) {
          for (let r = 0; r < unit.rig.santaErrorRings.length; r++) {
            const ring = unit.rig.santaErrorRings[r];
            ring.rotation.z += realDt * (r % 2 === 0 ? 3.2 : -4.4) * spinBoost;
            if (r > 0) {
              ring.rotation.y += realDt * (r % 2 === 0 ? 1.5 : -2.1);
            }
          }
        }
        if (unit.rig.santaErrorCore) {
          unit.rig.santaErrorCore.rotation.y += realDt * 4.2;
          unit.rig.santaErrorCore.scale.setScalar(
            0.95 + Math.sin(elapsed * 8.0) * 0.11 + unit.recoil * 0.28,
          );
        }
        if (unit.rig.santaErrorBell) {
          unit.rig.santaErrorBell.rotation.z =
            Math.sin(elapsed * 4.8) * 0.12 + unit.recoil * Math.sin(elapsed * 26) * 0.38;
        }
        if (unit.rig.santaErrorShards) {
          for (let s = 0; s < unit.rig.santaErrorShards.length; s++) {
            const shard = unit.rig.santaErrorShards[s];
            shard.rotation.x += realDt * (2.6 + s * 0.55);
            shard.rotation.y += realDt * (3.5 + s * 0.45);
            const by = shard.userData?.baseY as number | undefined;
            if (by !== undefined) {
              shard.position.y = by + Math.sin(elapsed * 4.2 + s * 1.4) * 0.11;
            }
          }
        }
        if (unit.rig.santaErrorHead) {
          unit.rig.santaErrorHead.rotation.z =
            Math.sin(elapsed * 3.1) * 0.045 +
            (unit.recoil > 0.4 ? Math.sin(elapsed * 44) * 0.065 : 0);
        }
      }

      if (unit.stunTimer > 0) unit.stunTimer = Math.max(0, unit.stunTimer - simDt);
      if (unit.chillTimer > 0) unit.chillTimer = Math.max(0, unit.chillTimer - simDt);
      if (unit.hasteTimer > 0) {
        unit.hasteTimer -= simDt;
        if (unit.hasteTimer <= 0) unit.hasteFactor = 1.0;
      }

      const distCmd = Math.hypot(unit.x - this.commanderPos.x, unit.z - this.commanderPos.z);
      unit.buffed = distCmd <= 4.5;

      const uDef = UNITS[unit.unitId];
      const stats = getUnitStatsAtLevel(unit.unitId, unit.level, unit.maxLevelCap);
      const chillMult = unit.chillTimer > 0 ? 0.55 : 1.0;
      const hasteMult = unit.hasteTimer > 0 ? unit.hasteFactor : 1.0;
      const totalCdRedPct = Math.min(
        70,
        (unit.djCdReductionPct || 0) + (unit.glitchCdReductionPct || 0),
      );
      const djCdMult =
        totalCdRedPct > 0 ? 1 / Math.max(0.1, 1 - totalCdRedPct / 100) : 1.0;
      const djDmgMult = 1 + ((unit.djDmgBoostPct || 0) + (unit.glitchDmgBoostPct || 0)) / 100;
      const hasCustomCd = unit.customCooldownSec !== null && unit.customCooldownSec > 0;
      const weatherCdMult = this.getWeatherBattleCdMult();
      const weatherDmgMult = this.getWeatherBattleDmgMult();
      const effectiveRate = hasCustomCd
        ? (1 / unit.customCooldownSec!) * (unit.buffed ? 1.15 : 1.0) * chillMult * hasteMult * djCdMult * weatherCdMult
        : stats.fireRate * (unit.buffed ? 1.15 : 1.0) * chillMult * hasteMult * djCdMult * weatherCdMult;

      // Farm unit passive cash generation during active wave
      if (uDef.isFarm && this.waveActive && unit.stunTimer <= 0) {
        unit.farmTimer -= simDt * hasteMult * weatherCdMult;
        if (unit.farmTimer <= 0) {
          unit.farmTimer = 6.5;
          const farmCash = 40 + (unit.level - 1) * 30;
          this.cash += farmCash;
          this.spawnBurst(unit.x, 1.5, unit.z, 0xfacc15, 6);
        }
      }

      // Spawner unit allied clockwork lane strike
      if (uDef.isSpawner && this.waveActive && unit.stunTimer <= 0) {
        unit.spawnerTimer -= simDt * hasteMult * djCdMult * weatherCdMult;
        if (unit.spawnerTimer <= 0 && this.enemies.length > 0) {
          unit.spawnerTimer = 7.5;
          const lead = this.enemies[0];
          const lx = lead.rig.group.position.x;
          const lz = lead.rig.group.position.z;
          this.spawnShockRing(lx, lz, 4.2, 0xfacc15);
          this.spawnBurst(lx, 1.0, lz, 0x38bdf8, 10);
          for (const e of this.enemies) {
            if (Math.hypot(e.rig.group.position.x - lx, e.rig.group.position.z - lz) <= 4.4) {
              this.damageEnemy(e, stats.damage * 1.35 * djDmgMult * weatherDmgMult, unit.uid);
              e.slowAmount = Math.max(e.slowAmount, 0.35);
              e.slowTimer = Math.max(e.slowTimer, 2.5);
            }
          }
        }
      }

      if (unit.cooldown > 0) {
        unit.cooldown -= simDt;
      }
      if (unit.skillCooldown > 0) {
        unit.skillCooldown = Math.max(0, unit.skillCooldown - simDt);
      }
      if (unit.autoSkillStagger > 0) {
        unit.autoSkillStagger = Math.max(0, unit.autoSkillStagger - simDt);
      }
      for (let si = 0; si < unit.skillCooldowns.length; si++) {
        if (unit.skillCooldowns[si] > 0) {
          unit.skillCooldowns[si] = Math.max(0, unit.skillCooldowns[si] - simDt);
        }
      }
      unit.skillCooldown = unit.skillCooldowns[0] ?? unit.skillCooldown;

      if (unit.stunTimer > 0) continue;

      let bestTarget: EnemyEntity | null = null;
      let bestScore = -Infinity;
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        const d = Math.hypot(
          enemy.rig.group.position.x - unit.x,
          enemy.rig.group.position.z - unit.z,
        );
        if (d <= stats.range) {
          let score = 0;
          if (unit.targetMode === 'first') score = enemy.distanceTraveled;
          else if (unit.targetMode === 'strongest') score = enemy.hp;
          else score = -d;

          if (score > bestScore) {
            bestScore = score;
            bestTarget = enemy;
          }
        }
      }

      if (bestTarget) {
        const dx = bestTarget.rig.group.position.x - unit.x;
        const dz = bestTarget.rig.group.position.z - unit.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - unit.rig.headTurret.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        unit.rig.headTurret.rotation.y += diff * (1 - Math.exp(-16 * simDt));

        if (
          this.autoSkill &&
          unit.autoSkillStagger <= 0 &&
          unit.ownerId === this.localPlayerId
        ) {
          const allSkills = getUnitAllSkills(unit.unitId);
          let chosenIdx = -1;
          for (let offset = 0; offset < allSkills.length; offset++) {
            const idx = (unit.autoSkillCycleIdx + offset) % allSkills.length;
            const v = allSkills[idx];
            if (v.requiresForm2 && !unit.form2Active) continue;
            if ((unit.skillCooldowns[idx] ?? 0) <= 0) {
              chosenIdx = idx;
              break;
            }
          }
          if (chosenIdx !== -1) {
            unit.autoSkillCycleIdx = (chosenIdx + 1) % allSkills.length;
            this.castUnitSkill(
              unit,
              bestTarget.rig.group.position.x,
              bestTarget.rig.group.position.z,
              false,
              chosenIdx,
            );
          }
        }

        if (!uDef.isBooster && unit.cooldown <= 0) {
          const cdStep = 1 / Math.max(0.001, effectiveRate);
          if (uDef.isConeAoe) {
            const excess = Math.max(0, -unit.cooldown);
            const ticks = Math.max(1, Math.min(20, 1 + Math.floor(excess / cdStep)));
            unit.cooldown = cdStep - (excess % cdStep);
            this.fireConeAttack(unit, bestTarget, stats, ticks);
          } else {
            this.fireProjectile(unit, bestTarget, stats);
            unit.cooldown = cdStep;
          }
        }
      } else if (
        uDef.isBooster &&
        this.waveActive &&
        this.autoSkill &&
        unit.autoSkillStagger <= 0 &&
        unit.ownerId === this.localPlayerId &&
        (unit.skillCooldowns[0] ?? 0) <= 0
      ) {
        this.castUnitSkill(unit, unit.x, unit.z, false, 0);
      }
    }

    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      const target = this.enemies.find((e) => e.id === proj.targetEnemyId);
      if (target && target.hp > 0) {
        proj.lastTargetPos.copy(target.rig.group.position);
        proj.lastTargetPos.y += 0.7;
      }

      _v3B.subVectors(proj.lastTargetPos, proj.pos);
      const dist = _v3B.length();
      const step = proj.speed * simDt;

      if (dist <= step + 0.25) {
        if (proj.aoeRadius > 0) {
          const color = (proj.mesh.material as THREE.MeshBasicMaterial).color.getHex();
          this.spawnShockRing(proj.lastTargetPos.x, proj.lastTargetPos.z, proj.aoeRadius, color);
          for (const e of this.enemies) {
            const ed = Math.hypot(
              e.rig.group.position.x - proj.lastTargetPos.x,
              e.rig.group.position.z - proj.lastTargetPos.z,
            );
            if (ed <= proj.aoeRadius) {
              this.damageEnemy(e, proj.damage, proj.sourceUnitUid);
              if (proj.slowFactor > 0) {
                e.slowAmount = Math.max(e.slowAmount, proj.slowFactor);
                e.slowTimer = Math.max(e.slowTimer, proj.slowDuration);
              }
            }
          }
        } else if (target && target.hp > 0) {
          this.damageEnemy(target, proj.damage, proj.sourceUnitUid);
          if (proj.slowFactor > 0) {
            target.slowAmount = Math.max(target.slowAmount, proj.slowFactor);
            target.slowTimer = Math.max(target.slowTimer, proj.slowDuration);
          }
        }
        proj.active = false;
        proj.mesh.visible = false;
      } else {
        _v3B.normalize().multiplyScalar(step);
        proj.pos.add(_v3B);
        proj.mesh.position.copy(proj.pos);
      }
    }
  }

  private buildSelectedUnitSnapshot(): PlacedUnitInfo | null {
    if (!this.selectedUnitUid) return null;
    const unit = this.placedUnits.find((u) => u.uid === this.selectedUnitUid);
    if (!unit) return null;

    const def = UNITS[unit.unitId];
    const maxLv = Math.max(unit.maxLevelCap, getUnitMaxLevel(unit.unitId));
    const stats = getUnitStatsAtLevel(unit.unitId, unit.level, maxLv);
    const nextStats =
      unit.level < maxLv ? getUnitStatsAtLevel(unit.unitId, unit.level + 1, maxLv) : null;
    const isCustom = unit.customCooldownSec !== null && unit.customCooldownSec > 0;
    const totalCdRedPct = Math.min(
      70,
      (unit.djCdReductionPct || 0) + (unit.glitchCdReductionPct || 0),
    );
    const djCdMult =
      totalCdRedPct > 0 ? 1 / Math.max(0.1, 1 - totalCdRedPct / 100) : 1.0;
    const djCdScale = Math.max(0.4, 1 - totalCdRedPct / 100);
    const djDmgMult = 1 + ((unit.djDmgBoostPct || 0) + (unit.glitchDmgBoostPct || 0)) / 100;
    const weatherCdMult = this.getWeatherBattleCdMult();
    const weatherDmgMult = this.getWeatherBattleDmgMult();
    const effRate = isCustom
      ? (1 / unit.customCooldownSec!) * (unit.buffed ? 1.15 : 1) * djCdMult * weatherCdMult
      : stats.fireRate * (unit.buffed ? 1.15 : 1) * djCdMult * weatherCdMult;
    const effCooldown = Number((1 / Math.max(0.001, effRate)).toFixed(2));

    const skill = UNIT_SKILLS[unit.unitId];
    const form2Mult = unit.form2Active ? SO_TAN_FORM2_MULTIPLIER : 1;
    const rawSkillDmg = getUnitSkillDamageAtLevel(unit.unitId, unit.level, maxLv);
    const buffedSkillDmg = (unit.buffed ? rawSkillDmg * 1.15 : rawSkillDmg) * djDmgMult * form2Mult * weatherDmgMult;
    const skillCap = Math.max(50_000_000, skill.maxLevelDamage) * djDmgMult * form2Mult * weatherDmgMult;
    const skillDamage = unit.level <= maxLv ? Math.min(skillCap, buffedSkillDmg) : buffedSkillDmg;
    const nextSkillDamage =
      unit.level < maxLv
        ? getUnitSkillDamageAtLevel(unit.unitId, unit.level + 1, maxLv) * djDmgMult * form2Mult * weatherDmgMult
        : null;
    const skillBonusCash = skill.bonusCash
      ? Math.round(skill.bonusCash * (1 + (unit.level - 1) * 0.25))
      : 0;

    const allSkills = getUnitAllSkills(unit.unitId);
    const skillSlots =
      allSkills.length > 1
        ? allSkills.map((v, idx) => {
            const rawSlot =
              v.fixedDamage !== undefined
                ? v.fixedDamage
                : (() => {
                    const scaledSlot =
                      getUnitSkillDamageAtLevel(unit.unitId, unit.level, maxLv) * v.damageScale;
                    return Math.abs(scaledSlot) < 1e15 ? Math.round(scaledSlot) : scaledSlot;
                  })();
            const buffedSlot = (unit.buffed ? rawSlot * 1.15 : rawSlot) * djDmgMult * form2Mult * weatherDmgMult;
            const rawCapSlot =
              v.fixedDamage !== undefined
                ? v.fixedDamage
                : Math.max(50_000_000, skill.maxLevelDamage) * v.damageScale;
            const roundedCapSlot =
              Math.abs(rawCapSlot) < 1e15 ? Math.round(rawCapSlot) : rawCapSlot;
            const capSlot = roundedCapSlot * djDmgMult * form2Mult * weatherDmgMult;
            const slotDmg = unit.level <= maxLv ? Math.min(capSlot, buffedSlot) : buffedSlot;
            return {
              index: idx,
              id: v.id,
              name: v.name,
              description: v.description,
              damage: slotDmg,
              cooldown: Number((unit.skillCooldowns[idx] ?? 0).toFixed(1)),
              maxCooldown: Number(((v.cooldownSec * djCdScale) / weatherCdMult).toFixed(1)),
              aoeRadius: v.aoeRadius,
              requiresForm2: Boolean(v.requiresForm2),
              unlocked: !v.requiresForm2 || unit.form2Active,
              accentHex: v.accentHex,
            };
          })
        : undefined;

    const djAura = unit.unitId === 'dj_tv_man' ? getDjTvManBuffAtLevel(unit.level) : null;

    return {
      uid: unit.uid,
      unitId: unit.unitId,
      ownerId: unit.ownerId,
      ownerName: unit.ownerName,
      level: unit.level,
      maxLevel: maxLv,
      damage: stats.damage * form2Mult * djDmgMult * weatherDmgMult,
      range: stats.range,
      fireRate: Number(effRate.toFixed(2)),
      attackCooldownSec: effCooldown,
      isCustomAttackSpeed: isCustom,
      aoeRadius: stats.aoeRadius,
      slowFactor: stats.slowFactor,
      nextDamage: nextStats ? nextStats.damage * form2Mult * djDmgMult * weatherDmgMult : null,
      nextRange: nextStats ? nextStats.range : null,
      nextFireRate: nextStats ? Number((nextStats.fireRate * djCdMult * weatherCdMult).toFixed(2)) : null,
      upgradeCost: stats.upgradeCost,
      sellValue: this.getUnitSellValue(unit),
      totalDamageDealt: Math.round(unit.totalDamageDealt),
      kills: unit.kills,
      targetMode: unit.targetMode,
      buffedByCommander: unit.buffed,
      isBooster: Boolean(def.isBooster),
      djDmgBoostPct: unit.djDmgBoostPct,
      djCdReductionPct: unit.djCdReductionPct,
      djAuraDamageBoostPct: djAura ? djAura.damageBoostPct : undefined,
      djAuraCooldownReductionPct: djAura ? djAura.cdReductionPct : undefined,
      glitchDmgBoostPct: unit.glitchDmgBoostPct,
      glitchCdReductionPct: unit.glitchCdReductionPct,
      glitchAuraDamageBoostPct: def.auraDamageBoostPct,
      glitchAuraCooldownReductionPct: def.auraCdReductionPct,
      skillName: skill.name,
      skillDescription: skill.description,
      skillDamage,
      nextSkillDamage,
      skillCooldown: Number((unit.skillCooldowns[0] ?? unit.skillCooldown).toFixed(1)),
      skillMaxCooldown: Number((skill.cooldownSec * djCdScale).toFixed(1)),
      skillAoeRadius: skill.aoeRadius,
      skillBonusCash,
      skillAccentHex: skill.accentHex,
      form2Active: unit.form2Active,
      form2KillsRequired:
        unit.unitId === 'so_tan' ? SO_TAN_FORM2_KILLS_REQUIRED : undefined,
      form2DamageBonusPct:
        unit.unitId === 'so_tan' ? SO_TAN_FORM2_BONUS_PCT : undefined,
      skillSlots,
    };
  }

  private emitBattleSnapshot(force = false) {
    if (this.screen !== 'playing') return;
    const now = performance.now();
    if (!force && now - this.lastSnapshotEmit < 150) return;
    this.lastSnapshotEmit = now;

    const bossEnemy =
      this.enemies.find((e) => e.hp > 0 && ENEMIES[e.type].isBoss) || null;
    const activeBoss = bossEnemy
      ? {
          name: bossEnemy.customName || ENEMIES[bossEnemy.type].name,
          hp: Math.max(0, Math.round(bossEnemy.hp)),
          maxHp: bossEnemy.maxHp,
          abilityBanner: bossEnemy.bossAbilityBanner,
          slowedPct: Math.round((bossEnemy.freezeTimer > 0 ? 1 : bossEnemy.slowAmount) * 100),
          vulnerablePct:
            bossEnemy.vulnerabilityTimer > 0
              ? Math.round((bossEnemy.vulnerabilityMultiplier - 1) * 100)
              : 0,
        }
      : null;

    this.callbacks.onBattleSnapshot({
      status: this.status,
      cash: this.cash,
      baseHp: this.baseHp,
      maxBaseHp: this.maxBaseHp,
      wave: this.wave,
      totalWaves: this.getActiveTotalWaves(),
      endlessMode: this.endlessMode,
      christmasMode: this.isChristmasMap(),
      waveActive: this.waveActive,
      enemiesRemaining: this.enemies.length + this.spawnQueue.length,
      earnedCoins: this.earnedCoins,
      earnedGems: this.earnedGems,
      earnedCandy: this.earnedCandy,
      earnedGrassBlocks: this.earnedGrassBlocks,
      kills: this.kills,
      speedMultiplier: this.speedMultiplier,
      autoWave: this.autoWave,
      autoSkill: this.autoSkill,
      placingUnitId: this.placingUnitId,
      selectedUnit: this.buildSelectedUnitSnapshot(),
      skillCooldown: Number(this.skillCooldown.toFixed(1)),
      skillMaxCooldown: this.skillMaxCooldown,
      spellCooldowns: {
        meteor_strike: Number(this.spellCooldowns.meteor_strike.toFixed(1)),
        time_freeze: Number(this.spellCooldowns.time_freeze.toFixed(1)),
        cash_boost: Number(this.spellCooldowns.cash_boost.toFixed(1)),
        heal_citadel: Number(this.spellCooldowns.heal_citadel.toFixed(1)),
      },
      commanderBuffActive: this.placedUnits.some((u) => u.buffed),
      activeBoss,
      announcement: this.announcement,
      lastSkillBanner: this.lastSkillBanner,
      isOnlineMatch: this.isOnlineMatch,
      roomCode: this.activeRoomCode,
      teammatesCount: this.teammatesCount,
      mapId: this.mapConfig.id,
    });
  }

  // --- Render Loop ---

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      if (this.mcCutsceneActive) {
        this.updateMcRiftCutscene(dt, elapsed);
      } else {
        this.controls.update();
      }
      this.updateCommander(dt, elapsed);
      this.updateWeatherPoints(dt, elapsed);

      if (this.screen === 'lobby') {
        const lh = this.lobbyHandles;
        if (lh) {
          for (const pr of lh.portalRings) {
            pr.mesh.rotation[pr.axis] = elapsed * pr.speed;
          }
          for (const orb of lh.beaconOrbs) {
            orb.mesh.rotation.y = elapsed * orb.spinSpeed;
            orb.mesh.position.y = orb.baseY + Math.sin(elapsed * 2.2 + orb.phase) * orb.bobAmp;
          }
          for (const rd of lh.radarDishes) {
            rd.mesh.rotation.y = Math.sin(elapsed * rd.speed + rd.phase) * rd.sweepAmp;
          }
          for (const hd of lh.hoverDrones) {
            const ang = elapsed * hd.orbitSpeed + hd.phase;
            hd.group.position.set(
              hd.centerX + Math.cos(ang) * hd.radius,
              hd.baseY + Math.sin(elapsed * 2.6 + hd.phase) * 0.22,
              hd.centerZ + Math.sin(ang) * hd.radius,
            );
            hd.group.rotation.y = -ang;
          }
          for (const bf of lh.bannerFlags) {
            bf.mesh.rotation.x = Math.sin(elapsed * 2.4 + bf.phase) * 0.085;
          }
          for (const ob of lh.floatingObelisks) {
            ob.mesh.rotation.y = elapsed * ob.spinSpeed;
            ob.mesh.position.y = ob.baseY + Math.sin(elapsed * 2.0 + ob.phase) * ob.bobAmp;
          }
          for (const sf of lh.soulFlames) {
            sf.mesh.scale.y = sf.baseScaleY * (0.85 + Math.sin(elapsed * 8.5 + sf.phase) * 0.22);
          }
          if (lh.eclipseOrb) {
            lh.eclipseOrb.position.y = 3.35 + Math.sin(elapsed * 1.7) * 0.2;
          }
          for (const sm of lh.shaderMaterials) {
            if (sm.uniforms?.uTime) {
              sm.uniforms.uTime.value = elapsed;
            }
          }
          for (const isl of lh.floatingIslands) {
            isl.mesh.rotation.y = elapsed * isl.spinSpeed;
            isl.mesh.position.y = isl.baseY + Math.sin(elapsed * 0.9 + isl.phase) * isl.bobAmp;
          }
          for (const ml of lh.mistLayers) {
            ml.mesh.rotation.z = elapsed * ml.rotSpeed;
            ml.mesh.position.y = ml.baseY + Math.sin(elapsed * 1.1 + ml.phase) * ml.bobAmp;
          }
          for (const lp of lh.lightPulses) {
            lp.light.intensity = lp.baseIntensity + Math.sin(elapsed * lp.speed + lp.phase) * lp.amp;
          }
          lh.twinkleMaterials.forEach((mat, idx) => {
            mat.emissiveIntensity = 0.95 + 0.6 * Math.sin(elapsed * 3.4 + idx * 1.25);
          });
          lh.relicCenterGroup.rotation.y = elapsed * 0.55;
          lh.relicCenterGroup.position.y = 2.55 + Math.sin(elapsed * 1.9) * 0.14;
          this.updateLobbySummonMotes(lh.summonMotes, dt, elapsed);
          this.updateLobbySummonMotes(lh.nightmareEmbers, dt, elapsed);
        }

        this.lobbyPedestalUnits.forEach((u, idx) => {
          u.position.y = 0.35 + Math.sin(elapsed * 2 + idx) * 0.04;
        });
        this.lobbyPedestalRigs.forEach((rig, idx) => {
          rig.auraBase.rotation.z = elapsed * (idx % 2 === 0 ? 0.9 : -0.9);
          if (rig.whiteDragonSegments) {
            for (let s = 0; s < rig.whiteDragonSegments.length; s++) {
              const seg = rig.whiteDragonSegments[s];
              const bx = (seg.userData.baseX as number) ?? seg.position.x;
              const by = (seg.userData.baseY as number) ?? seg.position.y;
              seg.position.x = bx + Math.sin(elapsed * 2.4 - s * 0.55) * 0.06;
              seg.position.y = by + Math.cos(elapsed * 2.8 - s * 0.6) * 0.06;
            }
          }
          if (rig.whiteDragonPearl) {
            rig.whiteDragonPearl.position.x = -0.36 + Math.cos(elapsed * 2.6) * 0.12;
            rig.whiteDragonPearl.position.y = 2.02 + Math.sin(elapsed * 3.1) * 0.1;
          }
          if (rig.djHead) {
            rig.djHead.rotation.z = Math.sin(elapsed * 4.0) * 0.05;
            rig.djHead.rotation.x = Math.sin(elapsed * 8.0) * 0.03;
          }
          if (rig.djSpeakers) {
            for (let s = 0; s < rig.djSpeakers.length; s++) {
              const spk = rig.djSpeakers[s];
              const baseY = (spk.userData.baseY as number) ?? 1.25;
              spk.position.y = baseY + Math.sin(elapsed * 3.0 + s * Math.PI * 0.65) * 0.08;
              spk.scale.setScalar(1 + Math.sin(elapsed * 8.0 + s * Math.PI) * 0.04);
            }
          }
        });
        this.updateEffects(dt, dt);
      } else {
        this.updateSnowPoints(this.battleSnowPoints, dt, 44);
        const simDt = dt * this.speedMultiplier;
        const subSteps =
          this.status === 'paused' || this.status === 'victory' || this.status === 'gameover'
            ? 1
            : Math.min(8, Math.max(1, Math.ceil(simDt / 0.035)));
        const subSimDt = simDt / subSteps;
        const subRealDt = dt / subSteps;
        for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
          this.updateBattleSimulation(subSimDt, subRealDt, elapsed);
        }
        this.emitBattleSnapshot(false);
      }

      if (this.cameraShakeTimer > 0 && this.screen === 'playing') {
        const amp = this.cameraShakeStrength * (this.cameraShakeTimer / 0.32);
        const ox = (Math.random() - 0.5) * 2 * amp;
        const oy = (Math.random() - 0.5) * amp;
        const oz = (Math.random() - 0.5) * 2 * amp;
        this.camera.position.x += ox;
        this.camera.position.y += oy;
        this.camera.position.z += oz;
        this.renderer.render(this.scene, this.camera);
        this.camera.position.x -= ox;
        this.camera.position.y -= oy;
        this.camera.position.z -= oz;
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('contextmenu', this.onContextMenu);

    this.controls.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

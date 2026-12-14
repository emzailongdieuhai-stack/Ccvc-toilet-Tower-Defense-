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
  getChristmasWaveHpMultiplier,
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
  SO_TAN_FORM2_BONUS_PCT,
  SO_TAN_FORM2_KILLS_REQUIRED,
  SO_TAN_FORM2_MULTIPLIER,
  SPELLS,
  UNIT_SKILLS,
  UNITS,
  WAVES,
} from './catalog';
import { loadExternalModel } from './externalAssets';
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
  private lobbyExternalGroup = new THREE.Group();
  private battleGroup = new THREE.Group();
  private lobbyPortalRings: THREE.Mesh[] = [];
  private lobbyPedestalUnits: THREE.Group[] = [];
  private lobbyPedestalRigs: AnimatedUnitRig[] = [];
  private lobbyRelicAnchor: THREE.Group | null = null;
  private lobbyTwinkleBulbs: THREE.Mesh[] = [];
  private lobbyBeaconOrbs: THREE.Mesh[] = [];
  private lobbySnowPoints: THREE.Points | null = null;
  private battleSnowPoints: THREE.Points | null = null;
  private externalMixers: THREE.AnimationMixer[] = [];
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

    this.scene.add(this.lobbyGroup);
    this.lobbyGroup.add(this.lobbyPedestalGroup);
    this.lobbyGroup.add(this.lobbyExternalGroup);
    this.scene.add(this.battleGroup);

    this.buildWideLobbyStatic();
    this.loadLobbyExternalModels();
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
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x0f172a, 0.0082);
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

    // 5 Tiered Illuminated Display Pedestals in West Armory Pavilion (-15, 0) facing East (+X)
    const pedBaseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      map: this.textures.metalPlate,
      roughness: 0.36,
      metalness: 0.78,
    });
    const pedCapMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.28,
      metalness: 0.85,
    });
    const pedRimMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
    });
    const pedSpotMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pedBaseGeo = new THREE.CylinderGeometry(1.05, 1.2, 0.16, 16);
    const pedTopGeo = new THREE.CylinderGeometry(0.84, 0.94, 0.16, 16);
    const pedRingGeo = new THREE.RingGeometry(0.9, 1.02, 24);
    const pedBeamGeo = new THREE.ConeGeometry(1.05, 3.6, 16, 1, true);

    for (let i = 0; i < 5; i++) {
      const px = -15.2 + (i % 2 === 0 ? 0.2 : -1.35);
      const pz = (i - 2) * 2.85;

      const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
      pedBase.position.set(px, 0.08, pz);
      pedBase.receiveShadow = true;
      pedBase.castShadow = true;
      this.lobbyPedestalGroup.add(pedBase);

      const pedTop = new THREE.Mesh(pedTopGeo, pedCapMat);
      pedTop.position.set(px, 0.24, pz);
      pedTop.receiveShadow = true;
      this.lobbyPedestalGroup.add(pedTop);

      const pedRim = new THREE.Mesh(pedRingGeo, pedRimMat);
      pedRim.rotation.x = -Math.PI / 2;
      pedRim.position.set(px, 0.325, pz);
      this.lobbyPedestalGroup.add(pedRim);

      const spotBeam = new THREE.Mesh(pedBeamGeo, pedSpotMat);
      spotBeam.position.set(px, 2.12, pz);
      this.lobbyPedestalGroup.add(spotBeam);

      const unitId = equippedUnits[i];
      if (unitId) {
        const rig = buildUnitModel(unitId, this.textures);
        rig.group.position.set(px, 0.32, pz);
        rig.group.lookAt(0, 0.32, pz);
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
      case 'christmas_gacha':
        tx = 8.2;
        tz = -8.2;
        yaw = Math.PI * 0.75;
        ringColor = 0x38bdf8;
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

  private isChristmasMap(): boolean {
    return this.mapConfig.id === 'christmas_wonderland';
  }

  private getActiveTotalWaves(): number {
    return this.isChristmasMap() ? CHRISTMAS_TOTAL_WAVES : WAVES.length;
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

    const waveCfg = this.isChristmasMap()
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

  private buildWideLobbyStatic() {
    this.lobbyBeaconOrbs = [];
    this.lobbyPortalRings = [];
    this.lobbyTwinkleBulbs = [];

    // Shared PBR architectural materials
    const darkArmorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: this.textures.metalPlate,
      roughness: 0.36,
      metalness: 0.78,
    });
    const slateSteelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: this.textures.metalPlate,
      roughness: 0.32,
      metalness: 0.82,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.9,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.4,
    });
    const emeraldGlowMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.1,
      roughness: 0.22,
      metalness: 0.4,
    });
    const crimsonGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.1,
      roughness: 0.22,
      metalness: 0.4,
    });

    // 1. Expansive 180m ground plane fading into midnight skyline fog
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: this.textures.groundTile,
      roughness: 0.78,
      metalness: 0.16,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.lobbyGroup.add(floor);

    // 2. Upgraded Central Octagonal Terrace & Glowing Cross Avenues
    const walkwayMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.44,
      metalness: 0.62,
    });
    const outerHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(7.7, 8.2, 0.16, 8), walkwayMat);
    outerHubDisk.position.y = 0.04;
    outerHubDisk.rotation.y = Math.PI / 8;
    outerHubDisk.receiveShadow = true;
    this.lobbyGroup.add(outerHubDisk);

    const innerHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.14, 8), darkArmorMat);
    innerHubDisk.position.y = 0.14;
    innerHubDisk.rotation.y = Math.PI / 8;
    innerHubDisk.receiveShadow = true;
    this.lobbyGroup.add(innerHubDisk);

    const hubOuterRing = new THREE.Mesh(
      new THREE.RingGeometry(7.35, 7.65, 8),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    hubOuterRing.rotation.x = -Math.PI / 2;
    hubOuterRing.rotation.z = Math.PI / 8;
    hubOuterRing.position.y = 0.13;
    this.lobbyGroup.add(hubOuterRing);

    const hubInnerRing = new THREE.Mesh(
      new THREE.RingGeometry(5.25, 5.5, 8),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    hubInnerRing.rotation.x = -Math.PI / 2;
    hubInnerRing.rotation.z = Math.PI / 8;
    hubInnerRing.position.y = 0.22;
    this.lobbyGroup.add(hubInnerRing);

    // Main Cross Avenues + Glowing Center Lane Strips + NE Christmas Path
    const roadNS = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 36), walkwayMat);
    roadNS.position.set(0, 0.03, 0);
    roadNS.receiveShadow = true;
    this.lobbyGroup.add(roadNS);

    const roadEW = new THREE.Mesh(new THREE.BoxGeometry(36, 0.06, 4.4), walkwayMat);
    roadEW.position.set(0, 0.03, 0);
    roadEW.receiveShadow = true;
    this.lobbyGroup.add(roadEW);

    const avenueTrimMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const stripNS = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 30), avenueTrimMat);
    stripNS.rotation.x = -Math.PI / 2;
    stripNS.position.set(0, 0.075, 0);
    this.lobbyGroup.add(stripNS);

    const stripEW = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.22), avenueTrimMat);
    stripEW.rotation.x = -Math.PI / 2;
    stripEW.position.set(0, 0.075, 0);
    this.lobbyGroup.add(stripEW);

    const xmasRoad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 15.5), walkwayMat);
    xmasRoad.position.set(5.4, 0.03, -5.4);
    xmasRoad.rotation.y = -Math.PI / 4;
    xmasRoad.receiveShadow = true;
    this.lobbyGroup.add(xmasRoad);

    // Central Cyber Relic Monument (at 0, 0) with Stepped Base, Buttress Fins & Orbital Gyro Rings
    const relicStep1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 0.35, 8), darkArmorMat);
    relicStep1.position.set(0, 0.35, 0);
    relicStep1.castShadow = true;
    relicStep1.receiveShadow = true;
    this.lobbyGroup.add(relicStep1);

    const relicBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 0.95, 8), slateSteelMat);
    relicBase.position.set(0, 0.95, 0);
    relicBase.castShadow = true;
    this.lobbyGroup.add(relicBase);

    const relicCollar = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 8, 24), goldTrimMat);
    relicCollar.rotation.x = Math.PI / 2;
    relicCollar.position.set(0, 1.42, 0);
    this.lobbyGroup.add(relicCollar);

    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, 0.72), darkArmorMat);
      const a = (f * Math.PI) / 2 + Math.PI / 4;
      fin.position.set(Math.cos(a) * 1.68, 0.82, Math.sin(a) * 1.68);
      fin.rotation.y = -a + Math.PI / 2;
      fin.castShadow = true;
      this.lobbyGroup.add(fin);
    }

    const gyro1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.055, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    gyro1.position.set(0, 2.35, 0);
    gyro1.rotation.x = 0.55;
    this.lobbyGroup.add(gyro1);
    this.lobbyPortalRings.push(gyro1);

    const gyro2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.05, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    );
    gyro2.position.set(0, 2.35, 0);
    gyro2.rotation.x = -0.55;
    gyro2.rotation.y = 0.7;
    this.lobbyGroup.add(gyro2);
    this.lobbyPortalRings.push(gyro2);

    this.lobbyRelicAnchor = new THREE.Group();
    this.lobbyRelicAnchor.position.set(0, 1.6, 0);
    this.lobbyGroup.add(this.lobbyRelicAnchor);

    // Procedural fallback orb inside relic anchor until external helmet loads
    const fallbackRelic = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.8,
      }),
    );
    fallbackRelic.position.y = 0.75;
    this.lobbyRelicAnchor.add(fallbackRelic);

    // 3. NORTH ZONE (0, -14.5): Grand Gacha Summon Triumphal Arch Monument
    const gachaGroup = new THREE.Group();
    gachaGroup.position.set(0, 0, -14.5);
    this.lobbyGroup.add(gachaGroup);

    const gachaStage = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 0.28, 8), darkArmorMat);
    gachaStage.position.y = 0.14;
    gachaStage.receiveShadow = true;
    gachaGroup.add(gachaStage);

    const gachaPad = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 3.85, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    gachaPad.rotation.x = -Math.PI / 2;
    gachaPad.position.y = 0.29;
    gachaGroup.add(gachaPad);

    const pillarGeo = new THREE.BoxGeometry(0.78, 5.0, 0.92);
    const pedBlockGeo = new THREE.BoxGeometry(1.25, 0.55, 1.35);
    const capBlockGeo = new THREE.BoxGeometry(1.12, 0.36, 1.2);
    [-2.45, 2.45].forEach((px) => {
      const pBase = new THREE.Mesh(pedBlockGeo, slateSteelMat);
      pBase.position.set(px, 0.52, 0);
      pBase.castShadow = true;
      const pCol = new THREE.Mesh(pillarGeo, slateSteelMat);
      pCol.position.set(px, 3.0, 0);
      pCol.castShadow = true;
      const pCap = new THREE.Mesh(capBlockGeo, goldTrimMat);
      pCap.position.set(px, 5.55, 0);
      const pStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 0.98), cyanGlowMat);
      pStrip.position.set(px, 3.0, 0);
      gachaGroup.add(pBase, pCol, pCap, pStrip);
    });

    const gachaArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.34, 10, 28, Math.PI),
      slateSteelMat,
    );
    gachaArch.position.set(0, 5.45, 0);
    gachaArch.castShadow = true;
    gachaGroup.add(gachaArch);

    const gachaCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), goldTrimMat);
    gachaCrown.position.set(0, 8.35, 0);
    gachaGroup.add(gachaCrown);
    this.lobbyBeaconOrbs.push(gachaCrown);

    [0x38bdf8, 0xa855f7, 0xf59e0b].forEach((col, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.05 - i * 0.36, 0.075, 8, 32),
        new THREE.MeshBasicMaterial({ color: col }),
      );
      ring.position.set(0, 2.95, 0);
      gachaGroup.add(ring);
      this.lobbyPortalRings.push(ring);
    });

    const summonOrb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.25,
        roughness: 0.15,
        metalness: 0.7,
      }),
    );
    summonOrb.position.set(0, 2.95, 0);
    gachaGroup.add(summonOrb);
    this.lobbyBeaconOrbs.push(summonOrb);

    // 4. EAST ZONE (+14.5, 0): Online Multiplayer Co-op Relay Gate
    const onlineGroup = new THREE.Group();
    onlineGroup.position.set(14.5, 0, 0);
    onlineGroup.rotation.y = -Math.PI / 2;
    this.lobbyGroup.add(onlineGroup);

    const onlineStage = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.1, 0.24, 16), darkArmorMat);
    onlineStage.position.y = 0.12;
    onlineStage.receiveShadow = true;
    onlineGroup.add(onlineStage);

    const onlinePad = new THREE.Mesh(
      new THREE.RingGeometry(3.15, 3.55, 32),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    onlinePad.rotation.x = -Math.PI / 2;
    onlinePad.position.y = 0.25;
    onlineGroup.add(onlinePad);

    [-2.15, 2.15].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.9, 0.85), slateSteelMat);
      pylon.position.set(px, 2.5, 0);
      pylon.castShadow = true;
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.5, 8), slateSteelMat);
      antenna.position.set(px, 5.6, 0);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), emeraldGlowMat);
      beacon.position.set(px, 6.4, 0);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.8, 0.9), emeraldGlowMat);
      strip.position.set(px, 2.5, 0);
      onlineGroup.add(pylon, antenna, beacon, strip);
      this.lobbyBeaconOrbs.push(beacon);
    });

    const onlineHeader = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.52, 0.92), darkArmorMat);
    onlineHeader.position.set(0, 5.0, 0);
    onlineGroup.add(onlineHeader);

    const onlineRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.09, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    );
    onlineRing.position.set(0, 2.65, 0);
    onlineGroup.add(onlineRing);
    this.lobbyPortalRings.push(onlineRing);

    const onlineMembrane = new THREE.Mesh(
      new THREE.CircleGeometry(1.56, 28),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    onlineMembrane.position.set(0, 2.65, 0);
    onlineGroup.add(onlineMembrane);

    // 5. WEST ZONE (-14.5, 0): Armory & Loadout Cyber Display Pavilion
    const armoryGroup = new THREE.Group();
    armoryGroup.position.set(-15.0, 0, 0);
    this.lobbyGroup.add(armoryGroup);

    const armoryStage = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 0.22, 24), darkArmorMat);
    armoryStage.position.y = 0.11;
    armoryStage.receiveShadow = true;
    armoryGroup.add(armoryStage);

    const armoryPad = new THREE.Mesh(
      new THREE.RingGeometry(5.05, 5.45, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    armoryPad.rotation.x = -Math.PI / 2;
    armoryPad.position.y = 0.23;
    armoryGroup.add(armoryPad);

    const armoryBackdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(5.35, 5.35, 4.1, 20, 1, true, Math.PI * 1.15, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        map: this.textures.metalPlate,
        roughness: 0.42,
        metalness: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    armoryBackdrop.position.set(0, 2.25, 0);
    armoryGroup.add(armoryBackdrop);

    for (let r = -2; r <= 2; r++) {
      const a = Math.PI + r * 0.38;
      const ribPillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.5, 0.45), slateSteelMat);
      ribPillar.position.set(Math.cos(a) * 5.25, 2.35, Math.sin(a) * 5.25);
      ribPillar.rotation.y = -a;
      ribPillar.castShadow = true;
      armoryGroup.add(ribPillar);

      const ribArm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.34), slateSteelMat);
      ribArm.position.set(Math.cos(a) * 4.1, 4.55, Math.sin(a) * 4.1);
      ribArm.rotation.y = -a;
      armoryGroup.add(ribArm);
    }

    const armoryHalo = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.08, 8, 28, Math.PI * 0.75),
      cyanGlowMat,
    );
    armoryHalo.rotation.x = Math.PI / 2;
    armoryHalo.rotation.z = Math.PI * 0.625;
    armoryHalo.position.set(0, 4.68, 0);
    armoryGroup.add(armoryHalo);

    // 6. SOUTH ZONE (0, +14.5): Fortified Battle Launch Gate
    const battleGate = new THREE.Group();
    battleGate.position.set(0, 0, 14.5);
    this.lobbyGroup.add(battleGate);

    const gateStage = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.24, 12), darkArmorMat);
    gateStage.position.y = 0.12;
    gateStage.receiveShadow = true;
    battleGate.add(gateStage);

    const gatePad = new THREE.Mesh(
      new THREE.RingGeometry(3.15, 3.55, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    gatePad.rotation.x = -Math.PI / 2;
    gatePad.position.y = 0.25;
    battleGate.add(gatePad);

    [-2.35, 2.35].forEach((px) => {
      const bastionBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.5), darkArmorMat);
      bastionBase.position.set(px, 0.65, 0);
      bastionBase.castShadow = true;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.05, 4.4, 1.1), slateSteelMat);
      tower.position.set(px, 3.3, 0);
      tower.castShadow = true;
      const turretCap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.5, 8), darkArmorMat);
      turretCap.position.set(px, 5.75, 0);
      const warnOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), crimsonGlowMat);
      warnOrb.position.set(px, 6.2, 0);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 1.16), crimsonGlowMat);
      slit.position.set(px, 3.3, 0);
      battleGate.add(bastionBase, tower, turretCap, warnOrb, slit);
      this.lobbyBeaconOrbs.push(warnOrb);
    });

    const bBridge = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.78, 1.25), darkArmorMat);
    bBridge.position.set(0, 5.15, 0);
    bBridge.castShadow = true;
    battleGate.add(bBridge);

    const bCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), crimsonGlowMat);
    bCrest.position.set(0, 5.95, 0);
    battleGate.add(bCrest);
    this.lobbyBeaconOrbs.push(bCrest);

    const bBarrier = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 4.2),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    bBarrier.position.set(0, 2.55, 0);
    battleGate.add(bBarrier);

    // 7. Plaza Street Lamps along the 4 Main Avenues (shared geometry/materials)
    const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 });
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const lampHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.14, 3.8, 8);
    const armGeo = new THREE.BoxGeometry(0.75, 0.1, 0.1);
    const lanternGeo = new THREE.SphereGeometry(0.22, 10, 8);
    const haloGeo = new THREE.CircleGeometry(1.25, 18);

    const lampPositions: [number, number, number][] = [
      [-2.85, -8.5, 0],
      [2.85, -8.5, Math.PI],
      [-2.85, 8.5, 0],
      [2.85, 8.5, Math.PI],
      [-8.5, -2.85, -Math.PI / 2],
      [-8.5, 2.85, Math.PI / 2],
      [8.5, -2.85, -Math.PI / 2],
      [8.5, 2.85, Math.PI / 2],
    ];
    for (const [lx, lz, rotY] of lampPositions) {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      lamp.rotation.y = rotY;
      const pole = new THREE.Mesh(poleGeo, lampPoleMat);
      pole.position.y = 1.9;
      pole.castShadow = true;
      const arm = new THREE.Mesh(armGeo, lampPoleMat);
      arm.position.set(0.32, 3.78, 0);
      const lantern = new THREE.Mesh(lanternGeo, lampBulbMat);
      lantern.position.set(0.64, 3.62, 0);
      const halo = new THREE.Mesh(haloGeo, lampHaloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(0.64, 0.05, 0);
      lamp.add(pole, arm, lantern, halo);
      this.lobbyGroup.add(lamp);
    }

    // 8. Instanced Perimeter Bollards, 2-Tier Pine Trees & Illuminated City Skyline
    const bollardCount = 24;
    const bollardMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.95, 8),
      slateSteelMat,
      bollardCount,
    );
    const bollardCapMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      cyanGlowMat,
      bollardCount,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bollardCount; i++) {
      const a = (i / bollardCount) * Math.PI * 2 + 0.13;
      const r = 24.4;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      dummy.position.set(bx, 0.48, bz);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bollardMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, 1.0, bz);
      dummy.updateMatrix();
      bollardCapMesh.setMatrixAt(i, dummy.matrix);
    }
    bollardMesh.computeBoundingSphere();
    bollardCapMesh.computeBoundingSphere();
    this.lobbyGroup.add(bollardMesh, bollardCapMesh);

    const treeCount = 28;
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.26, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
      treeCount,
    );
    const crownLowerMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.3, 2.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 }),
      treeCount,
    );
    const crownUpperMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.92, 1.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 }),
      treeCount,
    );
    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2 + 0.11;
      const r = 26.8 + (i % 3) * 2.8;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const sc = 0.9 + (i % 4) * 0.16;

      dummy.position.set(tx, 0.7 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 2.0 * sc, tz);
      dummy.updateMatrix();
      crownLowerMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 3.25 * sc, tz);
      dummy.updateMatrix();
      crownUpperMesh.setMatrixAt(i, dummy.matrix);
    }
    trunkMesh.computeBoundingSphere();
    crownLowerMesh.computeBoundingSphere();
    crownUpperMesh.computeBoundingSphere();
    this.lobbyGroup.add(trunkMesh, crownLowerMesh, crownUpperMesh);

    // Illuminated Skyscraper City Skyline using Procedural cityFacade texture
    const bldgCount = 30;
    const bldgMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.cityFacade,
      emissive: 0xffffff,
      emissiveMap: this.textures.cityFacade,
      emissiveIntensity: 0.72,
      roughness: 0.45,
      metalness: 0.55,
    });
    const bldgMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 1, 4.6), bldgMat, bldgCount);
    const spireMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.06, 0.14, 2.8, 6),
      cyanGlowMat,
      bldgCount,
    );
    for (let i = 0; i < bldgCount; i++) {
      const a = (i / bldgCount) * Math.PI * 2;
      const r = 36 + (i % 3) * 5.8;
      const h = 11 + (i % 5) * 4.8;
      const wScale = 0.85 + (i % 3) * 0.28;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;

      dummy.position.set(bx, h / 2, bz);
      dummy.scale.set(wScale, h, wScale);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      bldgMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, h + 1.35, bz);
      dummy.scale.setScalar(i % 2 === 0 ? 1 : 0.001);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      spireMesh.setMatrixAt(i, dummy.matrix);
    }
    bldgMesh.computeBoundingSphere();
    spireMesh.computeBoundingSphere();
    this.lobbyGroup.add(bldgMesh, spireMesh);

    // 9. Christmas Event Decorations: Giant Christmas Trees, Twinkling Lights, Gifts & Snowman
    const buildGiftBox = (x: number, z: number, scale: number, boxHex: number, ribbonHex: number) => {
      const gift = new THREE.Group();
      gift.position.set(x, 0.42 * scale, z);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.84 * scale, 0.84 * scale, 0.84 * scale),
        new THREE.MeshStandardMaterial({ color: boxHex, roughness: 0.45, metalness: 0.15 }),
      );
      box.castShadow = true;
      gift.add(box);
      const ribMat = new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.3, metalness: 0.5 });
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.88 * scale, 0.86 * scale, 0.16 * scale), ribMat);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.86 * scale, 0.88 * scale), ribMat);
      gift.add(rib1, rib2);
      this.lobbyGroup.add(gift);
    };

    const buildChristmasTree = (tx: number, tz: number, treeScale = 1.0) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(treeScale);
      const tTrunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.46, 1.4, 10),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
      );
      tTrunk.position.y = 0.7;
      tree.add(tTrunk);
      const foliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
      const tierWidths = [2.2, 1.75, 1.25, 0.78];
      const tierHeights = [1.85, 1.6, 1.4, 1.15];
      const tierY = [2.0, 3.15, 4.15, 5.0];
      for (let i = 0; i < 4; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tierWidths[i], tierHeights[i], 12), foliageMat);
        cone.position.y = tierY[i];
        cone.castShadow = true;
        tree.add(cone);
      }
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xeab308,
          emissiveIntensity: 1.1,
          roughness: 0.2,
          metalness: 0.85,
        }),
      );
      star.position.y = 5.85;
      tree.add(star);

      const bulbColors = [0xef4444, 0xfacc15, 0x38bdf8, 0x22c55e, 0xf472b6];
      const bulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
      for (let b = 0; b < 14; b++) {
        const layer = b % 4;
        const angle = b * 1.45;
        const rad = tierWidths[layer] * 0.72;
        const bulb = new THREE.Mesh(
          bulbGeo,
          new THREE.MeshStandardMaterial({
            color: bulbColors[b % bulbColors.length],
            emissive: bulbColors[b % bulbColors.length],
            emissiveIntensity: 1.15,
          }),
        );
        bulb.position.set(Math.cos(angle) * rad, tierY[layer] - 0.35, Math.sin(angle) * rad);
        tree.add(bulb);
        this.lobbyTwinkleBulbs.push(bulb);
      }
      this.lobbyGroup.add(tree);
    };

    buildChristmasTree(-9.0, -9.5, 1.25);
    buildChristmasTree(9.2, 9.2, 0.95);
    buildChristmasTree(-9.5, 9.2, 0.9);
    buildGiftBox(-7.4, -8.2, 1.0, 0xdc2626, 0xfacc15);
    buildGiftBox(-10.4, -8.0, 0.85, 0x16a34a, 0xf8fafc);
    buildGiftBox(-8.5, -11.3, 1.15, 0x2563eb, 0xfde047);
    buildGiftBox(2.8, 3.6, 0.75, 0xdc2626, 0xfde047);
    buildGiftBox(-2.9, 3.8, 0.7, 0x059669, 0xf8fafc);

    // 10. NORTHEAST ZONE (+10.5, -10.5): Upgraded "Random Unit Christmas" Portal + Candy-Cane Arch + Snowman
    const xmasGachaGroup = new THREE.Group();
    xmasGachaGroup.position.set(10.5, 0, -10.5);
    xmasGachaGroup.rotation.y = -Math.PI / 4;
    this.lobbyGroup.add(xmasGachaGroup);

    const xmasStage = new THREE.Mesh(
      new THREE.CylinderGeometry(3.65, 3.95, 0.2, 24),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.7, metalness: 0.1 }),
    );
    xmasStage.position.y = 0.1;
    xmasStage.receiveShadow = true;
    xmasGachaGroup.add(xmasStage);

    const xmasPadOuter = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.62, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    xmasPadOuter.rotation.x = -Math.PI / 2;
    xmasPadOuter.position.y = 0.21;
    xmasGachaGroup.add(xmasPadOuter);

    const xmasPadInner = new THREE.Mesh(
      new THREE.CircleGeometry(3.15, 32),
      new THREE.MeshBasicMaterial({
        color: 0x0c4a6e,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    xmasPadInner.rotation.x = -Math.PI / 2;
    xmasPadInner.position.y = 0.205;
    xmasGachaGroup.add(xmasPadInner);

    const candyRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.25,
    });
    const candyWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.1,
    });
    [-2.15, 2.15].forEach((px) => {
      for (let seg = 0; seg < 6; seg++) {
        const stripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.34, 0.72, 12),
          seg % 2 === 0 ? candyRedMat : candyWhiteMat,
        );
        stripe.position.set(px, 0.45 + seg * 0.72, 0);
        stripe.castShadow = true;
        xmasGachaGroup.add(stripe);
      }
    });

    const candyArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.28, 10, 24, Math.PI),
      candyRedMat,
    );
    candyArch.position.set(0, 4.45, 0);
    candyArch.castShadow = true;
    xmasGachaGroup.add(candyArch);

    // Festive Wreath & Golden Bell on Arch Crown
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.16, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }),
    );
    wreath.position.set(0, 6.55, 0.22);
    xmasGachaGroup.add(wreath);

    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 12), goldTrimMat);
    bell.position.set(0, 6.45, 0.28);
    xmasGachaGroup.add(bell);

    // Sculpted 3D Snowman beside the Christmas Portal
    const snowman = new THREE.Group();
    snowman.position.set(2.85, 0.2, 1.35);
    snowman.rotation.y = -0.35;
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const sBot = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), snowMat);
    sBot.position.y = 0.62;
    sBot.castShadow = true;
    const sMid = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), snowMat);
    sMid.position.y = 1.48;
    sMid.castShadow = true;
    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), snowMat);
    sHead.position.y = 2.16;
    sHead.castShadow = true;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), candyRedMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.88;
    const carrot = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }),
    );
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 2.16, 0.42);
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), hatMat);
    hatBrim.position.y = 2.46;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.42, 14), hatMat);
    hatCrown.position.y = 2.68;
    snowman.add(sBot, sMid, sHead, scarf, carrot, hatBrim, hatCrown);
    xmasGachaGroup.add(snowman);

    const xRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    xRing1.position.set(0, 2.55, 0);
    xmasGachaGroup.add(xRing1);
    this.lobbyPortalRings.push(xRing1);

    const xRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.07, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    xRing2.position.set(0, 2.55, 0);
    xmasGachaGroup.add(xRing2);
    this.lobbyPortalRings.push(xRing2);

    buildGiftBox(10.5, -10.5, 0.95, 0x0ea5e9, 0xfde047);
    buildGiftBox(8.2, -12.2, 0.72, 0xdc2626, 0xf8fafc);

    // 11. Falling Snow Particles in Lobby
    this.lobbySnowPoints = this.createSnowParticleSystem(260, 56);
    this.lobbyGroup.add(this.lobbySnowPoints);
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

  private loadLobbyExternalModels() {
    // Load real 3D GLB models from CDN asynchronously with graceful fallback
    loadExternalModel('cyber_helmet', 1.45, !this.isSoftwareGl).then((res) => {
      if (this.disposed || !res || !this.lobbyRelicAnchor) return;
      this.clearGroupChildren(this.lobbyRelicAnchor);
      res.group.position.y = 0.25;
      this.lobbyRelicAnchor.add(res.group);
    });

    loadExternalModel('robot_guard', 2.4, !this.isSoftwareGl).then((res) => {
      if (this.disposed || !res) return;
      res.group.position.set(4.5, 0, -12.1);
      res.group.rotation.y = -0.45;
      this.lobbyExternalGroup.add(res.group);
      if (res.mixer) this.externalMixers.push(res.mixer);
    });

    loadExternalModel('soldier_guard', 2.0, !this.isSoftwareGl).then((res) => {
      if (this.disposed || !res) return;
      res.group.position.set(-4.3, 0, 12.2);
      res.group.rotation.y = Math.PI - 0.45;
      this.lobbyExternalGroup.add(res.group);
      if (res.mixer) this.externalMixers.push(res.mixer);
    });
  }

  // --- Battle Map Builder ---

  private buildBattleMap(mapCfg: MapConfig) {
    this.clearGroupChildren(this.battleGroup);
    this.battlePortalRings = [];
    this.battleCoreCrystal = null;

    this.scene.background = new THREE.Color(mapCfg.skyColor);
    this.scene.fog = new THREE.FogExp2(mapCfg.fogColor, 0.0105);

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
    if (mapCfg.id === 'christmas_wonderland') {
      this.battleSnowPoints = this.createSnowParticleSystem(240, 44);
      this.battleGroup.add(this.battleSnowPoints);

      // Festive pine trees & gift props around the snowy perimeter
      const xPineMat = new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.8 });
      const xTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
      const spots: [number, number][] = [
        [-17, -13],
        [17, -13],
        [-17, 13],
        [17, 13],
        [-17.5, 0],
        [17.5, 0],
      ];
      for (const [px, pz] of spots) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.1, 8), xTrunkMat);
        trunk.position.set(px, 0.55, pz);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.7, 10), xPineMat);
        cone.position.set(px, 2.1, pz);
        this.battleGroup.add(trunk, cone);
      }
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
      : this.isChristmasMap()
        ? ' · 50 WAVES GIÁNG SINH (+500 CANDY)'
        : '';
    this.announcement = this.isOnlineMatch
      ? `Phòng ${this.activeRoomCode} (${this.mapConfig.name}${modeLabel}) — Cùng đồng đội thủ thành!`
      : `${this.mapConfig.name} (${this.mapConfig.difficulty}${modeLabel}) — Đặt Unit rồi nhấn Bắt Đầu Wave`;
    this.announcementTimer = 3.5;
    this.lastSkillBanner = null;
    this.skillBannerTimer = 0;
    this.cameraShakeTimer = 0;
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
    if (type === 'frost_skull_boss') {
      // Wave 50 Final Boss already defines its 520,000,000 HP directly
      maxHp = Math.round(def.maxHp * coopHpScale * this.mapConfig.hpMultiplier);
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
      bossSkillTimer: type === 'frost_skull_boss' ? 8.5 : 0,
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
    const hitDamage = stats.damage * form2Mult * allyDmgMult * Math.max(1, ticks);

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
    slot.damage = stats.damage * form2Mult * djDmgMult;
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

    unit.recoil = 1.0;

    if (unit.unitId.includes('speakerman')) soundEngine.playShot('sonic');
    else if (unit.unitId.startsWith('titan_') || unit.unitId.includes('titan')) soundEngine.playShot('heavy');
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
      this.earnedCoins += def.rewardCoins;
      this.kills += 1;
      const ex = enemy.rig.group.position.x;
      const ez = enemy.rig.group.position.z;
      if (enemy.type === 'frost_skull_boss') {
        // Massive Frost Skull Boss death explosion VFX!
        this.spawnNova(ex, 1.8, ez, 8.5, 0x38bdf8, 0xffffff, 1.15, 0);
        this.spawnNova(ex, 2.5, ez, 6.2, 0x0ea5e9, 0xfef08a, 1.0, 0.08);
        this.spawnBeam(ex, ez, 2.4, 0x38bdf8, 0xffffff, 1.1, 0);
        this.spawnShockRing(ex, ez, 12.0, 0x38bdf8);
        this.spawnShockRing(ex, ez, 9.0, 0xffffff);
        this.spawnShockRing(ex, ez, 6.0, 0xfacc15);
        this.spawnBurst(ex, 1.8, ez, 0x38bdf8, 22);
        this.spawnBurst(ex, 1.8, ez, 0xffffff, 16);
        this.cameraShakeTimer = 0.75;
        this.cameraShakeStrength = 0.6;
        soundEngine.playBossSkill();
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
    const buffedDmg = (unit.buffed ? rawSkillDmg * 1.15 : rawSkillDmg) * djDmgMult * form2Mult;
    const rawCap =
      variant.fixedDamage !== undefined
        ? variant.fixedDamage
        : Math.max(50_000_000, baseSkill.maxLevelDamage) * variant.damageScale;
    const roundedCap = Math.abs(rawCap) < 1e15 ? Math.round(rawCap) : rawCap;
    const damageCap = roundedCap * djDmgMult * form2Mult;
    const damage = unit.level <= unitMax ? Math.min(damageCap, buffedDmg) : buffedDmg;

    const totalCdRed = Math.min(70, (unit.djCdReductionPct || 0) + (unit.glitchCdReductionPct || 0));
    const djCdScale = Math.max(0.4, 1 - totalCdRed / 100);
    const effectiveSkillCd = Number((variant.cooldownSec * djCdScale).toFixed(2));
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
    if (Math.hypot(x - 10.5, z - -10.5) < 4.2) return 'christmas_gacha';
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

      // Frost Skull Toilet Boss Skills (AoE Ice Freeze & Hammer Slam Stun)
      if (enemy.type === 'frost_skull_boss') {
        enemy.bossSkillTimer -= simDt;
        if (enemy.bossSkillTimer <= 0) {
          enemy.bossSkillTimer = 11.5;
          enemy.bossSkillToggle = !enemy.bossSkillToggle;
          const bx = enemy.rig.group.position.x;
          const bz = enemy.rig.group.position.z;
          if (enemy.bossSkillToggle) {
            enemy.bossAbilityBanner = 'BĂNG GIÁ VĨNH CỬU — Đóng băng tốc đánh Unit xung quanh!';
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

      const effSpeed = enemy.freezeTimer > 0 ? 0 : enemy.baseSpeed * (1 - enemy.slowAmount);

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
            ? Math.min(490, reached * CHRISTMAS_PARTIAL_CANDY_PER_WAVE)
            : 0;
          this.showAnnouncement('TRỤ CHÍNH ĐÃ THẤT THỦ!', 5);
          this.callbacks.onBattleEndReward(unbanked, reached, false, 0);
          this.emitBattleSnapshot(true);
          return;
        }
        continue;
      }

      enemy.bobPhase += simDt * 9;
      enemy.rig.headGroup.position.y = 0.78 + Math.sin(enemy.bobPhase) * 0.08;
      enemy.rig.headGroup.rotation.z = Math.sin(enemy.bobPhase * 0.5) * 0.12;
      for (const th of enemy.rig.thrusters) {
        th.scale.y = 0.85 + Math.sin(elapsed * 24 + enemy.id) * 0.25;
      }

      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      enemy.rig.hpBarFill.scale.x = Math.max(0.001, ratio * Math.min(1.85, ENEMIES[enemy.type].scale));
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
      const waveCfg = this.isChristmasMap()
        ? generateChristmasWaveConfig(this.wave)
        : generateEndlessWaveConfig(this.wave);
      this.cash += waveCfg.clearCashBonus;
      this.earnedCoins += waveCfg.clearCoinBonus;
      const incrementalCoins = Math.max(0, this.earnedCoins - this.bankedCoins);
      this.bankedCoins = this.earnedCoins;
      soundEngine.playUpgrade();

      this.callbacks.onWaveCleared?.(this.wave, incrementalCoins, this.endlessMode);

      if (!this.endlessMode && this.wave >= this.getActiveTotalWaves()) {
        this.status = 'victory';
        this.earnedGems = this.mapConfig.winGemsReward;
        this.earnedCandy = this.isChristmasMap() ? CHRISTMAS_WIN_CANDY : 0;
        this.showAnnouncement(
          this.isChristmasMap()
            ? `ĐÁNH BẠI FROST SKULL TOILET WAVE 50! NHẬN +${CHRISTMAS_WIN_CANDY} CANDY CHRISTMAS & +${this.earnedGems} GEMS!`
            : this.earnedGems > 0
              ? `CHIẾN THẮNG TỬ ĐỊA! NHẬN +${this.earnedGems} GEMS!`
              : 'CHIẾN THẮNG! ĐÃ ĐÁNH BẠI TOÀN BỘ SKIBIDI!',
          6,
        );
        this.callbacks.onBattleEndReward(0, this.wave, true, this.earnedGems);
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
      const effectiveRate = hasCustomCd
        ? (1 / unit.customCooldownSec!) * (unit.buffed ? 1.15 : 1.0) * chillMult * hasteMult * djCdMult
        : stats.fireRate * (unit.buffed ? 1.15 : 1.0) * chillMult * hasteMult * djCdMult;

      // Farm unit passive cash generation during active wave
      if (uDef.isFarm && this.waveActive && unit.stunTimer <= 0) {
        unit.farmTimer -= simDt * hasteMult;
        if (unit.farmTimer <= 0) {
          unit.farmTimer = 6.5;
          const farmCash = 40 + (unit.level - 1) * 30;
          this.cash += farmCash;
          this.spawnBurst(unit.x, 1.5, unit.z, 0xfacc15, 6);
        }
      }

      // Spawner unit allied clockwork lane strike
      if (uDef.isSpawner && this.waveActive && unit.stunTimer <= 0) {
        unit.spawnerTimer -= simDt * hasteMult * djCdMult;
        if (unit.spawnerTimer <= 0 && this.enemies.length > 0) {
          unit.spawnerTimer = 7.5;
          const lead = this.enemies[0];
          const lx = lead.rig.group.position.x;
          const lz = lead.rig.group.position.z;
          this.spawnShockRing(lx, lz, 4.2, 0xfacc15);
          this.spawnBurst(lx, 1.0, lz, 0x38bdf8, 10);
          for (const e of this.enemies) {
            if (Math.hypot(e.rig.group.position.x - lx, e.rig.group.position.z - lz) <= 4.4) {
              this.damageEnemy(e, stats.damage * 1.35 * djDmgMult, unit.uid);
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
    const effRate = isCustom
      ? (1 / unit.customCooldownSec!) * (unit.buffed ? 1.15 : 1) * djCdMult
      : stats.fireRate * (unit.buffed ? 1.15 : 1) * djCdMult;
    const effCooldown = Number((1 / Math.max(0.001, effRate)).toFixed(2));

    const skill = UNIT_SKILLS[unit.unitId];
    const form2Mult = unit.form2Active ? SO_TAN_FORM2_MULTIPLIER : 1;
    const rawSkillDmg = getUnitSkillDamageAtLevel(unit.unitId, unit.level, maxLv);
    const buffedSkillDmg = (unit.buffed ? rawSkillDmg * 1.15 : rawSkillDmg) * djDmgMult * form2Mult;
    const skillCap = Math.max(50_000_000, skill.maxLevelDamage) * djDmgMult * form2Mult;
    const skillDamage = unit.level <= maxLv ? Math.min(skillCap, buffedSkillDmg) : buffedSkillDmg;
    const nextSkillDamage =
      unit.level < maxLv
        ? getUnitSkillDamageAtLevel(unit.unitId, unit.level + 1, maxLv) * djDmgMult * form2Mult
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
            const buffedSlot = (unit.buffed ? rawSlot * 1.15 : rawSlot) * djDmgMult * form2Mult;
            const rawCapSlot =
              v.fixedDamage !== undefined
                ? v.fixedDamage
                : Math.max(50_000_000, skill.maxLevelDamage) * v.damageScale;
            const roundedCapSlot =
              Math.abs(rawCapSlot) < 1e15 ? Math.round(rawCapSlot) : rawCapSlot;
            const capSlot = roundedCapSlot * djDmgMult * form2Mult;
            const slotDmg = unit.level <= maxLv ? Math.min(capSlot, buffedSlot) : buffedSlot;
            return {
              index: idx,
              id: v.id,
              name: v.name,
              description: v.description,
              damage: slotDmg,
              cooldown: Number((unit.skillCooldowns[idx] ?? 0).toFixed(1)),
              maxCooldown: Number((v.cooldownSec * djCdScale).toFixed(1)),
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
      damage: stats.damage * form2Mult * djDmgMult,
      range: stats.range,
      fireRate: Number(effRate.toFixed(2)),
      attackCooldownSec: effCooldown,
      isCustomAttackSpeed: isCustom,
      aoeRadius: stats.aoeRadius,
      slowFactor: stats.slowFactor,
      nextDamage: nextStats ? nextStats.damage * form2Mult * djDmgMult : null,
      nextRange: nextStats ? nextStats.range : null,
      nextFireRate: nextStats ? Number((nextStats.fireRate * djCdMult).toFixed(2)) : null,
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
          name: ENEMIES[bossEnemy.type].name,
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

      this.controls.update();
      this.updateCommander(dt, elapsed);

      if (this.screen === 'lobby') {
        this.lobbyPortalRings.forEach((ring, idx) => {
          ring.rotation.z = elapsed * (idx % 2 === 0 ? 1.1 : -1.4);
        });
        this.lobbyPedestalUnits.forEach((u, idx) => {
          u.position.y = 0.28 + Math.sin(elapsed * 2 + idx) * 0.04;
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
        this.lobbyTwinkleBulbs.forEach((bulb, idx) => {
          const mat = bulb.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.55 + 0.65 * Math.sin(elapsed * 4.5 + idx * 0.9);
        });
        this.lobbyBeaconOrbs.forEach((orb, idx) => {
          orb.rotation.y = elapsed * (idx % 2 === 0 ? 1.4 : -1.2);
          const sc = 1 + Math.sin(elapsed * 3.2 + idx * 1.1) * 0.08;
          orb.scale.setScalar(sc);
        });
        this.updateEffects(dt, dt);
        this.updateSnowPoints(this.lobbySnowPoints, dt, 56);
        if (this.lobbyRelicAnchor) {
          this.lobbyRelicAnchor.rotation.y = elapsed * 0.7;
        }
        for (const mixer of this.externalMixers) {
          mixer.update(dt);
        }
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

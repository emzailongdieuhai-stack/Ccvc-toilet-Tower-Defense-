import * as THREE from 'three';
import { ENEMIES, UNITS } from './catalog';
import { ProceduralTextures } from './textures';
import { EnemyType, UnitId } from './types';

export interface AnimatedUnitRig {
  group: THREE.Group;
  headTurret: THREE.Group;
  weaponPivot: THREE.Group;
  upgradeRings: THREE.Mesh[];
  starPips: THREE.Mesh[];
  auraBase: THREE.Mesh;
  form2Group?: THREE.Group;
  wingLeft?: THREE.Group;
  wingRight?: THREE.Group;
  sacredBeasts?: THREE.Group[];
  whiteDragonGroup?: THREE.Group;
  whiteDragonSegments?: THREE.Group[];
  whiteDragonPearl?: THREE.Mesh;
  djSpeakers?: THREE.Group[];
  djHead?: THREE.Group;
  fanRotors?: THREE.Object3D[];
  fanCore?: THREE.Mesh;
  fanJetFlames?: THREE.Mesh[];
  glitchRings?: THREE.Object3D[];
  glitchOrbitShards?: THREE.Object3D[];
  glitchCore?: THREE.Mesh;
  glitchWings?: THREE.Object3D[];
  santaErrorRings?: THREE.Object3D[];
  santaErrorShards?: THREE.Object3D[];
  santaErrorCore?: THREE.Mesh;
  santaErrorBell?: THREE.Group;
  santaErrorHead?: THREE.Group;
}

export interface AnimatedEnemyRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
  thrusters: THREE.Mesh[];
  bodyMeshes: THREE.Mesh[];
}

export interface CommanderRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  headGroup: THREE.Group;
  auraRing: THREE.Mesh;
  pulseWaveMesh: THREE.Mesh;
}

// --- Shared Geometry Cache (Zero redundant GPU allocations!) ---
const GEO = {
  shadowPlane: new THREE.PlaneGeometry(1.6, 1.6),
  leg: (() => {
    const g = new THREE.BoxGeometry(0.24, 0.68, 0.26);
    g.translate(0, -0.34, 0);
    return g;
  })(),
  arm: (() => {
    const g = new THREE.BoxGeometry(0.2, 0.64, 0.22);
    g.translate(0, -0.26, 0);
    return g;
  })(),
  cmdTorso: new THREE.BoxGeometry(0.68, 0.78, 0.42),
  cmdShirt: new THREE.BoxGeometry(0.24, 0.56, 0.06),
  cmdTie: new THREE.BoxGeometry(0.1, 0.42, 0.08),
  cmdBadge: new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12),
  cmdPack: new THREE.BoxGeometry(0.48, 0.56, 0.24),
  cmdGauntlet: new THREE.CylinderGeometry(0.14, 0.16, 0.28, 10),
  camHead: new THREE.BoxGeometry(0.46, 0.38, 0.62),
  camVisor: new THREE.BoxGeometry(0.52, 0.1, 0.22),
  camLensRing: new THREE.CylinderGeometry(0.16, 0.18, 0.18, 12),
  camLensGlass: new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12),
  cmdAura: new THREE.RingGeometry(4.35, 4.5, 40),
  cmdPulse: new THREE.RingGeometry(0.5, 1.1, 32),

  // Unit shared geometries
  unitLeg: new THREE.BoxGeometry(0.22, 0.54, 0.24),
  unitTorso: new THREE.BoxGeometry(0.62, 0.72, 0.38),
  unitTie: new THREE.BoxGeometry(0.1, 0.44, 0.06),
  unitCore: new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14),
  unitPauldron: new THREE.BoxGeometry(0.32, 0.26, 0.44),
  unitJet: new THREE.CylinderGeometry(0.1, 0.14, 0.54, 10),
  unitArm: new THREE.BoxGeometry(0.18, 0.18, 0.54),
  unitBarrel: new THREE.CylinderGeometry(0.08, 0.11, 0.46, 10),
  unitBarrelTip: new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10),
  unitOffArm: new THREE.BoxGeometry(0.18, 0.48, 0.18),
  unitOffBarrel: new THREE.CylinderGeometry(0.075, 0.1, 0.44, 10),
  speakerBox: new THREE.BoxGeometry(0.56, 0.48, 0.44),
  speakerCone: new THREE.TorusGeometry(0.17, 0.045, 8, 16),
  speakerWoofer: new THREE.SphereGeometry(0.13, 10, 8),
  speakerSide: new THREE.BoxGeometry(0.24, 0.32, 0.28),
  tvBox: new THREE.BoxGeometry(0.72, 0.48, 0.38),
  tvScreen: new THREE.PlaneGeometry(0.6, 0.38),
  tvSideBox: new THREE.BoxGeometry(0.42, 0.34, 0.24),
  tvSideScreen: new THREE.PlaneGeometry(0.34, 0.25),
  tvAntenna: new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6),
  drillCone: new THREE.ConeGeometry(0.22, 0.62, 12),
  clockFace: new THREE.CylinderGeometry(0.36, 0.36, 0.18, 18),
  clockGear: new THREE.TorusGeometry(0.48, 0.05, 8, 18),
  starPip: new THREE.OctahedronGeometry(0.085, 0),
  pedestal: new THREE.CylinderGeometry(0.68, 0.78, 0.14, 16),
  auraBase: new THREE.RingGeometry(0.76, 0.88, 24),
  haloRing: new THREE.TorusGeometry(0.64, 0.04, 8, 22),

  // Sở Hiên Viên (Secret) shared geometries
  taiChiDisc: new THREE.CircleGeometry(1.12, 32),
  taiChiBackHalo: new THREE.CircleGeometry(0.82, 32),
  shvHairCrown: new THREE.SphereGeometry(0.34, 12, 10),
  shvHairSpike: new THREE.ConeGeometry(0.11, 0.36, 6),
  shvHairMane: new THREE.BoxGeometry(0.62, 0.56, 0.22),
  shvBeard: new THREE.BoxGeometry(0.24, 0.11, 0.08),
  shvMustache: new THREE.BoxGeometry(0.28, 0.055, 0.08),
  shvSkirt: new THREE.CylinderGeometry(0.34, 0.44, 0.44, 12),
  shvBelt: new THREE.TorusGeometry(0.35, 0.045, 6, 16),
  shvNecklace: new THREE.TorusGeometry(0.24, 0.04, 6, 14),
  shvPortraitCrest: new THREE.PlaneGeometry(0.72, 0.88),
  shvCrestFrame: new THREE.BoxGeometry(0.8, 0.96, 0.06),
  shvRelicShaft: new THREE.CylinderGeometry(0.045, 0.06, 1.48, 10),
  shvRelicGuard: new THREE.TorusGeometry(0.24, 0.048, 8, 16, Math.PI * 1.25),
  shvRelicBlade: new THREE.ConeGeometry(0.12, 0.52, 6),

  // Trường Sinh Điếu Đế (Divine) shared geometries
  divineBackHalo: new THREE.CircleGeometry(1.02, 36),
  tsddTunic: new THREE.CylinderGeometry(0.32, 0.38, 0.62, 12),
  tsddButton: new THREE.BoxGeometry(0.12, 0.025, 0.04),
  tsddHairPart: new THREE.SphereGeometry(0.21, 10, 8),
  tsddRodShaft: new THREE.CylinderGeometry(0.032, 0.045, 1.85, 10),
  tsddRodReel: new THREE.OctahedronGeometry(0.16, 1),
  tsddRodTip: new THREE.ConeGeometry(0.07, 0.24, 6),
  tsddLine: new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6),

  // Sở Tân (Super Divine) shared geometries
  soTanChestPatch: new THREE.PlaneGeometry(0.42, 0.52),
  soTanCoatSide: new THREE.BoxGeometry(0.16, 0.68, 0.4),
  soTanCosmicHalo: new THREE.CircleGeometry(1.18, 40),
  soTanSweptHair: new THREE.ConeGeometry(0.15, 0.42, 7),

  // Sở Tân Form 2: Radiant White Wings & Tứ Thánh Thú shared geometries
  wingFeatherLong: new THREE.BoxGeometry(0.78, 0.14, 0.045),
  wingFeatherTip: new THREE.ConeGeometry(0.08, 0.34, 5),
  wingPinion: new THREE.BoxGeometry(0.52, 0.11, 0.04),
  wingJoint: new THREE.SphereGeometry(0.12, 10, 8),
  beastAuraRing: new THREE.TorusGeometry(0.32, 0.032, 6, 18),
  beastCore: new THREE.SphereGeometry(0.17, 10, 8),
  beastSnout: new THREE.BoxGeometry(0.16, 0.11, 0.18),
  beastHorn: new THREE.ConeGeometry(0.042, 0.22, 6),
  beastSegment: new THREE.SphereGeometry(0.11, 8, 6),
  beastWingBlade: new THREE.BoxGeometry(0.44, 0.04, 0.16),
  beastShell: new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),

  // Long Điếu Thiên & Bạch Long (White Dragon) shared geometries
  ldtTorsoBare: new THREE.BoxGeometry(0.48, 0.62, 0.3),
  ldtAbTile: new THREE.BoxGeometry(0.14, 0.1, 0.06),
  ldtSash: new THREE.CylinderGeometry(0.29, 0.31, 0.16, 12),
  ldtHaoriPanel: new THREE.BoxGeometry(0.2, 0.72, 0.36),
  ldtHaoriBack: new THREE.BoxGeometry(0.54, 0.72, 0.12),
  ldtLapel: new THREE.BoxGeometry(0.08, 0.74, 0.08),
  ldtSleeve: new THREE.BoxGeometry(0.24, 0.46, 0.24),
  ldtShoulderCrest: new THREE.CylinderGeometry(0.14, 0.16, 0.06, 10),
  ldtSlipper: new THREE.BoxGeometry(0.22, 0.11, 0.32),
  ldtPonytail: new THREE.ConeGeometry(0.14, 0.52, 8),
  ldtReelDisc: new THREE.CylinderGeometry(0.17, 0.17, 0.07, 16),
  ldtReelInner: new THREE.CylinderGeometry(0.08, 0.08, 0.09, 12),
  wdHead: new THREE.BoxGeometry(0.38, 0.28, 0.44),
  wdSnout: new THREE.BoxGeometry(0.24, 0.16, 0.32),
  wdJaw: new THREE.BoxGeometry(0.2, 0.08, 0.26),
  wdHorn: new THREE.ConeGeometry(0.052, 0.48, 7),
  wdWhisker: new THREE.CylinderGeometry(0.012, 0.004, 0.44, 6),
  wdSpine: new THREE.ConeGeometry(0.06, 0.22, 5),
  wdBodySeg: new THREE.SphereGeometry(0.2, 12, 10),
  wdTailFin: new THREE.ConeGeometry(0.18, 0.48, 5),
  wdPearl: new THREE.SphereGeometry(0.14, 14, 12),

  // Dj Tv Man (Booster) shared geometries
  djStageLower: new THREE.BoxGeometry(2.55, 0.16, 1.38),
  djStageUpper: new THREE.BoxGeometry(2.26, 0.12, 1.16),
  djShoeTrim: new THREE.BoxGeometry(0.25, 0.06, 0.29),
  djCoatSkirt: new THREE.BoxGeometry(0.32, 0.48, 0.4),
  djCollar: new THREE.BoxGeometry(0.16, 0.24, 0.38),
  djBelt: new THREE.BoxGeometry(0.66, 0.09, 0.41),
  djWristCuff: new THREE.TorusGeometry(0.12, 0.042, 8, 16),
  djTvChassis: new THREE.BoxGeometry(0.62, 0.46, 0.4),
  djTvBezel: new THREE.BoxGeometry(0.56, 0.4, 0.04),
  djTvScreen: new THREE.PlaneGeometry(0.5, 0.34),
  djHeadband: new THREE.TorusGeometry(0.34, 0.055, 8, 18, Math.PI),
  djEarcup: new THREE.CylinderGeometry(0.15, 0.15, 0.12, 14),
  djSpkCabinet: new THREE.BoxGeometry(0.64, 0.96, 0.46),
  djSpkFrame: new THREE.BoxGeometry(0.68, 1.0, 0.08),
  djOctoRim: new THREE.TorusGeometry(0.21, 0.042, 6, 8),
  djOctoDome: new THREE.CylinderGeometry(0.13, 0.17, 0.1, 8),
  djTweeterRim: new THREE.TorusGeometry(0.095, 0.024, 6, 8),
  djTweeterDome: new THREE.CylinderGeometry(0.055, 0.075, 0.07, 8),
  djThrusterTop: new THREE.CylinderGeometry(0.2, 0.18, 0.06, 14),
  djThrusterMid: new THREE.CylinderGeometry(0.16, 0.15, 0.05, 14),
  djThrusterLow: new THREE.CylinderGeometry(0.12, 0.09, 0.045, 14),

  // Titan Fanman (Người Quạt Khổng Lồ) shared geometries
  tfBoot: new THREE.BoxGeometry(0.32, 0.14, 0.36),
  tfLegBlock: new THREE.BoxGeometry(0.28, 0.56, 0.3),
  tfTasset: new THREE.BoxGeometry(0.31, 0.36, 0.34),
  tfCyanBar: new THREE.BoxGeometry(0.3, 0.036, 0.32),
  tfCyanVert: new THREE.BoxGeometry(0.036, 0.28, 0.04),
  tfCyanHip: new THREE.BoxGeometry(0.24, 0.036, 0.04),
  tfTorso: new THREE.BoxGeometry(0.72, 0.72, 0.44),
  tfChestPlate: new THREE.BoxGeometry(0.54, 0.48, 0.08),
  tfOrangeBelt: new THREE.BoxGeometry(0.75, 0.08, 0.46),
  tfBeltBuckle: new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14),
  tfOrangeStripe: new THREE.BoxGeometry(0.28, 0.04, 0.46),
  tfOrangeArmStripe: new THREE.BoxGeometry(0.22, 0.035, 0.24),
  tfCoreRing: new THREE.TorusGeometry(0.18, 0.042, 8, 16),
  tfCoreDisc: new THREE.CylinderGeometry(0.15, 0.15, 0.08, 18),
  tfCoreClaw: new THREE.BoxGeometry(0.075, 0.11, 0.07),
  tfJetHousing: new THREE.BoxGeometry(0.58, 0.56, 0.38),
  tfJetPod: new THREE.CylinderGeometry(0.12, 0.13, 0.64, 12),
  tfJetNozzle: new THREE.CylinderGeometry(0.09, 0.12, 0.12, 10),
  tfJetFlame: new THREE.ConeGeometry(0.095, 0.34, 8),
  tfRadFrame: new THREE.BoxGeometry(0.24, 0.86, 0.14),
  tfRadGrille: new THREE.BoxGeometry(0.16, 0.64, 0.155),
  tfRadNode: new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12),
  tfHeadOctoFrame: new THREE.TorusGeometry(0.41, 0.085, 6, 8),
  tfHeadBack: new THREE.CylinderGeometry(0.42, 0.42, 0.26, 8),
  tfHeadCyanRim: new THREE.TorusGeometry(0.34, 0.03, 6, 16),
  tfFanHub: new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12),
  tfFanBlade: new THREE.BoxGeometry(0.095, 0.26, 0.024),
  tfCageOuter: new THREE.TorusGeometry(0.39, 0.042, 8, 22),
  tfCageInner: new THREE.TorusGeometry(0.19, 0.024, 6, 16),
  tfCageSpoke: new THREE.BoxGeometry(0.03, 0.76, 0.03),
  tfCageHub: new THREE.CylinderGeometry(0.085, 0.095, 0.08, 12),
  tfCageDrum: new THREE.CylinderGeometry(0.34, 0.34, 0.16, 18),
  tfStaffPole: new THREE.CylinderGeometry(0.036, 0.042, 1.85, 10),
  tfStaffGrip: new THREE.CylinderGeometry(0.058, 0.058, 0.44, 10),
  tfStaffCap: new THREE.CylinderGeometry(0.16, 0.16, 0.045, 14),

  // Glitch Converter (Máy Chuyển Đổi Lỗi Thời Gian) shared geometries
  gcBoot: new THREE.BoxGeometry(0.32, 0.14, 0.38),
  gcShin: new THREE.BoxGeometry(0.24, 0.54, 0.28),
  gcKneeGuard: new THREE.OctahedronGeometry(0.14, 0),
  gcThigh: new THREE.BoxGeometry(0.27, 0.36, 0.3),
  gcWaist: new THREE.CylinderGeometry(0.29, 0.26, 0.22, 8),
  gcTorso: new THREE.BoxGeometry(0.74, 0.72, 0.44),
  gcChestPrism: new THREE.CylinderGeometry(0.26, 0.2, 0.12, 6),
  gcCoreOcta: new THREE.OctahedronGeometry(0.17, 0),
  gcGyroOuter: new THREE.TorusGeometry(0.28, 0.032, 8, 20),
  gcGyroInner: new THREE.TorusGeometry(0.19, 0.024, 6, 16),
  gcBackGyro: new THREE.TorusGeometry(0.62, 0.042, 8, 24),
  gcBackHub: new THREE.CylinderGeometry(0.28, 0.32, 0.28, 8),
  gcWingBlade: new THREE.BoxGeometry(0.14, 1.05, 0.36),
  gcWingFin: new THREE.BoxGeometry(0.08, 0.58, 0.16),
  gcGlitchCube: new THREE.BoxGeometry(0.13, 0.13, 0.13),
  gcHeadHelm: new THREE.CylinderGeometry(0.29, 0.26, 0.4, 8),
  gcVisorStrip: new THREE.BoxGeometry(0.42, 0.11, 0.14),
  gcAntenna: new THREE.ConeGeometry(0.045, 0.38, 6),
  gcShoulderPod: new THREE.BoxGeometry(0.34, 0.28, 0.34),
  gcEmitterBell: new THREE.CylinderGeometry(0.34, 0.14, 0.48, 12, 1, true),
  gcEmitterRing: new THREE.TorusGeometry(0.32, 0.035, 8, 18),
  gcEmitterLens: new THREE.OctahedronGeometry(0.13, 0),

  // Santa Tv Man (Error???!!) ultra-detailed shared geometries
  seBootFoot: new THREE.BoxGeometry(0.34, 0.15, 0.44),
  seBootShaft: new THREE.BoxGeometry(0.32, 0.34, 0.34),
  seBootCuff: new THREE.BoxGeometry(0.35, 0.11, 0.37),
  seBuckleFrame: new THREE.BoxGeometry(0.15, 0.11, 0.055),
  seBucklePin: new THREE.BoxGeometry(0.08, 0.04, 0.065),
  seBeltStrap: new THREE.BoxGeometry(0.78, 0.11, 0.47),
  seSashStrap: new THREE.BoxGeometry(0.16, 0.94, 0.46),
  seCoatCore: new THREE.BoxGeometry(0.72, 0.78, 0.44),
  seCoatTailBack: new THREE.BoxGeometry(0.74, 0.56, 0.1),
  seCoatTailSide: new THREE.BoxGeometry(0.14, 0.56, 0.4),
  seCoatLapel: new THREE.BoxGeometry(0.24, 0.68, 0.1),
  seFurRuff: new THREE.SphereGeometry(0.15, 10, 8),
  seFurSpike: new THREE.ConeGeometry(0.08, 0.24, 6),
  seSleeve: new THREE.BoxGeometry(0.3, 0.44, 0.32),
  seGauntlet: new THREE.BoxGeometry(0.33, 0.28, 0.35),
  seBellBody: new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.34),
      new THREE.Vector2(0.09, 0.32),
      new THREE.Vector2(0.12, 0.22),
      new THREE.Vector2(0.16, 0.11),
      new THREE.Vector2(0.24, 0.01),
      new THREE.Vector2(0.21, -0.02),
      new THREE.Vector2(0.14, 0.09),
      new THREE.Vector2(0.01, 0.26),
    ],
    18,
  ),
  seBellHandle: new THREE.BoxGeometry(0.06, 0.28, 0.06),
  seBellClapper: new THREE.SphereGeometry(0.065, 10, 8),
  seTvChassis: new THREE.BoxGeometry(0.86, 0.6, 0.48),
  seTvBezel: new THREE.BoxGeometry(0.78, 0.52, 0.06),
  seTvScreen: new THREE.PlaneGeometry(0.7, 0.44),
  seTvSideMonitor: new THREE.BoxGeometry(0.38, 0.34, 0.22),
  seTvSideScreen: new THREE.PlaneGeometry(0.28, 0.24),
  seHornSeg: new THREE.CylinderGeometry(0.065, 0.085, 0.2, 8),
  seHornTip: new THREE.ConeGeometry(0.055, 0.24, 8),
  seBackHaloOuter: new THREE.TorusGeometry(0.95, 0.045, 8, 28),
  seBackHaloInner: new THREE.TorusGeometry(0.68, 0.032, 8, 24),
  seScythePole: new THREE.CylinderGeometry(0.042, 0.052, 2.05, 10),
  seScytheBlade: new THREE.BoxGeometry(0.16, 0.78, 0.05),
  seScytheEdge: new THREE.ConeGeometry(0.12, 0.62, 5),
  seErrorCube: new THREE.BoxGeometry(0.14, 0.14, 0.14),

  // Enemy shared geometries
  bowl: new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.28, 0.14),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.46, 0.62),
      new THREE.Vector2(0.5, 0.85),
      new THREE.Vector2(0.42, 0.88),
      new THREE.Vector2(0.36, 0.66),
      new THREE.Vector2(0.0, 0.56),
    ],
    14,
  ),
  seat: new THREE.TorusGeometry(0.44, 0.075, 8, 16),
  tank: new THREE.BoxGeometry(0.76, 0.68, 0.32),
  lid: new THREE.BoxGeometry(0.82, 0.08, 0.38),
  lever: new THREE.BoxGeometry(0.14, 0.05, 0.05),
  neck: new THREE.CylinderGeometry(0.14, 0.18, 0.32, 10),
  head: new THREE.SphereGeometry(0.28, 12, 10),
  eye: new THREE.SphereGeometry(0.045, 6, 6),
  mouth: new THREE.BoxGeometry(0.14, 0.09, 0.05),
  headband: new THREE.TorusGeometry(0.27, 0.04, 6, 14),
  helmet: new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
  pod: new THREE.CylinderGeometry(0.11, 0.14, 0.54, 8),
  flame: new THREE.ConeGeometry(0.1, 0.32, 6),
  shades: new THREE.BoxGeometry(0.36, 0.08, 0.08),
  astroHalo: new THREE.TorusGeometry(0.68, 0.06, 8, 20),
  hpBg: new THREE.PlaneGeometry(1.15, 0.13),
  hpFill: (() => {
    const g = new THREE.PlaneGeometry(1.07, 0.085);
    g.translate(1.07 / 2, 0, 0);
    return g;
  })(),

  // Christmas unit & enemy shared geometries
  santaHatCone: new THREE.ConeGeometry(0.26, 0.44, 10),
  santaHatBrim: new THREE.TorusGeometry(0.25, 0.065, 6, 14),
  santaPom: new THREE.SphereGeometry(0.08, 8, 6),
  snowGlobeDome: new THREE.SphereGeometry(0.56, 14, 12),
  snowBoard: new THREE.BoxGeometry(0.54, 0.07, 1.48),
  xmasHorn: new THREE.ConeGeometry(0.085, 0.48, 8),
  xmasWreath: new THREE.TorusGeometry(0.46, 0.075, 8, 18),
  xmasGiftBox: new THREE.BoxGeometry(0.36, 0.34, 0.36),
  frostHammerShaft: new THREE.CylinderGeometry(0.055, 0.065, 1.4, 8),
  frostHammerHead: new THREE.BoxGeometry(0.52, 0.36, 0.36),
};

// Shared Material Cache
const sharedMatCache = new Map<string, THREE.Material>();

function getMat(key: string, factory: () => THREE.Material): THREE.Material {
  let m = sharedMatCache.get(key);
  if (!m) {
    m = factory();
    sharedMatCache.set(key, m);
  }
  return m;
}

function addContactShadow(parent: THREE.Group, scale: number, shadowTex: THREE.Texture, y = 0.02) {
  const mat = getMat('contact_shadow', () =>
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  const mesh = new THREE.Mesh(GEO.shadowPlane, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.scale.setScalar(scale);
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

export function buildCommanderModel(
  textures: ProceduralTextures,
  accentColorHex = '#38bdf8',
  isLocalPlayer = true,
): CommanderRig {
  const group = new THREE.Group();
  addContactShadow(group, 1.35, textures.contactShadow, 0.025);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const suitMat = getMat('cmd_suit', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.12,
    }),
  );
  const shirtMat = getMat('cmd_shirt', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );
  const accentMat = getMat(`cmd_accent_${accentColorHex}`, () =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentColorHex),
      emissive: new THREE.Color(accentColorHex),
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.6,
    }),
  );
  const metalMat = getMat('shared_metal', () =>
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: textures.metalPlate,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );

  const leftLeg = new THREE.Mesh(GEO.leg, suitMat);
  leftLeg.position.set(-0.18, 0.68, 0);
  leftLeg.castShadow = isLocalPlayer;
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(GEO.leg, suitMat);
  rightLeg.position.set(0.18, 0.68, 0);
  rightLeg.castShadow = isLocalPlayer;
  bodyPivot.add(rightLeg);

  const torso = new THREE.Mesh(GEO.cmdTorso, suitMat);
  torso.position.y = 1.07;
  torso.castShadow = isLocalPlayer;
  bodyPivot.add(torso);

  const shirt = new THREE.Mesh(GEO.cmdShirt, shirtMat);
  shirt.position.set(0, 1.12, 0.21);
  bodyPivot.add(shirt);

  const tie = new THREE.Mesh(GEO.cmdTie, accentMat);
  tie.position.set(0, 1.08, 0.23);
  bodyPivot.add(tie);

  const badge = new THREE.Mesh(GEO.cmdBadge, accentMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0.19, 1.24, 0.21);
  bodyPivot.add(badge);

  const pack = new THREE.Mesh(GEO.cmdPack, metalMat);
  pack.position.set(0, 1.12, -0.28);
  bodyPivot.add(pack);

  const leftArm = new THREE.Mesh(GEO.arm, suitMat);
  leftArm.position.set(-0.46, 1.36, 0);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Mesh(GEO.arm, suitMat);
  rightArm.position.set(0.46, 1.36, 0);
  bodyPivot.add(rightArm);

  const gauntlet = new THREE.Mesh(GEO.cmdGauntlet, accentMat);
  gauntlet.position.set(0, -0.44, 0.04);
  rightArm.add(gauntlet);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  bodyPivot.add(headGroup);

  const camBody = new THREE.Mesh(GEO.camHead, metalMat);
  camBody.position.set(0, 0.2, 0.04);
  camBody.castShadow = isLocalPlayer;
  headGroup.add(camBody);

  const camVisor = new THREE.Mesh(GEO.camVisor, suitMat);
  camVisor.position.set(0, 0.39, 0.28);
  headGroup.add(camVisor);

  const lensRing = new THREE.Mesh(GEO.camLensRing, suitMat);
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.set(0, 0.2, 0.38);
  headGroup.add(lensRing);

  const lensGlass = new THREE.Mesh(GEO.camLensGlass, accentMat);
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.set(0, 0.2, 0.46);
  headGroup.add(lensGlass);

  const auraRing = new THREE.Mesh(
    GEO.cmdAura,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColorHex),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  group.add(auraRing);

  const pulseWaveMesh = new THREE.Mesh(
    GEO.cmdPulse,
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  pulseWaveMesh.rotation.x = -Math.PI / 2;
  pulseWaveMesh.position.y = 0.09;
  pulseWaveMesh.visible = false;
  group.add(pulseWaveMesh);

  return {
    group,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    auraRing,
    pulseWaveMesh,
  };
}

export function buildUnitModel(unitId: UnitId, textures: ProceduralTextures): AnimatedUnitRig {
  const def = UNITS[unitId];
  const group = new THREE.Group();
  const isTitan =
    unitId === 'so_hien_vien' ||
    unitId === 'truong_sinh_dieu_de' ||
    unitId === 'long_dieu_thien' ||
    unitId === 'so_tan' ||
    unitId === 'titan_fanman' ||
    unitId === 'glitch_converter' ||
    unitId === 'santa_tv_man_error' ||
    unitId.includes('titan') ||
    unitId.includes('overlord') ||
    unitId.includes('watchman') ||
    unitId.includes('executioner') ||
    unitId.includes('crocodilo');
  const isLarge = unitId.includes('large') || unitId.includes('cinemaman');
  const scaleFactor =
    unitId === 'santa_tv_man_error'
      ? 1.56
      : unitId === 'so_tan'
        ? 1.52
        : unitId === 'long_dieu_thien' || unitId === 'titan_fanman' || unitId === 'glitch_converter'
          ? 1.48
          : unitId === 'truong_sinh_dieu_de'
            ? 1.45
            : unitId === 'dj_tv_man'
              ? 1.18
              : isTitan
                ? 1.4
                : isLarge
                  ? 1.18
                  : 0.96;

  addContactShadow(group, 1.3 * scaleFactor, textures.contactShadow, 0.022);

  const baseMat = getMat('unit_pedestal', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    }),
  );
  const accentColor = new THREE.Color(def.accentColor);
  const glowMat = getMat(`unit_glow_${def.accentColor}`, () =>
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.4,
    }),
  );
  const starMat = getMat('unit_star', () =>
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.8,
    }),
  );

  const pedestal = new THREE.Mesh(GEO.pedestal, baseMat);
  pedestal.scale.set(scaleFactor, 1, scaleFactor);
  pedestal.position.y = 0.07;
  pedestal.receiveShadow = true;
  pedestal.visible = unitId !== 'dj_tv_man';
  group.add(pedestal);

  const auraBase = new THREE.Mesh(
    unitId === 'so_hien_vien' ||
      unitId === 'truong_sinh_dieu_de' ||
      unitId === 'long_dieu_thien' ||
      unitId === 'so_tan' ||
      unitId === 'titan_fanman' ||
      unitId === 'glitch_converter' ||
      unitId === 'santa_tv_man_error'
      ? GEO.taiChiDisc
      : GEO.auraBase,
    unitId === 'santa_tv_man_error'
      ? getMat('unit_aura_santa_error', () =>
          new THREE.MeshBasicMaterial({
            map: textures.santaErrorSeal,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.96,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        )
      : unitId === 'so_tan'
        ? getMat('unit_aura_super_divine', () =>
            new THREE.MeshBasicMaterial({
              map: textures.cosmicHalo,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.94,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          )
        : unitId === 'glitch_converter'
          ? getMat('unit_aura_glitch_converter', () =>
              new THREE.MeshBasicMaterial({
                map: textures.glitchConverterSeal,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.94,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              }),
            )
          : unitId === 'titan_fanman'
            ? getMat('unit_aura_titan_fanman', () =>
                new THREE.MeshBasicMaterial({
                  map: textures.titanFanSeal,
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.92,
                  blending: THREE.AdditiveBlending,
                  depthWrite: false,
                }),
              )
        : unitId === 'long_dieu_thien'
          ? getMat('unit_aura_long_dieu_thien', () =>
              new THREE.MeshBasicMaterial({
                map: textures.whiteDragonSeaSeal,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.92,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              }),
            )
          : unitId === 'truong_sinh_dieu_de'
            ? getMat('unit_aura_divine', () =>
                new THREE.MeshBasicMaterial({
                  map: textures.divineMandala,
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.88,
                  blending: THREE.AdditiveBlending,
                  depthWrite: false,
                }),
              )
            : unitId === 'so_hien_vien'
              ? getMat('unit_aura_taichi', () =>
                  new THREE.MeshBasicMaterial({
                    map: textures.taiChiSeal,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.78,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                  }),
                )
              : getMat(`unit_aura_${def.accentColor}`, () =>
              new THREE.MeshBasicMaterial({
                color: accentColor,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.55,
                depthWrite: false,
              }),
            ),
  );
  auraBase.scale.setScalar(scaleFactor);
  auraBase.rotation.x = -Math.PI / 2;
  auraBase.position.y = 0.032;
  group.add(auraBase);

  const upgradeRings: THREE.Mesh[] = [];
  const starPips: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const pip = new THREE.Mesh(GEO.starPip, starMat);
    const angle = ((i - 2) / 5) * Math.PI * 0.85 + Math.PI / 2;
    pip.position.set(
      Math.cos(angle) * 0.76 * scaleFactor,
      0.22,
      Math.sin(angle) * 0.76 * scaleFactor,
    );
    pip.visible = i === 0;
    group.add(pip);
    starPips.push(pip);
  }

  const headTurret = new THREE.Group();
  headTurret.position.y = 0.14;
  headTurret.scale.setScalar(scaleFactor);
  group.add(headTurret);

  const isEmerald =
    unitId.includes('clover') ||
    unitId.includes('leprechaun') ||
    unitId.includes('pot_o_gold') ||
    unitId.includes('crocodilo');
  const isChristmas = def.eventTag === 'Christmas';
  const isNightmare = def.eventTag === 'Nightmare';

  const suitKey =
    isNightmare
      ? unitId.includes('blood') || unitId.includes('reaper') || unitId.includes('dread')
        ? 'suit_nm_crimson'
        : 'suit_nm_void'
      : unitId.includes('krampus') || unitId === 'coal_cameraman'
        ? 'suit_krampus'
        : unitId === 'titan_yeti_tv_man' || unitId === 'snowglobe_tv_man' || unitId === 'northern_titan_clockman'
          ? 'suit_frost'
          : unitId.includes('santa') || unitId === 'nutcracker_cameraman' || unitId === 'jolly_cameraman'
            ? 'suit_crimson'
            : unitId.includes('speakerman') || unitId.includes('executioner')
              ? 'suit_crimson'
              : unitId.includes('tv') || unitId.includes('cinemaman') || unitId.includes('corrupted')
                ? 'suit_violet'
                : unitId.includes('clock')
                  ? 'suit_gold'
                  : isEmerald
                    ? 'suit_emerald'
                    : 'suit_navy';
  const suitHex =
    suitKey === 'suit_nm_crimson'
      ? 0x1a0612
      : suitKey === 'suit_nm_void'
        ? 0x0c0718
        : suitKey === 'suit_krampus'
          ? 0x1c070a
          : suitKey === 'suit_frost'
            ? 0x0c2d48
            : suitKey === 'suit_crimson'
              ? 0x450a0a
              : suitKey === 'suit_violet'
                ? 0x1e1b2e
                : suitKey === 'suit_gold'
                  ? 0x2d2208
                  : suitKey === 'suit_emerald'
                    ? 0x064e3b
                    : 0x172033;

  const suitMat = getMat(suitKey, () =>
    new THREE.MeshStandardMaterial({
      color: suitHex,
      roughness: isNightmare ? 0.52 : 0.78,
      metalness: isNightmare ? 0.42 : 0.15,
    }),
  );
  const metalKey =
    isNightmare
      ? unitId.includes('blood') || unitId.includes('reaper') || unitId.includes('sovereign')
        ? 'metal_nm_crimson'
        : unitId.includes('clock')
          ? 'metal_gold'
          : 'metal_nm_violet'
      : unitId === 'titan_yeti_tv_man' || unitId === 'snowglobe_tv_man' || unitId === 'northern_titan_clockman'
        ? 'metal_frost'
        : unitId.includes('krampus')
          ? 'metal_krampus'
          : unitId.includes('speakerman') || unitId.includes('executioner') || unitId.includes('santa')
            ? 'metal_red'
            : unitId.includes('clock') || unitId.includes('drill') || unitId.includes('pot_o_gold') || unitId === 'nutcracker_cameraman'
              ? 'metal_gold'
              : isEmerald
                ? 'metal_emerald'
                : 'shared_metal';
  const metalHex =
    metalKey === 'metal_nm_crimson'
      ? 0xe11d48
      : metalKey === 'metal_nm_violet'
        ? 0x7e22ce
        : metalKey === 'metal_frost'
          ? 0x7dd3fc
          : metalKey === 'metal_krampus'
            ? 0x991b1b
            : metalKey === 'metal_red'
          ? 0xdc2626
          : metalKey === 'metal_gold'
            ? 0xeab308
            : metalKey === 'metal_emerald'
              ? 0x10b981
              : 0x64748b;

  const metalMat = getMat(metalKey, () =>
    new THREE.MeshStandardMaterial({
      color: metalHex,
      map: textures.metalPlate,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );
  const darkMetalMat = getMat('dark_metal', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.85,
    }),
  );

  const isShv = unitId === 'so_hien_vien';
  if (isShv) {
    const skinMat = getMat('shv_skin', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf0be9f,
        roughness: 0.74,
        metalness: 0.04,
      }),
    );
    const hairMat = getMat('shv_hair', () =>
      new THREE.MeshStandardMaterial({
        color: 0x6b3a1f,
        roughness: 0.72,
        metalness: 0.08,
      }),
    );
    const skirtMat = getMat('shv_skirt', () =>
      new THREE.MeshStandardMaterial({
        color: 0x65a30d,
        roughness: 0.8,
        metalness: 0.06,
      }),
    );
    const ropeMat = getMat('shv_rope', () =>
      new THREE.MeshStandardMaterial({
        color: 0xd6d3d1,
        roughness: 0.85,
        metalness: 0.04,
      }),
    );
    const sacredGoldMat = getMat('shv_gold', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.45,
        map: textures.metalPlate,
        roughness: 0.18,
        metalness: 0.9,
      }),
    );
    const crestPortraitMat = getMat('shv_portrait_mat', () =>
      new THREE.MeshBasicMaterial({
        map: textures.soHienVienPortrait,
        side: THREE.DoubleSide,
      }),
    );

    const legL = new THREE.Mesh(GEO.unitLeg, skinMat);
    legL.position.set(-0.16, 0.27, 0);
    headTurret.add(legL);

    const legR = new THREE.Mesh(GEO.unitLeg, skinMat);
    legR.position.set(0.16, 0.27, 0);
    headTurret.add(legR);

    const skirt = new THREE.Mesh(GEO.shvSkirt, skirtMat);
    skirt.position.set(0, 0.56, 0);
    skirt.castShadow = true;
    headTurret.add(skirt);

    const belt = new THREE.Mesh(GEO.shvBelt, ropeMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0.76, 0);
    headTurret.add(belt);

    const torso = new THREE.Mesh(GEO.unitTorso, skinMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    headTurret.add(torso);

    const necklace = new THREE.Mesh(GEO.shvNecklace, darkMetalMat);
    necklace.rotation.x = Math.PI / 2.3;
    necklace.position.set(0, 1.26, 0.05);
    headTurret.add(necklace);

    // Weapon pivot holding Tam Thần Điếu Golden Relic
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.04, 0.06);
    headTurret.add(weaponPivot);

    const armMesh = new THREE.Mesh(GEO.unitArm, skinMat);
    armMesh.position.set(0, 0, 0.18);
    weaponPivot.add(armMesh);

    const relicShaft = new THREE.Mesh(GEO.shvRelicShaft, sacredGoldMat);
    relicShaft.rotation.set(Math.PI / 3.2, 0, 0.25);
    relicShaft.position.set(-0.08, 0.12, 0.42);
    relicShaft.castShadow = true;
    weaponPivot.add(relicShaft);

    const relicGuard = new THREE.Mesh(GEO.shvRelicGuard, sacredGoldMat);
    relicGuard.rotation.set(Math.PI / 2, 0.3, 0);
    relicGuard.position.set(-0.08, 0.02, 0.32);
    weaponPivot.add(relicGuard);

    const relicBlade = new THREE.Mesh(GEO.shvRelicBlade, glowMat);
    relicBlade.rotation.x = Math.PI / 3.2;
    relicBlade.position.set(-0.18, 0.55, 0.85);
    weaponPivot.add(relicBlade);

    const offArm = new THREE.Mesh(GEO.unitOffArm, skinMat);
    offArm.position.set(-0.42, 0.96, 0.06);
    headTurret.add(offArm);

    // Chibi Head + Spiky Brown Hair + Beard + Eyes
    const headMesh = new THREE.Mesh(GEO.shvHairCrown, skinMat);
    headMesh.position.set(0, 1.54, 0.02);
    headMesh.castShadow = true;
    headTurret.add(headMesh);

    const eyeL = new THREE.Mesh(GEO.eye, darkMetalMat);
    eyeL.position.set(-0.12, 1.56, 0.32);
    headTurret.add(eyeL);
    const eyeR = new THREE.Mesh(GEO.eye, darkMetalMat);
    eyeR.position.set(0.12, 1.56, 0.32);
    headTurret.add(eyeR);

    const mustache = new THREE.Mesh(GEO.shvMustache, hairMat);
    mustache.position.set(0, 1.45, 0.32);
    headTurret.add(mustache);

    const beard = new THREE.Mesh(GEO.shvBeard, hairMat);
    beard.position.set(0, 1.32, 0.31);
    headTurret.add(beard);

    const hairMane = new THREE.Mesh(GEO.shvHairMane, hairMat);
    hairMane.position.set(0, 1.48, -0.18);
    hairMane.castShadow = true;
    headTurret.add(hairMane);

    for (let s = 0; s < 5; s++) {
      const spike = new THREE.Mesh(GEO.shvHairSpike, hairMat);
      const ang = ((s - 2) / 2) * 0.65;
      spike.position.set(Math.sin(ang) * 0.24, 1.88 - Math.abs(s - 2) * 0.04, -0.02);
      spike.rotation.z = -ang;
      headTurret.add(spike);
    }

    // Sacred Dorsal Tai Chi Halo
    const taiChiHalo = new THREE.Mesh(
      GEO.taiChiBackHalo,
      getMat('shv_taichi_halo', () =>
        new THREE.MeshBasicMaterial({
          map: textures.taiChiSeal,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    taiChiHalo.position.set(0, 1.36, -0.44);
    headTurret.add(taiChiHalo);

    // Floating Secret Crest displaying the hero's attached artwork above his back halo
    const crestFrame = new THREE.Mesh(GEO.shvCrestFrame, sacredGoldMat);
    crestFrame.position.set(0, 2.38, -0.26);
    headTurret.add(crestFrame);

    const crestArtFront = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtFront.position.set(0, 0, 0.036);
    crestFrame.add(crestArtFront);

    const crestArtBack = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtBack.rotation.y = Math.PI;
    crestArtBack.position.set(0, 0, -0.036);
    crestFrame.add(crestArtBack);

    const haloRing = new THREE.Mesh(GEO.haloRing, sacredGoldMat);
    haloRing.scale.setScalar(scaleFactor);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.24;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
    };
  }

  if (unitId === 'truong_sinh_dieu_de') {
    const skinMat = getMat('tsdd_skin', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfde2d4,
        roughness: 0.7,
        metalness: 0.04,
      }),
    );
    const hairMat = getMat('tsdd_hair', () =>
      new THREE.MeshStandardMaterial({
        color: 0x3f434a,
        roughness: 0.65,
        metalness: 0.12,
      }),
    );
    const tunicMat = getMat('tsdd_tunic', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.58,
        metalness: 0.08,
      }),
    );
    const pantsMat = getMat('tsdd_pants', () =>
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        roughness: 0.75,
        metalness: 0.1,
      }),
    );
    const divineGoldMat = getMat('tsdd_gold', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xca8a04,
        emissiveIntensity: 0.5,
        map: textures.metalPlate,
        roughness: 0.16,
        metalness: 0.92,
      }),
    );
    const sapphireRodMat = getMat('tsdd_sapphire', () =>
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.18,
        metalness: 0.78,
      }),
    );
    const crestPortraitMat = getMat('tsdd_portrait_mat', () =>
      new THREE.MeshBasicMaterial({
        map: textures.truongSinhPortrait,
        side: THREE.DoubleSide,
      }),
    );

    const legL = new THREE.Mesh(GEO.unitLeg, pantsMat);
    legL.position.set(-0.16, 0.27, 0);
    headTurret.add(legL);

    const legR = new THREE.Mesh(GEO.unitLeg, pantsMat);
    legR.position.set(0.16, 0.27, 0);
    headTurret.add(legR);

    const tunic = new THREE.Mesh(GEO.tsddTunic, tunicMat);
    tunic.position.y = 0.88;
    tunic.castShadow = true;
    headTurret.add(tunic);

    const collar = new THREE.Mesh(GEO.shvBelt, divineGoldMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.setScalar(0.84);
    collar.position.set(0, 1.2, 0.01);
    headTurret.add(collar);

    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(GEO.tsddButton, divineGoldMat);
      btn.position.set(0, 1.08 - b * 0.12, 0.34);
      headTurret.add(btn);
    }

    // Weapon pivot holding the Sapphire Dragon-Lotus Immortal Fishing Rod
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.02, 0.06);
    headTurret.add(weaponPivot);

    const armMesh = new THREE.Mesh(GEO.unitArm, tunicMat);
    armMesh.position.set(0, 0, 0.18);
    weaponPivot.add(armMesh);

    const rodShaft = new THREE.Mesh(GEO.tsddRodShaft, sapphireRodMat);
    rodShaft.rotation.set(Math.PI / 2.8, 0, 0.22);
    rodShaft.position.set(-0.12, 0.18, 0.56);
    rodShaft.castShadow = true;
    weaponPivot.add(rodShaft);

    const lotusReel = new THREE.Mesh(GEO.tsddRodReel, glowMat);
    lotusReel.position.set(-0.04, 0.02, 0.28);
    weaponPivot.add(lotusReel);

    const rodTip = new THREE.Mesh(GEO.tsddRodTip, divineGoldMat);
    rodTip.rotation.x = Math.PI / 2.8;
    rodTip.position.set(-0.26, 0.58, 1.18);
    weaponPivot.add(rodTip);

    const divineLine = new THREE.Mesh(GEO.tsddLine, glowMat);
    divineLine.position.set(-0.28, 0.12, 1.25);
    weaponPivot.add(divineLine);

    const offArm = new THREE.Mesh(GEO.unitOffArm, tunicMat);
    offArm.position.set(-0.42, 0.94, 0.06);
    headTurret.add(offArm);

    // Chibi Head + Charcoal-Grey Parted Hair + Calm Smile
    const headMesh = new THREE.Mesh(GEO.shvHairCrown, skinMat);
    headMesh.position.set(0, 1.54, 0.02);
    headMesh.castShadow = true;
    headTurret.add(headMesh);

    const eyeL = new THREE.Mesh(GEO.eye, darkMetalMat);
    eyeL.position.set(-0.12, 1.55, 0.32);
    headTurret.add(eyeL);
    const eyeR = new THREE.Mesh(GEO.eye, darkMetalMat);
    eyeR.position.set(0.12, 1.55, 0.32);
    headTurret.add(eyeR);

    const browL = new THREE.Mesh(GEO.tsddButton, hairMat);
    browL.position.set(-0.12, 1.63, 0.31);
    browL.rotation.z = 0.1;
    headTurret.add(browL);
    const browR = new THREE.Mesh(GEO.tsddButton, hairMat);
    browR.position.set(0.12, 1.63, 0.31);
    browR.rotation.z = -0.1;
    headTurret.add(browR);

    const smile = new THREE.Mesh(GEO.tsddButton, hairMat);
    smile.position.set(0, 1.42, 0.32);
    headTurret.add(smile);

    const hairBack = new THREE.Mesh(GEO.shvHairMane, hairMat);
    hairBack.position.set(0, 1.56, -0.14);
    hairBack.castShadow = true;
    headTurret.add(hairBack);

    const hairPartL = new THREE.Mesh(GEO.tsddHairPart, hairMat);
    hairPartL.position.set(-0.16, 1.74, 0.04);
    hairPartL.scale.set(1.1, 0.78, 1.1);
    headTurret.add(hairPartL);

    const hairPartR = new THREE.Mesh(GEO.tsddHairPart, hairMat);
    hairPartR.position.set(0.16, 1.74, 0.04);
    hairPartR.scale.set(1.1, 0.78, 1.1);
    headTurret.add(hairPartR);

    for (let s = 0; s < 4; s++) {
      const spike = new THREE.Mesh(GEO.shvHairSpike, hairMat);
      const ang = ((s - 1.5) / 1.5) * 0.55;
      spike.position.set(Math.sin(ang) * 0.22, 1.88 - Math.abs(s - 1.5) * 0.03, -0.02);
      spike.rotation.z = -ang;
      headTurret.add(spike);
    }

    // Radiant Divine Lotus Mandala Halo behind his back
    const divineBackHalo = new THREE.Mesh(
      GEO.divineBackHalo,
      getMat('tsdd_divine_halo', () =>
        new THREE.MeshBasicMaterial({
          map: textures.divineMandala,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    divineBackHalo.position.set(0, 1.42, -0.46);
    headTurret.add(divineBackHalo);

    // Floating Divine Crest displaying the attached Trường Sinh Điếu Đế artwork
    const crestFrame = new THREE.Mesh(GEO.shvCrestFrame, divineGoldMat);
    crestFrame.position.set(0, 2.48, -0.26);
    headTurret.add(crestFrame);

    const crestArtFront = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtFront.position.set(0, 0, 0.036);
    crestFrame.add(crestArtFront);

    const crestArtBack = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtBack.rotation.y = Math.PI;
    crestArtBack.position.set(0, 0, -0.036);
    crestFrame.add(crestArtBack);

    const haloRing = new THREE.Mesh(GEO.haloRing, sapphireRodMat);
    haloRing.scale.setScalar(scaleFactor);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.24;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
    };
  }

  if (unitId === 'long_dieu_thien') {
    const skinMat = getMat('ldt_skin', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf7cbb4,
        roughness: 0.68,
        metalness: 0.04,
      }),
    );
    const silverHairMat = getMat('ldt_silver_hair', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.14,
        roughness: 0.42,
        metalness: 0.22,
      }),
    );
    const whiteHaoriMat = getMat('ldt_white_haori', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.52,
        metalness: 0.08,
      }),
    );
    const lapelBlackMat = getMat('ldt_lapel_black', () =>
      new THREE.MeshStandardMaterial({
        color: 0x18181b,
        roughness: 0.75,
        metalness: 0.15,
      }),
    );
    const redAccentMat = getMat('ldt_red_trim', () =>
      new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.25,
        roughness: 0.48,
        metalness: 0.2,
      }),
    );
    const charcoalPantsMat = getMat('ldt_pants', () =>
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.78,
        metalness: 0.1,
      }),
    );
    const goldDragonMat = getMat('ldt_gold', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        map: textures.metalPlate,
        roughness: 0.18,
        metalness: 0.9,
      }),
    );
    const rodWrapMat = getMat('ldt_rod_wrap', () =>
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        map: textures.metalPlate,
        roughness: 0.45,
        metalness: 0.65,
      }),
    );
    const dragonScaleMat = getMat('ldt_white_dragon_scale', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.55,
      }),
    );
    const dragonBellyMat = getMat('ldt_white_dragon_belly', () =>
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x0284c7,
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.45,
      }),
    );
    const dragonCyanGlowMat = getMat('ldt_dragon_cyan_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.15,
        roughness: 0.15,
        metalness: 0.35,
      }),
    );
    const crestPortraitMat = getMat('ldt_portrait_mat', () =>
      new THREE.MeshBasicMaterial({
        map: textures.longDieuThienPortrait,
        side: THREE.DoubleSide,
      }),
    );

    // Legs, charcoal martial trousers & black-white slippers
    const legL = new THREE.Mesh(GEO.unitLeg, charcoalPantsMat);
    legL.position.set(-0.16, 0.3, 0);
    headTurret.add(legL);
    const legR = new THREE.Mesh(GEO.unitLeg, charcoalPantsMat);
    legR.position.set(0.16, 0.3, 0);
    headTurret.add(legR);

    const shoeL = new THREE.Mesh(GEO.ldtSlipper, lapelBlackMat);
    shoeL.position.set(-0.16, 0.06, 0.05);
    headTurret.add(shoeL);
    const shoeR = new THREE.Mesh(GEO.ldtSlipper, lapelBlackMat);
    shoeR.position.set(0.16, 0.06, 0.05);
    headTurret.add(shoeR);

    const sash = new THREE.Mesh(GEO.ldtSash, lapelBlackMat);
    sash.position.set(0, 0.62, 0.01);
    headTurret.add(sash);

    // Exposed muscular torso with 6-pack abs
    const bareTorso = new THREE.Mesh(GEO.ldtTorsoBare, skinMat);
    bareTorso.position.set(0, 0.94, 0.02);
    bareTorso.castShadow = true;
    headTurret.add(bareTorso);

    for (let row = 0; row < 3; row++) {
      for (const side of [-1, 1]) {
        const ab = new THREE.Mesh(GEO.ldtAbTile, skinMat);
        ab.position.set(side * 0.09, 1.04 - row * 0.12, 0.17);
        headTurret.add(ab);
      }
    }

    // Open white haori coat with black lapels, red inner hem & golden shoulder dragon crests
    const haoriBack = new THREE.Mesh(GEO.ldtHaoriBack, whiteHaoriMat);
    haoriBack.position.set(0, 0.92, -0.14);
    haoriBack.castShadow = true;
    headTurret.add(haoriBack);

    const haoriL = new THREE.Mesh(GEO.ldtHaoriPanel, whiteHaoriMat);
    haoriL.position.set(-0.22, 0.92, 0.03);
    headTurret.add(haoriL);
    const haoriR = new THREE.Mesh(GEO.ldtHaoriPanel, whiteHaoriMat);
    haoriR.position.set(0.22, 0.92, 0.03);
    headTurret.add(haoriR);

    const lapelL = new THREE.Mesh(GEO.ldtLapel, lapelBlackMat);
    lapelL.position.set(-0.14, 0.93, 0.21);
    headTurret.add(lapelL);
    const lapelR = new THREE.Mesh(GEO.ldtLapel, lapelBlackMat);
    lapelR.position.set(0.14, 0.93, 0.21);
    headTurret.add(lapelR);

    const redTrimL = new THREE.Mesh(GEO.tsddButton, redAccentMat);
    redTrimL.position.set(-0.22, 0.59, 0.2);
    redTrimL.rotation.z = 0.25;
    headTurret.add(redTrimL);
    const redTrimR = new THREE.Mesh(GEO.tsddButton, redAccentMat);
    redTrimR.position.set(0.22, 0.59, 0.2);
    redTrimR.rotation.z = -0.25;
    headTurret.add(redTrimR);

    const shoulderCrestL = new THREE.Mesh(GEO.ldtShoulderCrest, goldDragonMat);
    shoulderCrestL.position.set(-0.26, 1.27, 0.02);
    shoulderCrestL.rotation.z = 0.28;
    headTurret.add(shoulderCrestL);
    const shoulderCrestR = new THREE.Mesh(GEO.ldtShoulderCrest, goldDragonMat);
    shoulderCrestR.position.set(0.26, 1.27, 0.02);
    shoulderCrestR.rotation.z = -0.28;
    headTurret.add(shoulderCrestR);

    // Left sleeve/arm relaxed
    const offSleeve = new THREE.Mesh(GEO.ldtSleeve, whiteHaoriMat);
    offSleeve.position.set(-0.42, 1.0, 0.04);
    offSleeve.rotation.z = 0.16;
    headTurret.add(offSleeve);
    const offHand = new THREE.Mesh(GEO.eye, skinMat);
    offHand.scale.setScalar(1.8);
    offHand.position.set(-0.46, 0.76, 0.06);
    headTurret.add(offHand);

    // Weapon pivot holding his tall wrapped fishing rod with round reel
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.0, 0.06);
    headTurret.add(weaponPivot);

    const rightSleeve = new THREE.Mesh(GEO.ldtSleeve, whiteHaoriMat);
    rightSleeve.rotation.x = Math.PI / 2.6;
    rightSleeve.position.set(0, 0, 0.14);
    weaponPivot.add(rightSleeve);

    const rodShaft = new THREE.Mesh(GEO.tsddRodShaft, rodWrapMat);
    rodShaft.rotation.set(Math.PI / 4.2, 0, -0.08);
    rodShaft.position.set(0.08, 0.36, 0.42);
    rodShaft.castShadow = true;
    weaponPivot.add(rodShaft);

    const reelDisc = new THREE.Mesh(GEO.ldtReelDisc, lapelBlackMat);
    reelDisc.rotation.z = Math.PI / 2;
    reelDisc.position.set(0.08, -0.02, 0.28);
    weaponPivot.add(reelDisc);

    const reelCore = new THREE.Mesh(GEO.ldtReelInner, dragonCyanGlowMat);
    reelCore.rotation.z = Math.PI / 2;
    reelCore.position.set(0.08, -0.02, 0.28);
    weaponPivot.add(reelCore);

    const rodTip = new THREE.Mesh(GEO.tsddRodTip, goldDragonMat);
    rodTip.rotation.x = Math.PI / 4.2;
    rodTip.position.set(0.16, 1.16, 0.98);
    weaponPivot.add(rodTip);

    const spiritLine = new THREE.Mesh(GEO.tsddLine, dragonCyanGlowMat);
    spiritLine.position.set(0.16, 0.65, 1.02);
    weaponPivot.add(spiritLine);

    // Head + Silver-white spiky hair + High Ponytail + Mustache & Beard
    const headMesh = new THREE.Mesh(GEO.shvHairCrown, skinMat);
    headMesh.position.set(0, 1.54, 0.02);
    headMesh.castShadow = true;
    headTurret.add(headMesh);

    const eyeL = new THREE.Mesh(GEO.eye, lapelBlackMat);
    eyeL.position.set(-0.12, 1.56, 0.32);
    headTurret.add(eyeL);
    const eyeR = new THREE.Mesh(GEO.eye, lapelBlackMat);
    eyeR.position.set(0.12, 1.56, 0.32);
    headTurret.add(eyeR);

    const browL = new THREE.Mesh(GEO.tsddButton, lapelBlackMat);
    browL.position.set(-0.12, 1.64, 0.31);
    browL.rotation.z = -0.14;
    headTurret.add(browL);
    const browR = new THREE.Mesh(GEO.tsddButton, lapelBlackMat);
    browR.position.set(0.12, 1.64, 0.31);
    browR.rotation.z = 0.14;
    headTurret.add(browR);

    const mustache = new THREE.Mesh(GEO.shvMustache, silverHairMat);
    mustache.position.set(0, 1.44, 0.33);
    headTurret.add(mustache);

    const chinBeard = new THREE.Mesh(GEO.shvBeard, silverHairMat);
    chinBeard.position.set(0, 1.32, 0.27);
    headTurret.add(chinBeard);

    const hairBack = new THREE.Mesh(GEO.shvHairMane, silverHairMat);
    hairBack.position.set(0, 1.56, -0.14);
    hairBack.castShadow = true;
    headTurret.add(hairBack);

    const bangL = new THREE.Mesh(GEO.tsddHairPart, silverHairMat);
    bangL.position.set(-0.18, 1.72, 0.08);
    bangL.rotation.z = 0.28;
    bangL.scale.set(1.05, 0.85, 1.15);
    headTurret.add(bangL);
    const bangR = new THREE.Mesh(GEO.tsddHairPart, silverHairMat);
    bangR.position.set(0.18, 1.72, 0.08);
    bangR.rotation.z = -0.28;
    bangR.scale.set(1.05, 0.85, 1.15);
    headTurret.add(bangR);

    for (let s = 0; s < 6; s++) {
      const spike = new THREE.Mesh(GEO.shvHairSpike, silverHairMat);
      const ang = ((s - 2.5) / 2.5) * 0.72;
      spike.position.set(Math.sin(ang) * 0.26, 1.88 - Math.abs(s - 2.5) * 0.04, -0.02);
      spike.rotation.z = -ang;
      spike.rotation.x = -0.18;
      headTurret.add(spike);
    }

    const ponytail = new THREE.Mesh(GEO.ldtPonytail, silverHairMat);
    ponytail.position.set(-0.08, 1.98, -0.24);
    ponytail.rotation.set(-0.72, 0, 0.22);
    headTurret.add(ponytail);

    // Radiant Ocean-Dragon Seal Halo behind Long Điếu Thiên
    const dragonSealHalo = new THREE.Mesh(
      GEO.divineBackHalo,
      getMat('ldt_back_seal_halo', () =>
        new THREE.MeshBasicMaterial({
          map: textures.whiteDragonSeaSeal,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    dragonSealHalo.position.set(0, 1.44, -0.44);
    headTurret.add(dragonSealHalo);

    // Floating Divine Crest showing the attached Long Điếu Thiên portrait
    const crestFrame = new THREE.Mesh(GEO.shvCrestFrame, goldDragonMat);
    crestFrame.position.set(0, 2.58, -0.22);
    headTurret.add(crestFrame);
    const crestArtFront = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtFront.position.set(0, 0, 0.036);
    crestFrame.add(crestArtFront);
    const crestArtBack = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtBack.rotation.y = Math.PI;
    crestArtBack.position.set(0, 0, -0.036);
    crestFrame.add(crestArtBack);

    // === Supporting Coiled White Dragon (Bạch Long Hộ Pháp) behind Long Điếu Thiên ===
    const whiteDragonGroup = new THREE.Group();
    whiteDragonGroup.position.set(0, 0.15, -0.56);
    headTurret.add(whiteDragonGroup);

    const whiteDragonSegments: THREE.Group[] = [];
    const segPositions: [number, number, number, number][] = [
      [-0.68, 2.08, -0.08, 1.05], // Head / neck summit
      [-0.86, 1.78, -0.24, 0.95],
      [-0.78, 1.4, -0.34, 0.88],
      [-0.36, 1.12, -0.38, 0.85],
      [0.24, 1.05, -0.38, 0.82],
      [0.72, 1.24, -0.28, 0.78],
      [0.9, 1.62, -0.14, 0.7],
      [0.66, 1.98, -0.02, 0.58],
      [0.38, 2.22, 0.08, 0.44], // Tail tip
    ];

    for (let i = 0; i < segPositions.length; i++) {
      const [sx, sy, sz, sc] = segPositions[i];
      const segGroup = new THREE.Group();
      segGroup.position.set(sx, sy, sz);
      segGroup.userData.baseX = sx;
      segGroup.userData.baseY = sy;
      segGroup.userData.baseZ = sz;

      if (i === 0) {
        // Sculpted White Dragon Head facing forward-right over Long Điếu Thiên's shoulder
        const dHead = new THREE.Mesh(GEO.wdHead, dragonScaleMat);
        segGroup.add(dHead);

        const dSnout = new THREE.Mesh(GEO.wdSnout, dragonScaleMat);
        dSnout.position.set(0.02, 0.02, 0.3);
        segGroup.add(dSnout);

        const dJaw = new THREE.Mesh(GEO.wdJaw, dragonBellyMat);
        dJaw.position.set(0.02, -0.1, 0.28);
        dJaw.rotation.x = 0.24;
        segGroup.add(dJaw);

        const dEyeL = new THREE.Mesh(GEO.eye, dragonCyanGlowMat);
        dEyeL.position.set(-0.14, 0.08, 0.21);
        const dEyeR = new THREE.Mesh(GEO.eye, dragonCyanGlowMat);
        dEyeR.position.set(0.14, 0.08, 0.21);
        segGroup.add(dEyeL, dEyeR);

        const dHornL = new THREE.Mesh(GEO.wdHorn, goldDragonMat);
        dHornL.position.set(-0.12, 0.28, -0.12);
        dHornL.rotation.set(-0.55, 0, 0.24);
        const dHornR = new THREE.Mesh(GEO.wdHorn, goldDragonMat);
        dHornR.position.set(0.12, 0.28, -0.12);
        dHornR.rotation.set(-0.55, 0, -0.24);
        segGroup.add(dHornL, dHornR);

        const dWhiskerL = new THREE.Mesh(GEO.wdWhisker, dragonCyanGlowMat);
        dWhiskerL.position.set(-0.18, -0.02, 0.42);
        dWhiskerL.rotation.set(0.35, 0, 0.72);
        const dWhiskerR = new THREE.Mesh(GEO.wdWhisker, dragonCyanGlowMat);
        dWhiskerR.position.set(0.18, -0.02, 0.42);
        dWhiskerR.rotation.set(0.35, 0, -0.72);
        segGroup.add(dWhiskerL, dWhiskerR);

        const headHalo = new THREE.Mesh(GEO.beastAuraRing, dragonCyanGlowMat);
        headHalo.position.set(0, 0.05, -0.14);
        headHalo.scale.setScalar(1.35);
        segGroup.add(headHalo);
      } else {
        const bodyMesh = new THREE.Mesh(
          GEO.wdBodySeg,
          i % 2 === 0 ? dragonBellyMat : dragonScaleMat,
        );
        bodyMesh.scale.setScalar(sc);
        bodyMesh.castShadow = true;
        segGroup.add(bodyMesh);

        const spine = new THREE.Mesh(GEO.wdSpine, dragonCyanGlowMat);
        spine.position.set(0, 0.19 * sc, -0.04);
        spine.rotation.x = -0.35;
        spine.scale.setScalar(sc);
        segGroup.add(spine);

        if (i === segPositions.length - 1) {
          const tailFin = new THREE.Mesh(GEO.wdTailFin, dragonCyanGlowMat);
          tailFin.position.set(-0.08, 0.22, 0.08);
          tailFin.rotation.z = 0.52;
          segGroup.add(tailFin);
        }
      }

      whiteDragonGroup.add(segGroup);
      whiteDragonSegments.push(segGroup);
    }

    // Orbiting Luminous Dragon Pearl near the White Dragon's jaw
    const whiteDragonPearl = new THREE.Mesh(GEO.wdPearl, dragonCyanGlowMat);
    whiteDragonPearl.position.set(-0.36, 2.02, 0.26);
    whiteDragonGroup.add(whiteDragonPearl);

    const haloRing = new THREE.Mesh(GEO.haloRing, dragonCyanGlowMat);
    haloRing.scale.setScalar(scaleFactor);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.24;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
      whiteDragonGroup,
      whiteDragonSegments,
      whiteDragonPearl,
    };
  }

  if (unitId === 'so_tan') {
    const skinMat = getMat('sotan_skin', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfbe0ce,
        roughness: 0.68,
        metalness: 0.04,
      }),
    );
    const brownHairMat = getMat('sotan_hair', () =>
      new THREE.MeshStandardMaterial({
        color: 0x4b382c,
        roughness: 0.66,
        metalness: 0.12,
      }),
    );
    const jacketMat = getMat('sotan_jacket', () =>
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        emissive: 0x854d0e,
        emissiveIntensity: 0.3,
        roughness: 0.42,
        metalness: 0.2,
      }),
    );
    const blackShirtMat = getMat('sotan_shirt_mat', () =>
      new THREE.MeshBasicMaterial({
        map: textures.soTanShirt,
      }),
    );
    const shirtBackMat = getMat('sotan_shirt_plain', () =>
      new THREE.MeshStandardMaterial({
        color: 0x18181b,
        roughness: 0.78,
      }),
    );
    const heavenlyGoldMat = getMat('sotan_heaven_gold', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.82,
        map: textures.metalPlate,
        roughness: 0.14,
        metalness: 0.94,
      }),
    );
    const cosmicVioletMat = getMat('sotan_cosmic_violet', () =>
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.8,
      }),
    );
    const crestPortraitMat = getMat('sotan_portrait_mat', () =>
      new THREE.MeshBasicMaterial({
        map: textures.soTanPortrait,
        side: THREE.DoubleSide,
      }),
    );

    // Golden pants legs
    const legL = new THREE.Mesh(GEO.unitLeg, jacketMat);
    legL.position.set(-0.16, 0.27, 0);
    headTurret.add(legL);

    const legR = new THREE.Mesh(GEO.unitLeg, jacketMat);
    legR.position.set(0.16, 0.27, 0);
    headTurret.add(legR);

    // Inner black shirt torso + bold orange "釣" emblem
    const innerTorso = new THREE.Mesh(GEO.unitTorso, shirtBackMat);
    innerTorso.position.y = 0.88;
    innerTorso.castShadow = true;
    headTurret.add(innerTorso);

    const chestPrint = new THREE.Mesh(GEO.soTanChestPatch, blackShirtMat);
    chestPrint.position.set(0, 0.89, 0.198);
    headTurret.add(chestPrint);

    // Open golden-mustard jacket lapels & back
    const coatL = new THREE.Mesh(GEO.soTanCoatSide, jacketMat);
    coatL.position.set(-0.27, 0.89, 0.02);
    coatL.castShadow = true;
    headTurret.add(coatL);

    const coatR = new THREE.Mesh(GEO.soTanCoatSide, jacketMat);
    coatR.position.set(0.27, 0.89, 0.02);
    coatR.castShadow = true;
    headTurret.add(coatR);

    // Weapon pivot holding the Golden Heavenly Mandate Fishing Rod
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.02, 0.06);
    headTurret.add(weaponPivot);

    const armMesh = new THREE.Mesh(GEO.unitArm, jacketMat);
    armMesh.position.set(0, 0, 0.18);
    weaponPivot.add(armMesh);

    const rodShaft = new THREE.Mesh(GEO.tsddRodShaft, heavenlyGoldMat);
    rodShaft.rotation.set(Math.PI / 2.75, 0, 0.2);
    rodShaft.position.set(-0.12, 0.22, 0.6);
    rodShaft.castShadow = true;
    weaponPivot.add(rodShaft);

    const mandateReel = new THREE.Mesh(GEO.tsddRodReel, cosmicVioletMat);
    mandateReel.position.set(-0.04, 0.03, 0.3);
    weaponPivot.add(mandateReel);

    const rodTip = new THREE.Mesh(GEO.tsddRodTip, heavenlyGoldMat);
    rodTip.rotation.x = Math.PI / 2.75;
    rodTip.position.set(-0.27, 0.65, 1.24);
    weaponPivot.add(rodTip);

    const cosmicLine = new THREE.Mesh(GEO.tsddLine, cosmicVioletMat);
    cosmicLine.position.set(-0.29, 0.16, 1.3);
    weaponPivot.add(cosmicLine);

    const offArm = new THREE.Mesh(GEO.unitOffArm, jacketMat);
    offArm.position.set(-0.42, 0.94, 0.06);
    headTurret.add(offArm);

    // Chibi Head + Stoic Meme Face + Spiky Espresso-Brown Hair
    const headMesh = new THREE.Mesh(GEO.shvHairCrown, skinMat);
    headMesh.position.set(0, 1.54, 0.02);
    headMesh.castShadow = true;
    headTurret.add(headMesh);

    const eyeL = new THREE.Mesh(GEO.eye, darkMetalMat);
    eyeL.position.set(-0.11, 1.56, 0.32);
    headTurret.add(eyeL);
    const eyeR = new THREE.Mesh(GEO.eye, darkMetalMat);
    eyeR.position.set(0.11, 1.56, 0.32);
    headTurret.add(eyeR);

    const browL = new THREE.Mesh(GEO.tsddButton, brownHairMat);
    browL.position.set(-0.11, 1.63, 0.32);
    browL.rotation.z = -0.18;
    headTurret.add(browL);
    const browR = new THREE.Mesh(GEO.tsddButton, brownHairMat);
    browR.position.set(0.11, 1.63, 0.32);
    browR.rotation.z = 0.18;
    headTurret.add(browR);

    const stoicMouth = new THREE.Mesh(GEO.tsddButton, darkMetalMat);
    stoicMouth.position.set(0, 1.4, 0.32);
    headTurret.add(stoicMouth);

    const hairBack = new THREE.Mesh(GEO.shvHairMane, brownHairMat);
    hairBack.position.set(0, 1.58, -0.14);
    hairBack.castShadow = true;
    headTurret.add(hairBack);

    const hairLeft = new THREE.Mesh(GEO.tsddHairPart, brownHairMat);
    hairLeft.position.set(-0.18, 1.76, 0.02);
    hairLeft.scale.set(1.18, 0.84, 1.15);
    headTurret.add(hairLeft);

    const hairRight = new THREE.Mesh(GEO.tsddHairPart, brownHairMat);
    hairRight.position.set(0.16, 1.78, 0.02);
    hairRight.scale.set(1.18, 0.86, 1.15);
    headTurret.add(hairRight);

    for (let s = 0; s < 5; s++) {
      const spike = new THREE.Mesh(GEO.soTanSweptHair, brownHairMat);
      const ang = ((s - 2) / 2) * 0.65;
      spike.position.set(Math.sin(ang) * 0.24, 1.9 - Math.abs(s - 2) * 0.04, -0.02);
      spike.rotation.z = -ang * 1.15;
      spike.rotation.x = -0.22;
      headTurret.add(spike);
    }

    // Cosmic Heavenly Mandate Back Halo
    const cosmicBackHalo = new THREE.Mesh(
      GEO.soTanCosmicHalo,
      getMat('sotan_back_halo', () =>
        new THREE.MeshBasicMaterial({
          map: textures.cosmicHalo,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    cosmicBackHalo.position.set(0, 1.44, -0.48);
    headTurret.add(cosmicBackHalo);

    // Floating Super Divine Crest displaying Sở Tân's attached artwork
    const crestFrame = new THREE.Mesh(GEO.shvCrestFrame, heavenlyGoldMat);
    crestFrame.position.set(0, 2.58, -0.28);
    headTurret.add(crestFrame);

    const crestArtFront = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtFront.position.set(0, 0, 0.036);
    crestFrame.add(crestArtFront);

    const crestArtBack = new THREE.Mesh(GEO.shvPortraitCrest, crestPortraitMat);
    crestArtBack.rotation.y = Math.PI;
    crestArtBack.position.set(0, 0, -0.036);
    crestFrame.add(crestArtBack);

    const haloRing = new THREE.Mesh(GEO.haloRing, heavenlyGoldMat);
    haloRing.scale.setScalar(scaleFactor);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.24;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    // === FORM 2: Radiant White Wings & Tứ Thánh Thú (Four Sacred Beasts) ===
    const form2Group = new THREE.Group();
    form2Group.visible = false;
    headTurret.add(form2Group);

    const whiteWingMat = getMat('sotan_white_wing', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.12,
      }),
    );
    const pearlFeatherMat = getMat('sotan_pearl_feather', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xfef9c3,
        emissiveIntensity: 0.48,
        roughness: 0.22,
        metalness: 0.18,
      }),
    );

    const buildWhiteWing = (side: -1 | 1): THREE.Group => {
      const wing = new THREE.Group();
      wing.position.set(side * 0.2, 1.18, -0.32);

      const shoulderOrb = new THREE.Mesh(GEO.wingJoint, heavenlyGoldMat);
      wing.add(shoulderOrb);

      // 6 outer majestic angelic white feathers fanning upward & outward
      for (let f = 0; f < 6; f++) {
        const featherPivot = new THREE.Group();
        const t = f / 5;
        const spreadAngle = side * (0.25 + t * 0.92);
        featherPivot.rotation.z = -side * (0.35 - t * 1.18);
        featherPivot.rotation.y = side * (-0.36 - t * 0.16);
        featherPivot.position.set(side * (0.14 + f * 0.05), 0.14 - t * 0.22, -0.04);

        const blade = new THREE.Mesh(GEO.wingFeatherLong, whiteWingMat);
        blade.position.x = side * (0.44 + (1 - Math.abs(t - 0.35)) * 0.22);
        blade.scale.set(1.0 + (1 - t * 0.45) * 0.55, 1.1 - t * 0.25, 1);
        featherPivot.add(blade);

        const tip = new THREE.Mesh(GEO.wingFeatherTip, pearlFeatherMat);
        tip.rotation.z = -side * Math.PI * 0.5;
        tip.position.x = blade.position.x + side * (0.56 - t * 0.12);
        featherPivot.add(tip);

        // Subtle gold filigree ridge on top feather
        if (f === 0 || f === 2) {
          const trim = new THREE.Mesh(GEO.wingPinion, heavenlyGoldMat);
          trim.position.set(side * 0.34, 0.05, 0.02);
          trim.scale.set(0.85, 0.45, 0.7);
          featherPivot.add(trim);
        }

        featherPivot.rotation.x = spreadAngle * 0.12;
        wing.add(featherPivot);
      }

      // 4 lower/inner soft secondary feathers
      for (let s = 0; s < 4; s++) {
        const inner = new THREE.Mesh(GEO.wingPinion, pearlFeatherMat);
        const st = s / 3;
        inner.position.set(side * (0.38 + st * 0.24), -0.08 - st * 0.28, -0.06);
        inner.rotation.z = -side * (-0.28 - st * 0.55);
        inner.rotation.y = side * -0.32;
        wing.add(inner);
      }

      return wing;
    };

    const wingLeft = buildWhiteWing(-1);
    const wingRight = buildWhiteWing(1);
    form2Group.add(wingLeft, wingRight);

    // Tứ Thánh Thú (Four Sacred Beasts) materials & guardians floating behind Sở Tân
    const azureDragonMat = getMat('beast_azure_dragon', () =>
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.65,
      }),
    );
    const whiteTigerMat = getMat('beast_white_tiger', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x94a3b8,
        emissiveIntensity: 0.68,
        roughness: 0.24,
        metalness: 0.4,
      }),
    );
    const vermilionBirdMat = getMat('beast_vermilion_bird', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xe11d48,
        emissiveIntensity: 0.95,
        roughness: 0.22,
        metalness: 0.55,
      }),
    );
    const blackTortoiseMat = getMat('beast_black_tortoise', () =>
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        emissive: 0x059669,
        emissiveIntensity: 0.85,
        roughness: 0.24,
        metalness: 0.6,
      }),
    );

    const sacredBeasts: THREE.Group[] = [];

    // 1. Thanh Long (Azure Dragon) — Top Left behind Sở Tân
    const thanhLong = new THREE.Group();
    thanhLong.position.set(-1.12, 2.08, -0.82);
    const tlRing = new THREE.Mesh(GEO.beastAuraRing, azureDragonMat);
    thanhLong.add(tlRing);
    const tlHead = new THREE.Mesh(GEO.beastCore, azureDragonMat);
    thanhLong.add(tlHead);
    const tlSnout = new THREE.Mesh(GEO.beastSnout, azureDragonMat);
    tlSnout.position.set(0, -0.02, 0.14);
    thanhLong.add(tlSnout);
    const tlHornL = new THREE.Mesh(GEO.beastHorn, heavenlyGoldMat);
    tlHornL.position.set(-0.08, 0.19, -0.04);
    tlHornL.rotation.set(-0.35, 0, 0.28);
    const tlHornR = new THREE.Mesh(GEO.beastHorn, heavenlyGoldMat);
    tlHornR.position.set(0.08, 0.19, -0.04);
    tlHornR.rotation.set(-0.35, 0, -0.28);
    thanhLong.add(tlHornL, tlHornR);
    for (let seg = 1; seg <= 3; seg++) {
      const bodySeg = new THREE.Mesh(GEO.beastSegment, azureDragonMat);
      bodySeg.position.set(-seg * 0.12, -seg * 0.1, -seg * 0.14);
      bodySeg.scale.setScalar(1 - seg * 0.15);
      thanhLong.add(bodySeg);
    }
    form2Group.add(thanhLong);
    sacredBeasts.push(thanhLong);

    // 2. Bạch Hổ (White Tiger) — Bottom Left behind Sở Tân
    const bachHo = new THREE.Group();
    bachHo.position.set(-1.02, 0.94, -0.76);
    const bhRing = new THREE.Mesh(GEO.beastAuraRing, whiteTigerMat);
    bachHo.add(bhRing);
    const bhHead = new THREE.Mesh(GEO.beastCore, whiteTigerMat);
    bachHo.add(bhHead);
    const bhSnout = new THREE.Mesh(GEO.beastSnout, whiteTigerMat);
    bhSnout.position.set(0, -0.04, 0.14);
    bachHo.add(bhSnout);
    const bhEarL = new THREE.Mesh(GEO.beastHorn, whiteTigerMat);
    bhEarL.position.set(-0.11, 0.16, 0);
    bhEarL.scale.set(1.1, 0.75, 1.1);
    const bhEarR = new THREE.Mesh(GEO.beastHorn, whiteTigerMat);
    bhEarR.position.set(0.11, 0.16, 0);
    bhEarR.scale.set(1.1, 0.75, 1.1);
    const bhFangL = new THREE.Mesh(GEO.beastHorn, heavenlyGoldMat);
    bhFangL.position.set(-0.05, -0.1, 0.21);
    bhFangL.rotation.x = Math.PI;
    bhFangL.scale.set(0.45, 0.45, 0.45);
    const bhFangR = new THREE.Mesh(GEO.beastHorn, heavenlyGoldMat);
    bhFangR.position.set(0.05, -0.1, 0.21);
    bhFangR.rotation.x = Math.PI;
    bhFangR.scale.set(0.45, 0.45, 0.45);
    bachHo.add(bhEarL, bhEarR, bhFangL, bhFangR);
    form2Group.add(bachHo);
    sacredBeasts.push(bachHo);

    // 3. Chu Tước (Vermilion Bird) — Top Right behind Sở Tân
    const chuTuoc = new THREE.Group();
    chuTuoc.position.set(1.12, 2.08, -0.82);
    const ctRing = new THREE.Mesh(GEO.beastAuraRing, vermilionBirdMat);
    chuTuoc.add(ctRing);
    const ctBody = new THREE.Mesh(GEO.beastCore, vermilionBirdMat);
    chuTuoc.add(ctBody);
    const ctBeak = new THREE.Mesh(GEO.beastHorn, heavenlyGoldMat);
    ctBeak.position.set(0, 0.02, 0.2);
    ctBeak.rotation.x = Math.PI * 0.5;
    ctBeak.scale.set(0.75, 0.75, 0.75);
    const ctCrest = new THREE.Mesh(GEO.beastHorn, heavenlyGoldMat);
    ctCrest.position.set(0, 0.22, -0.02);
    ctCrest.rotation.x = -0.35;
    const ctWingL = new THREE.Mesh(GEO.beastWingBlade, vermilionBirdMat);
    ctWingL.position.set(-0.26, 0.05, -0.04);
    ctWingL.rotation.z = 0.42;
    const ctWingR = new THREE.Mesh(GEO.beastWingBlade, vermilionBirdMat);
    ctWingR.position.set(0.26, 0.05, -0.04);
    ctWingR.rotation.z = -0.42;
    chuTuoc.add(ctBeak, ctCrest, ctWingL, ctWingR);
    form2Group.add(chuTuoc);
    sacredBeasts.push(chuTuoc);

    // 4. Huyền Vũ (Black/Jade Tortoise-Serpent) — Bottom Right behind Sở Tân
    const huyenVu = new THREE.Group();
    huyenVu.position.set(1.02, 0.94, -0.76);
    const hvRing = new THREE.Mesh(GEO.beastAuraRing, blackTortoiseMat);
    huyenVu.add(hvRing);
    const hvShell = new THREE.Mesh(GEO.beastShell, blackTortoiseMat);
    hvShell.position.y = -0.05;
    huyenVu.add(hvShell);
    const hvShellRim = new THREE.Mesh(GEO.beastAuraRing, heavenlyGoldMat);
    hvShellRim.rotation.x = Math.PI * 0.5;
    hvShellRim.position.y = -0.05;
    hvShellRim.scale.setScalar(0.72);
    huyenVu.add(hvShellRim);
    const hvSerpentHead = new THREE.Mesh(GEO.beastSegment, blackTortoiseMat);
    hvSerpentHead.position.set(0.08, 0.18, 0.12);
    const hvTortoiseHead = new THREE.Mesh(GEO.beastSnout, blackTortoiseMat);
    hvTortoiseHead.position.set(-0.06, -0.04, 0.22);
    huyenVu.add(hvSerpentHead, hvTortoiseHead);
    form2Group.add(huyenVu);
    sacredBeasts.push(huyenVu);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
      form2Group,
      wingLeft,
      wingRight,
      sacredBeasts,
    };
  }

  if (unitId === 'dj_tv_man') {
    const woodMat = getMat('dj_stage_wood', () =>
      new THREE.MeshStandardMaterial({
        color: 0x452719,
        roughness: 0.52,
        metalness: 0.08,
      }),
    );
    const coatMat = getMat('dj_coat_violet', () =>
      new THREE.MeshStandardMaterial({
        color: 0x3b1578,
        emissive: 0x1e0948,
        emissiveIntensity: 0.3,
        roughness: 0.42,
        metalness: 0.24,
      }),
    );
    const coatRimMat = getMat('dj_coat_rim', () =>
      new THREE.MeshStandardMaterial({
        color: 0x6d28d9,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.42,
        roughness: 0.32,
        metalness: 0.35,
      }),
    );
    const shirtMat = getMat('dj_inner_shirt', () =>
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        roughness: 0.68,
        metalness: 0.12,
      }),
    );
    const shoeTrimMat = getMat('dj_shoe_trim', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x94a3b8,
        emissiveIntensity: 0.2,
        roughness: 0.22,
        metalness: 0.85,
      }),
    );
    const tvShellMat = getMat('dj_tv_shell', () =>
      new THREE.MeshStandardMaterial({
        color: 0xc4b5fd,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.18,
        roughness: 0.25,
        metalness: 0.5,
      }),
    );
    const tvScreenMat = getMat('dj_tv_screen', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf5d0fe,
        emissive: 0xe879f9,
        emissiveIntensity: 1.45,
        roughness: 0.12,
        metalness: 0.1,
      }),
    );
    const neonPurpleMat = getMat('dj_neon_purple', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xd946ef,
        emissiveIntensity: 1.25,
        roughness: 0.18,
        metalness: 0.4,
      }),
    );
    const speakerBoxMat = getMat('dj_spk_box', () =>
      new THREE.MeshStandardMaterial({
        color: 0x312e81,
        emissive: 0x1e1b4b,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.48,
      }),
    );
    const hoverSilverMat = getMat('dj_hover_silver', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.18,
        metalness: 0.9,
      }),
    );

    // Wide two-tier dark walnut DJ stage plinth
    const stageLower = new THREE.Mesh(GEO.djStageLower, woodMat);
    stageLower.position.set(0, 0.08, 0.04);
    stageLower.scale.setScalar(scaleFactor);
    stageLower.receiveShadow = true;
    stageLower.castShadow = true;
    group.add(stageLower);

    const stageUpper = new THREE.Mesh(GEO.djStageUpper, woodMat);
    stageUpper.position.set(0, 0.21, -0.02);
    stageUpper.scale.setScalar(scaleFactor);
    stageUpper.receiveShadow = true;
    stageUpper.castShadow = true;
    group.add(stageUpper);

    // Elevate character & star pips nicely onto the wooden DJ stage
    headTurret.position.y = 0.27;
    auraBase.scale.setScalar(scaleFactor * 1.45);
    starPips.forEach((pip, idx) => {
      const ang = ((idx - 2) / 5) * Math.PI * 0.8 + Math.PI / 2;
      pip.position.set(
        Math.cos(ang) * 1.02 * scaleFactor,
        0.34,
        Math.sin(ang) * 0.85 * scaleFactor,
      );
    });

    // Confident DJ stance legs + silver sole trim
    const legL = new THREE.Mesh(GEO.unitLeg, coatMat);
    legL.position.set(-0.18, 0.27, 0);
    legL.rotation.z = 0.09;
    legL.castShadow = true;
    headTurret.add(legL);
    const shoeL = new THREE.Mesh(GEO.djShoeTrim, shoeTrimMat);
    shoeL.position.set(-0.2, 0.03, 0.02);
    shoeL.rotation.z = 0.09;
    headTurret.add(shoeL);

    const legR = new THREE.Mesh(GEO.unitLeg, coatMat);
    legR.position.set(0.18, 0.27, 0);
    legR.rotation.z = -0.09;
    legR.castShadow = true;
    headTurret.add(legR);
    const shoeR = new THREE.Mesh(GEO.djShoeTrim, shoeTrimMat);
    shoeR.position.set(0.2, 0.03, 0.02);
    shoeR.rotation.z = -0.09;
    headTurret.add(shoeR);

    // Flared coat tail panels over upper legs
    const skirtL = new THREE.Mesh(GEO.djCoatSkirt, coatMat);
    skirtL.position.set(-0.2, 0.44, -0.02);
    skirtL.rotation.z = 0.14;
    headTurret.add(skirtL);
    const skirtR = new THREE.Mesh(GEO.djCoatSkirt, coatMat);
    skirtR.position.set(0.2, 0.44, -0.02);
    skirtR.rotation.z = -0.14;
    headTurret.add(skirtR);

    // Inner dark shirt + open royal-purple trench torso + waist belt + raised collar
    const innerShirt = new THREE.Mesh(GEO.unitTorso, shirtMat);
    innerShirt.position.set(0, 0.89, 0);
    innerShirt.scale.set(0.84, 0.98, 0.88);
    headTurret.add(innerShirt);

    const coatSideL = new THREE.Mesh(GEO.soTanCoatSide, coatMat);
    coatSideL.position.set(-0.22, 0.9, 0.01);
    coatSideL.castShadow = true;
    headTurret.add(coatSideL);
    const coatSideR = new THREE.Mesh(GEO.soTanCoatSide, coatMat);
    coatSideR.position.set(0.22, 0.9, 0.01);
    coatSideR.castShadow = true;
    headTurret.add(coatSideR);

    const coatBack = new THREE.Mesh(GEO.ldtHaoriBack, coatMat);
    coatBack.position.set(0, 0.9, -0.14);
    coatBack.castShadow = true;
    headTurret.add(coatBack);

    const belt = new THREE.Mesh(GEO.djBelt, darkMetalMat);
    belt.position.set(0, 0.64, 0.01);
    headTurret.add(belt);

    const collarL = new THREE.Mesh(GEO.djCollar, coatRimMat);
    collarL.position.set(-0.22, 1.24, 0.02);
    collarL.rotation.z = 0.22;
    headTurret.add(collarL);
    const collarR = new THREE.Mesh(GEO.djCollar, coatRimMat);
    collarR.position.set(0.22, 1.24, 0.02);
    collarR.rotation.z = -0.22;
    headTurret.add(collarR);

    // Right arm (hanging coolly at side)
    const offArm = new THREE.Mesh(GEO.unitOffArm, coatMat);
    offArm.position.set(-0.44, 0.92, 0.02);
    offArm.rotation.z = 0.16;
    offArm.castShadow = true;
    headTurret.add(offArm);

    // Left arm raised with glowing neon-magenta twin wrist cuffs (weaponPivot)
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.06, 0.04);
    headTurret.add(weaponPivot);

    const upperArm = new THREE.Mesh(GEO.unitOffArm, coatMat);
    upperArm.position.set(0.04, -0.06, 0.08);
    upperArm.rotation.set(-0.75, 0, -0.22);
    upperArm.castShadow = true;
    weaponPivot.add(upperArm);

    const raisedForearm = new THREE.Mesh(GEO.unitArm, coatMat);
    raisedForearm.position.set(-0.08, 0.08, 0.24);
    raisedForearm.rotation.set(0.25, -0.45, 0.22);
    weaponPivot.add(raisedForearm);

    const cuff1 = new THREE.Mesh(GEO.djWristCuff, neonPurpleMat);
    cuff1.position.set(-0.04, 0.1, 0.24);
    cuff1.rotation.set(0.3, 0.9, 0.2);
    weaponPivot.add(cuff1);

    const cuff2 = new THREE.Mesh(GEO.djWristCuff, neonPurpleMat);
    cuff2.position.set(-0.11, 0.15, 0.28);
    cuff2.rotation.set(0.3, 0.9, 0.2);
    weaponPivot.add(cuff2);

    // Pale lavender-silver TV Head with glowing neon-magenta screen & DJ studio headphones
    const djHead = new THREE.Group();
    djHead.position.set(0, 1.5, 0.03);
    djHead.rotation.set(0.04, 0.08, -0.05);
    headTurret.add(djHead);

    const tvBody = new THREE.Mesh(GEO.djTvChassis, tvShellMat);
    tvBody.castShadow = true;
    djHead.add(tvBody);

    const tvBezel = new THREE.Mesh(GEO.djTvBezel, coatMat);
    tvBezel.position.set(0, 0, 0.195);
    djHead.add(tvBezel);

    const tvScreen = new THREE.Mesh(GEO.djTvScreen, tvScreenMat);
    tvScreen.position.set(0, 0, 0.222);
    djHead.add(tvScreen);

    const headband = new THREE.Mesh(GEO.djHeadband, tvShellMat);
    headband.position.set(0, 0.08, 0);
    djHead.add(headband);

    const earcupL = new THREE.Mesh(GEO.djEarcup, tvShellMat);
    earcupL.rotation.z = Math.PI / 2;
    earcupL.position.set(-0.35, 0.02, 0.01);
    djHead.add(earcupL);
    const earRingL = new THREE.Mesh(GEO.djWristCuff, neonPurpleMat);
    earRingL.rotation.y = Math.PI / 2;
    earRingL.position.set(-0.4, 0.02, 0.01);
    djHead.add(earRingL);

    const earcupR = new THREE.Mesh(GEO.djEarcup, tvShellMat);
    earcupR.rotation.z = Math.PI / 2;
    earcupR.position.set(0.35, 0.02, 0.01);
    djHead.add(earcupR);
    const earRingR = new THREE.Mesh(GEO.djWristCuff, neonPurpleMat);
    earRingR.rotation.y = Math.PI / 2;
    earRingR.position.set(0.4, 0.02, 0.01);
    djHead.add(earRingR);

    // Two Giant Floating Neon-Purple Octagonal Subwoofer Speaker Towers
    const buildFloatingSpeakerTower = (side: -1 | 1): THREE.Group => {
      const spk = new THREE.Group();
      const bx = side * 0.96;
      const by = 0.72;
      const bz = -0.06;
      spk.position.set(bx, by, bz);
      spk.rotation.y = side * -0.24;
      spk.userData.baseY = by;

      const cabinet = new THREE.Mesh(GEO.djSpkCabinet, speakerBoxMat);
      cabinet.castShadow = true;
      spk.add(cabinet);

      const trimPlate = new THREE.Mesh(GEO.djSpkFrame, coatRimMat);
      trimPlate.position.set(0, 0, 0.2);
      spk.add(trimPlate);

      // Upper giant octagonal woofer
      const upperRim = new THREE.Mesh(GEO.djOctoRim, tvShellMat);
      upperRim.position.set(0, 0.16, 0.245);
      upperRim.rotation.z = Math.PI / 8;
      spk.add(upperRim);

      const upperDome = new THREE.Mesh(GEO.djOctoDome, neonPurpleMat);
      upperDome.rotation.x = Math.PI / 2;
      upperDome.rotation.y = Math.PI / 8;
      upperDome.position.set(0, 0.16, 0.235);
      spk.add(upperDome);

      // Two lower mini octagonal tweeters
      for (const tx of [-0.15, 0.15]) {
        const miniRim = new THREE.Mesh(GEO.djTweeterRim, tvShellMat);
        miniRim.position.set(tx, -0.25, 0.245);
        miniRim.rotation.z = Math.PI / 8;
        spk.add(miniRim);

        const miniDome = new THREE.Mesh(GEO.djTweeterDome, neonPurpleMat);
        miniDome.rotation.x = Math.PI / 2;
        miniDome.rotation.y = Math.PI / 8;
        miniDome.position.set(tx, -0.25, 0.235);
        spk.add(miniDome);
      }

      // Stacked silver anti-gravity hover thrusters beneath speaker
      const t1 = new THREE.Mesh(GEO.djThrusterTop, hoverSilverMat);
      t1.position.set(0, -0.51, 0);
      const t2 = new THREE.Mesh(GEO.djThrusterMid, hoverSilverMat);
      t2.position.set(0, -0.56, 0);
      const t3 = new THREE.Mesh(GEO.djThrusterLow, neonPurpleMat);
      t3.position.set(0, -0.6, 0);
      spk.add(t1, t2, t3);

      return spk;
    };

    const leftSpeaker = buildFloatingSpeakerTower(-1);
    const rightSpeaker = buildFloatingSpeakerTower(1);
    headTurret.add(leftSpeaker, rightSpeaker);
    const djSpeakers = [leftSpeaker, rightSpeaker];

    const haloRing = new THREE.Mesh(GEO.haloRing, neonPurpleMat);
    haloRing.scale.setScalar(scaleFactor * 1.28);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.34;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
      djSpeakers,
      djHead,
    };
  }

  if (unitId === 'titan_fanman') {
    const armorDarkMat = getMat('tf_armor_dark', () =>
      new THREE.MeshStandardMaterial({
        color: 0x161b26,
        roughness: 0.42,
        metalness: 0.58,
      }),
    );
    const steelMat = getMat('tf_steel', () =>
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        map: textures.metalPlate,
        roughness: 0.26,
        metalness: 0.82,
      }),
    );
    const gunmetalMat = getMat('tf_gunmetal', () =>
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.34,
        metalness: 0.76,
      }),
    );
    const grilleMat = getMat('tf_grille', () =>
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.65,
        metalness: 0.4,
      }),
    );
    const orangeNeonMat = getMat('tf_orange_neon', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xff6b00,
        emissiveIntensity: 1.45,
        roughness: 0.16,
        metalness: 0.25,
      }),
    );
    const cyanNeonMat = getMat('tf_cyan_neon', () =>
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x00e5ff,
        emissiveIntensity: 1.55,
        roughness: 0.15,
        metalness: 0.2,
      }),
    );
    const coreBlueMat = getMat('tf_core_blue', () =>
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x00d8ff,
        emissiveIntensity: 1.85,
        roughness: 0.1,
        metalness: 0.15,
      }),
    );
    const jetFlameMat = getMat('tf_jet_flame', () =>
      new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.88,
      }),
    );

    const fanRotors: THREE.Object3D[] = [];
    const fanJetFlames: THREE.Mesh[] = [];

    const createBladeRotor = (bladeScale = 1): THREE.Group => {
      const rotor = new THREE.Group();
      const hub = new THREE.Mesh(GEO.tfFanHub, gunmetalMat);
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);
      for (let b = 0; b < 7; b++) {
        const arm = new THREE.Group();
        arm.rotation.z = (b / 7) * Math.PI * 2;
        const blade = new THREE.Mesh(GEO.tfFanBlade, gunmetalMat);
        blade.position.y = 0.19;
        blade.rotation.y = 0.42;
        arm.add(blade);
        rotor.add(arm);
      }
      rotor.scale.setScalar(bladeScale);
      return rotor;
    };

    const createCagedFan = (scaleVal = 1): { container: THREE.Group; rotor: THREE.Group } => {
      const container = new THREE.Group();
      const drum = new THREE.Mesh(GEO.tfCageDrum, armorDarkMat);
      drum.rotation.x = Math.PI / 2;
      drum.position.z = -0.05;
      container.add(drum);

      const rotor = createBladeRotor(1.1);
      rotor.position.z = 0.02;
      container.add(rotor);

      const outerRing = new THREE.Mesh(GEO.tfCageOuter, steelMat);
      outerRing.position.z = 0.12;
      container.add(outerRing);

      const innerRing = new THREE.Mesh(GEO.tfCageInner, steelMat);
      innerRing.position.z = 0.135;
      container.add(innerRing);

      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(GEO.tfCageSpoke, steelMat);
        spoke.rotation.z = (s / 4) * Math.PI;
        spoke.position.z = 0.135;
        container.add(spoke);
      }

      const cap = new THREE.Mesh(GEO.tfCageHub, steelMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.z = 0.15;
      container.add(cap);

      container.scale.setScalar(scaleVal);
      return { container, rotor };
    };

    // === Armored Legs + Cyan (Lục Lam) Glowing Neon Stripes ===
    for (const side of [-1, 1] as const) {
      const lx = side * 0.21;
      const boot = new THREE.Mesh(GEO.tfBoot, armorDarkMat);
      boot.position.set(lx, 0.08, 0.03);
      boot.castShadow = true;
      headTurret.add(boot);

      const bootCyan = new THREE.Mesh(GEO.tfCyanBar, cyanNeonMat);
      bootCyan.position.set(lx, 0.15, 0.035);
      headTurret.add(bootCyan);

      const leg = new THREE.Mesh(GEO.tfLegBlock, armorDarkMat);
      leg.position.set(lx, 0.42, 0);
      leg.castShadow = true;
      headTurret.add(leg);

      // Diagonal/angled cyan knee glow bars
      const kneeCyan = new THREE.Mesh(GEO.tfCyanBar, cyanNeonMat);
      kneeCyan.position.set(lx, 0.36, 0.01);
      kneeCyan.rotation.z = side * -0.14;
      headTurret.add(kneeCyan);

      // Thigh armored tasset with cyan outline strips
      const tasset = new THREE.Mesh(GEO.tfTasset, armorDarkMat);
      tasset.position.set(lx * 1.04, 0.56, 0.01);
      headTurret.add(tasset);

      const vertStripe = new THREE.Mesh(GEO.tfCyanVert, cyanNeonMat);
      vertStripe.position.set(lx * 0.65, 0.56, 0.185);
      headTurret.add(vertStripe);

      const outerVert = new THREE.Mesh(GEO.tfCyanVert, cyanNeonMat);
      outerVert.position.set(lx * 1.48, 0.56, 0.185);
      headTurret.add(outerVert);

      const hipBar = new THREE.Mesh(GEO.tfCyanHip, cyanNeonMat);
      hipBar.position.set(lx * 1.04, 0.71, 0.185);
      headTurret.add(hipBar);
    }

    // === Heavy Torso Armor + Orange Neon Belt + Orange Stripes + Blue Chest Core ===
    const torso = new THREE.Mesh(GEO.tfTorso, armorDarkMat);
    torso.position.set(0, 1.08, 0);
    torso.castShadow = true;
    headTurret.add(torso);

    const chestPlate = new THREE.Mesh(GEO.tfChestPlate, gunmetalMat);
    chestPlate.position.set(0, 1.12, 0.2);
    headTurret.add(chestPlate);

    // Glowing Orange Neon Waist Belt + Central Buckle Orb
    const belt = new THREE.Mesh(GEO.tfOrangeBelt, orangeNeonMat);
    belt.position.set(0, 0.78, 0);
    headTurret.add(belt);

    const beltBuckle = new THREE.Mesh(GEO.tfBeltBuckle, orangeNeonMat);
    beltBuckle.rotation.x = Math.PI / 2;
    beltBuckle.position.set(0, 0.78, 0.24);
    headTurret.add(beltBuckle);

    // Orange neon stripes along chest & shoulders
    const chestStripeTop = new THREE.Mesh(GEO.tfOrangeBelt, orangeNeonMat);
    chestStripeTop.scale.set(1.01, 0.42, 1.01);
    chestStripeTop.position.set(0, 1.38, 0);
    headTurret.add(chestStripeTop);

    for (const side of [-1, 1] as const) {
      const shoulderPad = new THREE.Mesh(GEO.unitPauldron, armorDarkMat);
      shoulderPad.scale.set(1.12, 1.08, 1.08);
      shoulderPad.position.set(side * 0.5, 1.32, 0);
      shoulderPad.castShadow = true;
      headTurret.add(shoulderPad);

      const shoulderOrange1 = new THREE.Mesh(GEO.tfOrangeStripe, orangeNeonMat);
      shoulderOrange1.position.set(side * 0.5, 1.4, 0);
      headTurret.add(shoulderOrange1);

      const shoulderOrange2 = new THREE.Mesh(GEO.tfOrangeStripe, orangeNeonMat);
      shoulderOrange2.position.set(side * 0.5, 1.24, 0);
      headTurret.add(shoulderOrange2);
    }

    // Central Blue Energy Core (like Titan Cameraman) framed by orange reactor claws
    const coreRing = new THREE.Mesh(GEO.tfCoreRing, orangeNeonMat);
    coreRing.position.set(0, 1.12, 0.25);
    headTurret.add(coreRing);

    const fanCore = new THREE.Mesh(GEO.tfCoreDisc, coreBlueMat);
    fanCore.rotation.x = Math.PI / 2;
    fanCore.position.set(0, 1.12, 0.255);
    headTurret.add(fanCore);

    for (let c = 0; c < 4; c++) {
      const claw = new THREE.Mesh(GEO.tfCoreClaw, orangeNeonMat);
      const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
      claw.position.set(Math.cos(a) * 0.2, 1.12 + Math.sin(a) * 0.2, 0.25);
      claw.rotation.z = a;
      headTurret.add(claw);
    }

    // === Back Jetpack (Bộ Phản Lực) ===
    const jetHousing = new THREE.Mesh(GEO.tfJetHousing, gunmetalMat);
    jetHousing.position.set(0, 1.18, -0.39);
    jetHousing.castShadow = true;
    headTurret.add(jetHousing);

    for (const side of [-1, 1] as const) {
      const pod = new THREE.Mesh(GEO.tfJetPod, steelMat);
      pod.position.set(side * 0.35, 1.18, -0.44);
      pod.castShadow = true;
      headTurret.add(pod);

      const nozzle = new THREE.Mesh(GEO.tfJetNozzle, armorDarkMat);
      nozzle.position.set(side * 0.35, 0.82, -0.44);
      headTurret.add(nozzle);

      const flame = new THREE.Mesh(GEO.tfJetFlame, jetFlameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(side * 0.35, 0.62, -0.44);
      headTurret.add(flame);
      fanJetFlames.push(flame);
    }

    // === Dual Shoulder Radiators / Cooling Towers (Hai Bộ Tản Nhiệt Trên Vai) ===
    for (const side of [-1, 1] as const) {
      const rad = new THREE.Group();
      rad.position.set(side * 0.49, 1.88, -0.05);
      rad.rotation.z = side * -0.06;

      const frame = new THREE.Mesh(GEO.tfRadFrame, steelMat);
      frame.castShadow = true;
      rad.add(frame);

      const grille = new THREE.Mesh(GEO.tfRadGrille, grilleMat);
      grille.position.y = 0.08;
      rad.add(grille);

      const node = new THREE.Mesh(GEO.tfRadNode, coreBlueMat);
      node.rotation.x = Math.PI / 2;
      node.position.set(0, -0.31, 0);
      rad.add(node);

      const topStrip = new THREE.Mesh(GEO.tfCyanVert, cyanNeonMat);
      topStrip.scale.set(0.7, 2.1, 0.6);
      topStrip.position.set(side * -0.09, 0.08, 0.075);
      rad.add(topStrip);

      headTurret.add(rad);
    }

    // === Octagonal Turbine Fan Head ===
    const fanHead = new THREE.Group();
    fanHead.position.set(0, 1.84, 0.04);
    headTurret.add(fanHead);

    const headBack = new THREE.Mesh(GEO.tfHeadBack, armorDarkMat);
    headBack.rotation.x = Math.PI / 2;
    headBack.rotation.y = Math.PI / 8;
    headBack.position.z = -0.08;
    headBack.castShadow = true;
    fanHead.add(headBack);

    const headOctoFrame = new THREE.Mesh(GEO.tfHeadOctoFrame, steelMat);
    headOctoFrame.rotation.z = Math.PI / 8;
    headOctoFrame.position.z = 0.05;
    fanHead.add(headOctoFrame);

    const headCyanRim = new THREE.Mesh(GEO.tfHeadCyanRim, cyanNeonMat);
    headCyanRim.position.z = 0.03;
    fanHead.add(headCyanRim);

    const headRotor = createBladeRotor(1.15);
    headRotor.position.z = 0.04;
    fanHead.add(headRotor);
    fanRotors.push(headRotor);

    // === Right Shoulder/Arm Caged Fan (Quạt Trên Vai / Tay Phải) ===
    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(-0.56, 1.18, 0.08);
    headTurret.add(rightArmGroup);

    const rightUpperArm = new THREE.Mesh(GEO.unitOffArm, armorDarkMat);
    rightUpperArm.position.set(0, -0.14, 0.06);
    rightUpperArm.rotation.x = -0.35;
    rightArmGroup.add(rightUpperArm);

    const rightArmOrange = new THREE.Mesh(GEO.tfOrangeArmStripe, orangeNeonMat);
    rightArmOrange.position.set(0, -0.08, 0.08);
    rightArmGroup.add(rightArmOrange);

    const armFan = createCagedFan(0.95);
    armFan.container.position.set(-0.1, -0.22, 0.34);
    armFan.container.rotation.y = -0.25;
    rightArmGroup.add(armFan.container);
    fanRotors.push(armFan.rotor);

    // === Left Arm / WeaponPivot Holding Diagonal Fan Staff (Cây Gậy Quạt) ===
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.5, 1.16, 0.1);
    headTurret.add(weaponPivot);

    const leftArm = new THREE.Mesh(GEO.unitOffArm, armorDarkMat);
    leftArm.position.set(0.04, -0.14, 0.14);
    leftArm.rotation.x = -0.55;
    weaponPivot.add(leftArm);

    const leftArmOrange = new THREE.Mesh(GEO.tfOrangeArmStripe, orangeNeonMat);
    leftArmOrange.position.set(0.04, -0.06, 0.14);
    weaponPivot.add(leftArmOrange);

    const staffGroup = new THREE.Group();
    staffGroup.position.set(-0.28, -0.2, 0.38);
    staffGroup.rotation.z = -0.92;
    staffGroup.rotation.x = 0.14;
    weaponPivot.add(staffGroup);

    const staffPole = new THREE.Mesh(GEO.tfStaffPole, steelMat);
    staffPole.castShadow = true;
    staffGroup.add(staffPole);

    const staffGrip = new THREE.Mesh(GEO.tfStaffGrip, armorDarkMat);
    staffGrip.position.y = -0.45;
    staffGroup.add(staffGrip);

    const staffCap = new THREE.Mesh(GEO.tfStaffCap, steelMat);
    staffCap.position.y = -0.92;
    staffGroup.add(staffCap);

    const staffFan = createCagedFan(1.02);
    staffFan.container.position.set(0, 0.78, 0.08);
    staffGroup.add(staffFan.container);
    fanRotors.push(staffFan.rotor);

    const haloRing = new THREE.Mesh(GEO.haloRing, cyanNeonMat);
    haloRing.scale.setScalar(scaleFactor * 1.15);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.14;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
      fanRotors,
      fanCore,
      fanJetFlames,
    };
  }

  if (unitId === 'glitch_converter') {
    const obsidianMat = getMat('gc_obsidian', () =>
      new THREE.MeshStandardMaterial({
        color: 0x0b0f1d,
        map: textures.metalPlate,
        roughness: 0.56,
        metalness: 0.42,
      }),
    );
    const titaniumMat = getMat('gc_titanium', () =>
      new THREE.MeshStandardMaterial({
        color: 0x2b3654,
        map: textures.metalPlate,
        roughness: 0.24,
        metalness: 0.86,
      }),
    );
    const cyanGlitchMat = getMat('gc_cyan_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.45,
        roughness: 0.16,
        metalness: 0.35,
      }),
    );
    const magentaGlitchMat = getMat('gc_magenta_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xd946ef,
        emissiveIntensity: 1.45,
        roughness: 0.16,
        metalness: 0.35,
      }),
    );
    const crimsonGlitchMat = getMat('gc_crimson_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 1.3,
        roughness: 0.2,
        metalness: 0.3,
      }),
    );

    const glitchRings: THREE.Object3D[] = [];
    const glitchOrbitShards: THREE.Object3D[] = [];
    const glitchWings: THREE.Object3D[] = [];

    // 1. Articulated Chronal Mech Legs & Anchor Boots (grounded on pedestal top at y=0.14)
    [-0.25, 0.25].forEach((lx, idx) => {
      const boot = new THREE.Mesh(GEO.gcBoot, titaniumMat);
      boot.position.set(lx, 0.21, 0.03);
      boot.castShadow = true;
      headTurret.add(boot);

      const bootTrim = new THREE.Mesh(
        GEO.tfCyanHip,
        idx === 0 ? cyanGlitchMat : magentaGlitchMat,
      );
      bootTrim.position.set(lx, 0.21, 0.22);
      headTurret.add(bootTrim);

      const shin = new THREE.Mesh(GEO.gcShin, obsidianMat);
      shin.position.set(lx, 0.54, 0);
      shin.castShadow = true;
      headTurret.add(shin);

      const knee = new THREE.Mesh(
        GEO.gcKneeGuard,
        idx === 0 ? cyanGlitchMat : magentaGlitchMat,
      );
      knee.position.set(lx, 0.78, 0.15);
      headTurret.add(knee);

      const thigh = new THREE.Mesh(GEO.gcThigh, titaniumMat);
      thigh.position.set(lx, 0.98, 0);
      thigh.castShadow = true;
      headTurret.add(thigh);
    });

    // 2. Waist Conduit & Dual Hip Glitch Capacitors
    const waist = new THREE.Mesh(GEO.gcWaist, obsidianMat);
    waist.position.set(0, 1.22, 0);
    headTurret.add(waist);

    [-0.38, 0.38].forEach((hx, idx) => {
      const pod = new THREE.Mesh(
        GEO.gcGlitchCube,
        idx === 0 ? cyanGlitchMat : magentaGlitchMat,
      );
      pod.position.set(hx, 1.24, 0);
      pod.rotation.set(0.4, 0.6, 0.3);
      headTurret.add(pod);
      glitchOrbitShards.push(pod);
    });

    // 3. Armored Converter Torso + Dual-Axis Chronal Core
    const torso = new THREE.Mesh(GEO.gcTorso, obsidianMat);
    torso.position.set(0, 1.68, 0);
    torso.castShadow = true;
    headTurret.add(torso);

    const chestBezel = new THREE.Mesh(GEO.gcChestPrism, titaniumMat);
    chestBezel.rotation.x = Math.PI / 2;
    chestBezel.position.set(0, 1.72, 0.22);
    headTurret.add(chestBezel);

    const glitchCore = new THREE.Mesh(GEO.gcCoreOcta, cyanGlitchMat);
    glitchCore.position.set(0, 1.72, 0.29);
    headTurret.add(glitchCore);

    const chestGyroOuter = new THREE.Mesh(GEO.gcGyroOuter, magentaGlitchMat);
    chestGyroOuter.position.set(0, 1.72, 0.29);
    headTurret.add(chestGyroOuter);
    glitchRings.push(chestGyroOuter);

    const chestGyroInner = new THREE.Mesh(GEO.gcGyroInner, cyanGlitchMat);
    chestGyroInner.position.set(0, 1.72, 0.29);
    chestGyroInner.rotation.x = 0.45;
    headTurret.add(chestGyroInner);
    glitchRings.push(chestGyroInner);

    // 4. Back Temporal Converter Hub, Halo Gyro & Twin Glitch Pylon Wings
    const backHub = new THREE.Mesh(GEO.gcBackHub, titaniumMat);
    backHub.rotation.x = Math.PI / 2;
    backHub.position.set(0, 1.74, -0.3);
    backHub.castShadow = true;
    headTurret.add(backHub);

    const backHaloRing = new THREE.Mesh(GEO.gcBackGyro, cyanGlitchMat);
    backHaloRing.position.set(0, 1.92, -0.44);
    headTurret.add(backHaloRing);
    glitchRings.push(backHaloRing);

    const backHaloRing2 = new THREE.Mesh(GEO.gcGyroOuter, magentaGlitchMat);
    backHaloRing2.scale.setScalar(1.65);
    backHaloRing2.position.set(0, 1.92, -0.46);
    headTurret.add(backHaloRing2);
    glitchRings.push(backHaloRing2);

    [-1, 1].forEach((side) => {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(side * 0.44, 1.88, -0.34);
      wingGroup.rotation.z = -side * 0.34;
      wingGroup.rotation.y = side * 0.22;

      const blade = new THREE.Mesh(GEO.gcWingBlade, titaniumMat);
      blade.position.set(side * 0.22, 0.26, 0);
      blade.castShadow = true;
      wingGroup.add(blade);

      const trim = new THREE.Mesh(
        GEO.gcWingFin,
        side < 0 ? cyanGlitchMat : magentaGlitchMat,
      );
      trim.position.set(side * 0.34, 0.38, 0.06);
      wingGroup.add(trim);

      const tipCrystal = new THREE.Mesh(
        GEO.gcGlitchCube,
        side < 0 ? magentaGlitchMat : cyanGlitchMat,
      );
      tipCrystal.position.set(side * 0.22, 0.92, 0);
      tipCrystal.rotation.set(0.5, 0.7, 0.2);
      wingGroup.add(tipCrystal);
      glitchOrbitShards.push(tipCrystal);

      headTurret.add(wingGroup);
      glitchWings.push(wingGroup);
    });

    // Floating orbiting glitch data-cubes around back/shoulders
    const shardCoords: [number, number, number][] = [
      [-0.78, 2.52, -0.25],
      [0.78, 2.52, -0.25],
      [-0.64, 1.48, -0.42],
      [0.64, 1.48, -0.42],
      [0.0, 2.95, -0.38],
    ];
    shardCoords.forEach(([sx, sy, sz], idx) => {
      const shard = new THREE.Mesh(
        GEO.gcGlitchCube,
        idx % 3 === 0 ? cyanGlitchMat : idx % 3 === 1 ? magentaGlitchMat : crimsonGlitchMat,
      );
      shard.position.set(sx, sy, sz);
      shard.userData = { baseX: sx, baseY: sy, baseZ: sz };
      headTurret.add(shard);
      glitchOrbitShards.push(shard);
    });

    // 5. Cybernetic Glitch Visor Helmet + Chronal Antennae
    const helm = new THREE.Mesh(GEO.gcHeadHelm, obsidianMat);
    helm.position.set(0, 2.28, 0.02);
    helm.castShadow = true;
    headTurret.add(helm);

    const visorFrame = new THREE.Mesh(GEO.gcVisorStrip, titaniumMat);
    visorFrame.position.set(0, 2.29, 0.23);
    headTurret.add(visorFrame);

    const visorLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.065, 0.04),
      cyanGlitchMat,
    );
    visorLeft.position.set(-0.1, 2.29, 0.29);
    headTurret.add(visorLeft);

    const visorRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.065, 0.04),
      magentaGlitchMat,
    );
    visorRight.position.set(0.1, 2.29, 0.29);
    headTurret.add(visorRight);

    const visorCrown = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, 0.26),
      crimsonGlitchMat,
    );
    visorCrown.position.set(0, 2.5, 0.02);
    headTurret.add(visorCrown);

    [-0.22, 0.22].forEach((ax, idx) => {
      const ant = new THREE.Mesh(
        GEO.gcAntenna,
        idx === 0 ? cyanGlitchMat : magentaGlitchMat,
      );
      ant.position.set(ax, 2.58, -0.02);
      ant.rotation.z = idx === 0 ? 0.26 : -0.26;
      headTurret.add(ant);
    });

    // 6. Shoulder Armor Pods & Weapon Pivot (Wide Parabolic Glitch Cone Emitter)
    [-0.54, 0.54].forEach((sx, idx) => {
      const shoulder = new THREE.Mesh(GEO.gcShoulderPod, titaniumMat);
      shoulder.position.set(sx, 1.94, 0);
      shoulder.castShadow = true;
      headTurret.add(shoulder);

      const sStrip = new THREE.Mesh(
        GEO.tfOrangeArmStripe,
        idx === 0 ? cyanGlitchMat : magentaGlitchMat,
      );
      sStrip.position.set(sx, 2.09, 0);
      headTurret.add(sStrip);
    });

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, 1.62, 0.05);
    headTurret.add(weaponPivot);

    const armL = new THREE.Mesh(GEO.unitOffArm, obsidianMat);
    armL.position.set(-0.5, -0.1, 0.14);
    armL.rotation.x = -0.78;
    weaponPivot.add(armL);

    const armR = new THREE.Mesh(GEO.unitOffArm, obsidianMat);
    armR.position.set(0.5, -0.1, 0.14);
    armR.rotation.x = -0.78;
    weaponPivot.add(armR);

    // Wide Parabolic Cone Emitter Cannon mounted at front center of weaponPivot
    const emitterGroup = new THREE.Group();
    emitterGroup.position.set(0, -0.12, 0.56);
    weaponPivot.add(emitterGroup);

    const emitterBell = new THREE.Mesh(GEO.gcEmitterBell, titaniumMat);
    emitterBell.rotation.x = Math.PI / 2;
    emitterBell.castShadow = true;
    emitterGroup.add(emitterBell);

    const emitterRim = new THREE.Mesh(GEO.gcEmitterRing, cyanGlitchMat);
    emitterRim.position.set(0, 0, 0.23);
    emitterGroup.add(emitterRim);
    glitchRings.push(emitterRim);

    const emitterInnerRing = new THREE.Mesh(GEO.gcGyroInner, magentaGlitchMat);
    emitterInnerRing.position.set(0, 0, 0.08);
    emitterGroup.add(emitterInnerRing);
    glitchRings.push(emitterInnerRing);

    const emitterLens = new THREE.Mesh(GEO.gcEmitterLens, crimsonGlitchMat);
    emitterLens.position.set(0, 0, 0.16);
    emitterGroup.add(emitterLens);

    const haloRing = new THREE.Mesh(GEO.haloRing, magentaGlitchMat);
    haloRing.scale.setScalar(scaleFactor * 1.18);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.14;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
      glitchRings,
      glitchOrbitShards,
      glitchCore,
      glitchWings,
    };
  }

  if (unitId === 'santa_tv_man_error') {
    const coatVelvetMat = getMat('se_coat_velvet', () =>
      new THREE.MeshStandardMaterial({
        color: 0xbe123c,
        map: textures.santaErrorCoatTex,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );
    const leatherDarkMat = getMat('se_leather_dark', () =>
      new THREE.MeshStandardMaterial({
        color: 0x1e1326,
        roughness: 0.56,
        metalness: 0.18,
      }),
    );
    const leatherStrapMat = getMat('se_leather_strap', () =>
      new THREE.MeshStandardMaterial({
        color: 0x451a13,
        roughness: 0.62,
        metalness: 0.14,
      }),
    );
    const goldBuckleMat = getMat('se_gold_buckle', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0x92400e,
        emissiveIntensity: 0.28,
        roughness: 0.16,
        metalness: 0.92,
      }),
    );
    const furFrostMat = getMat('se_fur_frost', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.9,
        metalness: 0.04,
      }),
    );
    const furCollarSmokeMat = getMat('se_fur_collar', () =>
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.88,
        metalness: 0.08,
      }),
    );
    const hornDarkMat = getMat('se_horn_dark', () =>
      new THREE.MeshStandardMaterial({
        color: 0x5c3621,
        roughness: 0.48,
        metalness: 0.18,
      }),
    );
    const hornTipMat = getMat('se_horn_tip', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe6b88a,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.2,
        roughness: 0.32,
        metalness: 0.28,
      }),
    );
    const errorCrimsonGlow = getMat('se_crimson_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0xff2a55,
        emissive: 0xff1e4d,
        emissiveIntensity: 1.55,
        roughness: 0.15,
        metalness: 0.35,
      }),
    );
    const errorCyanGlow = getMat('se_cyan_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.35,
        roughness: 0.18,
        metalness: 0.35,
      }),
    );
    const crtScreenMat = getMat('se_crt_screen', () =>
      new THREE.MeshStandardMaterial({
        map: textures.santaErrorScreenTex,
        emissiveMap: textures.santaErrorScreenTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 1.35,
        roughness: 0.14,
        metalness: 0.2,
      }),
    );

    const santaErrorRings: THREE.Object3D[] = [];
    const santaErrorShards: THREE.Object3D[] = [];

    // 1. Heavy Cuffed Boots + Gold Strap Buckles + Armored Trousers (grounded on pedestal y=0.14)
    [-0.22, 0.22].forEach((lx) => {
      const bootFoot = new THREE.Mesh(GEO.seBootFoot, leatherDarkMat);
      bootFoot.position.set(lx, 0.215, 0.05);
      bootFoot.castShadow = true;
      headTurret.add(bootFoot);

      const bootShaft = new THREE.Mesh(GEO.seBootShaft, leatherDarkMat);
      bootShaft.position.set(lx, 0.42, 0);
      bootShaft.castShadow = true;
      headTurret.add(bootShaft);

      const bootCrimsonBand = new THREE.Mesh(GEO.seBootCuff, coatVelvetMat);
      bootCrimsonBand.position.set(lx, 0.54, 0);
      headTurret.add(bootCrimsonBand);

      const bootFurTop = new THREE.Mesh(GEO.seBootCuff, furFrostMat);
      bootFurTop.position.set(lx, 0.62, 0);
      headTurret.add(bootFurTop);

      // Gold ankle buckle on front of boot
      const bFrame = new THREE.Mesh(GEO.seBuckleFrame, goldBuckleMat);
      bFrame.position.set(lx, 0.3, 0.21);
      headTurret.add(bFrame);
      const bPin = new THREE.Mesh(GEO.seBucklePin, leatherDarkMat);
      bPin.position.set(lx, 0.3, 0.215);
      headTurret.add(bPin);

      // Upper trousers leg
      const upperLeg = new THREE.Mesh(GEO.unitLeg, leatherDarkMat);
      upperLeg.scale.set(1.22, 1.0, 1.2);
      upperLeg.position.set(lx, 0.82, 0);
      headTurret.add(upperLeg);
    });

    // 2. Crimson-Burgundy Santa Coat Torso, Flared Coat Tails, Inner Tunic & Fur Trim
    const innerTunic = new THREE.Mesh(GEO.seCoatCore, leatherDarkMat);
    innerTunic.position.set(0, 1.28, 0);
    innerTunic.castShadow = true;
    headTurret.add(innerTunic);

    const coatTailBack = new THREE.Mesh(GEO.seCoatTailBack, coatVelvetMat);
    coatTailBack.position.set(0, 0.88, -0.2);
    coatTailBack.rotation.x = 0.08;
    coatTailBack.castShadow = true;
    headTurret.add(coatTailBack);

    [-0.32, 0.32].forEach((sx) => {
      const coatSideTail = new THREE.Mesh(GEO.seCoatTailSide, coatVelvetMat);
      coatSideTail.position.set(sx, 0.9, -0.02);
      coatSideTail.rotation.z = sx < 0 ? 0.09 : -0.09;
      coatSideTail.castShadow = true;
      headTurret.add(coatSideTail);

      const lapel = new THREE.Mesh(GEO.seCoatLapel, coatVelvetMat);
      lapel.position.set(sx * 0.82, 1.32, 0.22);
      lapel.rotation.z = sx < 0 ? -0.1 : 0.1;
      headTurret.add(lapel);
    });

    // White Frost Fur Hem along bottom of coat
    const coatFurBack = new THREE.Mesh(GEO.seCoatTailBack, furFrostMat);
    coatFurBack.scale.set(1.03, 0.2, 1.18);
    coatFurBack.position.set(0, 0.62, -0.22);
    headTurret.add(coatFurBack);

    // 3. Heavy Waist Belt & Diagonal Chest Bandolier with Gold Buckles
    const waistBelt = new THREE.Mesh(GEO.seBeltStrap, leatherStrapMat);
    waistBelt.position.set(0, 1.0, 0);
    headTurret.add(waistBelt);

    const waistBuckle = new THREE.Mesh(GEO.seBuckleFrame, goldBuckleMat);
    waistBuckle.scale.set(1.4, 1.35, 1.15);
    waistBuckle.position.set(0, 1.0, 0.25);
    headTurret.add(waistBuckle);

    const waistPin = new THREE.Mesh(GEO.seBucklePin, leatherDarkMat);
    waistPin.position.set(0, 1.0, 0.265);
    headTurret.add(waistPin);

    const chestSash = new THREE.Mesh(GEO.seSashStrap, leatherStrapMat);
    chestSash.position.set(0, 1.32, 0);
    chestSash.rotation.z = 0.68;
    headTurret.add(chestSash);

    const sashBuckle = new THREE.Mesh(GEO.seBuckleFrame, goldBuckleMat);
    sashBuckle.scale.set(1.15, 1.15, 1.1);
    sashBuckle.position.set(0.06, 1.36, 0.245);
    sashBuckle.rotation.z = 0.68;
    headTurret.add(sashBuckle);

    // Pulsing Error???!! Chest Core Reactor
    const santaErrorCore = new THREE.Mesh(GEO.gcCoreOcta, errorCrimsonGlow);
    santaErrorCore.scale.setScalar(0.95);
    santaErrorCore.position.set(0, 1.32, 0.26);
    headTurret.add(santaErrorCore);

    const coreRing = new THREE.Mesh(GEO.gcGyroInner, goldBuckleMat);
    coreRing.position.set(0, 1.32, 0.26);
    headTurret.add(coreRing);
    santaErrorRings.push(coreRing);

    // 4. Layered Plush Fur Collar Ruff around shoulders (Krampus-Santa neck ruff)
    for (let i = 0; i < 7; i++) {
      const ang = ((i - 3) / 3) * 0.95;
      const puff = new THREE.Mesh(GEO.seFurRuff, i % 2 === 0 ? furCollarSmokeMat : furFrostMat);
      puff.position.set(Math.sin(ang) * 0.34, 1.69, Math.cos(ang) * 0.24);
      headTurret.add(puff);

      const spike = new THREE.Mesh(GEO.seFurSpike, furCollarSmokeMat);
      spike.position.set(Math.sin(ang) * 0.36, 1.54, Math.cos(ang) * 0.27);
      spike.rotation.x = Math.PI;
      headTurret.add(spike);
    }

    // 5. Left Arm: Crimson Velvet Sleeve + Leather Cuff + Gold Buckle + Giant Ornate Golden Bell
    const armLGroup = new THREE.Group();
    armLGroup.position.set(-0.52, 1.52, 0.04);
    armLGroup.rotation.x = -0.35;
    armLGroup.rotation.z = 0.14;
    headTurret.add(armLGroup);

    const sleeveL = new THREE.Mesh(GEO.seSleeve, coatVelvetMat);
    sleeveL.position.set(0, -0.16, 0);
    sleeveL.castShadow = true;
    armLGroup.add(sleeveL);

    const cuffFurL = new THREE.Mesh(GEO.seBootCuff, furFrostMat);
    cuffFurL.scale.set(0.95, 0.8, 0.95);
    cuffFurL.position.set(0, -0.36, 0);
    armLGroup.add(cuffFurL);

    const gauntletL = new THREE.Mesh(GEO.seGauntlet, leatherDarkMat);
    gauntletL.position.set(0, -0.48, 0.05);
    armLGroup.add(gauntletL);

    const gauntletBuckleL = new THREE.Mesh(GEO.seBuckleFrame, goldBuckleMat);
    gauntletBuckleL.scale.set(0.9, 0.85, 0.9);
    gauntletBuckleL.position.set(0, -0.46, 0.22);
    armLGroup.add(gauntletBuckleL);

    // Ornate Golden Christmas Bell held in Left Hand
    const santaErrorBell = new THREE.Group();
    santaErrorBell.position.set(0.04, -0.58, 0.28);
    santaErrorBell.rotation.x = 0.28;
    armLGroup.add(santaErrorBell);

    const bellHandle = new THREE.Mesh(GEO.seBellHandle, leatherStrapMat);
    bellHandle.position.set(0, 0.36, 0);
    santaErrorBell.add(bellHandle);

    const bellCrossbar = new THREE.Mesh(GEO.seBellHandle, goldBuckleMat);
    bellCrossbar.rotation.z = Math.PI / 2;
    bellCrossbar.position.set(0, 0.44, 0);
    santaErrorBell.add(bellCrossbar);

    const bellBody = new THREE.Mesh(GEO.seBellBody, goldBuckleMat);
    bellBody.castShadow = true;
    santaErrorBell.add(bellBody);

    const bellClapper = new THREE.Mesh(GEO.seBellClapper, errorCrimsonGlow);
    bellClapper.position.set(0, 0.02, 0);
    santaErrorBell.add(bellClapper);

    // 6. Right Arm (weaponPivot): Crimson Sleeve + Gauntlet + Error???!! Dimensional Rift Scythe-Blade
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.52, 1.52, 0.05);
    headTurret.add(weaponPivot);

    const sleeveR = new THREE.Mesh(GEO.seSleeve, coatVelvetMat);
    sleeveR.position.set(0, -0.14, 0.04);
    sleeveR.rotation.x = -0.35;
    sleeveR.castShadow = true;
    weaponPivot.add(sleeveR);

    const cuffFurR = new THREE.Mesh(GEO.seBootCuff, furFrostMat);
    cuffFurR.scale.set(0.95, 0.8, 0.95);
    cuffFurR.position.set(0, -0.33, 0.14);
    cuffFurR.rotation.x = -0.35;
    weaponPivot.add(cuffFurR);

    const gauntletR = new THREE.Mesh(GEO.seGauntlet, leatherDarkMat);
    gauntletR.position.set(0, -0.44, 0.22);
    gauntletR.rotation.x = -0.4;
    weaponPivot.add(gauntletR);

    const gauntletBuckleR = new THREE.Mesh(GEO.seBuckleFrame, goldBuckleMat);
    gauntletBuckleR.scale.set(0.9, 0.85, 0.9);
    gauntletBuckleR.position.set(0, -0.42, 0.4);
    weaponPivot.add(gauntletBuckleR);

    // Dimensional Sky-Cleaving Great Scythe
    const scytheGroup = new THREE.Group();
    scytheGroup.position.set(0.06, -0.38, 0.36);
    scytheGroup.rotation.x = 0.72;
    scytheGroup.rotation.z = -0.15;
    weaponPivot.add(scytheGroup);

    const scythePole = new THREE.Mesh(GEO.seScythePole, leatherDarkMat);
    scythePole.castShadow = true;
    scytheGroup.add(scythePole);

    const scytheCollar = new THREE.Mesh(GEO.tfStaffGrip, goldBuckleMat);
    scytheCollar.position.y = 0.85;
    scytheGroup.add(scytheCollar);

    const scytheBladeSpine = new THREE.Mesh(GEO.seScytheBlade, goldBuckleMat);
    scytheBladeSpine.position.set(0, 0.94, 0.32);
    scytheBladeSpine.rotation.x = Math.PI / 2;
    scytheGroup.add(scytheBladeSpine);

    const scytheBladeEdge = new THREE.Mesh(GEO.seScytheEdge, errorCrimsonGlow);
    scytheBladeEdge.position.set(0, 0.92, 0.62);
    scytheBladeEdge.rotation.x = Math.PI / 2;
    scytheGroup.add(scytheBladeEdge);

    // 7. Ultra-Detailed Error???!! Santa TV Man Head: CRT Monitor + Fiery Eye Screen + Side Monitors + Curved Horns + Santa Hat
    const santaErrorHead = new THREE.Group();
    santaErrorHead.position.set(0, 2.02, 0.02);
    headTurret.add(santaErrorHead);

    const tvChassis = new THREE.Mesh(GEO.seTvChassis, leatherDarkMat);
    tvChassis.castShadow = true;
    santaErrorHead.add(tvChassis);

    const tvGoldBezel = new THREE.Mesh(GEO.seTvBezel, goldBuckleMat);
    tvGoldBezel.position.set(0, 0, 0.235);
    santaErrorHead.add(tvGoldBezel);

    const tvScreen = new THREE.Mesh(GEO.seTvScreen, crtScreenMat);
    tvScreen.position.set(0, 0, 0.268);
    santaErrorHead.add(tvScreen);

    // Twin Angled Side Mini-Monitors (Titan TV silhouette)
    [-1, 1].forEach((side) => {
      const sMon = new THREE.Mesh(GEO.seTvSideMonitor, leatherDarkMat);
      sMon.position.set(side * 0.6, -0.02, 0.06);
      sMon.rotation.y = -side * 0.42;
      sMon.castShadow = true;
      santaErrorHead.add(sMon);

      const sScr = new THREE.Mesh(
        GEO.seTvSideScreen,
        side < 0 ? errorCrimsonGlow : errorCyanGlow,
      );
      sScr.position.set(0, 0, 0.115);
      sMon.add(sScr);
    });

    // Twin Curved Segmented Horns spiraling from the TV top corners (inspired by the reference!)
    [-1, 1].forEach((side) => {
      const hornPivot = new THREE.Group();
      hornPivot.position.set(side * 0.34, 0.32, -0.04);
      hornPivot.rotation.z = -side * 0.48;
      santaErrorHead.add(hornPivot);

      const seg1 = new THREE.Mesh(GEO.seHornSeg, hornDarkMat);
      seg1.position.set(0, 0.1, 0);
      hornPivot.add(seg1);

      const seg2 = new THREE.Mesh(GEO.seHornSeg, hornDarkMat);
      seg2.scale.setScalar(0.86);
      seg2.position.set(side * 0.08, 0.27, -0.02);
      seg2.rotation.z = -side * 0.42;
      hornPivot.add(seg2);

      const seg3 = new THREE.Mesh(GEO.seHornSeg, hornTipMat);
      seg3.scale.setScalar(0.72);
      seg3.position.set(side * 0.2, 0.38, -0.04);
      seg3.rotation.z = -side * 0.95;
      hornPivot.add(seg3);

      const tip = new THREE.Mesh(GEO.seHornTip, hornTipMat);
      tip.position.set(side * 0.3, 0.26, -0.04);
      tip.rotation.z = -side * 2.15;
      hornPivot.add(tip);
    });

    // Plush Tilted Santa Hat + White Fur Brim + Error Crystal Pom
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.31, 0.02);
    hatGroup.rotation.z = -0.14;
    santaErrorHead.add(hatGroup);

    const hatBrim = new THREE.Mesh(GEO.santaHatBrim, furFrostMat);
    hatBrim.scale.set(1.25, 1.25, 1.15);
    hatBrim.rotation.x = Math.PI / 2;
    hatGroup.add(hatBrim);

    const hatCone = new THREE.Mesh(GEO.santaHatCone, coatVelvetMat);
    hatCone.scale.set(1.18, 1.2, 1.18);
    hatCone.position.set(0, 0.26, -0.04);
    hatCone.rotation.x = -0.22;
    hatGroup.add(hatCone);

    const hatPom = new THREE.Mesh(GEO.santaPom, errorCrimsonGlow);
    hatPom.scale.setScalar(1.25);
    hatPom.position.set(0, 0.49, -0.12);
    hatGroup.add(hatPom);

    // 8. Back Dimensional Error???!! Twin Rotating Halos + 4 Orbiting Glitch Shards
    const backHaloGroup = new THREE.Group();
    backHaloGroup.position.set(0, 1.56, -0.34);
    headTurret.add(backHaloGroup);

    const backRingOuter = new THREE.Mesh(GEO.seBackHaloOuter, errorCrimsonGlow);
    backHaloGroup.add(backRingOuter);
    santaErrorRings.push(backRingOuter);

    const backRingInner = new THREE.Mesh(GEO.seBackHaloInner, errorCyanGlow);
    backHaloGroup.add(backRingInner);
    santaErrorRings.push(backRingInner);

    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(
        GEO.seErrorCube,
        i % 3 === 0 ? errorCrimsonGlow : i % 3 === 1 ? goldBuckleMat : errorCyanGlow,
      );
      const ang = (i / 4) * Math.PI * 2;
      shard.position.set(Math.cos(ang) * 0.88, 1.48 + (i % 2) * 0.38, Math.sin(ang) * 0.52);
      shard.userData = { baseY: shard.position.y, orbitIdx: i };
      headTurret.add(shard);
      santaErrorShards.push(shard);
    }

    const haloRing = new THREE.Mesh(GEO.haloRing, errorCrimsonGlow);
    haloRing.scale.setScalar(scaleFactor * 1.22);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.14;
    haloRing.visible = false;
    group.add(haloRing);
    upgradeRings.push(haloRing);

    return {
      group,
      headTurret,
      weaponPivot,
      upgradeRings,
      starPips,
      auraBase,
      santaErrorRings,
      santaErrorShards,
      santaErrorCore,
      santaErrorBell,
      santaErrorHead,
    };
  }

  const legL = new THREE.Mesh(GEO.unitLeg, suitMat);
  legL.position.set(-0.16, 0.27, 0);
  headTurret.add(legL);

  const legR = new THREE.Mesh(GEO.unitLeg, suitMat);
  legR.position.set(0.16, 0.27, 0);
  headTurret.add(legR);

  const torso = new THREE.Mesh(GEO.unitTorso, suitMat);
  torso.position.y = 0.9;
  torso.castShadow = true;
  headTurret.add(torso);

  if (isTitan) {
    const core = new THREE.Mesh(GEO.unitCore, glowMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.96, 0.19);
    headTurret.add(core);

    const pL = new THREE.Mesh(GEO.unitPauldron, metalMat);
    pL.position.set(-0.46, 1.18, 0);
    headTurret.add(pL);

    const pR = new THREE.Mesh(GEO.unitPauldron, metalMat);
    pR.position.set(0.46, 1.18, 0);
    headTurret.add(pR);

    const jetL = new THREE.Mesh(GEO.unitJet, darkMetalMat);
    jetL.position.set(-0.22, 1.0, -0.28);
    headTurret.add(jetL);
    const jetR = new THREE.Mesh(GEO.unitJet, darkMetalMat);
    jetR.position.set(0.22, 1.0, -0.28);
    headTurret.add(jetR);
  } else {
    const tie = new THREE.Mesh(GEO.unitTie, glowMat);
    tie.position.set(0, 0.92, 0.2);
    headTurret.add(tie);
  }

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.42, 1.08, 0.05);
  headTurret.add(weaponPivot);

  const armMesh = new THREE.Mesh(GEO.unitArm, suitMat);
  armMesh.position.set(0, 0, 0.2);
  weaponPivot.add(armMesh);

  const barrel = new THREE.Mesh(GEO.unitBarrel, darkMetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, 0.52);
  weaponPivot.add(barrel);

  const barrelTip = new THREE.Mesh(GEO.unitBarrelTip, glowMat);
  barrelTip.rotation.x = Math.PI / 2;
  barrelTip.position.set(0, 0.02, 0.74);
  weaponPivot.add(barrelTip);

  const offArm = new THREE.Mesh(GEO.unitOffArm, suitMat);
  offArm.position.set(-0.42, 0.94, 0.04);
  headTurret.add(offArm);

  if (unitId === 'cameraman_dual' || isTitan) {
    const offBarrel = new THREE.Mesh(GEO.unitOffBarrel, glowMat);
    offBarrel.rotation.x = Math.PI / 2;
    offBarrel.position.set(-0.42, 1.06, 0.36);
    headTurret.add(offBarrel);
  }

  // Distinct Head Silhouettes
  if (unitId.includes('drill')) {
    const drillHelmet = new THREE.Mesh(GEO.unitPauldron, darkMetalMat);
    drillHelmet.position.set(0, 1.48, -0.04);
    headTurret.add(drillHelmet);

    const drillCone = new THREE.Mesh(GEO.drillCone, metalMat);
    drillCone.rotation.x = Math.PI / 2;
    drillCone.position.set(0, 1.48, 0.34);
    drillCone.castShadow = true;
    headTurret.add(drillCone);
  } else if (unitId.includes('clock')) {
    const clockBody = new THREE.Mesh(GEO.clockFace, metalMat);
    clockBody.rotation.x = Math.PI / 2;
    clockBody.position.set(0, 1.54, 0);
    clockBody.castShadow = true;
    headTurret.add(clockBody);

    const clockDial = new THREE.Mesh(GEO.camLensGlass, glowMat);
    clockDial.rotation.x = Math.PI / 2;
    clockDial.scale.set(2.1, 1, 2.1);
    clockDial.position.set(0, 1.54, 0.09);
    headTurret.add(clockDial);

    const clockGear = new THREE.Mesh(GEO.clockGear, glowMat);
    clockGear.position.set(0, 1.54, -0.18);
    headTurret.add(clockGear);
  } else if (unitId.includes('clover')) {
    const cloverHead = new THREE.Mesh(GEO.clockFace, metalMat);
    cloverHead.rotation.x = Math.PI / 2;
    cloverHead.position.set(0, 1.54, 0);
    cloverHead.castShadow = true;
    headTurret.add(cloverHead);

    const luckyCore = new THREE.Mesh(GEO.starPip, glowMat);
    luckyCore.scale.set(2.4, 2.4, 1.4);
    luckyCore.position.set(0, 1.54, 0.14);
    headTurret.add(luckyCore);

    const brim = new THREE.Mesh(GEO.pedestal, darkMetalMat);
    brim.scale.set(0.68, 0.5, 0.68);
    brim.position.set(0, 1.88, 0);
    headTurret.add(brim);
  } else if (unitId.includes('camera')) {
    const camChassis = new THREE.Mesh(GEO.camHead, metalMat);
    camChassis.position.set(0, 1.48, 0.04);
    camChassis.castShadow = true;
    headTurret.add(camChassis);

    const lensBarrel = new THREE.Mesh(GEO.camLensRing, darkMetalMat);
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, 1.48, 0.38);
    headTurret.add(lensBarrel);

    const lensCore = new THREE.Mesh(GEO.camLensGlass, glowMat);
    lensCore.rotation.x = Math.PI / 2;
    lensCore.position.set(0, 1.48, 0.46);
    headTurret.add(lensCore);
  } else if (unitId.includes('speaker')) {
    const speakerBox = new THREE.Mesh(GEO.speakerBox, darkMetalMat);
    speakerBox.position.set(0, 1.5, 0);
    speakerBox.castShadow = true;
    headTurret.add(speakerBox);

    const coneRing = new THREE.Mesh(GEO.speakerCone, metalMat);
    coneRing.position.set(0, 1.5, 0.23);
    headTurret.add(coneRing);

    const woofer = new THREE.Mesh(GEO.speakerWoofer, glowMat);
    woofer.scale.set(1, 1, 0.45);
    woofer.position.set(0, 1.5, 0.21);
    headTurret.add(woofer);

    if (isTitan) {
      const sideSpkL = new THREE.Mesh(GEO.speakerSide, metalMat);
      sideSpkL.position.set(-0.44, 1.52, 0);
      headTurret.add(sideSpkL);
      const sideSpkR = new THREE.Mesh(GEO.speakerSide, metalMat);
      sideSpkR.position.set(0.44, 1.52, 0);
      headTurret.add(sideSpkR);
    }
  } else {
    const tvChassis = new THREE.Mesh(GEO.tvBox, darkMetalMat);
    tvChassis.position.set(0, 1.52, 0);
    tvChassis.castShadow = true;
    headTurret.add(tvChassis);

    const screen = new THREE.Mesh(GEO.tvScreen, glowMat);
    screen.position.set(0, 1.52, 0.195);
    headTurret.add(screen);

    const antL = new THREE.Mesh(GEO.tvAntenna, metalMat);
    antL.rotation.z = 0.35;
    antL.position.set(-0.22, 1.85, 0);
    headTurret.add(antL);

    const antR = new THREE.Mesh(GEO.tvAntenna, metalMat);
    antR.rotation.z = -0.35;
    antR.position.set(0.22, 1.85, 0);
    headTurret.add(antR);

    if (isTitan) {
      const sL = new THREE.Mesh(GEO.tvSideBox, darkMetalMat);
      sL.position.set(-0.56, 1.44, 0.08);
      sL.rotation.y = 0.45;
      headTurret.add(sL);
      const sLScreen = new THREE.Mesh(GEO.tvSideScreen, glowMat);
      sLScreen.position.set(0, 0, 0.125);
      sL.add(sLScreen);

      const sR = new THREE.Mesh(GEO.tvSideBox, darkMetalMat);
      sR.position.set(0.56, 1.44, 0.08);
      sR.rotation.y = -0.45;
      headTurret.add(sR);
      const sRScreen = new THREE.Mesh(GEO.tvSideScreen, glowMat);
      sRScreen.position.set(0, 0, 0.125);
      sR.add(sRScreen);
    }
  }

  // --- Christmas Event Unit Attachments ---
  if (isChristmas) {
    const xmasRedMat = getMat('xmas_red', () =>
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.15 }),
    );
    const xmasWhiteMat = getMat('xmas_white', () =>
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.08 }),
    );
    const xmasIceMat = getMat('xmas_ice', () =>
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.42,
        roughness: 0.1,
        metalness: 0.3,
      }),
    );
    const xmasGreenMat = getMat('xmas_green', () =>
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5, metalness: 0.12 }),
    );

    if (unitId === 'snowboard_cameraman') {
      const board = new THREE.Mesh(GEO.snowBoard, glowMat);
      board.position.set(0, 0.04, 0.05);
      headTurret.add(board);
    }

    if (unitId === 'snowglobe_tv_man') {
      const dome = new THREE.Mesh(GEO.snowGlobeDome, xmasIceMat);
      dome.position.set(0, 1.54, 0);
      headTurret.add(dome);
    }

    if (unitId === 'titan_yeti_tv_man' || unitId.includes('krampus')) {
      const hornMat = unitId === 'titan_yeti_tv_man' ? xmasWhiteMat : xmasRedMat;
      const hornL = new THREE.Mesh(GEO.xmasHorn, hornMat);
      hornL.position.set(-0.28, 1.9, 0);
      hornL.rotation.z = 0.45;
      const hornR = new THREE.Mesh(GEO.xmasHorn, hornMat);
      hornR.position.set(0.28, 1.9, 0);
      hornR.rotation.z = -0.45;
      headTurret.add(hornL, hornR);
    } else if (unitId === 'wreath_camerawoman') {
      const wreath = new THREE.Mesh(GEO.xmasWreath, xmasGreenMat);
      wreath.position.set(0, 1.52, -0.22);
      headTurret.add(wreath);
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2 + 0.4;
        const berry = new THREE.Mesh(GEO.santaPom, xmasRedMat);
        berry.scale.setScalar(0.65);
        berry.position.set(Math.cos(ang) * 0.46, 1.52 + Math.sin(ang) * 0.46, -0.17);
        headTurret.add(berry);
      }
    } else if (unitId === 'nutcracker_cameraman') {
      const shako = new THREE.Mesh(GEO.cmdPack, xmasRedMat);
      shako.scale.set(0.85, 0.68, 1.4);
      shako.position.set(0, 1.92, 0.02);
      headTurret.add(shako);
    } else {
      // Festive Santa Hat for Jolly, Festive, Coal, Hot Cocoa, Lights, Clockmaker, Santa, Northern Clockman
      const brim = new THREE.Mesh(GEO.santaHatBrim, xmasWhiteMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.set(0, 1.78, 0.02);
      const cone = new THREE.Mesh(GEO.santaHatCone, xmasRedMat);
      cone.position.set(0, 2.02, -0.02);
      cone.rotation.x = -0.18;
      const pom = new THREE.Mesh(GEO.santaPom, xmasWhiteMat);
      pom.position.set(0, 2.22, -0.08);
      headTurret.add(brim, cone, pom);
    }

    if (unitId === 'titan_santa_tv_man' || unitId === 'hot_cocoa_speakerwoman') {
      const giftPack = new THREE.Mesh(
        GEO.xmasGiftBox,
        unitId === 'titan_santa_tv_man' ? xmasRedMat : glowMat,
      );
      giftPack.position.set(0, 0.96, -0.35);
      headTurret.add(giftPack);
    }

    if (unitId === 'christmas_lights_speakerman') {
      const bulbColors = [0xef4444, 0x22c55e, 0xfacc15, 0x38bdf8];
      for (let i = 0; i < 4; i++) {
        const bulb = new THREE.Mesh(
          GEO.santaPom,
          getMat(`xmas_bulb_${i}`, () =>
            new THREE.MeshStandardMaterial({
              color: bulbColors[i],
              emissive: bulbColors[i],
              emissiveIntensity: 1.1,
            }),
          ),
        );
        bulb.scale.setScalar(0.7);
        bulb.position.set(-0.24 + i * 0.16, 1.18 + (i % 2) * 0.06, 0.25);
        headTurret.add(bulb);
      }
    }
  }

  // === Detailed Nightmare Event Unit Attachments (Horns, Eclipse Halos, Scythes, Soul Lantern, Greatsword) ===
  if (isNightmare) {
    const nmObsMat = getMat('nm_obsidian', () =>
      new THREE.MeshStandardMaterial({ color: 0x0b0616, roughness: 0.28, metalness: 0.86 }),
    );
    const nmCrimsonMat = getMat('nm_crimson_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0xff2a55,
        emissive: 0xe11d48,
        emissiveIntensity: 1.35,
        roughness: 0.18,
      }),
    );
    const nmVioletMat = getMat('nm_violet_glow', () =>
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.28,
        roughness: 0.2,
      }),
    );
    const nmGoldMat = getMat('nm_gold_trim', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.9,
      }),
    );
    const isNmTitan = unitId.includes('titan_') || unitId === 'nightmare_sovereign_titan';

    // Curved Demon/Void Horns for Titans & Elites
    if (
      isNmTitan ||
      unitId === 'dread_tv_man' ||
      unitId === 'reaper_cameraman' ||
      unitId === 'blood_moon_speakerwoman' ||
      unitId === 'hollow_knight_tv_man'
    ) {
      const hSize = isNmTitan ? 1.35 : 0.98;
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(GEO.xmasHorn, nmObsMat);
        horn.scale.set(hSize, hSize * 1.2, hSize);
        horn.position.set(side * (isNmTitan ? 0.42 : 0.29), isNmTitan ? 1.96 : 1.78, 0.02);
        horn.rotation.z = side * -0.52;
        horn.rotation.x = -0.18;
        headTurret.add(horn);

        const tipGlow = new THREE.Mesh(GEO.santaPom, nmCrimsonMat);
        tipGlow.scale.setScalar(isNmTitan ? 0.65 : 0.45);
        tipGlow.position.set(side * (isNmTitan ? 0.66 : 0.46), isNmTitan ? 2.28 : 2.02, -0.06);
        headTurret.add(tipGlow);
      }
    }

    // Floating Eclipse Halo Behind Titans & Blood Moon Speakerwoman
    if (isNmTitan || unitId === 'blood_moon_speakerwoman') {
      const halo = new THREE.Mesh(
        GEO.astroHalo,
        unitId === 'titan_shadow_clockman' ? nmGoldMat : unitId.includes('blood') || unitId.includes('sovereign') ? nmCrimsonMat : nmVioletMat,
      );
      halo.scale.setScalar(isNmTitan ? 1.65 : 1.22);
      halo.position.set(0, 1.56, -0.44);
      headTurret.add(halo);

      // Swept Shadow Wing Pylons for Titans
      if (isNmTitan) {
        for (const side of [-1, 1]) {
          for (let w = 0; w < 3; w++) {
            const feather = new THREE.Mesh(
              GEO.cmdPack,
              w === 0 ? nmObsMat : unitId.includes('blood') || unitId.includes('sovereign') ? nmCrimsonMat : nmVioletMat,
            );
            feather.scale.set(0.28, 1.55 - w * 0.28, 0.2);
            feather.position.set(side * (0.62 + w * 0.26), 1.38 - w * 0.2, -0.46 - w * 0.06);
            feather.rotation.z = side * (-0.52 - w * 0.16);
            headTurret.add(feather);
          }
        }
      }
    }

    // Signature Weapons
    if (unitId === 'reaper_cameraman' || unitId === 'nightmare_sovereign_titan') {
      const sides = unitId === 'nightmare_sovereign_titan' ? [-1, 1] : [1];
      for (const side of sides) {
        const staff = new THREE.Mesh(GEO.cmdPack, nmObsMat);
        staff.scale.set(0.14, 2.2, 0.14);
        staff.position.set(side * 0.62, 1.15, 0.35);
        staff.rotation.x = 0.25;
        const blade = new THREE.Mesh(
          GEO.xmasHorn,
          side < 0 ? nmVioletMat : nmCrimsonMat,
        );
        blade.scale.set(0.85, 2.1, 0.24);
        blade.position.set(side * 0.42, 2.02, 0.56);
        blade.rotation.z = side * 1.18;
        headTurret.add(staff, blade);
      }
    } else if (unitId === 'shadow_blade_camerawoman') {
      for (const side of [-1, 1]) {
        const blade = new THREE.Mesh(GEO.cmdPack, nmVioletMat);
        blade.scale.set(0.1, 1.55, 0.26);
        blade.position.set(side * 0.54, 1.08, 0.45);
        blade.rotation.x = 0.62;
        headTurret.add(blade);
      }
    } else if (unitId === 'hollow_knight_tv_man') {
      const gSword = new THREE.Mesh(GEO.cmdPack, nmVioletMat);
      gSword.scale.set(0.24, 2.45, 0.14);
      gSword.position.set(0.68, 1.32, 0.42);
      gSword.rotation.z = -0.18;
      gSword.rotation.x = 0.28;
      headTurret.add(gSword);
    } else if (unitId === 'soul_lantern_cameraman') {
      const lantern = new THREE.Mesh(GEO.santaPom, nmVioletMat);
      lantern.scale.setScalar(1.35);
      lantern.position.set(0.54, 1.02, 0.45);
      const cage = new THREE.Mesh(GEO.astroHalo, nmGoldMat);
      cage.scale.setScalar(0.38);
      cage.position.set(0.54, 1.02, 0.45);
      headTurret.add(lantern, cage);
    } else if (unitId === 'curse_bell_speakerman') {
      const bell = new THREE.Mesh(GEO.santaHatCone, nmGoldMat);
      bell.scale.set(0.75, 0.72, 0.75);
      bell.position.set(0.52, 1.04, 0.44);
      bell.rotation.x = Math.PI;
      headTurret.add(bell);
    }
  }

  const haloRing = new THREE.Mesh(GEO.haloRing, starMat);
  haloRing.scale.setScalar(scaleFactor);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.24;
  haloRing.visible = false;
  group.add(haloRing);
  upgradeRings.push(haloRing);

  return {
    group,
    headTurret,
    weaponPivot,
    upgradeRings,
    starPips,
    auraBase,
  };
}

export function buildEnemyModel(enemyType: EnemyType, textures: ProceduralTextures): AnimatedEnemyRig {
  const def = ENEMIES[enemyType];
  const group = new THREE.Group();
  const thrusters: THREE.Mesh[] = [];
  const bodyMeshes: THREE.Mesh[] = [];

  addContactShadow(group, 1.15 * def.scale, textures.contactShadow, 0.02);

  const modelRoot = new THREE.Group();
  modelRoot.scale.setScalar(def.scale);
  group.add(modelRoot);

  const isXmasBoss = enemyType === 'frost_skull_boss';
  const isNightmareBoss = enemyType === 'nightmare_eclipse_boss';
  const isNightmareEnemy =
    enemyType === 'nightmare_wraith' ||
    enemyType === 'shadow_stalker' ||
    enemyType === 'dread_juggernaut' ||
    isNightmareBoss;
  const isWeatherBoss = enemyType === 'weather_boss_50m';
  const isBossEnemy = enemyType === 'boss' || isXmasBoss || isNightmareBoss || isWeatherBoss;

  const bowlKey = `enemy_bowl_${enemyType}`;
  const bowlColor =
    enemyType === 'speed'
      ? 0x334155
      : enemyType === 'armor'
        ? 0x64748b
        : enemyType === 'astro'
          ? 0x1e1b4b
          : enemyType === 'boss'
            ? 0xfef3c7
            : enemyType === 'skibidi_krampus'
              ? 0x291519
              : enemyType === 'caroler_trio'
                ? 0x14532d
                : enemyType === 'xmas_jetpack_trio'
                  ? 0xb91c1c
                  : enemyType === 'frost_toilet'
                    ? 0xbae6fd
                    : isXmasBoss
                      ? 0x0c4a6e
                      : isNightmareBoss
                        ? 0x090410
                        : enemyType === 'dread_juggernaut'
                          ? 0x1a0b24
                          : enemyType === 'shadow_stalker'
                            ? 0x170d26
                            : enemyType === 'nightmare_wraith'
                              ? 0x231438
                              : isWeatherBoss
                                ? 0x1e0924
                                : 0xf8fafc;

  const bowlMat = getMat(bowlKey, () =>
    new THREE.MeshStandardMaterial({
      color: bowlColor,
      roughness:
        enemyType === 'armor' ||
        enemyType === 'frost_toilet' ||
        isXmasBoss ||
        isNightmareEnemy ||
        isWeatherBoss
          ? 0.24
          : 0.18,
      metalness:
        enemyType === 'armor' ||
        enemyType === 'speed' ||
        enemyType === 'astro' ||
        isXmasBoss ||
        isNightmareEnemy ||
        isWeatherBoss
          ? 0.8
          : 0.1,
    }),
  );

  const trimKey = `enemy_trim_${enemyType}`;
  const trimColor =
    enemyType === 'boss'
      ? 0xf59e0b
      : enemyType === 'rocket' || enemyType === 'xmas_jetpack_trio'
        ? 0xef4444
        : enemyType === 'astro'
          ? 0x818cf8
          : enemyType === 'skibidi_krampus'
            ? 0xdc2626
            : enemyType === 'caroler_trio'
              ? 0xfacc15
              : enemyType === 'frost_toilet' || isXmasBoss
                ? 0x38bdf8
                : isNightmareBoss
                  ? 0xff2a55
                  : isNightmareEnemy
                    ? 0xc084fc
                    : isWeatherBoss
                      ? 0xf43f5e
                      : 0xcbd5e1;

  const trimMat = getMat(trimKey, () =>
    new THREE.MeshStandardMaterial({
      color: trimColor,
      emissive: isXmasBoss
        ? 0x0284c7
        : isNightmareBoss
          ? 0xe11d48
          : isNightmareEnemy
            ? 0x7e22ce
            : isWeatherBoss
              ? 0xe11d48
              : 0x000000,
      emissiveIntensity: isXmasBoss ? 0.5 : isNightmareBoss ? 0.95 : isNightmareEnemy ? 0.55 : isWeatherBoss ? 0.72 : 0,
      roughness: 0.24,
      metalness: isBossEnemy || enemyType === 'astro' ? 0.85 : 0.35,
    }),
  );

  const bowl = new THREE.Mesh(GEO.bowl, bowlMat);
  bowl.castShadow = true;
  modelRoot.add(bowl);
  bodyMeshes.push(bowl);

  const seat = new THREE.Mesh(GEO.seat, trimMat);
  seat.rotation.x = Math.PI / 2;
  seat.position.y = 0.86;
  modelRoot.add(seat);

  const tank = new THREE.Mesh(GEO.tank, bowlMat);
  tank.position.set(0, 1.14, -0.34);
  modelRoot.add(tank);
  bodyMeshes.push(tank);

  const lid = new THREE.Mesh(GEO.lid, trimMat);
  lid.position.set(0, 1.5, -0.34);
  modelRoot.add(lid);

  const lever = new THREE.Mesh(GEO.lever, trimMat);
  lever.position.set(0.42, 1.32, -0.22);
  modelRoot.add(lever);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.05);
  modelRoot.add(headGroup);

  const skinMat = getMat(
    isWeatherBoss
      ? 'skin_weather_boss'
      : isXmasBoss
        ? 'skin_frost_skull'
        : enemyType === 'boss'
          ? 'skin_boss'
          : enemyType === 'frost_toilet'
            ? 'skin_frost'
            : 'skin_std',
    () =>
      new THREE.MeshStandardMaterial({
        color: isWeatherBoss
          ? 0x4c1d95
          : isXmasBoss
            ? 0xe0f2fe
            : enemyType === 'boss'
              ? 0xfca5a5
              : enemyType === 'frost_toilet'
                ? 0xbae6fd
                : 0xfdba74,
        emissive: isWeatherBoss ? 0x581c87 : 0x000000,
        emissiveIntensity: isWeatherBoss ? 0.35 : 0,
        roughness: isXmasBoss || isWeatherBoss ? 0.32 : 0.62,
        metalness: isXmasBoss || isWeatherBoss ? 0.25 : 0.05,
      }),
  );

  const neck = new THREE.Mesh(GEO.neck, skinMat);
  neck.position.y = 0.16;
  headGroup.add(neck);

  const head = new THREE.Mesh(GEO.head, skinMat);
  head.position.y = 0.44;
  headGroup.add(head);

  const hasGlowingEyes =
    isBossEnemy ||
    enemyType === 'astro' ||
    enemyType === 'skibidi_krampus' ||
    enemyType === 'frost_toilet' ||
    isNightmareEnemy;
  const eyeMat = getMat(
    isXmasBoss || enemyType === 'frost_toilet'
      ? 'eye_frost'
      : isNightmareBoss
        ? 'eye_nm_boss'
        : isNightmareEnemy
          ? 'eye_nm'
          : hasGlowingEyes
            ? 'eye_glow'
            : 'eye_dark',
    () =>
      new THREE.MeshStandardMaterial({
        color:
          isXmasBoss || enemyType === 'frost_toilet'
            ? 0x38bdf8
            : isNightmareBoss
              ? 0xff2a55
              : isNightmareEnemy
                ? 0xc084fc
                : hasGlowingEyes
                  ? 0xef4444
                  : 0x0f172a,
        emissive:
          isXmasBoss || enemyType === 'frost_toilet'
            ? 0x0ea5e9
            : isNightmareBoss
              ? 0xe11d48
              : isNightmareEnemy
                ? 0x9333ea
                : hasGlowingEyes
                  ? 0xdc2626
                  : 0x000000,
        emissiveIntensity: hasGlowingEyes ? 1.3 : 0,
        roughness: 0.2,
      }),
  );
  const eyeL = new THREE.Mesh(GEO.eye, eyeMat);
  eyeL.position.set(-0.09, 0.49, 0.25);
  headGroup.add(eyeL);
  const eyeR = new THREE.Mesh(GEO.eye, eyeMat);
  eyeR.position.set(0.09, 0.49, 0.25);
  headGroup.add(eyeR);

  const mouth = new THREE.Mesh(
    GEO.mouth,
    getMat('mouth_dark', () => new THREE.MeshBasicMaterial({ color: 0x450a0a })),
  );
  mouth.position.set(0, 0.35, 0.26);
  headGroup.add(mouth);

  if (enemyType === 'speed') {
    const headband = new THREE.Mesh(
      GEO.headband,
      getMat('ninja_band', () => new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })),
    );
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.56;
    headGroup.add(headband);
  } else if (enemyType === 'armor') {
    const helmet = new THREE.Mesh(
      GEO.helmet,
      getMat('armor_helmet', () =>
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.85 }),
      ),
    );
    helmet.position.y = 0.45;
    headGroup.add(helmet);
  } else if (enemyType === 'astro') {
    const astroRing = new THREE.Mesh(
      GEO.astroHalo,
      getMat('astro_ring', () => new THREE.MeshBasicMaterial({ color: 0xef4444 })),
    );
    astroRing.rotation.x = Math.PI / 2;
    astroRing.position.y = 0.55;
    modelRoot.add(astroRing);

    const visor = new THREE.Mesh(
      GEO.shades,
      getMat('astro_visor', () => new THREE.MeshBasicMaterial({ color: 0xef4444 })),
    );
    visor.position.set(0, 0.49, 0.27);
    headGroup.add(visor);
  } else if (enemyType === 'skibidi_krampus') {
    const krampusHornMat = getMat('krampus_horn', () =>
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.45 }),
    );
    const hL = new THREE.Mesh(GEO.xmasHorn, krampusHornMat);
    hL.position.set(-0.22, 0.72, 0);
    hL.rotation.z = 0.45;
    const hR = new THREE.Mesh(GEO.xmasHorn, krampusHornMat);
    hR.position.set(0.22, 0.72, 0);
    hR.rotation.z = -0.45;
    headGroup.add(hL, hR);
  } else if (enemyType === 'caroler_trio') {
    const xmasRedMat = getMat('xmas_red', () =>
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.15 }),
    );
    const hat = new THREE.Mesh(GEO.santaHatCone, xmasRedMat);
    hat.position.set(0, 0.82, 0);
    headGroup.add(hat);
    // Two mini caroler heads flanking the main toilet
    for (const side of [-1, 1]) {
      const miniHead = new THREE.Mesh(GEO.head, skinMat);
      miniHead.scale.setScalar(0.62);
      miniHead.position.set(side * 0.42, 0.36, 0.05);
      headGroup.add(miniHead);
    }
  } else if (enemyType === 'frost_toilet') {
    const iceSpikeMat = getMat('frost_spike', () =>
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.15,
      }),
    );
    const spikeTop = new THREE.Mesh(GEO.xmasHorn, iceSpikeMat);
    spikeTop.position.set(0, 0.78, 0);
    headGroup.add(spikeTop);
  } else if (isNightmareEnemy && !isNightmareBoss) {
    const nmHornMat = getMat('nm_enemy_horn', () =>
      new THREE.MeshStandardMaterial({
        color: 0x1a0624,
        emissive: 0x9333ea,
        emissiveIntensity: 0.55,
      }),
    );
    const hL = new THREE.Mesh(GEO.xmasHorn, nmHornMat);
    hL.position.set(-0.22, 0.72, 0);
    hL.rotation.z = 0.45;
    const hR = new THREE.Mesh(GEO.xmasHorn, nmHornMat);
    hR.position.set(0.22, 0.72, 0);
    hR.rotation.z = -0.45;
    headGroup.add(hL, hR);
    if (enemyType === 'dread_juggernaut') {
      const aura = new THREE.Mesh(
        GEO.astroHalo,
        getMat('nm_jug_ring', () => new THREE.MeshBasicMaterial({ color: 0xc084fc })),
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = 0.52;
      modelRoot.add(aura);
    }
  } else if (
    enemyType === 'rocket' ||
    enemyType === 'boss' ||
    enemyType === 'xmas_jetpack_trio' ||
    isXmasBoss ||
    isNightmareBoss ||
    isWeatherBoss
  ) {
    const podMat = getMat(isWeatherBoss ? 'weather_boss_pod' : isXmasBoss ? 'frost_pod' : 'pod_metal', () =>
      new THREE.MeshStandardMaterial({
        color: isWeatherBoss
          ? 0x3b0764
          : isXmasBoss
            ? 0x0284c7
            : enemyType === 'xmas_jetpack_trio'
              ? 0xdc2626
              : 0x334155,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );
    const flameMat = getMat(
      isWeatherBoss
        ? 'flame_weather_boss'
        : isXmasBoss
          ? 'flame_frost'
          : enemyType === 'boss'
            ? 'flame_gold'
            : 'flame_orange',
      () =>
        new THREE.MeshBasicMaterial({
          color: isWeatherBoss
            ? 0xf43f5e
            : isXmasBoss
              ? 0x38bdf8
              : enemyType === 'boss'
                ? 0xfacc15
                : 0xf97316,
        }),
    );
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(GEO.pod, podMat);
      pod.rotation.x = Math.PI / 3;
      pod.position.set(side * 0.52, 0.9, -0.35);
      modelRoot.add(pod);

      const flame = new THREE.Mesh(GEO.flame, flameMat);
      flame.rotation.x = -Math.PI * 0.66;
      flame.position.set(side * 0.52, 0.72, -0.62);
      modelRoot.add(flame);
      thrusters.push(flame);
    }

    if (enemyType === 'xmas_jetpack_trio') {
      for (const side of [-1, 1]) {
        const mini = new THREE.Mesh(GEO.head, skinMat);
        mini.scale.setScalar(0.58);
        mini.position.set(side * 0.42, 0.38, 0.05);
        headGroup.add(mini);
      }
    }

    if (enemyType === 'boss') {
      const shades = new THREE.Mesh(
        GEO.shades,
        getMat('boss_shades', () =>
          new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1, metalness: 0.9 }),
        ),
      );
      shades.position.set(0, 0.49, 0.27);
      headGroup.add(shades);
    }

    if (isNightmareBoss) {
      const nmCrownMat = getMat('nm_boss_crown', () =>
        new THREE.MeshStandardMaterial({
          color: 0xff2a55,
          emissive: 0xe11d48,
          emissiveIntensity: 1.4,
          roughness: 0.15,
          metalness: 0.85,
        }),
      );
      const eclipseHalo = new THREE.Mesh(GEO.astroHalo, nmCrownMat);
      eclipseHalo.scale.setScalar(1.9);
      eclipseHalo.position.set(0, 0.9, -0.35);
      modelRoot.add(eclipseHalo);
      for (const side of [-1, 1]) {
        const bigHorn = new THREE.Mesh(
          GEO.xmasHorn,
          getMat('nm_boss_horn', () =>
            new THREE.MeshStandardMaterial({ color: 0x090410, emissive: 0x9333ea, emissiveIntensity: 0.6 }),
          ),
        );
        bigHorn.scale.set(1.4, 1.8, 1.4);
        bigHorn.position.set(side * 0.36, 0.92, 0);
        bigHorn.rotation.z = side * -0.5;
        headGroup.add(bigHorn);
      }
    }

    if (isXmasBoss) {
      const iceCrownMat = getMat('frost_boss_crown', () =>
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.95,
          roughness: 0.15,
          metalness: 0.8,
        }),
      );
      for (const side of [-1, 0, 1]) {
        const crownSpike = new THREE.Mesh(GEO.xmasHorn, iceCrownMat);
        crownSpike.position.set(side * 0.18, 0.76 - Math.abs(side) * 0.05, 0.02);
        crownSpike.rotation.z = -side * 0.32;
        headGroup.add(crownSpike);
      }
      // Giant Frost Aura Halo + Ice Hammer
      const bossHalo = new THREE.Mesh(
        GEO.astroHalo,
        getMat('frost_boss_halo', () => new THREE.MeshBasicMaterial({ color: 0x38bdf8 })),
      );
      bossHalo.rotation.x = Math.PI / 2;
      bossHalo.position.y = 0.55;
      modelRoot.add(bossHalo);

      const hammerShaft = new THREE.Mesh(GEO.frostHammerShaft, trimMat);
      hammerShaft.position.set(0.68, 0.85, 0.18);
      hammerShaft.rotation.z = -0.3;
      const hammerHead = new THREE.Mesh(GEO.frostHammerHead, iceCrownMat);
      hammerHead.position.set(0.86, 1.48, 0.18);
      hammerHead.rotation.z = -0.3;
      modelRoot.add(hammerShaft, hammerHead);
    }

    if (isWeatherBoss) {
      const omegaCrownMat = getMat('weather_boss_crown', () =>
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xe11d48,
          emissiveIntensity: 1.0,
          roughness: 0.15,
          metalness: 0.88,
        }),
      );
      for (const side of [-1, 0, 1]) {
        const crownSpike = new THREE.Mesh(GEO.xmasHorn, omegaCrownMat);
        crownSpike.position.set(side * 0.2, 0.78 - Math.abs(side) * 0.05, 0.02);
        crownSpike.rotation.z = -side * 0.34;
        headGroup.add(crownSpike);
      }
      const bossHalo = new THREE.Mesh(
        GEO.astroHalo,
        getMat('weather_boss_halo', () => new THREE.MeshBasicMaterial({ color: 0xf43f5e })),
      );
      bossHalo.rotation.x = Math.PI / 2;
      bossHalo.position.y = 0.58;
      modelRoot.add(bossHalo);

      const outerHalo = new THREE.Mesh(
        GEO.astroHalo,
        getMat('weather_boss_outer_halo', () => new THREE.MeshBasicMaterial({ color: 0xfacc15 })),
      );
      outerHalo.rotation.x = Math.PI / 2;
      outerHalo.scale.setScalar(1.38);
      outerHalo.position.y = 0.92;
      modelRoot.add(outerHalo);
    }
  }

  // Floating Health Bar
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 1.85 * def.scale, 0);
  group.add(hpBarGroup);

  const hpScaleX = Math.min(1.85, def.scale);
  const hpBg = new THREE.Mesh(
    GEO.hpBg,
    getMat('hp_bg', () => new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })),
  );
  hpBg.scale.x = hpScaleX;
  hpBarGroup.add(hpBg);

  const hpBarFill = new THREE.Mesh(
    GEO.hpFill,
    getMat(isXmasBoss ? 'hp_xmas_boss' : enemyType === 'boss' ? 'hp_boss' : 'hp_std', () =>
      new THREE.MeshBasicMaterial({
        color: isXmasBoss ? 0x38bdf8 : enemyType === 'boss' ? 0xf59e0b : 0x22c55e,
        side: THREE.DoubleSide,
      }),
    ),
  );
  hpBarFill.position.set((-1.07 * hpScaleX) / 2, 0, 0.01);
  hpBarFill.scale.x = hpScaleX;
  hpBarGroup.add(hpBarFill);

  return {
    group,
    headGroup,
    hpBarFill,
    hpBarGroup,
    thrusters,
    bodyMeshes,
  };
}

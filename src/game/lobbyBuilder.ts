import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface LobbyPortalRingHandle {
  mesh: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

export interface LobbyBeaconOrbHandle {
  mesh: THREE.Object3D;
  baseY: number;
  spinSpeed: number;
  bobAmp: number;
  phase: number;
}

export interface LobbyRadarHandle {
  mesh: THREE.Object3D;
  speed: number;
  sweepAmp: number;
  phase: number;
}

export interface LobbyHoverDroneHandle {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  baseY: number;
  orbitSpeed: number;
  phase: number;
}

export interface LobbyBannerHandle {
  mesh: THREE.Mesh;
  phase: number;
}

export interface LobbyAnimatedHandles {
  portalRings: LobbyPortalRingHandle[];
  beaconOrbs: LobbyBeaconOrbHandle[];
  radarDishes: LobbyRadarHandle[];
  hoverDrones: LobbyHoverDroneHandle[];
  bannerFlags: LobbyBannerHandle[];
  twinkleMaterials: THREE.MeshStandardMaterial[];
  relicCenterGroup: THREE.Group;
  summonMotes: THREE.Points;
  snowPoints: THREE.Points;
}

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createButtressFinGeo(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(width, 0);
  s.lineTo(width * 0.42, height * 0.65);
  s.lineTo(width * 0.18, height);
  s.lineTo(0, height);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function createArchRibGeo(outerR: number, innerR: number, depth: number, segments = 24): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const a = (i / segments) * Math.PI;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export function buildWideLobbyScene(
  lobbyGroup: THREE.Group,
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): LobbyAnimatedHandles {
  const portalRings: LobbyPortalRingHandle[] = [];
  const beaconOrbs: LobbyBeaconOrbHandle[] = [];
  const radarDishes: LobbyRadarHandle[] = [];
  const hoverDrones: LobbyHoverDroneHandle[] = [];
  const bannerFlags: LobbyBannerHandle[] = [];

  // --- Shared Calibrated PBR Materials (strictly distinct roughness/metalness tiers) ---
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    map: textures.metalPlate,
    roughness: 0.54,
    metalness: 0.42,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.metalPlate,
    roughness: 0.36,
    metalness: 0.78,
  });
  const slateSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.metalPlate,
    roughness: 0.25,
    metalness: 0.88,
  });
  const chromeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.14,
    metalness: 0.96,
  });
  const marbleTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.56,
    metalness: 0.08,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x78350f,
    emissiveIntensity: 0.38,
    roughness: 0.2,
    metalness: 0.92,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.2,
    roughness: 0.18,
    metalness: 0.35,
  });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.35,
  });
  const crimsonGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.35,
  });
  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 1.18,
    roughness: 0.18,
    metalness: 0.45,
  });
  const tintedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // =========================================================================
  // 1. EXPANSIVE TACTICAL PLAZA FLOOR & MULTI-TIER OCTAGONAL COMMAND TERRACE
  // =========================================================================
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    map: textures.lobbyPlazaTile,
    roughness: 0.72,
    metalness: 0.14,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  lobbyGroup.add(floor);

  const outerHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 9.5, 0.2, 8), obsidianMat);
  outerHubDisk.position.y = 0.1;
  outerHubDisk.rotation.y = Math.PI / 8;
  outerHubDisk.receiveShadow = true;
  lobbyGroup.add(outerHubDisk);

  const midHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.25, 0.16, 8), darkArmorMat);
  midHubDisk.position.y = 0.22;
  midHubDisk.rotation.y = Math.PI / 8;
  midHubDisk.receiveShadow = true;
  lobbyGroup.add(midHubDisk);

  const innerHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.95, 0.14, 8), slateSteelMat);
  innerHubDisk.position.y = 0.32;
  innerHubDisk.rotation.y = Math.PI / 8;
  innerHubDisk.receiveShadow = true;
  lobbyGroup.add(innerHubDisk);

  // Glowing Octagonal Trim Rings + Compass Emblem Floor Decal (offset >= 0.02 + polygonOffset)
  const hubOuterRing = new THREE.Mesh(
    new THREE.RingGeometry(8.55, 8.85, 8),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  hubOuterRing.rotation.x = -Math.PI / 2;
  hubOuterRing.rotation.z = Math.PI / 8;
  hubOuterRing.position.y = 0.22;
  lobbyGroup.add(hubOuterRing);

  const compassPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 13.2),
    new THREE.MeshBasicMaterial({
      map: textures.lobbyCompassEmblem,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  compassPlane.rotation.x = -Math.PI / 2;
  compassPlane.position.y = 0.325;
  lobbyGroup.add(compassPlane);

  // 8 Sculpted Terrace Corner Lantern Bollards
  const cPostGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.85, 8);
  const cCapGeo = new THREE.OctahedronGeometry(0.18, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 8.45;
    const cz = Math.sin(a) * 8.45;
    const cPost = new THREE.Mesh(cPostGeo, slateSteelMat);
    cPost.position.set(cx, 0.62, cz);
    cPost.castShadow = true;
    const cGem = new THREE.Mesh(cCapGeo, i % 2 === 0 ? cyanGlowMat : amberGlowMat);
    cGem.position.set(cx, 1.18, cz);
    lobbyGroup.add(cPost, cGem);
    beaconOrbs.push({ mesh: cGem, baseY: 1.18, spinSpeed: 1.3, bobAmp: 0.05, phase: i * 0.7 });
  }

  // Beveled Cross Avenues + NE Christmas Promenade
  const avenueMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.roadAsphalt,
    roughness: 0.62,
    metalness: 0.18,
  });
  const buildAvenue = (len: number, width: number, x: number, z: number, rotY: number, trimColor: number) => {
    const av = new THREE.Group();
    av.position.set(x, 0, z);
    av.rotation.y = rotY;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, len), avenueMat);
    deck.position.y = 0.04;
    deck.receiveShadow = true;
    av.add(deck);

    const curbGeo = new THREE.BoxGeometry(0.24, 0.15, len);
    [-width / 2 - 0.1, width / 2 + 0.1].forEach((cx) => {
      const curb = new THREE.Mesh(curbGeo, darkArmorMat);
      curb.position.set(cx, 0.075, 0);
      curb.receiveShadow = true;
      av.add(curb);
    });

    const laneMat = new THREE.MeshBasicMaterial({
      color: trimColor,
      transparent: true,
      opacity: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const laneStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, len - 1.2), laneMat);
    laneStrip.rotation.x = -Math.PI / 2;
    laneStrip.position.y = 0.095;
    av.add(laneStrip);

    lobbyGroup.add(av);
  };

  buildAvenue(11.5, 4.2, 0, -9.8, 0, 0xf59e0b); // North -> Gacha
  buildAvenue(11.5, 4.2, 0, 9.8, 0, 0xf43f5e); // South -> Battle
  buildAvenue(11.5, 4.2, 9.8, 0, Math.PI / 2, 0x22c55e); // East -> Co-op
  buildAvenue(11.5, 4.2, -9.8, 0, Math.PI / 2, 0x38bdf8); // West -> Armory
  buildAvenue(13.0, 3.2, 5.8, -5.8, -Math.PI / 4, 0x7dd3fc); // NE -> Christmas

  // =========================================================================
  // 2. CENTRAL HERO MONUMENT (0,0) — ALLIANCE TITAN CORE STATUE & HOVER DRONES
  // =========================================================================
  const centerGroup = new THREE.Group();
  lobbyGroup.add(centerGroup);

  // Lathe stepped octagonal pedestal profile
  const plinthPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(2.75, 0),
    new THREE.Vector2(2.55, 0.36),
    new THREE.Vector2(2.05, 0.42),
    new THREE.Vector2(1.85, 1.02),
    new THREE.Vector2(1.52, 1.15),
    new THREE.Vector2(1.38, 1.56),
    new THREE.Vector2(1.62, 1.7),
    new THREE.Vector2(0, 1.7),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthPoints, 8);
  const plinthMesh = new THREE.Mesh(plinthGeo, darkArmorMat);
  plinthMesh.position.y = 0.38;
  plinthMesh.rotation.y = Math.PI / 8;
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  centerGroup.add(plinthMesh);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.08, 10, 24), goldTrimMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 2.06;
  centerGroup.add(collarRing);

  // 4 Sculpted Flying Buttress Fins
  const finGeo = createButtressFinGeo(0.76, 1.45, 0.24);
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(finGeo, slateSteelMat);
    fin.position.set(Math.cos(a) * 1.45, 0.48, Math.sin(a) * 1.45);
    fin.rotation.y = -a;
    fin.castShadow = true;
    centerGroup.add(fin);

    const finVent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.28), cyanGlowMat);
    finVent.position.set(Math.cos(a) * 1.65, 1.12, Math.sin(a) * 1.65);
    finVent.rotation.y = -a;
    centerGroup.add(finVent);
  }

  // Sculpted Hero Alliance Titan Cameraman-Core Bust (Zero-404 12-Part Procedural Hero)
  const relicCenterGroup = new THREE.Group();
  relicCenterGroup.position.set(0, 2.22, 0);
  centerGroup.add(relicCenterGroup);

  const bustChest = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.5, 0.92, 8), slateSteelMat);
  bustChest.position.y = 0.5;
  bustChest.castShadow = true;
  relicCenterGroup.add(bustChest);

  const chestReactorHousing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 10, 24), goldTrimMat);
  chestReactorHousing.position.set(0, 0.56, 0.52);
  relicCenterGroup.add(chestReactorHousing);

  const chestCore = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), cyanGlowMat);
  chestCore.position.set(0, 0.56, 0.5);
  relicCenterGroup.add(chestCore);

  // Armored Shoulder Pauldrons
  [-0.78, 0.78].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.72), darkArmorMat);
    pauldron.position.set(sx, 0.82, 0);
    pauldron.rotation.z = sx > 0 ? -0.22 : 0.22;
    pauldron.castShadow = true;
    const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.75), goldTrimMat);
    pTrim.position.set(sx, 0.98, 0);
    pTrim.rotation.z = sx > 0 ? -0.22 : 0.22;
    relicCenterGroup.add(pauldron, pTrim);
  });

  // Iconic Titan Camera Head with Multi-Lens Sapphire Optic & Crown Crest
  const headChassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.96), chromeTrimMat);
  headChassis.position.set(0, 1.32, 0.04);
  headChassis.castShadow = true;
  relicCenterGroup.add(headChassis);

  const headTopVisor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 1.12), darkArmorMat);
  headTopVisor.position.set(0, 1.62, 0.12);
  relicCenterGroup.add(headTopVisor);

  const lensBarrelOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.34, 16), darkArmorMat);
  lensBarrelOuter.rotation.x = Math.PI / 2;
  lensBarrelOuter.position.set(0, 1.3, 0.62);
  relicCenterGroup.add(lensBarrelOuter);

  const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16), cyanGlowMat);
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.set(0, 1.3, 0.78);
  relicCenterGroup.add(lensGlass);

  // Golden Crown Crest + Twin Side Antenna Fins
  const crownGeo = new THREE.ExtrudeGeometry(createStarShape(0.28, 0.13, 5), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  crownGeo.translate(0, 0, -0.04);
  const heroCrown = new THREE.Mesh(crownGeo, goldTrimMat);
  heroCrown.position.set(0, 1.92, 0.08);
  relicCenterGroup.add(heroCrown);

  [-0.48, 0.48].forEach((ax) => {
    const earFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.26), goldTrimMat);
    earFin.position.set(ax, 1.48, -0.1);
    earFin.rotation.z = ax > 0 ? -0.18 : 0.18;
    relicCenterGroup.add(earFin);
  });

  // Counter-Rotating Orbital Gyro Rings around Monument
  const gyro1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.055, 10, 40), cyanGlowMat);
  gyro1.position.set(0, 3.05, 0);
  gyro1.rotation.x = 0.58;
  centerGroup.add(gyro1);
  portalRings.push({ mesh: gyro1, axis: 'z', speed: 1.05 });

  const gyro2 = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.05, 10, 36), amberGlowMat);
  gyro2.position.set(0, 3.05, 0);
  gyro2.rotation.x = -0.62;
  gyro2.rotation.y = 0.75;
  centerGroup.add(gyro2);
  portalRings.push({ mesh: gyro2, axis: 'z', speed: -1.35 });

  // 4 Orbiting Alliance Patrol Mini-Drones around the Central Terrace
  for (let d = 0; d < 4; d++) {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), slateSteelMat);
    hull.scale.set(1.2, 0.65, 1.45);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.28), darkArmorMat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cyanGlowMat);
    eye.position.set(0, 0, 0.28);
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.14, 8), amberGlowMat);
    thruster.position.set(0, -0.14, 0);
    drone.add(hull, wing, eye, thruster);
    lobbyGroup.add(drone);
    hoverDrones.push({
      group: drone,
      centerX: 0,
      centerZ: 0,
      radius: 4.9,
      baseY: 3.9,
      orbitSpeed: 0.48,
      phase: (d / 4) * Math.PI * 2,
    });
  }

  // 4 Alliance Holographic Banner Stands at Inner Terrace Diagonals
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.4,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const bannerGeo = new THREE.PlaneGeometry(0.95, 2.2, 1, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    if (i === 3) continue; // Keep NE Christmas avenue clear
    const bx = Math.cos(a) * 6.4;
    const bz = Math.sin(a) * 6.4;
    const poleGroup = new THREE.Group();
    poleGroup.position.set(bx, 0.28, bz);
    poleGroup.rotation.y = -a + Math.PI / 2;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.32, 8), darkArmorMat);
    base.position.y = 0.16;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.1, 8), chromeTrimMat);
    mast.position.y = 2.05;
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8), goldTrimMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 3.85, 0.16);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldTrimMat);
    finial.position.y = 4.2;

    const flag = new THREE.Mesh(bannerGeo, bannerMat);
    flag.position.set(0, 2.7, 0.16);

    poleGroup.add(base, mast, crossbar, finial, flag);
    lobbyGroup.add(poleGroup);
    bannerFlags.push({ mesh: flag, phase: i * 1.4 });
  }

  // =========================================================================
  // 3. NORTH ZONE (0, -14.5): GRAND SUMMON TRIUMPHAL SHRINE (GACHA)
  // =========================================================================
  const gachaGroup = new THREE.Group();
  gachaGroup.position.set(0, 0, -14.5);
  lobbyGroup.add(gachaGroup);

  const gachaTier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.75, 0.26, 8), obsidianMat);
  gachaTier1.position.y = 0.13;
  gachaTier1.rotation.y = Math.PI / 8;
  gachaTier1.receiveShadow = true;
  const gachaTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.9, 0.18, 8), darkArmorMat);
  gachaTier2.position.y = 0.32;
  gachaTier2.rotation.y = Math.PI / 8;
  gachaTier2.receiveShadow = true;
  gachaGroup.add(gachaTier1, gachaTier2);

  const gachaSigilRing = new THREE.Mesh(
    new THREE.RingGeometry(3.15, 3.58, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  gachaSigilRing.rotation.x = -Math.PI / 2;
  gachaSigilRing.position.y = 0.425;
  gachaGroup.add(gachaSigilRing);

  const gachaPillarGeo = new THREE.CylinderGeometry(0.42, 0.52, 5.1, 8);
  const gachaFinGeo = createButtressFinGeo(0.7, 2.6, 0.2);
  [-2.65, 2.65].forEach((px, idx) => {
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.65, 8), slateSteelMat);
    pBase.position.set(px, 0.72, 0);
    pBase.castShadow = true;
    const pCol = new THREE.Mesh(gachaPillarGeo, darkArmorMat);
    pCol.position.set(px, 3.4, 0);
    pCol.castShadow = true;
    const pStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.2, 0.92), cyanGlowMat);
    pStrip.position.set(px, 3.4, 0);
    const pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.65, 0.42, 8), goldTrimMat);
    pCap.position.set(px, 6.05, 0);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), amberGlowMat);
    lantern.position.set(px, 6.75, 0);
    const sideFin = new THREE.Mesh(gachaFinGeo, slateSteelMat);
    sideFin.position.set(px + (idx === 0 ? -0.45 : 0.45), 0.45, 0);
    if (idx === 0) sideFin.rotation.y = Math.PI;
    gachaGroup.add(pBase, pCol, pStrip, pCap, lantern, sideFin);
    beaconOrbs.push({ mesh: lantern, baseY: 6.75, spinSpeed: 1.4, bobAmp: 0.1, phase: idx * 1.5 });
  });

  // Sculpted Extruded Triumphal Arch + Gold Crown Arch Rib
  const gachaArchMain = new THREE.Mesh(createArchRibGeo(3.05, 2.25, 0.92, 24), slateSteelMat);
  gachaArchMain.position.set(0, 5.75, 0);
  gachaArchMain.castShadow = true;
  const gachaArchGold = new THREE.Mesh(createArchRibGeo(3.15, 2.95, 0.3, 24), goldTrimMat);
  gachaArchGold.position.set(0, 5.75, 0);
  gachaGroup.add(gachaArchMain, gachaArchGold);

  const gachaCrownStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.75, 0.34, 5), {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
    goldTrimMat,
  );
  gachaCrownStar.geometry.translate(0, 0, -0.12);
  gachaCrownStar.position.set(0, 9.45, 0);
  gachaGroup.add(gachaCrownStar);
  beaconOrbs.push({ mesh: gachaCrownStar, baseY: 9.45, spinSpeed: 1.1, bobAmp: 0.12, phase: 0 });

  [0x38bdf8, 0xa855f7, 0xf59e0b].forEach((col, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.15 - i * 0.38, 0.07, 10, 36),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    ring.position.set(0, 3.25, 0);
    gachaGroup.add(ring);
    portalRings.push({ mesh: ring, axis: 'z', speed: i % 2 === 0 ? 1.2 : -1.55 });
  });

  const summonCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      metalness: 0.8,
    }),
  );
  summonCore.position.set(0, 3.25, 0);
  gachaGroup.add(summonCore);
  beaconOrbs.push({ mesh: summonCore, baseY: 3.25, spinSpeed: 1.8, bobAmp: 0.18, phase: 0.8 });

  const gachaMembrane = new THREE.Mesh(
    new THREE.CircleGeometry(2.08, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  gachaMembrane.position.set(0, 3.25, 0);
  gachaGroup.add(gachaMembrane);

  // =========================================================================
  // 4. EAST ZONE (+14.5, 0): ALLIANCE CO-OP ORBITAL RELAY GATE (ONLINE)
  // =========================================================================
  const onlineGroup = new THREE.Group();
  onlineGroup.position.set(14.5, 0, 0);
  onlineGroup.rotation.y = -Math.PI / 2;
  lobbyGroup.add(onlineGroup);

  const onlineTier1 = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 4.35, 0.24, 16), obsidianMat);
  onlineTier1.position.y = 0.12;
  onlineTier1.receiveShadow = true;
  const onlineTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.55, 0.16, 16), darkArmorMat);
  onlineTier2.position.y = 0.3;
  onlineTier2.receiveShadow = true;
  onlineGroup.add(onlineTier1, onlineTier2);

  const onlinePad = new THREE.Mesh(
    new THREE.RingGeometry(2.95, 3.3, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  onlinePad.rotation.x = -Math.PI / 2;
  onlinePad.position.y = 0.395;
  onlineGroup.add(onlinePad);

  // Parabolic Radar Dish Profile (LatheGeometry)
  const dishPoints = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.58, 0.18),
    new THREE.Vector2(0.82, 0.42),
  ];
  const radarDishGeo = new THREE.LatheGeometry(dishPoints, 18);

  [-2.35, 2.35].forEach((px, idx) => {
    const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 1.15), darkArmorMat);
    pylonBase.position.set(px, 0.62, 0);
    pylonBase.castShadow = true;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.76, 4.5, 0.88), slateSteelMat);
    pylon.position.set(px, 2.95, 0);
    pylon.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.8, 0.94), emeraldGlowMat);
    strip.position.set(px, 2.95, 0);
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.55, 10), darkArmorMat);
    mount.position.set(px, 5.45, 0);

    // Rotating Parabolic Dish Assembly
    const radarPivot = new THREE.Group();
    radarPivot.position.set(px, 5.95, 0);
    const dish = new THREE.Mesh(radarDishGeo, chromeTrimMat);
    dish.rotation.x = Math.PI * 0.35;
    const feedArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 8), darkArmorMat);
    feedArm.rotation.x = Math.PI * 0.35;
    feedArm.position.set(0, 0.16, 0.32);
    const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), emeraldGlowMat);
    feedTip.position.set(0, 0.3, 0.54);
    radarPivot.add(dish, feedArm, feedTip);

    onlineGroup.add(pylonBase, pylon, strip, mount, radarPivot);
    radarDishes.push({ mesh: radarPivot, speed: 0.95, sweepAmp: 0.75, phase: idx * Math.PI * 0.7 });
  });

  const onlineBridge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.58, 1.05), darkArmorMat);
  onlineBridge.position.set(0, 5.2, 0);
  onlineBridge.castShadow = true;
  onlineGroup.add(onlineBridge);

  // Holographic Network Globe above Relay Arch
  const holoGlobe = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.7, 1),
    new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true }),
  );
  holoGlobe.position.set(0, 6.45, 0);
  onlineGroup.add(holoGlobe);
  beaconOrbs.push({ mesh: holoGlobe, baseY: 6.45, spinSpeed: 0.9, bobAmp: 0.12, phase: 1.2 });

  const onlineRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.085, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0x22c55e }),
  );
  onlineRing1.position.set(0, 2.8, 0);
  onlineGroup.add(onlineRing1);
  portalRings.push({ mesh: onlineRing1, axis: 'z', speed: 1.1 });

  const onlineRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.05, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }),
  );
  onlineRing2.position.set(0, 2.8, 0);
  onlineGroup.add(onlineRing2);
  portalRings.push({ mesh: onlineRing2, axis: 'z', speed: -1.45 });

  const onlineMembrane = new THREE.Mesh(
    new THREE.CircleGeometry(1.66, 28),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  onlineMembrane.position.set(0, 2.8, 0);
  onlineGroup.add(onlineMembrane);

  // =========================================================================
  // 5. WEST ZONE (-15.0, 0): ALLIANCE TECH ARSENAL & HERO DISPLAY HANGAR (ARMORY)
  // =========================================================================
  const armoryGroup = new THREE.Group();
  armoryGroup.position.set(-15.0, 0, 0);
  lobbyGroup.add(armoryGroup);

  const armoryStage = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.45, 0.24, 24), obsidianMat);
  armoryStage.position.y = 0.12;
  armoryStage.receiveShadow = true;
  armoryGroup.add(armoryStage);

  const armoryInnerDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.35, 5.55, 0.1, 24), darkArmorMat);
  armoryInnerDeck.position.y = 0.26;
  armoryInnerDeck.receiveShadow = true;
  armoryGroup.add(armoryInnerDeck);

  const armoryPad = new THREE.Mesh(
    new THREE.RingGeometry(5.4, 5.8, 36),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  armoryPad.rotation.x = -Math.PI / 2;
  armoryPad.position.y = 0.26;
  armoryGroup.add(armoryPad);

  // Curved Hangar Wall with Glowing Ribs, Tinted Glass Skylight Bays & Overhead Cantilever Trusses
  const armoryBackdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(5.65, 5.65, 4.5, 24, 1, true, Math.PI * 1.12, Math.PI * 0.76),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      map: textures.metalPlate,
      roughness: 0.42,
      metalness: 0.76,
      side: THREE.DoubleSide,
    }),
  );
  armoryBackdrop.position.set(0, 2.45, 0);
  armoryGroup.add(armoryBackdrop);

  const armoryGlassCanopy = new THREE.Mesh(
    new THREE.CylinderGeometry(5.52, 5.52, 1.35, 24, 1, true, Math.PI * 1.15, Math.PI * 0.7),
    tintedGlassMat,
  );
  armoryGlassCanopy.position.set(0, 4.85, 0);
  armoryGroup.add(armoryGlassCanopy);

  for (let r = -2; r <= 2; r++) {
    const a = Math.PI + r * 0.36;
    const ribPillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.1, 0.52), slateSteelMat);
    ribPillar.position.set(Math.cos(a) * 5.55, 2.75, Math.sin(a) * 5.55);
    ribPillar.rotation.y = -a;
    ribPillar.castShadow = true;
    armoryGroup.add(ribPillar);

    const ribStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.2, 0.56), cyanGlowMat);
    ribStrip.position.set(Math.cos(a) * 5.45, 2.7, Math.sin(a) * 5.45);
    ribStrip.rotation.y = -a;
    armoryGroup.add(ribStrip);

    const ribArm = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.32, 0.38), slateSteelMat);
    ribArm.position.set(Math.cos(a) * 4.2, 5.25, Math.sin(a) * 4.2);
    ribArm.rotation.y = -a;
    armoryGroup.add(ribArm);
  }

  const armoryHalo = new THREE.Mesh(
    new THREE.TorusGeometry(4.65, 0.09, 10, 32, Math.PI * 0.78),
    cyanGlowMat,
  );
  armoryHalo.rotation.x = Math.PI / 2;
  armoryHalo.rotation.z = Math.PI * 0.61;
  armoryHalo.position.set(0, 5.38, 0);
  armoryGroup.add(armoryHalo);

  // Flanking Armory Supply Crates & Energy Conduit Coils (outside unit pedestal slots)
  [-6.8, 6.8].forEach((pz, sideIdx) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.82), darkArmorMat);
    crate.position.set(-2.4, 0.36, pz);
    crate.rotation.y = sideIdx === 0 ? 0.35 : -0.35;
    crate.castShadow = true;
    const crateLid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.88), goldTrimMat);
    crateLid.position.set(-2.4, 0.74, pz);
    crateLid.rotation.y = sideIdx === 0 ? 0.35 : -0.35;
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.35, 10), slateSteelMat);
    coil.position.set(-3.6, 0.68, pz * 0.88);
    const coilRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 16), cyanGlowMat);
    coilRing.rotation.x = Math.PI / 2;
    coilRing.position.set(-3.6, 1.15, pz * 0.88);
    armoryGroup.add(crate, crateLid, coil, coilRing);
  });

  // =========================================================================
  // 6. SOUTH ZONE (0, +14.5): FORTIFIED WAR DISPATCH BASTION (BATTLE GATE)
  // =========================================================================
  const battleGate = new THREE.Group();
  battleGate.position.set(0, 0, 14.5);
  lobbyGroup.add(battleGate);

  const gateTier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.55, 0.26, 8), obsidianMat);
  gateTier1.position.y = 0.13;
  gateTier1.rotation.y = Math.PI / 8;
  gateTier1.receiveShadow = true;
  const gateTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.68, 0.18, 8), darkArmorMat);
  gateTier2.position.y = 0.32;
  gateTier2.rotation.y = Math.PI / 8;
  gateTier2.receiveShadow = true;
  battleGate.add(gateTier1, gateTier2);

  const gatePad = new THREE.Mesh(
    new THREE.RingGeometry(3.05, 3.45, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  gatePad.rotation.x = -Math.PI / 2;
  gatePad.position.y = 0.42;
  battleGate.add(gatePad);

  const bunkerShieldGeo = createButtressFinGeo(0.85, 2.9, 1.25);
  [-2.55, 2.55].forEach((px, idx) => {
    const bastionBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 1.65), obsidianMat);
    bastionBase.position.set(px, 0.72, 0);
    bastionBase.castShadow = true;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.45, 1.18), slateSteelMat);
    tower.position.set(px, 3.4, 0);
    tower.castShadow = true;
    const shield = new THREE.Mesh(bunkerShieldGeo, darkArmorMat);
    shield.position.set(px + (idx === 0 ? -0.6 : 0.6), 0.45, 0);
    if (idx === 0) shield.rotation.y = Math.PI;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.5, 1.24), crimsonGlowMat);
    slit.position.set(px, 3.4, 0);

    // Rotating Rooftop Defense Spotlight / Watch Turret
    const turretMount = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.45, 8), darkArmorMat);
    turretMount.position.set(px, 5.85, 0);
    const turretPivot = new THREE.Group();
    turretPivot.position.set(px, 6.22, 0);
    const turretHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.75), slateSteelMat);
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 8), chromeTrimMat);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.16, 0, -0.55);
    const barrelR = barrelL.clone();
    barrelR.position.set(0.16, 0, -0.55);
    const warnGem = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), crimsonGlowMat);
    warnGem.position.set(0, 0.3, 0);
    turretPivot.add(turretHead, barrelL, barrelR, warnGem);

    battleGate.add(bastionBase, tower, shield, slit, turretMount, turretPivot);
    radarDishes.push({ mesh: turretPivot, speed: 0.7, sweepAmp: 0.65, phase: idx * 1.4 });
  });

  const bBridge = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.9, 1.38), darkArmorMat);
  bBridge.position.set(0, 5.32, 0);
  bBridge.castShadow = true;
  const bTrim = new THREE.Mesh(new THREE.BoxGeometry(6.45, 0.14, 1.44), goldTrimMat);
  bTrim.position.set(0, 5.8, 0);
  battleGate.add(bBridge, bTrim);

  const bCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crimsonGlowMat);
  bCrest.position.set(0, 6.55, 0);
  battleGate.add(bCrest);
  beaconOrbs.push({ mesh: bCrest, baseY: 6.55, spinSpeed: 1.5, bobAmp: 0.12, phase: 0.5 });

  const bBarrier = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 4.4),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  bBarrier.position.set(0, 2.65, 0);
  battleGate.add(bBarrier);

  const bPortalRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.72, 0.075, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
  );
  bPortalRing.position.set(0, 2.75, 0);
  battleGate.add(bPortalRing);
  portalRings.push({ mesh: bPortalRing, axis: 'z', speed: -1.25 });

  // =========================================================================
  // 7. CHRISTMAS FESTIVAL DECORATIONS: LAYERED TREES, GIFTS & EXPRESSIVE SNOWMAN
  // =========================================================================
  const ribbonMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const getGiftMat = (hex: number, rough: number, metal: number) => {
    if (!ribbonMatCache.has(hex)) {
      ribbonMatCache.set(
        hex,
        new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }),
      );
    }
    return ribbonMatCache.get(hex)!;
  };

  const buildGiftBox = (x: number, z: number, scale: number, boxHex: number, ribbonHex: number, rotY = 0) => {
    const gift = new THREE.Group();
    gift.position.set(x, 0, z);
    gift.rotation.y = rotY;
    gift.scale.setScalar(scale);

    const boxMat = getGiftMat(boxHex, 0.42, 0.18);
    const ribMat = getGiftMat(ribbonHex, 0.24, 0.72);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.84), boxMat);
    body.position.y = 0.39;
    body.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), boxMat);
    lid.position.y = 0.82;
    lid.castShadow = true;
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.9, 0.16), ribMat);
    rib1.position.y = 0.46;
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.94), ribMat);
    rib2.position.y = 0.46;

    // Top Ribbon Bow Loops
    [-0.14, 0.14].forEach((bx) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 6, 12), ribMat);
      loop.position.set(bx, 0.98, 0);
      loop.rotation.y = bx > 0 ? 0.3 : -0.3;
      gift.add(loop);
    });

    gift.add(body, lid, rib1, rib2);
    lobbyGroup.add(gift);
  };

  // Shared 5 Twinkling Ornament Bulb Materials (reused for smooth synchronized pulsing without draw-call bloat)
  const bulbColors = [0xef4444, 0xfacc15, 0x38bdf8, 0x22c55e, 0xf472b6];
  const twinkleMaterials = bulbColors.map(
    (col) =>
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.1,
        roughness: 0.2,
        metalness: 0.5,
      }),
  );

  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82, metalness: 0.04 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92, metalness: 0.02 });
  const treeFoliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, metalness: 0.05 });
  const treeStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.48, 0.21, 5), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  treeStarGeo.translate(0, 0, -0.06);

  const buildChristmasTree = (tx: number, tz: number, treeScale = 1.0) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(treeScale);

    // Flared planter collar + bark trunk
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.28, 12), darkArmorMat);
    planter.position.y = 0.14;
    planter.receiveShadow = true;
    const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.35, 10), barkMat);
    tTrunk.position.y = 0.82;
    tTrunk.castShadow = true;
    tree.add(planter, tTrunk);

    // 4 Multi-Faceted Bough Tiers + Snow Trim Caps
    const tierWidths = [2.35, 1.85, 1.35, 0.85];
    const tierHeights = [1.85, 1.6, 1.35, 1.1];
    const tierY = [2.05, 3.15, 4.15, 5.0];
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tierWidths[i], tierHeights[i], 9), treeFoliageMat);
      cone.position.y = tierY[i];
      cone.rotation.y = i * 0.35;
      cone.castShadow = true;
      tree.add(cone);

      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(tierWidths[i] * 0.72, tierHeights[i] * 0.42, 9),
        snowMat,
      );
      snowCap.position.y = tierY[i] + tierHeights[i] * 0.31;
      snowCap.rotation.y = i * 0.35;
      tree.add(snowCap);
    }

    // Spiraling Golden Garland Ribbon (TubeGeometry)
    const spiralPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 32; s++) {
      const t = s / 32;
      const y = 1.35 + t * 3.9;
      const r = (1 - t * 0.72) * 2.18;
      const a = t * Math.PI * 5.5;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const garlandMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 40, 0.055, 6, false),
      goldTrimMat,
    );
    tree.add(garlandMesh);

    const star = new THREE.Mesh(treeStarGeo, amberGlowMat);
    star.position.y = 5.9;
    tree.add(star);
    beaconOrbs.push({ mesh: star, baseY: 5.9, spinSpeed: 1.2, bobAmp: 0.06, phase: tx + tz });

    const bulbGeo = new THREE.SphereGeometry(0.115, 8, 6);
    for (let b = 0; b < 15; b++) {
      const layer = b % 4;
      const angle = b * 1.48;
      const rad = tierWidths[layer] * 0.76;
      const bulb = new THREE.Mesh(bulbGeo, twinkleMaterials[b % twinkleMaterials.length]);
      bulb.position.set(Math.cos(angle) * rad, tierY[layer] - 0.35, Math.sin(angle) * rad);
      tree.add(bulb);
    }
    lobbyGroup.add(tree);
  };

  buildChristmasTree(-9.2, -9.6, 1.28);
  buildChristmasTree(9.4, 9.2, 0.96);
  buildChristmasTree(-9.6, 9.2, 0.92);
  buildGiftBox(-7.5, -8.3, 1.05, 0xdc2626, 0xfacc15, 0.25);
  buildGiftBox(-10.6, -8.1, 0.88, 0x16a34a, 0xf8fafc, -0.4);
  buildGiftBox(-8.6, -11.5, 1.15, 0x2563eb, 0xfde047, 0.55);
  buildGiftBox(2.9, 3.7, 0.72, 0xdc2626, 0xfde047, 0.3);
  buildGiftBox(-3.0, 3.9, 0.68, 0x059669, 0xf8fafc, -0.25);

  // =========================================================================
  // 8. NORTHEAST ZONE (+10.5, -10.5): FROSTED WINTER CHRISTMAS PAVILION
  // =========================================================================
  const xmasGachaGroup = new THREE.Group();
  xmasGachaGroup.position.set(10.5, 0, -10.5);
  xmasGachaGroup.rotation.y = -Math.PI / 4;
  lobbyGroup.add(xmasGachaGroup);

  const xmasStage = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.2, 0.24, 24), snowMat);
  xmasStage.position.y = 0.12;
  xmasStage.receiveShadow = true;
  xmasGachaGroup.add(xmasStage);

  const xmasPadOuter = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 3.78, 36),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  xmasPadOuter.rotation.x = -Math.PI / 2;
  xmasPadOuter.position.y = 0.25;
  xmasGachaGroup.add(xmasPadOuter);

  const xmasPadInner = new THREE.Mesh(
    new THREE.CircleGeometry(3.32, 32),
    new THREE.MeshBasicMaterial({
      color: 0x0c4a6e,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    }),
  );
  xmasPadInner.rotation.x = -Math.PI / 2;
  xmasPadInner.position.y = 0.245;
  xmasGachaGroup.add(xmasPadInner);

  const candyRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.22,
  });
  const candyWhiteMat = snowMat;

  [-2.25, 2.25].forEach((px) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.42, 12), marbleTrimMat);
    ped.position.set(px, 0.4, 0);
    xmasGachaGroup.add(ped);
    for (let seg = 0; seg < 7; seg++) {
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.66, 12),
        seg % 2 === 0 ? candyRedMat : candyWhiteMat,
      );
      stripe.position.set(px, 0.8 + seg * 0.65, 0);
      stripe.castShadow = true;
      xmasGachaGroup.add(stripe);
    }
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goldTrimMat);
    finial.position.set(px, 5.25, 0);
    xmasGachaGroup.add(finial);
  });

  // Candy Arch + Snow Mantle + Garland Wreath + Twin Sleigh Bells
  const candyArch = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.3, 12, 28, Math.PI), candyRedMat);
  candyArch.position.set(0, 4.95, 0);
  candyArch.castShadow = true;
  const snowMantle = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.14, 8, 28, Math.PI * 0.92), snowMat);
  snowMantle.position.set(0, 5.05, 0);
  snowMantle.rotation.z = Math.PI * 0.04;
  xmasGachaGroup.add(candyArch, snowMantle);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.18, 10, 22), treeFoliageMat);
  wreath.position.set(0, 7.22, 0.26);
  const wreathBow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.14), candyRedMat);
  wreathBow.position.set(0, 7.82, 0.34);
  const bellL = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 12), goldTrimMat);
  bellL.position.set(-0.2, 7.05, 0.32);
  bellL.rotation.z = 0.2;
  const bellR = bellL.clone();
  bellR.position.set(0.2, 7.05, 0.32);
  bellR.rotation.z = -0.2;
  xmasGachaGroup.add(wreath, wreathBow, bellL, bellR);

  // Expressive 3D Snowman (coal eyes, buttons, carrot nose, scarf tails, twig arms, holly top hat)
  const snowman = new THREE.Group();
  snowman.position.set(2.95, 0.22, 1.4);
  snowman.rotation.y = -0.4;
  const sBot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), snowMat);
  sBot.position.y = 0.62;
  sBot.castShadow = true;
  const sMid = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), snowMat);
  sMid.position.y = 1.5;
  sMid.castShadow = true;
  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), snowMat);
  sHead.position.y = 2.2;
  sHead.castShadow = true;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.085, 8, 18), candyRedMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.9;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.08), candyRedMat);
  scarfTail.position.set(0.24, 1.66, 0.28);
  scarfTail.rotation.z = 0.25;
  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }),
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 2.2, 0.44);
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 });
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), coalMat);
    eye.position.set(ex, 2.3, 0.31);
    snowman.add(eye);
  });
  [1.36, 1.56, 1.72].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), coalMat);
    btn.position.set(0, by, 0.47);
    snowman.add(btn);
  });
  [-0.55, 0.55].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.72, 6), barkMat);
    arm.position.set(ax, 1.62, 0);
    arm.rotation.z = ax > 0 ? -0.95 : 0.95;
    snowman.add(arm);
  });
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 14), coalMat);
  hatBrim.position.y = 2.5;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), candyRedMat);
  hatBand.position.y = 2.58;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.38, 14), coalMat);
  hatCrown.position.y = 2.78;
  snowman.add(sBot, sMid, sHead, scarf, scarfTail, carrot, hatBrim, hatBand, hatCrown);
  xmasGachaGroup.add(snowman);

  const xRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.82, 0.08, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  xRing1.position.set(0, 2.75, 0);
  xmasGachaGroup.add(xRing1);
  portalRings.push({ mesh: xRing1, axis: 'z', speed: 1.2 });

  const xRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.07, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  xRing2.position.set(0, 2.75, 0);
  xmasGachaGroup.add(xRing2);
  portalRings.push({ mesh: xRing2, axis: 'z', speed: -1.6 });

  const xCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.25,
      roughness: 0.15,
      metalness: 0.7,
    }),
  );
  xCore.position.set(0, 2.75, 0);
  xmasGachaGroup.add(xCore);
  beaconOrbs.push({ mesh: xCore, baseY: 2.75, spinSpeed: 1.6, bobAmp: 0.16, phase: 2.1 });

  buildGiftBox(10.6, -10.5, 0.95, 0x0ea5e9, 0xfde047, 0.2);
  buildGiftBox(8.1, -12.3, 0.74, 0xdc2626, 0xf8fafc, -0.35);

  // =========================================================================
  // 9. ORNATE DUAL-ARM AVENUE LAMPS & INSTANCED PERIMETER / NATURAL FRAMING
  // =========================================================================
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lampBaseGeo = new THREE.CylinderGeometry(0.22, 0.3, 0.45, 8);
  const lampPoleGeo = new THREE.CylinderGeometry(0.075, 0.12, 3.9, 8);
  const lampArmGeo = new THREE.BoxGeometry(0.88, 0.1, 0.1);
  const lampLanternGeo = new THREE.OctahedronGeometry(0.24, 0);
  const lampHaloGeo = new THREE.PlaneGeometry(2.6, 2.6);

  const lampPositions: [number, number, number][] = [
    [-2.7, -8.2, 0],
    [2.7, -8.2, Math.PI],
    [-2.7, 8.2, 0],
    [2.7, 8.2, Math.PI],
    [-8.2, -2.7, -Math.PI / 2],
    [-8.2, 2.7, Math.PI / 2],
    [8.2, -2.7, -Math.PI / 2],
    [8.2, 2.7, Math.PI / 2],
  ];
  for (const [lx, lz, rotY] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = rotY;

    const lBase = new THREE.Mesh(lampBaseGeo, darkArmorMat);
    lBase.position.y = 0.22;
    const pole = new THREE.Mesh(lampPoleGeo, slateSteelMat);
    pole.position.y = 2.1;
    pole.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, darkArmorMat);
    arm.position.set(0.36, 4.0, 0);
    const lantern = new THREE.Mesh(lampLanternGeo, lampBulbMat);
    lantern.position.set(0.76, 3.82, 0);
    const halo = new THREE.Mesh(lampHaloGeo, lampHaloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(0.76, 0.04, 0);
    lamp.add(lBase, pole, arm, lantern, halo);
    lobbyGroup.add(lamp);
  }

  // Instanced Perimeter Energy Bollards + Connecting Guard Rails
  const bollardCount = 28;
  const bollardMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.05, 8),
    slateSteelMat,
    bollardCount,
  );
  const bollardCapMesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.17, 0),
    cyanGlowMat,
    bollardCount,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bollardCount; i++) {
    const a = (i / bollardCount) * Math.PI * 2 + 0.11;
    const r = 24.8;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    dummy.position.set(bx, 0.52, bz);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    bollardMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 1.15, bz);
    dummy.updateMatrix();
    bollardCapMesh.setMatrixAt(i, dummy.matrix);
  }
  bollardMesh.computeBoundingSphere();
  bollardCapMesh.computeBoundingSphere();
  lobbyGroup.add(bollardMesh, bollardCapMesh);

  // Natural Perimeter Framing: Rocky Outcrop Ridge + Varied Evergreen Pine Grove (InstancedMesh + setColorAt)
  const ridgeCount = 24;
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.1 });
  const ridgeMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 0), ridgeMat, ridgeCount);
  for (let i = 0; i < ridgeCount; i++) {
    const a = (i / ridgeCount) * Math.PI * 2 + 0.08;
    const r = 32.5 + (i % 3) * 1.8;
    dummy.position.set(Math.cos(a) * r, 0.4 + (i % 3) * 0.4, Math.sin(a) * r);
    dummy.scale.set(1.4 + (i % 3) * 0.4, 0.7 + (i % 4) * 0.25, 1.1);
    dummy.rotation.set(0.2 * i, a, 0.1 * i);
    dummy.updateMatrix();
    ridgeMesh.setMatrixAt(i, dummy.matrix);
  }
  ridgeMesh.computeBoundingSphere();
  lobbyGroup.add(ridgeMesh);

  const treeCount = 36;
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.28, 1.45, 8),
    barkMat,
    treeCount,
  );
  const pineColorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05 });
  const crownLowerMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(1.38, 2.25, 8), pineColorMat, treeCount);
  const crownUpperMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 1.9, 8), pineColorMat, treeCount);
  const tintColor = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + 0.07;
    const r = 27.2 + (i % 3) * 2.5;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    const sc = 0.85 + (i % 5) * 0.14;

    dummy.position.set(tx, 0.72 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 2.05 * sc, tz);
    dummy.updateMatrix();
    crownLowerMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.3 * sc, tz);
    dummy.updateMatrix();
    crownUpperMesh.setMatrixAt(i, dummy.matrix);

    tintColor.setHSL(0.38 + (i % 4) * 0.015, 0.62, 0.26 + (i % 3) * 0.05);
    crownLowerMesh.setColorAt(i, tintColor);
    tintColor.offsetHSL(0, 0, 0.05);
    crownUpperMesh.setColorAt(i, tintColor);
  }
  trunkMesh.computeBoundingSphere();
  crownLowerMesh.computeBoundingSphere();
  crownUpperMesh.computeBoundingSphere();
  if (crownLowerMesh.instanceColor) crownLowerMesh.instanceColor.needsUpdate = true;
  if (crownUpperMesh.instanceColor) crownUpperMesh.instanceColor.needsUpdate = true;
  lobbyGroup.add(trunkMesh, crownLowerMesh, crownUpperMesh);

  // =========================================================================
  // 10. MULTI-ARCHETYPE ILLUMINATED MIDNIGHT CITY SKYLINE (3 DISTINCT TYPES)
  // =========================================================================
  const bldgMatCyan = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cityFacade,
    emissive: 0xffffff,
    emissiveMap: textures.cityFacade,
    emissiveIntensity: 0.78,
    roughness: 0.42,
    metalness: 0.58,
  });
  const bldgMatWarm = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cityFacadeAlt,
    emissive: 0xffffff,
    emissiveMap: textures.cityFacadeAlt,
    emissiveIntensity: 0.76,
    roughness: 0.42,
    metalness: 0.58,
  });

  const skyPerType = 12;
  const podiumGeo = new THREE.BoxGeometry(5.6, 1, 5.6);
  const shaftGeo = new THREE.BoxGeometry(4.0, 1, 4.0);
  const skyCrownGeo = new THREE.CylinderGeometry(1.75, 2.35, 1, 8);
  const spireGeo = new THREE.CylinderGeometry(0.06, 0.16, 3.4, 6);

  const podiumMesh = new THREE.InstancedMesh(podiumGeo, bldgMatCyan, skyPerType * 3);
  const shaftMesh = new THREE.InstancedMesh(shaftGeo, bldgMatWarm, skyPerType * 3);
  const crownMesh = new THREE.InstancedMesh(skyCrownGeo, slateSteelMat, skyPerType * 3);
  const spireMesh = new THREE.InstancedMesh(spireGeo, cyanGlowMat, skyPerType * 3);

  const totalSky = skyPerType * 3;
  for (let i = 0; i < totalSky; i++) {
    const a = (i / totalSky) * Math.PI * 2;
    const archetype = i % 3;
    const r = 38.5 + (i % 4) * 4.8;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const baseH = 7.5 + (i % 4) * 2.4;
    const shaftH = archetype === 0 ? 9 + (i % 4) * 3.5 : archetype === 1 ? 14 + (i % 3) * 4 : 6 + (i % 3) * 2.5;
    const wScale = 0.85 + (i % 3) * 0.22;

    // Lower Podium
    dummy.position.set(bx, baseH / 2, bz);
    dummy.scale.set(wScale, baseH, wScale);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    podiumMesh.setMatrixAt(i, dummy.matrix);

    // Upper Stepped Shaft
    dummy.position.set(bx, baseH + shaftH / 2, bz);
    dummy.scale.set(wScale * (archetype === 2 ? 1.15 : 0.92), shaftH, wScale * 0.92);
    dummy.rotation.set(0, -a + (archetype === 2 ? Math.PI / 4 : 0), 0);
    dummy.updateMatrix();
    shaftMesh.setMatrixAt(i, dummy.matrix);

    // Architectural Rooftop Crown / Helipad Tier
    const topY = baseH + shaftH;
    dummy.position.set(bx, topY + 0.9, bz);
    dummy.scale.set(wScale, archetype === 1 ? 2.4 : 1.5, wScale);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(i, dummy.matrix);

    // Illuminated Spire (visible on Archetype 0 & 1)
    dummy.position.set(bx, topY + 3.2, bz);
    dummy.scale.setScalar(archetype === 2 ? 0.001 : 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    spireMesh.setMatrixAt(i, dummy.matrix);
  }
  podiumMesh.computeBoundingSphere();
  shaftMesh.computeBoundingSphere();
  crownMesh.computeBoundingSphere();
  spireMesh.computeBoundingSphere();
  lobbyGroup.add(podiumMesh, shaftMesh, crownMesh, spireMesh);

  // =========================================================================
  // 11. RISING GOLDEN SUMMON MOTES & FALLING FESTIVE SNOW PARTICLES
  // =========================================================================
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const aroundCenter = i < 45;
    const cx = aroundCenter ? 0 : 0;
    const cz = aroundCenter ? 0 : -14.5;
    const ang = (i / moteCount) * Math.PI * 10;
    const rad = 1.2 + (i % 5) * 0.72;
    motePos[i * 3] = cx + Math.cos(ang) * rad;
    motePos[i * 3 + 1] = 0.6 + ((i * 0.7) % 7.5);
    motePos[i * 3 + 2] = cz + Math.sin(ang) * rad;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const summonMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lobbyGroup.add(summonMotes);

  const snowCount = 260;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 58;
    snowPos[i * 3 + 1] = 0.5 + Math.random() * 19;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 58;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.26,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  lobbyGroup.add(snowPoints);

  return {
    portalRings,
    beaconOrbs,
    radarDishes,
    hoverDrones,
    bannerFlags,
    twinkleMaterials,
    relicCenterGroup,
    summonMotes,
    snowPoints,
  };
}

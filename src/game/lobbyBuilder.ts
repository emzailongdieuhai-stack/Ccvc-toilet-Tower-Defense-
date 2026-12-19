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

export interface LobbyFloatingObeliskHandle {
  mesh: THREE.Object3D;
  baseY: number;
  bobAmp: number;
  spinSpeed: number;
  phase: number;
}

export interface LobbySoulFlameHandle {
  mesh: THREE.Object3D;
  baseScaleY: number;
  phase: number;
}

export interface LobbyLightPulseHandle {
  light: THREE.PointLight;
  baseIntensity: number;
  amp: number;
  speed: number;
  phase: number;
}

export interface LobbyMistLayerHandle {
  mesh: THREE.Object3D;
  rotSpeed: number;
  baseY: number;
  bobAmp: number;
  phase: number;
}

export interface LobbyAnimatedHandles {
  portalRings: LobbyPortalRingHandle[];
  beaconOrbs: LobbyBeaconOrbHandle[];
  radarDishes: LobbyRadarHandle[];
  hoverDrones: LobbyHoverDroneHandle[];
  bannerFlags: LobbyBannerHandle[];
  floatingObelisks: LobbyFloatingObeliskHandle[];
  soulFlames: LobbySoulFlameHandle[];
  eclipseOrb: THREE.Object3D | null;
  twinkleMaterials: THREE.MeshStandardMaterial[];
  relicCenterGroup: THREE.Group;
  summonMotes: THREE.Points;
  nightmareEmbers: THREE.Points;
  shaderMaterials: THREE.ShaderMaterial[];
  floatingIslands: LobbyFloatingObeliskHandle[];
  mistLayers: LobbyMistLayerHandle[];
  lightPulses: LobbyLightPulseHandle[];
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
  s.lineTo(width * 0.44, height * 0.65);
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

function createArchRibGeo(
  outerR: number,
  innerR: number,
  depth: number,
  segments = 24,
): THREE.ExtrudeGeometry {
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

function createGothicPointedArchGeo(
  halfSpan: number,
  height: number,
  thickness: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const segs = 16;
  // Outer curve (left to apex to right)
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -halfSpan * (1 - t);
    const y = Math.pow(Math.sin(t * Math.PI * 0.5), 0.72) * (height + thickness);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const x = halfSpan * t;
    const y = Math.pow(Math.cos(t * Math.PI * 0.5), 0.72) * (height + thickness);
    shape.lineTo(x, y);
  }
  // Inner curve (right to apex to left)
  const innerSpan = halfSpan - thickness * 0.88;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = innerSpan * (1 - t);
    const y = Math.pow(Math.sin(t * Math.PI * 0.5), 0.75) * height;
    shape.lineTo(x, y);
  }
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const x = -innerSpan * t;
    const y = Math.pow(Math.cos(t * Math.PI * 0.5), 0.75) * height;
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

function createCurvedHornGeo(height: number, baseR: number, curve: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = Math.sin(t * Math.PI * 0.92) * curve * (0.32 + t * 0.78);
    const y = t * height;
    const z = -Math.pow(t, 1.4) * curve * 0.42;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, baseR, 8, false);
}

function createChainTube(
  from: THREE.Vector3,
  to: THREE.Vector3,
  sag: number,
  radius: number,
  material: THREE.Material,
): THREE.Mesh {
  const mid = from.clone().lerp(to, 0.5);
  mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([
    from,
    from.clone().lerp(mid, 0.5).add(new THREE.Vector3(0, -sag * 0.25, 0)),
    mid,
    mid.clone().lerp(to, 0.5).add(new THREE.Vector3(0, -sag * 0.25, 0)),
    to,
  ]);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 6, false), material);
}

// --- Custom GLSL Nightmare Shaders (lightweight, smooth on GPU & software WebGL) ---

function createNightmareSkyShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

        vec3 abyssBottom = vec3(0.11, 0.015, 0.045);
        vec3 crimsonHorizon = vec3(0.32, 0.035, 0.12);
        vec3 violetMid = vec3(0.095, 0.028, 0.175);
        vec3 voidZenith = vec3(0.016, 0.008, 0.04);

        vec3 col = mix(abyssBottom, crimsonHorizon, smoothstep(0.38, 0.52, h));
        col = mix(col, violetMid, smoothstep(0.51, 0.72, h));
        col = mix(col, voidZenith, smoothstep(0.70, 0.96, h));

        // Swirling Nightmare Nebula Clouds
        float ang = atan(d.z, d.x);
        vec2 uv1 = vec2(ang * 2.2 + uTime * 0.018, d.y * 4.5 - uTime * 0.008);
        vec2 uv2 = vec2(ang * 4.4 - uTime * 0.026, d.y * 8.0 + uTime * 0.012);
        float neb = noise(uv1) * 0.65 + noise(uv2) * 0.35;
        float nebBand = smoothstep(0.02, 0.35, d.y) * smoothstep(0.85, 0.25, d.y);
        vec3 nebCol = mix(vec3(0.42, 0.04, 0.22), vec3(0.35, 0.07, 0.55), noise(uv1 + 3.1));
        col += nebCol * smoothstep(0.44, 0.85, neb) * nebBand * 0.62;

        // Blood Moon directional sky glow behind NE horizon
        vec3 moonDir = normalize(vec3(0.32, 0.44, -0.84));
        float mDot = max(dot(d, moonDir), 0.0);
        col += vec3(0.85, 0.08, 0.22) * pow(mDot, 7.0) * 0.55;
        col += vec3(1.0, 0.28, 0.42) * pow(mDot, 36.0) * 0.48;

        // Distant stars in upper sky
        vec2 starCell = floor(vec2(ang * 38.0, d.y * 38.0));
        float sVal = hash(starCell);
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + sVal * 50.0);
        float starMask = step(0.992, sVal) * smoothstep(0.18, 0.55, d.y);
        col += mix(vec3(1.0, 0.55, 0.72), vec3(0.82, 0.68, 1.0), fract(sVal * 13.7)) * starMask * twinkle * 0.9;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createBloodMoonCoronaShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        float ang = atan(vUv.y, vUv.x);
        float flare = 0.045 * sin(ang * 7.0 + uTime * 1.1) + 0.03 * cos(ang * 11.0 - uTime * 1.6);
        float rim = exp(-pow((r - 0.50 - flare * 0.45) * 10.5, 2.0));
        float halo = exp(-max(r - 0.45, 0.0) * 3.8) * smoothstep(0.38, 0.52, r);
        float rays = pow(max(0.0, sin(ang * 12.0 + uTime * 0.35)), 6.0) * exp(-max(r - 0.46, 0.0) * 3.2) * 0.45;
        vec3 col = mix(vec3(0.95, 0.05, 0.24), vec3(1.0, 0.52, 0.18), clamp(rim * 1.15, 0.0, 1.0));
        col += vec3(0.58, 0.08, 0.72) * rays;
        float alpha = clamp(rim * 1.1 + halo * 0.58 + rays, 0.0, 1.0) * smoothstep(1.0, 0.76, r);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createAbyssMagmaMoatShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float ang = atan(vWorldPos.z, vWorldPos.x);
        float rad = length(vWorldPos.xz);
        float edgeGlow = smoothstep(23.8, 20.6, rad) + smoothstep(23.8, 26.8, rad);

        vec2 flow1 = vec2(ang * 4.5 + uTime * 0.08, rad * 0.75 - uTime * 0.14);
        vec2 flow2 = vec2(ang * 9.0 - uTime * 0.12, rad * 1.4 + uTime * 0.09);
        float n = noise(flow1) * 0.65 + noise(flow2) * 0.35;
        float vein = smoothstep(0.46, 0.76, n);
        float pulse = 0.8 + 0.25 * sin(uTime * 2.2 + ang * 3.0);

        vec3 obsidianVoid = vec3(0.05, 0.012, 0.08);
        vec3 violetMagma = vec3(0.55, 0.06, 0.78);
        vec3 crimsonMagma = vec3(1.0, 0.12, 0.28);
        vec3 hotCore = vec3(1.0, 0.65, 0.32);

        vec3 col = mix(obsidianVoid, violetMagma, smoothstep(0.28, 0.62, n));
        col = mix(col, crimsonMagma, vein * pulse);
        col += hotCore * smoothstep(0.76, 0.94, n) * 0.95;
        col += crimsonMagma * clamp(edgeGlow, 0.0, 1.0) * 0.35;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createPortalVortexShader(
  innerHex: number,
  midHex: number,
  outerHex: number,
): THREE.ShaderMaterial {
  const innerCol = new THREE.Color(innerHex);
  const midCol = new THREE.Color(midHex);
  const outerCol = new THREE.Color(outerHex);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uInner: { value: innerCol },
      uMid: { value: midCol },
      uOuter: { value: outerCol },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uInner;
      uniform vec3 uMid;
      uniform vec3 uOuter;
      varying vec2 vUv;

      void main() {
        float r = length(vUv);
        if (r > 1.0) {
          gl_FragColor = vec4(0.0);
          return;
        }
        float ang = atan(vUv.y, vUv.x);
        float swirl1 = sin(ang * 5.0 - r * 10.5 + uTime * 2.6);
        float swirl2 = cos(ang * 3.0 + r * 7.5 - uTime * 1.9);
        float arm = smoothstep(-0.3, 0.85, swirl1 * 0.65 + swirl2 * 0.35);

        float coreVoid = smoothstep(0.0, 0.34, r);
        float rimFlare = exp(-pow((r - 0.88) * 11.0, 2.0));

        vec3 col = mix(uInner, uMid, arm * 0.85 + r * 0.25);
        col = mix(col, uOuter, rimFlare * 0.95);
        col *= (0.28 + 0.72 * coreVoid);

        float alpha = (0.36 + arm * 0.42 + rimFlare * 0.55) * smoothstep(1.0, 0.76, r);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
      }
    `,
  });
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
  const floatingObelisks: LobbyFloatingObeliskHandle[] = [];
  const floatingIslands: LobbyFloatingObeliskHandle[] = [];
  const soulFlames: LobbySoulFlameHandle[] = [];
  const shaderMaterials: THREE.ShaderMaterial[] = [];
  const mistLayers: LobbyMistLayerHandle[] = [];
  const lightPulses: LobbyLightPulseHandle[] = [];

  // --- Shared Calibrated PBR Materials (varied roughness/metalness tiers) ---
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0b0617,
    map: textures.metalPlate,
    roughness: 0.42,
    metalness: 0.62,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x161026,
    roughness: 0.86,
    metalness: 0.14,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x1b1933,
    map: textures.metalPlate,
    roughness: 0.32,
    metalness: 0.82,
  });
  const slateSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d63,
    map: textures.metalPlate,
    roughness: 0.24,
    metalness: 0.88,
  });
  const chromeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.14,
    metalness: 0.96,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.94,
  });
  const cursedIronMat = new THREE.MeshStandardMaterial({
    color: 0x1c1424,
    roughness: 0.52,
    metalness: 0.84,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.3,
  });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.32,
    roughness: 0.2,
    metalness: 0.32,
  });
  const crimsonGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff2a55,
    emissive: 0xe11d48,
    emissiveIntensity: 1.65,
    roughness: 0.14,
    metalness: 0.35,
  });
  const violetGlowMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.3,
  });
  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 1.42,
    roughness: 0.18,
    metalness: 0.42,
  });
  const deadBarkMat = new THREE.MeshStandardMaterial({
    color: 0x190f24,
    roughness: 0.92,
    metalness: 0.08,
  });
  const tintedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa78bfa,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // =========================================================================
  // 0. NIGHTMARE ABYSSAL SKY DOME, COLOSSAL BLOOD MOON ECLIPSE & SKY RIFTS
  // =========================================================================
  const skyShader = createNightmareSkyShader();
  shaderMaterials.push(skyShader);
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), skyShader);
  lobbyGroup.add(skyDome);

  // Colossal Blood Moon Eclipse suspended over the NE/N horizon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(22, 31, -60);
  moonGroup.lookAt(0, 8, 0);
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(10.6, 40),
    new THREE.MeshBasicMaterial({ color: 0x05010a }),
  );
  const moonCoronaShader = createBloodMoonCoronaShader();
  shaderMaterials.push(moonCoronaShader);
  const moonCorona = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), moonCoronaShader);
  moonCorona.position.z = -0.35;
  const moonRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(13.2, 0.22, 10, 64),
    crimsonGlowMat,
  );
  moonRing1.rotation.x = 0.55;
  moonRing1.rotation.y = 0.2;
  const moonRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(16.2, 0.16, 8, 64),
    violetGlowMat,
  );
  moonRing2.rotation.x = -0.62;
  moonRing2.rotation.y = -0.35;
  moonGroup.add(moonDisc, moonCorona, moonRing1, moonRing2);
  lobbyGroup.add(moonGroup);
  portalRings.push({ mesh: moonRing1, axis: 'z', speed: 0.22 });
  portalRings.push({ mesh: moonRing2, axis: 'z', speed: -0.16 });

  // High Overhead Cursed Halo Rings framing the entire Citadel sky
  const skyHaloOuter = new THREE.Mesh(
    new THREE.TorusGeometry(42, 0.28, 8, 72),
    new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  skyHaloOuter.position.set(0, 29, 0);
  skyHaloOuter.rotation.x = Math.PI / 2 + 0.12;
  skyHaloOuter.rotation.y = 0.15;
  lobbyGroup.add(skyHaloOuter);
  portalRings.push({ mesh: skyHaloOuter, axis: 'z', speed: 0.06 });

  // 2 Giant Shattered Reality Sky Rifts tearing across the sky
  const buildSkyRift = (
    x: number,
    y: number,
    z: number,
    scale: number,
    rotZ: number,
    edgeHex: number,
  ) => {
    const rift = new THREE.Group();
    rift.position.set(x, y, z);
    rift.lookAt(0, 6, 0);
    rift.rotateZ(rotZ);
    rift.scale.setScalar(scale);

    const crackPts: [number, number][] = [
      [-12, 0.0],
      [-7, 1.4],
      [-2.5, 2.3],
      [2.0, 1.8],
      [7.2, 1.1],
      [12.5, 0.0],
      [6.8, -1.1],
      [2.2, -2.0],
      [-2.2, -2.4],
      [-7.4, -1.3],
    ];
    const outerShape = new THREE.Shape();
    crackPts.forEach(([px, py], i) => {
      if (i === 0) outerShape.moveTo(px, py);
      else outerShape.lineTo(px, py);
    });
    outerShape.closePath();

    const edgeMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(outerShape),
      new THREE.MeshBasicMaterial({
        color: edgeHex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const coreMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(outerShape),
      new THREE.MeshBasicMaterial({
        color: 0x05010a,
        side: THREE.DoubleSide,
      }),
    );
    coreMesh.scale.set(0.84, 0.56, 1);
    coreMesh.position.z = 0.08;
    rift.add(edgeMesh, coreMesh);
    lobbyGroup.add(rift);
  };
  buildSkyRift(-38, 25, -48, 1.35, 0.34, 0xc084fc);
  buildSkyRift(44, 21, -22, 1.05, -0.45, 0xff2a55);

  // Subtle Atmospheric Lobby-Only Accent Point Lights (give rich obsidian & gold rim reflections)
  const nmPointLight = new THREE.PointLight(0xff2a55, 24, 34, 1.6);
  nmPointLight.position.set(10.5, 5.8, -10.5);
  lobbyGroup.add(nmPointLight);
  lightPulses.push({ light: nmPointLight, baseIntensity: 24, amp: 8, speed: 2.3, phase: 0 });

  const centerPointLight = new THREE.PointLight(0xa855f7, 20, 30, 1.6);
  centerPointLight.position.set(0, 6.4, 0);
  lobbyGroup.add(centerPointLight);
  lightPulses.push({ light: centerPointLight, baseIntensity: 20, amp: 6, speed: 1.8, phase: 1.5 });

  // =========================================================================
  // 1. EXPANSIVE OBSIDIAN CITADEL PLAZA, MAGMA MOAT & 5 GOTHIC ARCH BRIDGES
  // =========================================================================
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    map: textures.lobbyNightmareTile,
    roughness: 0.62,
    metalness: 0.28,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  lobbyGroup.add(floor);

  // Inner Citadel Island Deck (raises slightly above Abyssal Magma Moat)
  const outerCitadelSlab = new THREE.Mesh(new THREE.CylinderGeometry(21.2, 22.0, 0.24, 32), obsidianMat);
  outerCitadelSlab.position.y = 0.0;
  outerCitadelSlab.receiveShadow = true;
  lobbyGroup.add(outerCitadelSlab);

  // Animated Abyssal Blood-Magma Moat circling the Citadel!
  const moatShader = createAbyssMagmaMoatShader();
  shaderMaterials.push(moatShader);
  const magmaMoat = new THREE.Mesh(new THREE.RingGeometry(21.0, 26.8, 64), moatShader);
  magmaMoat.rotation.x = -Math.PI / 2;
  magmaMoat.position.y = 0.04;
  lobbyGroup.add(magmaMoat);

  // Glowing rim rings framing the Magma Moat
  [21.05, 26.75].forEach((mr, idx) => {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(mr, 0.14, 8, 64),
      idx === 0 ? crimsonGlowMat : violetGlowMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    lobbyGroup.add(rim);
  });

  // 8 Radiating Glowing Rune Conduits pulsing outward from Center across the Plaza
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 12.2),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf43f5e : 0xa855f7,
        transparent: true,
        opacity: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -a;
    strip.position.set(Math.sin(a) * 14.5, 0.13, Math.cos(a) * 14.5);
    lobbyGroup.add(strip);
  }

  // Multi-Tier Octagonal Command Terrace
  const outerHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.9, 0.24, 8), obsidianMat);
  outerHubDisk.position.y = 0.12;
  outerHubDisk.rotation.y = Math.PI / 8;
  outerHubDisk.receiveShadow = true;
  lobbyGroup.add(outerHubDisk);

  const midHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.55, 0.18, 8), darkArmorMat);
  midHubDisk.position.y = 0.24;
  midHubDisk.rotation.y = Math.PI / 8;
  midHubDisk.receiveShadow = true;
  lobbyGroup.add(midHubDisk);

  const innerHubDisk = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 5.1, 0.14, 8), slateSteelMat);
  innerHubDisk.position.y = 0.34;
  innerHubDisk.rotation.y = Math.PI / 8;
  innerHubDisk.receiveShadow = true;
  lobbyGroup.add(innerHubDisk);

  const hubOuterRing = new THREE.Mesh(
    new THREE.RingGeometry(8.72, 9.15, 8),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  hubOuterRing.rotation.x = -Math.PI / 2;
  hubOuterRing.rotation.z = Math.PI / 8;
  hubOuterRing.position.y = 0.245;
  lobbyGroup.add(hubOuterRing);

  const hubInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(6.62, 6.92, 8),
    new THREE.MeshBasicMaterial({
      color: 0xff2a55,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  hubInnerRing.rotation.x = -Math.PI / 2;
  hubInnerRing.rotation.z = Math.PI / 8;
  hubInnerRing.position.y = 0.34;
  lobbyGroup.add(hubInnerRing);

  const compassPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(13.8, 13.8),
    new THREE.MeshBasicMaterial({
      map: textures.lobbyCompassEmblem,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  compassPlane.rotation.x = -Math.PI / 2;
  compassPlane.position.y = 0.355;
  lobbyGroup.add(compassPlane);

  // 8 Gothic Spiked Terrace Corner Lantern Pylons
  const cPostGeo = new THREE.CylinderGeometry(0.18, 0.3, 1.32, 8);
  const cCollarGeo = new THREE.TorusGeometry(0.24, 0.045, 6, 12);
  const cCapGeo = new THREE.OctahedronGeometry(0.24, 0);
  const cSpikeGeo = new THREE.ConeGeometry(0.08, 0.48, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 8.75;
    const cz = Math.sin(a) * 8.75;
    const cPost = new THREE.Mesh(cPostGeo, darkArmorMat);
    cPost.position.set(cx, 0.78, cz);
    cPost.castShadow = true;
    const collar = new THREE.Mesh(cCollarGeo, goldTrimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(cx, 1.4, cz);
    const cGem = new THREE.Mesh(
      cCapGeo,
      i % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    cGem.position.set(cx, 1.78, cz);
    const cSpike = new THREE.Mesh(cSpikeGeo, obsidianMat);
    cSpike.position.set(cx, 2.28, cz);
    lobbyGroup.add(cPost, collar, cGem, cSpike);
    beaconOrbs.push({ mesh: cGem, baseY: 1.78, spinSpeed: 1.65, bobAmp: 0.09, phase: i * 0.75 });
  }

  // Soft Swirling Ground Mist Rings over the Magma Moat
  for (let m = 0; m < 2; m++) {
    const mist = new THREE.Mesh(
      new THREE.RingGeometry(20.2 + m * 2.2, 27.6 - m * 1.4, 48),
      new THREE.MeshBasicMaterial({
        color: m === 0 ? 0x7e22ce : 0xe11d48,
        transparent: true,
        opacity: m === 0 ? 0.14 : 0.09,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    mist.rotation.x = -Math.PI / 2;
    mist.position.y = 0.28 + m * 0.35;
    lobbyGroup.add(mist);
    mistLayers.push({
      mesh: mist,
      rotSpeed: m === 0 ? 0.06 : -0.045,
      baseY: 0.28 + m * 0.35,
      bobAmp: 0.08,
      phase: m * 2.1,
    });
  }

  // Beveled Cross Avenues + Glowing Nightmare Promenade
  const avenueMat = new THREE.MeshStandardMaterial({
    color: 0xd8b4fe,
    map: textures.roadAsphalt,
    roughness: 0.54,
    metalness: 0.28,
  });
  const buildAvenue = (
    len: number,
    width: number,
    x: number,
    z: number,
    rotY: number,
    trimColor: number,
  ) => {
    const av = new THREE.Group();
    av.position.set(x, 0, z);
    av.rotation.y = rotY;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, len), avenueMat);
    deck.position.y = 0.12;
    deck.receiveShadow = true;
    av.add(deck);

    const curbGeo = new THREE.BoxGeometry(0.3, 0.18, len);
    const edgeGlowGeo = new THREE.BoxGeometry(0.09, 0.06, len - 0.6);
    const edgeMat = new THREE.MeshBasicMaterial({ color: trimColor });
    [-width / 2 - 0.14, width / 2 + 0.14].forEach((cx) => {
      const curb = new THREE.Mesh(curbGeo, obsidianMat);
      curb.position.set(cx, 0.16, 0);
      curb.receiveShadow = true;
      const edgeGlow = new THREE.Mesh(edgeGlowGeo, edgeMat);
      edgeGlow.position.set(cx, 0.27, 0);
      av.add(curb, edgeGlow);
    });

    const laneMat = new THREE.MeshBasicMaterial({
      color: trimColor,
      transparent: true,
      opacity: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const laneStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.22, len - 1.2), laneMat);
    laneStrip.rotation.x = -Math.PI / 2;
    laneStrip.position.y = 0.185;
    av.add(laneStrip);

    lobbyGroup.add(av);
  };

  buildAvenue(11.8, 4.4, 0, -10.0, 0, 0xf59e0b); // North -> Gacha
  buildAvenue(11.8, 4.4, 0, 10.0, 0, 0xff2a55); // South -> Battle
  buildAvenue(11.8, 4.4, 10.0, 0, Math.PI / 2, 0x22c55e); // East -> Co-op
  buildAvenue(11.8, 4.4, -10.0, 0, Math.PI / 2, 0x38bdf8); // West -> Armory
  buildAvenue(13.2, 3.8, 5.9, -5.9, -Math.PI / 4, 0xc084fc); // NE -> Nightmare Sanctuary

  // 5 Gothic Arched Obsidian Bridges spanning the Magma Moat
  const bridgeAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4];
  bridgeAngles.forEach((ang, bi) => {
    const bGroup = new THREE.Group();
    const rMid = 23.9;
    bGroup.position.set(Math.sin(ang) * rMid, 0.1, Math.cos(ang) * rMid);
    bGroup.rotation.y = ang;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 6.2), darkArmorMat);
    deck.position.y = 0.16;
    deck.receiveShadow = true;
    bGroup.add(deck);
    [-1.95, 1.95].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 6.2), obsidianMat);
      rail.position.set(sx, 0.56, 0);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.14, 5.8),
        bi === 4 ? crimsonGlowMat : violetGlowMat,
      );
      glow.position.set(sx, 0.98, 0);
      bGroup.add(rail, glow);
      [-2.8, 2.8].forEach((sz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.9, 6), obsidianMat);
        post.position.set(sx, 1.0, sz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 6), crimsonGlowMat);
        cap.position.set(sx, 2.2, sz);
        bGroup.add(post, cap);
      });
    });
    lobbyGroup.add(bGroup);
  });

  // =========================================================================
  // 2. MONUMENTAL CENTRAL CITADEL (0,0) — NIGHTMARE SOVEREIGN-TITAN SHRINE
  // =========================================================================
  const centerGroup = new THREE.Group();
  lobbyGroup.add(centerGroup);

  const plinthPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(3.15, 0),
    new THREE.Vector2(2.85, 0.42),
    new THREE.Vector2(2.28, 0.5),
    new THREE.Vector2(2.02, 1.24),
    new THREE.Vector2(1.66, 1.42),
    new THREE.Vector2(1.52, 1.88),
    new THREE.Vector2(1.86, 2.08),
    new THREE.Vector2(0, 2.08),
  ];
  const plinthMesh = new THREE.Mesh(new THREE.LatheGeometry(plinthPoints, 8), obsidianMat);
  plinthMesh.position.y = 0.38;
  plinthMesh.rotation.y = Math.PI / 8;
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  centerGroup.add(plinthMesh);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.1, 10, 32), goldTrimMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 2.42;
  centerGroup.add(collarRing);

  const energyRingBase = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.075, 8, 36), crimsonGlowMat);
  energyRingBase.rotation.x = Math.PI / 2;
  energyRingBase.position.y = 0.7;
  centerGroup.add(energyRingBase);

  // 8 Gothic Ribbed Buttresses with Glowing Magma Conduit Vents
  const finGeo = createButtressFinGeo(0.95, 1.9, 0.3);
  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * Math.PI * 2 + Math.PI / 8;
    const fin = new THREE.Mesh(finGeo, darkArmorMat);
    fin.position.set(Math.cos(a) * 1.56, 0.48, Math.sin(a) * 1.56);
    fin.rotation.y = -a;
    fin.castShadow = true;
    centerGroup.add(fin);

    const finVent = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.28, 0.34),
      f % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    finVent.position.set(Math.cos(a) * 1.82, 1.32, Math.sin(a) * 1.82);
    finVent.rotation.y = -a;
    centerGroup.add(finVent);
  }

  // Towering Hero Nightmare Sovereign-Titan Monument with 6-Blade Shadow Wings
  const relicCenterGroup = new THREE.Group();
  relicCenterGroup.position.set(0, 2.55, 0);
  centerGroup.add(relicCenterGroup);

  const bustChest = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.62, 1.22, 8), darkArmorMat);
  bustChest.position.y = 0.62;
  bustChest.castShadow = true;
  relicCenterGroup.add(bustChest);

  // Armored Gothic Mantle Ribbing
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.85, 0.56), slateSteelMat);
  chestPlate.position.set(0, 0.68, 0.25);
  relicCenterGroup.add(chestPlate);

  const chestReactorHousing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.085, 10, 28), goldTrimMat);
  chestReactorHousing.position.set(0, 0.68, 0.58);
  relicCenterGroup.add(chestReactorHousing);

  const chestCore = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), crimsonGlowMat);
  chestCore.position.set(0, 0.68, 0.56);
  relicCenterGroup.add(chestCore);

  // Twin Shoulder Pauldrons, Crown Spikes & 6-Blade Sweeping Shadow Wings
  [-0.96, 0.96].forEach((sx) => {
    const dir = sx > 0 ? 1 : -1;
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 0.88), obsidianMat);
    pauldron.position.set(sx, 0.98, 0);
    pauldron.rotation.z = dir * -0.26;
    pauldron.castShadow = true;
    const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.92), goldTrimMat);
    pTrim.position.set(sx, 1.18, 0);
    pTrim.rotation.z = dir * -0.26;
    const pSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), crimsonGlowMat);
    pSpike.position.set(sx + dir * 0.18, 1.56, 0);
    pSpike.rotation.z = dir * -0.35;
    relicCenterGroup.add(pauldron, pTrim, pSpike);

    // 4-Blade Sweeping Feathered Shadow Wing per side
    for (let w = 0; w < 4; w++) {
      const bladeLen = 1.95 - w * 0.28;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, bladeLen, 0.28),
        w === 0 ? goldTrimMat : w % 2 === 1 ? crimsonGlowMat : violetGlowMat,
      );
      blade.position.set(sx + dir * (0.48 + w * 0.34), 1.62 - w * 0.24, -0.52 - w * 0.12);
      blade.rotation.z = dir * (-0.42 - w * 0.17);
      blade.rotation.y = dir * -0.28;
      relicCenterGroup.add(blade);
    }
  });

  // Sovereign Camera-Demon Head with Great Horns & Blazing Crimson Optic
  const headChassis = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.74, 1.1), slateSteelMat);
  headChassis.position.set(0, 1.62, 0.05);
  headChassis.castShadow = true;
  relicCenterGroup.add(headChassis);

  const headTopVisor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.28), obsidianMat);
  headTopVisor.position.set(0, 1.98, 0.12);
  relicCenterGroup.add(headTopVisor);

  const heroHornL = new THREE.Mesh(createCurvedHornGeo(1.05, 0.085, -0.45), goldTrimMat);
  heroHornL.position.set(-0.42, 1.92, 0.05);
  const heroHornR = new THREE.Mesh(createCurvedHornGeo(1.05, 0.085, 0.45), goldTrimMat);
  heroHornR.position.set(0.42, 1.92, 0.05);
  relicCenterGroup.add(heroHornL, heroHornR);

  const lensBarrelOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.42, 18), obsidianMat);
  lensBarrelOuter.rotation.x = Math.PI / 2;
  lensBarrelOuter.position.set(0, 1.6, 0.7);
  relicCenterGroup.add(lensBarrelOuter);

  const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 18), crimsonGlowMat);
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.set(0, 1.6, 0.9);
  relicCenterGroup.add(lensGlass);

  const crownGeo = new THREE.ExtrudeGeometry(createStarShape(0.4, 0.18, 5), {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  crownGeo.translate(0, 0, -0.05);
  const heroCrown = new THREE.Mesh(crownGeo, goldTrimMat);
  heroCrown.position.set(0, 2.38, 0.08);
  relicCenterGroup.add(heroCrown);

  // Quadruple Counter-Rotating Orbital Rune Halos
  const gyroSpecs: [number, number, number, number, number, THREE.Material][] = [
    [2.52, 0.065, 0.56, 0, 1.05, cyanGlowMat],
    [2.12, 0.06, -0.62, 0.72, -1.42, amberGlowMat],
    [2.95, 0.055, Math.PI * 0.42, -0.4, 0.8, crimsonGlowMat],
    [3.38, 0.04, -0.34, 1.05, -0.62, violetGlowMat],
  ];
  gyroSpecs.forEach(([r, tube, rx, ry, spd, mat]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 48), mat);
    ring.position.set(0, 3.65, 0);
    ring.rotation.x = rx;
    ring.rotation.y = ry;
    centerGroup.add(ring);
    portalRings.push({ mesh: ring, axis: 'z', speed: spd });
  });

  // Faint Skyward Crimson Energy Pillar rising from the Sovereign Monument
  const centerBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 1.65, 36, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  centerBeam.position.set(0, 19.5, 0);
  centerGroup.add(centerBeam);

  // 6 Chained Floating Obsidian Rune Monoliths orbiting the Center Monument
  const shardGeo = new THREE.OctahedronGeometry(0.3, 0);
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2 + Math.PI / 6;
    const sx = Math.cos(a) * 3.55;
    const sz = Math.sin(a) * 3.55;
    const sy = 2.65 + (s % 2) * 0.58;
    const shard = new THREE.Group();
    shard.position.set(sx, sy, sz);
    const body = new THREE.Mesh(shardGeo, obsidianMat);
    body.scale.set(0.76, 2.05, 0.76);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.032, 6, 16),
      s % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    ring.rotation.x = Math.PI / 2;
    shard.add(body, ring);
    centerGroup.add(shard);
    floatingObelisks.push({
      mesh: shard,
      baseY: sy,
      bobAmp: 0.28,
      spinSpeed: 1.15 + s * 0.14,
      phase: s * 1.1,
    });
    // Cursed energy tether chain linking monolith to plinth
    const tether = createChainTube(
      new THREE.Vector3(Math.cos(a) * 1.75, 0.8, Math.sin(a) * 1.75),
      new THREE.Vector3(sx, sy - 0.35, sz),
      0.38,
      0.03,
      s % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    centerGroup.add(tether);
  }

  // 4 Orbiting Nightmare Patrol Drones
  for (let d = 0; d < 4; d++) {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 1), obsidianMat);
    hull.scale.set(1.25, 0.65, 1.5);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.32), darkArmorMat);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      d % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    eye.position.set(0, 0, 0.32);
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.16, 8), crimsonGlowMat);
    thruster.position.set(0, -0.15, 0);
    drone.add(hull, wing, eye, thruster);
    lobbyGroup.add(drone);
    hoverDrones.push({
      group: drone,
      centerX: 0,
      centerZ: 0,
      radius: 5.55,
      baseY: 4.55,
      orbitSpeed: 0.48,
      phase: (d / 4) * Math.PI * 2,
    });
  }

  // 3 Tall Citadel War Banners (keeping NE Nightmare avenue clear)
  const bannerMatNightmare = new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    emissive: 0xe11d48,
    emissiveIntensity: 0.78,
    roughness: 0.38,
    metalness: 0.25,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const bannerMatVoid = new THREE.MeshStandardMaterial({
    color: 0x6b21a8,
    emissive: 0x9333ea,
    emissiveIntensity: 0.72,
    roughness: 0.38,
    metalness: 0.25,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const bannerGeo = new THREE.PlaneGeometry(1.1, 2.75, 1, 4);
  for (let i = 0; i < 4; i++) {
    if (i === 3) continue;
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const bx = Math.cos(a) * 6.55;
    const bz = Math.sin(a) * 6.55;
    const poleGroup = new THREE.Group();
    poleGroup.position.set(bx, 0.28, bz);
    poleGroup.rotation.y = -a + Math.PI / 2;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.38, 8), obsidianMat);
    base.position.y = 0.19;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.9, 8), cursedIronMat);
    mast.position.y = 2.45;
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.38, 8), goldTrimMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 4.55, 0.18);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), crimsonGlowMat);
    finial.position.y = 5.15;

    const flag = new THREE.Mesh(bannerGeo, i % 2 === 0 ? bannerMatNightmare : bannerMatVoid);
    flag.position.set(0, 3.15, 0.18);

    poleGroup.add(base, mast, crossbar, finial, flag);
    lobbyGroup.add(poleGroup);
    bannerFlags.push({ mesh: flag, phase: i * 1.4 });
  }

  // =========================================================================
  // 3. NORTH ZONE (0, -14.5): GRAND SUMMON CATHEDRAL (GACHA)
  // =========================================================================
  const gachaGroup = new THREE.Group();
  gachaGroup.position.set(0, 0, -14.5);
  lobbyGroup.add(gachaGroup);

  const gachaTier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.05, 0.28, 8), obsidianMat);
  gachaTier1.position.y = 0.14;
  gachaTier1.rotation.y = Math.PI / 8;
  gachaTier1.receiveShadow = true;
  const gachaTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.1, 0.2, 8), darkArmorMat);
  gachaTier2.position.y = 0.34;
  gachaTier2.rotation.y = Math.PI / 8;
  gachaTier2.receiveShadow = true;
  gachaGroup.add(gachaTier1, gachaTier2);

  const gachaSigilRing = new THREE.Mesh(
    new THREE.RingGeometry(3.22, 3.78, 36),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  gachaSigilRing.rotation.x = -Math.PI / 2;
  gachaSigilRing.position.y = 0.455;
  gachaGroup.add(gachaSigilRing);

  const gachaPillarGeo = new THREE.CylinderGeometry(0.45, 0.58, 5.9, 8);
  const gachaFinGeo = createButtressFinGeo(0.98, 3.3, 0.26);
  [-2.8, 2.8].forEach((px, idx) => {
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 1.02, 0.76, 8), slateSteelMat);
    pBase.position.set(px, 0.72, 0);
    pBase.castShadow = true;
    const pCol = new THREE.Mesh(gachaPillarGeo, darkArmorMat);
    pCol.position.set(px, 3.8, 0);
    pCol.castShadow = true;
    const pStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.9, 0.98), amberGlowMat);
    pStrip.position.set(px, 3.8, 0);
    const pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 0.48, 8), goldTrimMat);
    pCap.position.set(px, 6.85, 0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.9, 6), obsidianMat);
    spire.position.set(px, 7.95, 0);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), amberGlowMat);
    lantern.position.set(px, 9.05, 0);
    const sideFin = new THREE.Mesh(gachaFinGeo, obsidianMat);
    sideFin.position.set(px + (idx === 0 ? -0.48 : 0.48), 0.45, 0);
    if (idx === 0) sideFin.rotation.y = Math.PI;
    gachaGroup.add(pBase, pCol, pStrip, pCap, spire, lantern, sideFin);
    beaconOrbs.push({ mesh: lantern, baseY: 9.05, spinSpeed: 1.5, bobAmp: 0.12, phase: idx * 1.5 });
  });

  const gachaArchMain = new THREE.Mesh(createGothicPointedArchGeo(3.25, 3.9, 0.75, 0.98), obsidianMat);
  gachaArchMain.position.set(0, 5.5, 0);
  gachaArchMain.castShadow = true;
  const gachaArchGold = new THREE.Mesh(createGothicPointedArchGeo(3.45, 4.25, 0.28, 0.42), goldTrimMat);
  gachaArchGold.position.set(0, 5.5, 0);
  gachaGroup.add(gachaArchMain, gachaArchGold);

  const gachaCrownStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.88, 0.4, 5), {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
    goldTrimMat,
  );
  gachaCrownStar.geometry.translate(0, 0, -0.13);
  gachaCrownStar.position.set(0, 10.95, 0);
  gachaGroup.add(gachaCrownStar);
  beaconOrbs.push({ mesh: gachaCrownStar, baseY: 10.95, spinSpeed: 1.15, bobAmp: 0.15, phase: 0 });

  [0x38bdf8, 0xa855f7, 0xf59e0b].forEach((col, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.25 - i * 0.4, 0.075, 10, 36),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    ring.position.set(0, 3.4, 0);
    gachaGroup.add(ring);
    portalRings.push({ mesh: ring, axis: 'z', speed: i % 2 === 0 ? 1.25 : -1.6 });
  });

  const gachaVortex = createPortalVortexShader(0x0c041c, 0xa855f7, 0xfacc15);
  shaderMaterials.push(gachaVortex);
  const gachaMembrane = new THREE.Mesh(new THREE.CircleGeometry(2.25, 36), gachaVortex);
  gachaMembrane.position.set(0, 3.4, 0);
  gachaGroup.add(gachaMembrane);

  const summonCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 0), amberGlowMat);
  summonCore.position.set(0, 3.4, 0);
  gachaGroup.add(summonCore);
  beaconOrbs.push({ mesh: summonCore, baseY: 3.4, spinSpeed: 1.9, bobAmp: 0.2, phase: 0.8 });

  // Faint golden shaft rising from Summon Cathedral
  const gachaBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 1.35, 28, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  gachaBeam.position.set(0, 15.5, 0);
  gachaGroup.add(gachaBeam);

  // =========================================================================
  // 4. EAST ZONE (+14.5, 0): ALLIANCE CO-OP ORBITAL RELAY GATE (ONLINE)
  // =========================================================================
  const onlineGroup = new THREE.Group();
  onlineGroup.position.set(14.5, 0, 0);
  onlineGroup.rotation.y = -Math.PI / 2;
  lobbyGroup.add(onlineGroup);

  const onlineTier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.55, 0.24, 16), obsidianMat);
  onlineTier1.position.y = 0.12;
  onlineTier1.receiveShadow = true;
  const onlineTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.48, 3.68, 0.16, 16), darkArmorMat);
  onlineTier2.position.y = 0.3;
  onlineTier2.receiveShadow = true;
  onlineGroup.add(onlineTier1, onlineTier2);

  const onlinePad = new THREE.Mesh(
    new THREE.RingGeometry(3.05, 3.44, 32),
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

  const dishPoints = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.3, 0.05),
    new THREE.Vector2(0.64, 0.2),
    new THREE.Vector2(0.9, 0.46),
  ];
  const radarDishGeo = new THREE.LatheGeometry(dishPoints, 18);

  [-2.45, 2.45].forEach((px, idx) => {
    const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.7, 1.26), obsidianMat);
    pylonBase.position.set(px, 0.62, 0);
    pylonBase.castShadow = true;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.95, 0.96), slateSteelMat);
    pylon.position.set(px, 3.18, 0);
    pylon.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 1.02), emeraldGlowMat);
    strip.position.set(px, 3.18, 0);
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.58, 10), darkArmorMat);
    mount.position.set(px, 5.9, 0);

    const radarPivot = new THREE.Group();
    radarPivot.position.set(px, 6.45, 0);
    const dish = new THREE.Mesh(radarDishGeo, chromeTrimMat);
    dish.rotation.x = Math.PI * 0.35;
    const feedArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.58, 8), darkArmorMat);
    feedArm.rotation.x = Math.PI * 0.35;
    feedArm.position.set(0, 0.18, 0.34);
    const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), emeraldGlowMat);
    feedTip.position.set(0, 0.32, 0.58);
    radarPivot.add(dish, feedArm, feedTip);

    onlineGroup.add(pylonBase, pylon, strip, mount, radarPivot);
    radarDishes.push({ mesh: radarPivot, speed: 0.95, sweepAmp: 0.78, phase: idx * Math.PI * 0.7 });
  });

  const onlineBridge = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.65, 1.18), obsidianMat);
  onlineBridge.position.set(0, 5.65, 0);
  onlineBridge.castShadow = true;
  onlineGroup.add(onlineBridge);

  const holoGlobe = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.84, 1),
    new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true }),
  );
  holoGlobe.position.set(0, 7.05, 0);
  onlineGroup.add(holoGlobe);
  beaconOrbs.push({ mesh: holoGlobe, baseY: 7.05, spinSpeed: 0.95, bobAmp: 0.14, phase: 1.2 });

  [0x22c55e, 0x6ee7b7, 0x38bdf8].forEach((c, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.88 - i * 0.34, 0.075 - i * 0.015, 10, 36),
      new THREE.MeshBasicMaterial({ color: c }),
    );
    ring.position.set(0, 2.9, 0);
    onlineGroup.add(ring);
    portalRings.push({ mesh: ring, axis: 'z', speed: i % 2 === 0 ? 1.15 : -1.5 });
  });

  const onlineVortex = createPortalVortexShader(0x031a12, 0x059669, 0x38bdf8);
  shaderMaterials.push(onlineVortex);
  const onlineMembrane = new THREE.Mesh(new THREE.CircleGeometry(1.85, 32), onlineVortex);
  onlineMembrane.position.set(0, 2.9, 0);
  onlineGroup.add(onlineMembrane);

  // =========================================================================
  // 5. WEST ZONE (-15.0, 0): NIGHTMARE ARMORY & HERO SHOWCASE HANGAR
  // =========================================================================
  const armoryGroup = new THREE.Group();
  armoryGroup.position.set(-15.0, 0, 0);
  lobbyGroup.add(armoryGroup);

  const armoryStage = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.7, 0.24, 24), obsidianMat);
  armoryStage.position.y = 0.12;
  armoryStage.receiveShadow = true;
  armoryGroup.add(armoryStage);

  const armoryInnerDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.75, 0.1, 24), darkArmorMat);
  armoryInnerDeck.position.y = 0.26;
  armoryInnerDeck.receiveShadow = true;
  armoryGroup.add(armoryInnerDeck);

  const armoryPad = new THREE.Mesh(
    new THREE.RingGeometry(5.55, 6.02, 36),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  armoryPad.rotation.x = -Math.PI / 2;
  armoryPad.position.y = 0.265;
  armoryGroup.add(armoryPad);

  const armoryBackdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(5.85, 5.85, 5.05, 24, 1, true, Math.PI * 1.12, Math.PI * 0.76),
    new THREE.MeshStandardMaterial({
      color: 0x110c21,
      map: textures.metalPlate,
      roughness: 0.4,
      metalness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  armoryBackdrop.position.set(0, 2.7, 0);
  armoryGroup.add(armoryBackdrop);

  const armoryGlassCanopy = new THREE.Mesh(
    new THREE.CylinderGeometry(5.72, 5.72, 1.55, 24, 1, true, Math.PI * 1.15, Math.PI * 0.7),
    tintedGlassMat,
  );
  armoryGlassCanopy.position.set(0, 5.4, 0);
  armoryGroup.add(armoryGlassCanopy);

  for (let r = -2; r <= 2; r++) {
    const a = Math.PI + r * 0.36;
    const ribPillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.8, 0.58), obsidianMat);
    ribPillar.position.set(Math.cos(a) * 5.75, 3.0, Math.sin(a) * 5.75);
    ribPillar.rotation.y = -a;
    ribPillar.castShadow = true;
    armoryGroup.add(ribPillar);

    const ribStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 4.9, 0.62),
      Math.abs(r) === 1 ? crimsonGlowMat : cyanGlowMat,
    );
    ribStrip.position.set(Math.cos(a) * 5.64, 2.95, Math.sin(a) * 5.64);
    ribStrip.rotation.y = -a;
    armoryGroup.add(ribStrip);

    const ribArm = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.34, 0.42), slateSteelMat);
    ribArm.position.set(Math.cos(a) * 4.3, 5.86, Math.sin(a) * 4.3);
    ribArm.rotation.y = -a;
    armoryGroup.add(ribArm);

    // Gothic Crown Fin atop each rib
    const crownFin = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.15, 6),
      r === 0 ? goldTrimMat : violetGlowMat,
    );
    crownFin.position.set(Math.cos(a) * 5.75, 6.42, Math.sin(a) * 5.75);
    armoryGroup.add(crownFin);
  }

  const armoryHalo = new THREE.Mesh(
    new THREE.TorusGeometry(4.85, 0.1, 10, 32, Math.PI * 0.78),
    cyanGlowMat,
  );
  armoryHalo.rotation.x = Math.PI / 2;
  armoryHalo.rotation.z = Math.PI * 0.61;
  armoryHalo.position.set(0, 6.02, 0);
  armoryGroup.add(armoryHalo);

  // =========================================================================
  // 6. SOUTH ZONE (0, +14.5): CRIMSON HELL-GATE WAR BASTION (BATTLE)
  // =========================================================================
  const battleGate = new THREE.Group();
  battleGate.position.set(0, 0, 14.5);
  lobbyGroup.add(battleGate);

  const gateTier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.75, 0.28, 8), obsidianMat);
  gateTier1.position.y = 0.14;
  gateTier1.rotation.y = Math.PI / 8;
  gateTier1.receiveShadow = true;
  const gateTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.85, 0.2, 8), darkArmorMat);
  gateTier2.position.y = 0.34;
  gateTier2.rotation.y = Math.PI / 8;
  gateTier2.receiveShadow = true;
  battleGate.add(gateTier1, gateTier2);

  const gatePad = new THREE.Mesh(
    new THREE.RingGeometry(3.15, 3.62, 36),
    new THREE.MeshBasicMaterial({
      color: 0xff2a55,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  gatePad.rotation.x = -Math.PI / 2;
  gatePad.position.y = 0.45;
  battleGate.add(gatePad);

  const bunkerShieldGeo = createButtressFinGeo(1.02, 3.45, 1.38);
  [-2.68, 2.68].forEach((px, idx) => {
    const bastionBase = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.24, 1.82), obsidianMat);
    bastionBase.position.set(px, 0.76, 0);
    bastionBase.castShadow = true;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.24, 5.15, 1.3), darkArmorMat);
    tower.position.set(px, 3.72, 0);
    tower.castShadow = true;
    const shield = new THREE.Mesh(bunkerShieldGeo, slateSteelMat);
    shield.position.set(px + (idx === 0 ? -0.64 : 0.64), 0.45, 0);
    if (idx === 0) shield.rotation.y = Math.PI;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.15, 1.36), crimsonGlowMat);
    slit.position.set(px, 3.72, 0);

    const turretMount = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 0.48, 8), obsidianMat);
    turretMount.position.set(px, 6.45, 0);
    const turretPivot = new THREE.Group();
    turretPivot.position.set(px, 6.85, 0);
    const turretHead = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.46, 0.8), slateSteelMat);
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.85, 8), chromeTrimMat);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.18, 0, -0.6);
    const barrelR = barrelL.clone();
    barrelR.position.set(0.18, 0, -0.6);
    const warnGem = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), crimsonGlowMat);
    warnGem.position.set(0, 0.36, 0);
    turretPivot.add(turretHead, barrelL, barrelR, warnGem);

    battleGate.add(bastionBase, tower, shield, slit, turretMount, turretPivot);
    radarDishes.push({ mesh: turretPivot, speed: 0.72, sweepAmp: 0.68, phase: idx * 1.4 });
  });

  const bBridge = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.98, 1.52), obsidianMat);
  bBridge.position.set(0, 5.9, 0);
  bBridge.castShadow = true;
  const bTrim = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.16, 1.58), goldTrimMat);
  bTrim.position.set(0, 6.42, 0);
  battleGate.add(bBridge, bTrim);

  // Jagged Crown Spikes atop Battle Gate Bridge
  for (let sp = -2; sp <= 2; sp++) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, sp === 0 ? 1.65 : 1.05, 6),
      sp === 0 ? crimsonGlowMat : obsidianMat,
    );
    spike.position.set(sp * 1.15, 7.05 + (sp === 0 ? 0.3 : 0), 0);
    battleGate.add(spike);
  }

  const bCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.66, 0), crimsonGlowMat);
  bCrest.position.set(0, 8.2, 0);
  battleGate.add(bCrest);
  beaconOrbs.push({ mesh: bCrest, baseY: 8.2, spinSpeed: 1.55, bobAmp: 0.14, phase: 0.5 });

  const battleVortex = createPortalVortexShader(0x1f030c, 0x9f1239, 0xfb7185);
  shaderMaterials.push(battleVortex);
  const bBarrier = new THREE.Mesh(new THREE.CircleGeometry(2.05, 32), battleVortex);
  bBarrier.position.set(0, 2.9, 0);
  battleGate.add(bBarrier);

  const bPortalRing = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.09, 8, 36), crimsonGlowMat);
  bPortalRing.position.set(0, 2.9, 0);
  battleGate.add(bPortalRing);
  portalRings.push({ mesh: bPortalRing, axis: 'z', speed: -1.3 });

  // =========================================================================
  // 7. SOUL BRAZIERS & TWISTED NIGHTMARE SHADOW TREES
  // =========================================================================
  const twinkleMaterials = [crimsonGlowMat, violetGlowMat, amberGlowMat, cyanGlowMat];

  const buildSoulBrazier = (x: number, z: number, scale = 1, phase = 0) => {
    const brazier = new THREE.Group();
    brazier.position.set(x, 0, z);
    brazier.scale.setScalar(scale);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.92, 8), obsidianMat);
    ped.position.y = 0.46;
    ped.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.3, 0.38, 8), darkArmorMat);
    bowl.position.y = 1.04;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 6, 16), goldTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.22;

    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.15, 7),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flameOuter.position.y = 1.68;
    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.72, 6),
      new THREE.MeshBasicMaterial({
        color: 0xff2a55,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flameInner.position.y = 1.54;

    brazier.add(ped, bowl, rim, flameOuter, flameInner);
    lobbyGroup.add(brazier);
    soulFlames.push({ mesh: flameOuter, baseScaleY: 1.0, phase });
    soulFlames.push({ mesh: flameInner, baseScaleY: 1.0, phase: phase + 1.2 });
  };

  buildSoulBrazier(-7.8, -8.2, 1.22, 0.2);
  buildSoulBrazier(-9.6, 8.8, 1.1, 1.4);
  buildSoulBrazier(9.2, 8.8, 1.1, 2.3);
  buildSoulBrazier(2.9, 3.8, 0.88, 3.1);
  buildSoulBrazier(-3.1, 3.8, 0.88, 4.0);
  buildSoulBrazier(-12.2, -5.8, 0.95, 4.7);
  buildSoulBrazier(-12.2, 5.8, 0.95, 5.4);

  const buildShadowTree = (tx: number, tz: number, treeScale = 1.0, rotY = 0) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    tree.rotation.y = rotY;
    tree.scale.setScalar(treeScale);

    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 0.28, 8), basaltMat);
    mound.position.y = 0.14;
    tree.add(mound);

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.1, 0),
      new THREE.Vector3(0.22, 1.4, -0.1),
      new THREE.Vector3(-0.18, 2.9, 0.14),
      new THREE.Vector3(0.1, 4.3, -0.05),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.26, 7, false), deadBarkMat);
    trunk.castShadow = true;
    tree.add(trunk);

    const branchSpecs: [number, number, number, number, number][] = [
      [0.24, 2.3, 0.22, 1.15, 0.62],
      [-0.22, 2.9, -0.12, -1.05, -0.45],
      [0.18, 3.5, -0.26, 0.88, -0.82],
      [-0.12, 3.85, 0.24, -0.8, 0.78],
    ];
    branchSpecs.forEach(([bx, by, bz, rz, rx], bi) => {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, by, 0),
        new THREE.Vector3(bx * 2.3, by + 0.45, bz * 2.3),
        new THREE.Vector3(bx * 4.0 + Math.sin(rz) * 0.95, by + 1.0, bz * 4.0 + Math.cos(rx) * 0.6),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.095, 6, false), deadBarkMat);
      tree.add(branch);

      if (bi % 2 === 0) {
        const tip = bCurve.getPoint(1);
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.21, 0),
          bi === 0 ? violetGlowMat : crimsonGlowMat,
        );
        crystal.position.set(tip.x, tip.y - 0.22, tip.z);
        tree.add(crystal);
        beaconOrbs.push({
          mesh: crystal,
          baseY: tip.y - 0.22,
          spinSpeed: 1.5,
          bobAmp: 0.09,
          phase: tx + bi * 1.1,
        });
      }
    });

    const runeHalo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 6, 18), crimsonGlowMat);
    runeHalo.rotation.x = Math.PI / 2;
    runeHalo.position.y = 4.65;
    tree.add(runeHalo);

    lobbyGroup.add(tree);
  };

  buildShadowTree(-9.6, -9.8, 1.38, 0.4);
  buildShadowTree(-10.4, 10.0, 1.1, 1.8);
  buildShadowTree(10.0, 10.0, 1.08, -1.1);

  // =========================================================================
  // 8. NORTHEAST (+10.5, -10.5): HERO NIGHTMARE ECLIPSE SANCTUARY
  // =========================================================================
  const nmGroup = new THREE.Group();
  nmGroup.position.set(10.5, 0, -10.5);
  nmGroup.rotation.y = -Math.PI / 4;
  lobbyGroup.add(nmGroup);

  const nmStage1 = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 5.15, 0.28, 8), obsidianMat);
  nmStage1.position.y = 0.14;
  nmStage1.rotation.y = Math.PI / 8;
  nmStage1.receiveShadow = true;
  const nmStage2 = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.15, 0.2, 8), basaltMat);
  nmStage2.position.y = 0.34;
  nmStage2.rotation.y = Math.PI / 8;
  nmStage2.receiveShadow = true;
  nmGroup.add(nmStage1, nmStage2);

  // Nightmare Eclipse Mandala Floor Seal
  const nmSealPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: textures.nightmareSeal,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  nmSealPlane.rotation.x = -Math.PI / 2;
  nmSealPlane.position.y = 0.455;
  nmGroup.add(nmSealPlane);

  const nmRingBorder = new THREE.Mesh(
    new THREE.RingGeometry(3.55, 3.88, 36),
    new THREE.MeshBasicMaterial({
      color: 0xff2a55,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  nmRingBorder.rotation.x = -Math.PI / 2;
  nmRingBorder.position.y = 0.46;
  nmGroup.add(nmRingBorder);

  // Twin Towering Horned Gothic Gate Pillars with Shackled Rings
  const hornGeoL = createCurvedHornGeo(3.9, 0.24, -1.45);
  const hornGeoR = createCurvedHornGeo(3.9, 0.24, 1.45);
  [-2.75, 2.75].forEach((px, idx) => {
    const dir = idx === 0 ? -1 : 1;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.05, 0.72, 8), obsidianMat);
    ped.position.set(px, 0.65, 0);
    ped.castShadow = true;

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 5.5, 8), basaltMat);
    pillar.position.set(px, 3.6, 0);
    pillar.castShadow = true;

    const runeVein = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 4.75, 0.98),
      idx === 0 ? crimsonGlowMat : violetGlowMat,
    );
    runeVein.position.set(px, 3.6, 0);

    // Brass-gold cursed shackles gripping each pillar
    [2.2, 4.2, 5.6].forEach((ry) => {
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 6, 16), goldTrimMat);
      shackle.rotation.x = Math.PI / 2;
      shackle.position.set(px, ry, 0);
      nmGroup.add(shackle);
    });

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.56, 0.46, 8), darkArmorMat);
    cap.position.set(px, 6.45, 0);

    const horn = new THREE.Mesh(idx === 0 ? hornGeoL : hornGeoR, obsidianMat);
    horn.position.set(px + dir * 0.12, 6.55, 0);
    horn.castShadow = true;

    const eyeOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), crimsonGlowMat);
    eyeOrb.position.set(px, 7.15, 0.28);

    nmGroup.add(ped, pillar, runeVein, cap, horn, eyeOrb);
    beaconOrbs.push({ mesh: eyeOrb, baseY: 7.15, spinSpeed: 2.0, bobAmp: 0.14, phase: idx * 2.1 });
  });

  // Towering Gothic Pointed Arch + Radiating Eclipse Crown Spikes
  const nmArchMain = new THREE.Mesh(createGothicPointedArchGeo(3.2, 4.15, 0.72, 0.88), obsidianMat);
  nmArchMain.position.set(0, 5.45, 0);
  nmArchMain.castShadow = true;
  const nmArchTrim = new THREE.Mesh(createGothicPointedArchGeo(3.42, 4.48, 0.24, 0.34), crimsonGlowMat);
  nmArchTrim.position.set(0, 5.45, 0);
  nmGroup.add(nmArchMain, nmArchTrim);

  // Radiating Crown Spikes behind the Nightmare Gate
  for (let s = -4; s <= 4; s++) {
    const a = (s / 4) * (Math.PI * 0.42);
    const spikeLen = s === 0 ? 3.2 : 1.7 + (4 - Math.abs(s)) * 0.32;
    const sp = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, spikeLen, 6),
      s % 2 === 0 ? crimsonGlowMat : obsidianMat,
    );
    sp.position.set(Math.sin(a) * 3.85, 6.2 + Math.cos(a) * 2.55, -0.55);
    sp.rotation.z = -a;
    nmGroup.add(sp);
  }

  // Animated GLSL Swirling Nightmare Vortex Portal Membrane
  const nmVortexShader = createPortalVortexShader(0x04010a, 0x9333ea, 0xff2a55);
  shaderMaterials.push(nmVortexShader);
  const nmMembrane = new THREE.Mesh(new THREE.CircleGeometry(2.55, 40), nmVortexShader);
  nmMembrane.position.set(0, 3.35, 0);
  nmGroup.add(nmMembrane);

  // Suspended Blood Moon Eclipse Core + Triple Corona Rings
  const eclipseOrb = new THREE.Group();
  eclipseOrb.position.set(0, 3.35, 0);
  const eclipseCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 24, 18),
    new THREE.MeshStandardMaterial({
      color: 0x05020a,
      emissive: 0x581c87,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.9,
    }),
  );
  const eclipseCorona = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.095, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0xff2a55 }),
  );
  const eclipseOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.065, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xc084fc }),
  );
  eclipseOuterRing.rotation.x = 0.65;
  const eclipseInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.075, 10, 44),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
  );
  eclipseInnerRing.rotation.y = 0.55;
  eclipseOrb.add(eclipseCore, eclipseCorona, eclipseOuterRing, eclipseInnerRing);
  nmGroup.add(eclipseOrb);
  portalRings.push({ mesh: eclipseOuterRing, axis: 'z', speed: 1.65 });
  portalRings.push({ mesh: eclipseInnerRing, axis: 'z', speed: -1.32 });

  // Vertical Crimson Blood-Beam shooting skyward toward the Eclipse Moon
  const nmSkyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 1.85, 38, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xff2a55,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  nmSkyBeam.position.set(0, 21, -0.5);
  nmGroup.add(nmSkyBeam);

  // 4 Chained Floating Shattered Obelisks Orbiting the Nightmare Sanctuary
  const obGeo = new THREE.CylinderGeometry(0.16, 0.38, 2.35, 6);
  for (let o = 0; o < 4; o++) {
    const a = (o / 4) * Math.PI * 2 + Math.PI / 4;
    const ox = Math.cos(a) * 4.35;
    const oz = Math.sin(a) * 4.35;
    const oy = 2.6 + (o % 2) * 0.72;
    const obGroup = new THREE.Group();
    obGroup.position.set(ox, oy, oz);
    const obBody = new THREE.Mesh(obGeo, obsidianMat);
    const obRune = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.45, 0.48),
      o % 2 === 0 ? violetGlowMat : crimsonGlowMat,
    );
    const obCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crimsonGlowMat);
    obCap.position.y = 1.55;
    obGroup.add(obBody, obRune, obCap);
    nmGroup.add(obGroup);
    floatingObelisks.push({
      mesh: obGroup,
      baseY: oy,
      bobAmp: 0.32,
      spinSpeed: 0.9 + o * 0.22,
      phase: o * 1.65,
    });

    // Glowing cursed chain connecting each obelisk back to the portal crown
    const chain = createChainTube(
      new THREE.Vector3(Math.cos(a) * 2.25, 5.4, 0),
      new THREE.Vector3(ox, oy + 0.45, oz),
      0.55,
      0.04,
      o % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    nmGroup.add(chain);
  }

  // Twin Sanctuary Entrance Braziers
  buildSoulBrazier(7.7, -12.8, 1.15, 0.5);
  buildSoulBrazier(12.8, -7.7, 1.15, 2.0);

  // =========================================================================
  // 9. ORNATE AVENUE LAMPS, GOTHIC RAMPART SPIRES, CHAINS & FLOATING ISLANDS
  // =========================================================================
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfecdd3,
    emissive: 0xe11d48,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    color: 0xe11d48,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lampBaseGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.52, 8);
  const lampPoleGeo = new THREE.CylinderGeometry(0.08, 0.14, 4.3, 8);
  const lampArmGeo = new THREE.BoxGeometry(0.95, 0.11, 0.11);
  const lampLanternGeo = new THREE.OctahedronGeometry(0.28, 0);
  const lampHaloGeo = new THREE.PlaneGeometry(3.0, 3.0);

  const lampPositions: [number, number, number][] = [
    [-2.85, -8.3, 0],
    [2.85, -8.3, Math.PI],
    [-2.85, 8.3, 0],
    [2.85, 8.3, Math.PI],
    [-8.3, -2.85, -Math.PI / 2],
    [-8.3, 2.85, Math.PI / 2],
    [8.3, -2.85, -Math.PI / 2],
    [8.3, 2.85, Math.PI / 2],
  ];
  for (const [lx, lz, rotY] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = rotY;
    const lBase = new THREE.Mesh(lampBaseGeo, obsidianMat);
    lBase.position.y = 0.26;
    const pole = new THREE.Mesh(lampPoleGeo, slateSteelMat);
    pole.position.y = 2.32;
    pole.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, darkArmorMat);
    arm.position.set(0.38, 4.4, 0);
    const lantern = new THREE.Mesh(lampLanternGeo, lampBulbMat);
    lantern.position.set(0.82, 4.15, 0);
    const halo = new THREE.Mesh(lampHaloGeo, lampHaloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(0.82, 0.04, 0);
    lamp.add(lBase, pole, arm, lantern, halo);
    lobbyGroup.add(lamp);
  }

  // 16 Sculpted Gothic Spike Rampart Towers around outer edge of Magma Moat
  const dummy = new THREE.Object3D();
  const rampartCount = 16;
  const rampartBaseGeo = new THREE.CylinderGeometry(0.45, 0.68, 3.2, 6);
  const rampartSpireGeo = new THREE.ConeGeometry(0.5, 2.1, 6);
  const rampartGemGeo = new THREE.OctahedronGeometry(0.32, 0);
  const rampartBases = new THREE.InstancedMesh(rampartBaseGeo, obsidianMat, rampartCount);
  const rampartSpires = new THREE.InstancedMesh(rampartSpireGeo, darkArmorMat, rampartCount);
  const rampartGems = new THREE.InstancedMesh(rampartGemGeo, crimsonGlowMat, rampartCount);
  const rampartPts: THREE.Vector3[] = [];
  for (let i = 0; i < rampartCount; i++) {
    const a = (i / rampartCount) * Math.PI * 2 + 0.19;
    const r = 27.6;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const hScale = 0.85 + (i % 3) * 0.28;
    dummy.position.set(bx, 1.5 * hScale, bz);
    dummy.scale.set(1, hScale, 1);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    rampartBases.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 3.9 * hScale, bz);
    dummy.updateMatrix();
    rampartSpires.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 5.2 * hScale, bz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    rampartGems.setMatrixAt(i, dummy.matrix);

    rampartPts.push(new THREE.Vector3(bx, 2.85 * hScale, bz));
  }
  rampartBases.computeBoundingSphere();
  rampartSpires.computeBoundingSphere();
  rampartGems.computeBoundingSphere();
  lobbyGroup.add(rampartBases, rampartSpires, rampartGems);

  // Connect adjacent rampart towers with sagging cursed iron chains
  for (let i = 0; i < rampartCount; i++) {
    const p1 = rampartPts[i];
    const p2 = rampartPts[(i + 1) % rampartCount];
    lobbyGroup.add(createChainTube(p1, p2, 0.85, 0.055, cursedIronMat));
  }

  // 5 Floating Shattered Nightmare Islands hovering in the sky around the Citadel
  const islandSpecs: [number, number, number, number][] = [
    [-28, 13.5, -24, 1.15],
    [32, 16.0, -28, 1.35],
    [34, 12.2, 22, 1.0],
    [-31, 15.2, 20, 1.2],
    [4, 21.5, -42, 1.65],
  ];
  islandSpecs.forEach(([ix, iy, iz, sc], idx) => {
    const isl = new THREE.Group();
    isl.position.set(ix, iy, iz);
    isl.scale.setScalar(sc);

    const underside = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.4, 7), basaltMat);
    underside.rotation.x = Math.PI;
    underside.position.y = -2.2;
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.55, 7), obsidianMat);
    topCap.position.y = 0.2;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      idx % 2 === 0 ? crimsonGlowMat : violetGlowMat,
    );
    core.position.y = -4.6;
    const ruinPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 4.2, 6), obsidianMat);
    ruinPillar.position.set(-0.6, 2.4, -0.3);
    const ruinSpire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 6), crimsonGlowMat);
    ruinSpire.position.set(-0.6, 5.4, -0.3);
    const miniArch = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 24), violetGlowMat);
    miniArch.position.set(0.75, 1.8, 0.4);
    miniArch.rotation.y = 0.45;
    isl.add(underside, topCap, core, ruinPillar, ruinSpire, miniArch);
    lobbyGroup.add(isl);
    floatingIslands.push({
      mesh: isl,
      baseY: iy,
      bobAmp: 0.65,
      spinSpeed: idx % 2 === 0 ? 0.08 : -0.06,
      phase: idx * 1.45,
    });
  });

  // Jagged Basalt Cliff Ridge + 28 Glowing Void Crystal Clusters (InstancedMesh)
  const ridgeCount = 30;
  const ridgeMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(3.1, 0),
    basaltMat,
    ridgeCount,
  );
  for (let i = 0; i < ridgeCount; i++) {
    const a = (i / ridgeCount) * Math.PI * 2 + 0.06;
    const r = 34.0 + (i % 3) * 2.2;
    dummy.position.set(Math.cos(a) * r, 0.9 + (i % 3) * 0.95, Math.sin(a) * r);
    dummy.scale.set(1.5 + (i % 3) * 0.45, 1.15 + (i % 4) * 0.42, 1.25);
    dummy.rotation.set(0.2 * i, a, 0.12 * i);
    dummy.updateMatrix();
    ridgeMesh.setMatrixAt(i, dummy.matrix);
  }
  ridgeMesh.computeBoundingSphere();
  lobbyGroup.add(ridgeMesh);

  const crystalCount = 28;
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.4,
  });
  const crystalMesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.68, 0),
    crystalMat,
    crystalCount,
  );
  const tintColor = new THREE.Color();
  for (let i = 0; i < crystalCount; i++) {
    const a = (i / crystalCount) * Math.PI * 2 + 0.14;
    const r = 30.8 + (i % 3) * 1.9;
    const sc = 0.75 + (i % 4) * 0.35;
    dummy.position.set(Math.cos(a) * r, 1.4 * sc, Math.sin(a) * r);
    dummy.scale.set(0.65 * sc, 2.3 * sc, 0.65 * sc);
    dummy.rotation.set(0.18 * (i % 3 - 1), a, 0.22 * (i % 2 === 0 ? 1 : -1));
    dummy.updateMatrix();
    crystalMesh.setMatrixAt(i, dummy.matrix);
    tintColor.setHex(i % 3 === 0 ? 0xff2a55 : i % 3 === 1 ? 0xa855f7 : 0xec4899);
    crystalMesh.setColorAt(i, tintColor);
  }
  crystalMesh.computeBoundingSphere();
  if (crystalMesh.instanceColor) crystalMesh.instanceColor.needsUpdate = true;
  lobbyGroup.add(crystalMesh);

  // Dark Violet-Crimson Nightmare Shadow Pine Grove (InstancedMesh)
  const treeCount = 40;
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.3, 1.7, 8),
    deadBarkMat,
    treeCount,
  );
  const pineColorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.12,
  });
  const crownLowerMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.5, 2.6, 8),
    pineColorMat,
    treeCount,
  );
  const crownUpperMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.0, 2.25, 8),
    pineColorMat,
    treeCount,
  );
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + 0.05;
    const r = 29.6 + (i % 3) * 2.4;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    const sc = 0.92 + (i % 5) * 0.16;

    dummy.position.set(tx, 0.8 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 2.3 * sc, tz);
    dummy.updateMatrix();
    crownLowerMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.7 * sc, tz);
    dummy.updateMatrix();
    crownUpperMesh.setMatrixAt(i, dummy.matrix);

    const hue = i % 4 === 0 ? 0.96 : 0.76 + (i % 4) * 0.025;
    tintColor.setHSL(hue, 0.62, 0.16 + (i % 3) * 0.045);
    crownLowerMesh.setColorAt(i, tintColor);
    tintColor.offsetHSL(0.01, 0.1, 0.06);
    crownUpperMesh.setColorAt(i, tintColor);
  }
  trunkMesh.computeBoundingSphere();
  crownLowerMesh.computeBoundingSphere();
  crownUpperMesh.computeBoundingSphere();
  if (crownLowerMesh.instanceColor) crownLowerMesh.instanceColor.needsUpdate = true;
  if (crownUpperMesh.instanceColor) crownUpperMesh.instanceColor.needsUpdate = true;
  lobbyGroup.add(trunkMesh, crownLowerMesh, crownUpperMesh);

  // =========================================================================
  // 10. TOWERING GOTHIC-NIGHTMARE SKYLINE (CRIMSON & VIOLET CATHEDRAL SPIRES)
  // =========================================================================
  const bldgMatViolet = new THREE.MeshStandardMaterial({
    color: 0xd8b4fe,
    map: textures.cityFacade,
    emissive: 0x7e22ce,
    emissiveMap: textures.cityFacade,
    emissiveIntensity: 0.78,
    roughness: 0.38,
    metalness: 0.66,
  });
  const bldgMatCrimson = new THREE.MeshStandardMaterial({
    color: 0xfecdd3,
    map: textures.cityFacadeAlt,
    emissive: 0xe11d48,
    emissiveMap: textures.cityFacadeAlt,
    emissiveIntensity: 0.72,
    roughness: 0.38,
    metalness: 0.66,
  });

  const totalSky = 36;
  const podiumMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(5.9, 1, 5.9), bldgMatViolet, totalSky);
  const shaftMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 1, 4.2), bldgMatCrimson, totalSky);
  const crownMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.35, 1, 6),
    obsidianMat,
    totalSky,
  );
  const spireMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.06, 0.2, 5.6, 6),
    crimsonGlowMat,
    totalSky,
  );

  for (let i = 0; i < totalSky; i++) {
    const a = (i / totalSky) * Math.PI * 2;
    const archetype = i % 3;
    const r = 42.0 + (i % 4) * 5.2;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const baseH = 9.5 + (i % 4) * 3.0;
    const shaftH =
      archetype === 0 ? 12.5 + (i % 4) * 4.2 : archetype === 1 ? 18.5 + (i % 3) * 4.8 : 8.5 + (i % 3) * 3.0;
    const wScale = 0.9 + (i % 3) * 0.24;

    dummy.position.set(bx, baseH / 2, bz);
    dummy.scale.set(wScale, baseH, wScale);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    podiumMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, baseH + shaftH / 2, bz);
    dummy.scale.set(wScale * (archetype === 2 ? 1.15 : 0.9), shaftH, wScale * 0.9);
    dummy.rotation.set(0, -a + (archetype === 2 ? Math.PI / 4 : 0), 0);
    dummy.updateMatrix();
    shaftMesh.setMatrixAt(i, dummy.matrix);

    const topY = baseH + shaftH;
    const crownH = archetype === 1 ? 6.5 : 4.2;
    dummy.position.set(bx, topY + crownH / 2, bz);
    dummy.scale.set(wScale, crownH, wScale);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, topY + crownH + 2.4, bz);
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
  // 11. RISING GOLDEN-VIOLET SUMMON MOTES & CRIMSON-VIOLET NIGHTMARE EMBERS
  // =========================================================================
  const moteCount = 120;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const aroundCenter = i < 60;
    const cx = 0;
    const cz = aroundCenter ? 0 : -14.5;
    const ang = (i / moteCount) * Math.PI * 10;
    const rad = 1.2 + (i % 5) * 0.85;
    motePos[i * 3] = cx + Math.cos(ang) * rad;
    motePos[i * 3 + 1] = 0.6 + ((i * 0.72) % 9.5);
    motePos[i * 3 + 2] = cz + Math.sin(ang) * rad;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const summonMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.25,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lobbyGroup.add(summonMotes);

  const emberCount = 360;
  const emberPos = new Float32Array(emberCount * 3);
  const emberColors = new Float32Array(emberCount * 3);
  const tmpCol = new THREE.Color();
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 68;
    emberPos[i * 3 + 1] = 0.4 + Math.random() * 22;
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    tmpCol.setHex(i % 3 === 0 ? 0xff2a55 : i % 3 === 1 ? 0xc084fc : 0xfb7185);
    emberColors[i * 3] = tmpCol.r;
    emberColors[i * 3 + 1] = tmpCol.g;
    emberColors[i * 3 + 2] = tmpCol.b;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberColors, 3));
  const nightmareEmbers = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({
      size: 0.3,
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lobbyGroup.add(nightmareEmbers);

  return {
    portalRings,
    beaconOrbs,
    radarDishes,
    hoverDrones,
    bannerFlags,
    floatingObelisks,
    soulFlames,
    eclipseOrb,
    twinkleMaterials,
    relicCenterGroup,
    summonMotes,
    nightmareEmbers,
    shaderMaterials,
    floatingIslands,
    mistLayers,
    lightPulses,
  };
}

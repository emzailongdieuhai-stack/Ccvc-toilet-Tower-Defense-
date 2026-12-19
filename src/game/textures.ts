import * as THREE from 'three';

export interface ProceduralTextures {
  groundTile: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  metalPlate: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  taiChiSeal: THREE.CanvasTexture;
  divineMandala: THREE.CanvasTexture;
  cosmicHalo: THREE.CanvasTexture;
  cuuNguSeal: THREE.CanvasTexture;
  whiteDragonSeaSeal: THREE.CanvasTexture;
  titanFanSeal: THREE.CanvasTexture;
  glitchConverterSeal: THREE.CanvasTexture;
  santaErrorSeal: THREE.CanvasTexture;
  santaErrorCoatTex: THREE.CanvasTexture;
  santaErrorScreenTex: THREE.CanvasTexture;
  cityFacade: THREE.CanvasTexture;
  cityFacadeAlt: THREE.CanvasTexture;
  lobbyPlazaTile: THREE.CanvasTexture;
  lobbyNightmareTile: THREE.CanvasTexture;
  lobbyCompassEmblem: THREE.CanvasTexture;
  nightmareSeal: THREE.CanvasTexture;
  soTanShirt: THREE.CanvasTexture;
  soHienVienPortrait: THREE.Texture;
  truongSinhPortrait: THREE.Texture;
  longDieuThienPortrait: THREE.Texture;
  soTanPortrait: THREE.Texture;
  titanFanPortrait: THREE.Texture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Tiled tactical plaza / ground grid
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gCtx = groundCanvas.getContext('2d')!;
  gCtx.fillStyle = '#253147';
  gCtx.fillRect(0, 0, 512, 512);

  // Subtle concrete noise & tile seams
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random() > 0.5 ? 255 : 0;
    gCtx.fillStyle = `rgba(${v},${v},${v},0.03)`;
    gCtx.fillRect(x, y, 2, 2);
  }

  gCtx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  gCtx.lineWidth = 3;
  const step = 128;
  for (let x = 0; x <= 512; x += step) {
    gCtx.beginPath();
    gCtx.moveTo(x, 0);
    gCtx.lineTo(x, 512);
    gCtx.stroke();
  }
  for (let y = 0; y <= 512; y += step) {
    gCtx.beginPath();
    gCtx.moveTo(0, y);
    gCtx.lineTo(512, y);
    gCtx.stroke();
  }

  // Corner rivets on tiles
  gCtx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  for (let x = 16; x < 512; x += step) {
    for (let y = 16; y < 512; y += step) {
      gCtx.fillRect(x, y, 4, 4);
    }
  }

  const groundTile = new THREE.CanvasTexture(groundCanvas);
  groundTile.colorSpace = THREE.SRGBColorSpace;
  groundTile.wrapS = THREE.RepeatWrapping;
  groundTile.wrapT = THREE.RepeatWrapping;
  groundTile.repeat.set(16, 16);
  groundTile.anisotropy = maxAnisotropy;

  // 2. Road asphalt texture with center tactical stripe
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#182130';
  rCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    rCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    rCtx.fillRect(x, y, 2, 2);
  }

  // Side curb glow lines
  rCtx.fillStyle = '#f59e0b';
  rCtx.fillRect(0, 8, 256, 8);
  rCtx.fillRect(0, 240, 256, 8);

  // Dashed lane stripe
  rCtx.fillStyle = 'rgba(248, 250, 252, 0.35)';
  rCtx.fillRect(24, 124, 72, 8);
  rCtx.fillRect(152, 124, 72, 8);

  const roadAsphalt = new THREE.CanvasTexture(roadCanvas);
  roadAsphalt.colorSpace = THREE.SRGBColorSpace;
  roadAsphalt.wrapS = THREE.RepeatWrapping;
  roadAsphalt.wrapT = THREE.RepeatWrapping;
  roadAsphalt.anisotropy = maxAnisotropy;

  // 3. Brushed metal plate texture
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mCtx = metalCanvas.getContext('2d')!;
  mCtx.fillStyle = '#94a3b8';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    mCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)';
    mCtx.fillRect(0, y, 256, 1);
  }
  const metalPlate = new THREE.CanvasTexture(metalCanvas);
  metalPlate.colorSpace = THREE.SRGBColorSpace;
  metalPlate.wrapS = THREE.RepeatWrapping;
  metalPlate.wrapT = THREE.RepeatWrapping;
  metalPlate.anisotropy = maxAnisotropy;

  // 4. Radial soft contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.34)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 5. Sacred Tai Chi Yin-Yang & Bagua Seal texture (for Thái Cực Vô Địch)
  const tcCanvas = document.createElement('canvas');
  tcCanvas.width = 512;
  tcCanvas.height = 512;
  const tcCtx = tcCanvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;
  tcCtx.clearRect(0, 0, 512, 512);

  // Outer golden aura ring
  const auraGrad = tcCtx.createRadialGradient(cx, cy, 120, cx, cy, 252);
  auraGrad.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
  auraGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.22)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  tcCtx.fillStyle = auraGrad;
  tcCtx.beginPath();
  tcCtx.arc(cx, cy, 252, 0, Math.PI * 2);
  tcCtx.fill();

  // Bagua outer concentric rings & 8 trigrams
  tcCtx.strokeStyle = '#fde047';
  tcCtx.lineWidth = 6;
  tcCtx.beginPath();
  tcCtx.arc(cx, cy, 236, 0, Math.PI * 2);
  tcCtx.stroke();

  tcCtx.strokeStyle = '#38bdf8';
  tcCtx.lineWidth = 3;
  tcCtx.beginPath();
  tcCtx.arc(cx, cy, 178, 0, Math.PI * 2);
  tcCtx.stroke();

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    tcCtx.save();
    tcCtx.translate(cx, cy);
    tcCtx.rotate(ang);
    tcCtx.fillStyle = i % 2 === 0 ? '#fde047' : '#67e8f9';
    for (let bar = 0; bar < 3; bar++) {
      const yOff = -218 + bar * 11;
      const broken = ((i >> bar) & 1) === 1;
      if (broken) {
        tcCtx.fillRect(-20, yOff, 16, 5);
        tcCtx.fillRect(4, yOff, 16, 5);
      } else {
        tcCtx.fillRect(-20, yOff, 40, 5);
      }
    }
    tcCtx.restore();
  }

  // Central Yin-Yang disc
  const r = 148;
  tcCtx.save();
  tcCtx.beginPath();
  tcCtx.arc(cx, cy, r, 0, Math.PI * 2);
  tcCtx.clip();

  // Yang half (Radiant Gold-Ivory)
  tcCtx.fillStyle = '#fef08a';
  tcCtx.fillRect(cx - r, cy - r, r, r * 2);
  // Yin half (Celestial Indigo-Cyan)
  tcCtx.fillStyle = '#0ea5e9';
  tcCtx.fillRect(cx, cy - r, r, r * 2);

  // Upper Yang bulge
  tcCtx.fillStyle = '#fef08a';
  tcCtx.beginPath();
  tcCtx.arc(cx, cy - r / 2, r / 2, 0, Math.PI * 2);
  tcCtx.fill();

  // Lower Yin bulge
  tcCtx.fillStyle = '#0ea5e9';
  tcCtx.beginPath();
  tcCtx.arc(cx, cy + r / 2, r / 2, 0, Math.PI * 2);
  tcCtx.fill();

  // Yin eye in Yang & Yang eye in Yin
  tcCtx.fillStyle = '#0ea5e9';
  tcCtx.beginPath();
  tcCtx.arc(cx, cy - r / 2, r * 0.14, 0, Math.PI * 2);
  tcCtx.fill();

  tcCtx.fillStyle = '#fef08a';
  tcCtx.beginPath();
  tcCtx.arc(cx, cy + r / 2, r * 0.14, 0, Math.PI * 2);
  tcCtx.fill();
  tcCtx.restore();

  tcCtx.strokeStyle = '#ffffff';
  tcCtx.lineWidth = 4;
  tcCtx.beginPath();
  tcCtx.arc(cx, cy, r, 0, Math.PI * 2);
  tcCtx.stroke();

  const taiChiSeal = new THREE.CanvasTexture(tcCanvas);
  taiChiSeal.colorSpace = THREE.SRGBColorSpace;
  taiChiSeal.anisotropy = maxAnisotropy;

  // 6. Celestial Divine Lotus & Immortal Rune Mandala (for Trường Sinh Điếu Đế)
  const dmCanvas = document.createElement('canvas');
  dmCanvas.width = 512;
  dmCanvas.height = 512;
  const dmCtx = dmCanvas.getContext('2d')!;
  dmCtx.clearRect(0, 0, 512, 512);

  const dmGlow = dmCtx.createRadialGradient(256, 256, 30, 256, 256, 252);
  dmGlow.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  dmGlow.addColorStop(0.28, 'rgba(56, 189, 248, 0.55)');
  dmGlow.addColorStop(0.62, 'rgba(74, 222, 128, 0.4)');
  dmGlow.addColorStop(0.85, 'rgba(250, 204, 21, 0.32)');
  dmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  dmCtx.fillStyle = dmGlow;
  dmCtx.beginPath();
  dmCtx.arc(256, 256, 252, 0, Math.PI * 2);
  dmCtx.fill();

  // Outer celestial rings
  dmCtx.strokeStyle = '#fde047';
  dmCtx.lineWidth = 5;
  dmCtx.beginPath();
  dmCtx.arc(256, 256, 236, 0, Math.PI * 2);
  dmCtx.stroke();

  dmCtx.strokeStyle = '#38bdf8';
  dmCtx.lineWidth = 4;
  dmCtx.beginPath();
  dmCtx.arc(256, 256, 206, 0, Math.PI * 2);
  dmCtx.stroke();

  // 12 Radiant Divine Lotus Petals
  for (let i = 0; i < 12; i++) {
    dmCtx.save();
    dmCtx.translate(256, 256);
    dmCtx.rotate((i / 12) * Math.PI * 2);
    dmCtx.beginPath();
    dmCtx.moveTo(0, -198);
    dmCtx.quadraticCurveTo(28, -148, 0, -98);
    dmCtx.quadraticCurveTo(-28, -148, 0, -198);
    dmCtx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(56, 189, 248, 0.52)';
    dmCtx.fill();
    dmCtx.strokeStyle = '#ffffff';
    dmCtx.lineWidth = 2;
    dmCtx.stroke();
    dmCtx.restore();
  }

  // Three Primordial Triangle Stars (Tam Huyền Chân Tổ)
  for (let t = 0; t < 2; t++) {
    dmCtx.save();
    dmCtx.translate(256, 256);
    dmCtx.rotate(t * (Math.PI / 3));
    dmCtx.beginPath();
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(ang) * 145;
      const py = Math.sin(ang) * 145;
      if (k === 0) dmCtx.moveTo(px, py);
      else dmCtx.lineTo(px, py);
    }
    dmCtx.closePath();
    dmCtx.strokeStyle = t === 0 ? '#4ade80' : '#fde047';
    dmCtx.lineWidth = 4;
    dmCtx.stroke();
    dmCtx.restore();
  }

  // Central Primordial Core
  dmCtx.fillStyle = '#ffffff';
  dmCtx.beginPath();
  dmCtx.arc(256, 256, 36, 0, Math.PI * 2);
  dmCtx.fill();
  dmCtx.strokeStyle = '#38bdf8';
  dmCtx.lineWidth = 5;
  dmCtx.stroke();

  const divineMandala = new THREE.CanvasTexture(dmCanvas);
  divineMandala.colorSpace = THREE.SRGBColorSpace;
  divineMandala.anisotropy = maxAnisotropy;

  // 7. Attached Hero Portrait Textures
  const texLoader = new THREE.TextureLoader();
  const soHienVienPortrait = texLoader.load(
    '/assets/aistudio/Screenshot_20261203-151416_3_d749fe05.jpg',
  );
  soHienVienPortrait.colorSpace = THREE.SRGBColorSpace;
  soHienVienPortrait.anisotropy = maxAnisotropy;

  const truongSinhPortrait = texLoader.load('/assets/aistudio/images_288c255a.jpeg');
  truongSinhPortrait.colorSpace = THREE.SRGBColorSpace;
  truongSinhPortrait.anisotropy = maxAnisotropy;

  const longDieuThienPortrait = texLoader.load('/assets/aistudio/images__1__19d34f19.jpeg');
  longDieuThienPortrait.colorSpace = THREE.SRGBColorSpace;
  longDieuThienPortrait.anisotropy = maxAnisotropy;

  const soTanPortrait = texLoader.load('/assets/aistudio/images__1__fbd310bd.jpeg');
  soTanPortrait.colorSpace = THREE.SRGBColorSpace;
  soTanPortrait.anisotropy = maxAnisotropy;

  const titanFanPortrait = texLoader.load('/assets/aistudio/TitanFanman_c93660c6.webp');
  titanFanPortrait.colorSpace = THREE.SRGBColorSpace;
  titanFanPortrait.anisotropy = maxAnisotropy;

  // 7b. Titan Fanman (Người Quạt Khổng Lồ) Divine Cyclone Seal (Cyan + Orange Neon)
  const tfCanvas = document.createElement('canvas');
  tfCanvas.width = 512;
  tfCanvas.height = 512;
  const tfCtx = tfCanvas.getContext('2d')!;
  tfCtx.clearRect(0, 0, 512, 512);

  const tfGlow = tfCtx.createRadialGradient(256, 256, 20, 256, 256, 252);
  tfGlow.addColorStop(0, 'rgba(0, 230, 255, 0.88)');
  tfGlow.addColorStop(0.28, 'rgba(34, 211, 238, 0.56)');
  tfGlow.addColorStop(0.58, 'rgba(249, 115, 22, 0.36)');
  tfGlow.addColorStop(0.84, 'rgba(0, 216, 255, 0.28)');
  tfGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  tfCtx.fillStyle = tfGlow;
  tfCtx.beginPath();
  tfCtx.arc(256, 256, 252, 0, Math.PI * 2);
  tfCtx.fill();

  tfCtx.strokeStyle = '#00f0ff';
  tfCtx.lineWidth = 6;
  tfCtx.beginPath();
  tfCtx.arc(256, 256, 232, 0, Math.PI * 2);
  tfCtx.stroke();

  tfCtx.strokeStyle = '#f97316';
  tfCtx.lineWidth = 4;
  tfCtx.beginPath();
  tfCtx.arc(256, 256, 198, 0, Math.PI * 2);
  tfCtx.stroke();

  // 8 swirling turbine blades
  for (let i = 0; i < 8; i++) {
    tfCtx.save();
    tfCtx.translate(256, 256);
    tfCtx.rotate((i / 8) * Math.PI * 2);
    tfCtx.beginPath();
    tfCtx.moveTo(26, -12);
    tfCtx.quadraticCurveTo(135, -72, 192, -16);
    tfCtx.quadraticCurveTo(130, 12, 28, 12);
    tfCtx.closePath();
    tfCtx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.45)' : 'rgba(249, 115, 22, 0.42)';
    tfCtx.fill();
    tfCtx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#fdba74';
    tfCtx.lineWidth = 2;
    tfCtx.stroke();
    tfCtx.restore();
  }

  tfCtx.fillStyle = '#00e5ff';
  tfCtx.beginPath();
  tfCtx.arc(256, 256, 32, 0, Math.PI * 2);
  tfCtx.fill();
  tfCtx.strokeStyle = '#f97316';
  tfCtx.lineWidth = 5;
  tfCtx.stroke();

  const titanFanSeal = new THREE.CanvasTexture(tfCanvas);
  titanFanSeal.colorSpace = THREE.SRGBColorSpace;
  titanFanSeal.anisotropy = maxAnisotropy;

  // 7c. Glitch Converter (Máy Chuyển Đổi Lỗi Thời Gian) Chronal-Glitch Mandala
  const gcCanvas = document.createElement('canvas');
  gcCanvas.width = 512;
  gcCanvas.height = 512;
  const gcCtx = gcCanvas.getContext('2d')!;
  gcCtx.clearRect(0, 0, 512, 512);

  const gcGlow = gcCtx.createRadialGradient(256, 256, 20, 256, 256, 252);
  gcGlow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  gcGlow.addColorStop(0.22, 'rgba(34, 211, 238, 0.72)');
  gcGlow.addColorStop(0.5, 'rgba(217, 70, 239, 0.45)');
  gcGlow.addColorStop(0.8, 'rgba(129, 140, 248, 0.25)');
  gcGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  gcCtx.fillStyle = gcGlow;
  gcCtx.beginPath();
  gcCtx.arc(256, 256, 252, 0, Math.PI * 2);
  gcCtx.fill();

  // Outer broken digital rings & clockwork tick markers
  gcCtx.strokeStyle = '#e879f9';
  gcCtx.lineWidth = 5;
  gcCtx.beginPath();
  gcCtx.arc(256, 256, 232, 0, Math.PI * 2);
  gcCtx.stroke();

  gcCtx.strokeStyle = '#22d3ee';
  gcCtx.lineWidth = 4;
  gcCtx.setLineDash([28, 12, 10, 8]);
  gcCtx.beginPath();
  gcCtx.arc(256, 256, 204, 0, Math.PI * 2);
  gcCtx.stroke();
  gcCtx.setLineDash([]);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    gcCtx.save();
    gcCtx.translate(256, 256);
    gcCtx.rotate(a);
    gcCtx.fillStyle = i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#e879f9' : '#f43f5e';
    gcCtx.fillRect(162, -3, i % 2 === 0 ? 28 : 16, 6);
    if (i % 4 === 0) {
      gcCtx.fillStyle = 'rgba(255,255,255,0.85)';
      gcCtx.fillRect(116, -5, 18, 10);
    }
    gcCtx.restore();
  }

  // Glitch pixel rectangles & central chronal triangle-hex
  for (let i = 0; i < 16; i++) {
    const hash = ((i * 73 + 19) * 2654435761) >>> 0;
    const gx = 96 + (hash % 320);
    const gy = 96 + ((hash >>> 8) % 320);
    if (Math.hypot(gx - 256, gy - 256) < 190) {
      gcCtx.fillStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.7)' : 'rgba(232, 121, 249, 0.72)';
      gcCtx.fillRect(gx - 14, gy - 4, 28, 8);
    }
  }

  gcCtx.strokeStyle = '#ffffff';
  gcCtx.lineWidth = 4;
  gcCtx.beginPath();
  gcCtx.arc(256, 256, 72, 0, Math.PI * 2);
  gcCtx.stroke();

  const glitchConverterSeal = new THREE.CanvasTexture(gcCanvas);
  glitchConverterSeal.colorSpace = THREE.SRGBColorSpace;
  glitchConverterSeal.anisotropy = maxAnisotropy;

  // 7d. Santa Tv Man (Error???!!) Dimensional Seal, Crimson Knit Coat & Glitch CRT Screen
  const seCanvas = document.createElement('canvas');
  seCanvas.width = 512;
  seCanvas.height = 512;
  const seCtx = seCanvas.getContext('2d')!;
  seCtx.clearRect(0, 0, 512, 512);

  const seGlow = seCtx.createRadialGradient(256, 256, 20, 256, 256, 252);
  seGlow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  seGlow.addColorStop(0.22, 'rgba(255, 42, 85, 0.8)');
  seGlow.addColorStop(0.52, 'rgba(250, 204, 21, 0.42)');
  seGlow.addColorStop(0.8, 'rgba(34, 211, 238, 0.24)');
  seGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  seCtx.fillStyle = seGlow;
  seCtx.beginPath();
  seCtx.arc(256, 256, 252, 0, Math.PI * 2);
  seCtx.fill();

  seCtx.strokeStyle = '#ff2a55';
  seCtx.lineWidth = 6;
  seCtx.beginPath();
  seCtx.arc(256, 256, 234, 0, Math.PI * 2);
  seCtx.stroke();

  seCtx.strokeStyle = '#facc15';
  seCtx.lineWidth = 4;
  seCtx.setLineDash([24, 10, 8, 8]);
  seCtx.beginPath();
  seCtx.arc(256, 256, 204, 0, Math.PI * 2);
  seCtx.stroke();
  seCtx.setLineDash([]);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    seCtx.save();
    seCtx.translate(256, 256);
    seCtx.rotate(a);
    seCtx.fillStyle = i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#ff2a55' : '#22d3ee';
    seCtx.beginPath();
    seCtx.moveTo(0, -162);
    seCtx.lineTo(11, -196);
    seCtx.lineTo(-11, -196);
    seCtx.closePath();
    seCtx.fill();
    seCtx.restore();
  }

  for (let i = 0; i < 20; i++) {
    const hash = ((i * 89 + 31) * 2654435761) >>> 0;
    const gx = 84 + (hash % 344);
    const gy = 84 + ((hash >>> 8) % 344);
    if (Math.hypot(gx - 256, gy - 256) < 192) {
      seCtx.fillStyle =
        i % 3 === 0
          ? 'rgba(255, 42, 85, 0.78)'
          : i % 3 === 1
            ? 'rgba(250, 204, 21, 0.78)'
            : 'rgba(34, 211, 238, 0.65)';
      seCtx.fillRect(gx - 18, gy - 3, 36, 6);
    }
  }

  seCtx.fillStyle = 'rgba(255, 241, 242, 0.95)';
  seCtx.font = '900 36px monospace';
  seCtx.textAlign = 'center';
  seCtx.textBaseline = 'middle';
  seCtx.fillText('ERR???!!', 256, 256);

  const santaErrorSeal = new THREE.CanvasTexture(seCanvas);
  santaErrorSeal.colorSpace = THREE.SRGBColorSpace;
  santaErrorSeal.anisotropy = maxAnisotropy;

  // Crimson-burgundy woven Santa/Krampus coat fabric texture
  const scCanvas = document.createElement('canvas');
  scCanvas.width = 256;
  scCanvas.height = 256;
  const scCtx = scCanvas.getContext('2d')!;
  scCtx.fillStyle = '#881337';
  scCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 8) {
      const shade = ((x + y) % 16 === 0) ? 'rgba(244, 63, 94, 0.2)' : 'rgba(40, 6, 18, 0.28)';
      scCtx.fillStyle = shade;
      scCtx.fillRect(x, y, 6, 2);
    }
  }
  scCtx.fillStyle = 'rgba(250, 204, 21, 0.22)';
  scCtx.fillRect(0, 242, 256, 6);
  const santaErrorCoatTex = new THREE.CanvasTexture(scCanvas);
  santaErrorCoatTex.colorSpace = THREE.SRGBColorSpace;
  santaErrorCoatTex.wrapS = THREE.RepeatWrapping;
  santaErrorCoatTex.wrapT = THREE.RepeatWrapping;
  santaErrorCoatTex.anisotropy = maxAnisotropy;

  // Blazing Error???!! CRT Screen with glowing fiery crimson-gold eye & RGB scan glitches
  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 256;
  scrCanvas.height = 256;
  const scrCtx = scrCanvas.getContext('2d')!;
  scrCtx.fillStyle = '#090208';
  scrCtx.fillRect(0, 0, 256, 256);

  const eyeHalo = scrCtx.createRadialGradient(128, 128, 10, 128, 128, 118);
  eyeHalo.addColorStop(0, '#fef08a');
  eyeHalo.addColorStop(0.28, '#ff2a55');
  eyeHalo.addColorStop(0.65, '#991b1b');
  eyeHalo.addColorStop(1, 'rgba(9, 2, 8, 0)');
  scrCtx.fillStyle = eyeHalo;
  scrCtx.beginPath();
  scrCtx.arc(128, 128, 118, 0, Math.PI * 2);
  scrCtx.fill();

  // Concentric glowing eye rings + vertical slit pupil
  scrCtx.strokeStyle = '#fde047';
  scrCtx.lineWidth = 6;
  scrCtx.beginPath();
  scrCtx.arc(128, 128, 66, 0, Math.PI * 2);
  scrCtx.stroke();

  scrCtx.strokeStyle = '#ff2a55';
  scrCtx.lineWidth = 8;
  scrCtx.beginPath();
  scrCtx.arc(128, 128, 92, 0, Math.PI * 2);
  scrCtx.stroke();

  scrCtx.fillStyle = '#050105';
  scrCtx.beginPath();
  scrCtx.ellipse(128, 128, 14, 48, 0, 0, Math.PI * 2);
  scrCtx.fill();

  // Glitch chromatic bars & CRT scanlines
  for (let y = 0; y < 256; y += 6) {
    scrCtx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    scrCtx.fillRect(0, y, 256, 2);
  }
  scrCtx.fillStyle = 'rgba(34, 211, 238, 0.72)';
  scrCtx.fillRect(14, 44, 58, 7);
  scrCtx.fillRect(174, 198, 66, 6);
  scrCtx.fillStyle = 'rgba(255, 42, 85, 0.85)';
  scrCtx.fillRect(168, 36, 68, 8);
  scrCtx.fillRect(18, 206, 52, 7);

  const santaErrorScreenTex = new THREE.CanvasTexture(scrCanvas);
  santaErrorScreenTex.colorSpace = THREE.SRGBColorSpace;
  santaErrorScreenTex.anisotropy = maxAnisotropy;

  // 8. Cosmic Halo Mandala for Sở Tân (Super Divine)
  const chCanvas = document.createElement('canvas');
  chCanvas.width = 512;
  chCanvas.height = 512;
  const chCtx = chCanvas.getContext('2d')!;
  chCtx.clearRect(0, 0, 512, 512);
  const chGrad = chCtx.createRadialGradient(256, 256, 26, 256, 256, 252);
  chGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  chGrad.addColorStop(0.26, 'rgba(250, 204, 21, 0.72)');
  chGrad.addColorStop(0.56, 'rgba(245, 158, 11, 0.45)');
  chGrad.addColorStop(0.82, 'rgba(168, 85, 247, 0.32)');
  chGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  chCtx.fillStyle = chGrad;
  chCtx.beginPath();
  chCtx.arc(256, 256, 252, 0, Math.PI * 2);
  chCtx.fill();

  chCtx.strokeStyle = '#fde047';
  chCtx.lineWidth = 6;
  chCtx.beginPath();
  chCtx.arc(256, 256, 234, 0, Math.PI * 2);
  chCtx.stroke();

  chCtx.strokeStyle = '#c084fc';
  chCtx.lineWidth = 4;
  chCtx.beginPath();
  chCtx.arc(256, 256, 196, 0, Math.PI * 2);
  chCtx.stroke();

  // Four Sacred Pillars (Tứ Thánh) Cardinal Stars
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const px = 256 + Math.cos(a) * 214;
    const py = 256 + Math.sin(a) * 214;
    const pillarCols = ['#38bdf8', '#f8fafc', '#fb7185', '#4ade80'];
    chCtx.fillStyle = pillarCols[i];
    chCtx.beginPath();
    chCtx.arc(px, py, 16, 0, Math.PI * 2);
    chCtx.fill();
    chCtx.strokeStyle = '#fde047';
    chCtx.lineWidth = 3;
    chCtx.stroke();
  }

  for (let i = 0; i < 16; i++) {
    chCtx.save();
    chCtx.translate(256, 256);
    chCtx.rotate((i / 16) * Math.PI * 2);
    chCtx.strokeStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(192, 132, 252, 0.65)';
    chCtx.lineWidth = 3;
    chCtx.beginPath();
    chCtx.moveTo(0, -148);
    chCtx.lineTo(0, -190);
    chCtx.stroke();
    chCtx.restore();
  }

  const cosmicHalo = new THREE.CanvasTexture(chCanvas);
  cosmicHalo.colorSpace = THREE.SRGBColorSpace;
  cosmicHalo.anisotropy = maxAnisotropy;

  // 9. Black tee with bold orange "釣" character for Sở Tân chest
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 256;
  stCanvas.height = 256;
  const stCtx = stCanvas.getContext('2d')!;
  stCtx.fillStyle = '#18181b';
  stCtx.fillRect(0, 0, 256, 256);
  stCtx.fillStyle = '#fb923c';
  stCtx.strokeStyle = '#fde047';
  stCtx.lineWidth = 4;
  stCtx.font = 'bold 148px sans-serif';
  stCtx.textAlign = 'center';
  stCtx.textBaseline = 'middle';
  stCtx.fillText('釣', 128, 134);
  stCtx.strokeText('釣', 128, 134);
  const soTanShirt = new THREE.CanvasTexture(stCanvas);
  soTanShirt.colorSpace = THREE.SRGBColorSpace;
  soTanShirt.anisotropy = maxAnisotropy;

  // 10. Cửu Ngũ Chí Tôn Imperial 9-Dragon & Tứ Thánh Seal
  const cnCanvas = document.createElement('canvas');
  cnCanvas.width = 512;
  cnCanvas.height = 512;
  const cnCtx = cnCanvas.getContext('2d')!;
  const cnGrad = cnCtx.createRadialGradient(256, 256, 24, 256, 256, 252);
  cnGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  cnGrad.addColorStop(0.24, 'rgba(253, 224, 71, 0.85)');
  cnGrad.addColorStop(0.54, 'rgba(245, 158, 11, 0.45)');
  cnGrad.addColorStop(0.84, 'rgba(56, 189, 248, 0.25)');
  cnGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cnCtx.fillStyle = cnGrad;
  cnCtx.beginPath();
  cnCtx.arc(256, 256, 252, 0, Math.PI * 2);
  cnCtx.fill();

  for (let r = 0; r < 9; r++) {
    cnCtx.strokeStyle = r % 2 === 0 ? 'rgba(253, 224, 71, 0.9)' : 'rgba(251, 146, 60, 0.72)';
    cnCtx.lineWidth = r === 8 ? 6 : 2.5;
    cnCtx.beginPath();
    cnCtx.arc(256, 256, 74 + r * 20, 0, Math.PI * 2);
    cnCtx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    cnCtx.save();
    cnCtx.translate(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204);
    cnCtx.rotate(a + Math.PI / 2);
    cnCtx.fillStyle = '#fef08a';
    cnCtx.beginPath();
    cnCtx.moveTo(0, -16);
    cnCtx.lineTo(11, 10);
    cnCtx.lineTo(-11, 10);
    cnCtx.closePath();
    cnCtx.fill();
    cnCtx.restore();
  }
  cnCtx.fillStyle = 'rgba(255, 251, 235, 0.95)';
  cnCtx.font = 'bold 54px sans-serif';
  cnCtx.textAlign = 'center';
  cnCtx.textBaseline = 'middle';
  cnCtx.fillText('九五至尊', 256, 258);

  const cuuNguSeal = new THREE.CanvasTexture(cnCanvas);
  cuuNguSeal.colorSpace = THREE.SRGBColorSpace;
  cuuNguSeal.anisotropy = maxAnisotropy;

  // 11. Bạch Long Đoạn Hải Ấn (White Dragon Ocean-Cleaving Seal) for Long Điếu Thiên
  const wdCanvas = document.createElement('canvas');
  wdCanvas.width = 512;
  wdCanvas.height = 512;
  const wdCtx = wdCanvas.getContext('2d')!;
  const wdGrad = wdCtx.createRadialGradient(256, 256, 18, 256, 256, 252);
  wdGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  wdGrad.addColorStop(0.24, 'rgba(186, 230, 253, 0.84)');
  wdGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.44)');
  wdGrad.addColorStop(0.84, 'rgba(253, 224, 71, 0.18)');
  wdGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  wdCtx.fillStyle = wdGrad;
  wdCtx.beginPath();
  wdCtx.arc(256, 256, 252, 0, Math.PI * 2);
  wdCtx.fill();

  // Concentric tidal rings
  const wdRadii = [82, 118, 156, 198, 232];
  for (let i = 0; i < wdRadii.length; i++) {
    wdCtx.strokeStyle =
      i === 4
        ? 'rgba(253, 224, 71, 0.85)'
        : i % 2 === 0
          ? 'rgba(248, 250, 252, 0.92)'
          : 'rgba(56, 189, 248, 0.82)';
    wdCtx.lineWidth = i === 3 ? 5 : 3;
    wdCtx.beginPath();
    wdCtx.arc(256, 256, wdRadii[i], 0, Math.PI * 2);
    wdCtx.stroke();
  }

  // Swirl ocean-dragon crests around the ring
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    wdCtx.save();
    wdCtx.translate(256, 256);
    wdCtx.rotate(a);
    wdCtx.strokeStyle = i % 3 === 0 ? '#fde047' : '#e0f2fe';
    wdCtx.lineWidth = 3.5;
    wdCtx.beginPath();
    wdCtx.arc(176, 0, 22, -Math.PI * 0.65, Math.PI * 0.65);
    wdCtx.stroke();
    wdCtx.beginPath();
    wdCtx.moveTo(0, -198);
    wdCtx.lineTo(10, -230);
    wdCtx.lineTo(-10, -230);
    wdCtx.closePath();
    wdCtx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#38bdf8';
    wdCtx.fill();
    wdCtx.restore();
  }

  // Ocean cleavage bisector wave across center
  wdCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  wdCtx.lineWidth = 5;
  wdCtx.beginPath();
  wdCtx.arc(256, 186, 70, 0.15 * Math.PI, 0.85 * Math.PI);
  wdCtx.stroke();
  wdCtx.beginPath();
  wdCtx.arc(256, 326, 70, 1.15 * Math.PI, 1.85 * Math.PI);
  wdCtx.stroke();

  wdCtx.fillStyle = 'rgba(12, 74, 110, 0.9)';
  wdCtx.font = 'bold 44px sans-serif';
  wdCtx.textAlign = 'center';
  wdCtx.textBaseline = 'middle';
  wdCtx.fillText('白龍斷海', 256, 258);

  const whiteDragonSeaSeal = new THREE.CanvasTexture(wdCanvas);
  whiteDragonSeaSeal.colorSpace = THREE.SRGBColorSpace;
  whiteDragonSeaSeal.anisotropy = maxAnisotropy;

  // 12. Illuminated Midnight City Skyline Facades for Upgraded Lobby Perimeter Towers
  const buildCityFacadeTex = (accentHex: string, warmBias: boolean): THREE.CanvasTexture => {
    const cfCanvas = document.createElement('canvas');
    cfCanvas.width = 256;
    cfCanvas.height = 512;
    const cfCtx = cfCanvas.getContext('2d')!;
    const cfGrad = cfCtx.createLinearGradient(0, 0, 0, 512);
    cfGrad.addColorStop(0, '#1e293b');
    cfGrad.addColorStop(0.45, '#0f172a');
    cfGrad.addColorStop(1, '#060a14');
    cfCtx.fillStyle = cfGrad;
    cfCtx.fillRect(0, 0, 256, 512);

    // Architectural structural mullions & horizontal floor bands
    cfCtx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    cfCtx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 32) {
      cfCtx.beginPath();
      cfCtx.moveTo(x, 0);
      cfCtx.lineTo(x, 512);
      cfCtx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      cfCtx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      cfCtx.fillRect(0, y, 256, 3);
    }

    const winPalette = warmBias
      ? ['#fde68a', '#fbbf24', '#f8fafc', '#fed7aa', '#7dd3fc']
      : ['#7dd3fc', '#38bdf8', '#fde68a', '#f8fafc', '#a78bfa'];
    for (let row = 1; row < 31; row++) {
      const bandLit = row % 8 === 0;
      for (let col = 0; col < 8; col++) {
        const hash = ((row * 41 + col * 19 + (warmBias ? 7 : 0)) * 2654435761) >>> 0;
        const lit = bandLit || hash % 10 < 6;
        if (lit) {
          cfCtx.fillStyle = winPalette[hash % winPalette.length];
          cfCtx.globalAlpha = bandLit ? 0.85 : 0.65 + (hash % 4) * 0.08;
          cfCtx.fillRect(col * 32 + 5, row * 16 + 4, 22, 9);
        } else {
          cfCtx.fillStyle = '#172033';
          cfCtx.globalAlpha = 0.6;
          cfCtx.fillRect(col * 32 + 5, row * 16 + 4, 22, 9);
        }
      }
    }
    cfCtx.globalAlpha = 1;
    cfCtx.fillStyle = accentHex;
    cfCtx.fillRect(0, 4, 256, 7);
    cfCtx.fillStyle = 'rgba(255,255,255,0.4)';
    cfCtx.fillRect(0, 14, 256, 2);

    const tex = new THREE.CanvasTexture(cfCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const cityFacade = buildCityFacadeTex('#38bdf8', false);
  const cityFacadeAlt = buildCityFacadeTex('#f59e0b', true);

  // 13. Upgraded Tactical Obsidian-Marble Lobby Plaza Mosaic Texture
  const lpCanvas = document.createElement('canvas');
  lpCanvas.width = 512;
  lpCanvas.height = 512;
  const lpCtx = lpCanvas.getContext('2d')!;
  lpCtx.fillStyle = '#141e33';
  lpCtx.fillRect(0, 0, 512, 512);

  // Subtle brushed stone grain
  for (let i = 0; i < 4500; i++) {
    const x = (i * 73) % 512;
    const y = ((i * 199) % 512);
    lpCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(2,6,23,0.08)';
    lpCtx.fillRect(x, y, 3, 2);
  }

  // Alternating chamfered stone pavers (128x128 blocks)
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const px = gx * 128;
      const py = gy * 128;
      const checker = (gx + gy) % 2 === 0;
      lpCtx.fillStyle = checker ? 'rgba(30, 41, 59, 0.72)' : 'rgba(15, 23, 42, 0.72)';
      lpCtx.fillRect(px + 4, py + 4, 120, 120);

      lpCtx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      lpCtx.lineWidth = 2;
      lpCtx.strokeRect(px + 6, py + 6, 116, 116);

      // Corner brass/cyan micro rivets
      lpCtx.fillStyle = checker ? 'rgba(245, 158, 11, 0.35)' : 'rgba(56, 189, 248, 0.35)';
      lpCtx.fillRect(px + 12, py + 12, 5, 5);
      lpCtx.fillRect(px + 111, py + 12, 5, 5);
      lpCtx.fillRect(px + 12, py + 111, 5, 5);
      lpCtx.fillRect(px + 111, py + 111, 5, 5);
    }
  }

  // Crisp gold/slate grout seams
  lpCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  lpCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    lpCtx.beginPath();
    lpCtx.moveTo(i, 0);
    lpCtx.lineTo(i, 512);
    lpCtx.stroke();
    lpCtx.beginPath();
    lpCtx.moveTo(0, i);
    lpCtx.lineTo(512, i);
    lpCtx.stroke();
  }

  const lobbyPlazaTile = new THREE.CanvasTexture(lpCanvas);
  lobbyPlazaTile.colorSpace = THREE.SRGBColorSpace;
  lobbyPlazaTile.wrapS = THREE.RepeatWrapping;
  lobbyPlazaTile.wrapT = THREE.RepeatWrapping;
  lobbyPlazaTile.repeat.set(16, 16);
  lobbyPlazaTile.anisotropy = maxAnisotropy;

  // 14. Central Alliance Command Compass-Rose Floor Emblem Texture
  const ceCanvas = document.createElement('canvas');
  ceCanvas.width = 512;
  ceCanvas.height = 512;
  const ceCtx = ceCanvas.getContext('2d')!;
  ceCtx.clearRect(0, 0, 512, 512);

  const ceGlow = ceCtx.createRadialGradient(256, 256, 40, 256, 256, 250);
  ceGlow.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
  ceGlow.addColorStop(0.55, 'rgba(245, 158, 11, 0.16)');
  ceGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ceCtx.fillStyle = ceGlow;
  ceCtx.beginPath();
  ceCtx.arc(256, 256, 250, 0, Math.PI * 2);
  ceCtx.fill();

  // Concentric calibration rings
  ceCtx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ceCtx.lineWidth = 5;
  ceCtx.beginPath();
  ceCtx.arc(256, 256, 232, 0, Math.PI * 2);
  ceCtx.stroke();

  ceCtx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
  ceCtx.lineWidth = 3;
  ceCtx.setLineDash([18, 10]);
  ceCtx.beginPath();
  ceCtx.arc(256, 256, 206, 0, Math.PI * 2);
  ceCtx.stroke();
  ceCtx.setLineDash([]);

  // 32 radial compass ticks
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    ceCtx.save();
    ceCtx.translate(256, 256);
    ceCtx.rotate(a);
    ceCtx.fillStyle = i % 4 === 0 ? '#facc15' : 'rgba(125, 211, 252, 0.65)';
    ceCtx.fillRect(i % 4 === 0 ? 172 : 186, -2, i % 4 === 0 ? 28 : 14, 4);
    ceCtx.restore();
  }

  // 4 Primary Cardinal Spears + NE Christmas Star Pointer
  const pointers: Array<{ angle: number; color: string; len: number }> = [
    { angle: -Math.PI / 2, color: '#f59e0b', len: 162 }, // North Gacha
    { angle: 0, color: '#22c55e', len: 162 }, // East Online
    { angle: Math.PI / 2, color: '#f43f5e', len: 162 }, // South Battle
    { angle: Math.PI, color: '#38bdf8', len: 162 }, // West Armory
    { angle: -Math.PI / 4, color: '#e11d48', len: 148 }, // NE Nightmare Sanctuary
  ];
  for (const ptr of pointers) {
    ceCtx.save();
    ceCtx.translate(256, 256);
    ceCtx.rotate(ptr.angle);
    ceCtx.fillStyle = ptr.color;
    ceCtx.beginPath();
    ceCtx.moveTo(90, -10);
    ceCtx.lineTo(ptr.len, 0);
    ceCtx.lineTo(90, 10);
    ceCtx.closePath();
    ceCtx.fill();
    ceCtx.restore();
  }

  const lobbyCompassEmblem = new THREE.CanvasTexture(ceCanvas);
  lobbyCompassEmblem.colorSpace = THREE.SRGBColorSpace;
  lobbyCompassEmblem.anisotropy = maxAnisotropy;

  // 15. Nightmare Obsidian-Violet Plaza Tile Texture
  const npCanvas = document.createElement('canvas');
  npCanvas.width = 512;
  npCanvas.height = 512;
  const npCtx = npCanvas.getContext('2d')!;
  npCtx.fillStyle = '#090714';
  npCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 83) % 512;
    const y = (i * 197) % 512;
    npCtx.fillStyle = i % 3 === 0 ? 'rgba(139, 92, 246, 0.045)' : 'rgba(244, 63, 94, 0.025)';
    npCtx.fillRect(x, y, 3, 2);
  }
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const px = gx * 128;
      const py = gy * 128;
      const checker = (gx + gy) % 2 === 0;
      npCtx.fillStyle = checker ? 'rgba(24, 16, 44, 0.85)' : 'rgba(13, 10, 26, 0.85)';
      npCtx.fillRect(px + 4, py + 4, 120, 120);
      npCtx.strokeStyle = checker ? 'rgba(168, 85, 247, 0.24)' : 'rgba(225, 29, 72, 0.18)';
      npCtx.lineWidth = 2;
      npCtx.strokeRect(px + 8, py + 8, 112, 112);
      npCtx.fillStyle = checker ? 'rgba(192, 132, 252, 0.45)' : 'rgba(244, 63, 94, 0.42)';
      npCtx.fillRect(px + 12, py + 12, 5, 5);
      npCtx.fillRect(px + 111, py + 12, 5, 5);
      npCtx.fillRect(px + 12, py + 111, 5, 5);
      npCtx.fillRect(px + 111, py + 111, 5, 5);
    }
  }
  npCtx.strokeStyle = 'rgba(107, 33, 168, 0.35)';
  npCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    npCtx.beginPath();
    npCtx.moveTo(i, 0);
    npCtx.lineTo(i, 512);
    npCtx.stroke();
    npCtx.beginPath();
    npCtx.moveTo(0, i);
    npCtx.lineTo(512, i);
    npCtx.stroke();
  }
  const lobbyNightmareTile = new THREE.CanvasTexture(npCanvas);
  lobbyNightmareTile.colorSpace = THREE.SRGBColorSpace;
  lobbyNightmareTile.wrapS = THREE.RepeatWrapping;
  lobbyNightmareTile.wrapT = THREE.RepeatWrapping;
  lobbyNightmareTile.repeat.set(14, 14);
  lobbyNightmareTile.anisotropy = maxAnisotropy;

  // 16. Nightmare Eclipse Mandala Floor Seal
  const nmCanvas = document.createElement('canvas');
  nmCanvas.width = 512;
  nmCanvas.height = 512;
  const nmCtx = nmCanvas.getContext('2d')!;
  nmCtx.clearRect(0, 0, 512, 512);

  const nmGlow = nmCtx.createRadialGradient(256, 256, 18, 256, 256, 252);
  nmGlow.addColorStop(0, 'rgba(244, 63, 94, 0.92)');
  nmGlow.addColorStop(0.28, 'rgba(139, 92, 246, 0.65)');
  nmGlow.addColorStop(0.62, 'rgba(88, 28, 135, 0.42)');
  nmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  nmCtx.fillStyle = nmGlow;
  nmCtx.beginPath();
  nmCtx.arc(256, 256, 252, 0, Math.PI * 2);
  nmCtx.fill();

  nmCtx.strokeStyle = '#f43f5e';
  nmCtx.lineWidth = 6;
  nmCtx.beginPath();
  nmCtx.arc(256, 256, 232, 0, Math.PI * 2);
  nmCtx.stroke();

  nmCtx.strokeStyle = '#c084fc';
  nmCtx.lineWidth = 4;
  nmCtx.setLineDash([22, 10]);
  nmCtx.beginPath();
  nmCtx.arc(256, 256, 198, 0, Math.PI * 2);
  nmCtx.stroke();
  nmCtx.setLineDash([]);

  // 8-point cursed eclipse star
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    nmCtx.save();
    nmCtx.translate(256, 256);
    nmCtx.rotate(a);
    nmCtx.strokeStyle = i % 2 === 0 ? '#fb7185' : '#a855f7';
    nmCtx.lineWidth = 4;
    nmCtx.beginPath();
    nmCtx.moveTo(0, -196);
    nmCtx.lineTo(36, -92);
    nmCtx.lineTo(-36, -92);
    nmCtx.closePath();
    nmCtx.fillStyle = i % 2 === 0 ? 'rgba(225, 29, 72, 0.34)' : 'rgba(126, 34, 206, 0.36)';
    nmCtx.fill();
    nmCtx.stroke();
    nmCtx.restore();
  }

  // Dark eclipse core with crimson corona
  nmCtx.fillStyle = '#090410';
  nmCtx.beginPath();
  nmCtx.arc(256, 256, 66, 0, Math.PI * 2);
  nmCtx.fill();
  nmCtx.strokeStyle = '#ff2a55';
  nmCtx.lineWidth = 6;
  nmCtx.stroke();

  nmCtx.strokeStyle = '#e879f9';
  nmCtx.lineWidth = 3;
  nmCtx.beginPath();
  nmCtx.arc(256, 256, 128, 0, Math.PI * 2);
  nmCtx.stroke();

  const nightmareSeal = new THREE.CanvasTexture(nmCanvas);
  nightmareSeal.colorSpace = THREE.SRGBColorSpace;
  nightmareSeal.anisotropy = maxAnisotropy;

  return {
    groundTile,
    roadAsphalt,
    metalPlate,
    contactShadow,
    taiChiSeal,
    divineMandala,
    cosmicHalo,
    cuuNguSeal,
    whiteDragonSeaSeal,
    titanFanSeal,
    glitchConverterSeal,
    santaErrorSeal,
    santaErrorCoatTex,
    santaErrorScreenTex,
    cityFacade,
    cityFacadeAlt,
    lobbyPlazaTile,
    lobbyNightmareTile,
    lobbyCompassEmblem,
    nightmareSeal,
    soTanShirt,
    soHienVienPortrait,
    truongSinhPortrait,
    longDieuThienPortrait,
    soTanPortrait,
    titanFanPortrait,
    dispose: () => {
      groundTile.dispose();
      roadAsphalt.dispose();
      metalPlate.dispose();
      contactShadow.dispose();
      taiChiSeal.dispose();
      divineMandala.dispose();
      cosmicHalo.dispose();
      cuuNguSeal.dispose();
      whiteDragonSeaSeal.dispose();
      titanFanSeal.dispose();
      glitchConverterSeal.dispose();
      santaErrorSeal.dispose();
      santaErrorCoatTex.dispose();
      santaErrorScreenTex.dispose();
      cityFacade.dispose();
      cityFacadeAlt.dispose();
      lobbyPlazaTile.dispose();
      lobbyNightmareTile.dispose();
      lobbyCompassEmblem.dispose();
      nightmareSeal.dispose();
      soTanShirt.dispose();
      soHienVienPortrait.dispose();
      truongSinhPortrait.dispose();
      longDieuThienPortrait.dispose();
      soTanPortrait.dispose();
      titanFanPortrait.dispose();
    },
  };
}

import * as THREE from 'three';

export interface TextureBundle {
  snowMap: THREE.CanvasTexture;
  snowBump: THREE.CanvasTexture;
  iceMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodDarkMap: THREE.CanvasTexture;
  featherMap: THREE.CanvasTexture;
  knitBlueMap: THREE.CanvasTexture;
  knitPinkMap: THREE.CanvasTexture;
  knitGenericMap: (hex: string, accent?: string) => THREE.CanvasTexture;
  particleSoft: THREE.CanvasTexture;
  particleHeart: THREE.CanvasTexture;
  particleSnow: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  disposeAll: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureRepeat(tex: THREE.CanvasTexture, rx: number, ry: number): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextures(): TextureBundle {
  const created: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    created.push(t);
    return t;
  };

  // Snow diffuse with gentle blue-white drifts & sparkle flecks
  const [snowC, sCtx] = makeCanvas(256);
  const grad = sCtx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#eef5ff');
  grad.addColorStop(0.5, '#f7faff');
  grad.addColorStop(1, '#e1ecfb');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = Math.random() * 4 + 1;
    sCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(182,208,240,0.14)';
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();
  }
  for (let i = 0; i < 200; i++) {
    sCtx.fillStyle = 'rgba(255,255,255,0.9)';
    sCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const snowMap = track(configureRepeat(new THREE.CanvasTexture(snowC), 6, 6));

  // Snow bump
  const [sbC, sbCtx] = makeCanvas(256);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = Math.random() * 14 + 4;
    const g = sbCtx.createRadialGradient(x, y, 0, x, y, r);
    const v = 140 + Math.floor(Math.random() * 60);
    g.addColorStop(0, `rgba(${v},${v},${v},0.35)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    sbCtx.fillStyle = g;
    sbCtx.beginPath();
    sbCtx.arc(x, y, r, 0, Math.PI * 2);
    sbCtx.fill();
  }
  const snowBump = track(new THREE.CanvasTexture(sbC));
  snowBump.wrapS = THREE.RepeatWrapping;
  snowBump.wrapT = THREE.RepeatWrapping;
  snowBump.repeat.set(6, 6);

  // Crystalline Ice
  const [iceC, iCtx] = makeCanvas(256);
  const ig = iCtx.createLinearGradient(0, 0, 256, 256);
  ig.addColorStop(0, '#9ae1ff');
  ig.addColorStop(0.5, '#c5f0ff');
  ig.addColorStop(1, '#79c6f0');
  iCtx.fillStyle = ig;
  iCtx.fillRect(0, 0, 256, 256);
  iCtx.strokeStyle = 'rgba(255,255,255,0.45)';
  iCtx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    iCtx.beginPath();
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    iCtx.moveTo(sx, sy);
    iCtx.lineTo(sx + (Math.random() - 0.5) * 90, sy + (Math.random() - 0.5) * 90);
    iCtx.stroke();
  }
  for (let i = 0; i < 80; i++) {
    iCtx.fillStyle = 'rgba(255,255,255,0.22)';
    iCtx.beginPath();
    iCtx.arc(Math.random() * 256, Math.random() * 256, Math.random() * 8 + 2, 0, Math.PI * 2);
    iCtx.fill();
  }
  const iceMap = track(configureRepeat(new THREE.CanvasTexture(iceC), 2, 2));

  // Warm Wood Planks
  const makeWood = (base: string, dark: string) => {
    const [wc, wCtx] = makeCanvas(256);
    wCtx.fillStyle = base;
    wCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      wCtx.fillStyle = (y / 32) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
      wCtx.fillRect(0, y, 256, 31);
      wCtx.strokeStyle = dark;
      wCtx.lineWidth = 2;
      wCtx.beginPath();
      wCtx.moveTo(0, y);
      wCtx.lineTo(256, y);
      wCtx.stroke();
      for (let g = 0; g < 12; g++) {
        wCtx.strokeStyle = 'rgba(40,20,8,0.12)';
        wCtx.lineWidth = 1;
        wCtx.beginPath();
        const gy = y + Math.random() * 30;
        wCtx.moveTo(0, gy);
        wCtx.bezierCurveTo(80, gy + (Math.random() - 0.5) * 6, 170, gy + (Math.random() - 0.5) * 6, 256, gy);
        wCtx.stroke();
      }
    }
    return track(configureRepeat(new THREE.CanvasTexture(wc), 2, 2));
  };
  const woodMap = makeWood('#9c6b45', '#5a3a21');
  const woodDarkMap = makeWood('#63412b', '#3a2314');

  // Soft Feather Micro Texture
  const [fc, fCtx] = makeCanvas(128);
  fCtx.fillStyle = '#ffffff';
  fCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 12) {
      const ox = (y / 8) % 2 === 0 ? 0 : 6;
      fCtx.strokeStyle = 'rgba(180,195,215,0.22)';
      fCtx.lineWidth = 1.2;
      fCtx.beginPath();
      fCtx.arc(x + ox, y, 6, 0, Math.PI);
      fCtx.stroke();
    }
  }
  const featherMap = track(configureRepeat(new THREE.CanvasTexture(fc), 2, 2));

  // Knit scarf generator
  const knitGenericMap = (hex: string, accent = '#ffffff') => {
    const [kc, kCtx] = makeCanvas(128);
    kCtx.fillStyle = hex;
    kCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        kCtx.strokeStyle = 'rgba(0,0,0,0.14)';
        kCtx.lineWidth = 1.5;
        kCtx.beginPath();
        kCtx.moveTo(x + 1, y);
        kCtx.lineTo(x + 4, y + 6);
        kCtx.lineTo(x + 7, y);
        kCtx.stroke();
        kCtx.strokeStyle = 'rgba(255,255,255,0.16)';
        kCtx.beginPath();
        kCtx.moveTo(x + 2, y);
        kCtx.lineTo(x + 4, y + 4);
        kCtx.stroke();
      }
    }
    // Delicate accent stitch band
    kCtx.fillStyle = accent;
    kCtx.globalAlpha = 0.72;
    kCtx.fillRect(0, 56, 128, 6);
    kCtx.fillRect(0, 68, 128, 4);
    kCtx.globalAlpha = 1;
    return track(configureRepeat(new THREE.CanvasTexture(kc), 1, 2));
  };
  const knitBlueMap = knitGenericMap('#4a90d9', '#e8f4ff');
  const knitPinkMap = knitGenericMap('#f07ba5', '#ffe8f2');

  // Stone texture
  const [stc, stCtx] = makeCanvas(256);
  stCtx.fillStyle = '#7b8799';
  stCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const shade = 95 + Math.floor(Math.random() * 55);
    stCtx.fillStyle = `rgba(${shade},${shade + 8},${shade + 20},0.32)`;
    stCtx.beginPath();
    stCtx.arc(Math.random() * 256, Math.random() * 256, Math.random() * 10 + 3, 0, Math.PI * 2);
    stCtx.fill();
  }
  const stoneMap = track(configureRepeat(new THREE.CanvasTexture(stc), 2, 2));

  // Soft particle glow
  const [pc, pCtx] = makeCanvas(64);
  const pg = pCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  pg.addColorStop(0, 'rgba(255,255,255,1)');
  pg.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  pg.addColorStop(1, 'rgba(255,255,255,0)');
  pCtx.fillStyle = pg;
  pCtx.fillRect(0, 0, 64, 64);
  const particleSoft = track(new THREE.CanvasTexture(pc));

  // Snowflake particle
  const [sfc, sfCtx] = makeCanvas(64);
  sfCtx.translate(32, 32);
  sfCtx.strokeStyle = 'rgba(255,255,255,0.95)';
  sfCtx.lineWidth = 2.6;
  sfCtx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    sfCtx.beginPath();
    sfCtx.moveTo(0, 0);
    sfCtx.lineTo(0, -22);
    sfCtx.moveTo(0, -12);
    sfCtx.lineTo(-6, -17);
    sfCtx.moveTo(0, -12);
    sfCtx.lineTo(6, -17);
    sfCtx.stroke();
    sfCtx.rotate(Math.PI / 3);
  }
  const particleSnow = track(new THREE.CanvasTexture(sfc));

  // Heart particle
  const [hc, hCtx] = makeCanvas(64);
  hCtx.fillStyle = '#ff7eb3';
  hCtx.beginPath();
  hCtx.moveTo(32, 52);
  hCtx.bezierCurveTo(6, 36, 8, 12, 24, 14);
  hCtx.bezierCurveTo(29, 15, 32, 20, 32, 22);
  hCtx.bezierCurveTo(32, 20, 35, 15, 40, 14);
  hCtx.bezierCurveTo(56, 12, 58, 36, 32, 52);
  hCtx.fill();
  hCtx.fillStyle = 'rgba(255,255,255,0.5)';
  hCtx.beginPath();
  hCtx.arc(22, 24, 4, 0, Math.PI * 2);
  hCtx.fill();
  const particleHeart = track(new THREE.CanvasTexture(hc));

  return {
    snowMap,
    snowBump,
    iceMap,
    woodMap,
    woodDarkMap,
    featherMap,
    knitBlueMap,
    knitPinkMap,
    knitGenericMap,
    particleSoft,
    particleHeart,
    particleSnow,
    stoneMap,
    disposeAll: () => {
      created.forEach((t) => t.dispose());
    },
  };
}

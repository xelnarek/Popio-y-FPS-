import * as THREE from 'three';

export interface ProceduralTextures {
  basaltMap: THREE.CanvasTexture;
  basaltBump: THREE.CanvasTexture;
  basaltRoughness: THREE.CanvasTexture;
  basaltEmissive: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  bannerMap: THREE.CanvasTexture;
  ironRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  floorSigilMap: THREE.CanvasTexture;
  scorchMap: THREE.CanvasTexture;
  bloodSplatMap: THREE.CanvasTexture;
  impactMarkMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Cracked basalt arena floor (albedo + bump + roughness puddles + ash/ember fissures)
  const floorSize = 512;
  const fAlbedo = document.createElement('canvas');
  const fBump = document.createElement('canvas');
  const fRough = document.createElement('canvas');
  const fEmissive = document.createElement('canvas');
  fAlbedo.width = fBump.width = fRough.width = fEmissive.width = floorSize;
  fAlbedo.height = fBump.height = fRough.height = fEmissive.height = floorSize;

  const ctxA = fAlbedo.getContext('2d')!;
  const ctxB = fBump.getContext('2d')!;
  const ctxR = fRough.getContext('2d')!;
  const ctxE = fEmissive.getContext('2d')!;

  const rng = makeSeededRng(1337);

  ctxA.fillStyle = '#201b24';
  ctxA.fillRect(0, 0, floorSize, floorSize);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, floorSize, floorSize);
  ctxR.fillStyle = '#b8b8b8';
  ctxR.fillRect(0, 0, floorSize, floorSize);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, floorSize, floorSize);

  // Subtle gothic stone slab seams (staggered radial/flagstone feel)
  for (let row = 0; row < 8; row++) {
    const y = (row * floorSize) / 8;
    const h = floorSize / 8;
    const offset = (row % 2) * (floorSize / 16);
    for (let col = -1; col < 5; col++) {
      const x = col * (floorSize / 4) + offset;
      const w = floorSize / 4;
      const shade = 28 + Math.floor(rng() * 18);
      const warm = Math.floor(rng() * 6);
      ctxA.fillStyle = `rgb(${shade + warm}, ${shade - 2}, ${shade + 4})`;
      ctxA.fillRect(x + 2, y + 2, w - 4, h - 4);

      const bShade = 128 + Math.floor(rng() * 48);
      ctxB.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
      ctxB.fillRect(x + 3, y + 3, w - 6, h - 6);

      const rShade = 148 + Math.floor(rng() * 65);
      ctxR.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
      ctxR.fillRect(x + 2, y + 2, w - 4, h - 4);

      // Grout crevice shadow
      ctxB.strokeStyle = '#202020';
      ctxB.lineWidth = 4;
      ctxB.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  // Organic mineral speckles & ash dust
  for (let i = 0; i < 4200; i++) {
    const px = rng() * floorSize;
    const py = rng() * floorSize;
    const rad = 0.8 + rng() * 3.2;
    const v = rng();
    ctxA.fillStyle = v > 0.55 ? 'rgba(92,80,74,0.12)' : 'rgba(10,6,14,0.18)';
    ctxA.beginPath();
    ctxA.arc(px, py, rad, 0, Math.PI * 2);
    ctxA.fill();
  }

  // Glossy blood/water puddles (low roughness clearcoat look)
  for (let i = 0; i < 9; i++) {
    const px = rng() * floorSize;
    const py = rng() * floorSize;
    const rx = 26 + rng() * 44;
    const ry = 20 + rng() * 36;
    const gradR = ctxR.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    gradR.addColorStop(0, 'rgba(26,26,26,0.92)');
    gradR.addColorStop(0.65, 'rgba(55,55,55,0.65)');
    gradR.addColorStop(1, 'rgba(180,180,180,0)');
    ctxR.fillStyle = gradR;
    ctxR.beginPath();
    ctxR.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctxR.fill();

    const gradA = ctxA.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    gradA.addColorStop(0, i % 2 === 0 ? 'rgba(72,14,18,0.52)' : 'rgba(18,12,26,0.55)');
    gradA.addColorStop(1, 'rgba(0,0,0,0)');
    ctxA.fillStyle = gradA;
    ctxA.beginPath();
    ctxA.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctxA.fill();
  }

  // Glowing ember/void cracks
  for (let i = 0; i < 12; i++) {
    let cx = rng() * floorSize;
    let cy = rng() * floorSize;
    const isVoid = i % 3 === 0;
    ctxE.strokeStyle = isVoid ? 'rgba(156,92,230,0.45)' : 'rgba(224,96,42,0.52)';
    ctxE.lineWidth = 1.6 + rng() * 1.4;
    ctxB.strokeStyle = '#0c0c0c';
    ctxB.lineWidth = 3;
    ctxE.beginPath();
    ctxB.beginPath();
    ctxE.moveTo(cx, cy);
    ctxB.moveTo(cx, cy);
    const segs = 5 + Math.floor(rng() * 5);
    for (let s = 0; s < segs; s++) {
      cx += (rng() - 0.5) * 44;
      cy += (rng() - 0.5) * 44;
      ctxE.lineTo(cx, cy);
      ctxB.lineTo(cx, cy);
    }
    ctxE.stroke();
    ctxB.stroke();
  }

  const basaltMap = new THREE.CanvasTexture(fAlbedo);
  basaltMap.colorSpace = THREE.SRGBColorSpace;
  basaltMap.wrapS = basaltMap.wrapT = THREE.RepeatWrapping;
  basaltMap.repeat.set(4, 4);
  basaltMap.anisotropy = aniso;

  const basaltBump = new THREE.CanvasTexture(fBump);
  basaltBump.wrapS = basaltBump.wrapT = THREE.RepeatWrapping;
  basaltBump.repeat.set(4, 4);
  basaltBump.anisotropy = aniso;

  const basaltRoughness = new THREE.CanvasTexture(fRough);
  basaltRoughness.wrapS = basaltRoughness.wrapT = THREE.RepeatWrapping;
  basaltRoughness.repeat.set(4, 4);
  basaltRoughness.anisotropy = aniso;

  const basaltEmissive = new THREE.CanvasTexture(fEmissive);
  basaltEmissive.colorSpace = THREE.SRGBColorSpace;
  basaltEmissive.wrapS = basaltEmissive.wrapT = THREE.RepeatWrapping;
  basaltEmissive.repeat.set(4, 4);
  basaltEmissive.anisotropy = aniso;

  // 2. Gothic carved masonry (pillars & arches)
  const sSize = 256;
  const sCanvas = document.createElement('canvas');
  const sBumpC = document.createElement('canvas');
  sCanvas.width = sBumpC.width = sSize;
  sCanvas.height = sBumpC.height = sSize;
  const cs = sCanvas.getContext('2d')!;
  const cb = sBumpC.getContext('2d')!;

  cs.fillStyle = '#2d2631';
  cs.fillRect(0, 0, sSize, sSize);
  cb.fillStyle = '#808080';
  cb.fillRect(0, 0, sSize, sSize);

  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const y = (r * sSize) / rows;
    const h = sSize / rows;
    const off = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      const x = c * 64 + off;
      const shade = 38 + Math.floor(rng() * 20);
      cs.fillStyle = `rgb(${shade + 4}, ${shade - 1}, ${shade + 7})`;
      cs.fillRect(x + 2, y + 2, 60, h - 4);
      const bv = 135 + Math.floor(rng() * 60);
      cb.fillStyle = `rgb(${bv},${bv},${bv})`;
      cb.fillRect(x + 2, y + 2, 60, h - 4);
    }
    // Slight grime wash near bottom
    cs.fillStyle = 'rgba(8,5,12,0.12)';
    cs.fillRect(0, y + h - 4, sSize, 4);
  }
  for (let i = 0; i < 1200; i++) {
    cs.fillStyle = rng() > 0.5 ? 'rgba(230,218,195,0.05)' : 'rgba(0,0,0,0.16)';
    cs.fillRect(rng() * sSize, rng() * sSize, 2 + rng() * 3, 2 + rng() * 3);
  }
  const stoneMap = new THREE.CanvasTexture(sCanvas);
  stoneMap.colorSpace = THREE.SRGBColorSpace;
  stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping;
  stoneMap.repeat.set(1, 3);
  stoneMap.anisotropy = aniso;

  const stoneBump = new THREE.CanvasTexture(sBumpC);
  stoneBump.wrapS = stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.repeat.set(1, 3);
  stoneBump.anisotropy = aniso;

  // 3. Crimson Gothic Banner with Star-Eye sigil
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128;
  bCanvas.height = 384;
  const ctxBan = bCanvas.getContext('2d')!;
  const gradBan = ctxBan.createLinearGradient(0, 0, 0, 384);
  gradBan.addColorStop(0, '#5a1314');
  gradBan.addColorStop(0.65, '#8c1f1a');
  gradBan.addColorStop(1, '#300a0d');
  ctxBan.fillStyle = gradBan;
  ctxBan.fillRect(0, 0, 128, 384);

  // Woven fabric stripes
  ctxBan.strokeStyle = 'rgba(230,218,195,0.12)';
  for (let y = 0; y < 384; y += 6) {
    ctxBan.beginPath();
    ctxBan.moveTo(0, y);
    ctxBan.lineTo(128, y);
    ctxBan.stroke();
  }
  // Gold-bone border trim
  ctxBan.strokeStyle = '#c8b08a';
  ctxBan.lineWidth = 6;
  ctxBan.strokeRect(10, 10, 108, 352);

  // Occult eclipse sigil
  ctxBan.save();
  ctxBan.translate(64, 155);
  ctxBan.strokeStyle = '#e6dac3';
  ctxBan.lineWidth = 3;
  ctxBan.beginPath();
  ctxBan.arc(0, 0, 28, 0, Math.PI * 2);
  ctxBan.stroke();
  // Star rays
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    ctxBan.beginPath();
    ctxBan.moveTo(Math.cos(ang) * 28, Math.sin(ang) * 28);
    ctxBan.lineTo(Math.cos(ang) * (a % 2 === 0 ? 48 : 38), Math.sin(ang) * (a % 2 === 0 ? 48 : 38));
    ctxBan.stroke();
  }
  // Inner eye slit
  ctxBan.fillStyle = '#0c060e';
  ctxBan.beginPath();
  ctxBan.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2);
  ctxBan.fill();
  ctxBan.fillStyle = '#e07a38';
  ctxBan.beginPath();
  ctxBan.arc(0, 0, 5, 0, Math.PI * 2);
  ctxBan.fill();
  // Lower gothic chevron
  ctxBan.translate(0, 82);
  ctxBan.strokeStyle = '#c8b08a';
  ctxBan.lineWidth = 3;
  ctxBan.beginPath();
  ctxBan.moveTo(-26, -10);
  ctxBan.lineTo(0, 28);
  ctxBan.lineTo(26, -10);
  ctxBan.stroke();
  ctxBan.restore();

  // Carve authentic swallow-tail / tattered gothic bottom edge using destination-out
  ctxBan.globalCompositeOperation = 'destination-out';
  ctxBan.beginPath();
  ctxBan.moveTo(0, 384);
  ctxBan.lineTo(0, 336);
  ctxBan.lineTo(18, 356);
  ctxBan.lineTo(30, 326);
  ctxBan.lineTo(44, 344);
  ctxBan.lineTo(64, 294);
  ctxBan.lineTo(84, 344);
  ctxBan.lineTo(98, 326);
  ctxBan.lineTo(110, 356);
  ctxBan.lineTo(128, 336);
  ctxBan.lineTo(128, 384);
  ctxBan.closePath();
  ctxBan.fill();
  // Small battle-wear holes along fabric rim
  for (let i = 0; i < 6; i++) {
    ctxBan.beginPath();
    ctxBan.arc(i % 2 === 0 ? 4 + rng() * 12 : 112 + rng() * 12, 120 + rng() * 190, 4 + rng() * 7, 0, Math.PI * 2);
    ctxBan.fill();
  }
  ctxBan.globalCompositeOperation = 'source-over';

  const bannerMap = new THREE.CanvasTexture(bCanvas);
  bannerMap.colorSpace = THREE.SRGBColorSpace;
  bannerMap.anisotropy = aniso;

  // 4. Oxidized brushed iron roughness
  const iCanvas = document.createElement('canvas');
  iCanvas.width = 128;
  iCanvas.height = 128;
  const ci = iCanvas.getContext('2d')!;
  ci.fillStyle = '#7a7a7a';
  ci.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const shade = 65 + Math.floor(rng() * 95);
    ci.fillStyle = `rgb(${shade},${shade},${shade})`;
    ci.fillRect(rng() * 128, rng() * 128, 10 + rng() * 24, 1 + rng() * 2);
  }
  const ironRoughness = new THREE.CanvasTexture(iCanvas);
  ironRoughness.wrapS = ironRoughness.wrapT = THREE.RepeatWrapping;

  // 5. Soft radial contact shadow
  const cShadow = document.createElement('canvas');
  cShadow.width = 128;
  cShadow.height = 128;
  const csc = cShadow.getContext('2d')!;
  const gS = csc.createRadialGradient(64, 64, 6, 64, 64, 62);
  gS.addColorStop(0, 'rgba(0,0,0,0.85)');
  gS.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  gS.addColorStop(1, 'rgba(0,0,0,0)');
  csc.fillStyle = gS;
  csc.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cShadow);

  // 6. Particle glow sprite
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 64;
  pCanvas.height = 64;
  const cp = pCanvas.getContext('2d')!;
  const gP = cp.createRadialGradient(32, 32, 2, 32, 32, 30);
  gP.addColorStop(0, 'rgba(255,255,255,1)');
  gP.addColorStop(0.35, 'rgba(255,240,210,0.72)');
  gP.addColorStop(1, 'rgba(255,120,40,0)');
  cp.fillStyle = gP;
  cp.fillRect(0, 0, 64, 64);
  const particleGlow = new THREE.CanvasTexture(pCanvas);

  // 7. Occult concentric cathedral floor sigil decal (transparent)
  const sigSize = 512;
  const sigC = document.createElement('canvas');
  sigC.width = sigSize;
  sigC.height = sigSize;
  const sc = sigC.getContext('2d')!;
  sc.translate(sigSize / 2, sigSize / 2);
  sc.strokeStyle = 'rgba(255, 224, 176, 0.92)';
  sc.lineWidth = 4;
  [230, 212, 152, 86].forEach((rad, i) => {
    sc.beginPath();
    sc.lineWidth = i === 0 || i === 2 ? 4.5 : 2.2;
    sc.arc(0, 0, rad, 0, Math.PI * 2);
    sc.stroke();
  });
  // 8-pointed star / gothic compass
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    sc.beginPath();
    sc.lineWidth = i % 2 === 0 ? 3.5 : 1.8;
    sc.moveTo(Math.cos(a) * 86, Math.sin(a) * 86);
    sc.lineTo(Math.cos(a) * 212, Math.sin(a) * 212);
    sc.stroke();
    // Diamond glyph between rings
    const ma = a + Math.PI / 8;
    sc.beginPath();
    sc.arc(Math.cos(ma) * 182, Math.sin(ma) * 182, 8, 0, Math.PI * 2);
    sc.stroke();
  }
  // Inner triangle triad
  for (let t = 0; t < 2; t++) {
    sc.beginPath();
    sc.lineWidth = 2.6;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + (t * Math.PI) / 3;
      const px = Math.cos(a) * 150;
      const py = Math.sin(a) * 150;
      if (k === 0) sc.moveTo(px, py);
      else sc.lineTo(px, py);
    }
    sc.closePath();
    sc.stroke();
  }
  // Outer tick runes
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const len = i % 4 === 0 ? 18 : 9;
    sc.beginPath();
    sc.lineWidth = i % 4 === 0 ? 3 : 1.5;
    sc.moveTo(Math.cos(a) * (212 - len * 0.2), Math.sin(a) * (212 - len * 0.2));
    sc.lineTo(Math.cos(a) * (212 + len), Math.sin(a) * (212 + len));
    sc.stroke();
  }
  const floorSigilMap = new THREE.CanvasTexture(sigC);
  floorSigilMap.colorSpace = THREE.SRGBColorSpace;
  floorSigilMap.anisotropy = aniso;

  // 8. Scorch / ash blast decal
  const scCanvas = document.createElement('canvas');
  scCanvas.width = 128;
  scCanvas.height = 128;
  const scc = scCanvas.getContext('2d')!;
  const sg = scc.createRadialGradient(64, 64, 4, 64, 64, 60);
  sg.addColorStop(0, 'rgba(10,4,6,0.92)');
  sg.addColorStop(0.32, 'rgba(38,14,8,0.72)');
  sg.addColorStop(0.68, 'rgba(20,10,12,0.35)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  scc.fillStyle = sg;
  scc.fillRect(0, 0, 128, 128);
  const scorchMap = new THREE.CanvasTexture(scCanvas);

  // 9. Dark arterial blood splatter decal
  const blCanvas = document.createElement('canvas');
  blCanvas.width = 128;
  blCanvas.height = 128;
  const blc = blCanvas.getContext('2d')!;
  const blRng = makeSeededRng(4117);
  blc.clearRect(0, 0, 128, 128);
  const bg = blc.createRadialGradient(64, 64, 3, 64, 64, 36);
  bg.addColorStop(0, 'rgba(34, 3, 6, 0.96)');
  bg.addColorStop(0.52, 'rgba(84, 8, 14, 0.88)');
  bg.addColorStop(1, 'rgba(42, 4, 8, 0)');
  blc.fillStyle = bg;
  blc.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 18 + blRng() * 19;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (i === 0) blc.moveTo(px, py);
    else blc.lineTo(px, py);
  }
  blc.closePath();
  blc.fill();

  // Radial splatter fingers & satellite droplets
  for (let s = 0; s < 16; s++) {
    const a = blRng() * Math.PI * 2;
    const dist = 20 + blRng() * 32;
    const sx = 64 + Math.cos(a) * dist;
    const sy = 64 + Math.sin(a) * dist;
    blc.strokeStyle = s % 2 === 0 ? 'rgba(62, 5, 10, 0.85)' : 'rgba(104, 11, 18, 0.78)';
    blc.lineWidth = 2 + blRng() * 4.5;
    blc.lineCap = 'round';
    blc.beginPath();
    blc.moveTo(64 + Math.cos(a) * 10, 64 + Math.sin(a) * 10);
    blc.lineTo(sx, sy);
    blc.stroke();

    const dropR = 1.6 + blRng() * 3.8;
    blc.fillStyle = 'rgba(48, 4, 8, 0.88)';
    blc.beginPath();
    blc.arc(sx + Math.cos(a) * (3 + blRng() * 8), sy + Math.sin(a) * (3 + blRng() * 8), dropR, 0, Math.PI * 2);
    blc.fill();
  }
  const bloodSplatMap = new THREE.CanvasTexture(blCanvas);
  bloodSplatMap.colorSpace = THREE.SRGBColorSpace;
  bloodSplatMap.anisotropy = aniso;

  // 10. Chipped basalt/stone projectile impact scar decal
  const imCanvas = document.createElement('canvas');
  imCanvas.width = 128;
  imCanvas.height = 128;
  const imc = imCanvas.getContext('2d')!;
  const imRng = makeSeededRng(8821);
  imc.clearRect(0, 0, 128, 128);
  const ig = imc.createRadialGradient(64, 64, 2, 64, 64, 46);
  ig.addColorStop(0, 'rgba(6, 4, 8, 0.96)');
  ig.addColorStop(0.28, 'rgba(28, 18, 22, 0.82)');
  ig.addColorStop(0.65, 'rgba(18, 14, 18, 0.32)');
  ig.addColorStop(1, 'rgba(0, 0, 0, 0)');
  imc.fillStyle = ig;
  imc.beginPath();
  imc.arc(64, 64, 46, 0, Math.PI * 2);
  imc.fill();

  for (let c = 0; c < 9; c++) {
    const a = (c / 9) * Math.PI * 2 + (imRng() - 0.5) * 0.45;
    const len = 24 + imRng() * 28;
    imc.strokeStyle = 'rgba(12, 8, 14, 0.9)';
    imc.lineWidth = 1.4 + imRng() * 1.8;
    imc.beginPath();
    imc.moveTo(64, 64);
    const midX = 64 + Math.cos(a + 0.14) * (len * 0.55);
    const midY = 64 + Math.sin(a + 0.14) * (len * 0.55);
    imc.lineTo(midX, midY);
    imc.lineTo(64 + Math.cos(a) * len, 64 + Math.sin(a) * len);
    imc.stroke();
  }
  // Subtle hot ember rim on crater lip
  imc.strokeStyle = 'rgba(255, 165, 96, 0.52)';
  imc.lineWidth = 1.8;
  imc.beginPath();
  imc.arc(64, 64, 11, 0, Math.PI * 2);
  imc.stroke();

  const impactMarkMap = new THREE.CanvasTexture(imCanvas);
  impactMarkMap.colorSpace = THREE.SRGBColorSpace;
  impactMarkMap.anisotropy = aniso;

  return {
    basaltMap,
    basaltBump,
    basaltRoughness,
    basaltEmissive,
    stoneMap,
    stoneBump,
    bannerMap,
    ironRoughness,
    contactShadow,
    particleGlow,
    floorSigilMap,
    scorchMap,
    bloodSplatMap,
    impactMarkMap,
    dispose: () => {
      basaltMap.dispose();
      basaltBump.dispose();
      basaltRoughness.dispose();
      basaltEmissive.dispose();
      stoneMap.dispose();
      stoneBump.dispose();
      bannerMap.dispose();
      ironRoughness.dispose();
      contactShadow.dispose();
      particleGlow.dispose();
      floorSigilMap.dispose();
      scorchMap.dispose();
      bloodSplatMap.dispose();
      impactMarkMap.dispose();
    },
  };
}

import * as THREE from 'three';
import { ARENA_RADIUS } from './rules';
import {
  createBlackSunShader,
  createEyeBeaconShader,
  createFloorSigilShader,
  createGiantEyeShader,
  createGothicAtmosphereUniforms,
  createSanityMistShader,
  createShockwaveShader,
  createVoidSkyShader,
  createVolumetricShaftShader,
  createVortexShader,
  enhanceMaterialWithGothicAtmosphere,
  GothicAtmosphereUniforms,
} from './shaders';
import { ProceduralTextures } from './textures';
import { ArenaJumpPad, ArenaPlatform, EnemyKind, ShrineKind, WeaponId } from './types';

export interface ArenaCollider {
  x: number;
  z: number;
  radius: number;
}

export interface ArenaBuild {
  root: THREE.Group;
  colliders: ArenaCollider[];
  platforms: ArenaPlatform[];
  jumpPads: ArenaJumpPad[];
  jumpPadRings: THREE.Mesh[];
  skyMat: THREE.ShaderMaterial;
  eclipseMat: THREE.ShaderMaterial;
  floorSigilMat: THREE.ShaderMaterial;
  floorSigilMesh: THREE.Mesh;
  eyeMesh: THREE.Mesh;
  eyeMat: THREE.ShaderMaterial;
  eyeGazeCone: THREE.Mesh;
  eyeGazeRing: THREE.Mesh;
  banners: THREE.Mesh[];
  hangingCensers: THREE.Group[];
  distantSpires: THREE.Group;
  brazierFlames: THREE.Mesh[];
  brazierLights: THREE.PointLight[];
  tendrils: THREE.Group[];
  shockwaveMesh: THREE.Mesh;
  shockwaveMat: THREE.ShaderMaterial;
  eyeBeaconGroup: THREE.Group;
  eyeBeaconMat: THREE.ShaderMaterial;
  bellGroup: THREE.Group;
  floorRingMat: THREE.MeshStandardMaterial;
  orbitShards: THREE.Group;
  eclipseRing: THREE.Mesh;
  atmosphereUniforms: GothicAtmosphereUniforms;
  volumetricShafts: THREE.Group;
  sanityMistMesh: THREE.Mesh;
  dispose: () => void;
}

export function buildCathedralArena(textures: ProceduralTextures, isSoftwareGl: boolean): ArenaBuild {
  const root = new THREE.Group();
  const colliders: ArenaCollider[] = [];
  const platforms: ArenaPlatform[] = [];
  const jumpPads: ArenaJumpPad[] = [];
  const jumpPadRings: THREE.Mesh[] = [];
  const banners: THREE.Mesh[] = [];
  const hangingCensers: THREE.Group[] = [];
  const brazierFlames: THREE.Mesh[] = [];
  const brazierLights: THREE.PointLight[] = [];
  const tendrils: THREE.Group[] = [];

  const atmosphereUniforms = createGothicAtmosphereUniforms();

  // Shared calibrated PBR materials (varying roughness & metalness) with volumetric shadow + sanity fog
  const basaltMat = enhanceMaterialWithGothicAtmosphere(
    new THREE.MeshStandardMaterial({
      color: 0xd0c6d4,
      map: textures.basaltMap,
      bumpMap: textures.basaltBump,
      bumpScale: 0.22,
      roughnessMap: textures.basaltRoughness,
      roughness: 0.94,
      metalness: 0.04,
      emissive: 0xffffff,
      emissiveMap: textures.basaltEmissive,
      emissiveIntensity: 0.32,
    }),
    atmosphereUniforms,
    { heightFogScale: 1.0, shadowWeight: 1.0 },
  );

  const stoneMat = enhanceMaterialWithGothicAtmosphere(
    new THREE.MeshStandardMaterial({
      color: 0x8e96a6,
      map: textures.stoneMap,
      bumpMap: textures.stoneBump,
      bumpScale: 0.18,
      roughness: 0.86,
      metalness: 0.08,
    }),
    atmosphereUniforms,
    { heightFogScale: 0.92, shadowWeight: 0.88 },
  );

  const darkIronMat = enhanceMaterialWithGothicAtmosphere(
    new THREE.MeshStandardMaterial({
      color: 0x302933,
      roughnessMap: textures.ironRoughness,
      roughness: 0.44,
      metalness: 0.82,
    }),
    atmosphereUniforms,
    { heightFogScale: 0.85, shadowWeight: 0.72 },
  );

  const bronzeMat = enhanceMaterialWithGothicAtmosphere(
    new THREE.MeshStandardMaterial({
      color: 0x8e6b47,
      roughnessMap: textures.ironRoughness,
      roughness: 0.36,
      metalness: 0.84,
    }),
    atmosphereUniforms,
    { heightFogScale: 0.8, shadowWeight: 0.65 },
  );

  const boneMat = enhanceMaterialWithGothicAtmosphere(
    new THREE.MeshStandardMaterial({
      color: 0xcabca1,
      roughness: 0.72,
      metalness: 0.05,
    }),
    atmosphereUniforms,
    { heightFogScale: 0.85, shadowWeight: 0.7 },
  );

  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.bannerMap,
    roughness: 0.92,
    metalness: 0.02,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });

  // 1. Abyssal Sky Dome
  const skyGeo = new THREE.SphereGeometry(260, 32, 20);
  const skyMat = createVoidSkyShader();
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);

  // 2. Floating Cathedral Platform (expanded 36m radius basalt deck + stepped trim + rock underside)
  const deckGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 0.8, ARENA_RADIUS - 0.8, 1.5, 28);
  const deck = new THREE.Mesh(deckGeo, basaltMat);
  deck.position.y = -0.75;
  deck.receiveShadow = !isSoftwareGl;
  root.add(deck);

  // Beveled carved outer stone rim
  const rimGeo = new THREE.TorusGeometry(ARENA_RADIUS + 0.3, 0.62, 10, 56);
  const rim = new THREE.Mesh(rimGeo, stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.12;
  rim.receiveShadow = !isSoftwareGl;
  root.add(rim);

  // Tapered rock crag underside so the floating cathedral feels physically anchored above the void
  const rockUndersideGeo = new THREE.ConeGeometry(ARENA_RADIUS * 0.94, 24, 16, 2);
  const rockUndersideMat = new THREE.MeshStandardMaterial({
    color: 0x1b1521,
    roughness: 0.96,
    metalness: 0.05,
    flatShading: true,
  });
  const underRock = new THREE.Mesh(rockUndersideGeo, rockUndersideMat);
  underRock.rotation.x = Math.PI;
  underRock.position.y = -13.4;
  root.add(underRock);

  // 2B. Raised Central Sanctuary Dais (y = 0.85m, radius = 6.2m) with 4 wide walkable ramps
  const daisH = 0.85;
  const daisR = 6.2;
  const daisMesh = new THREE.Mesh(new THREE.CylinderGeometry(daisR, daisR + 0.45, daisH, 16), stoneMat);
  daisMesh.position.y = daisH * 0.5;
  daisMesh.receiveShadow = !isSoftwareGl;
  root.add(daisMesh);
  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(daisR - 0.15, 0.14, 8, 32), bronzeMat);
  daisTrim.rotation.x = Math.PI / 2;
  daisTrim.position.y = daisH + 0.02;
  root.add(daisTrim);
  platforms.push({ id: 'center_dais', shape: 'circle', x: 0, z: 0, radius: daisR, topY: daisH });

  const addVisualRamp = (
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    axis: 'x' | 'z',
    fromY: number,
    toY: number,
  ) => {
    const span = axis === 'x' ? w : d;
    const dy = toY - fromY;
    const slopeLen = Math.hypot(span, dy);
    const angle = Math.atan2(dy, span);
    const rampSlab = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? slopeLen : w, 0.28, axis === 'z' ? slopeLen : d),
      stoneMat,
    );
    rampSlab.position.set(cx, (fromY + toY) * 0.5 - 0.1, cz);
    if (axis === 'x') rampSlab.rotation.z = angle;
    else rampSlab.rotation.x = -angle;
    rampSlab.receiveShadow = !isSoftwareGl;
    root.add(rampSlab);
    platforms.push({
      id,
      shape: 'box',
      x: cx,
      z: cz,
      halfW: w * 0.5,
      halfD: d * 0.5,
      topY: Math.max(fromY, toY),
      rampAxis: axis,
      rampFromY: fromY,
      rampToY: toY,
    });
  };

  // 4 Sanctuary Dais Ramps (North, South, East, West)
  addVisualRamp('dais_ramp_s', 0, daisR + 1.6, 3.8, 3.4, 'z', daisH, 0);
  addVisualRamp('dais_ramp_n', 0, -(daisR + 1.6), 3.8, 3.4, 'z', 0, daisH);
  addVisualRamp('dais_ramp_e', daisR + 1.6, 0, 3.4, 3.8, 'x', daisH, 0);
  addVisualRamp('dais_ramp_w', -(daisR + 1.6), 0, 3.4, 3.8, 'x', 0, daisH);

  // 2C. Two Elevated Side Choir Galleries / Stone Balconies (x = +-22.5, y = 2.4m) with North & South Ramps
  const galY = 2.4;
  for (const side of [-1, 1]) {
    const gx = side * 22.5;
    const galW = 6.2;
    const galD = 18.0;
    const galSlab = new THREE.Mesh(new THREE.BoxGeometry(galW, 0.55, galD), stoneMat);
    galSlab.position.set(gx, galY - 0.275, 0);
    galSlab.receiveShadow = !isSoftwareGl;
    galSlab.castShadow = !isSoftwareGl;
    root.add(galSlab);

    const galTrim = new THREE.Mesh(new THREE.BoxGeometry(galW + 0.16, 0.16, galD + 0.16), bronzeMat);
    galTrim.position.set(gx, galY - 0.08, 0);
    root.add(galTrim);

    // Supporting stone columns underneath gallery deck (never blocking ramp entrances)
    for (const cz of [-7.5, 0, 7.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, galY - 0.4, 8), stoneMat);
      col.position.set(gx + side * 2.2, (galY - 0.4) * 0.5, cz);
      root.add(col);
      const innerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.45, galY - 0.4, 8), darkIronMat);
      innerCol.position.set(gx - side * 2.2, (galY - 0.4) * 0.5, cz);
      root.add(innerCol);
    }

    // Outer gallery stone parapet railing posts
    for (const pz of [-6, 0, 6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.05, 0.45), bronzeMat);
      post.position.set(gx + side * (galW * 0.5 - 0.35), galY + 0.52, pz);
      root.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, galD - 1.2), darkIronMat);
    rail.position.set(gx + side * (galW * 0.5 - 0.35), galY + 0.92, 0);
    root.add(rail);

    platforms.push({
      id: side < 0 ? 'gallery_west' : 'gallery_east',
      shape: 'box',
      x: gx,
      z: 0,
      halfW: galW * 0.5,
      halfD: galD * 0.5,
      topY: galY,
    });

    // North and South stone ramps up onto the elevated choir gallery
    addVisualRamp(`gal_ramp_${side}_s`, gx, galD * 0.5 + 3.6, 4.4, 7.2, 'z', galY, 0);
    addVisualRamp(`gal_ramp_${side}_n`, gx, -(galD * 0.5 + 3.6), 4.4, 7.2, 'z', 0, galY);
  }

  // 2D. North High Presbytery Terrace beneath the Giant Eye (z = -24.5, y = 1.8m)
  const presY = 1.8;
  const presSlab = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.55, 5.6), stoneMat);
  presSlab.position.set(0, presY - 0.275, -24.5);
  presSlab.receiveShadow = !isSoftwareGl;
  root.add(presSlab);
  platforms.push({
    id: 'presbytery_north',
    shape: 'box',
    x: 0,
    z: -24.5,
    halfW: 6.5,
    halfD: 2.8,
    topY: presY,
  });
  addVisualRamp('pres_ramp_w', -9.5, -24.5, 6.0, 4.4, 'x', 0, presY);
  addVisualRamp('pres_ramp_e', 9.5, -24.5, 6.0, 4.4, 'x', presY, 0);

  // 2E. Four Void Geyser Jump Pads launching player onto upper galleries or air dodges
  const padCoords: Array<[number, number]> = [
    [-14.5, 0],
    [14.5, 0],
    [0, -14.8],
    [0, 14.8],
  ];
  for (let i = 0; i < padCoords.length; i++) {
    const [jpx, jpz] = padCoords[i];
    const padBase = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 0.22, 16), darkIronMat);
    padBase.position.set(jpx, 0.11, jpz);
    root.add(padBase);
    const padRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.1, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x9c5ce6 }),
    );
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(jpx, 0.25, jpz);
    root.add(padRing);
    jumpPadRings.push(padRing);
    const padCore = new THREE.Mesh(
      new THREE.CircleGeometry(1.22, 16),
      new THREE.MeshBasicMaterial({
        color: 0x5da8a3,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    padCore.rotation.x = -Math.PI / 2;
    padCore.position.set(jpx, 0.24, jpz);
    root.add(padCore);
    jumpPads.push({ x: jpx, z: jpz, radius: 1.95, boostY: 14.8 });
  }

  // Center raised altar ring (sits flush atop central dais at daisH + 0.03)
  const centerCircleGeo = new THREE.RingGeometry(3.4, 4.35, 32);
  const floorRingMat = new THREE.MeshStandardMaterial({
    color: 0x35293b,
    roughness: 0.76,
    metalness: 0.24,
    emissive: 0x562a8f,
    emissiveIntensity: 0.38,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const centerRing = new THREE.Mesh(centerCircleGeo, floorRingMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = daisH + 0.03;
  root.add(centerRing);

  // Carved radial bronze sigil inlay lines on main floor
  const innerDiscGeo = new THREE.RingGeometry(16.8, 17.6, 40);
  const innerRing = new THREE.Mesh(innerDiscGeo, bronzeMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.025;
  root.add(innerRing);

  // Pulsing occult compass sigil decal right across the center cathedral dais
  const floorSigilMat = createFloorSigilShader(textures.floorSigilMap);
  const floorSigilMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.6), floorSigilMat);
  floorSigilMesh.rotation.x = -Math.PI / 2;
  floorSigilMesh.position.y = daisH + 0.04;
  root.add(floorSigilMesh);

  // 3. Ten Outer Gothic Pillars, Pointed Arches, Flying Buttresses, Chains & Crimson Banners
  const pillarCount = 10;
  const pillarDist = ARENA_RADIUS - 2.6;
  const innerPillarDist = 17.5;

  const plinthGeo = new THREE.BoxGeometry(2.8, 1.3, 2.8);
  const shaftGeo = new THREE.CylinderGeometry(0.95, 1.12, 16, 12);
  const ribGeo = new THREE.BoxGeometry(0.32, 15.8, 0.32);
  const capGeo = new THREE.BoxGeometry(2.5, 1.1, 2.5);
  const spireGeo = new THREE.ConeGeometry(0.9, 5.5, 6);
  const bannerGeo = new THREE.PlaneGeometry(1.6, 6.2, 2, 6);
  const flameGeo = new THREE.ConeGeometry(0.34, 0.95, 7);

  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2;
    const px = Math.cos(angle) * pillarDist;
    const pz = Math.sin(angle) * pillarDist;
    const isBroken = i === 4; // deliberate asymmetry: ruined arch fragment

    const pillar = new THREE.Group();
    pillar.position.set(px, 0, pz);
    pillar.lookAt(0, 0, 0);

    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.y = 0.65;
    plinth.castShadow = !isSoftwareGl;
    plinth.receiveShadow = !isSoftwareGl;
    pillar.add(plinth);

    const shaftH = isBroken ? 10.2 : 16;
    const shaft = new THREE.Mesh(isBroken ? new THREE.CylinderGeometry(0.9, 1.12, shaftH, 10) : shaftGeo, stoneMat);
    shaft.position.y = 1.2 + shaftH / 2;
    shaft.castShadow = !isSoftwareGl;
    shaft.receiveShadow = !isSoftwareGl;
    pillar.add(shaft);

    // 4 vertical dark iron/stone gothic column ribs
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new THREE.Mesh(ribGeo, r % 2 === 0 ? darkIronMat : stoneMat);
      rib.scale.y = isBroken ? 0.6 : 1;
      rib.position.set(Math.cos(ra) * 0.98, 1.2 + shaftH / 2, Math.sin(ra) * 0.98);
      pillar.add(rib);
    }

    if (!isBroken) {
      const cap = new THREE.Mesh(capGeo, stoneMat);
      cap.position.y = 17.5;
      pillar.add(cap);

      const spire = new THREE.Mesh(spireGeo, darkIronMat);
      spire.position.y = 20.8;
      pillar.add(spire);
    }

    // Hanging crimson banner facing arena center
    if (i % 2 === 0) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), bronzeMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 12.2, 1.35);
      pillar.add(rod);

      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(0, 9.0, 1.38);
      banner.userData.baseRotX = 0.04;
      banner.userData.phase = i * 1.17;
      pillar.add(banner);
      banners.push(banner);
    }

    // Grounded wrought-iron brazier beside each outer pillar
    const brazier = new THREE.Group();
    brazier.position.set(0, 0, 2.15);
    const bStand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 1.5, 8), darkIronMat);
    bStand.position.y = 0.75;
    brazier.add(bStand);
    const bBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.34, 0.52, 8), bronzeMat);
    bBowl.position.y = 1.65;
    brazier.add(bBowl);
    const flameMat = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xff9b38 : 0xe85a24 });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 2.28;
    flame.userData.phase = i * 1.9;
    brazier.add(flame);
    brazierFlames.push(flame);
    pillar.add(brazier);

    // Keep active unshadowed PointLights budgeted (4 warm flickering braziers around the arena)
    if (i % 3 === 0) {
      const bl = new THREE.PointLight(i === 0 ? 0xff8a3c : 0xe05d2c, 16, 28, 1.5);
      bl.position.set(px * 0.85, 3.2, pz * 0.85);
      bl.userData.baseIntensity = 16;
      bl.userData.phase = i * 2.1;
      root.add(bl);
      brazierLights.push(bl);
    }

    // Low jagged gothic parapet segments between pillars (leaves wide vistas open to the void)
    const wallSpan = (2 * Math.PI * pillarDist) / pillarCount;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(wallSpan * 0.42, 1.15, 0.75), stoneMat);
    parapet.position.set(wallSpan * 0.34, 0.57, 0);
    parapet.rotation.y = Math.PI / pillarCount;
    pillar.add(parapet);

    // Tall pointed gothic arch span grounded precisely on adjacent pillar caps (keep South bay open for camera)
    if (!isBroken && i !== 2) {
      const nextAngle = ((i + 1) / pillarCount) * Math.PI * 2;
      const nx = Math.cos(nextAngle) * pillarDist;
      const nz = Math.sin(nextAngle) * pillarDist;
      const midX = (px + nx) / 2;
      const midZ = (pz + nz) / 2;

      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, 16.4, pz),
        new THREE.Vector3(px * 0.72 + midX * 0.28, 21.6, pz * 0.72 + midZ * 0.28),
        new THREE.Vector3(midX, 24.4, midZ),
        new THREE.Vector3(nx * 0.72 + midX * 0.28, 21.6, nz * 0.72 + midZ * 0.28),
        new THREE.Vector3(nx, 16.4, nz),
      ]);
      const arch = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 20, 0.56, 8, false),
        stoneMat,
      );
      root.add(arch);

      // Decorative keystone crest anchored right at apex
      const keyStone = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), boneMat);
      keyStone.position.set(midX, 24.4, midZ);
      root.add(keyStone);
    }

    // Hanging wrought-iron catenary chains symmetrically flanking east & west bays
    if (i === 0 || i === 5) {
      const nextA = ((i + 1) / pillarCount) * Math.PI * 2;
      const nx = Math.cos(nextA) * pillarDist;
      const nz = Math.sin(nextA) * pillarDist;
      const midX = (px + nx) * 0.5;
      const midZ = (pz + nz) * 0.5;
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, 16.4, pz),
        new THREE.Vector3(midX * 0.94, 12.6, midZ * 0.94),
        new THREE.Vector3(nx, 16.4, nz),
      ]);
      const chainGeo = new THREE.TubeGeometry(chainCurve, 14, 0.085, 6, false);
      const chain = new THREE.Mesh(chainGeo, darkIronMat);
      root.add(chain);
    }

    root.add(pillar);
    colliders.push({ x: px, z: pz, radius: 1.85 });
  }

  // 4. Inner Tactical Pillars (4 carved low obelisk pillars providing FPS cover)
  const obeliskGeo = new THREE.CylinderGeometry(0.55, 0.85, 5.2, 6);
  const obeliskCap = new THREE.ConeGeometry(0.62, 1.3, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ox = Math.cos(a) * innerPillarDist;
    const oz = Math.sin(a) * innerPillarDist;
    const ob = new THREE.Group();
    ob.position.set(ox, 0, oz);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.8, 2.0), stoneMat);
    base.position.y = 0.4;
    ob.add(base);
    const col = new THREE.Mesh(obeliskGeo, stoneMat);
    col.position.y = 3.2;
    col.castShadow = !isSoftwareGl;
    col.receiveShadow = !isSoftwareGl;
    ob.add(col);
    const cap = new THREE.Mesh(obeliskCap, bronzeMat);
    cap.position.y = 6.4;
    ob.add(cap);
    const rune = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.06, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0x9c5ce6 }),
    );
    rune.rotation.x = Math.PI / 2;
    rune.position.y = 4.1;
    ob.add(rune);
    root.add(ob);
    colliders.push({ x: ox, z: oz, radius: 1.3 });
  }

  // 4B. Tactical Low Ruined Gothic Walls & Ossuary Crate Clusters (4 diagonal alcoves for cover)
  const wallCoords: Array<[number, number, number]> = [
    [-12.5, -12.5, Math.PI * 0.25],
    [12.5, -12.5, -Math.PI * 0.25],
    [-12.5, 12.5, -Math.PI * 0.25],
    [12.5, 12.5, Math.PI * 0.25],
  ];
  for (const [wx, wz, rot] of wallCoords) {
    const ruin = new THREE.Group();
    ruin.position.set(wx, 0, wz);
    ruin.rotation.y = rot;
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.45, 0.72), stoneMat);
    lowWall.position.y = 0.725;
    lowWall.castShadow = !isSoftwareGl;
    lowWall.receiveShadow = !isSoftwareGl;
    ruin.add(lowWall);
    const brokenTooth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.68), stoneMat);
    brokenTooth.position.set(-0.9, 1.88, 0);
    ruin.add(brokenTooth);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), bronzeMat);
    crate.position.set(1.2, 0.48, 0.75);
    crate.rotation.y = 0.3;
    ruin.add(crate);
    root.add(ruin);
    colliders.push({ x: wx, z: wz, radius: 1.7 });
  }

  // 5. Tapered Eldritch Abyssal Tendrils rising around the cathedral perimeter
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const dist = ARENA_RADIUS + 11 + (i % 2) * 8;
    const tendril = new THREE.Group();
    tendril.position.set(Math.cos(a) * dist, -12, Math.sin(a) * dist);
    tendril.userData.phase = i * 1.3;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * -3, 10, Math.sin(a) * -3),
      new THREE.Vector3(Math.cos(a + 0.4) * -5, 22, Math.sin(a + 0.4) * -5),
      new THREE.Vector3(Math.cos(a) * -2, 31, Math.sin(a) * -2),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tendrilMat = new THREE.MeshStandardMaterial({ color: 0x1a0c24, roughness: 0.5, metalness: 0.22 });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 1.15, 7, false), tendrilMat);
    tendril.add(mesh);
    // Sharp tapered horn tip so no tendril ends as a flat cut cylinder
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.15, 9.5, 7), tendrilMat);
    tip.position.set(Math.cos(a) * -1.4, 35.2, Math.sin(a) * -1.4);
    tip.rotation.z = Math.cos(a) * -0.18;
    tip.rotation.x = Math.sin(a) * 0.18;
    tendril.add(tip);
    root.add(tendril);
    tendrils.push(tendril);
  }

  // 6. Signature Visual #1: Black Sun / Gravitational Lensing Eclipse (soaring clearly above the Eye)
  const eclipseMat = createBlackSunShader();
  const eclipseMesh = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), eclipseMat);
  eclipseMesh.position.set(0, 44, -92);
  root.add(eclipseMesh);

  // Rotating fiery corona dust ring around the Black Sun Eclipse
  const eclipseRing = new THREE.Mesh(
    new THREE.TorusGeometry(22.5, 0.32, 6, 48),
    new THREE.MeshBasicMaterial({
      color: 0xe07a38,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  eclipseRing.position.set(0, 44, -90.5);
  eclipseRing.rotation.x = 0.26;
  root.add(eclipseRing);

  // Floating gothic stone shards orbiting slowly beneath the cathedral rim
  const orbitShards = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const sa = (i / 12) * Math.PI * 2;
    const dist = ARENA_RADIUS + 5.5 + (i % 3) * 4.2;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95 + (i % 4) * 0.45, 0),
      i % 2 === 0 ? stoneMat : rockUndersideMat,
    );
    shard.scale.set(0.75, 1.85 + (i % 3) * 0.65, 0.75);
    shard.position.set(Math.cos(sa) * dist, -3.5 - (i % 4) * 2.2, Math.sin(sa) * dist);
    shard.rotation.set(i * 0.4, sa, i * 0.25);
    shard.userData.baseY = shard.position.y;
    shard.userData.phase = i * 0.9;
    orbitShards.add(shard);
  }
  root.add(orbitShards);

  // Distant floating ruined gothic spires & monolithic arches suspended in the abyss
  const distantSpires = new THREE.Group();
  const spireMat = new THREE.MeshStandardMaterial({
    color: 0x1a1222,
    roughness: 0.94,
    metalness: 0.14,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.18;
    const dist = 68 + (i % 3) * 16;
    const spGroup = new THREE.Group();
    spGroup.position.set(Math.cos(a) * dist, -14 + (i % 3) * 7, Math.sin(a) * dist);
    const towerH = 22 + (i % 4) * 9;
    const baseCol = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3.2, towerH, 6), spireMat);
    spGroup.add(baseCol);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 9.5, 6), darkIronMat);
    roof.position.y = towerH * 0.5 + 4.5;
    spGroup.add(roof);
    const emberWin = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.8, 0.25),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe07a38 : 0x9c5ce6 }),
    );
    emberWin.position.set(0, towerH * 0.18, 1.85);
    spGroup.lookAt(0, spGroup.position.y, 0);
    spGroup.add(emberWin);
    spGroup.userData.baseY = spGroup.position.y;
    spGroup.userData.phase = i * 0.85;
    distantSpires.add(spGroup);
  }
  root.add(distantSpires);

  // Dynamic GLSL volumetric god-ray shafts fanning downward from the Black Sun Eclipse & Cathedral Arches
  const volumetricShafts = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const tint = i === 0 ? 0xffa85c : Math.abs(i) === 1 ? 0xd96e3c : 0x8f4de0;
    const opacity = i === 0 ? 0.24 : Math.abs(i) === 1 ? 0.16 : 0.12;
    const ray = new THREE.Mesh(
      new THREE.PlaneGeometry(i === 0 ? 19 : 14, 68),
      createVolumetricShaftShader(atmosphereUniforms, tint, opacity),
    );
    ray.position.set(i * 9.5, 22, -62);
    ray.rotation.z = i * 0.24;
    ray.rotation.x = 0.2;
    volumetricShafts.add(ray);
  }
  // Crossed diagonal volumetric shadow/light rays descending from upper gothic arches onto arena floor
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.22;
    const archRay = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 42),
      createVolumetricShaftShader(atmosphereUniforms, i % 2 === 0 ? 0xe07a38 : 0x9c5ce6, 0.11),
    );
    archRay.position.set(Math.cos(a) * 18, 12.5, Math.sin(a) * 18);
    archRay.lookAt(0, 0.5, 0);
    archRay.rotateX(0.32);
    volumetricShafts.add(archRay);
  }
  root.add(volumetricShafts);

  // Swirling sanity-reactive gothic ground mist hugging pillars & outer gallery edges
  const sanityMistMat = createSanityMistShader(atmosphereUniforms);
  const sanityMistMesh = new THREE.Mesh(
    new THREE.RingGeometry(4.5, ARENA_RADIUS + 2.5, 48, 4),
    sanityMistMat,
  );
  sanityMistMesh.rotation.x = -Math.PI / 2;
  sanityMistMesh.position.y = 0.26;
  root.add(sanityMistMesh);

  // Hanging swaying bronze incense censers suspended overhead around the sanctuary
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const censerPivot = new THREE.Group();
    censerPivot.position.set(Math.cos(a) * 14.5, 21.5, Math.sin(a) * 14.5);
    censerPivot.userData.phase = i * 1.4;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7.6, 5), darkIronMat);
    chain.position.y = -3.8;
    censerPivot.add(chain);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), bronzeMat);
    orb.position.y = -7.8;
    censerPivot.add(orb);
    const emberCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8b30 }),
    );
    emberCore.position.y = -7.8;
    censerPivot.add(emberCore);
    root.add(censerPivot);
    hangingCensers.push(censerPivot);
  }

  // 7. Signature Visual #2: Giant Living Eye framed beneath the Eclipse inside the north archway
  const eyeMat = createGiantEyeShader();
  const eyeGeo = new THREE.SphereGeometry(4.8, 28, 22);
  eyeGeo.rotateY(-Math.PI / 2);
  const eyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
  eyeMesh.position.set(0, 14.8, -34.5);
  root.add(eyeMesh);

  // Ornate wrought-iron eyelid / halo frame around the Giant Eye
  const eyeHalo = new THREE.Mesh(new THREE.TorusGeometry(5.85, 0.36, 10, 32), bronzeMat);
  eyeHalo.position.copy(eyeMesh.position);
  root.add(eyeHalo);
  const eyeSpikeCount = 12;
  for (let i = 0; i < eyeSpikeCount; i++) {
    const sa = (i / eyeSpikeCount) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.26, i % 2 === 0 ? 2.6 : 1.5, 5), darkIronMat);
    spike.position.set(
      eyeMesh.position.x + Math.cos(sa) * 6.7,
      eyeMesh.position.y + Math.sin(sa) * 6.7,
      eyeMesh.position.z,
    );
    spike.rotation.z = sa - Math.PI / 2;
    root.add(spike);
  }

  // 8. Overhead Bronze Bell (`DZWON`) hovering above center altar
  const bellGroup = new THREE.Group();
  bellGroup.position.set(0, 19.5, 0);
  const bellLathePts = [
    new THREE.Vector2(0.0, 2.2),
    new THREE.Vector2(0.75, 2.0),
    new THREE.Vector2(1.1, 0.8),
    new THREE.Vector2(1.7, -0.5),
    new THREE.Vector2(2.35, -1.1),
    new THREE.Vector2(2.2, -1.2),
    new THREE.Vector2(1.55, -0.4),
  ];
  const bellBody = new THREE.Mesh(new THREE.LatheGeometry(bellLathePts, 20), bronzeMat);
  bellGroup.add(bellBody);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), darkIronMat);
  bellClapper.position.y = -1.25;
  bellGroup.add(bellClapper);
  const bellChain = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 16, 8), darkIronMat);
  bellChain.position.y = 10;
  bellGroup.add(bellChain);
  root.add(bellGroup);

  // 9. Bell Shockwave Sphere
  const shockwaveMat = createShockwaveShader();
  const shockwaveMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), shockwaveMat);
  shockwaveMesh.visible = false;
  root.add(shockwaveMesh);

  // 10. Active `WEJDŹ W OKO` Vertical Beacon Rift at arena center dais
  const eyeBeaconGroup = new THREE.Group();
  const eyeBeaconMat = createEyeBeaconShader();
  const beaconCyl = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 22, 24, 1, true), eyeBeaconMat);
  beaconCyl.position.y = 11.85;
  eyeBeaconGroup.add(beaconCyl);
  const beaconFloor = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 4.1, 28),
    new THREE.MeshBasicMaterial({
      color: 0x9c5ce6,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beaconFloor.rotation.x = -Math.PI / 2;
  beaconFloor.position.y = daisH + 0.06;
  eyeBeaconGroup.add(beaconFloor);
  eyeBeaconGroup.visible = false;
  root.add(eyeBeaconGroup);

  // 11. `SPOJRZENIE OKA` sweeping additive light cone & target floor ring
  const gazeConeGeo = new THREE.ConeGeometry(4.8, 1, 20, 1, true);
  // Orient apex at origin (0,0,0), pointing down -Y with height 1 so we can scale Y to distance
  gazeConeGeo.translate(0, -0.5, 0);
  gazeConeGeo.rotateX(-Math.PI / 2);
  const eyeGazeCone = new THREE.Mesh(
    gazeConeGeo,
    new THREE.MeshBasicMaterial({
      color: 0xff7034,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  eyeGazeCone.visible = false;
  root.add(eyeGazeCone);

  const eyeGazeRing = new THREE.Mesh(
    new THREE.RingGeometry(4.1, 4.95, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff8b30,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  eyeGazeRing.rotation.x = -Math.PI / 2;
  eyeGazeRing.position.y = 0.08;
  eyeGazeRing.visible = false;
  root.add(eyeGazeRing);

  return {
    root,
    colliders,
    platforms,
    jumpPads,
    jumpPadRings,
    skyMat,
    eclipseMat,
    floorSigilMat,
    floorSigilMesh,
    eyeMesh,
    eyeMat,
    eyeGazeCone,
    eyeGazeRing,
    banners,
    hangingCensers,
    distantSpires,
    brazierFlames,
    brazierLights,
    tendrils,
    shockwaveMesh,
    shockwaveMat,
    eyeBeaconGroup,
    eyeBeaconMat,
    bellGroup,
    floorRingMat,
    orbitShards,
    eclipseRing,
    atmosphereUniforms,
    volumetricShafts,
    sanityMistMesh,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    },
  };
}

export function buildSealShrine(textures: ProceduralTextures): { group: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b333d,
    roughnessMap: textures.ironRoughness,
    roughness: 0.38,
    metalness: 0.85,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd9cbb2,
    roughness: 0.68,
    metalness: 0.05,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x9c5ce6,
    emissive: 0x9c5ce6,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.3,
  });

  // Pedestal base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.3, 0.55, 8), ironMat);
  base.position.y = 0.275;
  group.add(base);

  // Carved bone spire forks
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fork = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.2, 5), boneMat);
    fork.position.set(Math.cos(a) * 0.65, 1.3, Math.sin(a) * 0.65);
    fork.rotation.z = Math.cos(a) * -0.18;
    fork.rotation.x = Math.sin(a) * 0.18;
    group.add(fork);
  }

  // Rotating outer sigil ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 8, 24), boneMat);
  ring.position.y = 2.05;
  group.add(ring);

  // Floating glowing void core (target)
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), coreMat);
  core.position.y = 2.05;
  group.add(core);

  // Subtle ethereal sky beacon shaft so active seals read cleanly across the cathedral
  const sealBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.38, 12.5, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x9c5ce6,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sealBeam.position.y = 8.4;
  group.add(sealBeam);

  // Soft contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 16),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  return { group, core, ring };
}

export interface WeaponViewPack {
  group: THREE.Group;
  muzzlePos: THREE.Vector3;
  coreMesh: THREE.Mesh;
  coreMat: THREE.Material;
  accentMeshes: THREE.Mesh[];
  muzzleFlashSprite: THREE.Mesh;
}

export function buildWeaponViewModel(weaponId: WeaponId, textures: ProceduralTextures): WeaponViewPack {
  const group = new THREE.Group();
  const accentMeshes: THREE.Mesh[] = [];

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3a3440,
    roughnessMap: textures.ironRoughness,
    roughness: 0.3,
    metalness: 0.9,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x221d26,
    roughnessMap: textures.ironRoughness,
    roughness: 0.42,
    metalness: 0.85,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xa67c4e,
    roughnessMap: textures.ironRoughness,
    roughness: 0.28,
    metalness: 0.88,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd8cab0,
    roughness: 0.62,
    metalness: 0.05,
  });

  // Reusable compact muzzle flash star attached to each weapon's muzzle tip
  const muzzleFlashSprite = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.068, 0),
    new THREE.MeshBasicMaterial({
      color:
        weaponId === 'lanca'
          ? 0xd9e8ff
          : weaponId === 'grimoire'
            ? 0xb578ff
            : weaponId === 'gwiazda'
              ? 0xd4adff
              : weaponId === 'garlacz'
                ? 0xffd292
                : weaponId === 'kusza'
                  ? 0xf2e6cc
                  : weaponId === 'berlo'
                    ? 0xd29bff
                    : 0xff9a38,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  muzzleFlashSprite.visible = false;

  if (weaponId === 'kusza') {
    // KUSZA KOŚCIANA: gothic bone & obsidian repeating crossbow with glowing bolt
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.68), darkMetalMat);
    stock.position.set(0, -0.02, -0.22);
    group.add(stock);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.095), boneMat);
    grip.position.set(0, -0.13, 0.08);
    grip.rotation.x = 0.34;
    group.add(grip);

    // Twin curved bone/iron prod bow limbs
    for (const s of [-1, 1]) {
      const limb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.048), boneMat);
      limb.position.set(s * 0.14, 0.015, -0.52);
      limb.rotation.y = s * 0.34;
      group.add(limb);
      accentMeshes.push(limb);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 4), bronzeMat);
      tip.rotation.z = (-s * Math.PI) / 2;
      tip.position.set(s * 0.27, 0.015, -0.45);
      group.add(tip);

      // Taut glowing crimson-gold bowstring running cleanly from limb tip to latch
      const tipPos = new THREE.Vector3(s * 0.255, 0.016, -0.45);
      const latchPos = new THREE.Vector3(0, 0.026, -0.26);
      const strVec = new THREE.Vector3().subVectors(latchPos, tipPos);
      const strGeo = new THREE.CylinderGeometry(0.004, 0.004, strVec.length(), 4);
      strGeo.rotateX(Math.PI / 2);
      const stringSeg = new THREE.Mesh(strGeo, new THREE.MeshBasicMaterial({ color: 0xe07a38 }));
      stringSeg.position.copy(tipPos).addScaledVector(strVec, 0.5);
      stringSeg.lookAt(latchPos);
      group.add(stringSeg);
    }

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.62), bronzeMat);
    rail.position.set(0, 0.028, -0.28);
    group.add(rail);

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf4e3be });
    const coreMesh = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.26, 4), coreMat);
    coreMesh.rotation.x = -Math.PI / 2;
    coreMesh.position.set(0, 0.038, -0.58);
    group.add(coreMesh);

    muzzleFlashSprite.position.set(0, 0.035, -0.74);
    group.add(muzzleFlashSprite);
    group.rotation.y = 0.06;
    return {
      group,
      muzzlePos: new THREE.Vector3(0, 0.035, -0.74),
      coreMesh,
      coreMat,
      accentMeshes,
      muzzleFlashSprite,
    };
  }

  if (weaponId === 'berlo') {
    // BERŁO ZAĆMIENIA: twisted iron/bronze storm scepter with levitating lightning orb
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.68, 8), darkMetalMat);
    shaft.rotation.x = Math.PI / 2.08;
    shaft.position.set(0, -0.06, -0.18);
    group.add(shaft);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.09, 8), bronzeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.005, -0.44);
    group.add(collar);
    accentMeshes.push(collar);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.018, 0.24), ironMat);
      prong.position.set(Math.cos(a) * 0.062, 0.025 + Math.sin(a) * 0.062, -0.56);
      prong.lookAt(0, 0.025, -0.74);
      group.add(prong);
      accentMeshes.push(prong);
    }

    const stormHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.092, 0.0085, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0xc88cff, transparent: true, opacity: 0.85 }),
    );
    stormHalo.position.set(0, 0.025, -0.59);
    group.add(stormHalo);

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xe2c4ff });
    const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.052, 0), coreMat);
    coreMesh.position.set(0, 0.025, -0.59);
    group.add(coreMesh);

    muzzleFlashSprite.position.set(0, 0.025, -0.72);
    group.add(muzzleFlashSprite);
    group.rotation.y = 0.07;
    return {
      group,
      muzzlePos: new THREE.Vector3(0, 0.025, -0.72),
      coreMesh,
      coreMat,
      accentMeshes,
      muzzleFlashSprite,
    };
  }

  if (weaponId === 'lanca') {
    // LANCA POPIOŁU: long twin-rail void lance with crystal spearhead
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.44), darkMetalMat);
    stock.position.set(0, -0.05, 0.08);
    group.add(stock);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.078, 0.72), ironMat);
    body.position.set(0, -0.01, -0.26);
    group.add(body);
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.88), bronzeMat);
      rail.position.set(s * 0.058, 0.012, -0.44);
      group.add(rail);
      accentMeshes.push(rail);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.012, 6, 16), boneMat);
    ring.position.set(0, 0.012, -0.66);
    group.add(ring);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xcbe4ff });
    const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), coreMat);
    coreMesh.scale.set(0.65, 0.65, 2.5);
    coreMesh.position.set(0, 0.012, -0.78);
    group.add(coreMesh);
    muzzleFlashSprite.position.set(0, 0.012, -0.94);
    group.add(muzzleFlashSprite);
    group.rotation.y = 0.08;
    return {
      group,
      muzzlePos: new THREE.Vector3(0, 0.012, -0.94),
      coreMesh,
      coreMat,
      accentMeshes,
      muzzleFlashSprite,
    };
  }

  if (weaponId === 'grimoire') {
    // GRIMOIRE ZAĆMIENIA: hovering open eldritch tome with spinning occult halo
    const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.28), darkMetalMat);
    coverL.position.set(-0.11, -0.06, -0.34);
    coverL.rotation.z = 0.42;
    group.add(coverL);
    const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.28), darkMetalMat);
    coverR.position.set(0.11, -0.06, -0.34);
    coverR.rotation.z = -0.42;
    group.add(coverR);
    const parchmentMat = new THREE.MeshStandardMaterial({
      color: 0xb8a382,
      roughness: 0.9,
      metalness: 0.02,
    });
    const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.014, 0.24), parchmentMat);
    pageL.position.set(-0.1, -0.042, -0.34);
    pageL.rotation.z = 0.42;
    group.add(pageL);
    const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.014, 0.24), parchmentMat);
    pageR.position.set(0.1, -0.042, -0.34);
    pageR.rotation.z = -0.42;
    group.add(pageR);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8), bronzeMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -0.105, -0.34);
    group.add(spine);
    accentMeshes.push(spine);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.01, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xb578ff, transparent: true, opacity: 0.8 }),
    );
    halo.position.set(0, 0.1, -0.36);
    group.add(halo);
    accentMeshes.push(halo);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xc285ff });
    const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), coreMat);
    coreMesh.position.set(0, 0.1, -0.36);
    group.add(coreMesh);
    muzzleFlashSprite.position.set(0, 0.1, -0.5);
    group.add(muzzleFlashSprite);
    group.rotation.y = 0.07;
    return {
      group,
      muzzlePos: new THREE.Vector3(0, 0.1, -0.5),
      coreMesh,
      coreMat,
      accentMeshes,
      muzzleFlashSprite,
    };
  }

  if (weaponId === 'gwiazda') {
    // GWIAZDA POPIOŁU: sculpted gothic relic hand-cannon angled toward crosshair
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.24, 0.115), boneMat);
    grip.position.set(0, -0.145, 0.12);
    grip.rotation.x = 0.34;
    group.add(grip);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), bronzeMat);
    pommel.position.set(0, -0.25, 0.16);
    group.add(pommel);

    const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 6, 12, Math.PI * 1.2), bronzeMat);
    triggerGuard.position.set(0, -0.075, 0.03);
    triggerGuard.rotation.y = Math.PI / 2;
    triggerGuard.rotation.z = Math.PI;
    group.add(triggerGuard);

    // Octagonal oxidized-iron receiver
    const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.08, 0.24, 8), ironMat);
    receiver.rotation.x = Math.PI / 2;
    receiver.position.set(0, -0.005, -0.02);
    group.add(receiver);

    // Hammer spur + sculpted bone sight ears
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.068, 0.03), bronzeMat);
    hammer.position.set(0, 0.065, 0.095);
    hammer.rotation.x = -0.45;
    group.add(hammer);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.042, 0.14), boneMat);
      ear.position.set(s * 0.042, 0.058, 0.01);
      group.add(ear);

      // Twin tapered bronze prongs cradling the levitating Void Star
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.048, 0.44), bronzeMat);
      prong.position.set(s * 0.078, 0.024, -0.34);
      prong.rotation.y = -s * 0.04;
      group.add(prong);
      accentMeshes.push(prong);

      const prongTip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.085, 4), boneMat);
      prongTip.rotation.x = -Math.PI / 2;
      prongTip.position.set(s * 0.068, 0.024, -0.59);
      group.add(prongTip);

      // Glowing violet energy conduit tube
      const conduit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.34, 6),
        new THREE.MeshBasicMaterial({ color: 0xb982ff }),
      );
      conduit.rotation.x = Math.PI / 2;
      conduit.position.set(s * 0.068, 0.05, -0.26);
      group.add(conduit);
    }

    // Star-spiked muzzle crown ring
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 6, 8), bronzeMat);
    crown.position.set(0, 0.024, -0.54);
    group.add(crown);
    accentMeshes.push(crown);

    // Lower spine keel
    const keel = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.36), darkMetalMat);
    keel.position.set(0, -0.056, -0.24);
    group.add(keel);

    // Floating iridescent void crystal core
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9b8ff,
      emissive: 0x9c5ce6,
      emissiveIntensity: 2.1,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), coreMat);
    coreMesh.position.set(0, 0.052, -0.34);
    group.add(coreMesh);

    muzzleFlashSprite.position.set(0, 0.03, -0.62);
    group.add(muzzleFlashSprite);

    // Angle subtly inward so side profile & core read cleanly in FPS
    group.rotation.y = 0.08;
    return {
      group,
      muzzlePos: new THREE.Vector3(0, 0.03, -0.62),
      coreMesh,
      coreMat,
      accentMeshes,
      muzzleFlashSprite,
    };
  }

  if (weaponId === 'garlacz') {
    // GARŁACZ NA SÓL: long sculpted gothic salt blunderbuss (clear side silhouette, zero stubby pipe)
    // Angled curved bone-and-iron musket stock dropping downward
    const stockRear = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.36), boneMat);
    stockRear.position.set(0, -0.105, 0.16);
    stockRear.rotation.x = 0.24;
    group.add(stockRear);

    const stockNeck = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.22), darkMetalMat);
    stockNeck.position.set(0, -0.048, -0.04);
    group.add(stockNeck);

    // Heavy bronze lockplate & flintlock hammer spur
    const lockplate = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.088, 0.22), bronzeMat);
    lockplate.position.set(0, 0.005, -0.08);
    group.add(lockplate);
    accentMeshes.push(lockplate);

    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.09, 0.034), ironMat);
    hammer.position.set(0.048, 0.068, -0.01);
    hammer.rotation.x = -0.35;
    group.add(hammer);

    // Long tapered octagonal barrel + heat-vented cooling shroud
    const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.42, 8), ironMat);
    barrelRear.rotation.x = Math.PI / 2;
    barrelRear.position.set(0, 0.022, -0.28);
    group.add(barrelRear);

    const barrelBand1 = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.014, 6, 8), bronzeMat);
    barrelBand1.position.set(0, 0.022, -0.26);
    group.add(barrelBand1);

    const barrelBand2 = new THREE.Mesh(new THREE.TorusGeometry(0.059, 0.014, 6, 8), bronzeMat);
    barrelBand2.position.set(0, 0.022, -0.46);
    group.add(barrelBand2);

    // Lower bone ramrod tube
    const ramrod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 6), boneMat);
    ramrod.rotation.x = Math.PI / 2;
    ramrod.position.set(0, -0.032, -0.34);
    group.add(ramrod);

    // Flared gothic lotus-bronze blunderbuss bell muzzle (farther forward so silhouette sings)
    const bellMuzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.058, 0.24, 10), bronzeMat);
    bellMuzzle.rotation.x = Math.PI / 2;
    bellMuzzle.position.set(0, 0.022, -0.61);
    group.add(bellMuzzle);
    accentMeshes.push(bellMuzzle);

    const muzzleLip = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.013, 6, 12), darkMetalMat);
    muzzleLip.position.set(0, 0.022, -0.73);
    group.add(muzzleLip);

    // Bone sight bead
    const sight = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.048, 4), boneMat);
    sight.position.set(0, 0.085, -0.46);
    group.add(sight);

    // Glowing salt-shard chamber ring nested inside muzzle
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf4e3be, side: THREE.DoubleSide });
    const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), coreMat);
    coreMesh.position.set(0, 0.022, -0.65);
    group.add(coreMesh);

    muzzleFlashSprite.position.set(0, 0.022, -0.76);
    muzzleFlashSprite.scale.setScalar(0.95);
    group.add(muzzleFlashSprite);

    // Slight inward/left yaw shows the sculpted barrel, bands, hammer & bell mouth cleanly
    group.rotation.y = 0.14;
    group.rotation.z = -0.04;
    return {
      group,
      muzzlePos: new THREE.Vector3(0, 0.022, -0.76),
      coreMesh,
      coreMat,
      accentMeshes,
      muzzleFlashSprite,
    };
  }

  // KADZIELNICA OGNIA: sculpted gothic flame-thurible relic emitter
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.56, 8), ironMat);
  handle.rotation.x = Math.PI / 2.15;
  handle.position.set(0, -0.075, -0.08);
  group.add(handle);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), boneMat);
  pommel.position.set(0, -0.135, 0.19);
  group.add(pommel);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.08, 8), bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, -0.025, -0.28);
  group.add(collar);

  // Twin curved suspension arms anchored from collar to the censer core
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.028, 0.24), bronzeMat);
    arm.position.set(s * 0.092, 0.005, -0.37);
    arm.rotation.y = -s * 0.38;
    group.add(arm);
    accentMeshes.push(arm);
  }

  // Solid crossed bronze filigree hoops enclosing the blazing ember core
  const hoopA = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.015, 7, 16), bronzeMat);
  hoopA.position.set(0, 0.02, -0.45);
  group.add(hoopA);
  const hoopB = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.015, 7, 16), ironMat);
  hoopB.rotation.y = Math.PI / 2;
  hoopB.position.set(0, 0.02, -0.45);
  group.add(hoopB);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 6, 16), ironMat);
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.set(0, 0.02, -0.45);
  group.add(outerRing);

  const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.11, 6), bronzeMat);
  topCap.position.set(0, 0.165, -0.45);
  group.add(topCap);

  const bottomCap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.09, 6), ironMat);
  bottomCap.rotation.x = Math.PI;
  bottomCap.position.set(0, -0.125, -0.45);
  group.add(bottomCap);

  const coreMat = new THREE.MeshBasicMaterial({ color: 0xff8d2c });
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 1), coreMat);
  coreMesh.position.set(0, 0.02, -0.45);
  group.add(coreMesh);

  muzzleFlashSprite.position.set(0, 0.025, -0.59);
  group.add(muzzleFlashSprite);

  group.rotation.y = 0.09;
  return {
    group,
    muzzlePos: new THREE.Vector3(0, 0.025, -0.59),
    coreMesh,
    coreMat,
    accentMeshes,
    muzzleFlashSprite,
  };
}

export function buildPlayerProjectileMesh(weaponId: WeaponId, isAlt: boolean, evolved: boolean): THREE.Group {
  const g = new THREE.Group();
  const scale = (isAlt ? 1.95 : 1) * (evolved ? 1.32 : 1);

  if (weaponId === 'kusza') {
    const boltScale = (isAlt ? 1.18 : 1) * (evolved ? 1.1 : 1);
    const boltColor = isAlt ? 0xffd27a : evolved ? 0xfff3d4 : 0xe6dac3;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022 * boltScale, 0.022 * boltScale, 0.95 * boltScale, 6),
      new THREE.MeshBasicMaterial({ color: boltColor }),
    );
    shaft.rotation.x = Math.PI / 2;
    g.add(shaft);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.052 * boltScale, 0.28 * boltScale, 4),
      new THREE.MeshBasicMaterial({ color: isAlt ? 0xff8a3c : 0xffb35c }),
    );
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.56 * boltScale;
    g.add(tip);
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * boltScale, 0.014 * boltScale, 0.24 * boltScale),
      new THREE.MeshBasicMaterial({
        color: 0xe04a32,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    fin.position.z = 0.36 * boltScale;
    g.add(fin);
    return g;
  }

  if (weaponId === 'berlo') {
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.2 * scale, 0),
      new THREE.MeshBasicMaterial({ color: 0xebd4ff }),
    );
    g.add(core);
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(0.32 * scale, 0.035 * scale, 5, 14),
      new THREE.MeshBasicMaterial({
        color: 0xb66eff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ringA.rotation.x = Math.PI / 3;
    g.add(ringA);
    return g;
  }

  if (weaponId === 'grimoire' || weaponId === 'lanca') {
    const isLance = weaponId === 'lanca';
    const coreColor = isLance ? (evolved ? 0xffffff : 0xcbe4ff) : evolved ? 0xffb3e6 : 0xb875ff;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry((isLance ? 0.18 : 0.22) * scale, 0),
      new THREE.MeshBasicMaterial({ color: coreColor }),
    );
    if (isLance) core.scale.set(0.7, 0.7, 3.2);
    g.add(core);
    const sigil = new THREE.Mesh(
      new THREE.TorusGeometry((isLance ? 0.26 : 0.36) * scale, 0.034 * scale, 5, 16),
      new THREE.MeshBasicMaterial({
        color: isLance ? 0x8cc2ff : 0xe07a38,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    g.add(sigil);
    const innerSigil = new THREE.Mesh(
      new THREE.TorusGeometry((isLance ? 0.16 : 0.22) * scale, 0.025 * scale, 4, 6),
      new THREE.MeshBasicMaterial({
        color: isLance ? 0xffffff : 0xc285ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerSigil.rotation.y = Math.PI / 4;
    g.add(innerSigil);
    return g;
  }

  if (weaponId === 'gwiazda') {
    const coreColor = isAlt ? 0xffe092 : evolved ? 0xf5beff : 0xcca0ff;
    const auraColor = isAlt ? 0x9c5ce6 : 0x7b3be0;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2 * scale, 0),
      new THREE.MeshBasicMaterial({ color: coreColor }),
    );
    g.add(core);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 * scale, 8, 8),
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    g.add(halo);
    // Twin tilted void rings around star shard
    const r1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.28 * scale, 0.028 * scale, 5, 16),
      new THREE.MeshBasicMaterial({
        color: coreColor,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    r1.rotation.x = Math.PI / 3;
    g.add(r1);
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.11 * scale, 1.25 * scale, 6),
      new THREE.MeshBasicMaterial({
        color: coreColor,
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    tail.rotation.x = Math.PI / 2;
    tail.position.z = 0.7 * scale;
    g.add(tail);
    return g;
  }

  if (weaponId === 'garlacz') {
    const shardColor = isAlt ? 0xff9b38 : evolved ? 0xffdc9a : 0xfff0cc;
    const shard = new THREE.Mesh(
      new THREE.ConeGeometry(0.1 * scale, 0.62 * scale, 5),
      new THREE.MeshBasicMaterial({ color: shardColor }),
    );
    shard.rotation.x = -Math.PI / 2;
    g.add(shard);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 * scale, 7, 7),
      new THREE.MeshBasicMaterial({
        color: isAlt ? 0xff5a20 : 0xe07a38,
        transparent: true,
        opacity: 0.54,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    g.add(glow);
    const streak = new THREE.Mesh(
      new THREE.ConeGeometry(0.055 * scale, 0.9 * scale, 4),
      new THREE.MeshBasicMaterial({
        color: 0xffb866,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    streak.rotation.x = Math.PI / 2;
    streak.position.z = 0.5 * scale;
    g.add(streak);
    return g;
  }

  // Kadzielnica fireball with spiked censer core, glowing ring & comet flame tail
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24 * scale, 0),
    new THREE.MeshBasicMaterial({ color: evolved ? 0xffe48a : 0xffa638 }),
  );
  g.add(core);
  const cage = new THREE.Mesh(
    new THREE.TorusGeometry(0.27 * scale, 0.03 * scale, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0x3b2318 }),
  );
  cage.rotation.y = Math.PI / 2;
  g.add(cage);
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(0.4 * scale, 8, 8),
    new THREE.MeshBasicMaterial({
      color: 0xc83228,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  g.add(aura);
  const fRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.34 * scale, 0.038 * scale, 5, 14),
    new THREE.MeshBasicMaterial({
      color: 0xffd07a,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  g.add(fRing);
  const fTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.19 * scale, 1.15 * scale, 6),
    new THREE.MeshBasicMaterial({
      color: 0xff6e24,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  fTail.rotation.x = Math.PI / 2;
  fTail.position.z = 0.6 * scale;
  g.add(fTail);
  return g;
}

export function buildBurnZoneMesh(): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 20),
    new THREE.MeshBasicMaterial({
      color: 0xc83228,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.06;
  g.add(disc);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.25, 2.68, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff8d2c,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  g.add(ring);
  return g;
}

export interface EnemyMeshPack {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  telegraphRing: THREE.Mesh;
  weakspot?: THREE.Mesh;
  orbitRing?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  censers?: THREE.Object3D[];
  shieldMesh?: THREE.Object3D;
  auraRing?: THREE.Mesh;
}

export function buildEnemyMesh(kind: EnemyKind, textures: ProceduralTextures): EnemyMeshPack {
  const group = new THREE.Group();

  const shadowSize =
    kind === 'przeor'
      ? 3.25
      : kind === 'miniboss'
        ? 2.45
        : kind === 'kat' || kind === 'gigant'
          ? 2.05
          : kind === 'rzeznik' || kind === 'straznik' || kind === 'dzwonnik' || kind === 'ropucha' || kind === 'monolit'
            ? 1.75
            : kind === 'herold'
              ? 1.4
              : kind === 'cherub'
                ? 0.92
                : 1.18;
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(shadowSize, 16),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = kind === 'cherub' ? -3.48 : 0.02;
  group.add(shadow);

  const tRing = new THREE.Mesh(
    new THREE.RingGeometry(shadowSize * 0.72, shadowSize * 0.98, 22),
    new THREE.MeshBasicMaterial({
      color: kind === 'akolita' || kind === 'monolit' || kind === 'zjawa' ? 0x9c5ce6 : kind === 'ropucha' ? 0x56d86e : 0xc83228,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  tRing.rotation.x = -Math.PI / 2;
  tRing.position.y = kind === 'cherub' ? -3.44 : 0.05;
  tRing.visible = false;
  group.add(tRing);

  // Subtle green-patina ground ring displayed when buffed by Herold Zarazy
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(shadowSize * 0.85, shadowSize * 1.12, 20),
    new THREE.MeshBasicMaterial({
      color: 0x5da8a3,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = kind === 'cherub' ? -3.43 : 0.06;
  auraRing.visible = false;
  group.add(auraRing);

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xd4c6ae, roughness: 0.6, metalness: 0.06 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x352e3a, roughness: 0.36, metalness: 0.85 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9c7246, roughness: 0.3, metalness: 0.88 });

  if (kind === 'ropucha') {
    // ROPUCHA MIAZMATU: wide crouched plague toad gargoyle with glowing pustule throat sac
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x263f2a,
      roughness: 0.62,
      metalness: 0.14,
      emissive: 0x102814,
      emissiveIntensity: 0.35,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7eff7a });

    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.18, 10, 8), bodyMat);
    belly.scale.set(1.22, 0.72, 1.05);
    belly.position.y = 0.82;
    group.add(belly);

    // Back plague pustules
    for (const [px, py, pz, pr] of [
      [-0.45, 1.46, -0.25, 0.32],
      [0.42, 1.42, -0.18, 0.28],
      [0, 1.56, -0.52, 0.36],
    ]) {
      const sac = new THREE.Mesh(
        new THREE.SphereGeometry(pr, 7, 7),
        new THREE.MeshBasicMaterial({ color: 0x4ed968 }),
      );
      sac.position.set(px, py, pz);
      group.add(sac);
    }

    // Swollen bioluminescent throat weakspot
    const weakspot = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x8dff9a }),
    );
    weakspot.scale.set(1.15, 0.8, 0.9);
    weakspot.position.set(0, 0.86, 1.05);
    group.add(weakspot);

    // Splayed crouched legs & horned brow
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.82), ironMat);
      leg.position.set(s * 1.12, 0.34, 0.15);
      leg.rotation.y = s * 0.3;
      group.add(leg);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), eyeMat);
      eye.position.set(s * 0.44, 1.42, 0.86);
      group.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 4), boneMat);
      horn.position.set(s * 0.55, 1.65, 0.45);
      horn.rotation.z = -s * 0.4;
      group.add(horn);
    }
    return { group, bodyMat, eyeMat, telegraphRing: tRing, weakspot, auraRing };
  }

  if (kind === 'cherub') {
    // UPADŁY CHERUB: small winged aerial seraph hovering at y=3.5m
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x4a2232,
      roughness: 0.48,
      metalness: 0.35,
      emissive: 0x2a0f1c,
      emissiveIntensity: 0.42,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x84f5ff });

    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 7), bodyMat);
    torso.rotation.x = Math.PI;
    torso.position.y = 0.55;
    group.add(torso);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), boneMat);
    skull.position.y = 1.28;
    group.add(skull);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 5, 5), eyeMat);
      eye.position.set(s * 0.12, 1.3, 0.28);
      group.add(eye);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.08), bronzeMat);
      wing.position.set(s * 0.78, 1.08, -0.18);
      wing.rotation.z = s * 0.35;
      wing.rotation.y = -s * 0.28;
      group.add(wing);
    }

    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 1.72, -0.05);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 5, 16), eyeMat);
    halo.rotation.x = Math.PI / 2.4;
    orbitRing.add(halo);
    group.add(orbitRing);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, orbitRing, auraRing };
  }

  if (kind === 'zjawa') {
    // WIDMOWY SKRYTOBÓJCA: tall slender obsidian phantom with twin curved crimson scythes
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e1129,
      roughness: 0.42,
      metalness: 0.35,
      emissive: 0x451268,
      emissiveIntensity: 0.5,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe68aff });

    const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, 2.05, 8), bodyMat);
    cloak.position.y = 1.05;
    group.add(cloak);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.72, 6), ironMat);
    hood.position.y = 2.25;
    group.add(hood);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.12), eyeMat);
    visor.position.set(0, 2.08, 0.26);
    group.add(visor);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.45, 1.65, 0.1);
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.26), new THREE.MeshBasicMaterial({ color: 0xc83228 }));
    bladeR.position.set(0, -0.25, 0.45);
    bladeR.rotation.x = 0.75;
    rightArm.add(bladeR);
    group.add(rightArm);

    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.24), new THREE.MeshBasicMaterial({ color: 0xc83228 }));
    bladeL.position.set(-0.46, 1.4, 0.48);
    bladeL.rotation.x = 0.68;
    group.add(bladeL);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, auraRing };
  }

  if (kind === 'monolit') {
    // OŻYWIONY RELIKWIARZ: tall floating obsidian obelisk with 3 orbiting rune shields
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1c1724,
      roughness: 0.34,
      metalness: 0.8,
      emissive: 0x26103a,
      emissiveIntensity: 0.45,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc47cff });

    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), bodyMat);
    spire.scale.set(0.75, 1.72, 0.75);
    spire.position.y = 2.05;
    group.add(spire);

    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: 0xebcbff }),
    );
    weakspot.position.set(0, 2.15, 0.68);
    group.add(weakspot);

    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 2.05, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.25, 0.14), bronzeMat);
      plate.position.set(Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35);
      plate.lookAt(0, 0, 0);
      orbitRing.add(plate);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.18), eyeMat);
      rune.position.copy(plate.position);
      rune.lookAt(0, 0, 0);
      orbitRing.add(rune);
    }
    group.add(orbitRing);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, weakspot, orbitRing, auraRing };
  }

  if (kind === 'kultysta') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x521d23, roughness: 0.84, metalness: 0.08 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff8b30 });

    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.88, 8), bodyMat);
    robe.position.y = 0.94;
    group.add(robe);

    const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.56, 8), ironMat);
    mantle.position.y = 1.66;
    group.add(mantle);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.76, 7), bodyMat);
    torso.position.y = 1.42;
    group.add(torso);

    // Bone rib-cage harness & glowing cultist chest sigil
    for (let rb = 0; rb < 2; rb++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.036, 5, 10, Math.PI * 1.1), boneMat);
      rib.position.set(0, 1.32 + rb * 0.22, 0.08);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -0.15;
      group.add(rib);
    }

    // Bone plague mask visage
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), boneMat);
    head.position.y = 2.06;
    group.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), boneMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 2.02, 0.29);
    group.add(beak);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.76, 7), bodyMat);
    hood.position.set(0, 2.34, -0.06);
    hood.rotation.x = -0.26;
    group.add(hood);

    const crownSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
    crownSigil.position.set(0, 2.35, 0.19);
    group.add(crownSigil);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeMat);
      eye.position.set(s * 0.11, 2.08, 0.23);
      group.add(eye);
    }

    // Articulated right weapon arm with curved sacrificial blade & glowing ember edge
    const rightArm = new THREE.Group();
    rightArm.position.set(0.46, 1.62, 0.08);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 6), bodyMat);
    sleeve.position.set(0, -0.16, 0.22);
    sleeve.rotation.x = Math.PI / 3;
    rightArm.add(sleeve);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.095, 1.15, 4), ironMat);
    blade.position.set(0, -0.08, 0.76);
    blade.rotation.x = Math.PI / 2.2;
    rightArm.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.75), eyeMat);
    edge.position.set(0, -0.04, 0.82);
    rightArm.add(edge);
    group.add(rightArm);

    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.56, 6), bodyMat);
    leftArm.position.set(-0.46, 1.38, 0.12);
    leftArm.rotation.z = 0.25;
    leftArm.rotation.x = 0.28;
    group.add(leftArm);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, auraRing };
  }

  if (kind === 'akolita') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b1f58, roughness: 0.68, metalness: 0.22 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc285ff });

    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.1, 8), bodyMat);
    robe.position.y = 1.48;
    group.add(robe);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 6, 8), bronzeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.28;
    group.add(collar);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8), boneMat);
    head.position.y = 2.66;
    group.add(head);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 6), bodyMat);
    hood.position.set(0, 2.95, -0.08);
    hood.rotation.x = -0.18;
    group.add(hood);

    // Shoulder wing plates & rear arcane shard arc
    for (const s of [-1, 1]) {
      const wingPlate = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.88, 4), bronzeMat);
      wingPlate.position.set(s * 0.56, 2.35, -0.14);
      wingPlate.rotation.z = -s * 0.72;
      wingPlate.rotation.x = -0.25;
      group.add(wingPlate);
    }
    for (const s of [-1, 0, 1]) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
      shard.position.set(s * 0.36, 3.08 - Math.abs(s) * 0.16, -0.32);
      group.add(shard);
    }

    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), eyeMat);
    eye.position.set(0, 2.66, 0.26);
    group.add(eye);

    // Floating counter-rotating twin rune rings around torso
    const orbitRing = new THREE.Group();
    orbitRing.position.y = 2.05;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 6, 20), eyeMat);
    r1.rotation.x = Math.PI / 2.6;
    orbitRing.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 6, 18), bronzeMat);
    r2.rotation.y = Math.PI / 2.8;
    orbitRing.add(r2);
    group.add(orbitRing);

    // Ornate floating censer staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 2.4, 6), ironMat);
    staff.position.set(0.62, 1.9, 0.18);
    group.add(staff);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), eyeMat);
    orb.position.set(0.62, 3.2, 0.18);
    group.add(orb);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, orbitRing, auraRing };
  }

  if (kind === 'rzeznik') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x62241e, roughness: 0.76, metalness: 0.16 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff462d });

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.56), ironMat);
      leg.position.set(s * 0.34, 0.52, 0);
      group.add(leg);
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.38, 0.94), bodyMat);
    torso.position.y = 1.65;
    group.add(torso);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.12), ironMat);
    apron.position.set(0, 1.25, 0.48);
    group.add(apron);

    // Crossed heavy iron chain harness across torso
    for (const s of [-1, 1]) {
      const harness = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.08), bronzeMat);
      harness.position.set(0, 1.68, 0.5);
      harness.rotation.z = s * 0.62;
      group.add(harness);
    }

    // Massive spiked bone pauldrons
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), boneMat);
      pauldron.position.set(s * 0.9, 2.22, 0);
      group.add(pauldron);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 5), ironMat);
      spike.position.set(s * 1.1, 2.65, 0);
      spike.rotation.z = -s * 0.5;
      group.add(spike);
    }

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.58), boneMat);
    head.position.set(0, 2.58, 0.12);
    group.add(head);

    // Curved ram horns
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.56, 5), ironMat);
      horn.position.set(s * 0.38, 2.86, 0.08);
      horn.rotation.z = -s * 0.85;
      group.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), eyeMat);
      eye.position.set(s * 0.14, 2.58, 0.42);
      group.add(eye);
    }

    const rightArm = new THREE.Group();
    rightArm.position.set(0.98, 1.95, 0.15);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 6), bodyMat);
    armMesh.position.set(0, -0.35, 0.25);
    armMesh.rotation.x = 0.5;
    rightArm.add(armMesh);
    const cleaver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.48), ironMat);
    cleaver.position.set(0, -0.45, 0.72);
    cleaver.rotation.x = 0.65;
    rightArm.add(cleaver);
    // Serrated jagged teeth along cleaver spine
    for (let t = 0; t < 3; t++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 4), boneMat);
      tooth.position.set(0, -0.82 + t * 0.38, 1.02 - t * 0.18);
      tooth.rotation.x = 1.45;
      rightArm.add(tooth);
    }
    group.add(rightArm);

    // Bright glowing weakspot crystal on upper chest AND back for clear FPS readability
    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0xffb347 }),
    );
    weakspot.position.set(0, 1.95, 0.56);
    group.add(weakspot);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, weakspot, rightArm, auraRing };
  }

  if (kind === 'upior') {
    // UPIÓR ZAĆMIENIA: spectral teleporting hooded phantom with twin crescent blades
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x2d4e66,
      emissive: 0x1e4a66,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.3,
      transparent: true,
      opacity: 0.78,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x8ef5f0 });

    const shroud = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.9, 6, 1, true), bodyMat);
    shroud.position.y = 1.4;
    group.add(shroud);

    // Floating wispy tattered tails
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 4), bodyMat);
      tail.rotation.x = Math.PI;
      tail.position.set(Math.cos(a) * 0.38, 0.45, Math.sin(a) * 0.38);
      group.add(tail);
    }

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.92, 6), bodyMat);
    hood.position.set(0, 2.55, -0.05);
    hood.rotation.x = -0.22;
    group.add(hood);

    const skull = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), boneMat);
    skull.position.set(0, 2.28, 0.08);
    group.add(skull);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eye.position.set(s * 0.1, 2.31, 0.27);
      group.add(eye);
      // Floating crescent void blade arms
      const blade = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 5, 10, Math.PI * 1.15), eyeMat);
      blade.position.set(s * 0.68, 1.85, 0.25);
      blade.rotation.z = s > 0 ? -0.6 : Math.PI + 0.6;
      group.add(blade);
    }

    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 2.45, -0.15);
    const diamond = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 4, 4), eyeMat);
    orbitRing.add(diamond);
    group.add(orbitRing);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, orbitRing, auraRing };
  }

  if (kind === 'herold') {
    // HEROLD ZARAZY: tall hunched plague-bearer with swinging toxic lantern staff
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x263f38,
      emissive: 0x102820,
      emissiveIntensity: 0.45,
      roughness: 0.78,
      metalness: 0.18,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x79e696 });

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.82, 2.15, 7), bodyMat);
    robe.position.y = 1.07;
    group.add(robe);

    const hunch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), ironMat);
    hunch.position.set(0, 2.02, -0.15);
    hunch.scale.set(1.1, 0.9, 1.0);
    group.add(hunch);

    // Glowing toxic chest vents
    for (const s of [-0.18, 0, 0.18]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.12), eyeMat);
      vent.position.set(s, 1.75, 0.45);
      group.add(vent);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), boneMat);
    head.position.set(0, 2.38, 0.25);
    group.add(head);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.82, 6), bodyMat);
    hood.position.set(0, 2.66, 0.08);
    hood.rotation.x = 0.22;
    group.add(hood);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eye.position.set(s * 0.11, 2.4, 0.48);
      group.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.56, 5), boneMat);
      horn.position.set(s * 0.32, 2.75, 0.12);
      horn.rotation.z = -s * 0.55;
      group.add(horn);
    }

    // Crooked lantern staff + glowing toxic censer hanging in front
    const rightArm = new THREE.Group();
    rightArm.position.set(0.68, 1.9, 0.12);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.85, 6), ironMat);
    staff.position.set(0, 0.15, 0.18);
    staff.rotation.x = 0.18;
    rightArm.add(staff);
    const lanternCage = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), bronzeMat);
    lanternCage.position.set(0, 1.25, 0.62);
    lanternCage.material = new THREE.MeshStandardMaterial({
      color: 0x79e696,
      emissive: 0x4ad676,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    rightArm.add(lanternCage);
    group.add(rightArm);

    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 1.65, 0);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.032, 5, 16), eyeMat);
    r.rotation.x = Math.PI / 2;
    orbitRing.add(r);
    group.add(orbitRing);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, orbitRing, auraRing };
  }

  if (kind === 'straznik') {
    // STRAŻNIK POPIOŁU: armored sentinel carrying a curved bone-and-iron tower shield
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b3036, roughness: 0.44, metalness: 0.72 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffa042 });

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.48), ironMat);
      leg.position.set(s * 0.3, 0.52, 0);
      group.add(leg);
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.25, 0.78), bodyMat);
    torso.position.y = 1.6;
    group.add(torso);

    const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 0.16), bronzeMat);
    chestTrim.position.set(0, 1.75, 0.4);
    group.add(chestTrim);

    // Armored helm with glowing visor slit & crimson plume
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.58, 7), ironMat);
    helm.position.set(0, 2.48, 0.05);
    group.add(helm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.12), eyeMat);
    visor.position.set(0, 2.48, 0.31);
    group.add(visor);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 4), new THREE.MeshStandardMaterial({ color: 0xb02820, roughness: 0.8 }));
    crest.position.set(0, 2.95, -0.05);
    crest.rotation.x = -0.35;
    group.add(crest);

    // Armored shoulder plates for Sentinel
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.62), bronzeMat);
      sh.position.set(s * 0.76, 2.15, 0);
      sh.rotation.z = -s * 0.22;
      group.add(sh);
    }

    // Iconic front bone-and-iron tower shield reducing frontal damage
    const shieldMesh = new THREE.Group();
    shieldMesh.position.set(-0.32, 1.48, 0.86);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.92, 0.16), boneMat);
    shieldMesh.add(slab);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.04, 0.1), ironMat);
    frame.position.z = -0.04;
    shieldMesh.add(frame);
    const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bronzeMat);
    boss.position.z = 0.12;
    shieldMesh.add(boss);
    for (const sx of [-0.42, 0.42]) {
      for (const sy of [-0.62, 0.62]) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 4), ironMat);
        sp.rotation.x = Math.PI / 2;
        sp.position.set(sx, sy, 0.18);
        shieldMesh.add(sp);
      }
    }
    group.add(shieldMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.82, 1.85, 0.12);
    const halberdShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.25, 6), ironMat);
    halberdShaft.position.set(0, -0.1, 0.45);
    halberdShaft.rotation.x = Math.PI / 2.25;
    rightArm.add(halberdShaft);
    const headBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.42), bronzeMat);
    headBlade.position.set(0, -0.02, 1.48);
    rightArm.add(headBlade);
    group.add(rightArm);

    // Back glowing weakspot core (rewards flanking!)
    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0xffb347 }),
    );
    weakspot.position.set(0, 1.85, -0.52);
    group.add(weakspot);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, shieldMesh, weakspot, auraRing };
  }

  if (kind === 'dzwonnik') {
    // DZWONNIK ZAĆMIENIA: hunched bronze bell-ringer sending Sanity shockwaves
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.72, metalness: 0.36 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd066 });

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.88, 2.15, 8), bodyMat);
    robe.position.y = 1.07;
    group.add(robe);

    const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.82, 8), bronzeMat);
    mantle.position.y = 2.02;
    group.add(mantle);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.92, 6), ironMat);
    hood.position.set(0, 2.66, 0.08);
    hood.rotation.x = 0.25;
    group.add(hood);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), eyeMat);
      eye.position.set(s * 0.12, 2.4, 0.38);
      group.add(eye);
    }

    // Oversized hanging cracked bronze bell carried on curved iron yoke
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.08, 6, 16, Math.PI), ironMat);
    yoke.position.set(0, 2.55, 0.52);
    group.add(yoke);

    const rightArm = new THREE.Group();
    rightArm.position.set(0, 2.55, 0.86);
    const bellPts = [
      new THREE.Vector2(0.0, 0.65),
      new THREE.Vector2(0.28, 0.52),
      new THREE.Vector2(0.46, 0.05),
      new THREE.Vector2(0.68, -0.45),
      new THREE.Vector2(0.58, -0.48),
    ];
    const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 14), bronzeMat);
    bell.position.y = -0.35;
    rightArm.add(bell);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), eyeMat);
    clapper.position.y = -0.88;
    rightArm.add(clapper);
    group.add(rightArm);

    const orbitRing = new THREE.Group();
    orbitRing.position.y = 1.95;
    const chime = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.036, 5, 20), eyeMat);
    chime.rotation.x = Math.PI / 2;
    orbitRing.add(chime);
    group.add(orbitRing);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, orbitRing, auraRing };
  }

  if (kind === 'pijawka') {
    // PIJAWKA PUSTKI: low floating lamprey void horror with splayed tentacles
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x2c1442,
      emissive: 0x200a36,
      emissiveIntensity: 0.6,
      roughness: 0.35,
      metalness: 0.25,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe38aff });

    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), bodyMat);
    body.scale.set(1.0, 0.78, 1.38);
    body.position.set(0, 1.32, -0.05);
    group.add(body);

    // Glowing toothed circular maw facing forward
    const mawRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 12), boneMat);
    mawRing.position.set(0, 1.32, 0.72);
    group.add(mawRing);
    const mawCore = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), eyeMat);
    mawCore.position.set(0, 1.32, 0.73);
    group.add(mawCore);

    // 6 sweeping tentacles
    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 1.28, -0.4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.085, 1.05, 5), bodyMat);
      tent.rotation.x = -Math.PI / 2 - 0.2;
      tent.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.32, -0.42);
      tent.rotation.z = a;
      orbitRing.add(tent);
    }
    group.add(orbitRing);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, orbitRing, auraRing };
  }

  if (kind === 'kat') {
    // KAT POPIOŁÓW: towering iron-masked executioner throwing jumpable ember waves
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x2a1f24,
      roughness: 0.48,
      metalness: 0.65,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff6e24 });

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.22, 0.56), ironMat);
      leg.position.set(s * 0.38, 0.61, 0);
      group.add(leg);
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.55, 0.96), bodyMat);
    torso.position.y = 1.98;
    group.add(torso);

    // Burning spiked iron collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 6, 10), ironMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.75;
    group.add(collar);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), eyeMat);
      sp.position.set(Math.cos(a) * 0.72, 2.95, Math.sin(a) * 0.72);
      group.add(sp);
    }

    // Iron cage executioner helm
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.76, 6), ironMat);
    helm.position.set(0, 3.16, 0.06);
    group.add(helm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.1), eyeMat);
    visor.position.set(0, 3.16, 0.38);
    group.add(visor);

    // Flaming chained flail arm
    const rightArm = new THREE.Group();
    rightArm.position.set(1.06, 2.25, 0.18);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.5, 6), ironMat);
    handle.rotation.x = Math.PI / 2.2;
    handle.position.set(0, -0.25, 0.55);
    rightArm.add(handle);
    const flailHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), eyeMat);
    flailHead.position.set(0, -0.45, 1.48);
    rightArm.add(flailHead);
    group.add(rightArm);

    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd066 }),
    );
    weakspot.position.set(0, 2.15, 0.58);
    group.add(weakspot);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, weakspot, auraRing };
  }

  if (kind === 'stonoga') {
    // Abyssal Centipede head (body segments follow trail history inside engine.ts)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x3b1a52,
      roughness: 0.45,
      metalness: 0.35,
      emissive: 0x1c082a,
      emissiveIntensity: 0.45,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe68aff });
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), bodyMat);
    head.scale.set(1.12, 0.85, 1.35);
    head.position.y = 1.15;
    group.add(head);
    for (const s of [-1, 1]) {
      const mandible = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.95, 5),
        new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.55 }),
      );
      mandible.rotation.x = Math.PI / 2;
      mandible.rotation.z = s * -0.45;
      mandible.position.set(s * 0.58, 0.98, 1.18);
      group.add(mandible);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), eyeMat);
      eye.position.set(s * 0.48, 1.38, 0.88);
      group.add(eye);
    }
    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    );
    weakspot.position.set(0, 1.75, 0.35);
    group.add(weakspot);
    return { group, bodyMat, eyeMat, telegraphRing: tRing, weakspot };
  }

  if (kind === 'gigant') {
    // Towering Basalt & Bone Colossus (~4.3m tall) with massive cleaver arm & exposed ember core
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x352c36,
      roughness: 0.72,
      metalness: 0.35,
      emissive: 0x220c08,
      emissiveIntensity: 0.32,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff7034 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.35, 1.35), bodyMat);
    torso.position.y = 2.4;
    group.add(torso);
    // Glowing magma fissures & iron shoulder chain cuffs
    for (let f = 0; f < 3; f++) {
      const fissure = new THREE.Mesh(new THREE.BoxGeometry(1.45 - f * 0.2, 0.09, 1.42), eyeMat);
      fissure.position.set(0, 1.78 + f * 0.55, 0);
      fissure.rotation.z = (f % 2 === 0 ? 1 : -1) * 0.14;
      group.add(fissure);
    }
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.78), bodyMat);
      leg.position.set(s * 0.65, 0.68, 0);
      group.add(leg);
      const pauldron = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.68, 0),
        new THREE.MeshStandardMaterial({ color: 0xd8cab0, roughness: 0.6 }),
      );
      pauldron.position.set(s * 1.42, 3.35, 0);
      group.add(pauldron);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 5), ironMat);
      horn.position.set(s * 1.65, 3.85, 0);
      horn.rotation.z = -s * 0.35;
      group.add(horn);
    }
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.85, 6), bodyMat);
    head.position.y = 3.95;
    group.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.25), eyeMat);
    visor.position.set(0, 3.98, 0.45);
    group.add(visor);
    const rightArm = new THREE.Group();
    rightArm.position.set(1.55, 3.1, 0);
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.05, 0.58), bodyMat);
    armMesh.position.y = -0.85;
    rightArm.add(armMesh);
    const cleaver = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 2.75, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xa67c4e, metalness: 0.85, roughness: 0.3 }),
    );
    cleaver.position.set(0, -1.85, 0.9);
    cleaver.rotation.x = 0.65;
    rightArm.add(cleaver);
    group.add(rightArm);
    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshBasicMaterial({ color: 0xffa638 }),
    );
    weakspot.position.set(0, 2.45, 0.78);
    group.add(weakspot);
    return { group, bodyMat, eyeMat, telegraphRing: tRing, rightArm, weakspot };
  }

  if (kind === 'miniboss') {
    // Stage 3 Mini-Boss: RZEŹNIK-INKWIZYTOR (~4.1m tall)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x48161a,
      roughness: 0.65,
      metalness: 0.28,
      emissive: 0x2a0808,
      emissiveIntensity: 0.45,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b24 });

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.4, 0.72), ironMat);
      leg.position.set(s * 0.48, 0.7, 0);
      group.add(leg);
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.95, 1.25), bodyMat);
    torso.position.y = 2.35;
    group.add(torso);

    const breastplate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.25, 0.24), bronzeMat);
    breastplate.position.set(0, 2.6, 0.62);
    group.add(breastplate);
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.92 - r * 0.14, 0.14, 0.32), boneMat);
      rib.position.set(0, 2.18 + r * 0.38, 0.68);
      group.add(rib);
    }

    // Twin shoulder skull trophies with iron spikes
    for (const s of [-1, 1]) {
      const skullTro = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), boneMat);
      skullTro.position.set(s * 1.28, 3.22, 0.12);
      group.add(skullTro);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 5), ironMat);
      spike.position.set(s * 1.52, 3.72, 0);
      spike.rotation.z = -s * 0.45;
      group.add(spike);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), boneMat);
    head.position.set(0, 3.75, 0.12);
    group.add(head);

    // Flaming iron inquisitor crown halo
    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 3.95, -0.2);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 18), bronzeMat);
    orbitRing.add(halo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 4), eyeMat);
      sp.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      sp.rotation.z = a - Math.PI / 2;
      orbitRing.add(sp);
    }
    group.add(orbitRing);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), eyeMat);
      eye.position.set(s * 0.18, 3.76, 0.48);
      group.add(eye);
    }

    // Giant executioner greatsword/cleaver
    const rightArm = new THREE.Group();
    rightArm.position.set(1.38, 2.7, 0.2);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 0.62), ironMat);
    blade.position.set(0, -0.35, 0.9);
    blade.rotation.x = 0.72;
    rightArm.add(blade);
    const edgeGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 2.4, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xff7728 }),
    );
    edgeGlow.position.set(0, -0.35, 1.2);
    edgeGlow.rotation.x = 0.72;
    rightArm.add(edgeGlow);
    group.add(rightArm);

    const weakspot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xff9b38 }),
    );
    weakspot.position.set(0, 2.45, 0.85);
    group.add(weakspot);

    return { group, bodyMat, eyeMat, telegraphRing: tRing, weakspot, orbitRing, rightArm, auraRing };
  }

  // Final Boss: PRZEOR ZGNILIZNY (~5.8m tall)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3a141d,
    roughness: 0.72,
    metalness: 0.22,
    emissive: 0x26060b,
    emissiveIntensity: 0.42,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b24 });

  const baseRobe = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.95, 3.65, 10), bodyMat);
  baseRobe.position.y = 1.82;
  group.add(baseRobe);

  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.45, 1.65), ironMat);
  shoulders.position.y = 3.65;
  group.add(shoulders);

  // Sculpted ossuary ribcage & armored liturgical belt over Prior torso
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.45 - r * 0.18, 0.18, 0.42), boneMat);
    rib.position.set(0, 2.15 + r * 0.42, 0.92);
    group.add(rib);
  }
  const beltSigil = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.14, 6, 12), bronzeMat);
  beltSigil.rotation.x = Math.PI / 2;
  beltSigil.position.y = 1.65;
  group.add(beltSigil);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.64, 12, 10), boneMat);
  skull.position.y = 4.6;
  group.add(skull);

  // Tall split gothic bishop miter crown
  const miter = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.05, 6), ironMat);
  miter.position.y = 5.85;
  group.add(miter);

  const orbitRing = new THREE.Group();
  orbitRing.position.set(0, 5.05, -0.45);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.1, 8, 24), bronzeMat);
  orbitRing.add(halo);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 4), bronzeMat);
    sp.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
    sp.rotation.z = a - Math.PI / 2;
    orbitRing.add(sp);
  }
  group.add(orbitRing);

  const weakspot = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.5, 0),
    new THREE.MeshBasicMaterial({ color: 0xffa63d }),
  );
  weakspot.position.set(0, 3.28, 0.98);
  group.add(weakspot);

  const censers: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
    eye.position.set(s * 0.25, 4.62, 0.56);
    group.add(eye);
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85, 5), bronzeMat);
    wing.position.set(s * 1.95, 4.35, -0.2);
    wing.rotation.z = -s * 0.55;
    group.add(wing);
    const censer = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), bronzeMat);
    censer.position.set(s * 2.05, 3.1, 0.65);
    group.add(censer);
    censers.push(censer);
  }

  return { group, bodyMat, eyeMat, telegraphRing: tRing, weakspot, orbitRing, censers, auraRing };
}

export function buildBlightPoolMesh(): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 22),
    new THREE.MeshBasicMaterial({
      color: 0x3ec96b,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;
  g.add(disc);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.85, 3.25, 24),
    new THREE.MeshBasicMaterial({
      color: 0x79e696,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  return g;
}

export function buildAshHazardMesh(): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 22),
    new THREE.MeshBasicMaterial({
      color: 0xc83228,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.065;
  g.add(disc);
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(0.1, 18),
    new THREE.MeshBasicMaterial({
      color: 0xff8b30,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.07;
  g.add(inner);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.55, 2.86, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff7034,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.075;
  g.add(ring);
  return g;
}

export function buildFloorRingVfxMesh(colorHex: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1.0, 28),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.14;
  return mesh;
}

export function buildPickupMesh(kind: 'hp' | 'light' | 'sanity'): THREE.Group {
  const g = new THREE.Group();
  const color = kind === 'hp' ? 0xc83228 : kind === 'light' ? 0xe07a38 : 0x5da8a3;
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.5,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), mat);
  core.position.y = 0.85;
  g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 6, 16), mat);
  ring.position.y = 0.85;
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  return g;
}

export function buildVortexMesh(): { group: THREE.Group; mat: THREE.ShaderMaterial; core: THREE.Mesh } {
  const group = new THREE.Group();
  const mat = createVortexShader();
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), mat);
  disc.rotation.x = -Math.PI / 2;
  group.add(disc);
  const bill = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), mat);
  group.add(bill);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x0b0214 }),
  );
  group.add(core);
  return { group, mat, core };
}

export function buildEmberWaveMesh(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.38, 36),
    new THREE.MeshBasicMaterial({
      color: 0xff5a22,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.36;
  return mesh;
}

export function buildScorchDecalMesh(textures: ProceduralTextures): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.scorchMap,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.042;
  return mesh;
}

export function buildCentipedeSegmentMesh(idx: number): THREE.Mesh {
  const scale = Math.max(0.42, 0.92 - idx * 0.068);
  const mat = new THREE.MeshStandardMaterial({
    color: idx % 2 === 0 ? 0x451d60 : 0x2c123d,
    roughness: 0.48,
    metalness: 0.3,
    emissive: 0x3b1256,
    emissiveIntensity: 0.35,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(scale, 8, 7), mat);
  m.scale.set(1.12, 0.78, 1.0);
  m.position.y = 0.95;
  return m;
}

export function buildLanceBeamMesh(from: THREE.Vector3, to: THREE.Vector3, colorHex: number): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = Math.max(0.5, dir.length());
  const geo = new THREE.CylinderGeometry(0.065, 0.14, len, 6, 1, true);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.lookAt(to);
  return mesh;
}

export function buildShrineMesh(kind: ShrineKind): { group: THREE.Group; orb: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const color = kind === 'krew' ? 0xc83228 : kind === 'lampa' ? 0xffb347 : 0x9c5ce6;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.72, 1.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2330, roughness: 0.72, metalness: 0.35 }),
  );
  base.position.y = 0.68;
  group.add(base);

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.35, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.34, metalness: 0.82 }),
  );
  basin.position.y = 1.46;
  group.add(basin);

  const orb = new THREE.Mesh(
    kind === 'krew'
      ? new THREE.OctahedronGeometry(0.32, 0)
      : kind === 'lampa'
        ? new THREE.DodecahedronGeometry(0.3, 0)
        : new THREE.CylinderGeometry(0.22, 0.22, 0.52, 6),
    new THREE.MeshBasicMaterial({ color }),
  );
  orb.position.y = 2.08;
  group.add(orb);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 2.05, 24),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  return { group, orb, ring };
}

export function buildLightningArcMesh(from: THREE.Vector3, to: THREE.Vector3, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const segments = 6;
  const dir = new THREE.Vector3().subVectors(to, from);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().copy(from).addScaledVector(dir, t);
    if (i > 0 && i < segments) {
      p.x += (Math.random() - 0.5) * 0.72;
      p.y += (Math.random() - 0.5) * 0.58;
      p.z += (Math.random() - 0.5) * 0.72;
    }
    pts.push(p);
  }
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < segments; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const segVec = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(0.08, segVec.length());
    const segGeo = new THREE.CylinderGeometry(0.055, 0.055, len, 5, 1, true);
    segGeo.rotateX(Math.PI / 2);
    const segMesh = new THREE.Mesh(segGeo, mat);
    segMesh.position.copy(a).addScaledVector(segVec, 0.5);
    segMesh.lookAt(b);
    g.add(segMesh);
  }
  return g;
}

export function buildHitImpactRingMesh(colorHex: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.52, 16),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

export function buildBloodSplatDecalMesh(textures: ProceduralTextures): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.MeshBasicMaterial({
      map: textures.bloodSplatMap,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.036;
  return mesh;
}

export function buildImpactMarkMesh(textures: ProceduralTextures, colorHex = 0xffffff): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: textures.impactMarkMap,
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
}

export function buildEmbeddedBoltMesh(evolved: boolean): THREE.Group {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0xd8cab0,
    roughness: 0.5,
    metalness: 0.15,
  });
  const tipMat = new THREE.MeshBasicMaterial({
    color: evolved ? 0xffd27a : 0xff9b48,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 5), shaftMat);
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), tipMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.38;
  g.add(tip);
  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), tipMat);
  fletch.position.z = -0.3;
  g.add(fletch);
  return g;
}

export function buildRelicChestMesh(): { group: THREE.Group; lid: THREE.Group; crystal: THREE.Mesh } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2319, roughness: 0.74, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xa67c4e, roughness: 0.34, metalness: 0.82 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 1.05), woodMat);
  body.position.y = 0.41;
  group.add(body);

  for (const s of [-0.52, 0.52]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 1.12), trimMat);
    band.position.set(s, 0.43, 0);
    group.add(band);
  }

  const lid = new THREE.Group();
  lid.position.set(0, 0.82, -0.5);
  const lidArch = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.56, 8, 1, false, 0, Math.PI), woodMat);
  lidArch.rotation.z = Math.PI / 2;
  lidArch.position.set(0, 0, 0.5);
  lid.add(lidArch);
  group.add(lid);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat);
  crystal.position.set(0, 1.25, 0.38);
  group.add(crystal);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.65, 22),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  group.add(halo);

  return { group, lid, crystal };
}

export function buildConsecrationZoneMesh(): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(4.6, 28),
    new THREE.MeshBasicMaterial({
      color: 0x5da8a3,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;
  group.add(disc);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.7, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  group.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.4, 7.5, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  pillar.position.y = 3.75;
  group.add(pillar);

  return { group, ring };
}

export function buildVoidRiftMesh(): { group: THREE.Group; core: THREE.Mesh } {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.35, 24),
    new THREE.MeshBasicMaterial({
      color: 0xb77cff,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  group.add(ring);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.92, 0),
    new THREE.MeshBasicMaterial({ color: 0xc285ff }),
  );
  core.scale.set(0.65, 2.2, 0.65);
  core.position.y = 2.05;
  group.add(core);

  return { group, core };
}

export function buildSupplyUrnMesh(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b313e, roughness: 0.72, metalness: 0.25 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc6964b, roughness: 0.34, metalness: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.96, 8), stoneMat);
  body.position.y = 0.48;
  g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 12), trimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.96;
  g.add(rim);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.32, 8), trimMat);
  cap.position.y = 1.12;
  g.add(cap);
  const ember = new THREE.Mesh(
    new THREE.TorusGeometry(0.43, 0.035, 5, 12),
    new THREE.MeshBasicMaterial({ color: 0xff8b30 }),
  );
  ember.rotation.x = Math.PI / 2;
  ember.position.y = 0.56;
  g.add(ember);
  return g;
}



import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EldritchAudio } from './audio';
import {
  ArenaBuild,
  buildAshHazardMesh,
  buildBlightPoolMesh,
  buildBloodSplatDecalMesh,
  buildBurnZoneMesh,
  buildCathedralArena,
  buildCentipedeSegmentMesh,
  buildConsecrationZoneMesh,
  buildEmbeddedBoltMesh,
  buildEmberWaveMesh,
  buildEnemyMesh,
  buildFloorRingVfxMesh,
  buildHitImpactRingMesh,
  buildImpactMarkMesh,
  buildLanceBeamMesh,
  buildLightningArcMesh,
  buildPickupMesh,
  buildPlayerProjectileMesh,
  buildRelicChestMesh,
  buildScorchDecalMesh,
  buildSealShrine,
  buildShrineMesh,
  buildSupplyUrnMesh,
  buildVoidRiftMesh,
  buildVortexMesh,
  buildWeaponViewModel,
  WeaponViewPack,
} from './models';
import {
  advanceBestScore,
  applyIncomingDamage,
  applyMetaGain,
  ARENA_RADIUS,
  ArmorShardVariant,
  BELL_TYPES,
  buyMetaUpgrade,
  chargeBell,
  chargeTransmutation,
  CLASSES,
  computeAshesEarned,
  computeAtmosphericFogParams,
  computeCritChance,
  computeDamage,
  DEFAULT_META,
  DIFFICULTIES,
  emptyStatuses,
  EYE_BEAM_RADIUS,
  getActiveResonances,
  getComboLabel,
  getEnemyImpactMaterial,
  getStageConfig,
  MAX_ACTIVE_ATTACKERS,
  MAX_NORMAL_ENEMIES,
  NEUTRAL_RESOLVE,
  PACT_MAP,
  pickPerkChoices,
  pickWaveEnemyKind,
  powerXpRequired,
  rollEnemyPrefix,
  rollResolveTest,
  rollStageAnomaly,
  sampleArenaGroundHeight,
  STAGE_ANOMALY_MAP,
  sumPerkModifiers,
  tickSanityAndLight,
  tickStatuses,
  TOTAL_STAGES,
  WEAPON_ORDER,
  WEAPONS,
} from './rules';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  ArenaEventMode,
  BellType,
  ClassId,
  CutsceneKind,
  CutsceneState,
  DifficultyId,
  EnemyKind,
  EnemyPrefixDef,
  FloatingDamageNumber,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MapEventKind,
  MetaProgress,
  MetaUpgradeId,
  PactId,
  PerkDef,
  RadarEntity,
  ResolveState,
  RunSummary,
  ShrineKind,
  StageAnomalyDef,
  StatusEffects,
  StatusType,
  UrnChoice,
  WeaponId,
  WorldEnemyBar,
} from './types';

// Module-scope scratch math objects (zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _color = new THREE.Color();

const MAX_PARTICLES = 260;
const BEST_SCORE_KEY = 'gwiazda_popiolu_best_score';
const META_KEY = 'gwiazda_popiolu_meta';
const META_SLOT_A = 'gwiazda_popiolu_meta_v2_a';
const META_SLOT_B = 'gwiazda_popiolu_meta_v2_b';
const MAX_ATTACK_TOKENS = MAX_ACTIVE_ATTACKERS;
const EYE_GAZE_RADIUS = 4.75;

function computeBaseFov(aspect: number): number {
  if (aspect < 1.25) return 82;
  if (aspect > 2.05) return 68;
  return 72;
}

interface EnemyActor {
  id: number;
  kind: EnemyKind;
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
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  radius: number;
  height: number;
  speed: number;
  damage: number;
  state: 'idle' | 'approach' | 'windup' | 'attack' | 'recover' | 'dying';
  stateTimer: number;
  attackCooldown: number;
  specialCooldown: number;
  bossPhase: number;
  buffed: boolean;
  shieldBroken?: boolean;
  hasToken: boolean;
  hitFlash: number;
  hitTilt: number;
  deathTimer: number;
  strafeDir: number;
  statuses: StatusEffects;
  chargeDirX: number;
  chargeDirZ: number;
  segments?: THREE.Mesh[];
  trailHistory?: Array<{ x: number; z: number }>;
  attackHitDone?: boolean;
  isRecoveryVulnerable?: boolean;
  prefix: EnemyPrefixDef;
}

interface SealActor {
  id: number;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
}

interface EnemyProjectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  trailAccum: number;
  colorHex: number;
  vx: number;
  vy: number;
  vz: number;
  gravity?: number;
  isMortar?: boolean;
  life: number;
  damage: number;
  sanityDamage: number;
}

interface PlayerProjectile {
  mesh: THREE.Group;
  weaponId: WeaponId;
  isAlt: boolean;
  evolved: boolean;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  trailAccum: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  life: number;
  damage: number;
  knockback: number;
  applyStatus?: StatusType;
  pierce: boolean;
  pierceLeft: number;
  powerLevelSnap: number;
  isSpecial?: boolean;
  hitIds: Set<number>;
  hitSealIds: Set<number>;
}

interface BurnZone {
  mesh: THREE.Group;
  x: number;
  z: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

interface PickupActor {
  mesh: THREE.Group;
  kind: 'hp' | 'light' | 'sanity';
  x: number;
  z: number;
  life: number;
  phase: number;
}

interface BlightPool {
  mesh: THREE.Group;
  x: number;
  z: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

interface AshHazard {
  mesh: THREE.Group;
  x: number;
  z: number;
  timer: number;
  duration: number;
}

interface FloorRingVfx {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  maxRadius: number;
}

interface VortexActor {
  group: THREE.Group;
  mat: THREE.ShaderMaterial;
  core: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  damage: number;
}

interface EmberWaveActor {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  speed: number;
  damage: number;
  hitPlayer: boolean;
}

interface ScorchDecal {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ArenaShrine {
  id: number;
  kind: ShrineKind;
  group: THREE.Group;
  orb: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  z: number;
  used: boolean;
}

interface HitImpactRing {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  maxScale: number;
}

interface BloodDroplet {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  canSplat: boolean;
  splatScale: number;
}

interface BloodSplatDecal {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ArmorShard {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
  bounces: number;
  baseScale: number;
}

interface ProjectileTrailSegment {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface WorldImpactMark {
  mesh: THREE.Object3D;
  life: number;
  maxLife: number;
  isGroup: boolean;
}

interface DamagePopup {
  id: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  text: string;
  color: string;
  crit: boolean;
  life: number;
  maxLife: number;
}

interface ConsecrationZone {
  id: number;
  group: THREE.Group;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
}

interface RelicChest {
  id: number;
  group: THREE.Group;
  lid: THREE.Group;
  crystal: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  opened: boolean;
  life: number;
}

interface VoidRift {
  id: number;
  group: THREE.Group;
  core: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  timer: number;
}

interface SupplyUrn {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  smashed: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
}

export class EldritchGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private arena: ArenaBuild;
  private audio = new EldritchAudio();

  private muzzleLight: THREE.PointLight;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private weaponMount = new THREE.Group();
  private weaponModels = new Map<WeaponId, WeaponViewPack>();

  // Pooled particles (single Points buffer, zero GC)
  private particlePositions = new Float32Array(MAX_PARTICLES * 3);
  private particleColors = new Float32Array(MAX_PARTICLES * 3);
  private particleVelX = new Float32Array(MAX_PARTICLES);
  private particleVelY = new Float32Array(MAX_PARTICLES);
  private particleVelZ = new Float32Array(MAX_PARTICLES);
  private particleLife = new Float32Array(MAX_PARTICLES);
  private particleMaxLife = new Float32Array(MAX_PARTICLES);
  private particleCursor = 0;
  private particleGeo: THREE.BufferGeometry;
  private particlePoints: THREE.Points;

  // Ambient drifting ash motes
  private ashGeo: THREE.BufferGeometry;
  private ashPositions: Float32Array;
  private ashPoints: THREE.Points;

  // Simulation state
  private phase: GamePhase = 'title';
  private victory = false;
  private selectedClass: ClassId = 'lowca';
  private difficulty: DifficultyId = 'pokutnik';
  private bellType: BellType = 'ogien';
  private activeWeapon: WeaponId = 'gwiazda';
  private evolvedWeapons = new Set<WeaponId>();
  private nextId = 1;

  private px = 0;
  private py = 0;
  private pz = 14.5;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private yaw = 0;
  private pitch = 0.06;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private dodgeBufferTimer = 0;
  private iFrames = 0;
  private walkDist = 0;
  private baseFov = 72;

  private hp = 115;
  private maxHp = 115;
  private hpGhost = 115;
  private shield = 0;
  private sanity = 100;
  private maxSanity = 100;
  private light = 88;
  private bell = 40;
  private transmute = 0;
  private transmuteActive = false;
  private transmuteTimeLeft = 0;
  private ult = 45;
  private dodgeCooldown = 0;
  private readonly dodgeMaxCooldown = 1.65;
  private fireCooldown = 0;
  private altCooldown = 0;
  private specialCooldown = 0;
  private riposteTimer = 0;
  private activePactId: PactId = 'none';
  private pendingPactId: PactId = 'none';
  private evoSlotsUsed: Record<WeaponId, number> = {
    lanca: 0,
    garlacz: 0,
    gwiazda: 0,
    kadzielnica: 0,
    grimoire: 0,
    kusza: 0,
    berlo: 0,
  };
  private metaSlotToggle = false;
  private runRewardBanked = false;
  private powerLevel = 1;
  private powerXp = 0;
  private resolve: ResolveState = NEUTRAL_RESOLVE;
  private perks: PerkDef[] = [];
  private perkChoices: PerkDef[] = [];
  private rerollsLeft = 1;

  private lastBreathReady = true;
  private lastBreathActive = false;
  private lastBreathTimer = 0;

  private meta: MetaProgress = { ...DEFAULT_META };
  private bossesDefeated = 0;
  private pendingUrnAfterStage3 = false;

  private stage = 1;
  private wave = 1;
  private eventMode: ArenaEventMode = 'survive';
  private eventTimeLeft = 40;
  private kills = 0;
  private totalRunKills = 0;
  private targetKills = 8;
  private sealsBrokenTotal = 0;
  private sealsTotal = 2;
  private score = 0;
  private bestScore = 0;
  private elapsedTime = 0;
  private simTime = 0;
  private spawnTimer = 1.2;

  private eyeActive = false;
  private eyeTimeLeft = 0;
  private inEyeBeam = false;

  // `SPOJRZENIE OKA` sweeping spotlight cone
  private eyeGazeActive = false;
  private eyeGazeTimer = 10.0;
  private eyeGazeX = 0;
  private eyeGazeZ = 2;
  private inEyeGaze = false;

  private shockwaveTimer = -1;
  private bellCooldownFlash = 0;
  private hitFlash = 0;
  private damageFlash = 0;
  private hitstop = 0;
  private trauma = 0;
  private weaponRecoil = 0;
  private muzzleFlashTimer = 0;
  private fovKick = 0;
  private narratorLine = '';
  private narratorTone: 'normal' | 'danger' | 'virtue' | 'affliction' = 'normal';
  private narratorTimer = 0;
  private critBanner = '';
  private critBannerTimer = 0;
  private weakspotBanner = '';
  private weakspotBannerTimer = 0;

  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private damageArcAngle = 0;
  private damageArcAlpha = 0;
  private ashRainTimer = 14.0;
  private ashRainActiveTimer = 0;
  private weaponHeat = 0;

  private cutscene: CutsceneState | null = null;
  private cutsceneTimer = 0;
  private cutsceneDuration = 2.2;
  private cutsceneTargetX = 0;
  private cutsceneTargetZ = -10;

  private enemies: EnemyActor[] = [];
  private seals: SealActor[] = [];
  private projectiles: EnemyProjectile[] = [];
  private playerProjectiles: PlayerProjectile[] = [];
  private burnZones: BurnZone[] = [];
  private blightPools: BlightPool[] = [];
  private ashHazards: AshHazard[] = [];
  private floorRings: FloorRingVfx[] = [];
  private vortexes: VortexActor[] = [];
  private emberWaves: EmberWaveActor[] = [];
  private scorchDecals: ScorchDecal[] = [];
  private lanceBeams: Array<{ mesh: THREE.Mesh; life: number }> = [];
  private lightningArcs: Array<{ group: THREE.Group; life: number }> = [];
  private hitImpactRings: HitImpactRing[] = [];
  private bloodDroplets: BloodDroplet[] = [];
  private bloodSplats: BloodSplatDecal[] = [];
  private armorShards: ArmorShard[] = [];
  private projTrails: ProjectileTrailSegment[] = [];
  private impactMarks: WorldImpactMark[] = [];
  private shrines: ArenaShrine[] = [];
  private shrineRushTimer = 0;
  private stageShrineDmgMult = 1;
  private damagePopups: DamagePopup[] = [];
  private tetherLines: THREE.Line[] = [];
  private pickups: PickupActor[] = [];
  private consecrationZones: ConsecrationZone[] = [];
  private relicChests: RelicChest[] = [];
  private voidRifts: VoidRift[] = [];
  private supplyUrns: SupplyUrn[] = [];
  private stageAnomaly: StageAnomalyDef = STAGE_ANOMALY_MAP.none;
  private inConsecration = false;
  private jumpPadCooldown = 0;
  private mapEventTimer = 9.0;

  // Input state
  private keys = new Set<string>();
  private mouseFireHeld = false;
  private pointerLocked = false;
  private pointerLockSkipUntil = 0;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchLookId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchFireHeld = false;
  private keyFireHeld = false;
  private wheelCooldownUntil = 0;

  // Frame loop control
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private hudTimer = 0;
  private resizeObserver: ResizeObserver;
  private sharedProjGeo = new THREE.OctahedronGeometry(0.32, 0);
  private sharedProjMat = new THREE.MeshBasicMaterial({ color: 0xba78ff });
  private sharedBloodGeo = new THREE.OctahedronGeometry(0.11, 0);
  private sharedBloodMat = new THREE.MeshStandardMaterial({
    color: 0x450408,
    emissive: 0x1a0104,
    roughness: 0.14,
    metalness: 0.12,
  });
  private sharedShardGeo = new THREE.DodecahedronGeometry(0.15, 0);
  private sharedShardIronMat = new THREE.MeshStandardMaterial({
    color: 0x625d6b,
    roughness: 0.3,
    metalness: 0.72,
    emissive: 0x1b0b08,
  });
  private sharedShardBoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9cbb2,
    roughness: 0.56,
    metalness: 0.12,
    emissive: 0x22170e,
  });
  private sharedShardObsidianMat = new THREE.MeshStandardMaterial({
    color: 0x2f1c42,
    roughness: 0.28,
    metalness: 0.52,
    emissive: 0x401970,
  });
  private sharedTrailGeo = new THREE.CylinderGeometry(0.022, 0.082, 1, 5, 1, true);
  private settings: GameSettings = {
    quality: 'wysoki',
    reduceFlash: false,
    masterVolume: 70,
    mouseSensitivity: 1.0,
    touchControls: 'auto',
  };
  private readonly SETTINGS_KEY = 'gwiazda_popiolu_settings_v1';

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.sharedTrailGeo.rotateX(Math.PI / 2);

    this.loadPersistentData();

    // Software WebGL detection (strictly for rendering cost, identical scene content)
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x140b19);
    this.scene.fog = new THREE.FogExp2(0x1b0e20, 0.014);

    this.baseFov = computeBaseFov(w / h);
    this.camera = new THREE.PerspectiveCamera(this.baseFov, w / h, 0.1, 280);
    this.scene.add(this.camera);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.46;
    pmrem.dispose();

    // Cool patina / warm ember / dark blood gothic chiaroscuro lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x6f7fa0, 0x2b1116, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffa560, 1.45);
    this.keyLight.position.set(16, 26, 18);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 92;
      this.keyLight.shadow.camera.left = -38;
      this.keyLight.shadow.camera.right = 38;
      this.keyLight.shadow.camera.top = 38;
      this.keyLight.shadow.camera.bottom = -38;
      this.keyLight.shadow.radius = 2.5;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xd43832, 1.28);
    this.rimLight.position.set(0, 18, -32);
    this.scene.add(this.rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.arena = buildCathedralArena(this.textures, this.isSoftwareGl);
    this.scene.add(this.arena.root);

    // Muzzle flash light attached to camera
    this.muzzleLight = new THREE.PointLight(0xffb270, 0, 11, 2);
    this.muzzleLight.position.set(0.3, -0.08, -1.05);
    this.camera.add(this.muzzleLight);

    // Build all 3 sculpted first-person weapon models
    this.updateWeaponMountOffset(w / h);
    this.camera.add(this.weaponMount);
    for (const wid of WEAPON_ORDER) {
      const m = buildWeaponViewModel(wid, this.textures);
      m.group.visible = wid === this.activeWeapon;
      this.weaponMount.add(m.group);
      this.weaponModels.set(wid, m);
    }

    // Pooled burst particles
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleGeo.setAttribute('color', new THREE.BufferAttribute(this.particleColors, 3));
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particlePositions[i * 3 + 1] = -999;
    }
    const pMat = new THREE.PointsMaterial({
      size: 0.44,
      map: this.textures.particleGlow,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, pMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // Ambient floating ash embers across the cathedral
    const ashCount = 110;
    this.ashPositions = new Float32Array(ashCount * 3);
    for (let i = 0; i < ashCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * 28;
      this.ashPositions[i * 3] = Math.cos(ang) * dist;
      this.ashPositions[i * 3 + 1] = Math.random() * 22;
      this.ashPositions[i * 3 + 2] = Math.sin(ang) * dist;
    }
    this.ashGeo = new THREE.BufferGeometry();
    this.ashGeo.setAttribute('position', new THREE.BufferAttribute(this.ashPositions, 3));
    const ashMat = new THREE.PointsMaterial({
      color: 0xf0a672,
      size: 0.34,
      map: this.textures.particleGlow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ashPoints = new THREE.Points(this.ashGeo, ashMat);
    this.scene.add(this.ashPoints);
    this.loadAndApplySettings();

    this.spawnInitialShowcaseSeals();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.bindEvents();

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startRun(this.selectedClass, false, true);
    } else {
      this.setPhase('title');
      this.updateTitleCamera(0);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private loadPersistentData() {
    try {
      const savedScore = localStorage.getItem(BEST_SCORE_KEY);
      if (savedScore) this.bestScore = parseInt(savedScore, 10) || 0;

      const parseSlot = (raw: string | null): { savedAt: number; data: Partial<MetaProgress> } | null => {
        if (!raw) return null;
        try {
          const obj = JSON.parse(raw) as { savedAt?: number; data?: Partial<MetaProgress> } & Partial<MetaProgress>;
          if (obj && typeof obj === 'object' && obj.data && typeof obj.savedAt === 'number') {
            return { savedAt: obj.savedAt, data: obj.data };
          }
          return { savedAt: 0, data: obj };
        } catch {
          return null;
        }
      };

      const slotA = parseSlot(localStorage.getItem(META_SLOT_A));
      const slotB = parseSlot(localStorage.getItem(META_SLOT_B));
      const legacy = parseSlot(localStorage.getItem(META_KEY));
      const best = [slotA, slotB, legacy].filter(Boolean).sort((a, b) => (b!.savedAt || 0) - (a!.savedAt || 0))[0];

      if (best?.data) {
        const parsed = best.data;
        this.meta = {
          level: Math.max(1, Number(parsed.level) || 1),
          xp: Math.max(0, Number(parsed.xp) || 0),
          ashes: Math.max(0, Number(parsed.ashes) || 0),
          runsCompleted: Math.max(0, Number(parsed.runsCompleted) || 0),
          totalKills: Math.max(0, Number(parsed.totalKills) || 0),
          lastRelicId: typeof parsed.lastRelicId === 'string' ? parsed.lastRelicId : null,
          upgrades: {
            hp: Math.max(0, Math.min(5, Number(parsed.upgrades?.hp) || 0)),
            dmg: Math.max(0, Math.min(5, Number(parsed.upgrades?.dmg) || 0)),
            crit: Math.max(0, Math.min(5, Number(parsed.upgrades?.crit) || 0)),
            bell: Math.max(0, Math.min(5, Number(parsed.upgrades?.bell) || 0)),
          },
        };
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveMeta() {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      const payload = JSON.stringify({ savedAt: Date.now(), data: this.meta });
      const targetKey = this.metaSlotToggle ? META_SLOT_A : META_SLOT_B;
      this.metaSlotToggle = !this.metaSlotToggle;
      localStorage.setItem(targetKey, payload);
      localStorage.setItem(META_KEY, JSON.stringify(this.meta));
    } catch {
      // ignore storage errors
    }
  }

  private updateWeaponMountOffset(aspect: number) {
    // Frame sculpted weapon cleanly on both 16:9, 21:9, and narrower viewports
    const x = aspect < 1.3 ? 0.25 : aspect > 2.0 ? 0.36 : 0.31;
    const z = aspect < 1.3 ? -0.54 : -0.56;
    this.weaponMount.position.set(x, -0.255, z);
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.baseFov = computeBaseFov(aspect);
    this.camera.aspect = aspect;
    this.camera.fov = this.baseFov + this.fovKick;
    this.camera.updateProjectionMatrix();
    this.updateWeaponMountOffset(aspect);
    this.renderer.setSize(w, h);
  }

  private onWindowResize = () => {
    this.handleResize();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (this.keys.has(code)) return;
    this.keys.add(code);

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startRun(this.selectedClass);
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (code === 'KeyR') {
      if (this.phase === 'playing' && !this.cutscene) {
        if (e.shiftKey) {
          this.startRun(this.selectedClass);
        } else {
          this.activateNearbyShrine();
        }
        return;
      }
      if (this.phase === 'paused' || this.phase === 'gameover') {
        this.startRun(this.selectedClass);
      }
      return;
    }

    if (this.phase === 'playing' && this.cutscene) {
      if (code === 'Space' || code === 'Enter' || code === 'Escape') {
        this.skipCutscene();
      }
      return;
    }

    if (this.phase !== 'playing') return;
    this.audio.unlock();

    if (code === 'Space') this.jumpBufferTimer = 0.14;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.dodgeBufferTimer = 0.14;
    if (code === 'KeyQ') this.tryRingBell();
    if (code === 'KeyE') this.tryUseUlt();
    if (code === 'KeyF') this.tryFireSpecial();
    if (code === 'KeyJ') {
      this.keyFireHeld = true;
      this.tryFire(false);
    }
    if (code === 'KeyK' || code === 'KeyV') this.tryFire(true);
    if (code === 'KeyC' || code === 'BracketRight') this.cycleWeaponPublic(1);
    if (code === 'KeyZ' || code === 'KeyX' || code === 'BracketLeft') this.cycleWeaponPublic(-1);
    if (code === 'Digit1' || code === 'Numpad1') this.switchWeapon('lanca');
    if (code === 'Digit2' || code === 'Numpad2') this.switchWeapon('garlacz');
    if (code === 'Digit3' || code === 'Numpad3') this.switchWeapon('gwiazda');
    if (code === 'Digit4' || code === 'Numpad4') this.switchWeapon('kadzielnica');
    if (code === 'Digit5' || code === 'Numpad5') this.switchWeapon('grimoire');
    if (code === 'Digit6' || code === 'Numpad6') this.switchWeapon('kusza');
    if (code === 'Digit7' || code === 'Numpad7') this.switchWeapon('berlo');
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyJ') this.keyFireHeld = false;
    if (e.code === 'Space' && this.pvy > 2.2) this.pvy *= 0.48;
  };

  private onBlur = () => {
    this.keys.clear();
    this.mouseFireHeld = false;
    this.keyFireHeld = false;
    this.touchFireHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchLookId = null;
    this.draggingLook = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keys.clear();
      this.mouseFireHeld = false;
      this.keyFireHeld = false;
      this.touchFireHeld = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchLookId = null;
      this.draggingLook = false;
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    if ((e.target as HTMLElement)?.closest('button, [data-touch-control]')) return;
    this.audio.unlock();
    if (this.cutscene) {
      this.skipCutscene();
      return;
    }

    if (e.button === 0) {
      this.mouseFireHeld = true;
      this.draggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.tryFire(false);
    } else if (e.button === 1) {
      e.preventDefault();
      this.tryFireSpecial();
    } else if (e.button === 2) {
      this.tryFire(true);
    }

    if (!this.pointerLocked && this.renderer.domElement.requestPointerLock) {
      try {
        const res = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // fallback drag look active
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseFireHeld = false;
      this.draggingLook = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    const sens = 0.0024 * this.settings.mouseSensitivity;
    if (this.pointerLocked) {
      if (performance.now() < this.pointerLockSkipUntil) return;
      if (Math.abs(e.movementX) > 120 || Math.abs(e.movementY) > 120) return;
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -0.78, 0.85);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      if (Math.abs(dx) > 160 || Math.abs(dy) > 160) return;
      this.yaw -= dx * sens * 1.45;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * 1.45, -0.78, 0.85);
    }
  };

  private onTouchStart = (e: TouchEvent) => {
    if (this.phase !== 'playing') return;
    if ((e.target as HTMLElement)?.closest('button, [data-touch-control]')) return;
    this.audio.unlock();
    if (this.cutscene) {
      this.skipCutscene();
      return;
    }
    if (e.changedTouches.length > 0 && this.touchLookId === null) {
      const t = e.changedTouches[0];
      this.touchLookId = t.identifier;
      this.lastTouchX = t.clientX;
      this.lastTouchY = t.clientY;
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    if (this.phase !== 'playing' || this.touchLookId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.touchLookId) {
        const dx = t.clientX - this.lastTouchX;
        const dy = t.clientY - this.lastTouchY;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
        this.feedTouchLookDelta(dx, dy);
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.touchLookId) {
        this.touchLookId = null;
        break;
      }
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing' || this.cutscene) return;
    e.preventDefault();
    const now = performance.now();
    if (now < this.wheelCooldownUntil || Math.abs(e.deltaY) < 4) return;
    this.wheelCooldownUntil = now + 85;
    this.cycleWeaponPublic(e.deltaY > 0 ? 1 : -1);
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (this.pointerLocked) {
      this.pointerLockSkipUntil = performance.now() + 120;
    }
    this.pushHudSnapshot(true);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onWindowResize);
    window.visualViewport?.addEventListener('resize', this.onWindowResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMove, { passive: true });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEnd, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', this.onTouchEnd, { passive: true });
    window.addEventListener('wheel', this.onWheel, { passive: false });
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
  }

  public setClass(classId: ClassId) {
    this.selectedClass = classId;
    this.activeWeapon = CLASSES[classId].startWeapon;
    this.syncWeaponVisibility();
    this.pushHudSnapshot(true);
  }

  public setBellType(bellType: BellType) {
    if (this.meta.level < BELL_TYPES[bellType].unlockLevel) return;
    this.bellType = bellType;
    this.pushHudSnapshot(true);
  }

  public setDifficulty(difficulty: DifficultyId) {
    this.difficulty = difficulty;
    this.pushHudSnapshot(true);
  }

  public buyUpgrade(upgradeId: MetaUpgradeId): boolean {
    const next = buyMetaUpgrade(this.meta, upgradeId);
    if (!next) return false;
    this.meta = next;
    this.saveMeta();
    this.audio.playPickup();
    this.pushHudSnapshot(true);
    return true;
  }

  public switchWeaponPublic(wid: WeaponId) {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.switchWeapon(wid);
  }

  public triggerBellPublic() {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.tryRingBell();
  }

  public triggerUltPublic() {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.tryUseUlt();
  }

  public triggerSpecialPublic() {
    if (this.phase !== 'playing' || this.cutscene) return;
    this.audio.unlock();
    this.tryFireSpecial();
  }

  public triggerAltPublic() {
    if (this.phase !== 'playing' || this.cutscene) return;
    this.audio.unlock();
    this.tryFire(true);
  }

  public cycleWeaponPublic(delta: 1 | -1) {
    if (this.phase !== 'playing' || this.cutscene) return;
    this.audio.unlock();
    const idx = WEAPON_ORDER.indexOf(this.activeWeapon);
    const next = (idx + delta + WEAPON_ORDER.length) % WEAPON_ORDER.length;
    this.switchWeapon(WEAPON_ORDER[next]);
  }

  public setTouchMove(nx: number, ny: number) {
    this.touchMoveX = Math.max(-1, Math.min(1, nx));
    this.touchMoveZ = Math.max(-1, Math.min(1, ny));
  }

  public setTouchFire(held: boolean) {
    if (this.phase !== 'playing') {
      this.touchFireHeld = false;
      return;
    }
    this.audio.unlock();
    const wasHeld = this.touchFireHeld;
    this.touchFireHeld = held;
    if (held && !wasHeld && !this.cutscene) {
      this.tryFire(false);
    }
  }

  public feedTouchLookDelta(dx: number, dy: number) {
    if (this.phase !== 'playing' || this.cutscene) return;
    if (Math.abs(dx) > 160 || Math.abs(dy) > 160) return;
    const sens = this.settings.mouseSensitivity;
    this.yaw -= dx * 0.0052 * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0046 * sens, -0.78, 0.85);
  }

  public triggerJumpPublic(pressed: boolean) {
    if (this.phase !== 'playing' || this.cutscene) return;
    this.audio.unlock();
    if (pressed) {
      this.jumpBufferTimer = 0.14;
    } else if (this.pvy > 2.2) {
      this.pvy *= 0.48;
    }
  }

  public triggerDodgePublic() {
    if (this.phase !== 'playing' || this.cutscene) return;
    this.audio.unlock();
    this.dodgeBufferTimer = 0.14;
  }

  public triggerShrinePublic() {
    if (this.phase !== 'playing' || this.cutscene) return;
    this.audio.unlock();
    this.activateNearbyShrine();
  }

  public setPendingPact(pactId: PactId) {
    this.pendingPactId = pactId;
    this.pushHudSnapshot(true);
  }

  public toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.pushHudSnapshot(true);
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...patch };
    try {
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage failures
    }
    this.applySettings();
    this.pushHudSnapshot(true);
  }

  private loadAndApplySettings() {
    try {
      const raw = localStorage.getItem(this.SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GameSettings>;
        this.settings = {
          quality:
            parsed.quality === 'niski' || parsed.quality === 'sredni' || parsed.quality === 'wysoki'
              ? parsed.quality
              : 'wysoki',
          reduceFlash: Boolean(parsed.reduceFlash),
          masterVolume:
            typeof parsed.masterVolume === 'number'
              ? Math.max(0, Math.min(100, Math.round(parsed.masterVolume)))
              : 70,
          mouseSensitivity:
            typeof parsed.mouseSensitivity === 'number'
              ? Math.max(0.4, Math.min(2.0, parsed.mouseSensitivity))
              : 1.0,
          touchControls:
            parsed.touchControls === 'on' || parsed.touchControls === 'off'
              ? parsed.touchControls
              : 'auto',
        };
      }
    } catch {
      // Keep defaults
    }
    this.applySettings();
  }

  private applySettings() {
    const dpr = window.devicePixelRatio || 1;
    if (this.isSoftwareGl || this.settings.quality === 'niski') {
      this.renderer.setPixelRatio(1);
    } else if (this.settings.quality === 'sredni') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.35));
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
    }

    const shadowsOn = !this.isSoftwareGl && this.settings.quality !== 'niski';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    if (this.arena?.volumetricShafts) {
      this.arena.volumetricShafts.visible = this.settings.quality !== 'niski';
    }
    if (this.ashPoints) {
      this.ashPoints.visible = this.settings.quality !== 'niski';
    }
    this.audio.setVolume(this.settings.masterVolume / 100);
  }

  public skipCutscene() {
    if (!this.cutscene) return;
    this.cutscene = null;
    this.cutsceneTimer = 0;
    this.weaponMount.visible = this.phase === 'playing';
    this.camera.position.set(this.px, this.py + 1.72, this.pz);
    _euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);
    this.camera.updateMatrixWorld(true);
    this.pushHudSnapshot(true);
  }

  private triggerCutscene(kind: CutsceneKind, targetX = 0, targetZ = -10) {
    this.cutsceneTimer = 0;
    this.cutsceneDuration = kind === 'intro' ? 2.4 : 2.3;
    this.cutsceneTargetX = targetX;
    this.cutsceneTargetZ = targetZ;
    this.keys.clear();
    this.mouseFireHeld = false;
    this.weaponMount.visible = false;
    if (kind === 'intro') {
      this.cutscene = {
        kind,
        eyebrow: 'KATEDRA ZAĆMIENIA',
        title: 'GWIAZDA POPIOŁU',
        subtitle: 'Czarne słońce otwiera oko. Złam Pieczęcie i uderz w Dzwon.',
        progress: 0,
        accent: '#e07a38',
      };
    } else if (kind === 'miniboss') {
      this.cutscene = {
        kind,
        eyebrow: 'ETAP III · EGZEKUTOR',
        title: 'RZEŹNIK-INKWIZYTOR',
        subtitle: 'Jego topór zna imię każdego grzesznika pod sklepieniem.',
        progress: 0,
        accent: '#c83228',
      };
      this.audio.playCutsceneSwell();
    } else {
      this.cutscene = {
        kind,
        eyebrow: 'ETAP V · FINAŁ',
        title: 'PRZEOR ZGNILIZNY',
        subtitle: 'Niewidomy kapłan Oka zstępuje na ostatnią liturgię popiołu.',
        progress: 0,
        accent: '#ff4f42',
      };
      this.audio.playCutsceneSwell();
    }
    this.pushHudSnapshot(true);
  }

  public pauseGame() {
    if (this.phase !== 'playing') return;
    document.exitPointerLock?.();
    this.keys.clear();
    this.mouseFireHeld = false;
    this.keyFireHeld = false;
    this.touchFireHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchLookId = null;
    this.setPhase('paused');
  }

  public resumeGame() {
    if (this.phase !== 'paused') return;
    this.keys.clear();
    this.mouseFireHeld = false;
    this.keyFireHeld = false;
    this.touchFireHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.lastTime = performance.now();
    this.setPhase('playing');
  }

  public returnToTitle() {
    document.exitPointerLock?.();
    this.clearDynamicEntities();
    this.spawnInitialShowcaseSeals();
    this.setPhase('title');
  }

  public rerollPerks() {
    if (this.phase !== 'perk-select' || this.rerollsLeft <= 0) return;
    this.rerollsLeft -= 1;
    const ownedIds = this.perks.map((p) => p.id);
    const currentIds = new Set(this.perkChoices.map((p) => p.id));
    this.perkChoices = pickPerkChoices([...ownedIds, ...currentIds], Math.random, 3);
    this.audio.playPickup();
    this.pushHudSnapshot(true);
  }

  public choosePerk(perkId: string) {
    const picked = this.perkChoices.find((p) => p.id === perkId);
    if (!picked) return;
    const prevResCount = getActiveResonances(this.perks).length;
    this.perks.push(picked);
    if (picked.maxHpBonus) {
      this.maxHp = Math.max(40, this.maxHp + picked.maxHpBonus);
      this.hp = Math.min(this.maxHp, this.hp + Math.max(0, picked.maxHpBonus));
    }
    this.powerXp += 45;
    this.checkPowerUp();
    this.audio.playSealBreak();

    const nextRes = getActiveResonances(this.perks);
    if (nextRes.length > prevResCount) {
      const newest = nextRes[nextRes.length - 1];
      this.showNarrator(`REZONANS: ${newest.name.toUpperCase()} — ${newest.effect}`, 'virtue', 4.0);
    } else {
      this.showNarrator(`Relikt przyjęty: ${picked.name}`, 'virtue', 2.6);
    }

    if (this.pendingUrnAfterStage3) {
      this.pendingUrnAfterStage3 = false;
      this.setPhase('urn-select');
    } else {
      this.advanceToStage(this.stage + 1);
      this.setPhase('playing');
    }
  }

  public chooseUrn(urnId: UrnChoice['id']) {
    if (this.phase !== 'urn-select') return;
    if (urnId === 'kosc') {
      this.hp = this.maxHp;
      this.light = 100;
      const bonus = pickPerkChoices(this.perks.map((p) => p.id), Math.random, 1)[0];
      if (bonus) {
        this.perks.push(bonus);
        if (bonus.maxHpBonus) {
          this.maxHp = Math.max(40, this.maxHp + bonus.maxHpBonus);
          this.hp = Math.min(this.maxHp, this.hp + Math.max(0, bonus.maxHpBonus));
        }
      }
      this.showNarrator('Urna Kości: pełne uleczenie, blask i nowy Relikt!', 'virtue', 3.4);
    } else if (urnId === 'zar') {
      this.evolvedWeapons.add(this.activeWeapon);
      this.light = Math.max(15, this.light - 20);
      this.syncWeaponEvolutionVisuals();
      const evolvedName = WEAPONS[this.activeWeapon].evolvedName;
      this.showNarrator(`APOTEOZA BRONI: ${evolvedName.toUpperCase()} (+40% dmg)!`, 'virtue', 3.8);
    } else {
      // pustka: 2 relics + +150 pts + +60% bell, cost: -15 maxHp & -25 sanity
      const extras = pickPerkChoices(this.perks.map((p) => p.id), Math.random, 2);
      for (const p of extras) this.perks.push(p);
      this.maxHp = Math.max(45, this.maxHp - 15);
      this.hp = Math.min(this.hp, this.maxHp);
      this.sanity = Math.max(8, this.sanity - 25);
      this.score += 150;
      this.bell = Math.min(100, this.bell + 60);
      this.showNarrator('Urna Pustki: 2 Relikty i moc Dzwonu za cenę krwi!', 'affliction', 3.8);
    }
    this.audio.playBellToll();
    this.advanceToStage(this.stage + 1);
    this.setPhase('playing');
  }

  public startRun(classId?: ClassId, unlockAudio = true, skipIntro = false) {
    if (classId) this.selectedClass = classId;
    if (unlockAudio) this.audio.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.keys.clear();
    this.mouseFireHeld = false;
    this.keyFireHeld = false;
    this.touchFireHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchLookId = null;
    this.clearDynamicEntities();

    const cls = CLASSES[this.selectedClass];
    const hpBonus = (this.meta.upgrades?.hp || 0) * 12;
    this.victory = false;
    this.maxHp = cls.maxHp + hpBonus;
    this.hp = this.maxHp;
    this.hpGhost = this.maxHp;
    this.shield = 20;
    this.maxSanity = cls.maxSanity;
    this.sanity = cls.maxSanity;
    this.light = 88;
    this.bell = 40;
    this.transmute = 0;
    this.transmuteActive = false;
    this.transmuteTimeLeft = 0;
    this.ult = 45;
    this.dodgeCooldown = 0;
    this.fireCooldown = 0;
    this.altCooldown = 0;
    this.powerLevel = 1;
    this.powerXp = 0;
    this.resolve = NEUTRAL_RESOLVE;
    this.perks = [];
    this.perkChoices = [];
    this.rerollsLeft = 1;
    this.evolvedWeapons.clear();
    this.lastBreathReady = true;
    this.lastBreathActive = false;
    this.lastBreathTimer = 0;
    this.bossesDefeated = 0;
    this.pendingUrnAfterStage3 = false;
    this.score = 0;
    this.elapsedTime = 0;
    this.totalRunKills = 0;
    this.sealsBrokenTotal = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.damageArcAlpha = 0;
    this.ashRainTimer = 13.0;
    this.ashRainActiveTimer = 0;
    this.eyeActive = false;
    this.eyeTimeLeft = 0;
    this.inEyeBeam = false;
    this.eyeGazeActive = false;
    this.eyeGazeTimer = 9.0;
    this.inEyeGaze = false;
    this.arena.eyeGazeCone.visible = false;
    this.arena.eyeGazeRing.visible = false;
    this.hitFlash = 0;
    this.damageFlash = 0;
    this.trauma = 0;
    this.hitstop = 0;

    this.activeWeapon = cls.startWeapon;
    this.syncWeaponVisibility();
    this.syncWeaponEvolutionVisuals();

    this.px = 0;
    this.py = 0;
    this.pz = 19.5;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.yaw = 0;
    this.pitch = 0.02;
    this.grounded = true;
    this.inConsecration = false;
    this.jumpPadCooldown = 0;
    this.mapEventTimer = 9.0;
    this.stageAnomaly = STAGE_ANOMALY_MAP.none;

    this.advanceToStage(1);
    this.camera.position.set(this.px, this.py + 1.72, this.pz);
    _euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);
    this.camera.updateMatrixWorld(true);
    this.showNarrator('Zaćmienie budzi katedrę. Złam Pieczęcie i uderz w Dzwon.', 'normal', 3.4);
    this.weaponHeat = 0;
    this.specialCooldown = 0;
    this.riposteTimer = 0;
    this.runRewardBanked = false;
    this.activePactId = 'none';
    this.pendingPactId = 'none';
    this.evoSlotsUsed = {
      lanca: 0,
      garlacz: 0,
      gwiazda: 0,
      kadzielnica: 0,
      grimoire: 0,
      kusza: 0,
      berlo: 0,
    };
    this.setPhase('playing');
    if (!skipIntro) {
      this.triggerCutscene('intro', 0, -20);
    }
  }

  private disposeObject3D(root: THREE.Object3D) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          for (const mat of m.material) mat.dispose();
        } else {
          m.material?.dispose();
        }
      }
    });
    this.scene.remove(root);
  }

  private advanceToStage(stageNum: number) {
    this.stage = stageNum;
    this.wave = stageNum;
    this.stageShrineDmgMult = 1;
    this.shrineRushTimer = 0;
    this.activePactId = this.pendingPactId;
    this.pendingPactId = 'none';
    this.stageAnomaly = rollStageAnomaly(stageNum);
    this.mapEventTimer =
      this.stageAnomaly.id === 'burza_pustki' || this.stageAnomaly.id === 'laska_popiolu' ? 7.0 : 10.5;

    const pact = PACT_MAP[this.activePactId];
    const cfg = getStageConfig(stageNum, stageNum);
    this.eventMode = cfg.mode;
    this.eventTimeLeft = cfg.surviveSeconds;
    this.kills = 0;
    this.targetKills = cfg.targetKills;
    this.sealsTotal = cfg.targetSeals;
    this.spawnTimer = 1.0;

    for (const s of this.seals) this.scene.remove(s.group);
    this.seals = [];
    this.spawnStageSeals(cfg.targetSeals);
    this.spawnStageShrine(stageNum);
    this.spawnStageUrns();

    if (cfg.mode === 'miniboss') {
      this.spawnEnemy('miniboss', 0, -10.5);
      this.spawnFloorRing(0, -10.5, 0xc83228, 12, 0.9);
      this.triggerCutscene('miniboss', 0, -10.5);
      this.showNarrator('Rzeźnik-Inkwizytor wychodzi z popiołów! Pokonaj go po Skrzynię Zaćmienia!', 'danger', 4.2);
    } else if (cfg.mode === 'boss') {
      this.spawnEnemy('przeor', 0, -11.5);
      this.spawnFloorRing(0, -11.5, 0xff4f42, 16, 1.0);
      this.triggerCutscene('boss', 0, -11.5);
      this.showNarrator('Przeor Zgnilizny zstępuje pod czarnym słońcem!', 'danger', 4.2);
    } else if (this.stageAnomaly.id !== 'none') {
      const pactNote = pact.id !== 'none' ? ` · ${pact.name}` : '';
      this.showNarrator(
        `Etap ${stageNum}/${TOTAL_STAGES}${pactNote} · ANOMALIA: ${this.stageAnomaly.name.toUpperCase()} — ${this.stageAnomaly.desc}`,
        'danger',
        3.8,
      );
    } else if (stageNum > 1) {
      const pactNote = pact.id !== 'none' ? ` · ${pact.name}` : '';
      this.showNarrator(
        `Etap ${stageNum}/${TOTAL_STAGES}${pactNote} — ${cfg.mode === 'seal' ? 'Zniszcz Pieczęcie' : 'Przetrwaj falę'}`,
        'normal',
        3.2,
      );
    }

    this.spawnEnemy('kultysta', -8.4, -2.5);
    this.spawnEnemy('akolita', 8.8, -3.5);
    this.spawnEnemy('pijawka', -3.6, -9.2);
    this.spawnEnemy('cherub', 5.2, -10.5);
    if (stageNum >= 2) {
      this.spawnEnemy('upior', -11.5, -10.0);
      this.spawnEnemy('dzwonnik', 11.2, -9.5);
      this.spawnEnemy('ropucha', -9.2, -16.0);
      this.spawnEnemy('zjawa', 12.2, -6.0);
      this.spawnEnemy('stonoga', 0, -19.5);
    }
    if (stageNum >= 3) {
      this.spawnEnemy('straznik', 11.5, -3.5);
      this.spawnEnemy('kat', -11.2, -11.5);
      this.spawnEnemy('monolit', 0, -24.5);
      this.spawnEnemy('gigant', 9.5, -17.5);
    }
    if (stageNum >= 4) {
      this.spawnEnemy('herold', -11.5, -3.5);
    }
  }

  private isBlockedSpot(x: number, z: number, pad = 2.4): boolean {
    if (this.arena.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius + pad)) return true;
    if (this.arena.jumpPads.some((jp) => Math.hypot(x - jp.x, z - jp.z) < jp.radius + pad)) return true;
    return false;
  }

  private spawnStageUrns() {
    for (const u of this.supplyUrns) this.disposeObject3D(u.mesh);
    this.supplyUrns = [];
    const candidates: Array<[number, number]> = [
      [-22.5, -4.5],
      [22.5, -4.5],
      [-22.5, 4.5],
      [22.5, 4.5],
      [-4.2, -24.5],
      [4.2, -24.5],
      [-17.2, -17.2],
      [17.2, -17.2],
      [-17.2, 17.2],
      [17.2, 17.2],
    ];
    for (const [x, z] of candidates) {
      if (this.supplyUrns.length >= 7) break;
      if (Math.random() > 0.72) continue;
      if (this.isBlockedSpot(x, z, 1.3)) continue;
      const y = sampleArenaGroundHeight(x, z, this.arena.platforms);
      const mesh = buildSupplyUrnMesh();
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.supplyUrns.push({ id: this.nextId++, mesh, x, y, z, smashed: false });
    }
  }

  private smashSupplyUrn(urn: SupplyUrn) {
    if (urn.smashed) return;
    urn.smashed = true;
    this.disposeObject3D(urn.mesh);
    this.audio.playCenserShatter();
    this.emitParticles(urn.x, urn.y + 0.7, urn.z, 12, 0xff8b30, 5.8);
    this.spawnArmorShards(urn.x, urn.y + 0.6, urn.z, 0, 1, 4, 'bone', 0.85);
    this.powerXp += 16;
    this.checkPowerUp();
    this.bell = this.bellChargeGain(6);
    if (Math.random() < 0.65) {
      const roll = Math.random();
      const kind = roll < 0.4 ? 'light' : roll < 0.75 ? 'hp' : 'sanity';
      const mesh = buildPickupMesh(kind);
      mesh.position.set(urn.x, urn.y, urn.z);
      this.scene.add(mesh);
      this.pickups.push({ mesh, kind, x: urn.x, z: urn.z, life: 16, phase: Math.random() * 6 });
    }
  }

  private openRelicChest(chest: RelicChest) {
    if (chest.opened) return;
    chest.opened = true;
    chest.lid.rotation.x = -1.65;
    chest.crystal.visible = false;
    this.audio.playSealBreak();
    this.spawnFloorRing(chest.x, chest.z, 0xffd27a, 6.2, 0.52);
    this.emitParticles(chest.x, chest.y + 1.2, chest.z, 24, 0xffd27a, 8.2);
    this.bell = this.bellChargeGain(26);
    this.powerXp += 48;
    this.checkPowerUp();
    this.score += 180;
    this.bestScore = advanceBestScore(this.bestScore, this.score);
    const kinds: Array<'hp' | 'light' | 'sanity'> = ['hp', 'light', 'sanity'];
    for (let i = 0; i < 2; i++) {
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      const ox = chest.x + (i === 0 ? -1.1 : 1.1);
      const oz = chest.z + 0.9;
      const mesh = buildPickupMesh(k);
      mesh.position.set(ox, sampleArenaGroundHeight(ox, oz, this.arena.platforms), oz);
      this.scene.add(mesh);
      this.pickups.push({ mesh, kind: k, x: ox, z: oz, life: 18, phase: Math.random() * 6 });
    }
    if (Math.random() < 0.45) {
      this.spawnEnemy('upior', chest.x - 4.5, chest.z - 2);
      this.spawnEnemy('kultysta', chest.x + 4.5, chest.z - 2);
      this.showNarrator('SKRZYNIA RELIKTÓW OTWARTA! Zasadzka z cieni (+48 XP, +26% Dzwon)!', 'danger', 3.0);
    } else {
      this.showNarrator('SKRZYNIA RELIKTÓW: Łup popiołów (+48 XP, +26% Dzwon)!', 'virtue', 2.8);
    }
    this.disposeObject3D(chest.group);
    this.pushHudSnapshot(true);
  }

  private spawnMapRandomEvent() {
    const events: MapEventKind[] = ['consecration', 'chest', 'rift', 'storm'];
    const kind = events[Math.floor(Math.random() * events.length)];

    let ang = Math.random() * Math.PI * 2;
    let dist = 9.5 + Math.random() * 14.5;
    let x = Math.cos(ang) * dist;
    let z = Math.sin(ang) * dist;
    for (let attempt = 0; attempt < 8; attempt++) {
      if (!this.isBlockedSpot(x, z, 2.5)) break;
      ang += 0.45;
      dist = 10 + (attempt % 4) * 4.5;
      x = Math.cos(ang) * dist;
      z = Math.sin(ang) * dist;
    }
    const y = sampleArenaGroundHeight(x, z, this.arena.platforms);

    if (kind === 'consecration') {
      if (this.consecrationZones.length >= 2) {
        const old = this.consecrationZones.shift();
        if (old) this.disposeObject3D(old.group);
      }
      const built = buildConsecrationZoneMesh();
      built.group.position.set(x, y, z);
      this.scene.add(built.group);
      this.consecrationZones.push({ id: this.nextId++, ...built, x, y, z, life: 11.5, maxLife: 11.5 });
      this.spawnFloorRing(x, z, 0xffd27a, 6.5, 0.5);
      this.showNarrator('KRĄG KONSEKRACJI! Wejdź po szybszy ogień i odnowę Poczytalności!', 'virtue', 3.0);
    } else if (kind === 'chest') {
      if (this.relicChests.length >= 2) {
        const old = this.relicChests.shift();
        if (old) this.disposeObject3D(old.group);
      }
      const built = buildRelicChestMesh();
      built.group.position.set(x, y, z);
      this.scene.add(built.group);
      this.relicChests.push({ id: this.nextId++, ...built, x, y, z, opened: false, life: 24.0 });
      this.spawnFloorRing(x, z, 0xffd27a, 5.5, 0.5);
      this.showNarrator('PRZEKLĘTA SKRZYNIA pojawiła się w katedrze! Zbliż się [R] lub strzel!', 'virtue', 3.0);
    } else if (kind === 'rift') {
      const built = buildVoidRiftMesh();
      built.group.position.set(x, y, z);
      this.scene.add(built.group);
      this.voidRifts.push({ id: this.nextId++, ...built, x, y, z, timer: 2.6 });
      this.audio.playTelegraph('chant');
      this.showNarrator('SZCZELINA PUSTKI otwiera się w katedrze! Strzeż się wyłomu!', 'danger', 2.8);
    } else {
      const strikes = this.stage >= 3 ? 5 : 4;
      for (let i = 0; i < strikes; i++) {
        const sa = Math.random() * Math.PI * 2;
        const sr = 6 + Math.random() * 20;
        const hx = i === 0 ? this.px + (Math.random() - 0.5) * 4 : Math.cos(sa) * sr;
        const hz = i === 0 ? this.pz + (Math.random() - 0.5) * 4 : Math.sin(sa) * sr;
        this.spawnAshHazard(hx, hz);
      }
      this.audio.playTelegraph('boss');
      this.showNarrator('BURZA OTCHŁANI! Wyładowania uderzają w posadzkę!', 'danger', 2.8);
    }
  }

  private spawnStageShrine(stageNum: number) {
    for (const sh of this.shrines) this.scene.remove(sh.group);
    this.shrines = [];
    const kinds: ShrineKind[] = ['krew', 'lampa', 'czas'];
    const kind = kinds[(stageNum + Math.floor(Math.random() * 3)) % kinds.length];
    let ang = Math.random() * Math.PI * 2;
    let dist = 13.5;
    let x = Math.cos(ang) * dist;
    let z = Math.sin(ang) * dist;
    for (let attempt = 0; attempt < 10; attempt++) {
      if (!this.isBlockedSpot(x, z, 2.5)) break;
      ang += 0.42;
      dist = 11.5 + (attempt % 4) * 2.2;
      x = Math.cos(ang) * dist;
      z = Math.sin(ang) * dist;
    }
    const y = sampleArenaGroundHeight(x, z, this.arena.platforms);
    const built = buildShrineMesh(kind);
    built.group.position.set(x, y, z);
    this.scene.add(built.group);
    this.shrines.push({ id: this.nextId++, kind, ...built, x, z, used: false });
  }

  private getNearbyShrine(): ArenaShrine | null {
    for (const sh of this.shrines) {
      if (!sh.used && Math.hypot(this.px - sh.x, this.pz - sh.z) <= 3.6) {
        return sh;
      }
    }
    return null;
  }

  private getNearbyChest(): RelicChest | null {
    for (const ch of this.relicChests) {
      if (!ch.opened && Math.hypot(this.px - ch.x, this.pz - ch.z) <= 3.8) {
        return ch;
      }
    }
    return null;
  }

  private getNearbyShrinePrompt(): string | null {
    const ch = this.getNearbyChest();
    if (ch) return '[R] Otwórz Skrzynię Reliktów (lub strzel)';
    const sh = this.getNearbyShrine();
    if (!sh) return null;
    if (sh.kind === 'krew') return '[R] Kapliczka Krwi (-18 PŻ → +15% dmg i +50% Dzwonu)';
    if (sh.kind === 'lampa') return '[R] Latarnia Łaski (Pełne Światło + 30 Pancerza)';
    return '[R] Klepsydra Zaćmienia (7s Szału Umiejętności)';
  }

  private activateNearbyShrine(): boolean {
    const ch = this.getNearbyChest();
    if (ch) {
      this.openRelicChest(ch);
      return true;
    }
    const sh = this.getNearbyShrine();
    if (!sh) return false;
    sh.used = true;
    this.scene.remove(sh.group);
    this.audio.playSealBreak();
    const color = sh.kind === 'krew' ? 0xc83228 : sh.kind === 'lampa' ? 0xffb347 : 0x9c5ce6;
    this.spawnFloorRing(sh.x, sh.z, color, 6.4, 0.48);
    this.emitParticles(sh.x, 1.8, sh.z, 22, color, 7.5);
    if (sh.kind === 'krew') {
      const cost = Math.min(18, Math.max(0, this.hp - 10));
      this.hp -= cost;
      this.bell = this.bellChargeGain(50);
      this.stageShrineDmgMult += 0.15;
      this.showNarrator('KAPLICZKA KRWI: +15% obrażeń i +50% ładowania Dzwonu!', 'virtue', 2.8);
    } else if (sh.kind === 'lampa') {
      this.light = 100;
      this.shield = Math.min(80, this.shield + 30);
      this.showNarrator('LATARNIA ŁASKI: Pełne Światło i +30 Pancerza!', 'virtue', 2.8);
    } else {
      this.shrineRushTimer = 7.0;
      this.showNarrator('KLEPSYDRA ZAĆMIENIA: 7 s Szału Cooldownów!', 'virtue', 2.8);
    }
    this.pushHudSnapshot(true);
    return true;
  }

  private spawnInitialShowcaseSeals() {
    for (const s of this.seals) this.scene.remove(s.group);
    this.seals = [];
    const positions = [
      [-10, -6],
      [10, -6],
      [0, -11],
    ];
    for (const [x, z] of positions) {
      const y = sampleArenaGroundHeight(x, z, this.arena.platforms);
      const built = buildSealShrine(this.textures);
      built.group.position.set(x, y, z);
      this.scene.add(built.group);
      this.seals.push({
        id: this.nextId++,
        ...built,
        x,
        z,
        hp: 75,
        maxHp: 75,
        alive: true,
        hitFlash: 0,
      });
    }
  }

  private spawnStageSeals(count: number) {
    for (let i = 0; i < count; i++) {
      let angle = ((i + 0.5) / count) * Math.PI * 2 + Math.PI * 0.15;
      let dist = 10.5 + (i % 2) * 5.2;
      let x = Math.cos(angle) * dist;
      let z = Math.sin(angle) * dist;
      for (let attempt = 0; attempt < 10; attempt++) {
        if (!this.isBlockedSpot(x, z, 2.5)) break;
        angle += 0.28;
        dist = 10.0 + (attempt % 4) * 3.0;
        x = Math.cos(angle) * dist;
        z = Math.sin(angle) * dist;
      }
      const y = sampleArenaGroundHeight(x, z, this.arena.platforms);
      const built = buildSealShrine(this.textures);
      built.group.position.set(x, y, z);
      this.scene.add(built.group);
      this.seals.push({
        id: this.nextId++,
        ...built,
        x,
        z,
        hp: 70 + this.stage * 18,
        maxHp: 70 + this.stage * 18,
        alive: true,
        hitFlash: 0,
      });
    }
  }

  private clearDynamicEntities() {
    for (const e of this.enemies) this.scene.remove(e.group);
    this.enemies = [];
    for (const s of this.seals) this.scene.remove(s.group);
    this.seals = [];
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];
    for (const p of this.playerProjectiles) this.scene.remove(p.mesh);
    this.playerProjectiles = [];
    for (const z of this.burnZones) this.scene.remove(z.mesh);
    this.burnZones = [];
    for (const b of this.blightPools) this.scene.remove(b.mesh);
    this.blightPools = [];
    for (const h of this.ashHazards) this.scene.remove(h.mesh);
    this.ashHazards = [];
    for (const r of this.floorRings) this.scene.remove(r.mesh);
    this.floorRings = [];
    for (const v of this.vortexes) this.scene.remove(v.group);
    this.vortexes = [];
    for (const w of this.emberWaves) this.scene.remove(w.mesh);
    this.emberWaves = [];
    for (const sc of this.scorchDecals) this.scene.remove(sc.mesh);
    this.scorchDecals = [];
    for (const lb of this.lanceBeams) this.scene.remove(lb.mesh);
    this.lanceBeams = [];
    for (const arc of this.lightningArcs) {
      arc.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
          ((obj as THREE.Mesh).material as THREE.Material).dispose();
        }
      });
      this.scene.remove(arc.group);
    }
    this.lightningArcs = [];
    for (const ir of this.hitImpactRings) {
      ir.mesh.geometry.dispose();
      (ir.mesh.material as THREE.Material).dispose();
      this.scene.remove(ir.mesh);
    }
    this.hitImpactRings = [];
    for (const bd of this.bloodDroplets) this.scene.remove(bd.mesh);
    this.bloodDroplets = [];
    for (const bs of this.bloodSplats) {
      bs.mesh.geometry.dispose();
      (bs.mesh.material as THREE.Material).dispose();
      this.scene.remove(bs.mesh);
    }
    this.bloodSplats = [];
    for (const sh of this.armorShards) this.scene.remove(sh.mesh);
    this.armorShards = [];
    for (const tr of this.projTrails) {
      (tr.mesh.material as THREE.Material).dispose();
      this.scene.remove(tr.mesh);
    }
    this.projTrails = [];
    for (const im of this.impactMarks) {
      im.mesh.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
          ((obj as THREE.Mesh).material as THREE.Material).dispose();
        }
      });
      this.scene.remove(im.mesh);
    }
    this.impactMarks = [];
    for (const sh of this.shrines) this.scene.remove(sh.group);
    this.shrines = [];
    for (const cz of this.consecrationZones) this.disposeObject3D(cz.group);
    this.consecrationZones = [];
    for (const ch of this.relicChests) this.disposeObject3D(ch.group);
    this.relicChests = [];
    for (const vr of this.voidRifts) this.disposeObject3D(vr.group);
    this.voidRifts = [];
    for (const u of this.supplyUrns) this.disposeObject3D(u.mesh);
    this.supplyUrns = [];
    for (const e of this.enemies) {
      if (e.segments) for (const seg of e.segments) this.scene.remove(seg);
    }
    for (const ln of this.tetherLines) {
      ln.geometry.dispose();
      (ln.material as THREE.Material).dispose();
      this.scene.remove(ln);
    }
    this.tetherLines = [];
    this.damagePopups = [];
    for (const k of this.pickups) this.scene.remove(k.mesh);
    this.pickups = [];
    this.cutscene = null;
    this.inConsecration = false;
    this.arena.eyeGazeCone.visible = false;
    this.arena.eyeGazeRing.visible = false;
  }

  private setPhase(next: GamePhase) {
    this.phase = next;
    document.body.dataset.state = next === 'perk-select' || next === 'urn-select' ? 'playing' : next;
    this.weaponMount.visible = next !== 'title' && !this.cutscene;
    this.pushHudSnapshot(true);
  }

  private switchWeapon(wid: WeaponId) {
    if (this.activeWeapon === wid) return;
    this.activeWeapon = wid;
    this.syncWeaponVisibility();
    this.weaponRecoil = 0.085;
    this.pushHudSnapshot(true);
  }

  private syncWeaponVisibility() {
    for (const [id, model] of this.weaponModels.entries()) {
      model.group.visible = id === this.activeWeapon;
    }
  }

  private syncWeaponEvolutionVisuals() {
    for (const [id, pack] of this.weaponModels.entries()) {
      const evolved = this.evolvedWeapons.has(id);
      const scale = evolved ? 1.07 : 1.0;
      pack.coreMesh.scale.setScalar(scale);
      if ('emissiveIntensity' in pack.coreMat) {
        (pack.coreMat as THREE.MeshPhysicalMaterial).emissiveIntensity = evolved ? 3.2 : 2.1;
      }
      if ('color' in pack.coreMat) {
        const base =
          id === 'gwiazda'
            ? 0xd9b8ff
            : id === 'garlacz'
              ? 0xf4e3be
              : id === 'kusza'
                ? 0xf4e3be
                : id === 'berlo'
                  ? 0xe2c4ff
                  : 0xff8d2c;
        (pack.coreMat as THREE.MeshBasicMaterial).color.setHex(evolved ? 0xffd27a : base);
      }
    }
  }

  private showNarrator(text: string, tone: 'normal' | 'danger' | 'virtue' | 'affliction', duration = 2.8) {
    this.narratorLine = text;
    this.narratorTone = tone;
    this.narratorTimer = duration;
  }

  private checkPowerUp() {
    while (this.powerLevel < 4 && this.powerXp >= powerXpRequired(this.powerLevel)) {
      this.powerXp -= powerXpRequired(this.powerLevel);
      this.powerLevel += 1;
      this.shield = Math.min(60, this.shield + 20);
      this.audio.playSealBreak();
      this.showNarrator(
        this.powerLevel === 2 ? 'MOC 2/4 — Odblokowano ALT (PPM)!' : `MOC wzrosła do ${this.powerLevel}/4!`,
        'virtue',
        3.0,
      );
    }
  }

  private emitParticles(x: number, y: number, z: number, count: number, colorHex: number, speed = 5.5) {
    _color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const i3 = idx * 3;
      this.particlePositions[i3] = x + (Math.random() - 0.5) * 0.25;
      this.particlePositions[i3 + 1] = y + (Math.random() - 0.5) * 0.25;
      this.particlePositions[i3 + 2] = z + (Math.random() - 0.5) * 0.25;
      const theta = Math.random() * Math.PI * 2;
      const up = 0.22 + Math.random() * 0.85;
      const spd = speed * (0.45 + Math.random() * 0.85);
      this.particleVelX[idx] = Math.cos(theta) * spd * (1 - up * 0.4);
      this.particleVelY[idx] = up * spd;
      this.particleVelZ[idx] = Math.sin(theta) * spd * (1 - up * 0.4);
      this.particleLife[idx] = 0.28 + Math.random() * 0.36;
      this.particleMaxLife[idx] = this.particleLife[idx];
      this.particleColors[i3] = _color.r;
      this.particleColors[i3 + 1] = _color.g;
      this.particleColors[i3 + 2] = _color.b;
    }
  }

  private tryFire(isAlt: boolean) {
    const def = WEAPONS[this.activeWeapon];
    if (isAlt) {
      if (this.powerLevel < 2) {
        this.showNarrator('ALT (PPM) wymaga MOCY 2/4.', 'normal', 1.6);
        return;
      }
      if (this.altCooldown > 0) return;
      this.altCooldown = def.altCooldown;
      this.sanity = Math.max(0, this.sanity - def.altCostSanity);
    } else {
      if (this.fireCooldown > 0) return;
      const fireRateMult =
        (this.transmuteActive ? 0.72 : 1) *
        (this.combo >= 5 ? 0.85 : 1) *
        (this.shrineRushTimer > 0 ? 0.75 : 1) *
        (this.inConsecration ? 0.68 : 1);
      this.fireCooldown = def.fireRate * fireRateMult;
    }

    this.audio.playShoot(this.activeWeapon, isAlt);
    this.weaponHeat = Math.min(1, this.weaponHeat + (isAlt ? 0.42 : 0.14));
    this.weaponRecoil = Math.min(0.28, this.weaponRecoil + def.recoil * (isAlt ? 1.7 : 1));
    this.muzzleFlashTimer = this.settings.reduceFlash ? 0 : 0.06;
    this.muzzleLight.color.setHex(def.color);
    this.muzzleLight.intensity = this.settings.reduceFlash ? 0 : isAlt ? 2.4 : 1.35;
    this.trauma = Math.min(1, this.trauma + (this.settings.reduceFlash ? 0 : isAlt ? 0.26 : def.recoil * 0.55));

    const activeModel = this.weaponModels.get(this.activeWeapon)!;
    activeModel.muzzleFlashSprite.visible = !this.settings.reduceFlash;
    activeModel.muzzleFlashSprite.rotation.z = Math.random() * Math.PI;

    if (def.lightRestore) {
      this.light = Math.min(100, this.light + def.lightRestore);
    }

    const muzzleWorld = _v3.copy(activeModel.muzzlePos);
    activeModel.group.localToWorld(muzzleWorld);

    const evolved = this.evolvedWeapons.has(this.activeWeapon);
    const hasBlackSun = getActiveResonances(this.perks).some((r) => r.id === 'czarne_slonce');
    const pierce = hasBlackSun && this.light < 25;

    // Crosshair convergence point (so bullets visibly fly from muzzle straight into the reticle!)
    _forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    const camPos = _v1.set(this.px, this.py + 1.72, this.pz);
    let targetDist = def.range;
    for (const enemy of this.enemies) {
      if (enemy.state === 'dying') continue;
      const dx = enemy.x - camPos.x;
      const dy = enemy.y + enemy.height * 0.55 - camPos.y;
      const dz = enemy.z - camPos.z;
      const proj = dx * _forward.x + dy * _forward.y + dz * _forward.z;
      if (proj < 1.5 || proj > targetDist) continue;
      const distSq =
        (enemy.x - (camPos.x + _forward.x * proj)) ** 2 +
        (enemy.y + enemy.height * 0.55 - (camPos.y + _forward.y * proj)) ** 2 +
        (enemy.z - (camPos.z + _forward.z * proj)) ** 2;
      if (distSq <= (enemy.radius * 1.25) ** 2) {
        targetDist = proj;
      }
    }
    const convergence = _v2.copy(camPos).addScaledVector(_forward, Math.max(4, targetDist));

    const pact = PACT_MAP[this.activePactId];
    const metaDmgMult =
      (1 + (this.meta.upgrades?.dmg || 0) * 0.07) * this.stageShrineDmgMult * this.stageAnomaly.playerDmgMult;

    // Hitscan check against destructible urns & chests
    if (def.isChainLightning || (def.isHitscan && !isAlt)) {
      for (const urn of this.supplyUrns) {
        if (urn.smashed) continue;
        const dx = urn.x - camPos.x;
        const dy = urn.y + 0.65 - camPos.y;
        const dz = urn.z - camPos.z;
        const proj = dx * _forward.x + dy * _forward.y + dz * _forward.z;
        if (proj < 0.8 || proj > def.range) continue;
        const dSq =
          (urn.x - (camPos.x + _forward.x * proj)) ** 2 +
          (urn.y + 0.65 - (camPos.y + _forward.y * proj)) ** 2 +
          (urn.z - (camPos.z + _forward.z * proj)) ** 2;
        if (dSq <= 0.9 * 0.9) this.smashSupplyUrn(urn);
      }
      for (const ch of this.relicChests) {
        if (ch.opened) continue;
        const dx = ch.x - camPos.x;
        const dy = ch.y + 0.7 - camPos.y;
        const dz = ch.z - camPos.z;
        const proj = dx * _forward.x + dy * _forward.y + dz * _forward.z;
        if (proj < 0.8 || proj > def.range) continue;
        const dSq =
          (ch.x - (camPos.x + _forward.x * proj)) ** 2 +
          (ch.y + 0.7 - (camPos.y + _forward.y * proj)) ** 2 +
          (ch.z - (camPos.z + _forward.z * proj)) ** 2;
        if (dSq <= 1.25 * 1.25) this.openRelicChest(ch);
      }
    }

    // Chain-lightning storm arcs for Berło Zaćmienia (LPM & Alt)
    if (def.isChainLightning) {
      const rayDir = _aimDir.copy(convergence).sub(muzzleWorld).normalize();
      let primaryHit: { enemy: EnemyActor; dist: number; hitY: number } | null = null;
      for (const enemy of this.enemies) {
        if (enemy.state === 'dying') continue;
        const dx = enemy.x - camPos.x;
        const dy = enemy.y + enemy.height * 0.52 - camPos.y;
        const dz = enemy.z - camPos.z;
        const proj = dx * _forward.x + dy * _forward.y + dz * _forward.z;
        if (proj < 1.0 || proj > def.range) continue;
        const px = camPos.x + _forward.x * proj;
        const py = camPos.y + _forward.y * proj;
        const pz = camPos.z + _forward.z * proj;
        const dSq = (enemy.x - px) ** 2 + (enemy.y + enemy.height * 0.52 - py) ** 2 + (enemy.z - pz) ** 2;
        if (dSq <= (enemy.radius * 1.38) ** 2 && (!primaryHit || proj < primaryHit.dist)) {
          primaryHit = { enemy, dist: proj, hitY: py };
        }
      }

      const endPoint = primaryHit
        ? new THREE.Vector3(primaryHit.enemy.x, primaryHit.hitY, primaryHit.enemy.z)
        : new THREE.Vector3().copy(camPos).addScaledVector(_forward, Math.min(28, def.range));
      const arcGroup = buildLightningArcMesh(muzzleWorld, endPoint, isAlt ? 0xffd27a : 0xdcb8ff);
      this.scene.add(arcGroup);
      this.lightningArcs.push({ group: arcGroup, life: 0.16 });
      this.emitParticles(muzzleWorld.x, muzzleWorld.y, muzzleWorld.z, 5, def.color, 4.5);

      if (primaryHit) {
        const critChance = Math.min(
          1,
          computeCritChance(
            CLASSES[this.selectedClass].baseCrit + (this.meta.upgrades?.crit || 0) * 0.03,
            this.light / 100,
            this.perks,
            this.resolve,
            this.transmuteActive,
            this.inEyeGaze,
          ) +
            pact.critBonus +
            this.stageAnomaly.critBonus,
        );
        const chainTargets: Array<{ enemy: EnemyActor; hitY: number; jump: number }> = [
          { enemy: primaryHit.enemy, hitY: primaryHit.hitY, jump: 0 },
        ];
        const visited = new Set<number>([primaryHit.enemy.id]);
        const maxJumps = (isAlt ? 5 : 2) + (evolved ? 1 : 0);
        let cur = primaryHit.enemy;
        for (let j = 1; j <= maxJumps; j++) {
          let bestNext: EnemyActor | null = null;
          let bestD = 9.5;
          for (const cand of this.enemies) {
            if (cand.state === 'dying' || visited.has(cand.id)) continue;
            const d = Math.hypot(cand.x - cur.x, cand.z - cur.z);
            if (d < bestD) {
              bestD = d;
              bestNext = cand;
            }
          }
          if (!bestNext) break;
          visited.add(bestNext.id);
          const fromPt = new THREE.Vector3(cur.x, cur.y + cur.height * 0.55, cur.z);
          const toPt = new THREE.Vector3(bestNext.x, bestNext.y + bestNext.height * 0.55, bestNext.z);
          const jumpArc = buildLightningArcMesh(fromPt, toPt, isAlt ? 0xffa638 : 0xb875ff);
          this.scene.add(jumpArc);
          this.lightningArcs.push({ group: jumpArc, life: 0.16 });
          chainTargets.push({ enemy: bestNext, hitY: bestNext.y + bestNext.height * 0.55, jump: j });
          cur = bestNext;
        }

        for (const t of chainTargets) {
          const hitWeak = t.jump === 0 && t.hitY > t.enemy.y + t.enemy.height * 0.66;
          const isCrit = this.riposteTimer > 0 || Math.random() < critChance;
          let dmg = computeDamage({
            baseDamage: def.damage * (isAlt ? 1.45 : 1) * Math.pow(0.76, t.jump) * metaDmgMult * pact.dmgMult * (this.riposteTimer > 0 ? 1.6 : 1),
            powerLevel: this.powerLevel,
            isCrit,
            statuses: t.enemy.statuses,
            perks: this.perks,
            resolve: this.resolve,
            lightRatio: this.light / 100,
            transmuteActive: this.transmuteActive,
            hitWeakspot: hitWeak,
            weaponEvolved: evolved,
          });
          if (t.enemy.isRecoveryVulnerable) dmg = Math.round(dmg * 1.35);
          this.damageEnemy(
            t.enemy,
            dmg,
            isCrit,
            hitWeak,
            rayDir.x * def.knockback,
            rayDir.z * def.knockback,
            isAlt ? 'mark' : def.applyStatus,
          );
          this.spawnEnemyImpactDebris(t.enemy, t.enemy.x, t.hitY, t.enemy.z, rayDir.x, rayDir.y, rayDir.z, isCrit, hitWeak);
          this.spawnWeaponHitVfx('berlo', t.enemy.x, t.hitY, t.enemy.z, isCrit);
          this.hitFlash = isCrit ? 1.0 : 0.78;
        }
      } else {
        this.spawnHitImpactRing(endPoint.x, endPoint.y, endPoint.z, 0xc88cff, 1.8, 0.18);
      }
      return;
    }

    // Hitscan piercing rail beam for Lanca Popiołu (LPM)
    if (def.isHitscan && !isAlt) {
      const rayDir = _aimDir.copy(convergence).sub(muzzleWorld).normalize();
      const hits: Array<{ enemy: EnemyActor; dist: number; hitY: number }> = [];
      for (const enemy of this.enemies) {
        if (enemy.state === 'dying') continue;
        const dx = enemy.x - camPos.x;
        const dy = enemy.y + enemy.height * 0.52 - camPos.y;
        const dz = enemy.z - camPos.z;
        const proj = dx * _forward.x + dy * _forward.y + dz * _forward.z;
        if (proj < 1.0 || proj > def.range) continue;
        const px = camPos.x + _forward.x * proj;
        const py = camPos.y + _forward.y * proj;
        const pz = camPos.z + _forward.z * proj;
        const dSq = (enemy.x - px) ** 2 + (enemy.y + enemy.height * 0.52 - py) ** 2 + (enemy.z - pz) ** 2;
        if (dSq <= (enemy.radius * 1.32) ** 2) {
          hits.push({ enemy, dist: proj, hitY: py });
        }
      }
      hits.sort((a, b) => a.dist - b.dist);
      const maxHits = def.pierce + (evolved ? 2 : 0);
      const usedHits = hits.slice(0, maxHits);

      // Check ray intersection against stone pillars or basalt floor to leave 3D railgun scars
      let worldDist = def.range;
      let pillarHit: { x: number; y: number; z: number; nx: number; nz: number } | null = null;
      for (const col of this.arena.colliders) {
        const dx = col.x - camPos.x;
        const dz = col.z - camPos.z;
        const horizLen = Math.hypot(_forward.x, _forward.z) || 1;
        const fx = _forward.x / horizLen;
        const fz = _forward.z / horizLen;
        const tProj = (dx * fx + dz * fz) / horizLen;
        if (tProj < 1.0 || tProj > worldDist) continue;
        const hx = camPos.x + _forward.x * tProj;
        const hy = camPos.y + _forward.y * tProj;
        const hz = camPos.z + _forward.z * tProj;
        if (hy > 0.2 && hy < 5.8 && Math.hypot(hx - col.x, hz - col.z) <= col.radius) {
          worldDist = tProj;
          const nLen = Math.hypot(hx - col.x, hz - col.z) || 1;
          pillarHit = {
            x: col.x + ((hx - col.x) / nLen) * (col.radius - 0.12),
            y: hy,
            z: col.z + ((hz - col.z) / nLen) * (col.radius - 0.12),
            nx: (hx - col.x) / nLen,
            nz: (hz - col.z) / nLen,
          };
        }
      }
      if (!pillarHit && _forward.y < -0.04) {
        const tFloor = (0.08 - camPos.y) / _forward.y;
        if (tFloor > 1.2 && tFloor < def.range && Math.hypot(camPos.x + _forward.x * tFloor, camPos.z + _forward.z * tFloor) < ARENA_RADIUS) {
          worldDist = tFloor;
          const fx = camPos.x + _forward.x * tFloor;
          const fz = camPos.z + _forward.z * tFloor;
          const fy = sampleArenaGroundHeight(fx, fz, this.arena.platforms) + 0.048;
          this.spawnWorldImpactMark(fx, fy, fz, 0, 1, 0, evolved ? 0xffe4a0 : def.color, 1.3);
        }
      }
      if (pillarHit) {
        this.spawnWorldImpactMark(pillarHit.x, pillarHit.y, pillarHit.z, pillarHit.nx, 0, pillarHit.nz, evolved ? 0xffe4a0 : def.color, 1.15);
        this.spawnArmorShards(pillarHit.x, pillarHit.y, pillarHit.z, pillarHit.nx, pillarHit.nz, 3, 'obsidian', 0.72);
      }

      const hitReach = usedHits.length > 0 ? Math.min(worldDist, usedHits[usedHits.length - 1].dist + 2.5) : worldDist;
      const endPoint = _v2.copy(camPos).addScaledVector(_forward, hitReach);
      const beamMesh = buildLanceBeamMesh(muzzleWorld, endPoint, evolved ? 0xffe4a0 : def.color);
      this.scene.add(beamMesh);
      this.lanceBeams.push({ mesh: beamMesh, life: 0.16 });

      const critChance = Math.min(
        1,
        computeCritChance(
          CLASSES[this.selectedClass].baseCrit + (this.meta.upgrades?.crit || 0) * 0.03,
          this.light / 100,
          this.perks,
          this.resolve,
          this.transmuteActive,
          this.inEyeGaze,
        ) +
          pact.critBonus +
          this.stageAnomaly.critBonus,
      );
      for (const h of usedHits) {
        if (h.dist > worldDist + 0.5) continue;
        const hitWeak = h.hitY > h.enemy.y + h.enemy.height * 0.66;
        const isCrit = this.riposteTimer > 0 || Math.random() < critChance;
        let dmg = computeDamage({
          baseDamage: def.damage * metaDmgMult * pact.dmgMult * (this.riposteTimer > 0 ? 1.6 : 1),
          powerLevel: this.powerLevel,
          isCrit,
          statuses: h.enemy.statuses,
          perks: this.perks,
          resolve: this.resolve,
          lightRatio: this.light / 100,
          transmuteActive: this.transmuteActive,
          hitWeakspot: hitWeak,
          weaponEvolved: evolved,
        });
        if (h.enemy.isRecoveryVulnerable) dmg = Math.round(dmg * 1.35);
        this.damageEnemy(h.enemy, dmg, isCrit, hitWeak, rayDir.x * def.knockback, rayDir.z * def.knockback, def.applyStatus);
        this.spawnEnemyImpactDebris(h.enemy, h.enemy.x, h.hitY, h.enemy.z, rayDir.x, rayDir.y, rayDir.z, isCrit, hitWeak);
        if (hitWeak) {
          this.weakspotBanner = 'SŁABY PUNKT!';
          this.weakspotBannerTimer = 0.65;
        }
        this.hitFlash = isCrit ? 1.0 : 0.8;
        this.spawnWeaponHitVfx('lanca', h.enemy.x, h.hitY, h.enemy.z, isCrit);
      }
      this.emitParticles(muzzleWorld.x, muzzleWorld.y, muzzleWorld.z, 5, def.color, 4.2);
      return;
    }

    const pellets = isAlt
      ? this.activeWeapon === 'garlacz'
        ? 1
        : this.activeWeapon === 'kadzielnica' || this.activeWeapon === 'lanca'
          ? 3
          : this.activeWeapon === 'grimoire'
            ? 4
            : this.activeWeapon === 'kusza'
              ? 5
              : 1
      : def.pellets;

    for (let p = 0; p < pellets; p++) {
      const spreadScale = isAlt && (this.activeWeapon === 'kadzielnica' || this.activeWeapon === 'lanca') ? 2.4 : 1;
      _aimDir.copy(convergence).sub(muzzleWorld).normalize();
      if (
        def.spread > 0 ||
        (isAlt &&
          (this.activeWeapon === 'kadzielnica' ||
            this.activeWeapon === 'lanca' ||
            this.activeWeapon === 'grimoire' ||
            this.activeWeapon === 'kusza'))
      ) {
        const yawSpread =
          isAlt && (this.activeWeapon === 'kadzielnica' || this.activeWeapon === 'lanca')
            ? (p - 1) * 0.14
            : isAlt && this.activeWeapon === 'grimoire'
              ? (p - 1.5) * 0.11
              : isAlt && this.activeWeapon === 'kusza'
                ? (p - 2) * 0.085
                : (Math.random() - 0.5) * def.spread * spreadScale;
        const pitchSpread = (Math.random() - 0.5) * def.spread * (this.activeWeapon === 'garlacz' ? 0.72 : 0.85);
        _euler.set(pitchSpread, yawSpread, 0, 'YXZ');
        _aimDir.applyEuler(_euler).normalize();
      }

      const speed = def.projSpeed * (isAlt ? 0.88 : 1);
      const mesh = buildPlayerProjectileMesh(this.activeWeapon, isAlt, evolved);
      mesh.position.copy(muzzleWorld);
      mesh.lookAt(muzzleWorld.x + _aimDir.x, muzzleWorld.y + _aimDir.y, muzzleWorld.z + _aimDir.z);
      this.scene.add(mesh);

      const dmgMult = isAlt
        ? this.activeWeapon === 'garlacz'
          ? 5.4
          : this.activeWeapon === 'gwiazda'
            ? 2.8
            : this.activeWeapon === 'lanca'
              ? 1.75
              : this.activeWeapon === 'grimoire'
                ? 1.5
                : this.activeWeapon === 'kusza'
                  ? 1.35
                  : 1.9
        : 1;

      const pierceCount = pierce ? 99 : Math.max(1, def.pierce + (evolved ? 1 : 0));
      this.playerProjectiles.push({
        mesh,
        weaponId: this.activeWeapon,
        isAlt,
        evolved,
        x: muzzleWorld.x,
        y: muzzleWorld.y,
        z: muzzleWorld.z,
        prevX: muzzleWorld.x,
        prevY: muzzleWorld.y,
        prevZ: muzzleWorld.z,
        trailAccum: 0,
        vx: _aimDir.x * speed,
        vy: _aimDir.y * speed + (this.activeWeapon === 'kadzielnica' ? 2.6 : 0),
        vz: _aimDir.z * speed,
        gravity: this.activeWeapon === 'kadzielnica' ? 11.5 : 0,
        life: Math.min(2.2, def.range / speed + 0.25),
        damage: def.damage * dmgMult * metaDmgMult * pact.dmgMult,
        knockback: def.knockback * (isAlt ? 1.5 : 1),
        applyStatus: def.applyStatus,
        pierce: pierce || (isAlt && (this.activeWeapon === 'garlacz' || this.activeWeapon === 'lanca' || this.activeWeapon === 'kusza')),
        pierceLeft: isAlt && this.activeWeapon === 'garlacz' ? 99 : isAlt && this.activeWeapon === 'kusza' ? 3 : pierceCount,
        powerLevelSnap: this.powerLevel,
        hitIds: new Set<number>(),
        hitSealIds: new Set<number>(),
      });
    }

    // Small glowing muzzle burst particles
    this.emitParticles(muzzleWorld.x, muzzleWorld.y, muzzleWorld.z, isAlt ? 5 : 2, def.color, 3.2);
  }

  private spawnHitImpactRing(x: number, y: number, z: number, colorHex: number, maxScale = 2.6, duration = 0.24) {
    const mesh = buildHitImpactRingMesh(colorHex);
    mesh.position.set(x, y, z);
    mesh.lookAt(this.camera.position);
    this.scene.add(mesh);
    this.hitImpactRings.push({ mesh, age: 0, duration, maxScale });
  }

  private spawnWeaponHitVfx(weaponId: WeaponId, x: number, y: number, z: number, isCrit: boolean) {
    const col = isCrit ? 0xffc14f : WEAPONS[weaponId].color;
    const count = isCrit ? 14 : 9;
    this.emitParticles(x, y, z, count, col, isCrit ? 7.8 : 6.2);
    const scale = weaponId === 'kadzielnica' ? 3.5 : weaponId === 'garlacz' ? 2.4 : weaponId === 'berlo' ? 3.1 : 2.7;
    this.spawnHitImpactRing(x, y, z, col, scale, isCrit ? 0.28 : 0.21);
    if (weaponId === 'kadzielnica' || weaponId === 'berlo') {
      this.spawnScorchDecal(x, z, weaponId === 'kadzielnica' ? 1.25 : 0.9);
    }
  }

  private tryFireSpecial() {
    const def = WEAPONS[this.activeWeapon];
    if (this.specialCooldown > 0) return;
    this.specialCooldown = def.specialCooldown;
    this.audio.playSpecial();
    this.trauma = Math.min(1, this.trauma + 0.36);
    this.weaponHeat = 1.0;

    if (this.activeWeapon === 'lanca') {
      // Sweeping piercing arc fan
      this.triggerAoE(this.px, this.pz, 12.5, 64 + this.powerLevel * 12, 0xd9e8ff, 'bleed');
      this.showNarrator('ROZDARCIE NIEBIOS!', 'virtue', 1.4);
    } else if (this.activeWeapon === 'garlacz') {
      // 360 bone-shatter nova
      this.triggerAoE(this.px, this.pz, 10.5, 58 + this.powerLevel * 10, 0xf4e3be, 'stagger');
      this.showNarrator('NOVA ODŁAMKÓW!', 'virtue', 1.4);
    } else if (this.activeWeapon === 'gwiazda') {
      // Spawn twin gravity vortexes forward
      _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.spawnVortex(this.px + _forward.x * 8, 1.4, this.pz + _forward.z * 8, 28 + this.powerLevel * 6);
      this.spawnFloorRing(this.px, this.pz, 0xb685ff, 8.5, 0.48);
      this.showNarrator('RÓJ ZAĆMIENIA!', 'virtue', 1.4);
    } else if (this.activeWeapon === 'kadzielnica') {
      // Burning ring around player + Light surge
      this.light = Math.min(100, this.light + 22);
      this.spawnBurnZone(this.px, this.pz);
      this.triggerAoE(this.px, this.pz, 9.5, 54 + this.powerLevel * 11, 0xff8b30, 'burn');
      this.showNarrator('STOS POPIOŁÓW!', 'virtue', 1.4);
    } else if (this.activeWeapon === 'kusza') {
      // Szpikulec: 7-bolt fan + bleed & stagger
      const activeModel = this.weaponModels.get('kusza')!;
      const muzzleWorld = _v3.copy(activeModel.muzzlePos);
      activeModel.group.localToWorld(muzzleWorld);
      _forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      for (let p = 0; p < 7; p++) {
        _aimDir.copy(_forward);
        _euler.set(0, (p - 3) * 0.125, 0, 'YXZ');
        _aimDir.applyEuler(_euler).normalize();
        const mesh = buildPlayerProjectileMesh('kusza', false, true);
        mesh.position.copy(muzzleWorld);
        mesh.lookAt(muzzleWorld.x + _aimDir.x, muzzleWorld.y + _aimDir.y, muzzleWorld.z + _aimDir.z);
        this.scene.add(mesh);
        this.playerProjectiles.push({
          mesh,
          weaponId: 'kusza',
          isAlt: true,
          evolved: true,
          x: muzzleWorld.x,
          y: muzzleWorld.y,
          z: muzzleWorld.z,
          prevX: muzzleWorld.x,
          prevY: muzzleWorld.y,
          prevZ: muzzleWorld.z,
          trailAccum: 0,
          vx: _aimDir.x * 86,
          vy: _aimDir.y * 86,
          vz: _aimDir.z * 86,
          gravity: 0,
          life: 1.2,
          damage: (44 + this.powerLevel * 10) * this.stageShrineDmgMult,
          knockback: 7.5,
          applyStatus: 'bleed',
          pierce: true,
          pierceLeft: 5,
          powerLevelSnap: this.powerLevel,
          hitIds: new Set<number>(),
          hitSealIds: new Set<number>(),
        });
      }
      this.showNarrator('SALWA SZPIKULCA!', 'virtue', 1.4);
    } else if (this.activeWeapon === 'berlo') {
      // Rekwiem: multi-enemy lightning storm from player
      const origin = new THREE.Vector3(this.px, this.py + 1.5, this.pz);
      let struck = 0;
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (Math.hypot(e.x - this.px, e.z - this.pz) <= 18 && struck < 7) {
          struck++;
          const arc = buildLightningArcMesh(origin, new THREE.Vector3(e.x, e.y + e.height * 0.6, e.z), 0xe6c8ff);
          this.scene.add(arc);
          this.lightningArcs.push({ group: arc, life: 0.28 });
          this.damageEnemy(e, (68 + this.powerLevel * 14) * this.stageShrineDmgMult, true, false, 0, 0, 'stagger');
          this.spawnWeaponHitVfx('berlo', e.x, e.y + e.height * 0.6, e.z, true);
        }
      }
      this.spawnFloorRing(this.px, this.pz, 0xc88cff, 16, 0.55);
      this.showNarrator('BURZA REKWIEM!', 'virtue', 1.4);
    } else {
      // Grimoire Liturgia: marks & burns every nearby foe
      this.triggerAoE(this.px, this.pz, 14.0, 48 + this.powerLevel * 10, 0x9c5ce6, 'mark');
      for (const e of this.enemies) {
        if (e.state !== 'dying' && Math.hypot(e.x - this.px, e.z - this.pz) <= 14.0) {
          e.statuses.burn = 4.0;
        }
      }
      this.showNarrator('LITURGIA POPIOŁU!', 'virtue', 1.4);
    }
    this.pushHudSnapshot(true);
  }

  private spawnFloorRing(x: number, z: number, colorHex: number, maxRadius: number, duration = 0.52) {
    const mesh = buildFloorRingVfxMesh(colorHex);
    const groundY = sampleArenaGroundHeight(x, z, this.arena.platforms);
    mesh.position.set(x, groundY + 0.14, z);
    this.scene.add(mesh);
    this.floorRings.push({ mesh, age: 0, duration, maxRadius });
  }

  private spawnDamagePopup(x: number, y: number, z: number, text: string, color: string, crit = false) {
    if (this.damagePopups.length >= 22) {
      this.damagePopups.shift();
    }
    this.damagePopups.push({
      id: this.nextId++,
      x: x + (Math.random() - 0.5) * 0.5,
      y,
      z: z + (Math.random() - 0.5) * 0.5,
      vy: crit ? 2.9 : 2.1,
      text,
      color,
      crit,
      life: crit ? 0.92 : 0.72,
      maxLife: crit ? 0.92 : 0.72,
    });
  }

  private spawnBlightPool(x: number, z: number) {
    if (this.blightPools.length >= 5) {
      const oldest = this.blightPools.shift();
      if (oldest) this.scene.remove(oldest.mesh);
    }
    const mesh = buildBlightPoolMesh();
    mesh.position.set(x, sampleArenaGroundHeight(x, z, this.arena.platforms), z);
    this.scene.add(mesh);
    this.blightPools.push({ mesh, x, z, life: 6.5, maxLife: 6.5, tickTimer: 0.2 });
  }

  private spawnAshHazard(x: number, z: number) {
    const mesh = buildAshHazardMesh();
    mesh.position.set(x, sampleArenaGroundHeight(x, z, this.arena.platforms), z);
    this.scene.add(mesh);
    this.ashHazards.push({ mesh, x, z, timer: 1.35, duration: 1.35 });
  }

  private bellChargeGain(amount: number): number {
    const metaMult = 1 + (this.meta.upgrades?.bell || 0) * 0.1;
    const comboMult = 1 + Math.min(4, Math.max(0, this.combo - 1)) * 0.08;
    return chargeBell(
      this.bell,
      amount * metaMult * comboMult * this.stageAnomaly.bellGainMult,
      this.perks,
      this.resolve,
    );
  }

  private spawnScorchDecal(x: number, z: number, scale = 1) {
    if (this.scorchDecals.length >= 10) {
      const oldest = this.scorchDecals.shift();
      if (oldest) this.scene.remove(oldest.mesh);
    }
    const mesh = buildScorchDecalMesh(this.textures);
    mesh.position.set(x, sampleArenaGroundHeight(x, z, this.arena.platforms) + 0.042, z);
    mesh.scale.setScalar(scale);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    this.scene.add(mesh);
    this.scorchDecals.push({ mesh, life: 7.5, maxLife: 7.5 });
  }

  private spawnVortex(x: number, y: number, z: number, damage: number) {
    if (this.vortexes.length >= 2) {
      const old = this.vortexes.shift();
      if (old) this.scene.remove(old.group);
    }
    const v = buildVortexMesh();
    v.group.position.set(x, Math.max(1.2, y), z);
    this.scene.add(v.group);
    this.audio.playVortex();
    this.vortexes.push({
      ...v,
      x,
      y: Math.max(1.2, y),
      z,
      life: 1.55,
      maxLife: 1.55,
      tickTimer: 0.15,
      damage,
    });
  }

  private spawnEmberWave(x: number, z: number, damage: number, maxRadius = 19) {
    const mesh = buildEmberWaveMesh();
    mesh.position.set(x, sampleArenaGroundHeight(x, z, this.arena.platforms) + 0.36, z);
    this.scene.add(mesh);
    this.emberWaves.push({ mesh, x, z, radius: 1.0, maxRadius, speed: 12.5, damage, hitPlayer: false });
  }

  private spawnBurnZone(x: number, z: number) {
    if (this.burnZones.length >= 6) {
      const oldest = this.burnZones.shift();
      if (oldest) this.scene.remove(oldest.mesh);
    }
    const mesh = buildBurnZoneMesh();
    mesh.position.set(x, sampleArenaGroundHeight(x, z, this.arena.platforms), z);
    this.scene.add(mesh);
    this.spawnScorchDecal(x, z, 1.3);
    this.burnZones.push({ mesh, x, z, life: 4.5, maxLife: 4.5, tickTimer: 0.1 });
  }

  private spawnFloorBloodSplat(x: number, z: number, scale = 1.0) {
    if (this.bloodSplats.length >= 18) {
      const oldest = this.bloodSplats.shift();
      if (oldest) {
        oldest.mesh.geometry.dispose();
        (oldest.mesh.material as THREE.Material).dispose();
        this.scene.remove(oldest.mesh);
      }
    }
    const mesh = buildBloodSplatDecalMesh(this.textures);
    mesh.position.set(x, sampleArenaGroundHeight(x, z, this.arena.platforms) + 0.036, z);
    mesh.scale.setScalar(scale);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    this.scene.add(mesh);
    this.bloodSplats.push({ mesh, life: 11.0, maxLife: 11.0 });
  }

  private spawnBloodSplatter(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    count: number,
    isKill = false,
    scaleMult = 1.0,
  ) {
    if (isKill) {
      this.spawnFloorBloodSplat(x + (Math.random() - 0.5) * 0.6, z + (Math.random() - 0.5) * 0.6, (1.15 + Math.random() * 0.5) * scaleMult);
    }
    const cap = this.isSoftwareGl ? 18 : 34;
    for (let i = 0; i < count; i++) {
      if (this.bloodDroplets.length >= cap) {
        const oldest = this.bloodDroplets.shift();
        if (oldest) this.scene.remove(oldest.mesh);
      }
      const mesh = new THREE.Mesh(this.sharedBloodGeo, this.sharedBloodMat);
      const dropletScale = (0.7 + Math.random() * 0.75) * scaleMult;
      mesh.scale.set(dropletScale * 0.78, dropletScale * 1.38, dropletScale * 0.78);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const spread = isKill ? 1.5 : 0.95;
      const spd = (isKill ? 6.5 : 5.2) + Math.random() * 6.5;
      const vx = dirX * spd * 0.65 + (Math.random() - 0.5) * spd * spread;
      const vy = Math.max(1.2, dirY * spd * 0.4 + 2.2 + Math.random() * 4.5);
      const vz = dirZ * spd * 0.65 + (Math.random() - 0.5) * spd * spread;
      this.bloodDroplets.push({
        mesh,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        life: 1.4,
        canSplat: i < (isKill ? 4 : 2),
        splatScale: (0.45 + Math.random() * 0.45) * scaleMult,
      });
    }
  }

  private spawnArmorShards(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    count: number,
    variant: ArmorShardVariant,
    scaleMult = 1.0,
  ) {
    const cap = this.isSoftwareGl ? 16 : 28;
    const mat =
      variant === 'iron'
        ? this.sharedShardIronMat
        : variant === 'bone'
          ? this.sharedShardBoneMat
          : this.sharedShardObsidianMat;
    for (let i = 0; i < count; i++) {
      if (this.armorShards.length >= cap) {
        const oldest = this.armorShards.shift();
        if (oldest) this.scene.remove(oldest.mesh);
      }
      const mesh = new THREE.Mesh(this.sharedShardGeo, mat);
      const s = (0.75 + Math.random() * 0.7) * scaleMult;
      mesh.scale.set(s * 1.42, s * 0.44, s * 0.9);
      mesh.position.set(x, y, z);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.scene.add(mesh);

      const ang = Math.atan2(dirZ, dirX) + (Math.random() - 0.5) * 2.1;
      const spd = 4.2 + Math.random() * 6.8;
      this.armorShards.push({
        mesh,
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: 3.2 + Math.random() * 5.2,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 18,
        ry: (Math.random() - 0.5) * 18,
        rz: (Math.random() - 0.5) * 18,
        life: 3.2,
        maxLife: 3.2,
        bounces: 0,
        baseScale: s,
      });
    }
  }

  private spawnProjectileTrail(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex: number,
    thickness = 1.0,
    life = 0.22,
  ) {
    const cap = this.isSoftwareGl ? 20 : 34;
    if (this.projTrails.length >= cap) {
      const oldest = this.projTrails.shift();
      if (oldest) {
        (oldest.mesh.material as THREE.Material).dispose();
        this.scene.remove(oldest.mesh);
      }
    }
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.08) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sharedTrailGeo, mat);
    mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    mesh.scale.set(thickness, thickness, dist);
    mesh.lookAt(x2, y2, z2);
    this.scene.add(mesh);
    this.projTrails.push({ mesh, life, maxLife: life });
  }

  private spawnWorldImpactMark(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    colorHex = 0xffffff,
    scale = 1.0,
  ) {
    if (this.impactMarks.length >= 18) {
      const oldest = this.impactMarks.shift();
      if (oldest) {
        oldest.mesh.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
            ((obj as THREE.Mesh).material as THREE.Material).dispose();
          }
        });
        this.scene.remove(oldest.mesh);
      }
    }
    const mesh = buildImpactMarkMesh(this.textures, colorHex);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    if (ny > 0.7) {
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = Math.random() * Math.PI * 2;
    } else {
      mesh.lookAt(x + nx, y + ny, z + nz);
    }
    this.scene.add(mesh);
    this.impactMarks.push({ mesh, life: 8.5, maxLife: 8.5, isGroup: false });
  }

  private spawnEmbeddedBolt(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    evolved: boolean,
  ) {
    if (this.impactMarks.length >= 18) {
      const oldest = this.impactMarks.shift();
      if (oldest) {
        oldest.mesh.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
            ((obj as THREE.Mesh).material as THREE.Material).dispose();
          }
        });
        this.scene.remove(oldest.mesh);
      }
    }
    const bolt = buildEmbeddedBoltMesh(evolved);
    bolt.position.set(x - dirX * 0.16, y - dirY * 0.16, z - dirZ * 0.16);
    bolt.lookAt(x + dirX, y + dirY, z + dirZ);
    this.scene.add(bolt);
    this.impactMarks.push({ mesh: bolt, life: 8.5, maxLife: 8.5, isGroup: true });
  }

  private spawnEnemyImpactDebris(
    enemy: EnemyActor,
    hitX: number,
    hitY: number,
    hitZ: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    isCrit: boolean,
    hitWeak: boolean,
  ) {
    const info = getEnemyImpactMaterial(enemy.kind);
    if (info.hasBlood) {
      const count = isCrit || hitWeak ? 6 : 3;
      this.spawnBloodSplatter(hitX, hitY, hitZ, dirX, dirY, dirZ, count, false, info.debrisScale);
    }
    if (info.armorVariant) {
      const shardCount = isCrit || hitWeak ? 4 : 2;
      this.spawnArmorShards(hitX, hitY, hitZ, dirX, dirZ, shardCount, info.armorVariant, info.debrisScale);
    } else if (!info.hasBlood) {
      // Spectral enemy (Zjawa) bursts spectral violet wisps instead of blood
      this.emitParticles(hitX, hitY, hitZ, 6, 0x9c5ce6, 5.2);
    }
  }

  private updatePlayerProjectiles(dt: number) {
    const metaCritBonus = (this.meta.upgrades?.crit || 0) * 0.03;
    const pact = PACT_MAP[this.activePactId];
    const critChance = Math.min(
      1,
      computeCritChance(
        CLASSES[this.selectedClass].baseCrit + metaCritBonus,
        this.light / 100,
        this.perks,
        this.resolve,
        this.transmuteActive,
        this.inEyeGaze,
      ) +
        pact.critBonus +
        this.stageAnomaly.critBonus,
    );

    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const proj = this.playerProjectiles[i];
      const segPrevX = proj.x;
      const segPrevY = proj.y;
      const segPrevZ = proj.z;
      proj.life -= dt;
      proj.vy -= proj.gravity * dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.z += proj.vz * dt;
      proj.mesh.position.set(proj.x, proj.y, proj.z);
      proj.mesh.rotation.z += dt * 8;

      const stepDist = Math.hypot(proj.x - proj.prevX, proj.y - proj.prevY, proj.z - proj.prevZ);
      proj.trailAccum += stepDist;
      if (proj.trailAccum >= 0.65) {
        const trailCol =
          proj.weaponId === 'gwiazda'
            ? 0xb77cff
            : proj.weaponId === 'garlacz'
              ? 0xffd699
              : proj.weaponId === 'kusza'
                ? 0xf5dfb8
                : proj.weaponId === 'grimoire'
                  ? 0xb975ff
                  : 0xff8b30;
        const thick = proj.isAlt ? 1.5 : proj.weaponId === 'kusza' ? 0.72 : 1.0;
        this.spawnProjectileTrail(proj.prevX, proj.prevY, proj.prevZ, proj.x, proj.y, proj.z, trailCol, thick, proj.isAlt ? 0.26 : 0.18);
        proj.prevX = proj.x;
        proj.prevY = proj.y;
        proj.prevZ = proj.z;
        proj.trailAccum = 0;
      }

      // Trailing luminous embers behind visible projectiles
      if (Math.random() < (proj.isAlt ? 0.85 : 0.38)) {
        const trailCol =
          proj.weaponId === 'gwiazda' ? 0xb77cff : proj.weaponId === 'garlacz' ? 0xf2dec0 : 0xff8b30;
        this.emitParticles(proj.x, proj.y, proj.z, 1, trailCol, 1.1);
      }

      let remove = proj.life <= 0 || Math.hypot(proj.x, proj.z) > ARENA_RADIUS + 8;

      // Pillar cover blocks shots cleanly with sparks, 3D crater marks & embedded bolts
      if (!remove && proj.y < 5.8) {
        for (const col of this.arena.colliders) {
          if (Math.hypot(proj.x - col.x, proj.z - col.z) < col.radius) {
            const nLen = Math.hypot(proj.x - col.x, proj.z - col.z) || 1;
            const nx = (proj.x - col.x) / nLen;
            const nz = (proj.z - col.z) / nLen;
            const hitPx = col.x + nx * (col.radius - 0.1);
            const hitPz = col.z + nz * (col.radius - 0.1);
            const pSpd = Math.hypot(proj.vx, proj.vy, proj.vz) || 1;
            this.emitParticles(hitPx, proj.y, hitPz, 6, 0xcabca1, 4.4);
            this.spawnWorldImpactMark(hitPx, proj.y, hitPz, nx, 0, nz, WEAPONS[proj.weaponId].color, proj.isAlt ? 1.35 : 0.95);
            this.spawnArmorShards(hitPx, proj.y, hitPz, nx, nz, 2, 'obsidian', 0.65);
            if (proj.weaponId === 'kusza') {
              this.spawnEmbeddedBolt(hitPx, proj.y, hitPz, proj.vx / pSpd, proj.vy / pSpd, proj.vz / pSpd, proj.evolved);
            }
            if (proj.weaponId === 'kadzielnica') {
              this.spawnBurnZone(proj.x, proj.z);
              this.audio.playCenserShatter();
            } else if (proj.weaponId === 'gwiazda' && proj.isAlt) {
              this.spawnVortex(proj.x, proj.y, proj.z, proj.damage * 0.45);
            }
            remove = true;
            break;
          }
        }
      }

      // Hit ground or elevated deck → explode / spawn BurnZone, Gravity Vortex, or basalt impact scar
      const projGroundY = sampleArenaGroundHeight(proj.x, proj.z, this.arena.platforms);
      if (proj.y <= projGroundY + 0.18 && !remove) {
        if (proj.weaponId === 'kadzielnica') {
          this.spawnBurnZone(proj.x, proj.z);
          this.spawnFloorRing(proj.x, proj.z, 0xff8d2c, 3.3, 0.38);
          this.emitParticles(proj.x, projGroundY + 0.35, proj.z, 14, 0xff8b30, 5.6);
          this.audio.playCenserShatter();
        } else if (proj.weaponId === 'gwiazda' && proj.isAlt) {
          this.spawnVortex(proj.x, projGroundY + 1.35, proj.z, proj.damage * 0.45);
        } else {
          this.emitParticles(proj.x, projGroundY + 0.25, proj.z, 4, 0x8a7865, 3.0);
          this.spawnWorldImpactMark(proj.x, projGroundY + 0.048, proj.z, 0, 1, 0, WEAPONS[proj.weaponId].color, 0.92);
          this.spawnArmorShards(proj.x, projGroundY + 0.2, proj.z, -proj.vx, -proj.vz, 1, 'obsidian', 0.55);
        }
        remove = true;
      }

      // Hit enemies
      if (!remove) {
        for (const enemy of this.enemies) {
          if (enemy.state === 'dying' || proj.hitIds.has(enemy.id)) continue;
          const midY = enemy.y + enemy.height * 0.52;
          const distSq = (proj.x - enemy.x) ** 2 + (proj.y - midY) ** 2 + (proj.z - enemy.z) ** 2;
          const hitRad = enemy.radius * 1.2 + (proj.isAlt ? 0.55 : 0.26);
          if (distSq <= hitRad * hitRad) {
            proj.hitIds.add(enemy.id);
            const hitWeak = proj.y > enemy.y + enemy.height * 0.68;
            const isCrit = this.riposteTimer > 0 || Math.random() < critChance;
            let dmg = computeDamage({
              baseDamage: proj.damage * (this.riposteTimer > 0 ? 1.6 : 1),
              powerLevel: proj.powerLevelSnap,
              isCrit,
              statuses: enemy.statuses,
              perks: this.perks,
              resolve: this.resolve,
              lightRatio: this.light / 100,
              transmuteActive: this.transmuteActive,
              hitWeakspot: hitWeak,
              weaponEvolved: proj.evolved,
            });
            if (enemy.isRecoveryVulnerable) dmg = Math.round(dmg * 1.35);
            const spd = Math.hypot(proj.vx, proj.vz) || 1;
            const pDirSpd = Math.hypot(proj.vx, proj.vy, proj.vz) || 1;
            const dirX = proj.vx / pDirSpd;
            const dirY = proj.vy / pDirSpd;
            const dirZ = proj.vz / pDirSpd;
            let blockedByShield = false;
            // Strażnik Kości curved bone shield reduces frontal hits; Garłacz ALT shatters it permanently!
            if (enemy.kind === 'straznik' && !enemy.shieldBroken && enemy.statuses.stagger <= 0) {
              const eFwdX = Math.sin(enemy.group.rotation.y);
              const eFwdZ = Math.cos(enemy.group.rotation.y);
              const toHitX = (proj.x - enemy.x) / (Math.hypot(proj.x - enemy.x, proj.z - enemy.z) || 1);
              const toHitZ = (proj.z - enemy.z) / (Math.hypot(proj.x - enemy.x, proj.z - enemy.z) || 1);
              if (eFwdX * toHitX + eFwdZ * toHitZ > 0.35) {
                if (proj.isAlt && proj.weaponId === 'garlacz') {
                  enemy.shieldBroken = true;
                  if (enemy.shieldMesh) enemy.shieldMesh.visible = false;
                  enemy.statuses.stagger = 2.6;
                  this.audio.playShieldBlock(true);
                  this.spawnDamagePopup(proj.x, proj.y + 0.5, proj.z, 'TARCZA ROZBITA!', '#ffd27a', true);
                  this.emitParticles(proj.x, proj.y, proj.z, 20, 0xe6dac3, 8.5);
                  this.spawnArmorShards(proj.x, proj.y, proj.z, dirX, dirZ, 9, 'bone', 1.3);
                } else {
                  dmg = Math.max(4, Math.round(dmg * 0.38));
                  blockedByShield = true;
                  this.audio.playShieldBlock(false);
                  this.spawnDamagePopup(proj.x, proj.y + 0.4, proj.z, `BLOK ${dmg}`, '#b5a68c', false);
                  this.emitParticles(proj.x, proj.y, proj.z, 8, 0xe6dac3, 6.2);
                  this.spawnArmorShards(proj.x, proj.y, proj.z, -dirX, -dirZ, 3, 'bone', 0.95);
                }
              }
            }
            this.damageEnemy(
              enemy,
              dmg,
              isCrit,
              hitWeak,
              (proj.vx / spd) * proj.knockback,
              (proj.vz / spd) * proj.knockback,
              proj.applyStatus,
              blockedByShield,
            );
            if (!blockedByShield) {
              this.spawnEnemyImpactDebris(enemy, proj.x, proj.y, proj.z, dirX, dirY, dirZ, isCrit, hitWeak);
            }
            this.hitFlash = isCrit ? 1.0 : 0.72;
            if (hitWeak) {
              this.weakspotBanner = 'SŁABY PUNKT!';
              this.weakspotBannerTimer = 0.65;
            }
            if (isCrit) {
              this.critBanner = this.riposteTimer > 0 ? 'RIPOSTA · KRYTYK!' : this.inEyeGaze ? 'OKEM · KRYTYK!' : 'KRYTYK!';
              this.critBannerTimer = 0.65;
            }
            this.spawnWeaponHitVfx(proj.weaponId, proj.x, proj.y, proj.z, isCrit);

            if (proj.weaponId === 'gwiazda' && proj.isAlt) {
              this.spawnVortex(proj.x, Math.max(1.2, proj.y), proj.z, proj.damage * 0.45);
            }
            if (proj.weaponId === 'kadzielnica') {
              this.spawnBurnZone(enemy.x, enemy.z);
              this.audio.playCenserShatter();
            }
            if (proj.weaponId === 'grimoire') {
              enemy.statuses.burn = 2.8;
            }
            proj.pierceLeft -= 1;
            if (!proj.pierce && proj.pierceLeft <= 0) {
              this.spawnProjectileTrail(segPrevX, segPrevY, segPrevZ, proj.x, proj.y, proj.z, WEAPONS[proj.weaponId].color, 1.0, 0.16);
              remove = true;
              break;
            }
          }
        }
      }

      // Hit destructible supply urns & relic chests
      if (!remove) {
        for (const urn of this.supplyUrns) {
          if (urn.smashed) continue;
          const dSq = (proj.x - urn.x) ** 2 + (proj.y - (urn.y + 0.65)) ** 2 + (proj.z - urn.z) ** 2;
          if (dSq <= 0.9 * 0.9) {
            this.smashSupplyUrn(urn);
            if (!proj.pierce) {
              remove = true;
              break;
            }
          }
        }
      }
      if (!remove) {
        for (const ch of this.relicChests) {
          if (ch.opened) continue;
          const dSq = (proj.x - ch.x) ** 2 + (proj.y - (ch.y + 0.7)) ** 2 + (proj.z - ch.z) ** 2;
          if (dSq <= 1.25 * 1.25) {
            this.openRelicChest(ch);
            if (!proj.pierce) {
              remove = true;
              break;
            }
          }
        }
      }

      // Hit seals
      if (!remove) {
        for (const seal of this.seals) {
          if (!seal.alive || proj.hitSealIds.has(seal.id)) continue;
          const distSq = (proj.x - seal.x) ** 2 + (proj.y - 2.05) ** 2 + (proj.z - seal.z) ** 2;
          if (distSq <= 1.38 * 1.38) {
            proj.hitSealIds.add(seal.id);
            const dmg = Math.round(proj.damage * (proj.evolved ? 1.4 : 1) * (1 + (this.powerLevel - 1) * 0.16));
            this.damageSeal(seal, dmg);
            this.hitFlash = 0.65;
            this.emitParticles(proj.x, proj.y, proj.z, 9, 0x9c5ce6, 5.5);
            if (!proj.pierce) {
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        this.scene.remove(proj.mesh);
        this.playerProjectiles.splice(i, 1);
      }
    }

    // Update Kadzielnica burning ground patches
    for (let i = this.burnZones.length - 1; i >= 0; i--) {
      const bz = this.burnZones[i];
      bz.life -= dt;
      bz.tickTimer -= dt;
      const ratio = Math.max(0, bz.life / bz.maxLife);
      bz.mesh.scale.setScalar(0.88 + Math.sin(this.simTime * 10 + i) * 0.05);
      bz.mesh.children.forEach((child) => {
        const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        m.opacity = ratio * 0.55;
      });
      if (bz.tickTimer <= 0) {
        bz.tickTimer = 0.45;
        for (const enemy of this.enemies) {
          if (enemy.state === 'dying') continue;
          if (Math.hypot(enemy.x - bz.x, enemy.z - bz.z) <= 2.9) {
            enemy.statuses.burn = 3.0;
            this.damageEnemy(enemy, 10 + this.powerLevel * 3, false, false, 0, 0, 'burn');
          }
        }
      }
      if (bz.life <= 0) {
        this.scene.remove(bz.mesh);
        this.burnZones.splice(i, 1);
      }
    }
  }

  private triggerAoE(x: number, z: number, radius: number, baseDmg: number, colorHex: number, status?: StatusType) {
    const nearPlayer = Math.hypot(x - this.px, z - this.pz) < 1.5;
    if (nearPlayer) {
      // Emit outward around the player ring so self-centered specials stay crisp and readable
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        this.emitParticles(x + Math.cos(ang) * 2.8, 0.9, z + Math.sin(ang) * 2.8, 3, colorHex, 6.2);
      }
    } else {
      this.emitParticles(x, 1.4, z, 20, colorHex, 8.5);
    }
    this.spawnFloorRing(x, z, colorHex, radius * 1.08, 0.48);
    this.trauma = Math.min(1, this.trauma + 0.32);
    for (const enemy of this.enemies) {
      if (enemy.state === 'dying') continue;
      if (Math.hypot(enemy.x - x, enemy.z - z) <= radius) {
        const dmg = computeDamage({
          baseDamage: baseDmg,
          powerLevel: this.powerLevel,
          isCrit: false,
          statuses: enemy.statuses,
          perks: this.perks,
          resolve: this.resolve,
          lightRatio: this.light / 100,
          transmuteActive: this.transmuteActive,
        });
        this.damageEnemy(enemy, dmg, false, false, 0, 0, status);
      }
    }
  }

  private damageEnemy(
    enemy: EnemyActor,
    dmg: number,
    crit: boolean,
    weak: boolean,
    kbX: number,
    kbZ: number,
    status?: keyof StatusEffects,
    suppressPopup = false,
  ) {
    if (enemy.state === 'dying') return;
    enemy.hp -= dmg;
    enemy.hitFlash = 0.09;
    enemy.hitTilt = 0.24;
    const kbScale =
      enemy.kind === 'przeor'
        ? 0.12
        : enemy.kind === 'miniboss'
          ? 0.25
          : enemy.kind === 'rzeznik' || enemy.kind === 'straznik' || enemy.kind === 'kat' || enemy.kind === 'dzwonnik'
            ? 0.42
            : 1;
    enemy.vx += kbX * kbScale;
    enemy.vz += kbZ * kbScale;

    if (!suppressPopup && dmg >= 2) {
      const col = crit || weak ? '#ffd27a' : status === 'burn' ? '#ff8d2c' : status === 'mark' ? '#c285ff' : '#e6dac3';
      this.spawnDamagePopup(
        enemy.x,
        enemy.y + enemy.height * 0.85,
        enemy.z,
        crit ? `${dmg}!` : String(Math.round(dmg)),
        col,
        crit || weak,
      );
    }

    if (status === 'mark') enemy.statuses.mark = 4.5;
    if (status === 'burn') enemy.statuses.burn = 4.0;
    if (status === 'bleed') enemy.statuses.bleed = 4.5;
    if (status === 'stagger') {
      enemy.statuses.stagger = 1.85;
      if (enemy.state === 'windup' && enemy.kind !== 'przeor' && enemy.kind !== 'miniboss') {
        enemy.state = 'recover';
        enemy.stateTimer = 0.72;
        this.releaseAttackToken(enemy);
      }
    }
    const mods = sumPerkModifiers(this.perks);
    if (crit && mods.bleedOnCrit) {
      enemy.statuses.bleed = 4.0;
    }

    // Mini-boss & Boss Phase Enrage transitions
    const hpPct = enemy.hp / Math.max(1, enemy.maxHp);
    if (enemy.kind === 'miniboss' && enemy.bossPhase === 1 && hpPct <= 0.5 && enemy.hp > 0) {
      enemy.bossPhase = 2;
      enemy.speed *= 1.24;
      this.spawnFloorRing(enemy.x, enemy.z, 0xc83228, 12, 0.7);
      this.spawnEnemy('kultysta', enemy.x - 4, enemy.z + 2);
      this.spawnEnemy('kultysta', enemy.x + 4, enemy.z + 2);
      this.audio.playTelegraph('boss');
      this.showNarrator('RZEŹNIK-INKWIZYTOR: FAZA 2 — FURIA POPIOŁU!', 'danger', 3.4);
    } else if (enemy.kind === 'przeor' && enemy.hp > 0) {
      if (enemy.bossPhase === 1 && hpPct <= 0.6) {
        enemy.bossPhase = 2;
        enemy.speed *= 1.18;
        this.spawnFloorRing(enemy.x, enemy.z, 0x9c5ce6, 15, 0.8);
        this.spawnEnemy('upior', -8, -4);
        this.spawnEnemy('herold', 8, -4);
        this.audio.playTelegraph('boss');
        this.showNarrator('PRZEOR ZGNILIZNY: FAZA 2 — WEZWANIE UPADŁYCH!', 'danger', 3.6);
      } else if (enemy.bossPhase === 2 && hpPct <= 0.3) {
        enemy.bossPhase = 3;
        enemy.speed *= 1.22;
        this.spawnFloorRing(enemy.x, enemy.z, 0xc83228, 18, 0.85);
        this.spawnEnemy('straznik', 0, -4);
        this.audio.playTelegraph('boss');
        this.showNarrator('PRZEOR ZGNILIZNY: FAZA 3 — KONIEC ŚWIATŁA!', 'danger', 3.8);
      }
    }

    if (enemy.hp <= 0) {
      this.killEnemy(enemy);
    } else {
      this.audio.playHit(crit, false);
      if (crit || weak) this.hitstop = Math.max(this.hitstop, 0.028);
      this.ult = Math.min(100, this.ult + 2.2);
    }
  }

  private triggerLastBreathSuccess() {
    if (!this.lastBreathActive) return;
    this.lastBreathActive = false;
    this.lastBreathTimer = 0;
    this.hp = Math.round(this.maxHp * 0.35);
    this.shield = Math.min(60, this.shield + 20);
    this.iFrames = 1.2;
    this.audio.playBellToll();
    this.trauma = 0.65;
    this.emitParticles(this.px, 1.5, this.pz, 28, 0xe07a38, 9.0);
    this.showNarrator('OSTATNIE TCHNIENIE: Wyrwałeś się śmierci!', 'virtue', 3.4);
  }

  private killEnemy(enemy: EnemyActor) {
    enemy.state = 'dying';
    enemy.deathTimer = 0.38;
    enemy.telegraphRing.visible = false;
    this.releaseAttackToken(enemy);

    const isMajor = enemy.kind === 'przeor' || enemy.kind === 'miniboss';
    this.audio.playHit(true, true);
    this.hitstop = Math.max(this.hitstop, isMajor ? 0.085 : 0.036);
    this.trauma = Math.min(1, this.trauma + (isMajor ? 0.85 : 0.26));
    this.emitParticles(
      enemy.x,
      enemy.y + enemy.height * 0.5,
      enemy.z,
      isMajor ? 46 : 16,
      0xc83228,
      7.8,
    );
    const impactMat = getEnemyImpactMaterial(enemy.kind);
    const outX = enemy.x - this.px;
    const outZ = enemy.z - this.pz;
    const outLen = Math.hypot(outX, outZ) || 1;
    if (impactMat.hasBlood) {
      this.spawnBloodSplatter(
        enemy.x,
        enemy.y + enemy.height * 0.52,
        enemy.z,
        outX / outLen,
        0.35,
        outZ / outLen,
        isMajor ? 14 : 7,
        true,
        impactMat.debrisScale,
      );
    }
    if (impactMat.armorVariant) {
      this.spawnArmorShards(
        enemy.x,
        enemy.y + enemy.height * 0.58,
        enemy.z,
        outX / outLen,
        outZ / outLen,
        isMajor ? 12 : 5,
        impactMat.armorVariant,
        impactMat.debrisScale,
      );
    }

    // Resonance: Święta Kremacja (Mark + Burn explosion on death)
    const hasCremation = getActiveResonances(this.perks).some((r) => r.id === 'swieta_kremacja');
    if (hasCremation && enemy.statuses.mark > 0 && enemy.statuses.burn > 0) {
      this.triggerAoE(enemy.x, enemy.z, 5.5, 65, 0xff8b30, 'burn');
    }

    this.kills += 1;
    this.totalRunKills += 1;
    this.combo = Math.min(15, this.combo + 1);
    this.comboTimer = 4.2;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    const pts =
      enemy.kind === 'przeor'
        ? 1400
        : enemy.kind === 'miniboss'
          ? 650
          : enemy.kind === 'monolit'
            ? 260
            : enemy.kind === 'kat'
              ? 240
              : enemy.kind === 'dzwonnik'
                ? 220
                : enemy.kind === 'straznik'
                  ? 200
                  : enemy.kind === 'herold'
                    ? 190
                    : enemy.kind === 'rzeznik' || enemy.kind === 'ropucha'
                      ? 180
                      : enemy.kind === 'upior' || enemy.kind === 'zjawa'
                        ? 160
                        : enemy.kind === 'akolita'
                          ? 140
                          : enemy.kind === 'pijawka' || enemy.kind === 'cherub'
                            ? 125
                            : 100;
    const comboMult = 1 + Math.min(4, this.combo - 1) * 0.25;
    this.score += Math.round(pts * comboMult * DIFFICULTIES[this.difficulty].ashMult);
    this.bestScore = advanceBestScore(this.bestScore, this.score);
    this.powerXp += enemy.kind === 'przeor' ? 140 : enemy.kind === 'miniboss' ? 95 : enemy.kind === 'kat' || enemy.kind === 'dzwonnik' ? 42 : 30;
    this.checkPowerUp();

    const bonusBell = enemy.kind === 'dzwonnik' ? 18 : isMajor ? 45 : 7;
    this.bell = this.bellChargeGain(bonusBell);
    if (enemy.kind === 'dzwonnik') {
      this.showNarrator('Dzwonnik ucichł! +18% ładowania Dzwonu!', 'virtue', 2.2);
    }
    this.ult = Math.min(100, this.ult + (isMajor ? 60 : 12 + Math.min(4, this.combo - 1) * 2));
    this.spawnFloorRing(enemy.x, enemy.z, isMajor ? 0xff7034 : enemy.kind === 'dzwonnik' ? 0xffd066 : 0xc83228, isMajor ? 9.5 : 3.2, 0.44);

    const mods = sumPerkModifiers(this.perks);
    if (mods.lifestealOnKill > 0) {
      this.hp = Math.min(this.maxHp, this.hp + mods.lifestealOnKill);
    }

    if (this.lastBreathActive) {
      this.triggerLastBreathSuccess();
    }

    if (enemy.prefix.id === 'wybuchowy') {
      this.spawnFloorRing(enemy.x, enemy.z, 0xff7034, 4.8, 0.44);
      this.emitParticles(enemy.x, enemy.y + 1.1, enemy.z, 22, 0xff7034, 8.6);
      this.spawnDamagePopup(enemy.x, enemy.y + enemy.height + 0.4, enemy.z, 'EKSPLOZJA!', '#ff7034', true);
      for (const other of this.enemies) {
        if (other.id !== enemy.id && other.state !== 'dying' && Math.hypot(other.x - enemy.x, other.z - enemy.z) <= 4.5) {
          this.damageEnemy(other, 38 + this.stage * 8, false, false, 0, 0, 'burn');
        }
      }
      if (Math.hypot(this.px - enemy.x, this.pz - enemy.z) <= 4.2) {
        this.hurtPlayer(16 * DIFFICULTIES[this.difficulty].dmgMult, 3, enemy.x, enemy.z);
      }
    }

    if (isMajor || Math.random() < 0.34) {
      const roll = Math.random();
      const kind = roll < 0.44 ? 'light' : roll < 0.78 ? 'hp' : 'sanity';
      const mesh = buildPickupMesh(kind);
      mesh.position.set(enemy.x, sampleArenaGroundHeight(enemy.x, enemy.z, this.arena.platforms), enemy.z);
      this.scene.add(mesh);
      this.pickups.push({ mesh, kind, x: enemy.x, z: enemy.z, life: 14, phase: Math.random() * 6 });
    }

    if (enemy.kind === 'miniboss') {
      this.bossesDefeated += 1;
      document.exitPointerLock?.();
      this.keys.clear();
      this.mouseFireHeld = false;
      this.pendingUrnAfterStage3 = true;
      this.perkChoices = pickPerkChoices(this.perks.map((p) => p.id), Math.random, 3);
      this.showNarrator('Rzeźnik-Inkwizytor padł! Skrzynia Zaćmienia czeka!', 'virtue', 3.4);
      this.setPhase('perk-select');
    } else if (enemy.kind === 'przeor') {
      this.bossesDefeated += 1;
      this.finishRun(true);
    }
  }

  private damageSeal(seal: SealActor, dmg: number) {
    if (!seal.alive) return;
    seal.hp -= dmg;
    seal.hitFlash = 0.09;
    this.audio.playHit(false, false);

    if (seal.hp <= 0) {
      seal.alive = false;
      this.scene.remove(seal.group);
      this.sealsBrokenTotal += 1;
      this.score += 220;
      this.bestScore = advanceBestScore(this.bestScore, this.score);
      this.powerXp += 35;
      this.checkPowerUp();
      this.bell = this.bellChargeGain(40);
      this.light = Math.min(100, this.light + 14);
      this.spawnFloorRing(seal.x, seal.z, 0x9c5ce6, 6.2, 0.55);
      this.audio.playSealBreak();
      this.hitstop = Math.max(this.hitstop, 0.045);
      this.trauma = Math.min(1, this.trauma + 0.36);
      this.emitParticles(seal.x, 2.0, seal.z, 24, 0x9c5ce6, 8.2);
      this.showNarrator('Pieczęć skruszona! Dzwon nabiera mocy.', 'virtue', 2.4);
      if (this.lastBreathActive) this.triggerLastBreathSuccess();
    }
  }

  private tryRingBell() {
    if (this.bell < 100) {
      this.showNarrator(`Dzwon nie jest gotowy (${Math.round(this.bell)}%). Niszcz Pieczęcie.`, 'normal', 1.8);
      return;
    }
    this.bell = 0;
    this.audio.playBellToll();
    this.shockwaveTimer = 0;
    this.bellCooldownFlash = 1.0;
    this.trauma = 0.75;
    this.hitstop = 0.05;
    this.arena.shockwaveMesh.position.set(this.px, 1.4, this.pz);
    this.arena.shockwaveMesh.visible = true;

    const mods = sumPerkModifiers(this.perks);
    const hasBloodBell = getActiveResonances(this.perks).some((r) => r.id === 'krwawy_dzwon');
    const bellDmgMult = this.bellType === 'kosci' ? 1.55 : 1.0;
    const bellStatus: StatusType =
      this.bellType === 'ogien' ? 'burn' : this.bellType === 'kosci' ? 'bleed' : 'stagger';

    this.sanity = Math.min(this.maxSanity, this.sanity + (this.bellType === 'cisza' ? 45 : 30));
    this.light = Math.min(100, this.light + (this.bellType === 'ogien' ? 50 : 24));
    this.shield = Math.min(80, this.shield + 20 + mods.shieldOnBell);

    let bloodHealed = 0;
    for (const enemy of this.enemies) {
      if (enemy.state === 'dying') continue;
      const wasBleeding = enemy.statuses.bleed > 0;
      enemy.statuses.stagger = this.bellType === 'cisza' ? 2.8 : 2.1;
      enemy.statuses.mark = 5.0;
      const dx = enemy.x - this.px;
      const dz = enemy.z - this.pz;
      const d = Math.hypot(dx, dz) || 1;
      enemy.vx += (dx / d) * 10;
      enemy.vz += (dz / d) * 10;
      this.releaseAttackToken(enemy);
      if (enemy.state === 'windup') {
        enemy.state = 'recover';
        enemy.stateTimer = 1.2;
      }
      const extraBlood = hasBloodBell && wasBleeding ? 36 : 0;
      if (hasBloodBell && wasBleeding) bloodHealed += 8;
      this.damageEnemy(enemy, (34 + this.stage * 10) * bellDmgMult + extraBlood, false, false, 0, 0, bellStatus);
    }
    if (bloodHealed > 0) {
      this.hp = Math.min(this.maxHp, this.hp + bloodHealed);
    }

    this.eyeActive = true;
    this.eyeTimeLeft = 14;
    this.arena.eyeBeaconGroup.visible = true;
    this.showNarrator(`${BELL_TYPES[this.bellType].name.toUpperCase()} ZABIŁ! WEJDŹ W OKO!`, 'virtue', 3.6);
    this.pushHudSnapshot(true);
  }

  private tryUseUlt() {
    if (this.ult < 100) return;
    this.ult = 0;
    this.audio.playUlt();
    this.trauma = 0.9;
    this.hitstop = 0.06;
    this.bellCooldownFlash = 0.9;
    this.emitParticles(this.px, 1.5, this.pz, 36, 0xe07a38, 12);

    for (const enemy of this.enemies) {
      if (enemy.state === 'dying') continue;
      if (Math.hypot(enemy.x - this.px, enemy.z - this.pz) <= 21) {
        this.damageEnemy(enemy, 120 + this.powerLevel * 34, true, false, 0, 0, 'burn');
      }
    }
    this.light = Math.min(100, this.light + 35);
    this.showNarrator('GNIEW GWIAZDY POPIOŁU!', 'virtue', 2.4);
  }

  private spawnEnemy(kind: EnemyKind, x: number, z: number) {
    const groundY = sampleArenaGroundHeight(x, z, this.arena.platforms);
    const startY = groundY + (kind === 'cherub' ? 3.5 : 0);
    const pack = buildEnemyMesh(kind, this.textures);
    const prefix = rollEnemyPrefix(this.stage, kind, this.stageAnomaly.prefixChanceBonus);
    if (prefix.id !== 'none') {
      pack.eyeMat.color.setHex(prefix.colorHex);
      pack.bodyMat.emissive.setHex(prefix.colorHex);
      pack.bodyMat.emissiveIntensity = 0.24;
      pack.group.scale.multiplyScalar(prefix.id === 'pancerny' ? 1.12 : 1.04);
    }
    pack.group.position.set(x, startY, z);
    this.scene.add(pack.group);

    const diff = DIFFICULTIES[this.difficulty];
    const scale = (1 + (this.stage - 1) * 0.25) * diff.hpMult * this.stageAnomaly.enemyHpMult * prefix.hpMult;
    const baseHp =
      kind === 'przeor'
        ? 1120
        : kind === 'miniboss'
          ? 600
          : kind === 'gigant'
            ? 380
            : kind === 'monolit'
              ? 250
              : kind === 'stonoga'
                ? 240
                : kind === 'kat'
                  ? 220
                  : kind === 'straznik'
                    ? 200
                    : kind === 'ropucha'
                      ? 175
                      : kind === 'rzeznik'
                        ? 160
                        : kind === 'dzwonnik'
                          ? 155
                          : kind === 'herold'
                            ? 135
                            : kind === 'zjawa'
                              ? 105
                              : kind === 'upior' || kind === 'akolita'
                                ? 88
                                : kind === 'cherub'
                                  ? 82
                                  : kind === 'pijawka'
                                    ? 68
                                    : 74;
    const speed =
      (kind === 'przeor'
        ? 3.45
        : kind === 'miniboss'
          ? 4.25
          : kind === 'zjawa'
            ? 6.9
            : kind === 'pijawka'
              ? 6.45
              : kind === 'cherub'
                ? 6.2
                : kind === 'stonoga'
                  ? 6.1
                  : kind === 'upior'
                    ? 5.8
                    : kind === 'rzeznik'
                      ? 4.85
                      : kind === 'kat'
                        ? 3.85
                        : kind === 'straznik'
                          ? 3.7
                          : kind === 'herold'
                            ? 3.55
                            : kind === 'dzwonnik'
                              ? 3.4
                              : kind === 'akolita'
                                ? 4.1
                                : kind === 'ropucha'
                                  ? 2.7
                                  : kind === 'gigant'
                                    ? 2.85
                                    : kind === 'monolit'
                                      ? 2.2
                                      : 5.75) * diff.speedMult;
    const radius =
      kind === 'przeor'
        ? 1.85
        : kind === 'gigant'
          ? 1.65
          : kind === 'miniboss'
            ? 1.45
            : kind === 'ropucha' || kind === 'monolit'
              ? 1.32
              : kind === 'kat'
                ? 1.18
                : kind === 'stonoga'
                  ? 0.96
                  : kind === 'rzeznik' || kind === 'straznik' || kind === 'dzwonnik'
                    ? 1.1
                    : kind === 'cherub'
                      ? 0.85
                      : 0.74;
    const height =
      kind === 'przeor'
        ? 5.8
        : kind === 'gigant'
          ? 4.4
          : kind === 'miniboss'
            ? 4.1
            : kind === 'kat'
              ? 3.45
              : kind === 'monolit'
                ? 3.35
                : kind === 'dzwonnik'
                  ? 2.95
                  : kind === 'rzeznik' || kind === 'straznik'
                    ? 2.8
                    : kind === 'herold'
                      ? 2.65
                      : kind === 'ropucha'
                        ? 1.9
                        : kind === 'cherub'
                          ? 1.65
                          : kind === 'pijawka' || kind === 'stonoga'
                            ? 1.85
                            : 2.35;
    const baseDmg =
      kind === 'przeor'
        ? 25
        : kind === 'gigant'
          ? 28
          : kind === 'miniboss'
            ? 22
            : kind === 'rzeznik'
              ? 20
              : kind === 'kat'
                ? 19
                : kind === 'ropucha'
                  ? 18
                  : kind === 'straznik'
                    ? 17
                    : kind === 'zjawa'
                      ? 16
                      : kind === 'stonoga'
                        ? 15
                        : kind === 'dzwonnik' || kind === 'monolit'
                          ? 14
                          : kind === 'upior'
                            ? 13
                            : kind === 'herold' || kind === 'akolita'
                              ? 12
                              : kind === 'cherub'
                                ? 11
                                : kind === 'pijawka'
                                  ? 9
                                  : 11;

    let segments: THREE.Mesh[] | undefined;
    let trailHistory: Array<{ x: number; z: number }> | undefined;
    if (kind === 'stonoga') {
      segments = [];
      trailHistory = [];
      for (let s = 0; s < 7; s++) {
        const seg = buildCentipedeSegmentMesh(s);
        seg.position.set(x, groundY + 0.95, z - (s + 1) * 1.15);
        this.scene.add(seg);
        segments.push(seg);
      }
      for (let h = 0; h < 64; h++) {
        trailHistory.push({ x, z: z - h * 0.14 });
      }
    }

    this.enemies.push({
      id: this.nextId++,
      kind,
      ...pack,
      x,
      y: startY,
      z,
      vx: 0,
      vz: 0,
      hp: Math.round(baseHp * scale),
      maxHp: Math.round(baseHp * scale),
      radius,
      height,
      speed: speed * this.stageAnomaly.enemySpeedMult * prefix.speedMult,
      damage: Math.round(baseDmg * diff.dmgMult * prefix.dmgMult),
      state: 'approach',
      stateTimer: 0,
      attackCooldown: (0.45 + Math.random() * 0.6) * diff.aggressionMult * prefix.cooldownMult,
      specialCooldown: 3.2 + Math.random() * 2.0,
      bossPhase: 1,
      buffed: false,
      hasToken: false,
      hitFlash: 0,
      hitTilt: 0,
      deathTimer: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      statuses: emptyStatuses(),
      chargeDirX: 0,
      chargeDirZ: 0,
      segments,
      trailHistory,
      attackHitDone: false,
      isRecoveryVulnerable: false,
      prefix,
    });
  }

  private activeTokenCount(): number {
    let c = 0;
    for (const e of this.enemies) if (e.hasToken) c++;
    return c;
  }

  private releaseAttackToken(e: EnemyActor) {
    e.hasToken = false;
  }

  private updatePlayer(dt: number) {
    const keyTurn = 2.15;
    if (this.keys.has('ArrowLeft')) this.yaw += keyTurn * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= keyTurn * dt;
    if (this.keys.has('ArrowUp')) this.pitch = Math.min(0.85, this.pitch + keyTurn * 0.75 * dt);
    if (this.keys.has('ArrowDown')) this.pitch = Math.max(-0.78, this.pitch - keyTurn * 0.75 * dt);

    const mods = sumPerkModifiers(this.perks);
    const bloodlustSpeed = this.combo >= 5 ? 1.1 : 1;
    const moveSpeed =
      CLASSES[this.selectedClass].speed *
      mods.speedMult *
      this.resolve.speedMult *
      (this.transmuteActive ? 1.18 : 1) *
      bloodlustSpeed *
      this.stageAnomaly.playerSpeedMult;

    let inX = 0;
    let inZ = 0;
    if (this.keys.has('KeyW')) inZ += 1;
    if (this.keys.has('KeyS')) inZ -= 1;
    if (this.keys.has('KeyD')) inX += 1;
    if (this.keys.has('KeyA')) inX -= 1;
    inX += this.touchMoveX;
    inZ += this.touchMoveZ;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const len = Math.hypot(inX, inZ);
    if (len > 1) {
      inX /= len;
      inZ /= len;
    }

    const targetVx = (_forward.x * inZ + _right.x * inX) * moveSpeed;
    const targetVz = (_forward.z * inZ + _right.z * inX) * moveSpeed;
    const accel = this.grounded ? 14 : 6;
    this.pvx = THREE.MathUtils.damp(this.pvx, targetVx, accel, dt);
    this.pvz = THREE.MathUtils.damp(this.pvz, targetVz, accel, dt);

    // Dodge dash with i-frames + Resonance `Sól i Popiół`
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.dodgeBufferTimer = Math.max(0, this.dodgeBufferTimer - dt);
    if (this.dodgeBufferTimer > 0 && this.dodgeCooldown <= 0) {
      this.dodgeBufferTimer = 0;
      this.dodgeCooldown = this.dodgeMaxCooldown;
      this.iFrames = 0.28;
      this.fovKick = 7.5;
      const dx = len > 0 ? _forward.x * inZ + _right.x * inX : _forward.x;
      const dz = len > 0 ? _forward.z * inZ + _right.z * inX : _forward.z;
      this.pvx = dx * 24;
      this.pvz = dz * 24;
      this.audio.playDodge();

      // Rewarded Riposte: dodging near a winding-up enemy or incoming projectile!
      let triggeredRiposte = false;
      for (const e of this.enemies) {
        if (e.state === 'windup' && Math.hypot(e.x - this.px, e.z - this.pz) <= 7.2) {
          triggeredRiposte = true;
          break;
        }
      }
      if (!triggeredRiposte) {
        for (const ep of this.projectiles) {
          if (Math.hypot(ep.x - this.px, ep.z - this.pz) <= 3.6) {
            triggeredRiposte = true;
            break;
          }
        }
      }
      if (triggeredRiposte) {
        this.riposteTimer = 1.9;
        this.bell = Math.min(100, this.bell + 15);
        this.hitstop = 0.045;
        this.audio.playRiposte();
        this.spawnFloorRing(this.px, this.pz, 0xffd27a, 5.2, 0.35);
        this.showNarrator('RIPOSTA! Następny atak: gwarantowany krytyk (+60% dmg)!', 'virtue', 1.7);
      }

      if (getActiveResonances(this.perks).some((r) => r.id === 'sol_i_popiol')) {
        this.transmute = Math.min(100, this.transmute + 8);
        for (const e of this.enemies) {
          if (e.state !== 'dying' && Math.hypot(e.x - this.px, e.z - this.pz) <= 5.5) {
            e.statuses.stagger = 1.6;
          }
        }
      }
    }

    if (this.grounded) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.grounded = false;
      this.pvy = 9.4;
      this.audio.playJump();
    }

    const prevPx = this.px;
    const prevPy = this.py;
    const prevPz = this.pz;

    this.pvy -= 24 * dt;
    this.py += this.pvy * dt;

    this.px += this.pvx * dt;
    this.pz += this.pvz * dt;

    if (this.grounded) {
      this.walkDist += Math.hypot(this.pvx, this.pvz) * dt;
    }

    const pRadius = 0.85;
    for (const c of this.arena.colliders) {
      const dx = this.px - c.x;
      const dz = this.pz - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.radius + pRadius;
      if (d < minD && d > 0.001) {
        const push = minD - d;
        this.px += (dx / d) * push;
        this.pz += (dz / d) * push;
      }
    }

    const distFromCenter = Math.hypot(this.px, this.pz);
    const maxR = ARENA_RADIUS - 1.4;
    if (distFromCenter > maxR) {
      this.px = (this.px / distFromCenter) * maxR;
      this.pz = (this.pz / distFromCenter) * maxR;
    }

    let groundY = sampleArenaGroundHeight(this.px, this.pz, this.arena.platforms);
    if (groundY - prevPy > 0.72 && this.py < groundY - 0.55) {
      this.px = prevPx;
      this.pz = prevPz;
      this.pvx *= 0.25;
      this.pvz *= 0.25;
      groundY = sampleArenaGroundHeight(this.px, this.pz, this.arena.platforms);
    }

    if (this.py <= groundY + 0.02 && (this.pvy <= 0.5 || groundY - prevPy <= 0.72)) {
      this.py = groundY;
      this.pvy = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    this.jumpPadCooldown = Math.max(0, this.jumpPadCooldown - dt);
    if (this.jumpPadCooldown <= 0) {
      for (const pad of this.arena.jumpPads) {
        if (Math.hypot(this.px - pad.x, this.pz - pad.z) <= pad.radius && this.py <= 0.8) {
          this.pvy = pad.boostY;
          this.py = Math.max(this.py, 0.25);
          this.grounded = false;
          this.jumpPadCooldown = 0.65;
          this.fovKick = 6.5;
          this.audio.playJump();
          this.spawnFloorRing(pad.x, pad.z, 0x5da8a3, 4.4, 0.42);
          this.emitParticles(pad.x, 0.6, pad.z, 14, 0x5da8a3, 7.2);
          break;
        }
      }
    }

    let insideZone = false;
    for (const cz of this.consecrationZones) {
      if (Math.hypot(this.px - cz.x, this.pz - cz.z) <= 4.7) {
        insideZone = true;
        break;
      }
    }
    this.inConsecration = insideZone;
    if (this.inConsecration) {
      this.sanity = Math.min(this.maxSanity, this.sanity + 2.5 * dt);
      this.light = Math.min(100, this.light + 2.5 * dt);
    }

    if (this.py < -6) {
      this.px = 0;
      this.py = 0.5;
      this.pz = 19.5;
      this.pvy = 0;
    }

    const cdRate = this.shrineRushTimer > 0 ? 2.4 : 1;
    this.shrineRushTimer = Math.max(0, this.shrineRushTimer - dt);
    this.iFrames = Math.max(0, this.iFrames - dt);
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.altCooldown = Math.max(0, this.altCooldown - dt * cdRate);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt * cdRate);
    this.riposteTimer = Math.max(0, this.riposteTimer - dt);
    if (this.mouseFireHeld || this.keyFireHeld || this.touchFireHeld) this.tryFire(false);

    this.inEyeBeam = this.eyeActive && Math.hypot(this.px, this.pz) <= EYE_BEAM_RADIUS;
    this.inEyeGaze = this.eyeGazeActive && Math.hypot(this.px - this.eyeGazeX, this.pz - this.eyeGazeZ) <= EYE_GAZE_RADIUS;

    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    const shake = this.settings.reduceFlash ? 0 : this.trauma * this.trauma;
    const bobY = this.grounded ? Math.sin(this.walkDist * 2.15) * 0.055 : 0;
    const bobX = this.grounded ? Math.cos(this.walkDist * 1.07) * 0.03 : 0;

    this.camera.position.set(
      this.px + (Math.random() - 0.5) * shake * 0.25,
      this.py + 1.72 + bobY + (Math.random() - 0.5) * shake * 0.25,
      this.pz,
    );
    _euler.set(
      this.pitch + (Math.random() - 0.5) * shake * 0.04,
      this.yaw + (Math.random() - 0.5) * shake * 0.04,
      (Math.random() - 0.5) * shake * 0.035,
      'YXZ',
    );
    _quat.setFromEuler(_euler);
    this.camera.quaternion.copy(_quat);

    this.fovKick = THREE.MathUtils.damp(this.fovKick, this.transmuteActive ? 5 : this.lastBreathActive ? -5 : 0, 8, dt);
    const targetFov = this.baseFov + this.fovKick;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Weapon sway, heat glow & recoil spring
    this.weaponHeat = Math.max(0, this.weaponHeat - dt * 0.42);
    this.weaponRecoil = THREE.MathUtils.damp(this.weaponRecoil, 0, 12, dt);
    const activeModel = this.weaponModels.get(this.activeWeapon)!;
    const aspect = this.camera.aspect;
    const baseX = aspect < 1.3 ? 0.25 : aspect > 2.0 ? 0.36 : 0.31;
    const baseZ = aspect < 1.3 ? -0.54 : -0.56;
    this.weaponMount.position.set(
      baseX + bobX * 0.55,
      -0.255 + Math.abs(bobY) * -0.45 - this.weaponRecoil * 0.13,
      baseZ + this.weaponRecoil * 0.5,
    );
    this.weaponMount.rotation.x = this.weaponRecoil * 0.78;
    activeModel.coreMesh.rotation.y += dt * (this.transmuteActive ? 5.6 : 1.7 + this.weaponHeat * 3.8);
    activeModel.coreMesh.rotation.x += dt * (0.9 + this.weaponHeat * 2.0);
    if ('emissiveIntensity' in activeModel.coreMat) {
      const baseEm = this.evolvedWeapons.has(this.activeWeapon) ? 3.2 : 2.1;
      (activeModel.coreMat as THREE.MeshPhysicalMaterial).emissiveIntensity = baseEm + this.weaponHeat * 1.4;
    }
  }

  private updateEnemies(dt: number) {
    let enemySanityAura = 0;
    const diff = DIFFICULTIES[this.difficulty];

    // Clear previous frame tether lines & buff flags
    for (const ln of this.tetherLines) {
      ln.geometry.dispose();
      (ln.material as THREE.Material).dispose();
      this.scene.remove(ln);
    }
    this.tetherLines = [];
    for (const e of this.enemies) e.buffed = false;

    // Herold Zarazy buffs and slowly heals nearby allies (with visible tether line)
    for (const herold of this.enemies) {
      if (herold.kind !== 'herold' || herold.state === 'dying') continue;
      for (const ally of this.enemies) {
        if (ally.id === herold.id || ally.state === 'dying') continue;
        if (Math.hypot(ally.x - herold.x, ally.z - herold.z) <= 10.5) {
          ally.buffed = true;
          ally.hp = Math.min(ally.maxHp, ally.hp + dt * 4.5);
          const geo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(herold.x, 2.3, herold.z),
            new THREE.Vector3(ally.x, ally.height * 0.6, ally.z),
          ]);
          const mat = new THREE.LineBasicMaterial({ color: 0x79e696, transparent: true, opacity: 0.52 });
          const line = new THREE.Line(geo, mat);
          this.scene.add(line);
          this.tetherLines.push(line);
        }
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.state === 'dying') {
        e.deathTimer -= dt;
        e.group.rotation.x = THREE.MathUtils.damp(e.group.rotation.x, Math.PI * 0.48, 10, dt);
        e.group.position.y = THREE.MathUtils.damp(e.group.position.y, -0.4, 8, dt);
        e.group.scale.setScalar(Math.max(0.05, e.deathTimer / 0.38));
        if (e.deathTimer <= 0) {
          this.scene.remove(e.group);
          if (e.segments) for (const seg of e.segments) this.scene.remove(seg);
          this.enemies.splice(i, 1);
        }
        continue;
      }

      // Move articulated Stonoga segments along head trail history
      if (e.kind === 'stonoga' && e.segments && e.trailHistory) {
        const last = e.trailHistory[0];
        if (!last || Math.hypot(e.x - last.x, e.z - last.z) >= 0.14) {
          e.trailHistory.unshift({ x: e.x, z: e.z });
          if (e.trailHistory.length > 72) e.trailHistory.pop();
        }
        for (let s = 0; s < e.segments.length; s++) {
          const seg = e.segments[s];
          const histIdx = Math.min(e.trailHistory.length - 1, (s + 1) * 7);
          const p = e.trailHistory[histIdx];
          const segGround = sampleArenaGroundHeight(p.x, p.z, this.arena.platforms);
          seg.position.set(p.x, segGround + 0.85 + Math.sin(this.simTime * 8 + s * 0.8) * 0.18, p.z);
          const mat = seg.material as THREE.MeshStandardMaterial;
          if (e.state === 'windup') {
            const pulse = Math.sin(this.simTime * 20 - s * 0.85) > 0.2 ? 1.1 : 0.35;
            mat.emissive.setHex(0xff5938);
            mat.emissiveIntensity = pulse;
          } else {
            mat.emissive.setHex(0x3b1256);
            mat.emissiveIntensity = 0.35;
          }
        }
      }

      if (e.auraRing) e.auraRing.visible = e.buffed;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.bodyMat.emissive.setHex(0xffe6cc);
        e.bodyMat.emissiveIntensity = 1.45;
      } else if (e.statuses.mark > 0) {
        e.bodyMat.emissive.setHex(0x7a34b8);
        e.bodyMat.emissiveIntensity = 0.58;
      } else if (e.statuses.burn > 0) {
        e.bodyMat.emissive.setHex(0xc84a18);
        e.bodyMat.emissiveIntensity = 0.65;
      } else if (e.prefix.id !== 'none') {
        e.bodyMat.emissive.setHex(e.prefix.colorHex);
        e.bodyMat.emissiveIntensity = 0.28;
      } else {
        const isBig = e.kind === 'przeor' || e.kind === 'miniboss';
        e.bodyMat.emissive.setHex(
          e.bossPhase >= 2 ? 0x620c10 : isBig ? 0x26060b : e.kind === 'upior' ? 0x1e4a66 : e.kind === 'herold' ? 0x102820 : 0x000000,
        );
        e.bodyMat.emissiveIntensity = e.bossPhase >= 2 ? 0.72 : isBig || e.kind === 'upior' || e.kind === 'herold' ? 0.46 : 0;
      }

      e.hitTilt = THREE.MathUtils.damp(e.hitTilt, 0, 12, dt);

      const st = tickStatuses(e.statuses, dt, this.perks);
      e.statuses = st.next;
      if (st.dotDamage > 0) {
        e.hp -= st.dotDamage;
        if (e.hp <= 0) {
          this.killEnemy(e);
          continue;
        }
      }

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const dirX = dx / dist;
      const dirZ = dz / dist;

      if (e.kind === 'akolita' && dist < 13) enemySanityAura += 1.4;
      if (e.kind === 'upior' && dist < 10) enemySanityAura += 1.2;
      if (e.kind === 'dzwonnik' && dist < 12) enemySanityAura += 1.8;
      if ((e.kind === 'przeor' || e.kind === 'miniboss') && dist < 18) enemySanityAura += 1.4;

      e.attackCooldown = Math.max(0, e.attackCooldown - dt / (diff.aggressionMult * e.prefix.cooldownMult));
      e.specialCooldown = Math.max(0, e.specialCooldown - dt);
      const speedMult = (e.statuses.stagger > 0 ? 0.22 : 1) * (e.buffed ? 1.22 : 1);

      if (e.state === 'approach') {
        e.telegraphRing.visible = false;
        e.group.lookAt(this.px, e.y, this.pz);

        if (
          e.prefix.id === 'widmowy' &&
          e.specialCooldown <= 0 &&
          e.kind !== 'upior' &&
          e.kind !== 'zjawa' &&
          e.kind !== 'przeor' &&
          e.kind !== 'miniboss' &&
          dist > 5.5 &&
          dist < 19
        ) {
          e.specialCooldown = 5.4;
          this.emitParticles(e.x, e.y + 1.4, e.z, 10, 0x9c5ce6, 5.2);
          const side = Math.random() < 0.5 ? -1 : 1;
          e.x = THREE.MathUtils.clamp(e.x + -dirZ * side * 4.2 + dirX * 2.1, -(ARENA_RADIUS - 3), ARENA_RADIUS - 3);
          e.z = THREE.MathUtils.clamp(e.z + dirX * side * 4.2 + dirZ * 2.1, -(ARENA_RADIUS - 3), ARENA_RADIUS - 3);
          this.emitParticles(e.x, e.y + 1.4, e.z, 10, 0x9c5ce6, 5.2);
        }

        if (e.kind === 'kultysta') {
          const weave = Math.sin(this.simTime * 4.5 + e.id) * 0.45;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX - dirZ * weave) * e.speed * speedMult, 7, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ + dirX * weave) * e.speed * speedMult, 7, dt);
          if (dist < 4.8 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.34;
            e.telegraphRing.visible = true;
          }
        } else if (e.kind === 'upior') {
          const tanX = -dirZ * e.strafeDir;
          const tanZ = dirX * e.strafeDir;
          const radial = dist < 8 ? -0.55 : dist > 15 ? 0.75 : 0;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX * radial + tanX * 0.95) * e.speed * speedMult, 6, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ * radial + tanZ * 0.95) * e.speed * speedMult, 6, dt);
          if (e.specialCooldown <= 0) {
            e.specialCooldown = 4.6 + Math.random() * 1.8;
            this.emitParticles(e.x, 1.8, e.z, 12, 0x8ef5f0, 5.5);
            const flankAngle = this.yaw + Math.PI * (0.45 + Math.random() * 1.1);
            const bDist = 7.5 + Math.random() * 3.5;
            e.x = THREE.MathUtils.clamp(this.px + Math.sin(flankAngle) * bDist, -(ARENA_RADIUS - 3), ARENA_RADIUS - 3);
            e.z = THREE.MathUtils.clamp(this.pz + Math.cos(flankAngle) * bDist, -(ARENA_RADIUS - 3), ARENA_RADIUS - 3);
            this.emitParticles(e.x, 1.8, e.z, 14, 0x8ef5f0, 6.2);
          }
          if (dist < 23 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.38;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'herold') {
          const radial = dist < 10 ? -0.6 : dist > 16 ? 0.65 : 0;
          const tanX = -dirZ * e.strafeDir;
          const tanZ = dirX * e.strafeDir;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX * radial + tanX * 0.5) * e.speed * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ * radial + tanZ * 0.5) * e.speed * speedMult, 5, dt);
          if (e.specialCooldown <= 0 && dist < 18) {
            e.specialCooldown = 6.2;
            this.spawnBlightPool(this.px + (Math.random() - 0.5) * 3, this.pz + (Math.random() - 0.5) * 3);
            this.emitParticles(e.x, 2.2, e.z, 10, 0x79e696, 5.0);
          }
          if (dist < 22 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.54;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'straznik') {
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult, 5, dt);
          if (dist < 16 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.56;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('charge');
          }
        } else if (e.kind === 'akolita') {
          const radial = dist < 9.5 ? -0.7 : dist > 15 ? 0.8 : 0;
          const tanX = -dirZ * e.strafeDir;
          const tanZ = dirX * e.strafeDir;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX * radial + tanX * 0.78) * e.speed * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ * radial + tanZ * 0.78) * e.speed * speedMult, 5, dt);
          if (dist < 5.2 && e.specialCooldown <= 0) {
            e.specialCooldown = 5.5;
            this.emitParticles(e.x, e.y + 1.5, e.z, 10, 0xba78ff, 5.2);
            e.x = THREE.MathUtils.clamp(e.x - dirX * 5.2, -(ARENA_RADIUS - 3), ARENA_RADIUS - 3);
            e.z = THREE.MathUtils.clamp(e.z - dirZ * 5.2, -(ARENA_RADIUS - 3), ARENA_RADIUS - 3);
            this.emitParticles(e.x, e.y + 1.5, e.z, 10, 0xba78ff, 5.2);
          }
          if (dist < 24 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.46;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'rzeznik') {
          const frenzyMult = e.hp < e.maxHp * 0.5 ? 1.28 : 1;
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult * frenzyMult, 6, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult * frenzyMult, 6, dt);
          if (dist > 10.5 && dist < 24 && e.specialCooldown <= 0) {
            e.specialCooldown = 4.6;
            this.spawnEnemyProjectile(e.x, e.y + 1.8, e.z, dirX, 0, dirZ, 19, e.damage * 0.8, 4, 0xff5938);
          }
          if (dist < 16 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.5;
            e.chargeDirX = dirX;
            e.chargeDirZ = dirZ;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('charge');
          }
        } else if (e.kind === 'pijawka') {
          // Fast zig-zag hovering void crawler stealing Light
          const weave = Math.sin(this.simTime * 5.2 + e.id * 1.7) * 0.85;
          const tx = -dirZ * weave;
          const tz = dirX * weave;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX + tx) * e.speed * speedMult, 7.5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ + tz) * e.speed * speedMult, 7.5, dt);
          if (dist < 3.6 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.28;
            e.telegraphRing.visible = true;
          }
        } else if (e.kind === 'dzwonnik') {
          const radial = dist < 8 ? -0.35 : dist > 13 ? 0.8 : 0;
          e.vx = THREE.MathUtils.damp(e.vx, dirX * radial * e.speed * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * radial * e.speed * speedMult, 5, dt);
          if (dist < 15 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.65;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'kat') {
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult, 5, dt);
          if (dist < 18 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.62;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('charge');
          }
        } else if (e.kind === 'stonoga') {
          const waveX = -dirZ * Math.sin(this.simTime * 4.2 + e.id) * 0.85;
          const waveZ = dirX * Math.sin(this.simTime * 4.2 + e.id) * 0.85;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX + waveX) * e.speed * speedMult, 5.5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ + waveZ) * e.speed * speedMult, 5.5, dt);
          if (dist < 6.5 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.68;
            e.chargeDirX = dirX;
            e.chargeDirZ = dirZ;
            e.attackHitDone = false;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('charge');
          }
        } else if (e.kind === 'ropucha') {
          const radial = dist < 9 ? -0.55 : dist > 17 ? 0.72 : 0;
          e.vx = THREE.MathUtils.damp(e.vx, dirX * radial * e.speed * speedMult, 5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * radial * e.speed * speedMult, 5, dt);
          if (dist < 24 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.62;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'cherub') {
          const tanX = -dirZ * e.strafeDir;
          const tanZ = dirX * e.strafeDir;
          const radial = dist < 7 ? -0.6 : dist > 15 ? 0.7 : 0;
          e.vx = THREE.MathUtils.damp(e.vx, (dirX * radial + tanX * 0.95) * e.speed * speedMult, 6, dt);
          e.vz = THREE.MathUtils.damp(e.vz, (dirZ * radial + tanZ * 0.95) * e.speed * speedMult, 6, dt);
          if (dist < 24 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.42;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'zjawa') {
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult, 7, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult, 7, dt);
          if (e.specialCooldown <= 0 && dist < 17 && dist > 4.5) {
            e.specialCooldown = 5.2 + Math.random() * 1.5;
            this.emitParticles(e.x, 1.4, e.z, 12, 0xc87aff, 6.2);
            const flankAngle = this.yaw + Math.PI * (0.75 + (Math.random() - 0.5) * 0.6);
            e.x = THREE.MathUtils.clamp(this.px + Math.sin(flankAngle) * 5.2, -(ARENA_RADIUS - 2.5), ARENA_RADIUS - 2.5);
            e.z = THREE.MathUtils.clamp(this.pz + Math.cos(flankAngle) * 5.2, -(ARENA_RADIUS - 2.5), ARENA_RADIUS - 2.5);
            this.emitParticles(e.x, 1.4, e.z, 14, 0xc87aff, 6.5);
          }
          if (dist < 6.4 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.38;
            e.chargeDirX = dirX;
            e.chargeDirZ = dirZ;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('charge');
          }
        } else if (e.kind === 'monolit') {
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult, 3.5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult, 3.5, dt);
          if (dist < 22 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.7;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('chant');
          }
        } else if (e.kind === 'gigant') {
          e.isRecoveryVulnerable = false;
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult, 3.8, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult, 3.8, dt);
          if (dist < 7.5 && e.attackCooldown <= 0 && this.activeTokenCount() < MAX_ATTACK_TOKENS) {
            e.hasToken = true;
            e.state = 'windup';
            e.stateTimer = 0.92;
            e.attackHitDone = false;
            e.telegraphRing.visible = true;
            e.telegraphRing.scale.setScalar(1.9);
            this.audio.playTelegraph('boss');
          }
        } else {
          // Mini-boss or Final Boss
          e.vx = THREE.MathUtils.damp(e.vx, dirX * e.speed * speedMult, 4.5, dt);
          e.vz = THREE.MathUtils.damp(e.vz, dirZ * e.speed * speedMult, 4.5, dt);
          if (e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = e.bossPhase >= 2 ? 0.48 : e.kind === 'miniboss' ? 0.56 : 0.62;
            e.chargeDirX = dirX;
            e.chargeDirZ = dirZ;
            e.telegraphRing.visible = true;
            this.audio.playTelegraph('boss');
          }
        }
      } else if (e.state === 'windup') {
        e.vx *= 0.86;
        e.vz *= 0.86;
        e.stateTimer -= dt;
        e.telegraphRing.visible = true;
        const pulse = 1 + Math.sin(this.simTime * 28) * 0.14;
        e.telegraphRing.scale.setScalar(pulse);
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.telegraphRing.visible = false;
          if (e.kind === 'kultysta') {
            e.stateTimer = 0.24;
            e.vx = dirX * 15;
            e.vz = dirZ * 15;
            if (dist < 4.2) this.hurtPlayer(e.damage, 4, e.x, e.z);
          } else if (e.kind === 'ropucha') {
            e.stateTimer = 0.34;
            const flightT = 1.15;
            const vx = dx / flightT;
            const vz = dz / flightT;
            const vy = (this.py + 0.5 - (e.y + 1.2)) / flightT + 0.5 * 16 * flightT;
            this.spawnEnemyProjectile(e.x, e.y + 1.2, e.z, vx, vy, vz, 1, e.damage, 5, 0x56d86e, 16, true);
          } else if (e.kind === 'cherub') {
            e.stateTimer = 0.25;
            const aimY = (this.py + 1.2 - (e.y + 0.9)) / Math.max(3, dist);
            for (const angOff of [-0.14, 0, 0.14]) {
              const ca = Math.cos(angOff);
              const sa = Math.sin(angOff);
              this.spawnEnemyProjectile(e.x, e.y + 0.9, e.z, dirX * ca - dirZ * sa, aimY, dirX * sa + dirZ * ca, 18, e.damage * 0.72, 4, 0x84f5ff);
            }
          } else if (e.kind === 'zjawa') {
            e.stateTimer = 0.26;
            e.vx = e.chargeDirX * 22;
            e.vz = e.chargeDirZ * 22;
            if (dist < 3.8) this.hurtPlayer(e.damage, 6, e.x, e.z);
          } else if (e.kind === 'monolit') {
            e.stateTimer = 0.4;
            if (Math.floor(this.simTime) % 2 === 0) {
              const baseA = this.simTime;
              for (let k = 0; k < 6; k++) {
                const a = baseA + (k / 6) * Math.PI * 2;
                this.spawnEnemyProjectile(e.x, e.y + 2.0, e.z, Math.cos(a), 0, Math.sin(a), 14, e.damage, 5, 0xc47cff);
              }
            } else {
              for (const angOff of [-0.18, 0, 0.18]) {
                const ca = Math.cos(angOff);
                const sa = Math.sin(angOff);
                this.spawnEnemyProjectile(e.x, e.y + 2.2, e.z, dirX * ca - dirZ * sa, 0, dirX * sa + dirZ * ca, 18, e.damage * 0.85, 6, 0xc47cff);
              }
            }
          } else if (e.kind === 'upior') {
            e.stateTimer = 0.2;
            for (const angOff of [-0.09, 0.09]) {
              const ca = Math.cos(angOff);
              const sa = Math.sin(angOff);
              this.spawnEnemyProjectile(e.x, e.y + 2.0, e.z, dirX * ca - dirZ * sa, 0, dirX * sa + dirZ * ca, 20, e.damage * 0.72, 6, 0x8ef5f0);
            }
          } else if (e.kind === 'herold') {
            e.stateTimer = 0.25;
            this.spawnEnemyProjectile(e.x, e.y + 2.2, e.z, dirX, 0, dirZ, 15, e.damage, 7, 0x79e696);
          } else if (e.kind === 'straznik') {
            e.stateTimer = 0.28;
            if (dist < 5.0) {
              this.spawnFloorRing(e.x, e.z, 0xffd27a, 4.8, 0.36);
              this.hurtPlayer(e.damage * 1.1, 4, e.x, e.z);
              this.pvx += dirX * 14;
              this.pvz += dirZ * 14;
            } else {
              for (const angOff of [-0.24, 0, 0.24]) {
                const ca = Math.cos(angOff);
                const sa = Math.sin(angOff);
                this.spawnEnemyProjectile(e.x, e.y + 1.8, e.z, dirX * ca - dirZ * sa, 0, dirX * sa + dirZ * ca, 16, e.damage * 0.7, 4, 0xff9d38);
              }
            }
          } else if (e.kind === 'akolita') {
            e.stateTimer = 0.25;
            const burstMode = e.id % 2 === 0;
            const spread = burstMode ? [-0.22, 0, 0.22] : [-0.1, 0.1];
            for (const angOff of spread) {
              const ca = Math.cos(angOff);
              const sa = Math.sin(angOff);
              this.spawnEnemyProjectile(
                e.x,
                e.y + 2.45,
                e.z,
                dirX * ca - dirZ * sa,
                0,
                dirX * sa + dirZ * ca,
                burstMode ? 16 : 21,
                e.damage * (spread.length > 2 ? 0.65 : 0.8),
                8,
                0xba78ff,
              );
            }
          } else if (e.kind === 'pijawka') {
            e.stateTimer = 0.22;
            e.vx = dirX * 18;
            e.vz = dirZ * 18;
            if (dist < 3.4) {
              this.light = Math.max(5, this.light - 8);
              e.hp = Math.min(e.maxHp, e.hp + 12);
              this.hurtPlayer(e.damage, 3, e.x, e.z);
              this.emitParticles(this.px, 1.4, this.pz, 9, 0xe38aff, 5.2);
            }
          } else if (e.kind === 'dzwonnik') {
            e.stateTimer = 0.34;
            this.audio.playDzwonnikPulse();
            this.spawnFloorRing(e.x, e.z, 0xffd066, 13.5, 0.72);
            this.light = Math.max(8, this.light - 7);
            if (dist < 13.5) {
              this.sanity = Math.max(0, this.sanity - 11);
              this.hurtPlayer(e.damage * 0.65, 6, e.x, e.z);
            }
          } else if (e.kind === 'kat') {
            e.stateTimer = 0.36;
            this.spawnEmberWave(e.x, e.z, e.damage, 19);
            this.spawnFloorRing(e.x, e.z, 0xff8b30, 5.0, 0.45);
            this.trauma = Math.min(1, this.trauma + 0.24);
          } else if (e.kind === 'stonoga') {
            e.stateTimer = 0.46;
            e.vx = e.chargeDirX * 19.5;
            e.vz = e.chargeDirZ * 19.5;
            if (!e.attackHitDone && dist < 4.4) {
              e.attackHitDone = true;
              this.hurtPlayer(e.damage, 5, e.x, e.z);
            }
          } else if (e.kind === 'gigant') {
            e.stateTimer = 1.45;
            e.isRecoveryVulnerable = true;
            this.spawnFloorRing(e.x, e.z, 0xff6230, 7.6, 0.58);
            this.trauma = Math.min(1, this.trauma + 0.42);
            for (let k = 1; k <= 3; k++) {
              this.spawnAshHazard(e.x + dirX * k * 4.2, e.z + dirZ * k * 4.2);
            }
            if (!e.attackHitDone && dist < 6.8) {
              e.attackHitDone = true;
              this.hurtPlayer(e.damage, 6, e.x, e.z);
            }
          } else if (e.kind === 'rzeznik') {
            e.stateTimer = 0.56;
            e.vx = e.chargeDirX * 20.5;
            e.vz = e.chargeDirZ * 20.5;
            this.spawnFloorRing(e.x, e.z, 0xc83228, 4.2, 0.4);
          } else if (e.kind === 'miniboss') {
            e.stateTimer = 0.48;
            e.vx = e.chargeDirX * 16.5;
            e.vz = e.chargeDirZ * 16.5;
            const angles = e.bossPhase >= 2 ? [-0.42, -0.18, 0.18, 0.42] : [-0.28, 0, 0.28];
            for (const angOff of angles) {
              const ca = Math.cos(angOff);
              const sa = Math.sin(angOff);
              this.spawnEnemyProjectile(e.x, 2.5, e.z, dirX * ca - dirZ * sa, 0, dirX * sa + dirZ * ca, 17, e.damage * 0.72, 6, 0xff6230);
            }
            this.spawnFloorRing(e.x, e.z, 0xff7034, 6.2, 0.5);
            if (dist < 4.8) this.hurtPlayer(e.damage, 6, e.x, e.z);
          } else {
            e.stateTimer = 0.34;
            this.light = Math.max(8, this.light - 6);
            const angles = e.bossPhase >= 3 ? [-0.52, -0.32, -0.14, 0, 0.14, 0.32, 0.52] : [-0.36, -0.18, 0, 0.18, 0.36];
            for (const angOff of angles) {
              const ca = Math.cos(angOff);
              const sa = Math.sin(angOff);
              this.spawnEnemyProjectile(e.x, 3.2, e.z, dirX * ca - dirZ * sa, 0, dirX * sa + dirZ * ca, 16, e.damage * 0.72, 7, 0xff462d);
            }
            this.spawnFloorRing(e.x, e.z, 0xc83228, 8.5, 0.6);
            if (dist < 5.8) this.hurtPlayer(e.damage, 8, e.x, e.z);
          }
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        if ((e.kind === 'rzeznik' || e.kind === 'miniboss') && dist < e.radius + 1.3) {
          this.hurtPlayer(e.damage, 5, e.x, e.z);
          this.spawnFloorRing(e.x, e.z, 0xc83228, 5.2, 0.42);
          e.stateTimer = 0;
        }
        if (e.stateTimer <= 0) {
          this.releaseAttackToken(e);
          e.state = 'recover';
          e.stateTimer = (e.kind === 'przeor' ? 0.78 : e.kind === 'miniboss' ? 0.7 : 0.52) * diff.aggressionMult;
          e.attackCooldown =
            (e.kind === 'przeor'
              ? e.bossPhase >= 2 ? 1.25 : 1.65
              : e.kind === 'miniboss'
                ? e.bossPhase >= 2 ? 1.15 : 1.5
                : e.kind === 'akolita'
                  ? 1.45
                  : e.kind === 'upior'
                    ? 1.25
                    : 1.15) * diff.aggressionMult;
        }
      } else if (e.state === 'recover') {
        e.vx *= 0.84;
        e.vz *= 0.84;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'approach';
      }

      e.x += e.vx * dt;
      e.z += e.vz * dt;

      // Enemy-vs-enemy soft separation so packs fan out tactically
      for (let j = i - 1; j >= 0; j--) {
        const other = this.enemies[j];
        if (other.state === 'dying') continue;
        const sx = e.x - other.x;
        const sz = e.z - other.z;
        const sd = Math.hypot(sx, sz);
        const minE = e.radius + other.radius + 0.35;
        if (sd < minE && sd > 0.001) {
          const push = (minE - sd) * 0.5;
          e.x += (sx / sd) * push;
          e.z += (sz / sd) * push;
          other.x -= (sx / sd) * push;
          other.z -= (sz / sd) * push;
        }
      }

      // Enemy pillar collision sliding
      for (const col of this.arena.colliders) {
        const cx = e.x - col.x;
        const cz = e.z - col.z;
        const cd = Math.hypot(cx, cz);
        const minC = e.radius + col.radius;
        if (cd < minC && cd > 0.001) {
          const push = minC - cd;
          e.x += (cx / cd) * push;
          e.z += (cz / cd) * push;
        }
      }

      const dToPlayer = Math.hypot(e.x - this.px, e.z - this.pz);
      const minSep = e.radius + 1.05;
      if (dToPlayer < minSep && dToPlayer > 0.001) {
        const push = minSep - dToPlayer;
        e.x += ((e.x - this.px) / dToPlayer) * push;
        e.z += ((e.z - this.pz) / dToPlayer) * push;
      }

      const dCenter = Math.hypot(e.x, e.z);
      if (dCenter > ARENA_RADIUS - 1.6) {
        e.x = (e.x / dCenter) * (ARENA_RADIUS - 1.6);
        e.z = (e.z / dCenter) * (ARENA_RADIUS - 1.6);
      }

      const targetEY = sampleArenaGroundHeight(e.x, e.z, this.arena.platforms) + (e.kind === 'cherub' ? 3.2 : 0);
      e.y = THREE.MathUtils.damp(e.y, targetEY, 8, dt);

      const bob =
        e.kind === 'akolita' || e.kind === 'upior' || e.kind === 'pijawka' || e.kind === 'cherub' || e.kind === 'monolit'
          ? Math.sin(this.simTime * (e.kind === 'pijawka' ? 5.6 : e.kind === 'cherub' ? 4.4 : 3.4) + e.id) * 0.24 +
            (e.kind === 'pijawka' ? 0.22 : e.kind === 'cherub' || e.kind === 'monolit' ? 0.18 : 0.38)
          : Math.abs(Math.sin(this.simTime * 7 + e.id)) * 0.08;
      e.group.position.set(e.x, e.y + bob, e.z);
      e.group.rotation.x = -e.hitTilt;

      if (e.weakspot) e.weakspot.rotation.y += dt * 3.4;
      if (e.orbitRing) {
        if (e.kind === 'monolit') e.orbitRing.rotation.y += dt * 1.65;
        else e.orbitRing.rotation.z += dt * (e.kind === 'akolita' || e.kind === 'upior' || e.kind === 'cherub' ? 2.1 : 0.85);
      }
      if (e.rightArm) {
        e.rightArm.rotation.x =
          e.state === 'windup'
            ? -0.95
            : e.state === 'attack'
              ? 0.85
              : Math.sin(this.simTime * 3.8 + e.id) * 0.14;
      }
      if (e.censers) {
        for (let c = 0; c < e.censers.length; c++) {
          e.censers[c].position.y = 3.1 + Math.sin(this.simTime * 2.8 + c * Math.PI) * 0.35;
        }
      }
    }

    const sl = tickSanityAndLight({
      sanity: this.sanity,
      maxSanity: this.maxSanity,
      light: this.light,
      dt,
      perks: this.perks,
      resolve: this.resolve,
      inEyeBeam: this.inEyeBeam,
      inEyeGaze: this.inEyeGaze,
      enemyAura: enemySanityAura,
      bossActive: this.eventMode === 'boss' || this.eventMode === 'miniboss',
    });
    this.sanity = sl.sanity;
    this.light = sl.light;

    if (sl.triggeredResolveTest) {
      const outcome = rollResolveTest();
      this.resolve = outcome;
      this.sanity = outcome.kind === 'virtue' ? Math.round(this.maxSanity * 0.72) : Math.round(this.maxSanity * 0.38);
      this.audio.playResolveTest(outcome.kind === 'virtue');
      this.trauma = 0.65;
      this.showNarrator(
        outcome.kind === 'virtue'
          ? `CNOTA: ${outcome.name.toUpperCase()} — ${outcome.desc}`
          : `OBŁĘD: ${outcome.name.toUpperCase()} — ${outcome.desc}`,
        outcome.kind === 'virtue' ? 'virtue' : 'affliction',
        4.6,
      );
      this.pushHudSnapshot(true);
    }
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    speed: number,
    damage: number,
    sanityDamage: number,
    colorHex = 0xba78ff,
    gravity = 0,
    isMortar = false,
  ) {
    const mat = colorHex === 0xba78ff ? this.sharedProjMat : new THREE.MeshBasicMaterial({ color: colorHex });
    const mesh = new THREE.Mesh(this.sharedProjGeo, mat);
    if (isMortar) mesh.scale.setScalar(1.45);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      x,
      y,
      z,
      prevX: x,
      prevY: y,
      prevZ: z,
      trailAccum: 0,
      colorHex,
      vx: dirX * speed,
      vy: dirY * speed,
      vz: dirZ * speed,
      gravity,
      isMortar,
      life: 3.4,
      damage,
      sanityDamage,
    });
  }

  private hurtPlayer(rawDmg: number, sanityLoss = 0, srcX?: number, srcZ?: number) {
    if (this.lastBreathActive) return;
    const pact = PACT_MAP[this.activePactId];
    const res = applyIncomingDamage({
      hp: this.hp,
      shield: this.shield,
      rawDamage: rawDmg * pact.dmgTakenMult,
      iFrames: this.iFrames,
      perks: this.perks,
      resolve: this.resolve,
      lightRatio: this.light / 100,
    });
    if (res.dealt === 0 && res.blocked === 0) return;
    this.hp = res.hp;
    this.shield = res.shield;
    this.sanity = Math.max(0, this.sanity - sanityLoss);
    this.iFrames = 0.42;
    this.damageFlash = 0.9;
    if (srcX !== undefined && srcZ !== undefined) {
      const dx = srcX - this.px;
      const dz = srcZ - this.pz;
      this.damageArcAngle = Math.atan2(-dx, -dz) - this.yaw;
      this.damageArcAlpha = 1.0;
    }
    this.trauma = Math.min(1, this.trauma + 0.45);
    this.audio.playPlayerHurt();

    if (res.died) {
      if (this.lastBreathReady) {
        this.lastBreathReady = false;
        this.lastBreathActive = true;
        this.lastBreathTimer = 3.0;
        this.hp = 1;
        this.iFrames = 0.6;
        this.audio.playTelegraph('boss');
        this.showNarrator('OSTATNIE TCHNIENIE! Zabij wroga lub złam Pieczęć w 3 s!', 'danger', 3.0);
        this.pushHudSnapshot(true);
      } else {
        this.finishRun(false);
      }
    }
  }

  private finishRun(victory: boolean) {
    this.victory = victory;
    this.bestScore = advanceBestScore(this.bestScore, this.score);

    if (this.runRewardBanked) return;
    this.runRewardBanked = true;
    const pact = PACT_MAP[this.activePactId];
    const ashesEarned = Math.round(
      computeAshesEarned({
        kills: this.totalRunKills,
        sealsBroken: this.sealsBrokenTotal,
        stage: this.stage,
        bossesDefeated: this.bossesDefeated,
        difficulty: this.difficulty,
      }) * pact.rewardMult,
    );
    const xpEarned = ashesEarned + (victory ? 160 : 40);
    const lastRelicId = this.perks.length > 0 ? this.perks[this.perks.length - 1].id : null;
    const gain = applyMetaGain(this.meta, ashesEarned, xpEarned, this.totalRunKills, victory, lastRelicId);
    this.meta = gain.next;
    this.saveMeta();

    document.exitPointerLock?.();
    this.keys.clear();
    this.mouseFireHeld = false;
    this.keyFireHeld = false;
    this.touchFireHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchLookId = null;
    this.setPhase('gameover');

    const boss = this.enemies.find((e) => e.kind === 'przeor');
    this.callbacks.onGameOver({
      victory,
      difficulty: this.difficulty,
      score: this.score,
      bestScore: this.bestScore,
      stage: this.stage,
      wave: this.wave,
      kills: this.totalRunKills,
      sealsBroken: this.sealsBrokenTotal,
      bossesDefeated: this.bossesDefeated,
      elapsedTime: this.elapsedTime,
      perksCount: this.perks.length,
      maxCombo: this.maxCombo,
      resolveName: this.resolve.name,
      bossHpRemainingPct: boss ? Math.max(0, Math.round((boss.hp / boss.maxHp) * 100)) : 0,
      ashesEarned,
      xpEarned,
      newLevel: this.meta.level,
      leveledUp: gain.leveledUp,
    });
  }

  private updateWorldEffects(dt: number) {
    const madness = Math.max(0, 1 - this.sanity / Math.max(1, this.maxSanity));
    const lightRatio = this.light / 100;

    this.arena.skyMat.uniforms.uTime.value = this.simTime;
    this.arena.skyMat.uniforms.uMadness.value = madness;
    this.arena.skyMat.uniforms.uLight.value = lightRatio;

    this.arena.eclipseMat.uniforms.uTime.value = this.simTime;
    this.arena.eclipseMat.uniforms.uMadness.value = madness;

    this.arena.eyeMesh.lookAt(this.camera.position);
    this.arena.eyeMat.uniforms.uTime.value = this.simTime;
    this.arena.eyeMat.uniforms.uPupilSize.value = THREE.MathUtils.clamp(
      0.18 + (1 - lightRatio) * 0.45 + madness * 0.4,
      0.1,
      1.0,
    );
    this.arena.eyeMat.uniforms.uMadness.value = madness;
    this.arena.eyeMat.uniforms.uLight.value = lightRatio;
    this.arena.eyeMat.uniforms.uAlert.value = this.eyeGazeActive
      ? 1.0
      : this.eyeActive
        ? 0.95
        : this.transmuteActive
          ? 0.85
          : 0.2;

    // `SPOJRZENIE OKA` cone sweep transform
    this.arena.eyeGazeCone.visible = this.eyeGazeActive && this.phase === 'playing';
    this.arena.eyeGazeRing.visible = this.eyeGazeActive && this.phase === 'playing';
    if (this.eyeGazeActive) {
      const origin = this.arena.eyeMesh.position;
      this.arena.eyeGazeCone.position.copy(origin);
      const target = _v2.set(this.eyeGazeX, 0.08, this.eyeGazeZ);
      const len = origin.distanceTo(target);
      this.arena.eyeGazeCone.scale.set(1, 1, len);
      this.arena.eyeGazeCone.lookAt(target);
      this.arena.eyeGazeRing.position.set(this.eyeGazeX, 0.09, this.eyeGazeZ);
      const ringMat = this.arena.eyeGazeRing.material as THREE.MeshBasicMaterial;
      ringMat.color.setHex(this.inEyeGaze ? 0xffd27a : 0xff7034);
    }

    for (const b of this.arena.banners) {
      b.rotation.x = (b.userData.baseRotX as number) + Math.sin(this.simTime * 1.9 + (b.userData.phase as number)) * 0.11;
    }
    for (const f of this.arena.brazierFlames) {
      const s = 0.86 + Math.sin(this.simTime * 9.5 + (f.userData.phase as number)) * 0.2;
      f.scale.set(0.95, s, 0.95);
    }
    for (const l of this.arena.brazierLights) {
      const base = l.userData.baseIntensity as number;
      l.intensity = base * (0.6 + 0.4 * lightRatio) + Math.sin(this.simTime * 7.2 + (l.userData.phase as number)) * 2.5;
    }
    for (let i = 0; i < this.arena.jumpPadRings.length; i++) {
      const jr = this.arena.jumpPadRings[i];
      jr.rotation.z += dt * 1.4;
      const pulse = 1 + Math.sin(this.simTime * 4.2 + i * 1.3) * 0.12;
      jr.scale.setScalar(pulse);
    }
    for (const t of this.arena.tendrils) {
      t.rotation.z = Math.sin(this.simTime * 0.7 + (t.userData.phase as number)) * 0.08;
    }
    this.arena.eclipseRing.rotation.z += dt * 0.14;
    this.arena.orbitShards.rotation.y += dt * 0.055;
    for (const shard of this.arena.orbitShards.children) {
      shard.position.y = (shard.userData.baseY as number) + Math.sin(this.simTime * 0.8 + (shard.userData.phase as number)) * 0.65;
      shard.rotation.y += dt * 0.25;
    }
    this.arena.floorSigilMat.uniforms.uTime.value = this.simTime;
    this.arena.floorSigilMat.uniforms.uBell.value = this.bell / 100;
    this.arena.floorSigilMesh.rotation.z += dt * (this.eyeActive ? 0.25 : 0.045);
    for (const c of this.arena.hangingCensers) {
      c.rotation.z = Math.sin(this.simTime * 0.9 + (c.userData.phase as number)) * 0.09;
    }
    for (const sp of this.arena.distantSpires.children) {
      sp.position.y = (sp.userData.baseY as number) + Math.sin(this.simTime * 0.4 + (sp.userData.phase as number)) * 0.95;
    }

    // Dynamic arena lighting tint shift (Boss Phase crimson, Eye violet, Transmutacja amber)
    const boss = this.enemies.find((e) => (e.kind === 'przeor' || e.kind === 'miniboss') && e.state !== 'dying');
    if (this.transmuteActive) {
      _color.setHex(0xffc066);
      this.rimLight.color.lerp(_color, Math.min(1, dt * 3));
    } else if (this.inEyeBeam) {
      _color.setHex(0xa866ff);
      this.rimLight.color.lerp(_color, Math.min(1, dt * 3));
    } else if (boss && boss.bossPhase >= 2) {
      _color.setHex(0xff2820);
      this.rimLight.color.lerp(_color, Math.min(1, dt * 2));
    } else {
      _color.setHex(0xe04836);
      this.rimLight.color.lerp(_color, Math.min(1, dt * 1.5));
    }
    this.arena.bellGroup.rotation.z =
      this.bellCooldownFlash > 0
        ? Math.sin(this.simTime * 14) * 0.26 * this.bellCooldownFlash
        : Math.sin(this.simTime * 0.9) * 0.04;

    if (this.shockwaveTimer >= 0) {
      this.shockwaveTimer += dt * 1.45;
      if (this.shockwaveTimer >= 1) {
        this.shockwaveTimer = -1;
        this.arena.shockwaveMesh.visible = false;
      } else {
        this.arena.shockwaveMesh.scale.setScalar(1 + this.shockwaveTimer * 28);
        this.arena.shockwaveMat.uniforms.uProgress.value = this.shockwaveTimer;
      }
    }

    this.arena.eyeBeaconGroup.visible = this.eyeActive;
    if (this.eyeActive) {
      this.arena.eyeBeaconMat.uniforms.uTime.value = this.simTime;
      this.arena.eyeBeaconMat.uniforms.uActive.value = 1;
      this.arena.floorRingMat.emissive.setHex(0xb872ff);
      this.arena.floorRingMat.emissiveIntensity = 1.45;
    } else {
      this.arena.floorRingMat.emissive.setHex(0x5d2f99);
      this.arena.floorRingMat.emissiveIntensity = 0.42;
    }

    for (const s of this.seals) {
      if (!s.alive) continue;
      s.ring.rotation.y += dt * 1.5;
      s.ring.rotation.x = Math.sin(this.simTime * 1.2 + s.id) * 0.35;
      s.core.rotation.y -= dt * 2.2;
      s.core.position.y = 2.05 + Math.sin(this.simTime * 2.6 + s.id) * 0.14;
      if (s.hitFlash > 0) {
        s.hitFlash -= dt;
        (s.core.material as THREE.MeshStandardMaterial).emissive.setHex(0xffffff);
      } else {
        (s.core.material as THREE.MeshStandardMaterial).emissive.setHex(0x9c5ce6);
      }
    }

    for (let i = 0; i < this.ashPositions.length; i += 3) {
      this.ashPositions[i + 1] += dt * (0.45 + (i % 5) * 0.08);
      this.ashPositions[i] += Math.sin(this.simTime + i) * dt * 0.15;
      if (this.ashPositions[i + 1] > 23) this.ashPositions[i + 1] = 0.2;
    }
    this.ashGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (this.particleLife[i] <= 0) continue;
      this.particleLife[i] -= dt;
      const i3 = i * 3;
      if (this.particleLife[i] <= 0) {
        this.particlePositions[i3 + 1] = -999;
      } else {
        this.particleVelY[i] -= 10 * dt;
        this.particlePositions[i3] += this.particleVelX[i] * dt;
        this.particlePositions[i3 + 1] += this.particleVelY[i] * dt;
        this.particlePositions[i3 + 2] += this.particleVelZ[i] * dt;
      }
    }
    this.particleGeo.attributes.position.needsUpdate = true;
    this.particleGeo.attributes.color.needsUpdate = true;

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleLight.intensity = 0;
        for (const pack of this.weaponModels.values()) pack.muzzleFlashSprite.visible = false;
      }
    }

    // Dynamic orbiting eclipse directional light & sanity-reactive chiaroscuro atmospheric fog
    const sunDrift = Math.sin(this.simTime * 0.09) * 0.38;
    this.keyLight.position.set(16 * Math.cos(sunDrift) - 10 * Math.sin(sunDrift), 25 + Math.cos(this.simTime * 0.14) * 2.5, 18 * Math.cos(sunDrift) + 6 * Math.sin(sunDrift));
    this.keyLight.color.setRGB(
      THREE.MathUtils.lerp(1.0, 0.78, madness * 0.5),
      THREE.MathUtils.lerp(0.65, 0.34, madness * 0.65),
      THREE.MathUtils.lerp(0.38, 0.85, madness * 0.65),
    );
    this.keyLight.intensity = 1.45 * (0.68 + 0.35 * lightRatio) * (1 - madness * 0.22);

    this.hemiLight.color.setRGB(
      THREE.MathUtils.lerp(0.43, 0.36, madness),
      THREE.MathUtils.lerp(0.5, 0.18, madness),
      THREE.MathUtils.lerp(0.63, 0.58, madness),
    );
    this.hemiLight.intensity = 0.78 * (0.65 + 0.35 * lightRatio);

    const fogParams = computeAtmosphericFogParams(lightRatio, madness);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.density = fogParams.density;
    fog.color.setRGB(fogParams.fogRgb[0], fogParams.fogRgb[1], fogParams.fogRgb[2]);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(fog.color).multiplyScalar(0.72);
    }

    const atm = this.arena.atmosphereUniforms;
    atm.uAtmTime.value = this.simTime;
    atm.uAtmMadness.value = madness;
    atm.uAtmLight.value = lightRatio;
    atm.uAtmKeyLightDir.value.copy(this.keyLight.position).normalize();
    atm.uAtmPlayerPos.value.set(this.px, this.py + 1.2, this.pz);
    atm.uAtmFogColor.value.copy(fog.color);
    atm.uAtmShadowContrast.value = fogParams.volumetricShadowContrast;
    atm.uAtmMistOpacity.value = fogParams.mistOpacity;
    atm.uAtmShaftIntensity.value = fogParams.shaftIntensity;

    this.audio.updateAmbience(madness, this.enemies.length > 0 ? 1 : 0);
  }

  private updateTitleCamera(time: number) {
    const angle = Math.sin(time * 0.16) * 0.36;
    const radius = 19.8;
    this.camera.position.set(
      Math.sin(angle) * radius,
      4.4 + Math.sin(time * 0.35) * 0.55,
      Math.cos(angle) * radius,
    );
    this.camera.lookAt(0, 12.2, -20);
  }

  private stepSimulation(dt: number) {
    if (this.phase === 'title') {
      this.simTime += dt;
      this.updateTitleCamera(this.simTime);
      this.updateWorldEffects(dt);
      return;
    }

    if (this.phase !== 'playing') return;

    if (this.cutscene) {
      this.simTime += dt;
      this.cutsceneTimer += dt;
      const p = Math.min(1, this.cutsceneTimer / this.cutsceneDuration);
      this.cutscene = { ...this.cutscene, progress: p };
      const ease = 1 - (1 - p) * (1 - p) * (1 - p);
      if (this.cutscene.kind === 'intro') {
        // Dramatic sweeping descent from the Black Sun & Giant Eye to FPS spawn
        this.camera.position.set(
          Math.sin(p * Math.PI) * 5.2,
          THREE.MathUtils.lerp(13.8, this.py + 1.72, ease),
          THREE.MathUtils.lerp(21.5, this.pz, ease),
        );
        const lookY = THREE.MathUtils.lerp(13.5, 2.2, ease);
        this.camera.lookAt(0, lookY, -20);
      } else {
        // Boss reveal orbit framing the towering boss entering the arena
        const tx = this.cutsceneTargetX;
        const tz = this.cutsceneTargetZ;
        const ang = (p - 0.5) * 0.72;
        this.camera.position.set(
          tx + Math.sin(ang) * 11.5,
          THREE.MathUtils.lerp(5.8, 3.6, ease),
          tz + Math.cos(ang) * 11.5,
        );
        this.camera.lookAt(tx, 3.2, tz);
      }
      this.updateWorldEffects(dt);
      if (p >= 1) {
        this.skipCutscene();
      }
      return;
    }

    this.hitFlash = Math.max(0, this.hitFlash - dt * 5.2);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.8);
    this.damageArcAlpha = Math.max(0, this.damageArcAlpha - dt * 1.45);
    this.bellCooldownFlash = Math.max(0, this.bellCooldownFlash - dt * 1.4);
    this.hpGhost = THREE.MathUtils.damp(this.hpGhost, this.hp, 4.5, dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.narratorTimer > 0) {
      this.narratorTimer -= dt;
      if (this.narratorTimer <= 0) this.narratorLine = '';
    }
    if (this.critBannerTimer > 0) {
      this.critBannerTimer -= dt;
      if (this.critBannerTimer <= 0) this.critBanner = '';
    }
    if (this.weakspotBannerTimer > 0) {
      this.weakspotBannerTimer -= dt;
      if (this.weakspotBannerTimer <= 0) this.weakspotBanner = '';
    }

    if (this.lastBreathActive) {
      this.lastBreathTimer -= dt;
      if (this.lastBreathTimer <= 0) {
        this.lastBreathActive = false;
        this.finishRun(false);
        return;
      }
    }

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.updateWorldEffects(dt * 0.2);
      return;
    }

    const enemyDt = this.lastBreathActive ? dt * 0.38 : dt;
    this.simTime += dt;
    this.elapsedTime += dt;

    // `SPOJRZENIE OKA` timer & gentle sweeping target
    this.eyeGazeTimer -= dt;
    if (this.eyeGazeActive) {
      this.eyeGazeX = Math.sin(this.simTime * 0.62) * 11;
      this.eyeGazeZ = Math.cos(this.simTime * 0.43) * 8 + 1.5;
      if (this.eyeGazeTimer <= 0) {
        this.eyeGazeActive = false;
        this.inEyeGaze = false;
        this.eyeGazeTimer = 11.5;
      }
    } else if (this.eyeGazeTimer <= 0) {
      this.eyeGazeActive = true;
      this.eyeGazeTimer = 9.0;
      this.showNarrator('SPOJRZENIE OKA! W kręgu światła: 100% kryta, ale tracisz Poczytalność!', 'danger', 3.4);
    }

    this.updatePlayer(dt);
    this.updatePlayerProjectiles(dt);
    this.updateEnemies(enemyDt);
    this.updateWorldEffects(dt);

    // Update enemy projectiles (with tactical pillar cover & Ropucha parabolic mortars!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= enemyDt;
      if (p.gravity) p.vy -= p.gravity * enemyDt;
      p.x += p.vx * enemyDt;
      p.y += p.vy * enemyDt;
      p.z += p.vz * enemyDt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y += dt * 6;
      const eStepDist = Math.hypot(p.x - p.prevX, p.y - p.prevY, p.z - p.prevZ);
      p.trailAccum += eStepDist;
      if (p.trailAccum >= 0.85) {
        this.spawnProjectileTrail(p.prevX, p.prevY, p.prevZ, p.x, p.y, p.z, p.colorHex, p.isMortar ? 1.35 : 0.72, 0.16);
        p.prevX = p.x;
        p.prevY = p.y;
        p.prevZ = p.z;
        p.trailAccum = 0;
      }
      const epGroundY = sampleArenaGroundHeight(p.x, p.z, this.arena.platforms);
      if (p.isMortar && p.y <= epGroundY + 0.25) {
        this.spawnBlightPool(p.x, p.z);
        this.spawnFloorRing(p.x, p.z, 0x56d86e, 3.6, 0.45);
        this.spawnScorchDecal(p.x, p.z, 1.15);
        this.emitParticles(p.x, epGroundY + 0.4, p.z, 14, 0x56d86e, 6.2);
        if (Math.hypot(p.x - this.px, p.z - this.pz) < 3.0) {
          this.hurtPlayer(p.damage * 0.75, p.sanityDamage, p.x, p.z);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      const distP = Math.hypot(p.x - this.px, p.z - this.pz);
      if (distP < 1.1 && Math.abs(p.y - (this.py + 1.4)) < 1.5) {
        this.hurtPlayer(p.damage, p.sanityDamage, p.x - p.vx * 0.1, p.z - p.vz * 0.1);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      let blocked = false;
      if (p.y < 5.6) {
        for (const col of this.arena.colliders) {
          if (Math.hypot(p.x - col.x, p.z - col.z) < col.radius) {
            const nLen = Math.hypot(p.x - col.x, p.z - col.z) || 1;
            const nx = (p.x - col.x) / nLen;
            const nz = (p.z - col.z) / nLen;
            const hitPx = col.x + nx * (col.radius - 0.1);
            const hitPz = col.z + nz * (col.radius - 0.1);
            this.emitParticles(hitPx, p.y, hitPz, 4, 0xcabca1, 3.2);
            this.spawnWorldImpactMark(hitPx, p.y, hitPz, nx, 0, nz, p.colorHex, 0.85);
            blocked = true;
            break;
          }
        }
      }
      if (blocked || p.life <= 0 || Math.hypot(p.x, p.z) > ARENA_RADIUS + 4) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update expanding shockwave rings
    for (let i = this.floorRings.length - 1; i >= 0; i--) {
      const r = this.floorRings[i];
      r.age += dt;
      const t = Math.min(1, r.age / r.duration);
      r.mesh.scale.setScalar(1 + t * r.maxRadius);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (t >= 1) {
        this.scene.remove(r.mesh);
        this.floorRings.splice(i, 1);
      }
    }

    // Update floating damage popups
    for (let i = this.damagePopups.length - 1; i >= 0; i--) {
      const dp = this.damagePopups[i];
      dp.life -= dt;
      dp.y += dp.vy * dt;
      dp.vy *= 0.94;
      if (dp.life <= 0) this.damagePopups.splice(i, 1);
    }

    // Update Herold blight pools (drains player HP & Sanity)
    for (let i = this.blightPools.length - 1; i >= 0; i--) {
      const bp = this.blightPools[i];
      bp.life -= dt;
      bp.tickTimer -= dt;
      const ratio = Math.max(0, bp.life / bp.maxLife);
      bp.mesh.children.forEach((child) => {
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = ratio * 0.55;
      });
      if (bp.tickTimer <= 0) {
        bp.tickTimer = 0.65;
        const bpGround = sampleArenaGroundHeight(bp.x, bp.z, this.arena.platforms);
        if (Math.hypot(this.px - bp.x, this.pz - bp.z) <= 3.1 && Math.abs(this.py - bpGround) < 0.85) {
          this.hurtPlayer(7, 4, bp.x, bp.z);
        }
      }
      if (bp.life <= 0) {
        this.scene.remove(bp.mesh);
        this.blightPools.splice(i, 1);
      }
    }

    // Dynamic `DESZCZ POPIOŁU` hazard event on Stages 2+
    if (this.stage >= 2) {
      this.ashRainTimer -= dt;
      if (this.ashRainActiveTimer > 0) this.ashRainActiveTimer -= dt;
      if (this.ashRainTimer <= 0) {
        this.ashRainTimer = Math.max(9.0, 15.5 - this.stage * 1.1);
        this.ashRainActiveTimer = 2.6;
        const count = this.stage >= 4 ? 4 : 3;
        for (let k = 0; k < count; k++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.random() * (ARENA_RADIUS - 6);
          const hx = k === 0 ? this.px + (Math.random() - 0.5) * 3 : Math.cos(ang) * dist;
          const hz = k === 0 ? this.pz + (Math.random() - 0.5) * 3 : Math.sin(ang) * dist;
          this.spawnAshHazard(hx, hz);
        }
        this.showNarrator('DESZCZ POPIOŁU! Unikaj płonących kręgów!', 'danger', 2.4);
      }
    }
    for (let i = this.ashHazards.length - 1; i >= 0; i--) {
      const hz = this.ashHazards[i];
      hz.timer -= dt;
      const t = 1 - Math.max(0, hz.timer / hz.duration);
      const inner = hz.mesh.children[1] as THREE.Mesh;
      if (inner) inner.scale.setScalar(1 + t * 26);
      if (hz.timer <= 0) {
        const hzGround = sampleArenaGroundHeight(hz.x, hz.z, this.arena.platforms);
        this.emitParticles(hz.x, hzGround + 0.8, hz.z, 20, 0xff7034, 9.2);
        this.spawnFloorRing(hz.x, hz.z, 0xff7034, 3.8, 0.42);
        this.trauma = Math.min(1, this.trauma + 0.25);
        if (Math.hypot(this.px - hz.x, this.pz - hz.z) <= 2.9 && Math.abs(this.py - hzGround) < 1.6) {
          this.hurtPlayer(16 * DIFFICULTIES[this.difficulty].dmgMult, 4, hz.x, hz.z);
        }
        for (const e of this.enemies) {
          if (e.state !== 'dying' && Math.hypot(e.x - hz.x, e.z - hz.z) <= 3.1) {
            this.damageEnemy(e, 34, false, false, 0, 0, 'burn');
          }
        }
        this.scene.remove(hz.mesh);
        this.ashHazards.splice(i, 1);
      }
    }

    // Update Gwiazda ALT Gravity Vortexes (pulls enemies in, then detonates!)
    for (let i = this.vortexes.length - 1; i >= 0; i--) {
      const v = this.vortexes[i];
      v.life -= dt;
      v.tickTimer -= dt;
      v.mat.uniforms.uTime.value = this.simTime;
      v.mat.uniforms.uIntensity.value = Math.min(1, v.life / 0.45);
      v.group.rotation.y += dt * 3.8;
      v.core.scale.setScalar(0.85 + Math.sin(this.simTime * 16) * 0.22);
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        const dx = v.x - e.x;
        const dz = v.z - e.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d < 9.5) {
          const pull = (e.kind === 'przeor' || e.kind === 'miniboss' ? 2.5 : 14) * dt;
          e.x += (dx / d) * pull;
          e.z += (dz / d) * pull;
        }
      }
      if (v.tickTimer <= 0) {
        v.tickTimer = 0.28;
        this.emitParticles(v.x, v.y, v.z, 5, 0xc285ff, 4.5);
        for (const e of this.enemies) {
          if (e.state !== 'dying' && Math.hypot(e.x - v.x, e.z - v.z) < 6.0) {
            this.damageEnemy(e, v.damage * 0.35, false, false, 0, 0, 'mark');
          }
        }
      }
      if (v.life <= 0) {
        this.triggerAoE(v.x, v.z, 6.8, v.damage * 1.4, 0xcca0ff, 'mark');
        this.spawnScorchDecal(v.x, v.z, 1.8);
        this.scene.remove(v.group);
        this.vortexes.splice(i, 1);
      }
    }

    // Update Kat Popiołów expanding horizontal jumpable Ember Waves
    for (let i = this.emberWaves.length - 1; i >= 0; i--) {
      const w = this.emberWaves[i];
      w.radius += w.speed * dt;
      w.mesh.scale.setScalar(w.radius);
      const t = w.radius / w.maxRadius;
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.9);
      if (!w.hitPlayer && Math.abs(this.py - sampleArenaGroundHeight(w.x, w.z, this.arena.platforms)) < 1.15) {
        const dp = Math.hypot(this.px - w.x, this.pz - w.z);
        if (Math.abs(dp - w.radius) < 1.05) {
          w.hitPlayer = true;
          this.hurtPlayer(w.damage, 4, w.x, w.z);
        }
      }
      if (w.radius >= w.maxRadius) {
        this.scene.remove(w.mesh);
        this.emberWaves.splice(i, 1);
      }
    }

    // Fade scorch decals
    for (let i = this.scorchDecals.length - 1; i >= 0; i--) {
      const sc = this.scorchDecals[i];
      sc.life -= dt;
      (sc.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (sc.life / sc.maxLife) * 0.65);
      if (sc.life <= 0) {
        this.scene.remove(sc.mesh);
        this.scorchDecals.splice(i, 1);
      }
    }

    // Fade Lanca hitscan beams
    for (let i = this.lanceBeams.length - 1; i >= 0; i--) {
      const lb = this.lanceBeams[i];
      lb.life -= dt;
      (lb.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, lb.life / 0.16);
      if (lb.life <= 0) {
        lb.mesh.geometry.dispose();
        (lb.mesh.material as THREE.Material).dispose();
        this.scene.remove(lb.mesh);
        this.lanceBeams.splice(i, 1);
      }
    }

    // Fade Berło chain-lightning arcs
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life -= dt;
      if (arc.life <= 0) {
        arc.group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
            ((obj as THREE.Mesh).material as THREE.Material).dispose();
          }
        });
        this.scene.remove(arc.group);
        this.lightningArcs.splice(i, 1);
      }
    }

    // Animate 3D hit impact burst rings
    for (let i = this.hitImpactRings.length - 1; i >= 0; i--) {
      const ir = this.hitImpactRings[i];
      ir.age += dt;
      const t = Math.min(1, ir.age / ir.duration);
      ir.mesh.scale.setScalar(1 + t * ir.maxScale);
      (ir.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      if (t >= 1) {
        ir.mesh.geometry.dispose();
        (ir.mesh.material as THREE.Material).dispose();
        this.scene.remove(ir.mesh);
        this.hitImpactRings.splice(i, 1);
      }
    }

    // Update 3D airborne dark blood droplets (gravity + floor splatter decal)
    for (let i = this.bloodDroplets.length - 1; i >= 0; i--) {
      const bd = this.bloodDroplets[i];
      bd.life -= dt;
      bd.vy -= 20.5 * dt;
      bd.x += bd.vx * dt;
      bd.y += bd.vy * dt;
      bd.z += bd.vz * dt;
      bd.mesh.position.set(bd.x, bd.y, bd.z);
      bd.mesh.lookAt(bd.x + bd.vx, bd.y + bd.vy, bd.z + bd.vz);
      if (bd.y <= sampleArenaGroundHeight(bd.x, bd.z, this.arena.platforms) + 0.06) {
        if (bd.canSplat && Math.hypot(bd.x, bd.z) < ARENA_RADIUS + 1.5) {
          this.spawnFloorBloodSplat(bd.x, bd.z, bd.splatScale);
        }
        this.scene.remove(bd.mesh);
        this.bloodDroplets.splice(i, 1);
      } else if (bd.life <= 0) {
        this.scene.remove(bd.mesh);
        this.bloodDroplets.splice(i, 1);
      }
    }

    // Fade 3D floor blood splatters smoothly
    for (let i = this.bloodSplats.length - 1; i >= 0; i--) {
      const bs = this.bloodSplats[i];
      bs.life -= dt;
      const ratio = Math.min(1, bs.life / 3.0);
      (bs.mesh.material as THREE.MeshBasicMaterial).opacity = 0.88 * ratio;
      if (bs.life <= 0) {
        bs.mesh.geometry.dispose();
        (bs.mesh.material as THREE.Material).dispose();
        this.scene.remove(bs.mesh);
        this.bloodSplats.splice(i, 1);
      }
    }

    // Update 3D physics armor/bone/obsidian shards (gravity, spin, floor bounce & settle)
    for (let i = this.armorShards.length - 1; i >= 0; i--) {
      const sh = this.armorShards[i];
      sh.life -= dt;
      sh.vy -= 21.0 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.z += sh.vz * dt;
      const shGroundY = sampleArenaGroundHeight(sh.x, sh.z, this.arena.platforms);
      if (sh.y <= shGroundY + 0.08) {
        sh.y = shGroundY + 0.08;
        if (Math.abs(sh.vy) > 1.8 && sh.bounces < 2) {
          sh.vy = -sh.vy * 0.42;
          sh.vx *= 0.68;
          sh.vz *= 0.68;
          sh.bounces += 1;
        } else {
          sh.vy = 0;
          sh.vx *= 0.82;
          sh.vz *= 0.82;
          sh.rx *= 0.78;
          sh.ry *= 0.78;
          sh.rz *= 0.78;
        }
      }
      sh.mesh.position.set(sh.x, sh.y, sh.z);
      sh.mesh.rotation.x += sh.rx * dt;
      sh.mesh.rotation.y += sh.ry * dt;
      sh.mesh.rotation.z += sh.rz * dt;
      if (sh.life < 0.7) {
        const shrink = Math.max(0.01, sh.life / 0.7) * sh.baseScale;
        sh.mesh.scale.set(shrink * 1.42, shrink * 0.44, shrink * 0.9);
      }
      if (sh.life <= 0) {
        this.scene.remove(sh.mesh);
        this.armorShards.splice(i, 1);
      }
    }

    // Fade 3D projectile motion trail segments
    for (let i = this.projTrails.length - 1; i >= 0; i--) {
      const tr = this.projTrails[i];
      tr.life -= dt;
      const ratio = Math.max(0, tr.life / tr.maxLife);
      (tr.mesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.72;
      if (tr.life <= 0) {
        (tr.mesh.material as THREE.Material).dispose();
        this.scene.remove(tr.mesh);
        this.projTrails.splice(i, 1);
      }
    }

    // Fade 3D world impact craters & embedded crossbow bolts
    for (let i = this.impactMarks.length - 1; i >= 0; i--) {
      const im = this.impactMarks[i];
      im.life -= dt;
      if (!im.isGroup) {
        const m = (im.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
        m.opacity = Math.min(1, im.life / 2.2) * 0.88;
      } else if (im.life < 1.2) {
        im.mesh.scale.setScalar(Math.max(0.01, im.life / 1.2));
      }
      if (im.life <= 0) {
        im.mesh.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
            ((obj as THREE.Mesh).material as THREE.Material).dispose();
          }
        });
        this.scene.remove(im.mesh);
        this.impactMarks.splice(i, 1);
      }
    }

    // Animate Arena Shrines
    for (const sh of this.shrines) {
      if (sh.used) continue;
      sh.orb.rotation.y += dt * 1.8;
      sh.orb.position.y = 2.08 + Math.sin(this.simTime * 2.8 + sh.id) * 0.14;
      sh.ring.scale.setScalar(1 + Math.sin(this.simTime * 3.5 + sh.id) * 0.06);
    }

    // Update magnetized pickups (gently pull toward player within 7.0m!)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.life -= dt;
      k.mesh.rotation.y += dt * 2.4;
      const dx = this.px - k.x;
      const dz = this.pz - k.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < 7.0) {
        const pullSpeed = 9.5 * (1 - dist / 8.0);
        k.x += (dx / dist) * pullSpeed * dt;
        k.z += (dz / dist) * pullSpeed * dt;
        k.mesh.position.x = k.x;
        k.mesh.position.z = k.z;
      }
      const kGroundY = sampleArenaGroundHeight(k.x, k.z, this.arena.platforms);
      k.mesh.position.y = kGroundY + Math.sin(this.simTime * 3.2 + k.phase) * 0.16;
      if (dist < 2.2) {
        if (k.kind === 'hp') this.hp = Math.min(this.maxHp, this.hp + 22);
        if (k.kind === 'light') this.light = Math.min(100, this.light + 30);
        if (k.kind === 'sanity') this.sanity = Math.min(this.maxSanity, this.sanity + 26);
        this.audio.playPickup();
        this.scene.remove(k.mesh);
        this.pickups.splice(i, 1);
        continue;
      }
      if (k.life <= 0) {
        this.scene.remove(k.mesh);
        this.pickups.splice(i, 1);
      }
    }

    // Break supply urns on touch
    for (const urn of this.supplyUrns) {
      if (urn.smashed) continue;
      if (Math.hypot(this.px - urn.x, this.pz - urn.z) < 1.8 && Math.abs(this.py - urn.y) < 1.8) {
        this.smashSupplyUrn(urn);
      }
    }

    // Tick Consecration Zones
    for (let i = this.consecrationZones.length - 1; i >= 0; i--) {
      const cz = this.consecrationZones[i];
      cz.life -= dt;
      cz.ring.rotation.z += dt * 1.1;
      if (cz.life <= 0) {
        this.disposeObject3D(cz.group);
        this.consecrationZones.splice(i, 1);
      }
    }

    // Tick Relic Chests
    for (let i = this.relicChests.length - 1; i >= 0; i--) {
      const ch = this.relicChests[i];
      if (ch.opened) {
        this.relicChests.splice(i, 1);
        continue;
      }
      ch.life -= dt;
      ch.crystal.rotation.y += dt * 2.2;
      ch.crystal.position.y = 1.2 + Math.sin(this.simTime * 3.1 + ch.id) * 0.12;
      if (ch.life <= 0) {
        this.disposeObject3D(ch.group);
        this.relicChests.splice(i, 1);
      }
    }

    // Tick Void Rifts (erupt into 2 enemies + pickup + XP ring)
    for (let i = this.voidRifts.length - 1; i >= 0; i--) {
      const vr = this.voidRifts[i];
      vr.timer -= dt;
      vr.core.rotation.y += dt * 4.5;
      vr.core.scale.setScalar(0.85 + Math.sin(this.simTime * 15) * 0.25);
      if (vr.timer <= 0) {
        this.spawnFloorRing(vr.x, vr.z, 0x9c5ce6, 6.4, 0.52);
        this.emitParticles(vr.x, vr.y + 1.4, vr.z, 22, 0x9c5ce6, 7.6);
        this.spawnEnemy(pickWaveEnemyKind(this.stage), vr.x - 1.5, vr.z);
        this.spawnEnemy(pickWaveEnemyKind(this.stage), vr.x + 1.5, vr.z);
        const pMesh = buildPickupMesh('light');
        pMesh.position.set(vr.x, vr.y, vr.z);
        this.scene.add(pMesh);
        this.pickups.push({ mesh: pMesh, kind: 'light', x: vr.x, z: vr.z, life: 16, phase: Math.random() * 6 });
        this.disposeObject3D(vr.group);
        this.voidRifts.splice(i, 1);
      }
    }

    // Dynamic Map Random Events (Consecration zones, Relic chests, Void rifts, Storms)
    this.mapEventTimer -= dt;
    if (this.mapEventTimer <= 0) {
      const fastFactor = this.stageAnomaly.id === 'burza_pustki' || this.stageAnomaly.id === 'laska_popiolu' ? 0.72 : 1;
      this.mapEventTimer = (11 + Math.random() * 4.5) * fastFactor;
      this.spawnMapRandomEvent();
    }

    if (this.eyeActive) {
      this.eyeTimeLeft -= dt;
      if (this.eyeTimeLeft <= 0) {
        this.eyeActive = false;
        this.inEyeBeam = false;
      }
    }
    if (this.transmuteActive) {
      this.transmuteTimeLeft -= dt;
      if (this.transmuteTimeLeft <= 0) {
        this.transmuteActive = false;
        this.showNarrator('Apoteoza przygasa.', 'normal', 2.0);
      }
    } else {
      const tr = chargeTransmutation(this.transmute, dt, this.inEyeBeam, this.perks);
      this.transmute = tr.transmute;
      if (tr.triggered) {
        this.transmuteActive = true;
        this.transmuteTimeLeft = 9.0;
        this.shield = Math.min(80, this.shield + 25);
        this.audio.playBellToll();
        this.showNarrator('TRANSMUTACJA! Broń płonie mocą pustki (+55% dmg)!', 'virtue', 3.4);
      }
    }

    // Spawner & Stage progression (scales aggressively with Difficulty & Stage)
    const cfg = getStageConfig(this.stage, this.wave);
    const diff = DIFFICULTIES[this.difficulty];
    this.spawnTimer -= enemyDt;
    const pact = PACT_MAP[this.activePactId];
    const aliveEnemies = this.enemies.filter((e) => e.state !== 'dying').length;
    const budgetCap = Math.min(MAX_NORMAL_ENEMIES, Math.round((cfg.enemyBudget * pact.enemyBudgetMult) / diff.aggressionMult));
    if (this.spawnTimer <= 0 && aliveEnemies < budgetCap) {
      this.spawnTimer = Math.max(0.85, (2.85 - this.stage * 0.28) * diff.spawnMult);
      const ang = Math.random() * Math.PI * 2;
      const sx = Math.cos(ang) * (ARENA_RADIUS - 5);
      const sz = Math.sin(ang) * (ARENA_RADIUS - 5);
      const kind = pickWaveEnemyKind(this.stage);
      this.spawnEnemy(kind, sx, sz);
    }

    if (this.eventMode !== 'boss' && this.eventMode !== 'miniboss') {
      this.eventTimeLeft = Math.max(0, this.eventTimeLeft - dt);
      const sealsAlive = this.seals.filter((s) => s.alive).length;
      const cleared =
        this.kills >= this.targetKills ||
        (this.eventMode === 'seal' && sealsAlive === 0) ||
        this.eventTimeLeft <= 0;

      if (cleared && this.stage < TOTAL_STAGES) {
        document.exitPointerLock?.();
        this.keys.clear();
        this.mouseFireHeld = false;
        this.perkChoices = pickPerkChoices(this.perks.map((p) => p.id), Math.random, 3);
        this.setPhase('perk-select');
      }
    }
  }

  private pushHudSnapshot(force = false) {
    if (!force && this.hudTimer < 0.085) return;
    this.hudTimer = 0;

    const boss = this.enemies.find((e) => (e.kind === 'przeor' || e.kind === 'miniboss') && e.state !== 'dying');
    const radarEntities: RadarEntity[] = [];
    for (const c of this.arena.colliders) radarEntities.push({ x: c.x, z: c.z, kind: 'pillar' });
    for (const s of this.seals) if (s.alive) radarEntities.push({ x: s.x, z: s.z, kind: 'seal' });
    for (const e of this.enemies) {
      if (e.state !== 'dying') {
        radarEntities.push({ x: e.x, z: e.z, kind: e.kind === 'przeor' || e.kind === 'miniboss' ? 'boss' : 'enemy' });
      }
    }
    for (const k of this.pickups) radarEntities.push({ x: k.x, z: k.z, kind: 'pickup' });
    for (const hz of this.ashHazards) radarEntities.push({ x: hz.x, z: hz.z, kind: 'hazard' });
    for (const jp of this.arena.jumpPads) radarEntities.push({ x: jp.x, z: jp.z, kind: 'jumppad' });
    for (const ch of this.relicChests) if (!ch.opened) radarEntities.push({ x: ch.x, z: ch.z, kind: 'chest' });
    for (const cz of this.consecrationZones) radarEntities.push({ x: cz.x, z: cz.z, kind: 'consecration' });
    for (const vr of this.voidRifts) radarEntities.push({ x: vr.x, z: vr.z, kind: 'rift' });
    if (this.eyeActive) radarEntities.push({ x: 0, z: 0, kind: 'eye' });

    const ENEMY_LABEL: Record<EnemyKind, string> = {
      kultysta: 'Kultysta',
      akolita: 'Akolita',
      rzeznik: 'Rzeźnik',
      upior: 'Upiór',
      herold: 'Herold',
      straznik: 'Strażnik',
      dzwonnik: 'Dzwonnik',
      pijawka: 'Pijawka',
      ropucha: 'Ropucha Miazmatu',
      cherub: 'Upadły Cherub',
      zjawa: 'Widmowy Skrytobójca',
      monolit: 'Ożywiony Relikwiarz',
      kat: 'Kat Popiołów',
      stonoga: 'Stonoga Otchłani',
      gigant: 'Gigant Popiołów',
      miniboss: 'Rzeźnik-Inkwizytor',
      przeor: 'Przeor Zgnilizny',
    };

    // Project visible enemy health bars into viewport %
    const worldBars: WorldEnemyBar[] = [];
    if (this.phase === 'playing') {
      for (const e of this.enemies) {
        if (e.state === 'dying' || e.kind === 'przeor' || e.kind === 'miniboss') continue;
        _v1.set(e.x, e.y + e.height + 0.58, e.z);
        _v1.project(this.camera);
        if (_v1.z < -1 || _v1.z > 1) continue;
        const sx = (_v1.x * 0.5 + 0.5) * 100;
        const sy = (-_v1.y * 0.5 + 0.5) * 100;
        if (sx < 4 || sx > 96 || sy < 8 || sy > 88) continue;
        const statuses: StatusType[] = [];
        if (e.statuses.mark > 0) statuses.push('mark');
        if (e.statuses.burn > 0) statuses.push('burn');
        if (e.statuses.bleed > 0) statuses.push('bleed');
        if (e.statuses.stagger > 0) statuses.push('stagger');
        const label = e.prefix.id !== 'none' ? `${e.prefix.label} ${ENEMY_LABEL[e.kind]}` : ENEMY_LABEL[e.kind];
        worldBars.push({
          id: e.id,
          x: sx,
          y: sy,
          hpPct: Math.max(0, Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100)),
          name: label,
          isBoss: false,
          statuses,
          telegraphing: e.state === 'windup',
          shielded: e.kind === 'straznik' && !e.shieldBroken && e.statuses.stagger <= 0,
          buffed: e.buffed,
          prefixAccent: e.prefix.id !== 'none' ? e.prefix.accent : undefined,
        });
      }
    }

    // Project floating damage numbers
    const damageNumbers: FloatingDamageNumber[] = [];
    if (this.phase === 'playing') {
      for (const dp of this.damagePopups) {
        _v1.set(dp.x, dp.y, dp.z);
        _v1.project(this.camera);
        if (_v1.z < -1 || _v1.z > 1) continue;
        const sx = (_v1.x * 0.5 + 0.5) * 100;
        const sy = (-_v1.y * 0.5 + 0.5) * 100;
        if (sx < 4 || sx > 96 || sy < 6 || sy > 92) continue;
        damageNumbers.push({
          id: dp.id,
          x: sx,
          y: sy,
          text: dp.text,
          color: dp.color,
          isCrit: dp.crit,
          opacity: Math.min(1, (dp.life / dp.maxLife) * 1.4),
          scale: dp.crit ? 1.2 : 1.0,
        });
      }
    }

    const toCenterX = -this.px;
    const toCenterZ = -this.pz;
    const eyeDirAngle = Math.atan2(-toCenterX, -toCenterZ) - this.yaw;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      victory: this.victory,
      difficulty: this.difficulty,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      hpGhost: Math.round(this.hpGhost),
      shield: Math.round(this.shield),
      sanity: Math.round(this.sanity),
      maxSanity: this.maxSanity,
      light: Math.round(this.light),
      bell: Math.round(this.bell),
      bellType: this.bellType,
      transmute: Math.round(this.transmute),
      transmuteActive: this.transmuteActive,
      transmuteTimeLeft: this.transmuteTimeLeft,
      ult: Math.round(this.ult),
      dodgeCooldown: this.dodgeCooldown,
      dodgeMaxCooldown: this.dodgeMaxCooldown,
      altCooldown: this.altCooldown,
      altMaxCooldown: WEAPONS[this.activeWeapon].altCooldown,
      specialCooldown: this.specialCooldown,
      specialMaxCooldown: WEAPONS[this.activeWeapon].specialCooldown,
      riposteActive: this.riposteTimer > 0,
      riposteTimer: this.riposteTimer,
      activePact: PACT_MAP[this.activePactId],
      pendingPactId: this.pendingPactId,
      evoSlotsUsed: { ...this.evoSlotsUsed },
      powerLevel: this.powerLevel,
      powerXp: this.powerXp,
      powerXpNext: powerXpRequired(this.powerLevel),
      activeWeapon: this.activeWeapon,
      evolvedWeapons: Array.from(this.evolvedWeapons),
      selectedClass: this.selectedClass,
      stage: this.stage,
      totalStages: TOTAL_STAGES,
      wave: this.wave,
      eventMode: this.eventMode,
      eventTimeLeft: Math.ceil(this.eventTimeLeft),
      sealsRemaining: this.seals.filter((s) => s.alive).length,
      sealsTotal: this.sealsTotal,
      kills: this.kills,
      targetKills: this.targetKills,
      score: this.score,
      bestScore: this.bestScore,
      combo: this.combo,
      comboTimer: this.comboTimer,
      elapsedTime: this.elapsedTime,
      critChance: Math.round(
        computeCritChance(
          CLASSES[this.selectedClass].baseCrit + (this.meta.upgrades?.crit || 0) * 0.03,
          this.light / 100,
          this.perks,
          this.resolve,
          this.transmuteActive,
          this.inEyeGaze,
        ) * 100,
      ),
      resolve: this.resolve,
      perks: this.perks,
      perkChoices: this.perkChoices,
      resonances: getActiveResonances(this.perks),
      rerollsLeft: this.rerollsLeft,
      lastBreathReady: this.lastBreathReady,
      lastBreathActive: this.lastBreathActive,
      lastBreathTimer: this.lastBreathTimer,
      bossActive: !!boss,
      bossName: boss?.kind === 'miniboss' ? 'Rzeźnik-Inkwizytor' : 'Przeor Zgnilizny',
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPhase: boss ? boss.bossPhase : 1,
      eyeActive: this.eyeActive,
      eyeTimeLeft: Math.ceil(this.eyeTimeLeft),
      inEyeBeam: this.inEyeBeam,
      eyeGazeActive: this.eyeGazeActive,
      inEyeGaze: this.inEyeGaze,
      eyeDirAngle,
      ashRainActive: this.ashRainActiveTimer > 0 || this.ashHazards.length > 0,
      narratorLine: this.narratorLine,
      narratorTone: this.narratorTone,
      pointerLocked: this.pointerLocked,
      muted: this.audio.isMuted(),
      reduceFlash: this.settings.reduceFlash,
      hitFlash: this.hitFlash,
      damageFlash: this.damageFlash,
      damageArcAngle: this.damageArcAngle,
      damageArcAlpha: this.damageArcAlpha,
      bellFlash: this.bellCooldownFlash,
      lowHpVignette: this.hp / Math.max(1, this.maxHp) < 0.35 ? 1 - this.hp / (this.maxHp * 0.35) : 0,
      madnessIntensity: Math.max(0, 1 - this.sanity / Math.max(1, this.maxSanity)),
      critBanner: this.critBanner,
      weakspotBanner: this.weakspotBanner,
      shrinePrompt: this.phase === 'playing' && !this.cutscene ? this.getNearbyShrinePrompt() : null,
      bloodlustActive: this.combo >= 5,
      radarPlayerYaw: this.yaw,
      radarPlayerX: this.px,
      radarPlayerZ: this.pz,
      radarEntities,
      worldBars,
      damageNumbers,
      cutscene: this.cutscene,
      comboLabel: getComboLabel(this.combo),
      altChargeRatio:
        this.powerLevel < 2
          ? 0
          : Math.max(0, Math.min(1, 1 - this.altCooldown / Math.max(0.01, WEAPONS[this.activeWeapon].altCooldown))),
      weaponHeat: this.weaponHeat,
      stageAnomaly: this.stageAnomaly,
      inConsecration: this.inConsecration,
      meta: this.meta,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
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

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.hudTimer += dt;
    this.pushHudSnapshot(false);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onWindowResize);
    window.visualViewport?.removeEventListener('resize', this.onWindowResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.onTouchEnd);
    this.renderer.domElement.removeEventListener('touchcancel', this.onTouchEnd);
    window.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.clearDynamicEntities();
    this.arena.dispose();
    this.textures.dispose();
    this.particleGeo.dispose();
    (this.particlePoints.material as THREE.Material).dispose();
    this.ashGeo.dispose();
    (this.ashPoints.material as THREE.Material).dispose();
    this.sharedProjGeo.dispose();
    this.sharedProjMat.dispose();
    this.sharedBloodGeo.dispose();
    this.sharedBloodMat.dispose();
    this.sharedShardGeo.dispose();
    this.sharedShardIronMat.dispose();
    this.sharedShardBoneMat.dispose();
    this.sharedShardObsidianMat.dispose();
    this.sharedTrailGeo.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

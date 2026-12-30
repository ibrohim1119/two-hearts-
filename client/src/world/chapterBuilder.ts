import * as THREE from 'three';
import { CHAPTERS, COLLECTIBLES, HOUSE_CATALOG } from '@shared/chapters';
import { ChapterId, HouseDecorItem, PuzzleState, Vec3 } from '@shared/types';
import { TextureBundle } from '../engine/textures';
import {
  AuroraHandle,
  createAuroraRibbons,
  createCollectibleMesh,
  createCozyCottage,
  createLanternPost,
  createPortalArch,
  createSkyDome,
  createSnowmanMesh,
  createSnowPineTree,
  createStarfield,
} from './skyAndProps';

export interface PlatformBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  isIce?: boolean;
}

export interface WorldInteractable {
  id: string;
  type: 'plate' | 'switch' | 'snowman' | 'heartlight' | 'portal' | 'boat';
  position: THREE.Vector3;
  radius: number;
  label: string;
  onSync?: (puzzle: PuzzleState) => void;
}

export interface BuiltChapter {
  chapterId: ChapterId;
  group: THREE.Group;
  aurora: AuroraHandle;
  platforms: PlatformBox[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  collectibleMeshes: Map<string, THREE.Group>;
  interactables: WorldInteractable[];
  iceBlocks: Map<string, THREE.Mesh>;
  boatMesh?: THREE.Group;
  heartlightCrystal?: THREE.Mesh;
  fireplaceLight?: THREE.PointLight;
  decorGroup?: THREE.Group;
  syncPuzzle: (puzzle: PuzzleState) => void;
  syncCollectibles: (found: string[]) => void;
  syncHouseDecor: (items: HouseDecorItem[]) => void;
  update: (elapsed: number, dt: number) => void;
}

function makeMountainsRing(count: number, radius: number, color: number, snowColor: number): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
  const capMat = new THREE.MeshStandardMaterial({ color: snowColor, roughness: 0.78 });
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const h = 16 + Math.random() * 18;
    const r = 10 + Math.random() * 8;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    peak.position.set(Math.cos(a) * radius, h * 0.42 - 2, Math.sin(a) * radius);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.36, 7), capMat);
    cap.position.set(peak.position.x, h * 0.75 - 2, peak.position.z);
    g.add(peak, cap);
  }
  return g;
}

function makeDecorMesh(itemId: string): THREE.Group {
  const def = HOUSE_CATALOG.find((i) => i.id === itemId);
  const g = new THREE.Group();
  if (itemId === 'decor_plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.38, 10), new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.85 }));
    pot.position.y = 0.19;
    const tree = createSnowPineTree(0.32, 0x3b7d5e);
    tree.position.y = 0.3;
    g.add(pot, tree);
  } else if (itemId === 'decor_lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0x6b4226 }));
    base.position.y = 0.16;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd27d, emissive: 0xffa838, emissiveIntensity: 1.4 })
    );
    orb.position.y = 0.56;
    const l = new THREE.PointLight(0xffb85c, 2.2, 6);
    l.position.y = 0.6;
    g.add(base, orb, l);
  } else if (itemId === 'decor_heart_pillow') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xf07ba5, roughness: 0.85 });
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat);
    l.position.set(-0.12, 0.22, 0);
    const r = l.clone();
    r.position.x = 0.12;
    g.add(l, r);
  } else if (itemId === 'decor_crystal_jar') {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.44, 12),
      new THREE.MeshStandardMaterial({ color: 0x8ef2ff, emissive: 0x4cc9f0, emissiveIntensity: 1.0, transparent: true, opacity: 0.82 })
    );
    jar.position.y = 0.22;
    g.add(jar);
  } else if (itemId === 'decor_musicbox') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.34), new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.65 }));
    box.position.y = 0.14;
    const gold = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf4c95d, metalness: 0.8, roughness: 0.2 }));
    gold.position.y = 0.34;
    g.add(box, gold);
  } else if (itemId === 'decor_mini_snowman') {
    const sm = createSnowmanMesh();
    sm.setStage(3);
    sm.root.scale.setScalar(0.32);
    g.add(sm.root);
  } else {
    const fallback = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshStandardMaterial({ color: def?.color || '#ffffff' }));
    fallback.position.y = 0.25;
    g.add(fallback);
  }
  return g;
}

export function buildChapterWorld(chapterId: ChapterId, textures: TextureBundle, envDetail = 0.85): BuiltChapter {
  const meta = CHAPTERS[chapterId];
  const group = new THREE.Group();
  const platforms: PlatformBox[] = [];
  const collectibleMeshes = new Map<string, THREE.Group>();
  const interactables: WorldInteractable[] = [];
  const iceBlocks = new Map<string, THREE.Mesh>();
  const updaters: Array<(elapsed: number, dt: number) => void> = [];

  // Sky & stars & aurora
  group.add(createSkyDome(meta.skyTop, meta.skyBottom));
  if (chapterId !== 0) {
    group.add(createStarfield(Math.floor(380 * envDetail)));
  }
  const aurora = createAuroraRibbons(meta.auroraStrength);
  group.add(aurora.group);

  let boatMesh: THREE.Group | undefined;
  let heartlightCrystal: THREE.Mesh | undefined;
  let fireplaceLight: THREE.PointLight | undefined;
  let decorGroup: THREE.Group | undefined;
  let bounds = { minX: -24, maxX: 24, minZ: -24, maxZ: 24 };

  const snowGroundMat = new THREE.MeshStandardMaterial({
    map: textures.snowMap,
    bumpMap: textures.snowBump,
    bumpScale: 0.06,
    roughness: 0.86,
    metalness: 0.02,
  });
  const iceMat = new THREE.MeshStandardMaterial({
    map: textures.iceMap,
    color: 0xb8eeff,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.82,
  });

  // =========================================================================
  // CHAPTER 0: SHARED COZY CABIN
  // =========================================================================
  if (chapterId === 0) {
    bounds = { minX: -5.2, maxX: 5.2, minZ: -4.2, maxZ: 4.4 };
    const floor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 10.5), new THREE.MeshStandardMaterial({ map: textures.woodMap, roughness: 0.72 }));
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    group.add(floor);
    platforms.push({ minX: -6, maxX: 6, minZ: -5.2, maxZ: 5.2, topY: 0 });

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 0.04, 28),
      new THREE.MeshStandardMaterial({ color: 0xb34c69, roughness: 0.96 })
    );
    rug.position.set(0, 0.02, 0.4);
    rug.receiveShadow = true;
    group.add(rug);

    // Walls
    const wallMat = new THREE.MeshStandardMaterial({ map: textures.woodDarkMap, roughness: 0.84 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 0.35), wallMat);
    backWall.position.set(0, 2.6, -5.0);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 10.5), wallMat);
    leftWall.position.set(-5.9, 2.6, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = 5.9;
    group.add(backWall, leftWall, rightWall);

    // Cozy snowy window on back wall
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 0.25), new THREE.MeshStandardMaterial({ color: 0x3a2417 }));
    winFrame.position.set(-3.1, 2.5, -4.82);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x2f4b7c }));
    winPane.position.set(-3.1, 2.5, -4.68);
    group.add(winFrame, winPane);

    // Crackling Stone Fireplace
    const fpBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 1.1), new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.92 }));
    fpBase.position.set(0, 1.9, -4.45);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.9), new THREE.MeshStandardMaterial({ color: 0x1a1414 }));
    hearth.position.set(0, 0.7, -4.2);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.9, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8c2b })
    );
    flame.position.set(0, 0.6, -4.1);
    fireplaceLight = new THREE.PointLight(0xffa042, 9.0, 16, 1.4);
    fireplaceLight.position.set(0, 1.4, -3.5);
    group.add(fpBase, hearth, flame, fireplaceLight);

    updaters.push((elapsed) => {
      flame.scale.y = 0.85 + Math.sin(elapsed * 12) * 0.2;
      if (fireplaceLight) fireplaceLight.intensity = 8.4 + Math.sin(elapsed * 9.5) * 1.1;
    });

    // Two cozy little beds (blue & pink quilts)
    const makeBed = (x: number, quiltHex: number) => {
      const bed = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.36, 2.2), new THREE.MeshStandardMaterial({ map: textures.woodMap }));
      frame.position.y = 0.18;
      const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 1.72), new THREE.MeshStandardMaterial({ color: quiltHex, roughness: 0.9 }));
      quilt.position.set(0, 0.42, 0.2);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.5), new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.92 }));
      pillow.position.set(0, 0.46, -0.78);
      bed.add(frame, quilt, pillow);
      bed.position.set(x, 0, -2.5);
      return bed;
    };
    group.add(makeBed(-4.2, 0x4a90d9), makeBed(4.2, 0xf07ba5));

    // Memory picture frames on right wall
    [-1.2, 0.8, 2.8].forEach((z, idx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 1.35), new THREE.MeshStandardMaterial({ color: 0x5c3b20 }));
      frame.position.set(5.68, 2.5, z);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.86),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x628ec9 : idx === 1 ? 0x4cd6b5 : 0xf07ba5 })
      );
      art.rotation.y = -Math.PI / 2;
      art.position.set(5.6, 2.5, z);
      group.add(frame, art);
    });

    decorGroup = new THREE.Group();
    group.add(decorGroup);
  }

  // =========================================================================
  // CHAPTER 1: THE FORGOTTEN VILLAGE
  // =========================================================================
  if (chapterId === 1) {
    bounds = { minX: -22, maxX: 22, minZ: -20, maxZ: 20 };
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 40), snowGroundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
    platforms.push({ minX: -24, maxX: 24, minZ: -24, maxZ: 24, topY: 0 });
    group.add(makeMountainsRing(16, 48, 0x3b4d70, 0xdbe9ff));

    // Cozy village houses
    const houses: Array<[number, number, number]> = [
      [-11.5, 4.5, 0.65],
      [11.5, 4.0, -0.7],
      [-10.5, -9.5, 1.1],
      [11.0, -9.0, -1.05],
    ];
    houses.forEach(([x, z, rot]) => {
      const c = createCozyCottage(textures, 1.0);
      c.position.set(x, 0, z);
      c.rotation.y = rot;
      group.add(c);
    });

    // Frozen Fountain in center
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.35, 10, 28), new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.85 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.35, 2.5);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.25, 24), iceMat);
    water.position.set(0, 0.25, 2.5);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 8), iceMat);
    spire.position.set(0, 1.4, 2.5);
    group.add(rim, water, spire);

    // Pine trees
    const treeCount = Math.floor(18 * envDetail);
    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2;
      const dist = 17 + (i % 3) * 2.8;
      const tree = createSnowPineTree(0.9 + (i % 3) * 0.22);
      tree.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
      group.add(tree);
    }

    // Cooperative Snowman Builder spot
    const snowman = createSnowmanMesh();
    snowman.root.position.set(-5.2, 0, 7.6);
    group.add(snowman.root);
    interactables.push({
      id: 'ch1_snowman',
      type: 'snowman',
      position: new THREE.Vector3(-5.2, 0, 7.6),
      radius: 2.4,
      label: 'Build Snowman (E)',
      onSync: (p) => snowman.setStage(p.snowmanStage),
    });

    // First Magical Crystal
    const crystal = createLanternPost(false);
    crystal.group.position.set(0, 0, -5.8);
    group.add(crystal.group);
    interactables.push({
      id: 'ch1_crystal',
      type: 'switch',
      position: new THREE.Vector3(0, 0, -5.8),
      radius: 2.4,
      label: 'Awaken First Crystal (E)',
      onSync: (p) => crystal.setLit(Boolean(p.switches['ch1_crystal'])),
    });

    // Exit portal
    const portal = createPortalArch(0x7ef5ff);
    portal.group.position.set(0, 0, -16.5);
    group.add(portal.group);
    interactables.push({
      id: 'ch1_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0, -16.5),
      radius: 2.8,
      label: 'Enter Frozen River (E)',
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 2: THE FROZEN RIVER
  // =========================================================================
  if (chapterId === 2) {
    bounds = { minX: -18, maxX: 18, minZ: -24, maxZ: 26 };
    group.add(makeMountainsRing(14, 48, 0x355375, 0xe6f4ff));

    // South bank & North bank
    const southBank = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 22), snowGroundMat);
    southBank.position.set(0, -0.6, 15);
    southBank.receiveShadow = true;
    const northBank = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 22), snowGroundMat);
    northBank.position.set(0, -0.6, -15);
    northBank.receiveShadow = true;
    group.add(southBank, northBank);
    platforms.push({ minX: -18, maxX: 18, minZ: 4, maxZ: 26, topY: 0 });
    platforms.push({ minX: -18, maxX: 18, minZ: -26, maxZ: -4, topY: 0 });

    // Transparent frozen river underneath
    const river = new THREE.Mesh(new THREE.BoxGeometry(52, 0.3, 9), iceMat);
    river.position.set(0, -0.55, 0);
    group.add(river);

    // Raiseable Bridge
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.4, 8.6),
      new THREE.MeshStandardMaterial({ map: textures.woodMap, roughness: 0.78 })
    );
    bridge.position.set(0, -2.1, 0);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    group.add(bridge);

    const bridgePlatform: PlatformBox = { minX: -2.9, maxX: 2.9, minZ: -4.4, maxZ: 4.4, topY: -5 };
    platforms.push(bridgePlatform);

    // Two Pressure Plates on south bank
    const makePlate = (id: string, x: number, z: number) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x5c6b80, emissive: 0x000000, emissiveIntensity: 0 });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.16, 18), mat);
      plate.position.set(x, 0.08, z);
      group.add(plate);
      interactables.push({
        id,
        type: 'plate',
        position: new THREE.Vector3(x, 0, z),
        radius: 1.4,
        label: 'Stand on Plate',
        onSync: (p) => {
          const on = Boolean(p.plates[id] || p.switches['ch2_bridge_locked']);
          mat.color.setHex(on ? 0x62f5c8 : 0x5c6b80);
          mat.emissive.setHex(on ? 0x2ec4b6 : 0x000000);
          mat.emissiveIntensity = on ? 0.9 : 0;
        },
      });
    };
    makePlate('ch2_plate_a', -5.5, 9.5);
    makePlate('ch2_plate_b', 5.5, 9.5);

    // Pushable ice block (can rest on plate A for solo or fun coop)
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), iceMat);
    block.position.set(-4.5, 0.65, 12.5);
    block.castShadow = true;
    group.add(block);
    iceBlocks.set('ice_block_1', block);

    // Frozen waterfall cliff in distance
    const fall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 12, 1.4), iceMat);
    fall.position.set(-14, 5, -24);
    group.add(fall);

    for (let i = 0; i < 12; i++) {
      const t = createSnowPineTree(0.95 + (i % 3) * 0.2);
      t.position.set(i < 6 ? -13 + (i % 3) * 3 : 7 + (i % 3) * 3, 0, i % 2 === 0 ? 18 : -16);
      group.add(t);
    }

    const portal = createPortalArch(0x7effd4);
    portal.group.position.set(0, 0, -20);
    group.add(portal.group);
    interactables.push({
      id: 'ch2_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0, -20),
      radius: 2.8,
      label: 'Enter Mysterious Forest (E)',
      onSync: (p) => {
        const open = Boolean(p.switches['ch2_bridge_locked'] || p.chapterComplete);
        bridge.position.y = THREE.MathUtils.lerp(bridge.position.y, open ? -0.1 : -2.1, 0.14);
        bridgePlatform.topY = open ? 0.1 : -5;
        portal.setActive(open);
      },
    });
  }

  // =========================================================================
  // CHAPTER 3: THE MYSTERIOUS FOREST
  // =========================================================================
  if (chapterId === 3) {
    bounds = { minX: -22, maxX: 22, minZ: -22, maxZ: 24 };
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 36), new THREE.MeshStandardMaterial({ color: 0xc2d4ec, map: textures.snowMap, roughness: 0.9 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
    platforms.push({ minX: -24, maxX: 24, minZ: -24, maxZ: 24, topY: 0 });
    group.add(makeMountainsRing(12, 46, 0x162945, 0x8eaad1));

    // Glowing mushrooms
    const mushColors = [0x6cf5d9, 0xa385ff, 0xff85c0];
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 5 + Math.random() * 14;
      const m = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0xe6e8f2 }));
      stem.position.y = 0.27;
      const capCol = mushColors[i % mushColors.length];
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: capCol, emissive: capCol, emissiveIntensity: 0.95 })
      );
      cap.position.y = 0.52;
      m.add(stem, cap);
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      m.scale.setScalar(0.8 + Math.random() * 0.7);
      group.add(m);
    }

    // Pine forest ring
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const dist = 16 + (i % 3) * 2.5;
      const t = createSnowPineTree(1.25 + (i % 2) * 0.35, 0x1c4548);
      t.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
      group.add(t);
    }

    // 3 Lost Lanterns to light
    const lanternPositions: Array<[string, number, number]> = [
      ['ch3_lantern_1', -10, 6],
      ['ch3_lantern_2', 10, 2],
      ['ch3_lantern_3', 0, -8],
    ];
    lanternPositions.forEach(([id, x, z]) => {
      const lp = createLanternPost(false);
      lp.group.position.set(x, 0, z);
      group.add(lp.group);
      interactables.push({
        id,
        type: 'switch',
        position: new THREE.Vector3(x, 0, z),
        radius: 2.5,
        label: 'Light Lost Lantern (E)',
        onSync: (p) => lp.setLit(Boolean(p.switches[id])),
      });
    });

    const portal = createPortalArch(0xc792ff);
    portal.group.position.set(0, 0, -18.5);
    group.add(portal.group);
    interactables.push({
      id: 'ch3_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0, -18.5),
      radius: 2.8,
      label: 'Ascend Ice Mountain (E)',
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 4: THE ICE MOUNTAIN
  // =========================================================================
  if (chapterId === 4) {
    bounds = { minX: -14, maxX: 14, minZ: -20, maxZ: 28 };
    group.add(makeMountainsRing(16, 48, 0x45587c, 0xf2f7ff));

    // Rising ice & snow terraces
    const steps: PlatformBox[] = [
      { minX: -12, maxX: 12, minZ: 14, maxZ: 26, topY: 0 },
      { minX: -10, maxX: 2, minZ: 5, maxZ: 14, topY: 1.8, isIce: true },
      { minX: -2, maxX: 10, minZ: -3, maxZ: 5, topY: 3.6 },
      { minX: -10, maxX: 2, minZ: -11, maxZ: -3, topY: 5.2, isIce: true },
      { minX: -9, maxX: 9, minZ: -20, maxZ: -11, topY: 6.4 },
    ];
    steps.forEach((s) => {
      platforms.push(s);
      const w = s.maxX - s.minX;
      const d = s.maxZ - s.minZ;
      const h = s.topY + 3.0;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        s.isIce ? iceMat : snowGroundMat
      );
      mesh.position.set((s.minX + s.maxX) / 2, s.topY - h / 2, (s.minZ + s.maxZ) / 2);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);
    });

    const a1 = createLanternPost(false);
    a1.group.position.set(5, 3.6, 1);
    const a2 = createLanternPost(false);
    a2.group.position.set(-5, 5.2, -7);
    group.add(a1.group, a2.group);

    interactables.push(
      {
        id: 'ch4_anchor_1',
        type: 'switch',
        position: new THREE.Vector3(5, 3.6, 1),
        radius: 2.4,
        label: 'Ignite Anchor 1 (E)',
        onSync: (p) => a1.setLit(Boolean(p.switches['ch4_anchor_1'])),
      },
      {
        id: 'ch4_anchor_2',
        type: 'switch',
        position: new THREE.Vector3(-5, 5.2, -7),
        radius: 2.4,
        label: 'Ignite Anchor 2 (E)',
        onSync: (p) => a2.setLit(Boolean(p.switches['ch4_anchor_2'])),
      }
    );

    const portal = createPortalArch(0xffe099);
    portal.group.position.set(0, 6.4, -17.5);
    group.add(portal.group);
    interactables.push({
      id: 'ch4_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 6.4, -17.5),
      radius: 2.8,
      label: 'Enter Starlight Ocean (E)',
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 5: THE STARLIGHT OCEAN
  // =========================================================================
  if (chapterId === 5) {
    bounds = { minX: -28, maxX: 28, minZ: -30, maxZ: 28 };
    // Glowing starlight ocean shader plane
    const seaGeo = new THREE.PlaneGeometry(140, 140, 24, 24);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x0b1f4d,
      emissive: 0x163f80,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.72,
    });
    const sea = new THREE.Mesh(seaGeo, seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.15;
    group.add(sea);
    platforms.push({ minX: -30, maxX: 30, minZ: -32, maxZ: 30, topY: 0, isIce: true });

    // 4 snow/ice islands
    const islands: Array<[number, number, number]> = [
      [0, 22, 6.0],
      [-16, 4, 5.2],
      [16, -2, 5.2],
      [0, -22, 7.0],
    ];
    islands.forEach(([x, z, r]) => {
      const isl = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.4, 1.0, 18), snowGroundMat);
      isl.position.set(x, -0.05, z);
      isl.receiveShadow = true;
      group.add(isl);
    });

    // Cooperative little wooden boat
    boatMesh = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 3.8),
      new THREE.MeshStandardMaterial({ map: textures.woodMap, roughness: 0.75 })
    );
    hull.position.y = 0.28;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 0.7), new THREE.MeshStandardMaterial({ map: textures.woodDarkMap }));
    seat.position.set(0, 0.52, 0);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.3, 4), new THREE.MeshStandardMaterial({ map: textures.woodMap }));
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.z = Math.PI / 4;
    prow.position.set(0, 0.28, -2.2);
    const boatLamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe082 }));
    boatLamp.position.set(0, 0.9, -1.6);
    boatMesh.add(hull, seat, prow, boatLamp);
    boatMesh.position.set(0, 0.05, 18);
    group.add(boatMesh);

    const b1 = createLanternPost(false);
    b1.group.position.set(-16, 0.45, 4);
    const b2 = createLanternPost(false);
    b2.group.position.set(16, 0.45, -2);
    const b3 = createLanternPost(false);
    b3.group.position.set(0, 0.45, -18);
    group.add(b1.group, b2.group, b3.group);

    [
      ['ch5_beacon_1', b1, -16, 4],
      ['ch5_beacon_2', b2, 16, -2],
      ['ch5_beacon_3', b3, 0, -18],
    ].forEach(([id, lp, x, z]) => {
      interactables.push({
        id: id as string,
        type: 'switch',
        position: new THREE.Vector3(x as number, 0.45, z as number),
        radius: 3.0,
        label: 'Light Star Beacon (E)',
        onSync: (p) => (lp as ReturnType<typeof createLanternPost>).setLit(Boolean(p.switches[id as string])),
      });
    });

    const portal = createPortalArch(0xff99d6);
    portal.group.position.set(0, 0.45, -25.5);
    group.add(portal.group);
    interactables.push({
      id: 'ch5_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0.45, -25.5),
      radius: 3.0,
      label: 'Reach the Heartlight Summit (E)',
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 6: THE HEARTLIGHT SUMMIT
  // =========================================================================
  if (chapterId === 6) {
    bounds = { minX: -16, maxX: 16, minZ: -16, maxZ: 20 };
    const plateau = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 4, 36), snowGroundMat);
    plateau.position.y = -2;
    plateau.receiveShadow = true;
    group.add(plateau);
    platforms.push({ minX: -18, maxX: 18, minZ: -18, maxZ: 20, topY: 0 });
    group.add(makeMountainsRing(18, 52, 0x24335e, 0xd9ecff));

    // Majestic Heartlight Crystal
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.9, 12), new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.65 }));
    pedestal.position.set(0, 0.45, 0);
    group.add(pedestal);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xff8ec8,
      emissive: 0xff5fa8,
      emissiveIntensity: 1.35,
      roughness: 0.1,
      metalness: 0.35,
      transparent: true,
      opacity: 0.92,
    });
    heartlightCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), crystalMat);
    heartlightCrystal.position.set(0, 3.6, 0);
    group.add(heartlightCrystal);

    const heartLight = new THREE.PointLight(0xff99cc, 9, 28, 1.3);
    heartLight.position.set(0, 3.8, 0);
    group.add(heartLight);

    // Floating heartlight ring
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.08, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xffe4f3, transparent: true, opacity: 0.65 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.2, 0);
    group.add(halo);

    updaters.push((elapsed) => {
      if (heartlightCrystal) {
        heartlightCrystal.rotation.y = elapsed * 0.65;
        heartlightCrystal.position.y = 3.6 + Math.sin(elapsed * 2.0) * 0.28;
      }
      halo.rotation.z = elapsed * 0.3;
    });

    interactables.push({
      id: 'ch6_heartlight',
      type: 'heartlight',
      position: new THREE.Vector3(0, 0, 0),
      radius: 4.5,
      label: 'Hold E Together to Restore the Lights',
      onSync: (p) => {
        const prog = p.heartlightProgress;
        aurora.setStrength(0.55 + prog * 1.45);
        heartLight.intensity = 9 + prog * 18;
        if (heartlightCrystal) {
          (heartlightCrystal.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.35 + prog * 2.4;
        }
      },
    });
  }

  // Spawn collectibles for this chapter
  COLLECTIBLES.filter((c) => c.chapterId === chapterId).forEach((c) => {
    const mesh = createCollectibleMesh(c.type);
    mesh.position.set(c.position.x, c.position.y, c.position.z);
    group.add(mesh);
    collectibleMeshes.set(c.id, mesh);
  });

  // Gentle ambient floating animation for collectibles
  updaters.push((elapsed) => {
    let idx = 0;
    collectibleMeshes.forEach((m) => {
      if (m.visible) {
        m.rotation.y = elapsed * 1.6 + idx;
        m.position.y += Math.sin(elapsed * 2.5 + idx) * 0.0025;
      }
      idx++;
    });
  });

  return {
    chapterId,
    group,
    aurora,
    platforms,
    bounds,
    collectibleMeshes,
    interactables,
    iceBlocks,
    boatMesh,
    heartlightCrystal,
    fireplaceLight,
    decorGroup,
    syncPuzzle: (puzzle: PuzzleState) => {
      interactables.forEach((it) => it.onSync?.(puzzle));
      iceBlocks.forEach((mesh, id) => {
        const pos = puzzle.blocks[id];
        if (pos) mesh.position.set(pos.x, pos.y, pos.z);
      });
      if (boatMesh && puzzle.boatPos) {
        boatMesh.position.set(puzzle.boatPos.x, puzzle.boatPos.y, puzzle.boatPos.z);
        boatMesh.rotation.y = puzzle.boatRotY;
      }
    },
    syncCollectibles: (found: string[]) => {
      const set = new Set(found);
      collectibleMeshes.forEach((mesh, id) => {
        mesh.visible = !set.has(id);
      });
    },
    syncHouseDecor: (items: HouseDecorItem[]) => {
      if (!decorGroup) return;
      decorGroup.clear();
      items.forEach((item) => {
        const m = makeDecorMesh(item.itemId);
        m.position.set(item.position.x, item.position.y, item.position.z);
        m.rotation.y = item.rotationY;
        decorGroup!.add(m);
      });
    },
    update: (elapsed: number, dt: number) => {
      aurora.update(elapsed);
      updaters.forEach((fn) => fn(elapsed, dt));
    },
  };
}

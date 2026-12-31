import * as THREE from 'three';
import { CHAPTERS, COLLECTIBLES, HOUSE_CATALOG } from '@shared/chapters';
import { ChapterId, HouseDecorItem, PuzzleState } from '@shared/types';
import { Collider } from '../engine/collision';
import { TextureBundle } from '../engine/textures';
import { createEnterableCottage, EnterableCottage } from './cottage';
import { createGrandFountain, GrandFountain } from './fountain';
import {
  AuroraHandle,
  createAnimatedWater,
  createAuroraRibbons,
  createCollectibleMesh,
  createFootprintsTrail,
  createGiftBox,
  createLanternPost,
  createPortalArch,
  createSkyDome,
  createSnowmanMesh,
  createSnowPineTree,
  createSnowRock,
  createStarfield,
  createVillageBench,
  createWoodenFence,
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
  type: 'plate' | 'switch' | 'snowman' | 'heartlight' | 'portal' | 'boat' | 'door' | 'gift' | 'bench' | 'fountain' | 'wardrobe' | 'lamp' | 'book';
  position: THREE.Vector3;
  radius: number;
  label: string;
  seatPos?: THREE.Vector3;
  seatPositions?: THREE.Vector3[];
  seatRotY?: number;
  getLabel?: () => string;
  onTrigger?: () => { bookTitle?: string; bookPages?: string[]; lampOn?: boolean; wardrobeOpen?: boolean };
  onSync?: (puzzle: PuzzleState) => void;
}

export interface BuiltChapter {
  chapterId: ChapterId;
  group: THREE.Group;
  aurora: AuroraHandle;
  platforms: PlatformBox[];
  colliders: Collider[];
  doors: Map<string, EnterableCottage>;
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
  const rockMat = new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true });
  const capMat = new THREE.MeshStandardMaterial({ color: snowColor, roughness: 0.78, flatShading: true });
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const h = 16 + Math.sin(i * 2.1) * 8 + 10;
    const r = 10 + Math.cos(i * 1.7) * 4 + 4;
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
  const colliders: Collider[] = [];
  const doors = new Map<string, EnterableCottage>();
  const collectibleMeshes = new Map<string, THREE.Group>();
  const interactables: WorldInteractable[] = [];
  const iceBlocks = new Map<string, THREE.Mesh>();
  const updaters: Array<(elapsed: number, dt: number) => void> = [];

  // Sky & stars & aurora
  group.add(createSkyDome(meta.skyTop, meta.skyBottom));
  if (chapterId !== 0) {
    group.add(createStarfield(Math.floor(420 * envDetail)));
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
    color: 0xc2f2ff,
    roughness: 0.12,
    metalness: 0.22,
    transparent: true,
    opacity: 0.84,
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
    fireplaceLight = new THREE.PointLight(0xffa042, 9.5, 16, 1.4);
    fireplaceLight.position.set(0, 1.4, -3.5);
    group.add(fpBase, hearth, flame, fireplaceLight);
    colliders.push({ kind: 'obb', cx: 0, cz: -4.45, hx: 1.35, hz: 0.6, rotY: 0, maxY: 4 });

    updaters.push((elapsed) => {
      flame.scale.y = 0.85 + Math.sin(elapsed * 12) * 0.2;
      if (fireplaceLight) fireplaceLight.intensity = 8.8 + Math.sin(elapsed * 9.5) * 1.1;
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
      colliders.push({ kind: 'obb', cx: x, cz: -2.5, hx: 0.82, hz: 1.12, rotY: 0, maxY: 1.5 });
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
  // CHAPTER 1: THE FORGOTTEN VILLAGE (Real enterable cottages + hinged doors!)
  // =========================================================================
  if (chapterId === 1) {
    bounds = { minX: -27, maxX: 27, minZ: -25, maxZ: 24 };

    // Snow ground with gentle outer snow relief
    const groundGeo = new THREE.CircleGeometry(38, 44);
    const ground = new THREE.Mesh(groundGeo, snowGroundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
    platforms.push({ minX: -28, maxX: 28, minZ: -28, maxZ: 28, topY: 0 });
    group.add(makeMountainsRing(16, 54, 0x3b4d70, 0xdbe9ff));

    // Soft snowdrifts around village edge
    const driftMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.8 });
    [
      [-19, 15, 2.8],
      [19.5, 14, 3.0],
      [-21, -2, 2.6],
      [21, -3, 2.7],
      [-9, -19, 2.9],
      [10, -18.5, 2.8],
    ].forEach(([dx, dz, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), driftMat);
      m.scale.set(1.3, 0.24, 1.0);
      m.position.set(dx, -0.05, dz);
      m.receiveShadow = true;
      group.add(m);
    });

    // 4 Larger, Spacious Enterable 3D Cottages with hinged doors & rich interiors
    const houseDefs: Array<{ id: string; x: number; z: number; rot: number; style: number }> = [
      { id: 'door_ch1_1', x: -13.8, z: 6.0, rot: 0.68, style: 0 },
      { id: 'door_ch1_2', x: 13.8, z: 5.4, rot: -0.72, style: 1 },
      { id: 'door_ch1_3', x: -13.0, z: -11.2, rot: 1.08, style: 2 },
      { id: 'door_ch1_4', x: 13.4, z: -10.6, rot: -1.04, style: 0 },
    ];
    const stoneStepMat = new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.9 });
    houseDefs.forEach((hd) => {
      const c = createEnterableCottage(hd.id, textures, { x: hd.x, z: hd.z }, hd.rot, hd.style);
      group.add(c.group);
      doors.set(hd.id, c);
      colliders.push(...c.colliders);
      updaters.push((elapsed, dt) => c.update(elapsed, dt));

      // Decorative stone stepping path leading from plaza center toward each cottage porch
      for (let si = 1; si <= 3; si++) {
        const t = si * 0.2;
        const sx = THREE.MathUtils.lerp(c.doorInteractPos.x, 0, t);
        const sz = THREE.MathUtils.lerp(c.doorInteractPos.z, 2.5, t);
        const tile = new THREE.Mesh(new THREE.CylinderGeometry(0.45 + (si % 2) * 0.08, 0.5, 0.06, 7), stoneStepMat);
        tile.position.set(sx, 0.02, sz);
        tile.receiveShadow = true;
        group.add(tile);
      }

      interactables.push({
        id: hd.id,
        type: 'door',
        position: c.doorInteractPos,
        radius: 2.5,
        label: 'E — Ochish',
        getLabel: () => (c.isOpen() ? 'E — Yopish' : 'E — Ochish'),
        onSync: (p) => c.setOpen(Boolean(p.switches[hd.id])),
      });

      // Register bedroom wardrobe, readable 3D book & switchable bedside lamp
      c.subInteractables.forEach((sub) => {
        interactables.push({
          id: sub.id,
          type: sub.kind,
          position: sub.worldPos,
          radius: sub.radius,
          label: sub.getLabel(),
          getLabel: sub.getLabel,
          onTrigger: sub.trigger,
        });
      });
    });

    // Warm village lampposts around the plaza for extra cozy night detail
    [
      [-6.2, 5.6],
      [6.2, 5.6],
      [-6.2, -1.8],
      [6.2, -1.8],
    ].forEach(([lx, lz]) => {
      const post = createLanternPost(true);
      post.group.position.set(lx, 0, lz);
      group.add(post.group);
      colliders.push({ kind: 'circle', x: lx, z: lz, radius: 0.28, maxY: 3.2 });
    });

    // Detailed Centerpiece Romantic Fountain (3 steps, carved basin, animated water, penguin sculpture & heart)
    const grandFountain: GrandFountain = createGrandFountain(textures, { x: 0, z: 2.5 });
    group.add(grandFountain.group);
    colliders.push({ kind: 'circle', x: 0, z: 2.5, radius: 3.0, maxY: 2.8 });
    updaters.push((elapsed, dt) => grandFountain.update(elapsed, dt));
    interactables.push({
      id: 'ch1_fountain',
      type: 'fountain',
      position: new THREE.Vector3(0, 0, 2.5),
      radius: 4.5,
      label: 'E — Yurak nurini yoqish',
      onTrigger: () => {
        grandFountain.triggerHeartBurst();
        return {};
      },
    });

    // Cozy 2-player village benches near fountain (both penguins can sit side-by-side!)
    [
      [-4.8, 5.5, Math.PI * 0.72],
      [4.8, 5.5, -Math.PI * 0.72],
    ].forEach(([bx, bz, rot], idx) => {
      const bench = createVillageBench(textures);
      bench.position.set(bx, 0, bz);
      bench.rotation.y = rot;
      group.add(bench);
      colliders.push({ kind: 'obb', cx: bx, cz: bz, hx: 1.18, hz: 0.36, rotY: -rot, maxY: 1.2 });

      const rightDir = new THREE.Vector3(Math.cos(rot), 0, -Math.sin(rot));
      const seatLeft = new THREE.Vector3(bx, 0.46, bz).addScaledVector(rightDir, -0.54);
      const seatRight = new THREE.Vector3(bx, 0.46, bz).addScaledVector(rightDir, 0.54);

      interactables.push({
        id: `ch1_bench_${idx}`,
        type: 'bench',
        position: new THREE.Vector3(bx, 0, bz),
        seatPos: seatLeft,
        seatPositions: [seatLeft, seatRight],
        seatRotY: rot,
        radius: 2.15,
        label: "E — O'tirish (2 kishilik)",
      });
    });

    // Decorative wooden fences framing the village garden corners
    [
      [-10.2, 12.6, 0.28, 4.4],
      [10.2, 12.6, -0.28, 4.4],
      [-9.8, -17.2, -0.2, 4.6],
      [9.8, -17.2, 0.2, 4.6],
    ].forEach(([fx, fz, rot, len]) => {
      const fence = createWoodenFence(len, textures);
      fence.position.set(fx, 0, fz);
      fence.rotation.y = rot;
      group.add(fence);
      colliders.push({ kind: 'obb', cx: fx, cz: fz, hx: len / 2, hz: 0.16, rotY: -rot, maxY: 1.1 });
    });

    // Subtle snow footprint trails connecting plaza to cottages
    group.add(
      createFootprintsTrail([
        { x: -1.8, z: 11.2 },
        { x: -2.4, z: 7.4 },
        { x: -6.8, z: 6.2 },
        { x: -10.5, z: 4.8 },
      ]),
      createFootprintsTrail([
        { x: 1.8, z: 11.2 },
        { x: 2.4, z: 7.4 },
        { x: 6.8, z: 6.0 },
        { x: 10.5, z: 4.5 },
      ])
    );

    // Pine trees with trunk-only circle colliders
    const treeCount = Math.floor(20 * envDetail);
    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2;
      const dist = 21.5 + (i % 3) * 2.5;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      const sc = 0.92 + (i % 3) * 0.24;
      const tree = createSnowPineTree(sc, i % 2 === 0 ? 0x2c5a52 : 0x234c4e);
      tree.position.set(tx, 0, tz);
      group.add(tree);
      colliders.push({ kind: 'circle', x: tx, z: tz, radius: 0.42 * sc, maxY: 5 });
    }

    // Snowy rocks
    [
      [-7.2, 11.4, 0.95],
      [7.4, 10.6, 0.82],
      [-5.5, -13.5, 1.05],
      [6.2, -13.0, 0.9],
    ].forEach(([rx, rz, sc]) => {
      const rock = createSnowRock(sc);
      rock.position.set(rx, 0, rz);
      group.add(rock);
      colliders.push({ kind: 'circle', x: rx, z: rz, radius: 0.88 * sc, maxY: 2 });
    });

    // Surprise gift boxes
    const gifts: Array<[string, number, number, number, number]> = [
      ['ch1_gift_1', 5.2, 7.8, 0xff6b9d, 0xffe066],
      ['ch1_gift_2', -6.8, -2.5, 0x56c8ff, 0xffffff],
    ];
    gifts.forEach(([id, gx, gz, col, rib]) => {
      const gbox = createGiftBox(col, rib);
      gbox.position.set(gx, 0, gz);
      group.add(gbox);
      interactables.push({
        id,
        type: 'gift',
        position: new THREE.Vector3(gx, 0, gz),
        radius: 1.85,
        label: "E — Sovg'ani ochish",
        onSync: (p) => {
          gbox.visible = !p.switches[id];
        },
      });
    });

    // Cooperative Snowman Builder spot
    const snowman = createSnowmanMesh();
    snowman.root.position.set(-5.2, 0, 7.6);
    group.add(snowman.root);
    colliders.push({ kind: 'circle', x: -5.2, z: 7.6, radius: 0.72, maxY: 2.8 });
    interactables.push({
      id: 'ch1_snowman',
      type: 'snowman',
      position: new THREE.Vector3(-5.2, 0, 7.6),
      radius: 2.4,
      label: 'E — Qor odam yasash',
      onSync: (p) => snowman.setStage(p.snowmanStage),
    });

    // First Magical Crystal
    const crystal = createLanternPost(false);
    crystal.group.position.set(0, 0, -5.8);
    group.add(crystal.group);
    colliders.push({ kind: 'circle', x: 0, z: -5.8, radius: 0.35, maxY: 3.5 });
    interactables.push({
      id: 'ch1_crystal',
      type: 'switch',
      position: new THREE.Vector3(0, 0, -5.8),
      radius: 2.4,
      label: "E — Kristalni yoqish",
      onSync: (p) => crystal.setLit(Boolean(p.switches['ch1_crystal'])),
    });

    // Exit portal
    const portal = createPortalArch(0x7ef5ff);
    portal.group.position.set(0, 0, -16.5);
    group.add(portal.group);
    colliders.push({ kind: 'circle', x: -2.6, z: -16.5, radius: 0.5, maxY: 3.5 });
    colliders.push({ kind: 'circle', x: 2.6, z: -16.5, radius: 0.5, maxY: 3.5 });
    interactables.push({
      id: 'ch1_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0, -16.5),
      radius: 2.8,
      label: 'E — Muzlagan daryoga kirish',
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 2: THE FROZEN RIVER (Animated 3D river water!)
  // =========================================================================
  if (chapterId === 2) {
    bounds = { minX: -18, maxX: 18, minZ: -24, maxZ: 26 };
    group.add(makeMountainsRing(14, 48, 0x355375, 0xe6f4ff));

    const southBank = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 22), snowGroundMat);
    southBank.position.set(0, -0.6, 15);
    southBank.receiveShadow = true;
    const northBank = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 22), snowGroundMat);
    northBank.position.set(0, -0.6, -15);
    northBank.receiveShadow = true;
    group.add(southBank, northBank);
    platforms.push({ minX: -18, maxX: 18, minZ: 4, maxZ: 26, topY: 0 });
    platforms.push({ minX: -18, maxX: 18, minZ: -26, maxZ: -4, topY: 0 });

    // Animated translucent river beneath bridge
    const riverWater = createAnimatedWater(56, 10, {
      colorDeep: 0x0c3468,
      colorShallow: 0x4cc4f0,
      opacity: 0.84,
      waveHeight: 0.14,
    });
    riverWater.mesh.position.set(0, -0.52, 0);
    group.add(riverWater.mesh);
    updaters.push((elapsed) => riverWater.update(elapsed));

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
        label: 'Plitka ustiga chiqing',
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

    // Pushable ice block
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
      const tx = i < 6 ? -13 + (i % 3) * 3 : 7 + (i % 3) * 3;
      const tz = i % 2 === 0 ? 18 : -16;
      const sc = 0.95 + (i % 3) * 0.2;
      const t = createSnowPineTree(sc);
      t.position.set(tx, 0, tz);
      group.add(t);
      colliders.push({ kind: 'circle', x: tx, z: tz, radius: 0.42 * sc, maxY: 5 });
    }

    const portal = createPortalArch(0x7effd4);
    portal.group.position.set(0, 0, -20);
    group.add(portal.group);
    colliders.push({ kind: 'circle', x: -2.6, z: -20, radius: 0.5, maxY: 3.5 });
    colliders.push({ kind: 'circle', x: 2.6, z: -20, radius: 0.5, maxY: 3.5 });
    interactables.push({
      id: 'ch2_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0, -20),
      radius: 2.8,
      label: "E — Sirli o'rmonga kirish",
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
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(30, 36),
      new THREE.MeshStandardMaterial({ color: 0xc2d4ec, map: textures.snowMap, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
    platforms.push({ minX: -24, maxX: 24, minZ: -24, maxZ: 24, topY: 0 });
    group.add(makeMountainsRing(12, 46, 0x162945, 0x8eaad1));

    // Glowing mushrooms
    const mushColors = [0x6cf5d9, 0xa385ff, 0xff85c0];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.3;
      const d = 6 + (i % 4) * 3.1;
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
      m.scale.setScalar(0.8 + (i % 3) * 0.22);
      group.add(m);
    }

    // Pine forest ring with trunk colliders
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const dist = 16 + (i % 3) * 2.5;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      const sc = 1.25 + (i % 2) * 0.35;
      const t = createSnowPineTree(sc, 0x1c4548);
      t.position.set(tx, 0, tz);
      group.add(t);
      colliders.push({ kind: 'circle', x: tx, z: tz, radius: 0.44 * sc, maxY: 5 });
    }

    // 3 Lost Lanterns
    const lanternPositions: Array<[string, number, number]> = [
      ['ch3_lantern_1', -10, 6],
      ['ch3_lantern_2', 10, 2],
      ['ch3_lantern_3', 0, -8],
    ];
    lanternPositions.forEach(([id, x, z]) => {
      const lp = createLanternPost(false);
      lp.group.position.set(x, 0, z);
      group.add(lp.group);
      colliders.push({ kind: 'circle', x, z, radius: 0.35, maxY: 3.5 });
      interactables.push({
        id,
        type: 'switch',
        position: new THREE.Vector3(x, 0, z),
        radius: 2.5,
        label: 'E — Chiroqni yoqish',
        onSync: (p) => lp.setLit(Boolean(p.switches[id])),
      });
    });

    const portal = createPortalArch(0xc792ff);
    portal.group.position.set(0, 0, -18.5);
    group.add(portal.group);
    colliders.push({ kind: 'circle', x: -2.6, z: -18.5, radius: 0.5, maxY: 3.5 });
    colliders.push({ kind: 'circle', x: 2.6, z: -18.5, radius: 0.5, maxY: 3.5 });
    interactables.push({
      id: 'ch3_portal',
      type: 'portal',
      position: new THREE.Vector3(0, 0, -18.5),
      radius: 2.8,
      label: "E — Muz tog'iga chiqish",
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 4: THE ICE MOUNTAIN
  // =========================================================================
  if (chapterId === 4) {
    bounds = { minX: -14, maxX: 14, minZ: -20, maxZ: 28 };
    group.add(makeMountainsRing(16, 48, 0x45587c, 0xf2f7ff));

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
        label: 'E — 1-mayoqni yoqish',
        onSync: (p) => a1.setLit(Boolean(p.switches['ch4_anchor_1'])),
      },
      {
        id: 'ch4_anchor_2',
        type: 'switch',
        position: new THREE.Vector3(-5, 5.2, -7),
        radius: 2.4,
        label: 'E — 2-mayoqni yoqish',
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
      label: 'E — Yulduzli okeanga kirish',
      onSync: (p) => portal.setActive(p.chapterComplete),
    });
  }

  // =========================================================================
  // CHAPTER 5: THE STARLIGHT OCEAN (Animated 3D ocean waves!)
  // =========================================================================
  if (chapterId === 5) {
    bounds = { minX: -28, maxX: 28, minZ: -30, maxZ: 28 };
    const ocean = createAnimatedWater(140, 140, {
      colorDeep: 0x0a1c48,
      colorShallow: 0x2d7bd6,
      opacity: 0.9,
      waveHeight: 0.22,
    });
    ocean.mesh.position.y = -0.18;
    group.add(ocean.mesh);
    updaters.push((elapsed) => ocean.update(elapsed));

    platforms.push({ minX: -30, maxX: 30, minZ: -32, maxZ: 30, topY: 0, isIce: true });

    const islands: Array<[number, number, number]> = [
      [0, 22, 6.0],
      [-16, 4, 5.2],
      [16, -2, 5.2],
      [0, -22, 7.0],
    ];
    islands.forEach(([x, z, r]) => {
      const isl = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.4, 1.0, 20), snowGroundMat);
      isl.position.set(x, -0.05, z);
      isl.receiveShadow = true;
      group.add(isl);
    });

    // Cooperative wooden boat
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
        label: 'E — Yulduz mayoqni yoqish',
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
      label: "E — Yurak nuri cho'qqisiga chiqish",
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

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.2, 0.9, 12),
      new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.65 })
    );
    pedestal.position.set(0, 0.45, 0);
    group.add(pedestal);
    colliders.push({ kind: 'circle', x: 0, z: 0, radius: 2.3, maxY: 2 });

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
      label: 'Ikkalangiz E tugmasini bosib turing',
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

  // Spawn collectibles
  COLLECTIBLES.filter((c) => c.chapterId === chapterId).forEach((c) => {
    const mesh = createCollectibleMesh(c.type);
    mesh.position.set(c.position.x, c.position.y, c.position.z);
    group.add(mesh);
    collectibleMeshes.set(c.id, mesh);
  });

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
    colliders,
    doors,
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

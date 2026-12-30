import * as THREE from 'three';
import { Collider, makeLocalOBB, OBBCollider } from '../engine/collision';
import { TextureBundle } from '../engine/textures';

export interface CottageStyle {
  wallTint: number;
  roofTint: number;
  doorTint: number;
  quiltColor: number;
  rugColor: number;
}

export const COTTAGE_STYLES: CottageStyle[] = [
  { wallTint: 0xf6dfc0, roofTint: 0x5c3c2e, doorTint: 0x7b4a2b, quiltColor: 0x4a90d9, rugColor: 0xb34c69 },
  { wallTint: 0xe8d5c4, roofTint: 0x3b4e63, doorTint: 0x6b3e30, quiltColor: 0xf07ba5, rugColor: 0x4a8fa5 },
  { wallTint: 0xf2e2cb, roofTint: 0x6d3b38, doorTint: 0x5c3d28, quiltColor: 0x78c28c, rugColor: 0xc27b48 },
];

export interface EnterableCottage {
  group: THREE.Group;
  doorId: string;
  doorInteractPos: THREE.Vector3;
  colliders: Collider[];
  doorCollider: OBBCollider;
  isOpen: () => boolean;
  setOpen: (open: boolean) => void;
  containsPoint: (worldPos: THREE.Vector3) => boolean;
  clampCameraWorld: (worldPos: THREE.Vector3) => void;
  update: (elapsed: number, dt: number) => void;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
  baseX: number;
  baseZ: number;
}

/**
 * Builds a spacious, highly detailed, enterable 3D wooden cottage with:
 * - Large interior (8.4 x 7.4 x 4.2) so both penguins & camera fit comfortably
 * - Plank walls, corner log pillars, lower wainscoting trim, ceiling beams
 * - Thick snow-blanketed gabled roof + stone chimney with animated rising smoke
 * - Warm glowing framed windows with sills and snow caps
 * - Real hinged 3D door with brass handles (synced across multiplayer)
 * - Rich cozy interior: rug, stone fireplace with logs & animated flame,
 *   bed with headboard/quilt/pillow, sofa with cushions, coffee table with cocoa mugs,
 *   bookshelf with colorful books, indoor potted pine, hanging warm lantern, framed aurora art
 * - Interior camera bounds helpers so the 3rd-person camera smoothly follows inside!
 */
export function createEnterableCottage(
  id: string,
  textures: TextureBundle,
  position: { x: number; z: number },
  rotY: number,
  styleIndex = 0
): EnterableCottage {
  const style = COTTAGE_STYLES[styleIndex % COTTAGE_STYLES.length];
  const group = new THREE.Group();
  group.position.set(position.x, 0, position.z);
  group.rotation.y = rotY;

  const W = 8.4; // spacious outer width
  const D = 7.4; // spacious outer depth
  const H = 4.2; // comfortable interior ceiling height
  const T = 0.28; // wall thickness
  const DOOR_W = 1.92;
  const DOOR_H = 2.65;

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: style.wallTint,
    roughness: 0.82,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodDarkMap,
    color: style.roofTint,
    roughness: 0.84,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.82 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.92 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffa438,
    emissiveIntensity: 1.55,
    roughness: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4c95d,
    metalness: 0.82,
    roughness: 0.25,
  });

  // Foundation, Porch & Welcome Mat
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.24, D + 0.5), stoneMat);
  foundation.position.y = -0.02;
  foundation.receiveShadow = true;
  group.add(foundation);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.14, D - 0.1), wallMat);
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  group.add(floor);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.35), darkWoodMat);
  porch.position.set(0, 0.05, D / 2 + 0.62);
  porch.receiveShadow = true;
  group.add(porch);

  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.04, 0.85),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.98 })
  );
  welcomeMat.position.set(0, 0.13, D / 2 + 0.45);
  group.add(welcomeMat);

  // Porch railing posts
  const railPostGeo = new THREE.CylinderGeometry(0.08, 0.09, 1.05, 8);
  [-1.55, 1.55].forEach((px) => {
    const rp = new THREE.Mesh(railPostGeo, trimMat);
    rp.position.set(px, 0.58, D / 2 + 1.12);
    rp.castShadow = true;
    group.add(rp);
  });

  // Corner log pillars
  const pillarGeo = new THREE.CylinderGeometry(0.24, 0.26, H + 0.15, 8);
  [
    [-W / 2, -D / 2],
    [W / 2, -D / 2],
    [-W / 2, D / 2],
    [W / 2, D / 2],
  ].forEach(([x, z]) => {
    const p = new THREE.Mesh(pillarGeo, trimMat);
    p.position.set(x, H / 2, z);
    p.castShadow = true;
    group.add(p);
  });

  // Walls (real cutout for front doorway)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), wallMat);
  backWall.position.set(0, H / 2, -D / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const sideWallGeo = new THREE.BoxGeometry(T, H, D);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(-W / 2, H / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(W / 2, H / 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(leftWall, rightWall);

  const frontSideW = (W - DOOR_W) / 2;
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(frontSideW, H, T), wallMat);
  frontLeft.position.set(-(DOOR_W / 2 + frontSideW / 2), H / 2, D / 2);
  frontLeft.castShadow = true;
  frontLeft.receiveShadow = true;
  const frontRight = frontLeft.clone();
  frontRight.position.x = DOOR_W / 2 + frontSideW / 2;
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, H - DOOR_H, T), wallMat);
  frontTop.position.set(0, DOOR_H + (H - DOOR_H) / 2, D / 2);
  group.add(frontLeft, frontRight, frontTop);

  // Interior lower wainscoting trim along walls
  const wainscotBack = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, 0.9, 0.08), darkWoodMat);
  wainscotBack.position.set(0, 0.52, -D / 2 + 0.16);
  const wainscotL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, D - 0.3), darkWoodMat);
  wainscotL.position.set(-W / 2 + 0.16, 0.52, 0);
  const wainscotR = wainscotL.clone();
  wainscotR.position.x = W / 2 - 0.16;
  group.add(wainscotBack, wainscotL, wainscotR);

  // Exposed wooden ceiling rafters / beams
  [-2.2, 0, 2.2].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.22, 0.24), trimMat);
    beam.position.set(0, H - 0.14, bz);
    group.add(beam);
  });

  // Door frame trim
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.44, 0.22, T + 0.18), trimMat);
  lintel.position.set(0, DOOR_H + 0.08, D / 2);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.18, DOOR_H, T + 0.14), trimMat);
  jambL.position.set(-DOOR_W / 2 - 0.08, DOOR_H / 2, D / 2);
  const jambR = jambL.clone();
  jambR.position.x = DOOR_W / 2 + 0.08;
  group.add(lintel, jambL, jambR);

  // Framed Glowing Windows
  const makeWindow = (x: number, y: number, z: number, ry = 0) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.32, 0.18), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.08, 0.2), glowMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.22), trimMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.12, 0.22), trimMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.28), trimMat);
    sill.position.y = -0.66;
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.2), snowMat);
    sillSnow.position.set(0, -0.57, 0.09);
    wg.add(frame, pane, crossH, crossV, sill, sillSnow);
    wg.position.set(x, y, z);
    wg.rotation.y = ry;
    return wg;
  };
  group.add(
    makeWindow(-2.6, 2.25, D / 2 + 0.08, 0),
    makeWindow(2.6, 2.25, D / 2 + 0.08, 0),
    makeWindow(-W / 2 - 0.08, 2.25, 0.5, -Math.PI / 2),
    makeWindow(W / 2 + 0.08, 2.25, 0.5, Math.PI / 2),
    makeWindow(-2.5, 2.25, -D / 2 - 0.08, Math.PI),
    makeWindow(2.5, 2.25, -D / 2 - 0.08, Math.PI)
  );

  // Hinged 3D Door (swings smoothly around left hinge)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-DOOR_W / 2 + 0.02, 0.1, D / 2);
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(DOOR_W - 0.04, DOOR_H - 0.1, 0.14),
    new THREE.MeshStandardMaterial({ map: textures.woodDarkMap, color: style.doorTint, roughness: 0.72 })
  );
  doorMesh.position.set((DOOR_W - 0.04) / 2, (DOOR_H - 0.1) / 2, 0);
  doorMesh.castShadow = true;
  doorPivot.add(doorMesh);

  const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.16), glowMat);
  doorPane.position.set((DOOR_W - 0.04) / 2, 1.82, 0);
  const handleOut = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), brassMat);
  handleOut.position.set(DOOR_W - 0.28, 1.18, 0.11);
  const handleIn = handleOut.clone();
  handleIn.position.z = -0.11;
  doorPivot.add(doorPane, handleOut, handleIn);
  group.add(doorPivot);

  // Warm porch lantern
  const porchLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), glowMat);
  porchLantern.position.set(DOOR_W / 2 + 0.55, 2.65, D / 2 + 0.34);
  group.add(porchLantern);

  // Snow-Blanketed Gabled Roof
  const roofGroup = new THREE.Group();
  const slopeW = W + 1.2;
  const slopeL = 4.95;
  const roofAngle = 0.56;
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.26, slopeL), darkWoodMat);
  leftSlope.position.set(0, H + 1.28, -1.82);
  leftSlope.rotation.x = -roofAngle;
  leftSlope.castShadow = true;
  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.26, slopeL), darkWoodMat);
  rightSlope.position.set(0, H + 1.28, 1.82);
  rightSlope.rotation.x = roofAngle;
  rightSlope.castShadow = true;

  const snowLeft = new THREE.Mesh(new THREE.BoxGeometry(slopeW + 0.16, 0.28, slopeL + 0.1), snowMat);
  snowLeft.position.set(0, H + 1.54, -1.86);
  snowLeft.rotation.x = -roofAngle;
  const snowRight = new THREE.Mesh(new THREE.BoxGeometry(slopeW + 0.16, 0.28, slopeL + 0.1), snowMat);
  snowRight.position.set(0, H + 1.54, 1.86);
  snowRight.rotation.x = roofAngle;

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, slopeW + 0.16, 8), snowMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, H + 2.58, 0);

  const gableGeo = new THREE.ConeGeometry(3.6, 2.5, 4);
  const gableL = new THREE.Mesh(gableGeo, wallMat);
  gableL.rotation.y = Math.PI / 4;
  gableL.scale.set(0.08, 1, 1.48);
  gableL.position.set(-W / 2 + 0.12, H + 1.25, 0);
  const gableR = gableL.clone();
  gableR.position.x = W / 2 - 0.12;

  roofGroup.add(leftSlope, rightSlope, snowLeft, snowRight, ridge, gableL, gableR);
  group.add(roofGroup);

  // Stone Chimney & Rising Smoke Puffs
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.5, 1.05), stoneMat);
  chim.position.set(2.35, H + 2.15, -1.65);
  chim.castShadow = true;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.22, 1.28), snowMat);
  chimCap.position.set(2.35, H + 3.45, -1.65);
  group.add(chim, chimCap);

  const smokePuffs: SmokePuff[] = [];
  const smokeGeo = new THREE.SphereGeometry(0.36, 8, 6);
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0.42 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
    puff.position.set(2.35, H + 3.8 + i * 0.85, -1.65);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.25, speed: 0.22 + i * 0.02, baseX: 2.35, baseZ: -1.65 });
  }

  // Snow drifts hugging cottage base
  [
    [-3.7, D / 2 + 0.25, 1.25],
    [3.6, D / 2 + 0.28, 1.15],
    [-W / 2 - 0.35, -1.6, 1.35],
    [W / 2 + 0.35, 1.4, 1.2],
  ].forEach(([dx, dz, s]) => {
    const drift = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 7), snowMat);
    drift.scale.set(1.3, 0.34, 0.85);
    drift.position.set(dx, 0.08, dz);
    group.add(drift);
  });

  // Rich Cozy Interior
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.05, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.95 })
  );
  rug.position.set(0, 0.14, 0.35);
  group.add(rug);

  const rugInner = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.35, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: 0xf7e3d4, roughness: 0.96 })
  );
  rugInner.position.set(0, 0.14, 0.35);
  group.add(rugInner);

  // Back stone fireplace with wooden mantel, logs & multi-layered flame
  const fpBody = new THREE.Mesh(new THREE.BoxGeometry(2.45, 3.65, 0.9), stoneMat);
  fpBody.position.set(0, 1.82, -D / 2 + 0.56);
  const fpMantel = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.18, 1.08), trimMat);
  fpMantel.position.set(0, 1.85, -D / 2 + 0.62);
  const fpDark = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.62), new THREE.MeshStandardMaterial({ color: 0x1a1414 }));
  fpDark.position.set(0, 0.68, -D / 2 + 0.72);
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), trimMat);
  log1.rotation.z = Math.PI / 2;
  log1.position.set(0, 0.25, -D / 2 + 0.76);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 0.92, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8c2b })
  );
  flame.position.set(0, 0.65, -D / 2 + 0.76);
  const flameCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.58, 7),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  flameCore.position.set(0, 0.55, -D / 2 + 0.78);
  const indoorLight = new THREE.PointLight(0xffad52, 7.2, 13.5, 1.35);
  indoorLight.position.set(0, 2.7, -0.2);
  group.add(fpBody, fpMantel, fpDark, log1, flame, flameCore, indoorLight);

  // Hanging ceiling lantern
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6), trimMat);
  cord.position.set(0, H - 0.55, 0.35);
  const ceilOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), glowMat);
  ceilOrb.position.set(0, H - 1.05, 0.35);
  group.add(cord, ceilOrb);

  // Cozy Bed with wooden headboard, quilt & pillow (left back corner)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 2.45), trimMat);
  bedFrame.position.set(-2.85, 0.34, -1.75);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.16), darkWoodMat);
  headboard.position.set(-2.85, 0.78, -2.92);
  const quilt = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.24, 1.92),
    new THREE.MeshStandardMaterial({ color: style.quiltColor, roughness: 0.92 })
  );
  quilt.position.set(-2.85, 0.62, -1.52);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.18, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 })
  );
  pillow.position.set(-2.85, 0.66, -2.55);
  group.add(bedFrame, headboard, quilt, pillow);

  // Wooden bookshelf with colorful books (right back corner)
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.2, 0.46), darkWoodMat);
  shelf.position.set(2.85, 1.24, -D / 2 + 0.42);
  group.add(shelf);
  const bookCols = [0xe85d75, 0x4ea8de, 0xffe066, 0x70e0a0, 0xc792ff];
  for (let row = 0; row < 3; row++) {
    for (let bi = 0; bi < 4; bi++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.38, 0.26),
        new THREE.MeshStandardMaterial({ color: bookCols[(row * 4 + bi) % bookCols.length], roughness: 0.8 })
      );
      book.position.set(2.38 + bi * 0.3, 0.82 + row * 0.62, -D / 2 + 0.54);
      group.add(book);
    }
  }

  // Cozy Sofa with back & two cushions (right wall)
  const sofaMat = new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.92 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 2.25), sofaMat);
  sofaBase.position.set(3.22, 0.34, 0.65);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 2.25), sofaMat);
  sofaBack.position.set(3.62, 0.72, 0.65);
  const cush1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), new THREE.MeshStandardMaterial({ color: 0xffd6e6, roughness: 0.9 }));
  cush1.position.set(3.38, 0.68, -0.05);
  const cush2 = cush1.clone();
  cush2.position.z = 1.35;
  group.add(sofaBase, sofaBack, cush1, cush2);

  // Small table + glowing lamp + cocoa mug (left side)
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.05), wallMat);
  tableTop.position.set(-2.95, 0.84, 1.1);
  const tableLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.74, 0.22), trimMat);
  tableLeg.position.set(-2.95, 0.46, 1.1);
  const lampOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glowMat);
  lampOrb.position.set(-3.1, 1.14, 1.05);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
  );
  mug.position.set(-2.65, 0.98, 1.18);
  group.add(tableTop, tableLeg, lampOrb, mug);

  // Potted indoor mini pine
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.85 })
  );
  pot.position.set(3.3, 0.3, 2.6);
  const plant = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.85, 7),
    new THREE.MeshStandardMaterial({ color: 0x3b7d5e, roughness: 0.85 })
  );
  plant.position.set(3.3, 0.85, 2.6);
  group.add(pot, plant);

  // Framed aurora wall art on back wall
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.92, 0.1), trimMat);
  artFrame.position.set(-2.45, 2.55, -D / 2 + 0.18);
  const artPic = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.72),
    new THREE.MeshBasicMaterial({ color: styleIndex === 1 ? 0x52d6be : 0xff9ec2 })
  );
  artPic.position.set(-2.45, 2.55, -D / 2 + 0.24);
  group.add(artFrame, artPic);

  // Accurate World-Space Colliders
  const colliders: Collider[] = [
    makeLocalOBB(position, rotY, 1, 0, -D / 2, W / 2 + 0.08, T / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, -W / 2, 0, T / 2 + 0.08, D / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, W / 2, 0, T / 2 + 0.08, D / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, -(DOOR_W / 2 + frontSideW / 2), D / 2, frontSideW / 2, T / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, DOOR_W / 2 + frontSideW / 2, D / 2, frontSideW / 2, T / 2 + 0.08),
    // Interior furniture colliders
    makeLocalOBB(position, rotY, 1, 0, -D / 2 + 0.56, 1.25, 0.48), // fireplace
    makeLocalOBB(position, rotY, 1, -2.85, -1.75, 0.9, 1.25), // bed
    makeLocalOBB(position, rotY, 1, 2.85, -D / 2 + 0.42, 0.8, 0.28), // bookshelf
    makeLocalOBB(position, rotY, 1, 3.22, 0.65, 0.56, 1.15), // sofa
    makeLocalOBB(position, rotY, 1, -2.95, 1.1, 0.72, 0.55), // table
  ];

  // Dynamic hinged door collider (blocks passage when closed, opens cleanly when open)
  const doorCollider = makeLocalOBB(position, rotY, 1, 0, D / 2, DOOR_W / 2, 0.18, {
    id,
    maxY: DOOR_H,
    active: true,
  });
  colliders.push(doorCollider);

  const doorLocal = new THREE.Vector3(0, 0, D / 2 + 0.65);
  const doorInteractPos = doorLocal
    .clone()
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
    .add(new THREE.Vector3(position.x, 0, position.z));

  // Helpers to convert world <-> cottage local space for smart indoor camera
  const cosN = Math.cos(-rotY);
  const sinN = Math.sin(-rotY);
  const cosP = Math.cos(rotY);
  const sinP = Math.sin(rotY);

  const containsPoint = (worldPos: THREE.Vector3): boolean => {
    const dx = worldPos.x - position.x;
    const dz = worldPos.z - position.z;
    const lx = dx * cosN - dz * sinN;
    const lz = dx * sinN + dz * cosN;
    return Math.abs(lx) < W / 2 - 0.1 && Math.abs(lz) < D / 2 - 0.1 && worldPos.y < H + 0.2;
  };

  const clampCameraWorld = (worldPos: THREE.Vector3): void => {
    const dx = worldPos.x - position.x;
    const dz = worldPos.z - position.z;
    let lx = dx * cosN - dz * sinN;
    let lz = dx * sinN + dz * cosN;
    const padX = W / 2 - 0.55;
    const padZ = D / 2 - 0.55;
    lx = THREE.MathUtils.clamp(lx, -padX, padX);
    lz = THREE.MathUtils.clamp(lz, -padZ, padZ);
    worldPos.x = position.x + lx * cosP - lz * sinP;
    worldPos.z = position.z + lx * sinP + lz * cosP;
    worldPos.y = THREE.MathUtils.clamp(worldPos.y, 0.85, H - 0.55);
  };

  let openState = false;
  let currentAngle = 0;

  return {
    group,
    doorId: id,
    doorInteractPos,
    colliders,
    doorCollider,
    isOpen: () => openState,
    setOpen: (open: boolean) => {
      openState = open;
      doorCollider.active = !open;
    },
    containsPoint,
    clampCameraWorld,
    update: (elapsed: number, dt: number) => {
      const targetAngle = openState ? -1.72 : 0;
      currentAngle = THREE.MathUtils.lerp(currentAngle, targetAngle, 1 - Math.exp(-9 * dt));
      doorPivot.rotation.y = currentAngle;

      flame.scale.y = 0.86 + Math.sin(elapsed * 13 + styleIndex) * 0.22;
      flameCore.scale.y = 0.82 + Math.cos(elapsed * 15 + styleIndex) * 0.24;
      indoorLight.intensity = 6.8 + Math.sin(elapsed * 9 + styleIndex) * 0.85;

      smokePuffs.forEach((p, idx) => {
        const cycle = (p.phase + elapsed * p.speed) % 1;
        p.mesh.position.y = H + 3.6 + cycle * 3.2;
        p.mesh.position.x = p.baseX + Math.sin(elapsed * 1.1 + idx) * 0.28 * cycle;
        p.mesh.position.z = p.baseZ + Math.cos(elapsed * 0.9 + idx) * 0.22 * cycle;
        const sc = 0.55 + cycle * 1.3;
        p.mesh.scale.setScalar(sc);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.42;
      });
    },
  };
}

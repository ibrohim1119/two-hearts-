import * as THREE from 'three';
import { Collider, makeLocalOBB, OBBCollider } from '../engine/collision';
import { TextureBundle } from '../engine/textures';

export interface CottageStyle {
  wallTint: number;
  roofTint: number;
  doorTint: number;
  quiltColor: number;
  rugColor: number;
  curtainColor: number;
  bookTitle: string;
  bookPages: string[];
}

export const COTTAGE_STYLES: CottageStyle[] = [
  {
    wallTint: 0xf6dfc0,
    roofTint: 0x5c3c2e,
    doorTint: 0x7b4a2b,
    quiltColor: 0x4a90d9,
    rugColor: 0xb34c69,
    curtainColor: 0xd98fa6,
    bookTitle: 'Yurak Nuri Afsonasi',
    bookPages: [
      'Qadim zamonlarda, qorli vodiylar ustida faqat ikki qalb birlashganda porlaydigan afsonaviy Shimoliy Yog‘du paydo bo‘lardi.',
      'Bir kecha Yurak Nuri kristalli parchalanib ketdi. Qishloqlar sovub, chiroqlar o‘chdi. Faqat umid va ishonch qoldi.',
      'Qadimiy bitik shunday deydi: “Bir yurak yo‘lni topishi mumkin. Ikki yurak esa yorug‘likni qaytaradi.”',
    ],
  },
  {
    wallTint: 0xe8d5c4,
    roofTint: 0x3b4e63,
    doorTint: 0x6b3e30,
    quiltColor: 0xf07ba5,
    rugColor: 0x4a8fa5,
    curtainColor: 0x8cc8e8,
    bookTitle: 'Muzlagan Daryo Xotiralari',
    bookPages: [
      'Ikki kichkina pingvin muz ustida birinchi marta sirpanganda, qo‘llarini mahkam ushlab kulishgan edi.',
      'Qiyin yo‘llarda eng katta kuch — yoningdagi do‘stingga ishonish va unga qanotingni tutishdir.',
      'Har bir qadam, har bir tabassum qishni biroz iliqroq qiladi.',
    ],
  },
  {
    wallTint: 0xf2e2cb,
    roofTint: 0x6d3b38,
    doorTint: 0x5c3d28,
    quiltColor: 0x78c28c,
    rugColor: 0xc27b48,
    curtainColor: 0xf0c98a,
    bookTitle: 'Qishki Uy Kundaligi',
    bookPages: [
      'Tashqarida qor yog‘ayotganda, issiq kamin yonida bir piyola issiq kakao ichish eng yoqimli lahzadir.',
      'Shkafda saqlangan eski sharflar — birgalikda o‘tkazilgan har bir sayohatdan esdalik.',
      'Eng yorqin yorug‘lik — biz birgalikda yaratadigan yorug‘likdir.',
    ],
  },
];

export interface CottageSubInteractable {
  id: string;
  kind: 'wardrobe' | 'lamp' | 'book';
  worldPos: THREE.Vector3;
  radius: number;
  getLabel: () => string;
  trigger: () => { bookTitle?: string; bookPages?: string[]; lampOn?: boolean; wardrobeOpen?: boolean };
}

export interface EnterableCottage {
  group: THREE.Group;
  doorId: string;
  doorInteractPos: THREE.Vector3;
  subInteractables: CottageSubInteractable[];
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
 * Builds a physical multi-part 3D book (back cover, front cover, spine, cream page block, gold emblem).
 */
function createDetailedBook(
  width: number,
  height: number,
  thickness: number,
  coverColor: number
): THREE.Group {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.62 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.92 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c96b, metalness: 0.72, roughness: 0.28 });

  const coverT = Math.max(0.012, thickness * 0.14);
  const innerT = Math.max(0.02, thickness - coverT * 2);

  // Cream pages block recessed slightly from covers
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.018, height - 0.022, innerT),
    pageMat
  );
  pages.position.x = 0.008;

  // Front & back covers
  const frontCover = new THREE.Mesh(new THREE.BoxGeometry(width, height, coverT), coverMat);
  frontCover.position.z = innerT / 2 + coverT / 2;
  const backCover = new THREE.Mesh(new THREE.BoxGeometry(width, height, coverT), coverMat);
  backCover.position.z = -(innerT / 2 + coverT / 2);

  // Spine
  const spine = new THREE.Mesh(new THREE.BoxGeometry(coverT * 1.15, height, thickness), coverMat);
  spine.position.x = -width / 2 + coverT * 0.45;

  // Small gold decorative diamond emblem on front cover & stripe on spine
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(width, height) * 0.1, 0), goldMat);
  emblem.scale.set(1, 1, 0.25);
  emblem.position.set(0.01, 0.02, innerT / 2 + coverT + 0.003);

  const spineBand = new THREE.Mesh(new THREE.BoxGeometry(coverT * 1.22, 0.018, thickness + 0.006), goldMat);
  spineBand.position.set(-width / 2 + coverT * 0.45, height * 0.28, 0);

  g.add(pages, frontCover, backCover, spine, emblem, spineBand);
  return g;
}

/**
 * Builds a spacious, unique, highly detailed enterable 3D wooden cottage with:
 * - Exterior: corner logs, roof shingles + thick snow eaves + icicles, stone chimney with smoke,
 *   framed glowing windows with snow sills, porch steps, railings, lantern, snowdrifts
 * - Interior Bedroom:
 *   - Realistic wooden bed (4 legs, headboard, mattress, white cover, pillows, folded blanket, heart pillow)
 *   - Openable 2-door wooden wardrobe (brass handles, hinges, shelves, hanging rail, coats/scarves, folded clothes)
 *   - Individually modeled 3D books inside wardrobe & on shelf (with interactive slide-out & readable pages!)
 *   - Bedside cabinet with drawers, miniature clock, book on top, and switchable warm lamp
 *   - Curtains, wall clock, framed aurora painting, ceramic cup & plate, candle with animated flame, layered rug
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

  const W = 8.6;
  const D = 7.6;
  const H = 4.3;
  const T = 0.28;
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
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.92 });
  const icicleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffa438,
    emissiveIntensity: 1.55,
    roughness: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4c95d,
    metalness: 0.84,
    roughness: 0.22,
  });

  // Foundation, Floor, Porch & Entrance Steps
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 0.56, 0.24, D + 0.56), stoneMat);
  foundation.position.y = -0.02;
  foundation.receiveShadow = true;
  group.add(foundation);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.14, D - 0.1), wallMat);
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  group.add(floor);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.4), darkWoodMat);
  porch.position.set(0, 0.06, D / 2 + 0.65);
  porch.receiveShadow = true;
  group.add(porch);

  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.45), stoneMat);
  porchStep.position.set(0, 0.03, D / 2 + 1.45);
  porchStep.receiveShadow = true;
  group.add(porchStep);

  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.04, 0.85),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.98 })
  );
  welcomeMat.position.set(0, 0.14, D / 2 + 0.48);
  group.add(welcomeMat);

  // Porch railing posts & top rails
  [-1.68, 1.68].forEach((px) => {
    const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.12, 8), trimMat);
    rp.position.set(px, 0.62, D / 2 + 1.2);
    rp.castShadow = true;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 1.12), trimMat);
    rail.position.set(px, 1.04, D / 2 + 0.65);
    group.add(rp, rail);
  });

  // Corner log pillars
  const pillarGeo = new THREE.CylinderGeometry(0.25, 0.27, H + 0.18, 8);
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

  // Walls (cutout for front doorway)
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

  // Interior wainscoting trim & ceiling rafters
  const wainscotBack = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, 0.92, 0.08), darkWoodMat);
  wainscotBack.position.set(0, 0.54, -D / 2 + 0.16);
  const wainscotL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, D - 0.3), darkWoodMat);
  wainscotL.position.set(-W / 2 + 0.16, 0.54, 0);
  const wainscotR = wainscotL.clone();
  wainscotR.position.x = W / 2 - 0.16;
  group.add(wainscotBack, wainscotL, wainscotR);

  [-2.3, 0, 2.3].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.22, 0.24), trimMat);
    beam.position.set(0, H - 0.14, bz);
    group.add(beam);
  });

  // Door frame & hinges
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.44, 0.22, T + 0.18), trimMat);
  lintel.position.set(0, DOOR_H + 0.08, D / 2);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.18, DOOR_H, T + 0.14), trimMat);
  jambL.position.set(-DOOR_W / 2 - 0.08, DOOR_H / 2, D / 2);
  const jambR = jambL.clone();
  jambR.position.x = DOOR_W / 2 + 0.08;
  group.add(lintel, jambL, jambR);

  // Framed Glowing Windows + Curtains Inside
  const curtainMat = new THREE.MeshStandardMaterial({ color: style.curtainColor, roughness: 0.92 });
  const makeWindow = (x: number, y: number, z: number, ry = 0, withCurtains = false) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.34, 0.18), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.1, 0.2), glowMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.22), trimMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.14, 0.22), trimMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 0.28), trimMat);
    sill.position.y = -0.68;
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.09, 0.2), snowMat);
    sillSnow.position.set(0, -0.58, 0.09);
    wg.add(frame, pane, crossH, crossV, sill, sillSnow);

    if (withCurtains) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.72, 6), brassMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 0.72, -0.2);
      const cL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.32, 0.08), curtainMat);
      cL.position.set(-0.62, 0.02, -0.2);
      const cR = cL.clone();
      cR.position.x = 0.62;
      wg.add(rod, cL, cR);
    }

    wg.position.set(x, y, z);
    wg.rotation.y = ry;
    return wg;
  };
  group.add(
    makeWindow(-2.65, 2.3, D / 2 + 0.08, 0, true),
    makeWindow(2.65, 2.3, D / 2 + 0.08, 0, true),
    makeWindow(-W / 2 - 0.08, 2.3, 0.4, -Math.PI / 2, true),
    makeWindow(W / 2 + 0.08, 2.3, 0.4, Math.PI / 2, true),
    makeWindow(-2.55, 2.3, -D / 2 - 0.08, Math.PI, false),
    makeWindow(2.55, 2.3, -D / 2 - 0.08, Math.PI, false)
  );

  // Hinged 3D Entrance Door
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
  // Visible hinges
  [0.55, 1.85].forEach((hy) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), brassMat);
    hinge.position.set(0.02, hy, 0.08);
    doorPivot.add(hinge);
  });
  doorPivot.add(doorPane, handleOut, handleIn);
  group.add(doorPivot);

  // Warm porch lantern
  const porchLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), glowMat);
  porchLantern.position.set(DOOR_W / 2 + 0.58, 2.7, D / 2 + 0.36);
  group.add(porchLantern);

  // Snow-Blanketed Gabled Roof + Shingles + Icicles Hanging from Eaves
  const roofGroup = new THREE.Group();
  const slopeW = W + 1.25;
  const slopeL = 5.1;
  const roofAngle = 0.56;
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.26, slopeL), darkWoodMat);
  leftSlope.position.set(0, H + 1.28, -1.88);
  leftSlope.rotation.x = -roofAngle;
  leftSlope.castShadow = true;
  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.26, slopeL), darkWoodMat);
  rightSlope.position.set(0, H + 1.28, 1.88);
  rightSlope.rotation.x = roofAngle;
  rightSlope.castShadow = true;

  const snowLeft = new THREE.Mesh(new THREE.BoxGeometry(slopeW + 0.16, 0.3, slopeL + 0.12), snowMat);
  snowLeft.position.set(0, H + 1.56, -1.92);
  snowLeft.rotation.x = -roofAngle;
  const snowRight = new THREE.Mesh(new THREE.BoxGeometry(slopeW + 0.16, 0.3, slopeL + 0.12), snowMat);
  snowRight.position.set(0, H + 1.56, 1.92);
  snowRight.rotation.x = roofAngle;

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, slopeW + 0.18, 8), snowMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, H + 2.6, 0);

  const gableGeo = new THREE.ConeGeometry(3.7, 2.55, 4);
  const gableL = new THREE.Mesh(gableGeo, wallMat);
  gableL.rotation.y = Math.PI / 4;
  gableL.scale.set(0.08, 1, 1.48);
  gableL.position.set(-W / 2 + 0.12, H + 1.25, 0);
  const gableR = gableL.clone();
  gableR.position.x = W / 2 - 0.12;

  // Hanging Icicles along front & back eaves
  for (let i = -4; i <= 4; i++) {
    const icH = 0.28 + ((Math.abs(i * 37) % 5) * 0.08);
    const icF = new THREE.Mesh(new THREE.ConeGeometry(0.045, icH, 5), icicleMat);
    icF.rotation.x = Math.PI;
    icF.position.set(i * 0.98, H - 0.16 - icH * 0.35, D / 2 + 0.28);
    const icB = icF.clone();
    icB.position.z = -(D / 2 + 0.28);
    roofGroup.add(icF, icB);
  }

  roofGroup.add(leftSlope, rightSlope, snowLeft, snowRight, ridge, gableL, gableR);
  group.add(roofGroup);

  // Stone Chimney & Rising Smoke Puffs
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.55, 1.05), stoneMat);
  chim.position.set(2.4, H + 2.15, -1.7);
  chim.castShadow = true;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.22, 1.28), snowMat);
  chimCap.position.set(2.4, H + 3.48, -1.7);
  group.add(chim, chimCap);

  const smokePuffs: SmokePuff[] = [];
  const smokeGeo = new THREE.SphereGeometry(0.36, 8, 6);
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0.42 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
    puff.position.set(2.4, H + 3.8 + i * 0.85, -1.7);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.25, speed: 0.22 + i * 0.02, baseX: 2.4, baseZ: -1.7 });
  }

  // Snowdrifts hugging exterior foundation
  [
    [-3.75, D / 2 + 0.26, 1.25],
    [3.65, D / 2 + 0.28, 1.15],
    [-W / 2 - 0.36, -1.6, 1.35],
    [W / 2 + 0.36, 1.4, 1.2],
  ].forEach(([dx, dz, s]) => {
    const drift = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 7), snowMat);
    drift.scale.set(1.3, 0.34, 0.85);
    drift.position.set(dx, 0.08, dz);
    group.add(drift);
  });

  // =========================================================================
  // INTERIOR BEDROOM, OPENABLE WARDROBE, BOOKS & INTERACTIVE LAMP
  // =========================================================================
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 0.04, 26),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.96 })
  );
  rug.position.set(0, 0.14, 0.35);
  const rugInner = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: 0xf7e3d4, roughness: 0.96 })
  );
  rugInner.position.set(0, 0.14, 0.35);
  group.add(rug, rugInner);

  // Back stone fireplace with logs & multi-layered flame
  const fpBody = new THREE.Mesh(new THREE.BoxGeometry(2.45, 3.7, 0.9), stoneMat);
  fpBody.position.set(0, 1.85, -D / 2 + 0.56);
  const fpMantel = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.18, 1.1), trimMat);
  fpMantel.position.set(0, 1.88, -D / 2 + 0.62);
  const fpDark = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.62), new THREE.MeshStandardMaterial({ color: 0x1a1414 }));
  fpDark.position.set(0, 0.68, -D / 2 + 0.72);
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), trimMat);
  log1.rotation.z = Math.PI / 2;
  log1.position.set(0, 0.25, -D / 2 + 0.76);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.92, 8), new THREE.MeshBasicMaterial({ color: 0xff8c2b }));
  flame.position.set(0, 0.65, -D / 2 + 0.76);
  const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 7), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  flameCore.position.set(0, 0.55, -D / 2 + 0.78);
  const indoorLight = new THREE.PointLight(0xffad52, 6.8, 14, 1.35);
  indoorLight.position.set(0, 2.8, -0.2);
  group.add(fpBody, fpMantel, fpDark, log1, flame, flameCore, indoorLight);

  // Hanging ceiling lantern
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6), trimMat);
  cord.position.set(0, H - 0.55, 0.35);
  const ceilOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), glowMat);
  ceilOrb.position.set(0, H - 1.05, 0.35);
  group.add(cord, ceilOrb);

  // --- DETAILED BED (4 legs, frame, headboard, thick mattress, white cover, pillow, folded blanket, heart pillow) ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.9, 0.13, -1.9);
  const legGeo = new THREE.BoxGeometry(0.14, 0.28, 0.14);
  [
    [-0.78, -1.1],
    [0.78, -1.1],
    [-0.78, 1.1],
    [0.78, 1.1],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, trimMat);
    leg.position.set(lx, 0.14, lz);
    bedGroup.add(leg);
  });
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 2.48), trimMat);
  bedBase.position.y = 0.28;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.18, 0.16), darkWoodMat);
  headboard.position.set(0, 0.78, -1.18);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.24, 2.28),
    new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.94 })
  );
  mattress.position.set(0, 0.46, 0.02);
  const quilt = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.14, 1.56),
    new THREE.MeshStandardMaterial({ color: style.quiltColor, roughness: 0.92 })
  );
  quilt.position.set(0, 0.56, 0.36);
  // Folded blanket cuff
  const fold = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.16, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.95 })
  );
  fold.position.set(0, 0.6, -0.34);
  // Soft white pillow
  const pillow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 })
  );
  pillow.scale.set(1.45, 0.34, 0.72);
  pillow.position.set(0, 0.64, -0.78);
  // Cute heart-shaped accent pillow
  const heartPillMat = new THREE.MeshStandardMaterial({ color: 0xff85b3, roughness: 0.88 });
  const hpL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), heartPillMat);
  hpL.position.set(-0.08, 0.74, -0.44);
  const hpR = hpL.clone();
  hpR.position.x = 0.08;
  const hpTip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.26, 10), heartPillMat);
  hpTip.rotation.x = Math.PI;
  hpTip.position.set(0, 0.66, -0.44);
  bedGroup.add(bedBase, headboard, mattress, quilt, fold, pillow, hpL, hpR, hpTip);
  group.add(bedGroup);

  // --- BEDSIDE TABLE + SWITCHABLE LAMP + MINI CLOCK + BOOK ---
  const bedside = new THREE.Group();
  bedside.position.set(-1.55, 0.13, -2.55);
  const bsBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.56), darkWoodMat);
  bsBody.position.y = 0.32;
  const drawer1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.04), wallMat);
  drawer1.position.set(0, 0.44, 0.29);
  const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), brassMat);
  knob1.position.set(0, 0.44, 0.32);
  const drawer2 = drawer1.clone();
  drawer2.position.y = 0.18;
  const knob2 = knob1.clone();
  knob2.position.y = 0.18;

  // Switchable Bedside Lamp
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 10), brassMat);
  lampBase.position.set(-0.14, 0.75, -0.06);
  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b3,
    emissive: 0xffa838,
    emissiveIntensity: 1.5,
    roughness: 0.45,
  });
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.22, 12), lampShadeMat);
  lampShade.position.set(-0.14, 0.96, -0.06);
  const lampLight = new THREE.PointLight(0xffb85c, 4.2, 7.5, 1.4);
  lampLight.position.set(-0.14, 0.98, 0.05);

  // Miniature Clock
  const clockCase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12), brassMat);
  clockCase.rotation.x = Math.PI / 2;
  clockCase.position.set(0.18, 0.73, -0.08);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  clockFace.position.set(0.18, 0.73, -0.052);

  // Book resting flat on bedside table
  const bsBook = createDetailedBook(0.24, 0.3, 0.06, 0x4a90d9);
  bsBook.rotation.x = -Math.PI / 2;
  bsBook.position.set(0.1, 0.67, 0.12);

  bedside.add(bsBody, drawer1, knob1, drawer2, knob2, lampBase, lampShade, lampLight, clockCase, clockFace, bsBook);
  group.add(bedside);

  // --- OPENABLE WOODEN WARDROBE + CLOTHES + INTERACTIVE 3D BOOKS ---
  const wardrobe = new THREE.Group();
  wardrobe.position.set(2.9, 0.13, -D / 2 + 0.56);
  const ww = 1.85;
  const wh = 2.48;
  const wd = 0.76;

  // Back, sides, top, bottom panels (hollow inside!)
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.08), darkWoodMat);
  wBack.position.set(0, wh / 2, -wd / 2 + 0.04);
  const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, wh, wd), darkWoodMat);
  wLeft.position.set(-ww / 2 + 0.04, wh / 2, 0);
  const wRight = wLeft.clone();
  wRight.position.x = ww / 2 - 0.04;
  const wTop = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.14, 0.12, wd + 0.12), trimMat);
  wTop.position.set(0, wh, 0.02);
  const wBot = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.08, 0.12, wd + 0.08), trimMat);
  wBot.position.set(0, 0.06, 0.02);

  // Interior wooden shelves & hanging rail
  const wShelfMid = new THREE.Mesh(new THREE.BoxGeometry(ww - 0.16, 0.06, wd - 0.14), wallMat);
  wShelfMid.position.set(0, 0.88, -0.02);
  const wShelfLow = wShelfMid.clone();
  wShelfLow.position.y = 0.48;
  const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, ww - 0.2, 8), brassMat);
  railBar.rotation.z = Math.PI / 2;
  railBar.position.set(0, 2.08, 0);

  // Hanging coats & scarves inside upper wardrobe
  [
    [-0.5, 0x3b6ea5],
    [-0.18, 0xf07ba5],
    [0.14, 0x6ba87d],
  ].forEach(([cx, col]) => {
    const coat = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.92, 0.34),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
    );
    coat.position.set(cx, 1.56, 0);
    wardrobe.add(coat);
  });

  // Folded clothes stacks on bottom shelf
  [
    [0.52, 0.56, 0xffe08a],
    [0.52, 0.65, 0xff9bc2],
    [0.52, 0.74, 0x89c4f4],
  ].forEach(([fx, fy, col]) => {
    const fc = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.38),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 })
    );
    fc.position.set(fx, fy, -0.02);
    wardrobe.add(fc);
  });

  // Individual 3D Books inside wardrobe on middle shelf!
  const bookSpecs: Array<[number, number, number, number, number]> = [
    [-0.64, 0.22, 0.32, 0.075, 0xe85d75],
    [-0.55, 0.2, 0.28, 0.068, 0x4ea8de],
    [-0.46, 0.24, 0.34, 0.08, 0xffe066],
    [-0.36, 0.21, 0.3, 0.072, 0x70e0a0],
    [-0.25, 0.23, 0.31, 0.082, 0xc792ff],
  ];
  let featuredBook: THREE.Group | null = null;
  bookSpecs.forEach(([bx, bw, bh, bt, col], idx) => {
    const b = createDetailedBook(bw, bh, bt, col);
    b.position.set(bx, 0.91 + bh / 2, 0.04);
    b.rotation.y = Math.PI / 2; // Spine faces outward!
    wardrobe.add(b);
    if (idx === 2) featuredBook = b;
  });

  // Two Hinged Wardrobe Doors with Brass Handles
  const wDoorW = (ww - 0.16) / 2;
  const wLeftPivot = new THREE.Group();
  wLeftPivot.position.set(-ww / 2 + 0.08, 0.12, wd / 2);
  const wDoorL = new THREE.Mesh(new THREE.BoxGeometry(wDoorW, wh - 0.2, 0.07), wallMat);
  wDoorL.position.set(wDoorW / 2, (wh - 0.2) / 2, 0);
  const wHandleL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), brassMat);
  wHandleL.position.set(wDoorW - 0.12, 1.12, 0.06);
  wLeftPivot.add(wDoorL, wHandleL);

  const wRightPivot = new THREE.Group();
  wRightPivot.position.set(ww / 2 - 0.08, 0.12, wd / 2);
  const wDoorR = new THREE.Mesh(new THREE.BoxGeometry(wDoorW, wh - 0.2, 0.07), wallMat);
  wDoorR.position.set(-wDoorW / 2, (wh - 0.2) / 2, 0);
  const wHandleR = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), brassMat);
  wHandleR.position.set(-wDoorW + 0.12, 1.12, 0.06);
  wRightPivot.add(wDoorR, wHandleR);

  wardrobe.add(wBack, wLeft, wRight, wTop, wBot, wShelfMid, wShelfLow, railBar, wLeftPivot, wRightPivot);
  group.add(wardrobe);

  // Cozy Sofa + cushions (right wall)
  const sofaMat = new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.92 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 2.25), sofaMat);
  sofaBase.position.set(3.25, 0.34, 0.72);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 2.25), sofaMat);
  sofaBack.position.set(3.65, 0.72, 0.72);
  const cush1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), new THREE.MeshStandardMaterial({ color: 0xffd6e6, roughness: 0.9 }));
  cush1.position.set(3.4, 0.68, 0.02);
  const cush2 = cush1.clone();
  cush2.position.z = 1.42;
  group.add(sofaBase, sofaBack, cush1, cush2);

  // Small table + ceramic cup & plate + candle with animated flame (left side)
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.1, 18), wallMat);
  tableTop.position.set(-2.95, 0.84, 1.25);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.74, 10), trimMat);
  tableLeg.position.set(-2.95, 0.46, 1.25);
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.14, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  plate.position.set(-2.72, 0.91, 1.38);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.42 })
  );
  mug.position.set(-2.72, 1.0, 1.38);
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.065, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.7 })
  );
  candle.position.set(-3.16, 1.01, 1.12);
  const candleFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.036, 0.12, 6),
    new THREE.MeshBasicMaterial({ color: 0xffc44d })
  );
  candleFlame.position.set(-3.16, 1.19, 1.12);
  group.add(tableTop, tableLeg, plate, mug, candle, candleFlame);

  // Potted indoor mini pine
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.85 })
  );
  pot.position.set(3.35, 0.3, 2.75);
  const plant = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.85, 7),
    new THREE.MeshStandardMaterial({ color: 0x3b7d5e, roughness: 0.85 })
  );
  plant.position.set(3.35, 0.85, 2.75);
  group.add(pot, plant);

  // Framed aurora wall art & wall clock
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.94, 0.1), trimMat);
  artFrame.position.set(-2.5, 2.6, -D / 2 + 0.18);
  const artPic = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 0.74),
    new THREE.MeshBasicMaterial({ color: styleIndex === 1 ? 0x52d6be : 0xff9ec2 })
  );
  artPic.position.set(-2.5, 2.6, -D / 2 + 0.24);
  const wallClock = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), trimMat);
  wallClock.rotation.x = Math.PI / 2;
  wallClock.position.set(0, 3.05, -D / 2 + 0.2);
  const wcFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xfefefe }));
  wcFace.position.set(0, 3.05, -D / 2 + 0.25);
  group.add(artFrame, artPic, wallClock, wcFace);

  // Accurate World-Space Colliders
  const colliders: Collider[] = [
    makeLocalOBB(position, rotY, 1, 0, -D / 2, W / 2 + 0.08, T / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, -W / 2, 0, T / 2 + 0.08, D / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, W / 2, 0, T / 2 + 0.08, D / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, -(DOOR_W / 2 + frontSideW / 2), D / 2, frontSideW / 2, T / 2 + 0.08),
    makeLocalOBB(position, rotY, 1, DOOR_W / 2 + frontSideW / 2, D / 2, frontSideW / 2, T / 2 + 0.08),
    // Interior furniture colliders
    makeLocalOBB(position, rotY, 1, 0, -D / 2 + 0.56, 1.25, 0.48), // fireplace
    makeLocalOBB(position, rotY, 1, -2.9, -1.9, 0.92, 1.28), // bed
    makeLocalOBB(position, rotY, 1, -1.55, -2.55, 0.36, 0.3), // bedside table
    makeLocalOBB(position, rotY, 1, 2.9, -D / 2 + 0.56, 0.96, 0.42), // wardrobe
    makeLocalOBB(position, rotY, 1, 3.25, 0.72, 0.56, 1.15), // sofa
    makeLocalOBB(position, rotY, 1, -2.95, 1.25, 0.76, 0.76), // table
  ];

  // Dynamic hinged door collider
  const doorCollider = makeLocalOBB(position, rotY, 1, 0, D / 2, DOOR_W / 2, 0.18, {
    id,
    maxY: DOOR_H,
    active: true,
  });
  colliders.push(doorCollider);

  // Local -> world transform helper
  const cosN = Math.cos(-rotY);
  const sinN = Math.sin(-rotY);
  const cosP = Math.cos(rotY);
  const sinP = Math.sin(rotY);
  const toWorld = (lx: number, ly: number, lz: number) =>
    new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(position.x, 0, position.z));

  const doorInteractPos = toWorld(0, 0, D / 2 + 0.65);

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
  let wardrobeOpen = false;
  let wardrobeAngle = 0;
  let lampOn = true;
  let bookPulledOut = false;

  const subInteractables: CottageSubInteractable[] = [
    {
      id: `${id}_wardrobe`,
      kind: 'wardrobe',
      worldPos: toWorld(2.9, 0, -D / 2 + 1.35),
      radius: 1.85,
      getLabel: () => (wardrobeOpen ? 'E — Shkafni yopish' : 'E — Shkafni ochish'),
      trigger: () => {
        wardrobeOpen = !wardrobeOpen;
        if (!wardrobeOpen) bookPulledOut = false;
        return { wardrobeOpen };
      },
    },
    {
      id: `${id}_book`,
      kind: 'book',
      worldPos: toWorld(2.45, 0, -D / 2 + 1.65),
      radius: 1.5,
      getLabel: () => (wardrobeOpen ? 'E — Kitobni o‘qish' : ''),
      trigger: () => {
        if (!wardrobeOpen) return {};
        bookPulledOut = true;
        return { bookTitle: style.bookTitle, bookPages: style.bookPages };
      },
    },
    {
      id: `${id}_lamp`,
      kind: 'lamp',
      worldPos: toWorld(-1.55, 0, -1.75),
      radius: 1.45,
      getLabel: () => (lampOn ? 'E — Chiroqni o‘chirish' : 'E — Chiroqni yoqish'),
      trigger: () => {
        lampOn = !lampOn;
        lampLight.intensity = lampOn ? 4.2 : 0;
        lampShadeMat.emissiveIntensity = lampOn ? 1.5 : 0;
        return { lampOn };
      },
    },
  ];

  return {
    group,
    doorId: id,
    doorInteractPos,
    subInteractables,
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

      const wTarget = wardrobeOpen ? 1.85 : 0;
      wardrobeAngle = THREE.MathUtils.lerp(wardrobeAngle, wTarget, 1 - Math.exp(-8 * dt));
      wLeftPivot.rotation.y = -wardrobeAngle;
      wRightPivot.rotation.y = wardrobeAngle;

      if (featuredBook) {
        const tz = bookPulledOut ? 0.56 : 0.04;
        const tryRot = bookPulledOut ? 0 : Math.PI / 2;
        featuredBook.position.z = THREE.MathUtils.lerp(featuredBook.position.z, tz, 1 - Math.exp(-8 * dt));
        featuredBook.rotation.y = THREE.MathUtils.lerp(featuredBook.rotation.y, tryRot, 1 - Math.exp(-8 * dt));
      }

      flame.scale.y = 0.86 + Math.sin(elapsed * 13 + styleIndex) * 0.22;
      flameCore.scale.y = 0.82 + Math.cos(elapsed * 15 + styleIndex) * 0.24;
      candleFlame.scale.y = 0.85 + Math.sin(elapsed * 17 + styleIndex) * 0.25;
      indoorLight.intensity = 6.2 + Math.sin(elapsed * 9 + styleIndex) * 0.85;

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

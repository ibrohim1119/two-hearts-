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
 * Builds a real, enterable 3D wooden cottage with:
 * - Plank walls with corner posts and real doorway opening
 * - Thick snow-blanketed gabled roof + stone chimney with animated smoke
 * - Warm glowing framed windows
 * - Real hinged 3D door with brass handle (synced across multiplayer)
 * - Full cozy interior (wood floor, rug, fireplace with flickering fire, bed, table, sofa, lamp, painting)
 * - Accurate wall/furniture/door colliders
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

  const W = 5.4; // outer width
  const D = 4.6; // outer depth
  const H = 3.1; // wall height
  const T = 0.24; // wall thickness
  const DOOR_W = 1.48;
  const DOOR_H = 2.15;

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: style.wallTint,
    roughness: 0.82,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodDarkMap,
    color: style.roofTint,
    roughness: 0.85,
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

  // ── Foundation & Porch Steps ───────────────────────────────────────────
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.22, D + 0.3), stoneMat);
  foundation.position.y = -0.02;
  foundation.receiveShadow = true;
  group.add(foundation);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.14, D - 0.1), wallMat);
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  group.add(floor);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.0), darkWoodMat);
  porch.position.set(0, 0.04, D / 2 + 0.45);
  porch.receiveShadow = true;
  group.add(porch);

  // Corner log pillars
  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.2, H + 0.1, 8);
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

  // ── Walls (real cutout for front doorway) ──────────────────────────────
  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), wallMat);
  backWall.position.set(0, H / 2, -D / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left & Right walls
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

  // Front wall split around doorway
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

  // Door frame trim
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.36, 0.18, T + 0.16), trimMat);
  lintel.position.set(0, DOOR_H + 0.05, D / 2);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.16, DOOR_H, T + 0.12), trimMat);
  jambL.position.set(-DOOR_W / 2 - 0.06, DOOR_H / 2, D / 2);
  const jambR = jambL.clone();
  jambR.position.x = DOOR_W / 2 + 0.06;
  group.add(lintel, jambL, jambR);

  // ── Framed Glowing Windows ─────────────────────────────────────────────
  const makeWindow = (x: number, y: number, z: number, ry = 0) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.02, 0.16), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.8, 0.18), glowMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.07, 0.2), trimMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.84, 0.2), trimMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 0.26), trimMat);
    sill.position.y = -0.5;
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.18), snowMat);
    sillSnow.position.set(0, -0.42, 0.08);
    wg.add(frame, pane, crossH, crossV, sill, sillSnow);
    wg.position.set(x, y, z);
    wg.rotation.y = ry;
    return wg;
  };
  group.add(
    makeWindow(-1.72, 1.72, D / 2 + 0.06, 0),
    makeWindow(1.72, 1.72, D / 2 + 0.06, 0),
    makeWindow(-W / 2 - 0.06, 1.72, 0.3, -Math.PI / 2),
    makeWindow(W / 2 + 0.06, 1.72, 0.3, Math.PI / 2)
  );

  // ── Hinged 3D Door (swings smoothly around left hinge) ─────────────────
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-DOOR_W / 2 + 0.02, 0.08, D / 2);
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(DOOR_W - 0.04, DOOR_H - 0.1, 0.12),
    new THREE.MeshStandardMaterial({ map: textures.woodDarkMap, color: style.doorTint, roughness: 0.72 })
  );
  doorMesh.position.set((DOOR_W - 0.04) / 2, (DOOR_H - 0.1) / 2, 0);
  doorMesh.castShadow = true;
  doorPivot.add(doorMesh);

  // Decorative recessed panel & small window on door
  const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.14), glowMat);
  doorPane.position.set((DOOR_W - 0.04) / 2, 1.48, 0);
  const handleOut = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), brassMat);
  handleOut.position.set(DOOR_W - 0.22, 1.0, 0.1);
  const handleIn = handleOut.clone();
  handleIn.position.z = -0.1;
  doorPivot.add(doorPane, handleOut, handleIn);
  group.add(doorPivot);

  // Door warm porch lantern
  const porchLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), glowMat);
  porchLantern.position.set(DOOR_W / 2 + 0.4, 2.25, D / 2 + 0.24);
  group.add(porchLantern);

  // ── Snow-Blanketed Gabled Roof ─────────────────────────────────────────
  const roofGroup = new THREE.Group();
  const slopeW = W + 0.9;
  const slopeL = 3.15;
  const roofAngle = 0.6;
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.22, slopeL), darkWoodMat);
  leftSlope.position.set(0, H + 0.85, -1.15);
  leftSlope.rotation.x = -roofAngle;
  leftSlope.castShadow = true;
  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.22, slopeL), darkWoodMat);
  rightSlope.position.set(0, H + 0.85, 1.15);
  rightSlope.rotation.x = roofAngle;
  rightSlope.castShadow = true;

  const snowLeft = new THREE.Mesh(new THREE.BoxGeometry(slopeW + 0.12, 0.24, slopeL + 0.08), snowMat);
  snowLeft.position.set(0, H + 1.06, -1.18);
  snowLeft.rotation.x = -roofAngle;
  const snowRight = new THREE.Mesh(new THREE.BoxGeometry(slopeW + 0.12, 0.24, slopeL + 0.08), snowMat);
  snowRight.position.set(0, H + 1.06, 1.18);
  snowRight.rotation.x = roofAngle;

  // Ridge cap
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, slopeW + 0.1, 8), snowMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, H + 1.72, 0);

  // Gable triangles (front/back roof ends)
  const gableGeo = new THREE.ConeGeometry(2.35, 1.65, 4);
  const gableL = new THREE.Mesh(gableGeo, wallMat);
  gableL.rotation.y = Math.PI / 4;
  gableL.scale.set(0.08, 1, 1.38);
  gableL.position.set(-W / 2 + 0.1, H + 0.82, 0);
  const gableR = gableL.clone();
  gableR.position.x = W / 2 - 0.1;

  roofGroup.add(leftSlope, rightSlope, snowLeft, snowRight, ridge, gableL, gableR);
  group.add(roofGroup);

  // ── Stone Chimney & Rising Smoke Puffs ─────────────────────────────────
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.9, 0.76), stoneMat);
  chim.position.set(1.45, H + 1.5, -1.1);
  chim.castShadow = true;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.18, 0.94), snowMat);
  chimCap.position.set(1.45, H + 2.48, -1.1);
  group.add(chim, chimCap);

  const smokePuffs: SmokePuff[] = [];
  const smokeGeo = new THREE.SphereGeometry(0.28, 8, 6);
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0.42 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
    puff.position.set(1.45, H + 2.8 + i * 0.7, -1.1);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.25, speed: 0.24 + i * 0.02, baseX: 1.45, baseZ: -1.1 });
  }

  // Snow drifts hugging cottage base
  [
    [-2.4, D / 2 + 0.18, 0.95],
    [2.3, D / 2 + 0.22, 0.85],
    [-W / 2 - 0.25, -1.2, 1.05],
    [W / 2 + 0.25, 1.1, 0.9],
  ].forEach(([dx, dz, s]) => {
    const drift = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 7), snowMat);
    drift.scale.set(1.3, 0.36, 0.85);
    drift.position.set(dx, 0.08, dz);
    group.add(drift);
  });

  // ── Full Cozy Interior ─────────────────────────────────────────────────
  // Warm indoor rug
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 0.04, 18),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.95 })
  );
  rug.position.set(0, 0.14, 0.25);
  group.add(rug);

  // Back stone fireplace with flickering fire
  const fpBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.65), stoneMat);
  fpBody.position.set(0, 1.25, -D / 2 + 0.42);
  const fpDark = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.5), new THREE.MeshStandardMaterial({ color: 0x1a1414 }));
  fpDark.position.set(0, 0.52, -D / 2 + 0.56);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.62, 7),
    new THREE.MeshBasicMaterial({ color: 0xff8c2b })
  );
  flame.position.set(0, 0.48, -D / 2 + 0.56);
  const indoorLight = new THREE.PointLight(0xffad52, 4.8, 9.5, 1.5);
  indoorLight.position.set(0, 1.85, -0.4);
  group.add(fpBody, fpDark, flame, indoorLight);

  // Cozy bed on left inside wall
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.32, 1.75), trimMat);
  bedFrame.position.set(-1.82, 0.28, -1.05);
  const quilt = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.2, 1.38),
    new THREE.MeshStandardMaterial({ color: style.quiltColor, roughness: 0.92 })
  );
  quilt.position.set(-1.82, 0.48, -0.9);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.15, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 })
  );
  pillow.position.set(-1.82, 0.52, -1.62);
  group.add(bedFrame, quilt, pillow);

  // Small table + lamp on right inside wall
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.1, 0.8), wallMat);
  tableTop.position.set(1.85, 0.68, -0.8);
  const tableLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.16), trimMat);
  tableLeg.position.set(1.85, 0.38, -0.8);
  const lampOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glowMat);
  lampOrb.position.set(1.85, 0.92, -0.8);
  group.add(tableTop, tableLeg, lampOrb);

  // Cozy little sofa near right wall
  const sofaBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.36, 1.45),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.92 })
  );
  sofaBase.position.set(2.05, 0.3, 0.9);
  const sofaBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.5, 1.45),
    new THREE.MeshStandardMaterial({ color: style.rugColor, roughness: 0.92 })
  );
  sofaBack.position.set(2.33, 0.62, 0.9);
  group.add(sofaBase, sofaBack);

  // Framed wall art
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.08), trimMat);
  artFrame.position.set(-1.75, 1.85, -D / 2 + 0.16);
  const artPic = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.52),
    new THREE.MeshBasicMaterial({ color: styleIndex === 1 ? 0x52d6be : 0xff9ec2 })
  );
  artPic.position.set(-1.75, 1.85, -D / 2 + 0.21);
  group.add(artFrame, artPic);

  // ── Accurate World-Space Colliders ─────────────────────────────────────
  const colliders: Collider[] = [
    // Back wall
    makeLocalOBB(position, rotY, 1, 0, -D / 2, W / 2 + 0.05, T / 2 + 0.06),
    // Left wall
    makeLocalOBB(position, rotY, 1, -W / 2, 0, T / 2 + 0.06, D / 2 + 0.05),
    // Right wall
    makeLocalOBB(position, rotY, 1, W / 2, 0, T / 2 + 0.06, D / 2 + 0.05),
    // Front wall left & right of doorway
    makeLocalOBB(position, rotY, 1, -(DOOR_W / 2 + frontSideW / 2), D / 2, frontSideW / 2, T / 2 + 0.06),
    makeLocalOBB(position, rotY, 1, DOOR_W / 2 + frontSideW / 2, D / 2, frontSideW / 2, T / 2 + 0.06),
    // Interior fireplace
    makeLocalOBB(position, rotY, 1, 0, -D / 2 + 0.42, 0.8, 0.35),
    // Interior bed
    makeLocalOBB(position, rotY, 1, -1.82, -1.05, 0.62, 0.9),
    // Interior table
    makeLocalOBB(position, rotY, 1, 1.85, -0.8, 0.55, 0.42),
    // Interior sofa
    makeLocalOBB(position, rotY, 1, 2.05, 0.9, 0.42, 0.72),
  ];

  // Dynamic hinged door collider (blocks passage when closed, allows walking inside when open!)
  const doorCollider = makeLocalOBB(position, rotY, 1, 0, D / 2, DOOR_W / 2, 0.16, {
    id,
    maxY: DOOR_H,
    active: true,
  });
  colliders.push(doorCollider);

  // World position right in front of the door for interaction prompt
  const doorLocal = new THREE.Vector3(0, 0, D / 2 + 0.45);
  const doorInteractPos = doorLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(position.x, 0, position.z));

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
    update: (elapsed: number, dt: number) => {
      // Smooth hinged door swing (~98° inward/outward clear of frame)
      const targetAngle = openState ? -1.7 : 0;
      currentAngle = THREE.MathUtils.lerp(currentAngle, targetAngle, 1 - Math.exp(-9 * dt));
      doorPivot.rotation.y = currentAngle;

      // Flickering indoor fire
      flame.scale.y = 0.86 + Math.sin(elapsed * 13 + styleIndex) * 0.22;
      indoorLight.intensity = 4.4 + Math.sin(elapsed * 9 + styleIndex) * 0.7;

      // Rising chimney smoke
      smokePuffs.forEach((p, idx) => {
        const cycle = (p.phase + elapsed * p.speed) % 1;
        p.mesh.position.y = H + 2.6 + cycle * 2.8;
        p.mesh.position.x = p.baseX + Math.sin(elapsed * 1.1 + idx) * 0.25 * cycle;
        p.mesh.position.z = p.baseZ + Math.cos(elapsed * 0.9 + idx) * 0.2 * cycle;
        const sc = 0.55 + cycle * 1.25;
        p.mesh.scale.setScalar(sc);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.42;
      });
    },
  };
}

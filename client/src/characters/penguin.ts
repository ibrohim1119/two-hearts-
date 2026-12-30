import * as THREE from 'three';
import { AnimationState, CosmeticLoadout, PenguinRole } from '@shared/types';
import { COSMETICS } from '@shared/chapters';
import { TextureBundle } from '../engine/textures';

export interface PenguinRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  scarfNeck: THREE.Mesh;
  scarfTailSegments: THREE.Group[];
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  hatGroup: THREE.Group;
  accessoryGroup: THREE.Group;
  nameTag?: THREE.Sprite;
  role: PenguinRole;
  currentAnim: AnimationState;
  animTime: number;
  blinkTimer: number;
  isBlinking: boolean;
  scarfSway: number;
  applyCosmetics: (loadout: CosmeticLoadout) => void;
  setNameTag: (name: string) => void;
  update: (dt: number, elapsed: number, anim: AnimationState, speed?: number) => void;
}

function makeSnowflakeEmblem(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf4faff,
    emissive: 0x99ccff,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.018), mat);
    bar.rotation.z = (i * Math.PI) / 3;
    g.add(bar);
  }
  return g;
}

function makeBlossomFlower(colorHex = 0xff8fb8, centerHex = 0xffd966): THREE.Group {
  const flower = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.5,
    emissive: colorHex,
    emissiveIntensity: 0.14,
  });
  const centerMat = new THREE.MeshStandardMaterial({
    color: centerHex,
    roughness: 0.4,
    emissive: 0xffaa22,
    emissiveIntensity: 0.2,
  });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), petalMat);
    petal.scale.set(1.0, 0.45, 0.8);
    petal.position.set(Math.cos(angle) * 0.062, Math.sin(angle) * 0.062, 0);
    petal.rotation.z = angle;
    flower.add(petal);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), centerMat);
  core.position.z = 0.015;
  flower.add(core);
  return flower;
}

function makeBeanie(colorHex: string, pomHex = '#ffffff'): THREE.Group {
  const g = new THREE.Group();
  const knitMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: pomHex, roughness: 0.9 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), knitMat);
  dome.scale.set(1.06, 0.92, 1.04);
  dome.position.y = 0.12;
  g.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.052, 10, 20), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.12;
  g.add(rim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), rimMat);
  pom.position.set(0, 0.39, -0.02);
  g.add(pom);
  return g;
}

function makeCrown(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    metalness: 0.72,
    roughness: 0.25,
    emissive: 0xffa822,
    emissiveIntensity: 0.25,
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.09, 16, 1, true), goldMat);
  band.position.y = 0.3;
  g.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 6), goldMat);
    spike.position.set(Math.cos(a) * 0.14, 0.38, Math.sin(a) * 0.14);
    g.add(spike);
  }
  return g;
}

function makeBow(colorHex = 0xe04f7b): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55 });
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat);
  l.scale.set(1.2, 0.75, 0.45);
  l.position.set(-0.06, 0, 0);
  const r = l.clone();
  r.position.x = 0.06;
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mat);
  g.add(l, r, c);
  return g;
}

function makeGlasses(): THREE.Group {
  const g = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.7, roughness: 0.3 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xc2f0ff,
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
  });
  [-0.105, 0.105].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.01, 8, 18), rimMat);
    rim.position.set(x, 0.02, 0.27);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.064, 16), lensMat);
    lens.position.set(x, 0.02, 0.27);
    g.add(rim, lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.012), rimMat);
  bridge.position.set(0, 0.02, 0.27);
  g.add(bridge);
  return g;
}

function createNameTagSprite(name: string, role: PenguinRole): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  // Soft pill background
  ctx.fillStyle = role === 'male' ? 'rgba(32, 62, 108, 0.68)' : 'rgba(130, 52, 86, 0.68)';
  ctx.beginPath();
  ctx.roundRect(24, 12, 208, 40, 20);
  ctx.fill();
  ctx.strokeStyle = role === 'male' ? 'rgba(155, 205, 255, 0.75)' : 'rgba(255, 190, 218, 0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 14), 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.4, 0.35, 1);
  sprite.position.set(0, 1.92, 0);
  return sprite;
}

export function createPenguin(role: PenguinRole, textures: TextureBundle, name?: string): PenguinRig {
  const isFemale = role === 'female';
  const root = new THREE.Group();
  const baseScale = isFemale ? 0.94 : 1.03;
  root.scale.set(isFemale ? 0.97 : baseScale, baseScale, isFemale ? 0.97 : baseScale);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.56;
  root.add(bodyPivot);

  const featherColor = isFemale ? 0x2b3344 : 0x222936;
  const bellyColor = isFemale ? 0xfffaf0 : 0xf4f8ff;

  const featherMat = new THREE.MeshStandardMaterial({
    color: featherColor,
    roughness: 0.62,
    metalness: 0.04,
    bumpMap: textures.featherMap,
    bumpScale: 0.015,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: bellyColor,
    roughness: 0.72,
    metalness: 0.02,
    bumpMap: textures.featherMap,
    bumpScale: 0.01,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xff943d : 0xf58624,
    roughness: 0.35,
    metalness: 0.05,
  });
  const footMat = new THREE.MeshStandardMaterial({
    color: 0xf48b2d,
    roughness: 0.48,
  });

  // Plump pear-shaped sculpted torso with soft plush chest
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.43, 28, 22), featherMat);
  torso.scale.set(isFemale ? 1.0 : 0.97, 1.26, 0.96);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  const chestTransition = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), featherMat);
  chestTransition.scale.set(0.95, 0.8, 0.9);
  chestTransition.position.set(0, 0.26, 0.02);
  bodyPivot.add(chestTransition);

  // Soft white belly patch curving smoothly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), bellyMat);
  belly.scale.set(0.88, 1.14, 0.64);
  belly.position.set(0, -0.05, 0.2);
  belly.receiveShadow = true;
  bodyPivot.add(belly);

  // Cute rounded tail tuft
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), featherMat);
  tail.scale.set(0.95, 0.85, 1.55);
  tail.rotation.x = 0.28;
  tail.position.set(0, -0.32, -0.36);
  bodyPivot.add(tail);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0.04);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 26, 22), featherMat);
  head.scale.set(1.07, 0.99, 1.04);
  head.castShadow = true;
  headGroup.add(head);

  // Sweet heart-like pale face mask
  const faceMaskL = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), bellyMat);
  faceMaskL.scale.set(0.98, 1.12, 0.58);
  faceMaskL.position.set(-0.1, -0.015, 0.22);
  headGroup.add(faceMaskL);
  const faceMaskR = faceMaskL.clone();
  faceMaskR.position.x = 0.1;
  headGroup.add(faceMaskR);

  // Rosy subtle cheeks
  const cheekMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xff9ec2 : 0xffb3a0,
    transparent: true,
    opacity: isFemale ? 0.62 : 0.36,
    roughness: 0.9,
  });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), cheekMat);
  cheekL.scale.set(1.25, 0.72, 0.42);
  cheekL.position.set(-0.19, -0.06, 0.258);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.19;
  headGroup.add(cheekL, cheekR);

  // Expressive glossy eyes with subtle rim & dual catchlights
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b101c, roughness: 0.05, metalness: 0.15 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x2f2544 : 0x1b2b48,
    roughness: 0.12,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const makeEye = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.122, 0.048, 0.268);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.072 : 0.066, 14, 12), irisMat);
    iris.scale.set(1, 1.08, 0.62);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.063 : 0.057, 14, 12), eyeMat);
    ball.scale.set(1, 1.08, 0.72);
    ball.position.z = 0.008;
    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), glintMat);
    glint1.position.set(side * -0.017, 0.024, 0.042);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), glintMat);
    glint2.position.set(side * 0.017, -0.016, 0.043);
    eg.add(iris, ball, glint1, glint2);
    return eg;
  };
  headGroup.add(makeEye(-1), makeEye(1));

  // Eyelids for blinking
  const lidGeo = new THREE.SphereGeometry(0.068, 12, 8);
  const leftEyelid = new THREE.Mesh(lidGeo, bellyMat);
  leftEyelid.position.set(-0.115, 0.05, 0.256);
  leftEyelid.scale.set(1.02, 0.01, 0.78);
  const rightEyelid = leftEyelid.clone();
  rightEyelid.position.x = 0.115;
  headGroup.add(leftEyelid, rightEyelid);

  // Subtle expressive eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.7 });
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), browMat);
  leftBrow.position.set(-0.115, 0.125, 0.27);
  leftBrow.rotation.z = isFemale ? 0.18 : 0.08;
  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), browMat);
  rightBrow.position.set(0.115, 0.125, 0.27);
  rightBrow.rotation.z = isFemale ? -0.18 : -0.08;
  headGroup.add(leftBrow, rightBrow);

  // Curved cute orange beak
  const beakTop = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 14), beakMat);
  beakTop.rotation.x = Math.PI * 0.56;
  beakTop.scale.set(1.15, 1.0, 0.68);
  beakTop.position.set(0, -0.035, 0.34);
  const beakBot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), beakMat);
  beakBot.scale.set(1.05, 0.55, 1.25);
  beakBot.position.set(0, -0.075, 0.3);
  headGroup.add(beakTop, beakBot);

  // Hat & Accessory sockets
  const hatGroup = new THREE.Group();
  headGroup.add(hatGroup);
  const accessoryGroup = new THREE.Group();
  headGroup.add(accessoryGroup);

  // Wings / Flippers
  const makeWing = (side: -1 | 1) => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.39, 0.16, 0.02);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), featherMat);
    wing.scale.set(0.55, 2.35, 1.05);
    wing.position.set(side * 0.04, -0.22, 0.02);
    wing.rotation.z = side * 0.2;
    wing.castShadow = true;
    wg.add(wing);
    return wg;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  bodyPivot.add(leftWing, rightWing);

  // Cute webbed orange feet
  const makeFoot = (side: -1 | 1) => {
    const fg = new THREE.Group();
    fg.position.set(side * 0.165, 0.06, 0.08);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), footMat);
    pad.scale.set(0.95, 0.38, 1.45);
    pad.position.set(0, 0, 0.08);
    pad.castShadow = true;
    fg.add(pad);
    [-0.06, 0, 0.06].forEach((tx) => {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), footMat);
      toe.scale.set(0.9, 0.55, 1.3);
      toe.position.set(tx, -0.005, 0.2);
      fg.add(toe);
    });
    return fg;
  };
  const leftFoot = makeFoot(-1);
  const rightFoot = makeFoot(1);
  root.add(leftFoot, rightFoot);

  // Knitted Scarf (neck ring + articulated dangling tail)
  const scarfMat = new THREE.MeshStandardMaterial({
    map: isFemale ? textures.knitPinkMap : textures.knitBlueMap,
    roughness: 0.9,
    metalness: 0.0,
  });
  const scarfNeck = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.072, 12, 24), scarfMat);
  scarfNeck.rotation.x = Math.PI / 2;
  scarfNeck.position.set(0, 0.31, 0.02);
  scarfNeck.castShadow = true;
  bodyPivot.add(scarfNeck);

  // Dangling physics tail
  const scarfTailSegments: THREE.Group[] = [];
  let parentTail: THREE.Object3D = bodyPivot;
  for (let i = 0; i < 3; i++) {
    const segGroup = new THREE.Group();
    if (i === 0) {
      segGroup.position.set(isFemale ? -0.18 : 0.18, 0.28, -0.19);
    } else {
      segGroup.position.set(0, -0.145, -0.02);
    }
    const segMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14 - i * 0.01, 0.17, 0.045), scarfMat);
    segMesh.position.y = -0.07;
    segMesh.castShadow = true;
    segGroup.add(segMesh);

    // Snowflake emblem on male's scarf tip
    if (!isFemale && i === 1) {
      const emblem = makeSnowflakeEmblem();
      emblem.position.set(0, -0.07, -0.032);
      segGroup.add(emblem);
    }
    parentTail.add(segGroup);
    scarfTailSegments.push(segGroup);
    parentTail = segGroup;
  }

  let nameTag: THREE.Sprite | undefined;
  if (name) {
    nameTag = createNameTagSprite(name, role);
    root.add(nameTag);
  }

  const applyCosmetics = (loadout: CosmeticLoadout) => {
    const scarfDef = COSMETICS.find((c) => c.id === loadout.scarfId);
    if (scarfDef) {
      scarfMat.map =
        scarfDef.id === 'scarf_blue'
          ? textures.knitBlueMap
          : scarfDef.id === 'scarf_pink'
          ? textures.knitPinkMap
          : textures.knitGenericMap(scarfDef.color, scarfDef.accentColor);
      scarfMat.needsUpdate = true;
    }

    hatGroup.clear();
    if (loadout.hatId === 'hat_beanie_blue') {
      hatGroup.add(makeBeanie('#3b6ea5', '#f2f7ff'));
    } else if (loadout.hatId === 'hat_beanie_pink') {
      hatGroup.add(makeBeanie('#e56b99', '#fff0f6'));
    } else if (loadout.hatId === 'hat_crown') {
      hatGroup.add(makeCrown());
    }

    accessoryGroup.clear();
    if (loadout.accessoryId === 'acc_flower') {
      const f = makeBlossomFlower(0xff8fb8, 0xffd966);
      f.position.set(-0.24, 0.16, 0.12);
      f.rotation.set(-0.15, -0.55, 0.25);
      accessoryGroup.add(f);
    } else if (loadout.accessoryId === 'acc_bow') {
      const b = makeBow(0xe04f7b);
      b.position.set(0.0, 0.28, 0.12);
      b.rotation.x = -0.35;
      accessoryGroup.add(b);
    } else if (loadout.accessoryId === 'acc_glasses') {
      accessoryGroup.add(makeGlasses());
    }
  };

  applyCosmetics(
    isFemale
      ? { scarfId: 'scarf_pink', hatId: 'hat_none', accessoryId: 'acc_flower' }
      : { scarfId: 'scarf_blue', hatId: 'hat_none', accessoryId: 'acc_none' }
  );

  const rig: PenguinRig = {
    root,
    bodyPivot,
    headGroup,
    leftWing,
    rightWing,
    leftFoot,
    rightFoot,
    scarfNeck,
    scarfTailSegments,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    hatGroup,
    accessoryGroup,
    nameTag,
    role,
    currentAnim: 'idle',
    animTime: 0,
    blinkTimer: 2 + Math.random() * 3,
    isBlinking: false,
    scarfSway: 0,
    applyCosmetics,
    setNameTag: (newName: string) => {
      if (rig.nameTag) {
        root.remove(rig.nameTag);
      }
      rig.nameTag = createNameTagSprite(newName, role);
      root.add(rig.nameTag);
    },
    update: (dt: number, elapsed: number, anim: AnimationState, speed = 0) => {
      if (rig.currentAnim !== anim) {
        rig.currentAnim = anim;
        rig.animTime = 0;
      } else {
        rig.animTime += dt;
      }
      const t = rig.animTime;
      const lerp = (a: number, b: number, f = 10) => THREE.MathUtils.lerp(a, b, 1 - Math.exp(-f * dt));

      // Default target poses
      let bodyY = 0.56 + Math.sin(elapsed * 2.4 + (isFemale ? 1.1 : 0)) * 0.018;
      let bodyRotX = 0;
      let bodyRotZ = 0;
      let headRotX = 0;
      let headRotY = Math.sin(elapsed * 0.9) * 0.05;
      let headRotZ = 0;
      let lwZ = 0.14;
      let lwX = 0;
      let rwZ = -0.14;
      let rwX = 0;
      let lfX = 0;
      let rfX = 0;
      let lfZ = 0.08;
      let rfZ = 0.08;
      let browAngle = isFemale ? 0.18 : 0.08;

      switch (anim) {
        case 'walk': {
          const w = elapsed * 10.5;
          bodyY = 0.56 + Math.abs(Math.sin(w)) * 0.055;
          bodyRotZ = Math.sin(w) * 0.11;
          bodyRotX = 0.06;
          lwZ = 0.35 + Math.sin(w) * 0.14;
          rwZ = -0.35 + Math.sin(w) * 0.14;
          lfZ = 0.08 + Math.sin(w) * 0.15;
          rfZ = 0.08 - Math.sin(w) * 0.15;
          lfX = Math.max(0, Math.cos(w) * 0.25);
          rfX = Math.max(0, -Math.cos(w) * 0.25);
          break;
        }
        case 'run': {
          const w = elapsed * 16.0;
          bodyY = 0.56 + Math.abs(Math.sin(w)) * 0.095;
          bodyRotZ = Math.sin(w) * 0.14;
          bodyRotX = 0.18;
          lwZ = 0.65 + Math.sin(w) * 0.2;
          rwZ = -0.65 + Math.sin(w) * 0.2;
          lfZ = 0.08 + Math.sin(w) * 0.22;
          rfZ = 0.08 - Math.sin(w) * 0.22;
          break;
        }
        case 'jump': {
          bodyY = 0.62;
          bodyRotX = -0.14;
          lwZ = 1.05;
          rwZ = -1.05;
          headRotX = -0.12;
          break;
        }
        case 'fall': {
          bodyRotX = 0.1;
          lwZ = 1.15 + Math.sin(elapsed * 20) * 0.14;
          rwZ = -1.15 - Math.sin(elapsed * 20) * 0.14;
          break;
        }
        case 'land': {
          bodyY = 0.48;
          bodyRotX = 0.12;
          lwZ = 0.55;
          rwZ = -0.55;
          break;
        }
        case 'slide': {
          bodyY = 0.34;
          bodyRotX = 1.28;
          headRotX = -1.05;
          lwZ = 0.55;
          rwZ = -0.55;
          lfZ = -0.15;
          rfZ = -0.15;
          break;
        }
        case 'wave': {
          rwZ = -2.2 + Math.sin(elapsed * 11) * 0.38;
          headRotZ = 0.1;
          bodyRotZ = 0.04;
          break;
        }
        case 'celebrate': {
          bodyY = 0.58 + Math.abs(Math.sin(elapsed * 10)) * 0.16;
          lwZ = 2.0 + Math.sin(elapsed * 12) * 0.25;
          rwZ = -2.0 - Math.sin(elapsed * 12) * 0.25;
          headRotX = -0.12;
          break;
        }
        case 'hug': {
          bodyRotX = 0.14;
          lwX = -1.05;
          rwX = -1.05;
          lwZ = 0.48;
          rwZ = -0.48;
          headRotZ = isFemale ? -0.18 : 0.18;
          break;
        }
        case 'holdhands': {
          bodyRotZ = Math.sin(elapsed * 3.0) * 0.05;
          lwZ = isFemale ? 0.18 : 0.72;
          rwZ = isFemale ? -0.72 : -0.18;
          headRotY = isFemale ? 0.18 : -0.18;
          break;
        }
        case 'kiss': {
          bodyRotX = 0.22;
          headRotX = -0.12;
          headRotZ = isFemale ? -0.15 : 0.15;
          lwZ = 0.35;
          rwZ = -0.35;
          break;
        }
        case 'sit': {
          bodyY = 0.36;
          bodyRotX = -0.12;
          lwZ = 0.22;
          rwZ = -0.22;
          lfZ = 0.18;
          rfZ = 0.18;
          break;
        }
        case 'dance': {
          const d = elapsed * 8.0;
          bodyY = 0.56 + Math.abs(Math.sin(d)) * 0.1;
          bodyRotZ = Math.sin(d * 0.5) * 0.18;
          headRotZ = -Math.sin(d * 0.5) * 0.2;
          lwZ = 0.9 + Math.sin(d) * 0.55;
          rwZ = -0.9 + Math.sin(d) * 0.55;
          break;
        }
        case 'sad': {
          bodyY = 0.5;
          bodyRotX = 0.18;
          headRotX = 0.3;
          browAngle = isFemale ? -0.28 : -0.25;
          lwZ = 0.06;
          rwZ = -0.06;
          break;
        }
        case 'help': {
          bodyRotX = -0.05;
          rwX = -1.15;
          lwX = -1.15;
          break;
        }
        case 'look': {
          headRotY = Math.sin(elapsed * 2.2) * 0.52;
          headRotX = -0.05;
          break;
        }
        case 'getup': {
          bodyY = THREE.MathUtils.lerp(0.36, 0.56, Math.min(1, t * 2.2));
          bodyRotX = THREE.MathUtils.lerp(0.9, 0, Math.min(1, t * 2.2));
          break;
        }
        default:
          break;
      }

      rig.bodyPivot.position.y = lerp(rig.bodyPivot.position.y, bodyY);
      rig.bodyPivot.rotation.x = lerp(rig.bodyPivot.rotation.x, bodyRotX);
      rig.bodyPivot.rotation.z = lerp(rig.bodyPivot.rotation.z, bodyRotZ);
      rig.headGroup.rotation.x = lerp(rig.headGroup.rotation.x, headRotX);
      rig.headGroup.rotation.y = lerp(rig.headGroup.rotation.y, headRotY);
      rig.headGroup.rotation.z = lerp(rig.headGroup.rotation.z, headRotZ);
      rig.leftWing.rotation.z = lerp(rig.leftWing.rotation.z, lwZ);
      rig.leftWing.rotation.x = lerp(rig.leftWing.rotation.x, lwX);
      rig.rightWing.rotation.z = lerp(rig.rightWing.rotation.z, rwZ);
      rig.rightWing.rotation.x = lerp(rig.rightWing.rotation.x, rwX);
      rig.leftFoot.position.z = lerp(rig.leftFoot.position.z, lfZ);
      rig.rightFoot.position.z = lerp(rig.rightFoot.position.z, rfZ);
      rig.leftFoot.rotation.x = lerp(rig.leftFoot.rotation.x, -lfX);
      rig.rightFoot.rotation.x = lerp(rig.rightFoot.rotation.x, -rfX);
      rig.leftBrow.rotation.z = lerp(rig.leftBrow.rotation.z, browAngle);
      rig.rightBrow.rotation.z = lerp(rig.rightBrow.rotation.z, -browAngle);

      // Eye blinking
      rig.blinkTimer -= dt;
      if (rig.blinkTimer <= 0) {
        if (!rig.isBlinking) {
          rig.isBlinking = true;
          rig.blinkTimer = 0.13;
        } else {
          rig.isBlinking = false;
          rig.blinkTimer = 2.6 + Math.random() * 3.4;
        }
      }
      const targetLidScale = rig.isBlinking || anim === 'kiss' || anim === 'hug' ? 1.0 : 0.01;
      rig.leftEyelid.scale.y = lerp(rig.leftEyelid.scale.y, targetLidScale, 26);
      rig.rightEyelid.scale.y = lerp(rig.rightEyelid.scale.y, targetLidScale, 26);

      // Secondary scarf & flower accessory sway
      const desiredSway = Math.min(0.65, speed * 0.09) + Math.sin(elapsed * 3.2) * 0.08;
      rig.scarfSway = lerp(rig.scarfSway, desiredSway, 7);
      rig.scarfTailSegments.forEach((seg, idx) => {
        seg.rotation.x = rig.scarfSway * (0.65 + idx * 0.35) + Math.sin(elapsed * 4.5 - idx * 0.7) * 0.08;
        seg.rotation.z = Math.cos(elapsed * 3.1 - idx * 0.5) * 0.07;
      });
      rig.accessoryGroup.rotation.z =
        Math.sin(elapsed * 3.6 + (isFemale ? 0.5 : 0)) * (0.03 + Math.min(0.08, speed * 0.012));
    },
  };

  return rig;
}

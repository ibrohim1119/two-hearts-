import * as THREE from 'three';
import { TextureBundle } from '../engine/textures';

export interface GrandFountain {
  group: THREE.Group;
  position: THREE.Vector3;
  triggerHeartBurst: () => void;
  update: (elapsed: number, dt: number) => void;
}

/**
 * Centerpiece 3D Romantic Fountain for the village plaza:
 * - 3 concentric stone steps with visible thickness & individual instanced stone blocks
 * - Thick-walled circular basin (inner + outer walls & sculpted coping rim)
 * - Custom-shader animated blue water with concentric ripples & moonlight sparkle
 * - Multi-tier carved pedestal with curved stone volutes & upper splash bowl
 * - Sculpture of two cute penguins facing each other holding a glowing pink/white heart
 * - 4 arching water streams + animated falling droplet particles
 * - Underwater warm glow, soft blue reflection & interactive heart burst animation
 */
export function createGrandFountain(
  textures: TextureBundle,
  pos: { x: number; z: number }
): GrandFountain {
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0xd0d8e4,
    roughness: 0.84,
    metalness: 0.05,
  });
  const stoneDarkMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x8d9aae,
    roughness: 0.9,
    metalness: 0.04,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.72,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x9e845c,
    roughness: 0.42,
    metalness: 0.65,
  });

  // ---------------------------------------------------------------------------
  // 1. BASE: 3 Concentric Circular Stone Steps + Instanced Perimeter Blocks
  // ---------------------------------------------------------------------------
  const stepSpecs = [
    { rTop: 3.95, rBot: 4.12, h: 0.16, y: 0.08 },
    { rTop: 3.45, rBot: 3.58, h: 0.16, y: 0.24 },
    { rTop: 2.98, rBot: 3.1, h: 0.16, y: 0.4 },
  ];
  stepSpecs.forEach((s, i) => {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 36), i % 2 === 0 ? stoneMat : stoneDarkMat);
    step.position.y = s.y;
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);

    // Rounded lip molding ring on each step
    const lip = new THREE.Mesh(new THREE.TorusGeometry(s.rTop - 0.02, 0.045, 8, 40), stoneMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = s.y + s.h / 2 - 0.01;
    group.add(lip);
  });

  // Instanced decorative stone blocks around the outer rim of the foundation
  const blockCount = 24;
  const blockGeo = new THREE.BoxGeometry(0.56, 0.19, 0.28);
  const blocks = new THREE.InstancedMesh(blockGeo, stoneMat, blockCount);
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < blockCount; i++) {
    const a = (i / blockCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 3.82, 0.1, Math.sin(a) * 3.82);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.updateMatrix();
    blocks.setMatrixAt(i, dummy.matrix);
  }
  blocks.instanceMatrix.needsUpdate = true;
  group.add(blocks);

  // ---------------------------------------------------------------------------
  // 2. MAIN BASIN: Thick circular wall (outer + inner + rounded coping)
  // ---------------------------------------------------------------------------
  const basinBase = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.78, 0.18, 36), stoneDarkMat);
  basinBase.position.y = 0.56;
  basinBase.receiveShadow = true;
  group.add(basinBase);

  // Thick basin wall via LatheGeometry (real inner & outer surfaces!)
  const wallProfile = [
    new THREE.Vector2(2.2, 0.52),
    new THREE.Vector2(2.74, 0.52),
    new THREE.Vector2(2.8, 0.65),
    new THREE.Vector2(2.76, 1.08),
    new THREE.Vector2(2.86, 1.15),
    new THREE.Vector2(2.82, 1.24),
    new THREE.Vector2(2.14, 1.24),
    new THREE.Vector2(2.12, 1.14),
    new THREE.Vector2(2.22, 1.06),
    new THREE.Vector2(2.2, 0.52),
  ];
  const basinWall = new THREE.Mesh(new THREE.LatheGeometry(wallProfile, 40), stoneMat);
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;
  group.add(basinWall);

  // Carved bronze emblem studs around outer basin wall
  const studGeo = new THREE.OctahedronGeometry(0.08, 0);
  const studs = new THREE.InstancedMesh(studGeo, bronzeMat, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 2.79, 0.88, Math.sin(a) * 2.79);
    dummy.rotation.set(0, -a, Math.PI / 4);
    dummy.updateMatrix();
    studs.setMatrixAt(i, dummy.matrix);
  }
  studs.instanceMatrix.needsUpdate = true;
  group.add(studs);

  // Soft snow patches resting lightly on basin rim
  [0.4, 2.1, 3.8, 5.2].forEach((a) => {
    const sn = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 7), snowMat);
    sn.scale.set(1.5, 0.25, 0.72);
    sn.position.set(Math.cos(a) * 2.48, 1.25, Math.sin(a) * 2.48);
    sn.rotation.y = -a + Math.PI / 2;
    group.add(sn);
  });

  // ---------------------------------------------------------------------------
  // 3. ANIMATED WATER SURFACE (Concentric Ripples + Sparkles)
  // ---------------------------------------------------------------------------
  const waterUniforms = {
    uTime: { value: 0 },
    uHeartGlow: { value: 0 },
  };
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vRipple;
      void main() {
        vUv = uv;
        vec2 c = uv - 0.5;
        float dist = length(c) * 2.0;
        float r1 = sin(dist * 18.0 - uTime * 3.8) * exp(-dist * 1.1);
        float r2 = cos(dist * 26.0 - uTime * 4.9) * exp(-dist * 1.8) * 0.5;
        vRipple = r1 + r2;
        vec3 p = position;
        p.z += vRipple * 0.025;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uHeartGlow;
      varying vec2 vUv;
      varying float vRipple;
      void main() {
        vec2 c = vUv - 0.5;
        float dist = length(c) * 2.0;
        vec3 deep = vec3(0.06, 0.28, 0.56);
        vec3 shallow = vec3(0.28, 0.76, 0.98);
        vec3 col = mix(shallow, deep, smoothstep(0.15, 0.95, dist));
        float crest = smoothstep(0.35, 0.95, vRipple * 0.5 + 0.5);
        col += vec3(0.55, 0.85, 1.0) * crest * 0.34;
        float spark = pow(max(0.0, sin(c.x * 48.0 + uTime * 2.2) * cos(c.y * 44.0 - uTime * 1.9)), 8.0);
        col += vec3(0.95, 0.98, 1.0) * spark * 0.45;
        col += vec3(1.0, 0.45, 0.72) * (0.14 + uHeartGlow * 0.35) * exp(-dist * 1.4);
        gl_FragColor = vec4(col, 0.82);
      }
    `,
  });
  const waterDisk = new THREE.Mesh(new THREE.CircleGeometry(2.22, 36), waterMat);
  waterDisk.rotation.x = -Math.PI / 2;
  waterDisk.position.y = 1.06;
  group.add(waterDisk);

  // ---------------------------------------------------------------------------
  // 4. CENTER STRUCTURE: Multi-Level Carved Pedestal & Upper Bowl
  // ---------------------------------------------------------------------------
  const pedProfile = [
    new THREE.Vector2(0.0, 0.5),
    new THREE.Vector2(0.88, 0.5),
    new THREE.Vector2(0.82, 0.85),
    new THREE.Vector2(0.62, 1.08),
    new THREE.Vector2(0.52, 1.55),
    new THREE.Vector2(0.64, 1.72),
    new THREE.Vector2(0.55, 1.88),
    new THREE.Vector2(1.18, 2.02),
    new THREE.Vector2(1.24, 2.18),
    new THREE.Vector2(1.05, 2.22),
    new THREE.Vector2(0.88, 2.08),
    new THREE.Vector2(0.0, 2.04),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedProfile, 32), stoneMat);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // Curved decorative stone buttress fins around pedestal
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.52, 1.9, 0),
      new THREE.Vector3(0.82, 1.52, 0),
      new THREE.Vector3(0.95, 1.08, 0),
      new THREE.Vector3(0.75, 0.9, 0),
    ]);
    const fin = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.085, 8, false), stoneDarkMat);
    fin.rotation.y = a;
    fin.castShadow = true;
    group.add(fin);
  }

  // Bronze ring accent on upper bowl
  const bowlTrim = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.045, 8, 32), bronzeMat);
  bowlTrim.rotation.x = Math.PI / 2;
  bowlTrim.position.y = 2.16;
  group.add(bowlTrim);

  // Upper bowl water disk
  const upperWater = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), waterMat);
  upperWater.rotation.x = -Math.PI / 2;
  upperWater.position.y = 2.14;
  group.add(upperWater);

  // ---------------------------------------------------------------------------
  // 5. SCULPTURE: Two Small Penguins Facing Each Other Holding a Glowing Heart
  // ---------------------------------------------------------------------------
  const sculpGroup = new THREE.Group();
  sculpGroup.position.y = 2.14;

  const sculpBodyMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2df,
    roughness: 0.42,
    metalness: 0.16,
  });
  const sculpBellyMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.48,
    metalness: 0.1,
  });
  const sculpBeakMat = new THREE.MeshStandardMaterial({
    color: 0xdfb27c,
    roughness: 0.35,
    metalness: 0.38,
  });

  const makeStatuePenguin = (side: -1 | 1) => {
    const pg = new THREE.Group();
    const hScale = side === -1 ? 1.0 : 0.93;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), sculpBodyMat);
    body.scale.set(0.95, 1.32, 0.92);
    body.position.y = 0.32;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), sculpBellyMat);
    belly.scale.set(0.86, 1.15, 0.56);
    belly.position.set(0, 0.28, 0.14);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), sculpBodyMat);
    head.position.set(0, 0.68, 0.02);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 8), sculpBeakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.66, 0.2);

    // Wings reaching warmly forward toward the heart
    const wL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), sculpBodyMat);
    wL.scale.set(0.45, 2.0, 0.78);
    wL.position.set(-0.2, 0.42, 0.13);
    wL.rotation.set(-0.78, 0, 0.25);
    const wR = wL.clone();
    wR.position.x = 0.2;
    wR.rotation.z = -0.25;

    pg.add(body, belly, head, beak, wL, wR);
    pg.scale.setScalar(hScale);
    pg.position.set(side * 0.42, 0, 0);
    // Face each other warmly across the center
    pg.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    pg.castShadow = true;
    return pg;
  };
  sculpGroup.add(makeStatuePenguin(-1), makeStatuePenguin(1));

  // Glowing Heart held between the two penguins
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0xffa6cb,
    emissive: 0xff5ca8,
    emissiveIntensity: 1.8,
    roughness: 0.12,
    metalness: 0.25,
  });
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, 0.56, 0);
  const hL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), heartMat);
  hL.position.set(-0.085, 0.06, 0);
  const hR = hL.clone();
  hR.position.x = 0.085;
  const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 14), heartMat);
  hTip.rotation.x = Math.PI;
  hTip.position.set(0, -0.09, 0);
  heartGroup.add(hL, hR, hTip);
  sculpGroup.add(heartGroup);

  // Expanding heart pulse ring for interactive burst
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: 0xffb3d6,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.58, 32), pulseRingMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 1.18;
  group.add(pulseRing);

  group.add(sculpGroup);

  // ---------------------------------------------------------------------------
  // 6. ANIMATED WATER STREAMS & DROPLETS
  // ---------------------------------------------------------------------------
  const streamMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8eeff,
    emissive: 0x3b8ec4,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.62,
    roughness: 0.08,
    metalness: 0.1,
  });

  const streamMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.12, 2.14, Math.sin(a) * 1.12),
      new THREE.Vector3(Math.cos(a) * 1.48, 1.98, Math.sin(a) * 1.48),
      new THREE.Vector3(Math.cos(a) * 1.78, 1.56, Math.sin(a) * 1.78),
      new THREE.Vector3(Math.cos(a) * 1.92, 1.04, Math.sin(a) * 1.92),
    ]);
    const stream = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.048, 6, false), streamMat);
    group.add(stream);
    streamMeshes.push(stream);
  }

  // Animated droplets falling along the 4 arcs + splashing on the basin water
  const dropCount = 36;
  const dropPos = new Float32Array(dropCount * 3);
  const dropPhase = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPhase[i] = Math.random();
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropMat = new THREE.PointsMaterial({
    color: 0xdff6ff,
    size: 0.14,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const droplets = new THREE.Points(dropGeo, dropMat);
  group.add(droplets);

  // ---------------------------------------------------------------------------
  // 7. LIGHTING: Warm Underwater Lights + Soft Blue Glow + Pink Heart Light
  // ---------------------------------------------------------------------------
  const heartLight = new THREE.PointLight(0xff8ec8, 5.2, 14, 1.4);
  heartLight.position.set(0, 2.95, 0);
  const waterGlow = new THREE.PointLight(0x52c4ff, 3.6, 11, 1.5);
  waterGlow.position.set(0, 1.35, 0);
  const warmBaseLight = new THREE.PointLight(0xffc978, 2.6, 9, 1.6);
  warmBaseLight.position.set(0, 0.72, 2.95);
  group.add(heartLight, waterGlow, warmBaseLight);

  let burstTimer = 0;

  return {
    group,
    position: new THREE.Vector3(pos.x, 0, pos.z),
    triggerHeartBurst: () => {
      burstTimer = 2.6;
    },
    update: (elapsed: number, dt: number) => {
      waterUniforms.uTime.value = elapsed;

      if (burstTimer > 0) {
        burstTimer = Math.max(0, burstTimer - dt);
        const norm = 1 - burstTimer / 2.6;
        waterUniforms.uHeartGlow.value = 1 - norm;
        pulseRing.scale.setScalar(1 + norm * 6.5);
        pulseRingMat.opacity = (1 - norm) * 0.75;
        heartLight.intensity = 5.2 + (1 - norm) * 11;
        heartMat.emissiveIntensity = 1.8 + (1 - norm) * 2.8;
      } else {
        waterUniforms.uHeartGlow.value = 0;
        pulseRingMat.opacity = 0;
        heartLight.intensity = 4.8 + Math.sin(elapsed * 2.6) * 0.9;
        heartMat.emissiveIntensity = 1.65 + Math.sin(elapsed * 2.6) * 0.35;
      }

      // Gentle float/pulse on heart sculpture
      heartGroup.position.y = 0.56 + Math.sin(elapsed * 2.2) * 0.035;
      heartGroup.scale.setScalar(1 + Math.sin(elapsed * 3.1) * 0.045);

      // Subtle pulse on streams
      streamMat.opacity = 0.54 + Math.sin(elapsed * 6.5) * 0.09;

      // Update animated droplets along the 4 water stream arcs
      const posAttr = dropGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dropCount; i++) {
        const streamIdx = i % 4;
        const a = (streamIdx / 4) * Math.PI * 2;
        const t = (dropPhase[i] + elapsed * (0.9 + (i % 5) * 0.08)) % 1;
        const r = 1.12 + t * 0.86;
        const y = 2.14 + Math.sin(t * Math.PI) * 0.14 - t * t * 1.12;
        const jitter = (i % 3 - 1) * 0.06;
        posAttr.setXYZ(
          i,
          Math.cos(a) * r + Math.sin(a) * jitter,
          Math.max(1.06, y),
          Math.sin(a) * r - Math.cos(a) * jitter
        );
      }
      posAttr.needsUpdate = true;
    },
  };
}

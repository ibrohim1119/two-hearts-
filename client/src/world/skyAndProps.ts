import * as THREE from 'three';
import { TextureBundle } from '../engine/textures';

export interface AuroraHandle {
  group: THREE.Group;
  setStrength: (s: number) => void;
  update: (elapsed: number) => void;
}

export function createSkyDome(topColor: number, bottomColor: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(140, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(topColor) },
      bottomColor: { value: new THREE.Color(bottomColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = clamp(pow(max(h, 0.0), 0.65), 0.0, 1.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

export function createStarfield(count = 420): THREE.Points {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.46;
    const r = 95 + Math.random() * 25;
    pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    pos[i * 3 + 1] = Math.cos(phi) * r + 8;
    pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xeef6ff,
    size: 0.72,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

export function createAuroraRibbons(strength = 0.25): AuroraHandle {
  const group = new THREE.Group();
  const uniformsList: Array<{ uTime: { value: number }; uStrength: { value: number } }> = [];

  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(110, 22, 48, 8);
    // Curve the ribbon into a sweeping arc
    const pos = geo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j);
      pos.setZ(j, Math.sin(x * 0.05 + i * 1.4) * 14);
    }
    geo.computeVertexNormals();

    const uniforms = {
      uTime: { value: 0 },
      uStrength: { value: strength },
      uColorA: { value: new THREE.Color(i === 0 ? 0x3ef0b8 : i === 1 ? 0x56c8ff : 0xff7eb6) },
      uColorB: { value: new THREE.Color(i === 0 ? 0x4ca8ff : i === 1 ? 0xa36bff : 0x5effd1) },
    };
    uniformsList.push(uniforms);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.08 + uTime * 0.45) * 4.0;
          p.y += cos(p.x * 0.06 + uTime * 0.35) * 1.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uStrength;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float wave = 0.5 + 0.5 * sin(vUv.x * 14.0 + uTime * 0.7);
          float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float hFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
          vec3 col = mix(uColorA, uColorB, vUv.y * 0.7 + wave * 0.3);
          float alpha = vFade * hFade * (0.35 + 0.65 * wave) * uStrength * 0.65;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((i - 1) * 12, 26 + i * 3.5, -44 - i * 10);
    mesh.rotation.x = 0.18;
    group.add(mesh);
  }

  return {
    group,
    setStrength: (s: number) => {
      uniformsList.forEach((u) => { u.uStrength.value = s; });
    },
    update: (elapsed: number) => {
      uniformsList.forEach((u, i) => { u.uTime.value = elapsed + i * 1.7; });
    },
  };
}

export function createSnowPineTree(scale = 1, tint = 0x2c5a52): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.5, 8), trunkMat);
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 3; i++) {
    const r = 1.65 - i * 0.38;
    const h = 2.0 - i * 0.28;
    const y = 1.8 + i * 1.15;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), leafMat);
    cone.position.y = y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.74, h * 0.45, 9), snowMat);
    cap.position.y = y + h * 0.29;
    g.add(cap);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createCozyCottage(textures: TextureBundle, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: textures.woodMap, roughness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ map: textures.woodDarkMap, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.72 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xff9f38,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.0, 4.0), wallMat);
  body.position.y = 1.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Pitched roof with snow blanket
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.85, 2.2, 4), darkMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.0;
  roof.castShadow = true;
  g.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(3.92, 0.8, 4), snowMat);
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.position.y = 4.72;
  g.add(roofSnow);

  // Door
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.75, 0.16), darkMat);
  door.position.set(0, 0.88, 2.02);
  g.add(door);

  // Warm glowing windows
  [-1.35, 1.35].forEach((x) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.15), glowMat);
    win.position.set(x, 1.7, 2.02);
    g.add(win);
  });

  // Chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), new THREE.MeshStandardMaterial({ map: textures.stoneMap, roughness: 0.9 }));
  chim.position.set(1.2, 4.3, -0.7);
  g.add(chim);

  g.scale.setScalar(scale);
  return g;
}

export function createSnowmanMesh(): { root: THREE.Group; setStage: (s: number) => void } {
  const root = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.68 });
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 14), snowMat);
  base.position.y = 0.62;
  base.castShadow = true;
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), snowMat);
  mid.position.y = 1.6;
  mid.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), snowMat);
  head.position.y = 2.38;
  head.castShadow = true;

  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xff7f2a }));
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 2.36, 0.44);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1f2e });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
  eL.position.set(-0.14, 2.48, 0.35);
  const eR = eL.clone();
  eR.position.x = 0.14;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.08, 10, 18), new THREE.MeshStandardMaterial({ color: 0xe64d6d, roughness: 0.85 }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 2.04;

  const headGroup = new THREE.Group();
  headGroup.add(head, carrot, eL, eR, scarf);

  root.add(base, mid, headGroup);

  const setStage = (stage: number) => {
    base.visible = stage >= 1;
    mid.visible = stage >= 2;
    headGroup.visible = stage >= 3;
  };
  setStage(0);
  return { root, setStage };
}

export function createLanternPost(lit = false): { group: THREE.Group; setLit: (v: boolean) => void } {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x45352d, roughness: 0.88 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.6, 8), postMat);
  post.position.y = 1.3;
  post.castShadow = true;
  group.add(post);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: lit ? 0xffe29a : 0x5c6b7c,
    emissive: lit ? 0xffae3d : 0x000000,
    emissiveIntensity: lit ? 1.9 : 0,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 1), bulbMat);
  bulb.position.y = 2.8;
  group.add(bulb);

  const light = new THREE.PointLight(0xffb85c, lit ? 5.2 : 0, 14, 1.5);
  light.position.y = 2.8;
  group.add(light);

  return {
    group,
    setLit: (v: boolean) => {
      bulbMat.color.setHex(v ? 0xffe29a : 0x5c6b7c);
      bulbMat.emissive.setHex(v ? 0xffae3d : 0x000000);
      bulbMat.emissiveIntensity = v ? 1.9 : 0;
      light.intensity = v ? 5.2 : 0;
    },
  };
}

export function createCollectibleMesh(type: 'star' | 'heart' | 'snowflake' | 'memory'): THREE.Group {
  const g = new THREE.Group();
  let color = 0xffe066;
  if (type === 'heart') color = 0xff7eb6;
  else if (type === 'snowflake') color = 0x7ee8fa;
  else if (type === 'memory') color = 0xc792ff;

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.35,
  });

  if (type === 'heart') {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat);
    l.position.set(-0.12, 0.08, 0);
    const r = l.clone();
    r.position.x = 0.12;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.42, 12), mat);
    tip.rotation.x = Math.PI;
    tip.position.y = -0.14;
    g.add(l, r, tip);
  } else if (type === 'star') {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
    const s2 = s.clone();
    s2.rotation.y = Math.PI / 4;
    g.add(s, s2);
  } else if (type === 'snowflake') {
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.09), mat);
      bar.rotation.z = (i * Math.PI) / 3;
      g.add(bar);
    }
  } else {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
    );
    ring.rotation.x = Math.PI / 3;
    g.add(orb, ring);
  }
  return g;
}

export function createPortalArch(colorHex = 0x7ef5ff): { group: THREE.Group; setActive: (v: boolean) => void } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x62708a, roughness: 0.8 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.36, 12, 28, Math.PI), stoneMat);
  arch.position.y = 1.6;
  arch.castShadow = true;
  group.add(arch);

  [-2.6, 2.6].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 1.8, 10), stoneMat);
    p.position.set(x, 0.9, 0);
    group.add(p);
  });

  const veilMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
  });
  const veil = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24, 0, Math.PI), veilMat);
  veil.position.y = 1.6;
  group.add(veil);

  const glow = new THREE.PointLight(colorHex, 0.5, 16);
  glow.position.y = 2.4;
  group.add(glow);

  return {
    group,
    setActive: (v: boolean) => {
      veilMat.opacity = v ? 0.58 : 0.08;
      glow.intensity = v ? 6.5 : 0.5;
    },
  };
}

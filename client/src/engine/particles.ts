import * as THREE from 'three';

type ParticleKind = 'heart' | 'sparkle' | 'ember' | 'snowburst';

interface PooledParticle {
  sprite: THREE.Sprite;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  scale0: number;
  scale1: number;
  gravity: number;
}

export class ParticlePool {
  private group = new THREE.Group();
  private pool: PooledParticle[] = [];
  private snowPoints: THREE.Points;
  private snowPositions: Float32Array;
  private snowSpeeds: Float32Array;
  private snowActiveCount: number;
  private maxSnowCount = 900;
  private snowArea = 68;
  private windX = 0.6;

  constructor(
    scene: THREE.Scene,
    softTex: THREE.CanvasTexture,
    heartTex: THREE.CanvasTexture,
    snowTex: THREE.CanvasTexture,
    snowMultiplier = 0.8
  ) {
    scene.add(this.group);

    // Pre-allocate burst sprites
    const poolSize = 110;
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: i % 3 === 0 ? heartTex : softTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.group.add(sprite);
      this.pool.push({
        sprite,
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        scale0: 0.2,
        scale1: 0.5,
        gravity: 0,
      });
    }

    // Snowfall GPU points
    this.snowActiveCount = Math.min(this.maxSnowCount, Math.floor(520 * snowMultiplier));
    this.snowPositions = new Float32Array(this.maxSnowCount * 3);
    this.snowSpeeds = new Float32Array(this.maxSnowCount);
    for (let i = 0; i < this.maxSnowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * this.snowArea;
      this.snowPositions[i * 3 + 1] = Math.random() * 28;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * this.snowArea;
      this.snowSpeeds[i] = 0.8 + Math.random() * 1.4;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    snowGeo.setDrawRange(0, this.snowActiveCount);
    const snowMat = new THREE.PointsMaterial({
      map: snowTex,
      size: 0.34,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      color: 0xffffff,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(this.snowPoints);
    this._textures = { softTex, heartTex };
  }

  private _textures: { softTex: THREE.CanvasTexture; heartTex: THREE.CanvasTexture };

  public setSnowIntensity(intensity: number, multiplier: number, wind = 0.6): void {
    this.snowActiveCount = Math.min(this.maxSnowCount, Math.floor(560 * intensity * multiplier));
    this.snowPoints.geometry.setDrawRange(0, this.snowActiveCount);
    this.windX = wind;
  }

  public emit(
    kind: ParticleKind,
    origin: THREE.Vector3,
    count = 8,
    colorHex = 0xff9ec4
  ): void {
    let spawned = 0;
    for (const p of this.pool) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.sprite.visible = true;
      p.sprite.position.set(
        origin.x + (Math.random() - 0.5) * 0.6,
        origin.y + (Math.random() - 0.5) * 0.4,
        origin.z + (Math.random() - 0.5) * 0.6
      );
      const mat = p.sprite.material as THREE.SpriteMaterial;
      if (kind === 'heart') {
        mat.map = this._textures.heartTex;
        mat.color.setHex(colorHex);
        p.maxLife = 1.6 + Math.random() * 0.8;
        p.vx = (Math.random() - 0.5) * 0.9;
        p.vy = 1.1 + Math.random() * 0.8;
        p.vz = (Math.random() - 0.5) * 0.9;
        p.scale0 = 0.25;
        p.scale1 = 0.6;
        p.gravity = -0.15;
      } else if (kind === 'sparkle') {
        mat.map = this._textures.softTex;
        mat.color.setHex(colorHex);
        p.maxLife = 0.9 + Math.random() * 0.7;
        p.vx = (Math.random() - 0.5) * 2.4;
        p.vy = 1.0 + Math.random() * 1.8;
        p.vz = (Math.random() - 0.5) * 2.4;
        p.scale0 = 0.2;
        p.scale1 = 0.05;
        p.gravity = 1.2;
      } else if (kind === 'ember') {
        mat.map = this._textures.softTex;
        mat.color.setHex(Math.random() > 0.4 ? 0xffa64d : 0xffe066);
        p.maxLife = 1.2 + Math.random() * 0.8;
        p.vx = (Math.random() - 0.5) * 0.4;
        p.vy = 0.9 + Math.random() * 0.7;
        p.vz = (Math.random() - 0.5) * 0.4;
        p.scale0 = 0.16;
        p.scale1 = 0.02;
        p.gravity = -0.2;
      } else {
        mat.map = this._textures.softTex;
        mat.color.setHex(0xffffff);
        p.maxLife = 0.5 + Math.random() * 0.4;
        p.vx = (Math.random() - 0.5) * 3.0;
        p.vy = 1.0 + Math.random() * 1.8;
        p.vz = (Math.random() - 0.5) * 3.0;
        p.scale0 = 0.18;
        p.scale1 = 0.04;
        p.gravity = 4.2;
      }
      mat.opacity = 1;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public update(dt: number, elapsed: number, centerPos: THREE.Vector3): void {
    // Update snowfall
    const pos = this.snowPositions;
    const half = this.snowArea * 0.5;
    for (let i = 0; i < this.snowActiveCount; i++) {
      const idx = i * 3;
      const spd = this.snowSpeeds[i];
      pos[idx] += (this.windX + Math.sin(elapsed * 0.9 + i) * 0.35) * dt;
      pos[idx + 1] -= spd * dt;
      pos[idx + 2] += Math.cos(elapsed * 0.7 + i * 0.5) * 0.25 * dt;

      if (pos[idx + 1] < 0) {
        pos[idx + 1] = 24 + Math.random() * 4;
        pos[idx] = centerPos.x + (Math.random() - 0.5) * this.snowArea;
        pos[idx + 2] = centerPos.z + (Math.random() - 0.5) * this.snowArea;
      }
      if (pos[idx] - centerPos.x > half) pos[idx] -= this.snowArea;
      if (pos[idx] - centerPos.x < -half) pos[idx] += this.snowArea;
      if (pos[idx + 2] - centerPos.z > half) pos[idx + 2] -= this.snowArea;
      if (pos[idx + 2] - centerPos.z < -half) pos[idx + 2] += this.snowArea;
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;

    // Update burst pool
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy -= p.gravity * dt;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const s = THREE.MathUtils.lerp(p.scale0, p.scale1, t);
      p.sprite.scale.set(s, s, s);
      (p.sprite.material as THREE.SpriteMaterial).opacity = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
    }
  }
}

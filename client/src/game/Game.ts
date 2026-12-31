import * as THREE from 'three';
import { CHAPTERS, COLLECTIBLES, createInitialPuzzleState } from '@shared/chapters';
import {
  AnimationState,
  ChapterId,
  CosmeticLoadout,
  EmoteType,
  GraphicsPreset,
  PenguinRole,
  PlayerState,
  PuzzleState,
  RoomState,
  SnowballEvent,
} from '@shared/types';
import { createPenguin, PenguinRig } from '../characters/penguin';
import { AudioEngine } from '../engine/audio';
import { ThirdPersonCamera } from '../engine/camera';
import { resolveCollisions, separatePenguins } from '../engine/collision';
import { InputManager } from '../engine/input';
import { ParticlePool } from '../engine/particles';
import { detectRecommendedPreset, QUALITY_PRESETS } from '../engine/quality';
import { createProceduralTextures, TextureBundle } from '../engine/textures';
import { NetworkClient } from '../multiplayer/network';
import { BuiltChapter, buildChapterWorld } from '../world/chapterBuilder';

interface ActiveSnowball {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export interface GameUIHooks {
  onToast: (msg: string, tone?: 'info' | 'love' | 'warn') => void;
  onRoomChange: (room: RoomState | null) => void;
  onPromptChange: (label: string | null) => void;
  onConnectionChange: (online: boolean) => void;
  onEnding: () => void;
  onMemory: (title: string, text: string) => void;
  onBookRead?: (title: string, pages: string[]) => void;
}

export class TwoHeartsGame {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public camRig = new ThirdPersonCamera();
  public input = new InputManager();
  public audio = new AudioEngine();
  public network = new NetworkClient();
  public textures: TextureBundle;
  public particles: ParticlePool;
  public qualityPreset: GraphicsPreset;

  private ambientLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private world: BuiltChapter;
  private localRig: PenguinRig;
  private remoteRig: PenguinRig;
  private remoteTargetPos = new THREE.Vector3(1.8, 0, 12);
  private remoteTargetRot = Math.PI;
  private remoteVel = new THREE.Vector3();
  private lastRemoteMoveAt = 0;
  private remoteAnim: AnimationState = 'idle';
  private remoteVisible = true;
  private remoteSpeed = 0;

  private snowballs: ActiveSnowball[] = [];
  private activeEmote: EmoteType | null = null;
  private activeEmoteTimer = 0;
  private localPos = new THREE.Vector3(-1.8, 0, 12);
  private localVel = new THREE.Vector3();
  private localRotY = Math.PI;
  private localGrounded = true;
  private localAnim: AnimationState = 'idle';
  private lastPlateStates: Record<string, boolean> = {};
  private heartlightHolding = false;
  private heartlightTick = 0;
  private boatSyncTick = 0;
  private landTimer = 0;
  private seatedOnBench = false;
  private seatStandPos = new THREE.Vector3();

  public mode: 'menu' | 'lobby' | 'playing' | 'paused' | 'ending' = 'menu';
  public currentRoom: RoomState | null = null;
  public soloMode = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private rafId = 0;
  private hooks: GameUIHooks;
  private container: HTMLElement;

  constructor(container: HTMLElement, hooks: GameUIHooks) {
    this.container = container;
    this.hooks = hooks;
    this.qualityPreset = detectRecommendedPreset();
    const q = QUALITY_PRESETS[this.qualityPreset];

    this.renderer = new THREE.WebGLRenderer({
      antialias: q.antialias,
      preserveDrawingBuffer: true, // Enables photo/screenshot capture!
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.maxPixelRatio));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.shadowMap.type = q.shadowType === 'pcfsoft' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = q.toneMappingExposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      240
    );

    this.ambientLight = new THREE.HemisphereLight(0xc2dcff, 0x3b496b, 0.72);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffe4b8, 1.5);
    this.sunLight.position.set(24, 26, 18);
    this.sunLight.castShadow = q.shadows;
    this.sunLight.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const sc = 24;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.textures = createProceduralTextures();
    this.particles = new ParticlePool(
      this.scene,
      this.textures.particleSoft,
      this.textures.particleHeart,
      this.textures.particleSnow,
      q.snowMultiplier
    );

    // Create both penguin rigs for menu showcase & gameplay
    this.localRig = createPenguin('male', this.textures, 'You');
    this.remoteRig = createPenguin('female', this.textures, 'Partner');
    this.localRig.root.position.set(-1.1, 0, 11.4);
    this.localRig.root.rotation.y = 0.35;
    this.remoteRig.root.position.set(1.1, 0, 11.4);
    this.remoteRig.root.rotation.y = -0.35;
    this.scene.add(this.localRig.root, this.remoteRig.root);

    this.world = this.loadChapterScene(1);

    this.input.attach(this.renderer.domElement);
    window.addEventListener('resize', this.handleResize);

    // Connect multiplayer socket
    this.network.connect({
      onConnect: () => this.hooks.onConnectionChange(true),
      onDisconnect: () => this.hooks.onConnectionChange(false),
      onRoomUpdated: (room, notice) => {
        this.currentRoom = room;
        this.syncPlayersFromRoom(room);
        this.world.syncHouseDecor(room.houseDecor);
        this.world.syncCollectibles(room.collectibles);
        this.world.syncPuzzle(room.puzzle);
        this.hooks.onRoomChange(room);
        if (notice) this.hooks.onToast(notice, 'info');
      },
      onChapterChanged: (room, chapterId) => {
        this.currentRoom = room;
        this.enterChapter(chapterId, room);
        this.hooks.onRoomChange(room);
      },
      onPlayerMoved: (data) => {
        if (data.id === this.network.playerId) return;
        this.remoteVisible = true;
        this.remoteTargetPos.set(data.position.x, data.position.y, data.position.z);
        this.remoteTargetRot = data.rotationY;
        this.remoteVel.set(data.velocity.x, data.velocity.y, data.velocity.z);
        this.lastRemoteMoveAt = performance.now();
        this.remoteAnim = data.anim;
        this.remoteSpeed = Math.hypot(data.velocity.x, data.velocity.z);
      },
      onPlayerEmoted: (data) => {
        const isMe = data.fromId === this.network.playerId;
        const pos = isMe ? this.localRig.root.position : this.remoteRig.root.position;
        if (['hug', 'kiss', 'heart', 'holdhands'].includes(data.emote)) {
          this.particles.emit('heart', new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), 10, 0xff80b5);
          this.audio.playChirp(data.role === 'female');
        }
        if (!isMe) {
          if (data.emote === 'hug') this.hooks.onToast('Your partner gave you a warm hug!', 'love');
          if (data.emote === 'kiss') this.hooks.onToast('Your partner sent a sweet kiss!', 'love');
          if (data.emote === 'heart') this.hooks.onToast('Your partner sent you a heart!', 'love');
          if (data.emote === 'holdhands') {
            this.hooks.onToast(
              data.holdingHandsWith ? 'You are now holding flippers together!' : 'You let go of flippers.',
              'love'
            );
          }
        }
      },
      onPuzzleUpdated: (puzzle) => {
        if (this.currentRoom) {
          this.currentRoom.puzzle = puzzle;
          this.world.syncPuzzle(puzzle);
        }
      },
      onCollectibleFound: (data) => {
        if (this.currentRoom) {
          this.currentRoom.collectibles = data.collectibles;
          this.currentRoom.memoriesFound = data.memoriesFound;
          this.world.syncCollectibles(data.collectibles);
          this.hooks.onRoomChange(this.currentRoom);
        }
        this.audio.playCrystalChime();
        if (data.memoryText && data.title) {
          this.hooks.onMemory(data.title, data.memoryText);
        } else {
          this.hooks.onToast(`Collected: ${data.title || 'Starlight'}!`, 'love');
        }
      },
      onSnowball: (evt) => this.spawnSnowball(evt),
      onEnding: (room) => {
        this.currentRoom = room;
        this.mode = 'ending';
        this.world.aurora.setStrength(2.1);
        this.audio.playSuccessChord();
        this.audio.setMood('heartlight');
        this.particles.emit('heart', new THREE.Vector3(0, 2.2, 4), 22, 0xff85be);
        this.hooks.onEnding();
      },
    });

    this.loop();
  }

  public setQuality(preset: GraphicsPreset): void {
    this.qualityPreset = preset;
    const q = QUALITY_PRESETS[preset];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.maxPixelRatio));
    this.renderer.shadowMap.enabled = q.shadows;
    this.sunLight.castShadow = q.shadows;
    this.sunLight.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    this.renderer.toneMappingExposure = q.toneMappingExposure;
    this.particles.setSnowIntensity(CHAPTERS[this.world.chapterId].snowIntensity, q.snowMultiplier);
    this.hooks.onToast(`Graphics set to ${preset.toUpperCase()}`, 'info');
  }

  private loadChapterScene(chapterId: ChapterId): BuiltChapter {
    if (this.world) {
      this.scene.remove(this.world.group);
    }
    const meta = CHAPTERS[chapterId];
    const q = QUALITY_PRESETS[this.qualityPreset];
    const built = buildChapterWorld(chapterId, this.textures, q.envDetail);
    this.scene.add(built.group);
    this.scene.fog = new THREE.FogExp2(meta.fogColor, meta.fogDensity);
    this.ambientLight.color.setHex(meta.ambientColor);
    this.ambientLight.intensity = meta.ambientIntensity;
    this.sunLight.color.setHex(meta.sunColor);
    this.sunLight.intensity = meta.sunIntensity;
    this.sunLight.position.set(meta.sunPosition.x, meta.sunPosition.y, meta.sunPosition.z);
    this.particles.setSnowIntensity(meta.snowIntensity, q.snowMultiplier, chapterId === 4 ? 2.4 : 0.6);
    this.audio.setMood(meta.musicMood);
    return built;
  }

  public enterChapter(chapterId: ChapterId, room?: RoomState | null): void {
    this.world = this.loadChapterScene(chapterId);
    const meta = CHAPTERS[chapterId];
    const myRole: PenguinRole = room?.players[this.network.playerId]?.role || this.network.role || 'male';
    const spawn = myRole === 'male' ? meta.spawnMale : meta.spawnFemale;
    this.localPos.set(spawn.x, spawn.y, spawn.z);
    this.localVel.set(0, 0, 0);
    this.localRotY = Math.PI;
    this.localGrounded = true;
    this.camRig.yaw = Math.PI;
    this.camRig.snapTo(
      new THREE.Vector3(spawn.x, spawn.y + 4, spawn.z + 8),
      new THREE.Vector3(spawn.x, spawn.y + 1.2, spawn.z)
    );
    this.mode = 'playing';

    if (room) {
      this.syncPlayersFromRoom(room);
      this.world.syncPuzzle(room.puzzle);
      this.world.syncCollectibles(room.collectibles);
      this.world.syncHouseDecor(room.houseDecor);
    } else {
      const soloPuzzle = createInitialPuzzleState(chapterId);
      this.world.syncPuzzle(soloPuzzle);
      this.remoteVisible = false;
    }
    this.hooks.onToast(`${meta.code}: ${meta.title}`, 'info');
  }

  public startSoloPreview(chapterId: ChapterId = 1): void {
    this.soloMode = true;
    this.audio.unlock();
    this.currentRoom = {
      code: 'SOLO',
      chapterId,
      unlockedChapter: 6,
      phase: 'playing',
      players: {
        solo: {
          id: 'solo',
          sessionToken: 'solo',
          name: 'You',
          role: 'male',
          position: { ...CHAPTERS[chapterId].spawnMale },
          rotationY: Math.PI,
          velocity: { x: 0, y: 0, z: 0 },
          anim: 'idle',
          isGrounded: true,
          isReady: true,
          isConnected: true,
          lastSeen: Date.now(),
          cosmetics: { scarfId: 'scarf_blue', hatId: 'hat_none', accessoryId: 'acc_none' },
          holdingHandsWith: null,
          activeEmote: null,
          carryingItemId: null,
          inBoat: false,
        },
      },
      collectibles: [],
      unlockedCosmetics: ['scarf_blue', 'scarf_pink', 'hat_none', 'acc_none', 'acc_flower'],
      houseDecor: [
        { id: 'd1', itemId: 'decor_lamp', position: { x: -3.2, y: 0, z: -2.2 }, rotationY: 0, placedBy: 'female' },
        { id: 'd2', itemId: 'decor_plant', position: { x: 3.4, y: 0, z: -2.1 }, rotationY: 0, placedBy: 'male' },
      ],
      puzzle: createInitialPuzzleState(chapterId),
      createdAt: Date.now(),
      memoriesFound: [],
    };
    this.network.playerId = 'solo';
    this.enterChapter(chapterId, this.currentRoom);
    this.hooks.onRoomChange(this.currentRoom);
  }

  private syncPlayersFromRoom(room: RoomState): void {
    const me = room.players[this.network.playerId];
    const other = Object.values(room.players).find((p) => p.id !== this.network.playerId);

    if (me) {
      if (this.localRig.role !== me.role) {
        const p = this.localRig.root.position.clone();
        this.scene.remove(this.localRig.root);
        this.localRig = createPenguin(me.role, this.textures, me.name);
        this.localRig.root.position.copy(p);
        this.scene.add(this.localRig.root);
      } else {
        this.localRig.setNameTag(me.name);
      }
      this.localRig.applyCosmetics(me.cosmetics);
    }

    if (other && other.isConnected) {
      if (this.remoteRig.role !== other.role) {
        this.scene.remove(this.remoteRig.root);
        this.remoteRig = createPenguin(other.role, this.textures, other.name);
        this.scene.add(this.remoteRig.root);
      } else {
        this.remoteRig.setNameTag(other.name);
      }
      this.remoteRig.applyCosmetics(other.cosmetics);
      this.remoteTargetPos.set(other.position.x, other.position.y, other.position.z);
      this.remoteTargetRot = other.rotationY;
      this.remoteAnim = other.anim;
      this.remoteVisible = true;
    } else if (this.mode === 'playing' || this.mode === 'lobby') {
      this.remoteVisible = this.mode === 'lobby';
    }
  }

  public triggerEmote(emote: EmoteType): void {
    this.audio.unlock();
    if (emote === 'photo') {
      this.takePhotograph();
      return;
    }
    if (emote === 'snowball') {
      const dir = new THREE.Vector3(Math.sin(this.localRotY), 0.25, Math.cos(this.localRotY)).normalize();
      const origin = this.localPos.clone().add(new THREE.Vector3(0, 1.05, 0)).addScaledVector(dir, 0.7);
      if (this.soloMode) {
        this.spawnSnowball({ id: `${Date.now()}`, fromId: 'solo', origin, direction: dir, timestamp: Date.now() });
      } else {
        this.network.sendSnowball(origin, dir);
      }
      this.audio.playJump();
      return;
    }
    if (emote === 'snowman' && this.world.chapterId === 1) {
      this.handleLocalPuzzleInteract({ type: 'snowman' });
      return;
    }

    this.activeEmote = emote;
    this.activeEmoteTimer = emote === 'sit' || emote === 'holdhands' ? 8.0 : 2.6;
    if (['hug', 'kiss', 'heart', 'holdhands'].includes(emote)) {
      this.particles.emit('heart', new THREE.Vector3(this.localPos.x, this.localPos.y + 1.5, this.localPos.z), 10, 0xff80b5);
      this.audio.playChirp(this.localRig.role === 'female');
    }
    if (!this.soloMode) {
      this.network.sendEmote(emote);
    }
  }

  public applyLocalCosmetics(loadout: CosmeticLoadout): void {
    this.localRig.applyCosmetics(loadout);
    if (this.currentRoom?.players[this.network.playerId]) {
      this.currentRoom.players[this.network.playerId].cosmetics = loadout;
    }
    if (!this.soloMode) this.network.sendCosmetics(loadout);
  }

  public placeDecorNearPlayer(itemId: string): void {
    const pos = {
      x: THREE.MathUtils.clamp(this.localPos.x + Math.sin(this.localRotY) * 1.3, -4.6, 4.6),
      y: 0,
      z: THREE.MathUtils.clamp(this.localPos.z + Math.cos(this.localRotY) * 1.3, -3.8, 3.8),
    };
    if (this.soloMode && this.currentRoom) {
      this.currentRoom.houseDecor.push({
        id: `local_${Date.now()}`,
        itemId,
        position: pos,
        rotationY: this.localRotY,
        placedBy: this.localRig.role,
      });
      this.world.syncHouseDecor(this.currentRoom.houseDecor);
      this.audio.playCrystalChime();
    } else {
      this.network.placeHouseDecor({ itemId, position: pos, rotationY: this.localRotY });
    }
  }

  public takePhotograph(): void {
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `two-hearts-moment-${Date.now()}.png`;
    a.click();
    this.audio.playCrystalChime();
    this.hooks.onToast('Saved a sweet photograph of your journey!', 'love');
  }

  private spawnSnowball(evt: SnowballEvent): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 })
    );
    mesh.position.set(evt.origin.x, evt.origin.y, evt.origin.z);
    this.scene.add(mesh);
    this.snowballs.push({
      mesh,
      vel: new THREE.Vector3(evt.direction.x, evt.direction.y, evt.direction.z).multiplyScalar(15),
      life: 2.2,
    });
  }

  private handleLocalPuzzleInteract(payload: Parameters<NetworkClient['sendInteract']>[0]): void {
    if (!this.soloMode) {
      this.network.sendInteract(payload);
      return;
    }
    if (!this.currentRoom) return;
    const p = this.currentRoom.puzzle;
    if (payload.type === 'switch' && payload.targetId) {
      p.switches[payload.targetId] = payload.active ?? true;
      this.audio.playCrystalChime();
    } else if (payload.type === 'snowman') {
      p.snowmanStage = Math.min(3, p.snowmanStage + 1);
      this.particles.emit('snowburst', new THREE.Vector3(-5.2, 1.5, 7.6), 14);
      this.audio.playCrystalChime();
      this.hooks.onToast(p.snowmanStage >= 3 ? 'Your snowman is complete!' : `Snowman stage ${p.snowmanStage}/3`, 'love');
    } else if (payload.type === 'plate' && payload.targetId) {
      p.plates[payload.targetId] = Boolean(payload.active);
    } else if (payload.type === 'block' && payload.targetId && payload.position) {
      p.blocks[payload.targetId] = payload.position;
    } else if (payload.type === 'heartlight') {
      if (payload.active) {
        p.heartlightProgress = Math.min(1, p.heartlightProgress + 0.08);
        if (p.heartlightProgress >= 1) {
          p.chapterComplete = true;
          this.mode = 'ending';
          this.world.aurora.setStrength(2.1);
          this.audio.playSuccessChord();
          this.hooks.onEnding();
        }
      }
    } else if (payload.type === 'collect' && payload.targetId) {
      const def = COLLECTIBLES.find((c) => c.id === payload.targetId);
      if (def && !this.currentRoom.collectibles.includes(def.id)) {
        this.currentRoom.collectibles.push(def.id);
        this.world.syncCollectibles(this.currentRoom.collectibles);
        this.audio.playCrystalChime();
        if (def.storyText) this.hooks.onMemory(def.title, def.storyText);
        else this.hooks.onToast(`Collected: ${def.title}!`, 'love');
        this.hooks.onRoomChange(this.currentRoom);
      }
    } else if (payload.type === 'portal') {
      if (this.currentRoom.chapterId >= 1 && this.currentRoom.chapterId < 6) {
        const next = (this.currentRoom.chapterId + 1) as ChapterId;
        this.currentRoom.chapterId = next;
        this.currentRoom.puzzle = createInitialPuzzleState(next);
        this.enterChapter(next, this.currentRoom);
        this.hooks.onRoomChange(this.currentRoom);
        return;
      }
    }

    // Evaluate solo progression
    if (this.currentRoom.chapterId === 1 && p.switches['ch1_crystal']) {
      p.chapterComplete = true;
      p.objectiveText = 'The First Crystal glows! Enter the portal ahead.';
    } else if (this.currentRoom.chapterId === 2 && (p.plates['ch2_plate_a'] || p.plates['ch2_plate_b'])) {
      p.switches['ch2_bridge_locked'] = true;
      p.chapterComplete = true;
      p.objectiveText = 'Bridge raised! Cross the river to the forest portal.';
    } else if (this.currentRoom.chapterId === 3) {
      const lit = ['ch3_lantern_1', 'ch3_lantern_2', 'ch3_lantern_3'].filter((k) => p.switches[k]).length;
      if (lit >= 3) {
        p.chapterComplete = true;
        p.objectiveText = 'All 3 lanterns shine! Enter the moonlit arch.';
      } else p.objectiveText = `Light the lost lanterns (${lit}/3).`;
    } else if (this.currentRoom.chapterId === 4) {
      const lit = ['ch4_anchor_1', 'ch4_anchor_2'].filter((k) => p.switches[k]).length;
      if (lit >= 2) {
        p.chapterComplete = true;
        p.objectiveText = 'Anchors ignited! Enter the ridge portal.';
      } else p.objectiveText = `Ignite summit anchors (${lit}/2).`;
    } else if (this.currentRoom.chapterId === 5) {
      const lit = ['ch5_beacon_1', 'ch5_beacon_2', 'ch5_beacon_3'].filter((k) => p.switches[k]).length;
      if (lit >= 3) {
        p.chapterComplete = true;
        p.objectiveText = 'Starlight Path awake! Enter the northern portal.';
      } else p.objectiveText = `Light the 3 star beacons (${lit}/3).`;
    }

    this.world.syncPuzzle(p);
  }

  private getFloorHeight(x: number, z: number): { y: number; onIce: boolean } {
    let bestY = -10;
    let onIce = false;
    for (const pl of this.world.platforms) {
      if (x >= pl.minX && x <= pl.maxX && z >= pl.minZ && z <= pl.maxZ) {
        if (pl.topY > bestY) {
          bestY = pl.topY;
          onIce = Boolean(pl.isIce);
        }
      }
    }
    return { y: bestY, onIce };
  }

  private loop = (): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.world.update(this.elapsed, dt);

    // Update snowballs
    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const sb = this.snowballs[i];
      sb.life -= dt;
      sb.vel.y -= 16 * dt;
      sb.mesh.position.addScaledVector(sb.vel, dt);
      if (sb.mesh.position.y <= 0.15 || sb.life <= 0) {
        this.particles.emit('snowburst', sb.mesh.position, 8);
        this.scene.remove(sb.mesh);
        this.snowballs.splice(i, 1);
      }
    }

    // Menu & Lobby showcase: both penguins standing warmly together
    if (this.mode === 'menu' || this.mode === 'lobby') {
      this.localRig.root.visible = true;
      this.remoteRig.root.visible = true;
      const showTags = this.mode === 'lobby';
      if (this.localRig.nameTag) this.localRig.nameTag.visible = showTags;
      if (this.remoteRig.nameTag) this.remoteRig.nameTag.visible = showTags;
      this.localRig.root.position.set(-1.05, 0, 11.4);
      this.localRig.root.rotation.y = 0.42;
      this.remoteRig.root.position.set(1.05, 0, 11.4);
      this.remoteRig.root.rotation.y = -0.42;
      const menuAnim: AnimationState = Math.sin(this.elapsed * 0.5) > 0.7 ? 'wave' : 'idle';
      this.localRig.update(dt, this.elapsed, menuAnim, 0);
      this.remoteRig.update(dt, this.elapsed + 0.8, menuAnim === 'wave' ? 'dance' : 'idle', 0);
      this.camRig.update(this.camera, this.localRig.root.position, dt, {
        menuMode: true,
        menuAngle: Math.sin(this.elapsed * 0.18) * 0.52,
      });
      this.particles.update(dt, this.elapsed, new THREE.Vector3(0, 0, 11));
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.localRig.nameTag) this.localRig.nameTag.visible = true;
    if (this.remoteRig.nameTag) this.remoteRig.nameTag.visible = true;

    if (this.mode === 'ending') {
      this.localRig.root.position.set(-0.9, 0, 4.0);
      this.localRig.root.rotation.y = Math.PI;
      this.remoteRig.root.visible = true;
      this.remoteRig.root.position.set(0.9, 0, 4.0);
      this.remoteRig.root.rotation.y = Math.PI;
      this.localRig.update(dt, this.elapsed, 'holdhands', 0);
      this.remoteRig.update(dt, this.elapsed, 'holdhands', 0);
      this.camRig.update(this.camera, new THREE.Vector3(0, 1, 4), dt, { endingMode: true });
      this.particles.update(dt, this.elapsed, new THREE.Vector3(0, 0, 4));
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Active Gameplay Update
    const inp = this.input.consume();
    if (this.mode === 'playing') {
      if (inp.camDeltaX || inp.camDeltaY) this.camRig.rotate(inp.camDeltaX, inp.camDeltaY);
      if (inp.wheelDelta) this.camRig.zoom(inp.wheelDelta);

      const moveLen = Math.hypot(inp.moveX, inp.moveY);
      if (this.seatedOnBench && (moveLen > 0.2 || inp.jumpPressed)) {
        this.seatedOnBench = false;
        this.activeEmote = null;
        this.activeEmoteTimer = 0;
        this.localPos.copy(this.seatStandPos);
      }

      if (!this.seatedOnBench) {
        const speed = inp.run ? 7.8 : 4.8;
        const sinY = Math.sin(this.camRig.yaw);
        const cosY = Math.cos(this.camRig.yaw);

        const forwardX = -sinY;
        const forwardZ = -cosY;
        const rightX = cosY;
        const rightZ = -sinY;

        let wishX = forwardX * inp.moveY + rightX * inp.moveX;
        let wishZ = forwardZ * inp.moveY + rightZ * inp.moveX;
        if (moveLen > 1) {
          wishX /= moveLen;
          wishZ /= moveLen;
        }

        const floor = this.getFloorHeight(this.localPos.x, this.localPos.z);
        const accel = floor.onIce ? 5.2 : 18.0;
        this.localVel.x = THREE.MathUtils.lerp(this.localVel.x, wishX * speed, 1 - Math.exp(-accel * dt));
        this.localVel.z = THREE.MathUtils.lerp(this.localVel.z, wishZ * speed, 1 - Math.exp(-accel * dt));

        if (inp.jumpPressed && this.localGrounded) {
          this.localVel.y = 7.8;
          this.localGrounded = false;
          this.audio.playJump();
        }

        this.localVel.y -= 20.5 * dt;
        this.localPos.addScaledVector(this.localVel, dt);

        // Keep inside chapter bounds
        const b = this.world.bounds;
        this.localPos.x = THREE.MathUtils.clamp(this.localPos.x, b.minX, b.maxX);
        this.localPos.z = THREE.MathUtils.clamp(this.localPos.z, b.minZ, b.maxZ);

        // 3D obstacle & penguin-to-penguin collision resolution
        resolveCollisions(this.localPos, 0.42, this.world.colliders);
        if (this.remoteVisible) {
          separatePenguins(this.localPos, this.remoteRig.root.position, 0.78);
        }

        const nextFloor = this.getFloorHeight(this.localPos.x, this.localPos.z);
        if (nextFloor.y > -4 && this.localPos.y <= nextFloor.y) {
          if (!this.localGrounded && this.localVel.y < -4) {
            this.landTimer = 0.14;
            this.audio.playLand();
          }
          this.localPos.y = nextFloor.y;
          this.localVel.y = 0;
          this.localGrounded = true;
        } else if (this.localPos.y < -3.5) {
          // Splash burst, splash audio, and gentle respawn if player slips into the river gap
          this.particles.emit('snowburst', this.localPos, 14, 0x7ec8ff);
          this.audio.playSplash();
          const spawn = CHAPTERS[this.world.chapterId].spawnMale;
          this.localPos.set(spawn.x, spawn.y + 0.5, spawn.z);
          this.localVel.set(0, 0, 0);
        } else {
          this.localGrounded = false;
        }
      } else {
        this.localVel.set(0, 0, 0);
        this.localGrounded = true;
      }

      const nextFloor = this.getFloorHeight(this.localPos.x, this.localPos.z);

      const horizSpeed = Math.hypot(this.localVel.x, this.localVel.z);
      if (horizSpeed > 0.35) {
        const targetRot = Math.atan2(this.localVel.x, this.localVel.z);
        let diff = targetRot - this.localRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.localRotY += diff * (1 - Math.exp(-12 * dt));
        if (this.localGrounded) this.audio.playFootstep(nextFloor.onIce);
      }

      if (this.activeEmoteTimer > 0) {
        this.activeEmoteTimer -= dt;
        if (this.activeEmoteTimer <= 0) this.activeEmote = null;
      }
      if (this.landTimer > 0) this.landTimer -= dt;

      if (!this.localGrounded) {
        this.localAnim = this.localVel.y > 0.5 ? 'jump' : 'fall';
      } else if (this.landTimer > 0) {
        this.localAnim = 'land';
      } else if (this.activeEmote && horizSpeed < 0.8) {
        this.localAnim = this.activeEmote === 'heart' ? 'celebrate' : (this.activeEmote as AnimationState);
      } else if (horizSpeed > 5.8) {
        this.localAnim = nextFloor.onIce && inp.run ? 'slide' : 'run';
      } else if (horizSpeed > 0.35) {
        this.localAnim = 'walk';
      } else {
        this.localAnim = 'idle';
      }

      // Pushable ice block in Chapter 2
      this.world.iceBlocks.forEach((mesh, id) => {
        const dx = mesh.position.x - this.localPos.x;
        const dz = mesh.position.z - this.localPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.25 && dist > 0.01) {
          mesh.position.x += (dx / dist) * 2.2 * dt;
          mesh.position.z += (dz / dist) * 2.2 * dt;
          this.handleLocalPuzzleInteract({
            type: 'block',
            targetId: id,
            position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
          });
        }
      });

      // Collectibles auto-pickup on proximity
      this.world.collectibleMeshes.forEach((mesh, id) => {
        if (!mesh.visible) return;
        if (mesh.position.distanceTo(this.localPos) < 1.65) {
          mesh.visible = false;
          this.particles.emit('sparkle', mesh.position, 14, 0xffe07d);
          this.handleLocalPuzzleInteract({ type: 'collect', targetId: id });
        }
      });

      // Boat follows player slightly when close in Chapter 5
      if (this.world.boatMesh && this.world.chapterId === 5) {
        if (this.world.boatMesh.position.distanceTo(this.localPos) < 2.2) {
          this.world.boatMesh.position.x = THREE.MathUtils.lerp(this.world.boatMesh.position.x, this.localPos.x, 0.12);
          this.world.boatMesh.position.z = THREE.MathUtils.lerp(this.world.boatMesh.position.z, this.localPos.z, 0.12);
          this.world.boatMesh.rotation.y = this.localRotY + Math.PI;
        }
      }

      // Nearby interactables & pressure plates
      let promptLabel: string | null = null;
      for (const it of this.world.interactables) {
        const d = Math.hypot(this.localPos.x - it.position.x, this.localPos.z - it.position.z);
        if (it.type === 'plate') {
          const pressed = d < it.radius || this.hasBlockOn(it.position);
          if (this.lastPlateStates[it.id] !== pressed) {
            this.lastPlateStates[it.id] = pressed;
            this.handleLocalPuzzleInteract({ type: 'plate', targetId: it.id, active: pressed });
          }
          continue;
        }
        if (d < it.radius) {
          promptLabel = it.getLabel ? it.getLabel() : it.label;
          if (it.type === 'heartlight') {
            if (inp.interactHeld) {
              this.heartlightHolding = true;
              this.heartlightTick += dt;
              if (this.heartlightTick > 0.16) {
                this.heartlightTick = 0;
                this.handleLocalPuzzleInteract({ type: 'heartlight', active: true });
                this.particles.emit('heart', new THREE.Vector3(0, 2.2, 0), 4, 0xff8ec8);
              }
            } else if (this.heartlightHolding) {
              this.heartlightHolding = false;
              this.handleLocalPuzzleInteract({ type: 'heartlight', active: false });
            }
          } else if (inp.interactPressed) {
            if (it.type === 'door') {
              const door = this.world.doors.get(it.id);
              const nextOpen = door ? !door.isOpen() : true;
              if (door) door.setOpen(nextOpen);
              this.handleLocalPuzzleInteract({ type: 'switch', targetId: it.id, active: nextOpen });
              this.audio.playDoorSound(nextOpen);
            } else if (it.type === 'gift') {
              this.handleLocalPuzzleInteract({ type: 'switch', targetId: it.id, active: true });
              this.particles.emit('heart', it.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 12, 0xff8ec8);
              this.particles.emit('sparkle', it.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 14, 0xffe49e);
              this.audio.playCrystalChime();
              this.hooks.onToast("Sovg'a ochildi!", 'love');
            } else if (it.type === 'bench') {
              // Two-player cozy bench sitting: pick an unoccupied seat so both penguins can sit side-by-side!
              const seats = it.seatPositions && it.seatPositions.length > 0
                ? it.seatPositions
                : it.seatPos
                ? [it.seatPos]
                : [];
              let chosenSeat = seats[0];
              if (seats.length >= 2 && this.remoteVisible) {
                const d0 = this.remoteRig.root.position.distanceTo(seats[0]);
                const d1 = this.remoteRig.root.position.distanceTo(seats[1]);
                if (d0 < 0.6 && d1 >= 0.6) {
                  chosenSeat = seats[1];
                } else if (d1 < 0.6 && d0 >= 0.6) {
                  chosenSeat = seats[0];
                } else {
                  chosenSeat =
                    this.localPos.distanceTo(seats[0]) <= this.localPos.distanceTo(seats[1])
                      ? seats[0]
                      : seats[1];
                }
              }
              if (chosenSeat) {
                const rot = it.seatRotY ?? 0;
                this.localPos.copy(chosenSeat);
                this.localRotY = rot;
                this.seatStandPos.set(
                  chosenSeat.x + Math.sin(rot) * 1.15,
                  0,
                  chosenSeat.z + Math.cos(rot) * 1.15
                );
              }
              this.localVel.set(0, 0, 0);
              this.localGrounded = true;
              this.seatedOnBench = true;
              this.activeEmote = 'sit';
              this.activeEmoteTimer = 999;
              this.audio.playChirp(this.localRig.role === 'female');
            } else if (it.type === 'fountain') {
              it.onTrigger?.();
              this.particles.emit('heart', new THREE.Vector3(0, 2.8, 2.5), 18, 0xff80b5);
              this.particles.emit('sparkle', new THREE.Vector3(0, 2.4, 2.5), 14, 0xffe49e);
              this.audio.playCrystalChime();
              this.hooks.onToast('Yurak nuri porladi!', 'love');
            } else if (it.type === 'wardrobe') {
              const res = it.onTrigger?.();
              this.audio.playDoorSound(Boolean(res?.wardrobeOpen));
            } else if (it.type === 'lamp') {
              const res = it.onTrigger?.();
              this.audio.playCrystalChime();
              this.hooks.onToast(res?.lampOn ? 'Chiroq yoqildi' : 'Chiroq o‘chirildi', 'info');
            } else if (it.type === 'book') {
              const res = it.onTrigger?.();
              if (res?.bookTitle && res?.bookPages?.length) {
                this.audio.playCrystalChime();
                this.hooks.onBookRead?.(res.bookTitle, res.bookPages);
              }
            } else if (it.type === 'switch') {
              this.handleLocalPuzzleInteract({ type: 'switch', targetId: it.id, active: true });
              this.particles.emit('sparkle', it.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 14, 0xffe49e);
              this.audio.playCrystalChime();
            } else if (it.type === 'snowman') {
              this.handleLocalPuzzleInteract({ type: 'snowman' });
            } else if (it.type === 'portal') {
              if (this.currentRoom?.puzzle.chapterComplete || this.soloMode) {
                this.handleLocalPuzzleInteract({ type: 'portal' });
              } else {
                this.hooks.onToast('Complete the chapter puzzle together first!', 'warn');
              }
            }
          }
        }
      }
      this.hooks.onPromptChange(promptLabel);

      // Update local rig
      this.localRig.root.position.copy(this.localPos);
      this.localRig.root.rotation.y = this.localRotY;
      this.localRig.update(dt, this.elapsed, this.localAnim, horizSpeed);

      // Broadcast movement
      if (!this.soloMode) {
        this.network.sendMove({
          position: { x: this.localPos.x, y: this.localPos.y, z: this.localPos.z },
          rotationY: this.localRotY,
          velocity: { x: this.localVel.x, y: this.localVel.y, z: this.localVel.z },
          anim: this.localAnim,
          isGrounded: this.localGrounded,
          carryingItemId: null,
          inBoat: false,
        });
      }
    }

    // Smooth remote player interpolation with velocity prediction for weak internet
    this.remoteRig.root.visible = this.remoteVisible;
    if (this.remoteVisible) {
      const sinceMove = (performance.now() - this.lastRemoteMoveAt) / 1000;
      if (this.lastRemoteMoveAt > 0 && sinceMove < 0.32 && this.remoteSpeed > 0.2) {
        this.remoteTargetPos.addScaledVector(this.remoteVel, dt * 0.65);
      } else if (sinceMove > 0.45 && this.remoteAnim !== 'idle') {
        this.remoteSpeed *= Math.exp(-8 * dt);
        if (this.remoteSpeed < 0.15) this.remoteAnim = 'idle';
      }
      const dist = this.remoteRig.root.position.distanceTo(this.remoteTargetPos);
      if (dist > 6) {
        this.remoteRig.root.position.copy(this.remoteTargetPos);
      } else {
        this.remoteRig.root.position.lerp(this.remoteTargetPos, 1 - Math.exp(-7.5 * dt));
      }
      let rdiff = this.remoteTargetRot - this.remoteRig.root.rotation.y;
      while (rdiff > Math.PI) rdiff -= Math.PI * 2;
      while (rdiff < -Math.PI) rdiff += Math.PI * 2;
      this.remoteRig.root.rotation.y += rdiff * (1 - Math.exp(-9 * dt));
      this.remoteRig.update(dt, this.elapsed + 0.5, this.remoteAnim, this.remoteSpeed);
    }

    let insideCottage = null;
    for (const c of this.world.doors.values()) {
      if (c.containsPoint(this.localPos)) {
        insideCottage = c;
        break;
      }
    }
    this.camRig.update(this.camera, this.localPos, dt, {
      indoor: this.world.chapterId === 0,
      insideCottage,
    });
    this.particles.update(dt, this.elapsed, this.localPos);
    if (this.world.chapterId === 0 && Math.random() < 0.18) {
      this.particles.emit('ember', new THREE.Vector3(0, 0.7, -4.0), 1);
    }
    this.renderer.render(this.scene, this.camera);
  };

  private hasBlockOn(pos: THREE.Vector3): boolean {
    for (const mesh of this.world.iceBlocks.values()) {
      if (Math.hypot(mesh.position.x - pos.x, mesh.position.z - pos.z) < 1.65) return true;
    }
    return false;
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.input.detach(this.renderer.domElement);
    this.audio.dispose();
    this.network.disconnect();
    this.textures.disposeAll();
    this.renderer.dispose();
  }
}

import crypto from 'crypto';
import { CHAPTERS, COLLECTIBLES, createInitialPuzzleState } from '../shared/chapters.js';
import {
  ChapterId,
  CosmeticLoadout,
  HouseDecorItem,
  PenguinRole,
  PlayerState,
  RoomState,
  Vec3,
} from '../shared/types.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(existing: Set<string>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function generateToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function defaultLoadoutForRole(role: PenguinRole): CosmeticLoadout {
  return role === 'male'
    ? { scarfId: 'scarf_blue', hatId: 'hat_none', accessoryId: 'acc_none' }
    : { scarfId: 'scarf_pink', hatId: 'hat_none', accessoryId: 'acc_flower' };
}

function clampVec3(v: Vec3, limit = 120): Vec3 {
  return {
    x: Number.isFinite(v.x) ? Math.max(-limit, Math.min(limit, v.x)) : 0,
    y: Number.isFinite(v.y) ? Math.max(-20, Math.min(40, v.y)) : 0,
    z: Number.isFinite(v.z) ? Math.max(-limit, Math.min(limit, v.z)) : 0,
  };
}

export class RoomManager {
  private rooms = new Map<string, RoomState>();
  private socketToRoom = new Map<string, { code: string; playerId: string }>();

  public getRoom(code: string): RoomState | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  public getRoomBySocket(socketId: string): { room: RoomState; player: PlayerState } | undefined {
    const entry = this.socketToRoom.get(socketId);
    if (!entry) return undefined;
    const room = this.rooms.get(entry.code);
    if (!room) return undefined;
    const player = room.players[entry.playerId];
    if (!player) return undefined;
    return { room, player };
  }

  public createRoom(
    socketId: string,
    name: string,
    preferredRole: PenguinRole = 'male'
  ): { room: RoomState; player: PlayerState } {
    const code = generateRoomCode(new Set(this.rooms.keys()));
    const cleanName = (name || 'Penguin').trim().slice(0, 18) || 'Penguin';
    const chapterId: ChapterId = 1;
    const spawn = preferredRole === 'male' ? CHAPTERS[chapterId].spawnMale : CHAPTERS[chapterId].spawnFemale;

    const player: PlayerState = {
      id: socketId,
      sessionToken: generateToken(),
      name: cleanName,
      role: preferredRole,
      position: { ...spawn },
      rotationY: Math.PI,
      velocity: { x: 0, y: 0, z: 0 },
      anim: 'idle',
      isGrounded: true,
      isReady: true,
      isConnected: true,
      lastSeen: Date.now(),
      cosmetics: defaultLoadoutForRole(preferredRole),
      holdingHandsWith: null,
      activeEmote: null,
      carryingItemId: null,
      inBoat: false,
    };

    const room: RoomState = {
      code,
      chapterId,
      unlockedChapter: 1,
      phase: 'lobby',
      players: { [socketId]: player },
      collectibles: [],
      unlockedCosmetics: ['scarf_blue', 'scarf_pink', 'hat_none', 'acc_none', 'acc_flower'],
      houseDecor: [
        {
          id: 'default_lamp_1',
          itemId: 'decor_lamp',
          position: { x: -3.2, y: 0, z: -2.2 },
          rotationY: 0.4,
          placedBy: 'female',
        },
        {
          id: 'default_plant_1',
          itemId: 'decor_plant',
          position: { x: 3.4, y: 0, z: -2.1 },
          rotationY: -0.3,
          placedBy: 'male',
        },
      ],
      puzzle: createInitialPuzzleState(chapterId),
      createdAt: Date.now(),
      memoriesFound: [],
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socketId, { code, playerId: socketId });
    return { room, player };
  }

  public joinRoom(
    socketId: string,
    codeRaw: string,
    name: string,
    sessionToken?: string,
    preferredRole?: PenguinRole
  ): { ok: true; room: RoomState; player: PlayerState; reconnected: boolean } | { ok: false; error: string } {
    const code = codeRaw.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found. Check the invitation code and try again.' };
    }

    // Attempt reconnection via sessionToken
    if (sessionToken) {
      const existing = Object.values(room.players).find((p) => p.sessionToken === sessionToken);
      if (existing) {
        delete room.players[existing.id];
        existing.id = socketId;
        existing.isConnected = true;
        existing.lastSeen = Date.now();
        if (name && name.trim()) existing.name = name.trim().slice(0, 18);
        room.players[socketId] = existing;
        this.socketToRoom.set(socketId, { code, playerId: socketId });
        return { ok: true, room, player: existing, reconnected: true };
      }
    }

    const activePlayers = Object.values(room.players);
    if (activePlayers.length >= 2) {
      // Allow taking over a disconnected slot if there's one
      const disconnected = activePlayers.find((p) => !p.isConnected);
      if (!disconnected) {
        return { ok: false, error: 'This private room already has two penguins.' };
      }
      delete room.players[disconnected.id];
      disconnected.id = socketId;
      disconnected.sessionToken = generateToken();
      disconnected.isConnected = true;
      disconnected.name = (name || disconnected.name).trim().slice(0, 18) || 'Penguin';
      disconnected.lastSeen = Date.now();
      room.players[socketId] = disconnected;
      this.socketToRoom.set(socketId, { code, playerId: socketId });
      return { ok: true, room, player: disconnected, reconnected: true };
    }

    const takenRole = activePlayers[0]?.role;
    const role: PenguinRole = takenRole
      ? takenRole === 'male'
        ? 'female'
        : 'male'
      : preferredRole || 'female';

    const spawn = role === 'male' ? CHAPTERS[room.chapterId].spawnMale : CHAPTERS[room.chapterId].spawnFemale;
    const cleanName = (name || (role === 'male' ? 'Pip' : 'Lumi')).trim().slice(0, 18) || 'Penguin';

    const player: PlayerState = {
      id: socketId,
      sessionToken: generateToken(),
      name: cleanName,
      role,
      position: { ...spawn },
      rotationY: Math.PI,
      velocity: { x: 0, y: 0, z: 0 },
      anim: 'idle',
      isGrounded: true,
      isReady: true,
      isConnected: true,
      lastSeen: Date.now(),
      cosmetics: defaultLoadoutForRole(role),
      holdingHandsWith: null,
      activeEmote: null,
      carryingItemId: null,
      inBoat: false,
    };

    room.players[socketId] = player;
    this.socketToRoom.set(socketId, { code, playerId: socketId });
    return { ok: true, room, player, reconnected: false };
  }

  public disconnectSocket(socketId: string): { room: RoomState; player: PlayerState } | undefined {
    const entry = this.socketToRoom.get(socketId);
    if (!entry) return undefined;
    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(entry.code);
    if (!room) return undefined;
    const player = room.players[entry.playerId];
    if (!player) return undefined;
    player.isConnected = false;
    player.lastSeen = Date.now();
    player.holdingHandsWith = null;
    return { room, player };
  }

  public setChapter(room: RoomState, chapterId: ChapterId): void {
    room.chapterId = chapterId;
    if (chapterId > 0 && chapterId > room.unlockedChapter) {
      room.unlockedChapter = chapterId;
    }
    room.puzzle = createInitialPuzzleState(chapterId);
    room.phase = chapterId === 6 ? 'playing' : 'playing';
    const meta = CHAPTERS[chapterId];
    for (const p of Object.values(room.players)) {
      p.position = p.role === 'male' ? { ...meta.spawnMale } : { ...meta.spawnFemale };
      p.velocity = { x: 0, y: 0, z: 0 };
      p.rotationY = Math.PI;
      p.anim = 'idle';
      p.holdingHandsWith = null;
      p.carryingItemId = null;
      p.inBoat = false;
    }
  }

  public updatePlayerMove(player: PlayerState, pos: Vec3, rotY: number, vel: Vec3, anim: PlayerState['anim'], isGrounded: boolean, carryingItemId: string | null, inBoat: boolean): void {
    player.position = clampVec3(pos);
    player.rotationY = Number.isFinite(rotY) ? rotY : 0;
    player.velocity = clampVec3(vel, 35);
    player.anim = anim;
    player.isGrounded = Boolean(isGrounded);
    player.carryingItemId = carryingItemId;
    player.inBoat = Boolean(inBoat);
    player.lastSeen = Date.now();
  }

  public addCollectible(room: RoomState, id: string): { added: boolean; memoryText?: string; title?: string } {
    const def = COLLECTIBLES.find((c) => c.id === id);
    if (!def) return { added: false };
    if (room.collectibles.includes(id)) return { added: false };
    room.collectibles.push(id);
    if (def.type === 'memory' && !room.memoriesFound.includes(id)) {
      room.memoriesFound.push(id);
    }
    return { added: true, memoryText: def.storyText, title: def.title };
  }

  public addHouseDecor(room: RoomState, item: HouseDecorItem): void {
    if (room.houseDecor.length >= 24) {
      room.houseDecor.shift();
    }
    room.houseDecor.push({
      ...item,
      position: clampVec3(item.position, 8),
    });
  }

  public removeHouseDecor(room: RoomState, decorId: string): void {
    room.houseDecor = room.houseDecor.filter((d) => d.id !== decorId);
  }

  public cleanupStaleRooms(maxIdleMs = 1000 * 60 * 60 * 4): number {
    const now = Date.now();
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      const anyConnected = Object.values(room.players).some((p) => p.isConnected);
      const latestSeen = Math.max(room.createdAt, ...Object.values(room.players).map((p) => p.lastSeen));
      if (!anyConnected && now - latestSeen > maxIdleMs) {
        this.rooms.delete(code);
        removed++;
      }
    }
    return removed;
  }

  public getStats(): { rooms: number; connectedPlayers: number } {
    let connectedPlayers = 0;
    for (const r of this.rooms.values()) {
      connectedPlayers += Object.values(r.players).filter((p) => p.isConnected).length;
    }
    return { rooms: this.rooms.size, connectedPlayers };
  }
}

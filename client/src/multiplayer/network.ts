import { io, Socket } from 'socket.io-client';
import {
  ChapterId,
  CosmeticLoadout,
  EmoteType,
  HouseDecorItem,
  InteractPayload,
  PenguinRole,
  PlayerMovePayload,
  PuzzleState,
  RoomState,
  SnowballEvent,
} from '@shared/types';

export interface NetworkCallbacks {
  onConnect?: () => void;
  onDisconnect?: () => void;
  onRoomUpdated?: (room: RoomState, notice?: string) => void;
  onChapterChanged?: (room: RoomState, chapterId: ChapterId) => void;
  onPlayerMoved?: (data: PlayerMovePayload & { id: string }) => void;
  onPlayerEmoted?: (data: { fromId: string; role: PenguinRole; emote: EmoteType; holdingHandsWith: string | null }) => void;
  onPuzzleUpdated?: (puzzle: PuzzleState) => void;
  onCollectibleFound?: (data: { id: string; title?: string; memoryText?: string; collectibles: string[]; memoriesFound: string[] }) => void;
  onSnowball?: (evt: SnowballEvent) => void;
  onEnding?: (room: RoomState) => void;
}

export class NetworkClient {
  private socket: Socket | null = null;
  private lastMoveSent = 0;
  private lastMoveSig = '';
  public connected = false;
  public playerId = '';
  public sessionToken = '';
  public roomCode = '';
  public role: PenguinRole = 'male';

  public connect(callbacks: NetworkCallbacks): void {
    if (this.socket) return;
    const url = (import.meta.env.VITE_SERVER_URL as string) || undefined;
    this.socket = io(url, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 4000,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      callbacks.onConnect?.();
      // Auto-attempt session rejoin if we had an active room
      const savedCode = sessionStorage.getItem('th_room');
      const savedToken = sessionStorage.getItem('th_token');
      const savedName = sessionStorage.getItem('th_name') || 'Penguin';
      if (savedCode && savedToken && this.roomCode === savedCode) {
        this.joinRoom(savedCode, savedName, savedToken).catch(() => {});
      }
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      callbacks.onDisconnect?.();
    });

    this.socket.on('room:updated', (data: { room: RoomState; notice?: string }) => {
      callbacks.onRoomUpdated?.(data.room, data.notice);
    });

    this.socket.on('chapter:changed', (data: { room: RoomState; chapterId: ChapterId }) => {
      callbacks.onChapterChanged?.(data.room, data.chapterId);
    });

    this.socket.on('player:moved', (data: PlayerMovePayload & { id: string }) => {
      callbacks.onPlayerMoved?.(data);
    });

    this.socket.on('player:emoted', (data) => {
      callbacks.onPlayerEmoted?.(data);
    });

    this.socket.on('puzzle:updated', (data: { puzzle: PuzzleState }) => {
      callbacks.onPuzzleUpdated?.(data.puzzle);
    });

    this.socket.on('collectible:found', (data) => {
      callbacks.onCollectibleFound?.(data);
    });

    this.socket.on('snowball:spawned', (evt: SnowballEvent) => {
      callbacks.onSnowball?.(evt);
    });

    this.socket.on('game:ending', (data: { room: RoomState }) => {
      callbacks.onEnding?.(data.room);
    });
  }

  public createRoom(name: string, preferredRole: PenguinRole = 'male'): Promise<{ ok: true; room: RoomState; playerId: string; role: PenguinRole }> {
    return new Promise((resolve, reject) => {
      if (!this.socket) return reject(new Error('Not connected to server'));
      this.socket.emit('room:create', { name, preferredRole }, (res: { ok: boolean; room: RoomState; playerId: string; sessionToken: string; role: PenguinRole; error?: string }) => {
        if (!res?.ok) return reject(new Error(res?.error || 'Could not create room'));
        this.playerId = res.playerId;
        this.sessionToken = res.sessionToken;
        this.roomCode = res.room.code;
        this.role = res.role;
        sessionStorage.setItem('th_room', res.room.code);
        sessionStorage.setItem('th_token', res.sessionToken);
        sessionStorage.setItem('th_name', name);
        resolve(res as { ok: true; room: RoomState; playerId: string; role: PenguinRole });
      });
    });
  }

  public joinRoom(
    code: string,
    name: string,
    sessionToken?: string
  ): Promise<{ ok: true; room: RoomState; playerId: string; role: PenguinRole; reconnected?: boolean }> {
    return new Promise((resolve, reject) => {
      if (!this.socket) return reject(new Error('Not connected to server'));
      this.socket.emit('room:join', { code, name, sessionToken }, (res: { ok: boolean; room: RoomState; playerId: string; sessionToken: string; role: PenguinRole; error?: string }) => {
        if (!res?.ok) return reject(new Error(res?.error || 'Could not join room'));
        this.playerId = res.playerId;
        this.sessionToken = res.sessionToken;
        this.roomCode = res.room.code;
        this.role = res.role;
        sessionStorage.setItem('th_room', res.room.code);
        sessionStorage.setItem('th_token', res.sessionToken);
        sessionStorage.setItem('th_name', name);
        resolve(res as { ok: true; room: RoomState; playerId: string; role: PenguinRole; reconnected?: boolean });
      });
    });
  }

  public startGame(chapterId?: ChapterId): void {
    this.socket?.emit('game:start', chapterId);
  }

  public changeChapter(chapterId: ChapterId): void {
    this.socket?.emit('chapter:change', chapterId);
  }

  public sendReady(ready: boolean): void {
    this.socket?.emit('room:ready', ready);
  }

  public sendMove(payload: PlayerMovePayload, force = false): void {
    const now = performance.now();
    const r = (n: number) => Math.round(n * 1000) / 1000;
    const compact: PlayerMovePayload = {
      ...payload,
      position: { x: r(payload.position.x), y: r(payload.position.y), z: r(payload.position.z) },
      rotationY: r(payload.rotationY),
      velocity: { x: r(payload.velocity.x), y: r(payload.velocity.y), z: r(payload.velocity.z) },
    };
    const sig = `${compact.position.x},${compact.position.y},${compact.position.z},${compact.rotationY},${compact.anim}`;
    const changed = sig !== this.lastMoveSig;
    const elapsed = now - this.lastMoveSent;
    if (!force) {
      if (changed && elapsed < 66) return; // ~15 Hz when moving
      if (!changed && elapsed < 500) return; // 2 Hz heartbeat when idle
    }
    this.lastMoveSent = now;
    this.lastMoveSig = sig;
    this.socket?.emit('player:move', compact);
  }

  public sendEmote(emote: EmoteType): void {
    this.socket?.emit('player:emote', emote);
  }

  public sendSnowball(origin: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }): void {
    this.socket?.emit('player:snowball', { origin, direction });
  }

  public sendInteract(payload: InteractPayload): void {
    this.socket?.emit('puzzle:interact', payload);
  }

  public sendCosmetics(loadout: CosmeticLoadout): void {
    this.socket?.emit('player:cosmetics', loadout);
  }

  public placeHouseDecor(item: Omit<HouseDecorItem, 'id' | 'placedBy'>): void {
    this.socket?.emit('house:place', item);
  }

  public removeHouseDecor(decorId: string): void {
    this.socket?.emit('house:remove', decorId);
  }

  public leaveRoom(): void {
    this.socket?.emit('room:leave');
    this.clearSession();
  }

  public clearSession(): void {
    sessionStorage.removeItem('th_room');
    sessionStorage.removeItem('th_token');
    this.roomCode = '';
    this.sessionToken = '';
  }

  public disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.connected = false;
  }
}

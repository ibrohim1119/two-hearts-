import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import { RoomManager } from './roomManager.js';
import {
  ChapterId,
  CosmeticLoadout,
  CreateRoomPayload,
  EmoteType,
  HouseDecorItem,
  InteractPayload,
  JoinRoomPayload,
  PlayerMovePayload,
  SnowballEvent,
} from '../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 30000,
});

const rooms = new RoomManager();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'two-hearts-multiplayer',
    ...rooms.getStats(),
    uptime: Math.floor(process.uptime()),
  });
});

// Serve built client when running in production (supports both Bun source and compiled dist-server/server/index.js)
const distCandidates = [
  path.resolve(__dirname, '../dist'),
  path.resolve(__dirname, '../../dist'),
];
const distPath = distCandidates.find((p) => fs.existsSync(p));
if (distPath) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/socket.io') || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.on('room:create', (payload: CreateRoomPayload, cb?: (res: unknown) => void) => {
    const { room, player } = rooms.createRoom(socket.id, payload?.name, payload?.preferredRole || 'male');
    socket.join(room.code);
    const response = {
      ok: true,
      room,
      playerId: player.id,
      sessionToken: player.sessionToken,
      role: player.role,
    };
    cb?.(response);
  });

  socket.on('room:join', (payload: JoinRoomPayload, cb?: (res: unknown) => void) => {
    const res = rooms.joinRoom(
      socket.id,
      payload?.code || '',
      payload?.name || 'Penguin',
      payload?.sessionToken,
      payload?.preferredRole
    );
    if (!res.ok) {
      cb?.(res);
      return;
    }
    socket.join(res.room.code);
    const response = {
      ok: true,
      room: res.room,
      playerId: res.player.id,
      sessionToken: res.player.sessionToken,
      role: res.player.role,
      reconnected: res.reconnected,
    };
    cb?.(response);
    socket.to(res.room.code).emit('room:updated', {
      room: res.room,
      notice: res.reconnected
        ? `${res.player.name} reconnected!`
        : `${res.player.name} joined your journey!`,
    });
  });

  socket.on('room:ready', (isReady: boolean) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx) return;
    ctx.player.isReady = Boolean(isReady);
    io.to(ctx.room.code).emit('room:updated', { room: ctx.room });
  });

  socket.on('game:start', (chapterId?: ChapterId) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx) return;
    const targetChapter: ChapterId =
      chapterId !== undefined && chapterId >= 0 && chapterId <= 6 ? chapterId : ctx.room.chapterId || 1;
    rooms.setChapter(ctx.room, targetChapter);
    io.to(ctx.room.code).emit('chapter:changed', { room: ctx.room, chapterId: targetChapter });
  });

  socket.on('chapter:change', (chapterId: ChapterId) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx) return;
    if (chapterId < 0 || chapterId > 6) return;
    rooms.setChapter(ctx.room, chapterId);
    io.to(ctx.room.code).emit('chapter:changed', { room: ctx.room, chapterId });
  });

  socket.on('player:move', (payload: PlayerMovePayload) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx || !payload?.position) return;
    rooms.updatePlayerMove(
      ctx.player,
      payload.position,
      payload.rotationY,
      payload.velocity || { x: 0, y: 0, z: 0 },
      payload.anim || 'idle',
      payload.isGrounded,
      payload.carryingItemId ?? null,
      payload.inBoat
    );
    socket.to(ctx.room.code).volatile.emit('player:moved', {
      id: ctx.player.id,
      position: ctx.player.position,
      rotationY: ctx.player.rotationY,
      velocity: ctx.player.velocity,
      anim: ctx.player.anim,
      isGrounded: ctx.player.isGrounded,
      carryingItemId: ctx.player.carryingItemId,
      inBoat: ctx.player.inBoat,
    });
  });

  socket.on('player:emote', (emote: EmoteType) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx) return;
    ctx.player.activeEmote = emote;

    if (emote === 'holdhands') {
      const other = Object.values(ctx.room.players).find((p) => p.id !== ctx.player.id && p.isConnected);
      if (other) {
        if (ctx.player.holdingHandsWith === other.id) {
          ctx.player.holdingHandsWith = null;
          other.holdingHandsWith = null;
        } else {
          ctx.player.holdingHandsWith = other.id;
          other.holdingHandsWith = ctx.player.id;
        }
      }
    }

    io.to(ctx.room.code).emit('player:emoted', {
      fromId: ctx.player.id,
      role: ctx.player.role,
      emote,
      holdingHandsWith: ctx.player.holdingHandsWith,
    });
  });

  socket.on('player:snowball', (payload: { origin: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number } }) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx || !payload?.origin || !payload?.direction) return;
    const evt: SnowballEvent = {
      id: `${socket.id}-${Date.now()}`,
      fromId: ctx.player.id,
      origin: payload.origin,
      direction: payload.direction,
      timestamp: Date.now(),
    };
    io.to(ctx.room.code).emit('snowball:spawned', evt);
  });

  socket.on('player:cosmetics', (loadout: CosmeticLoadout) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx || !loadout) return;
    ctx.player.cosmetics = loadout;
    io.to(ctx.room.code).emit('room:updated', { room: ctx.room });
  });

  socket.on('puzzle:interact', (payload: InteractPayload) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx || !payload) return;
    const { room, player } = ctx;
    const p = room.puzzle;

    switch (payload.type) {
      case 'plate':
        if (payload.targetId) {
          p.plates[payload.targetId] = Boolean(payload.active);
        }
        break;
      case 'switch':
        if (payload.targetId) {
          p.switches[payload.targetId] = payload.active ?? true;
        }
        break;
      case 'block':
        if (payload.targetId && payload.position) {
          p.blocks[payload.targetId] = payload.position;
        }
        break;
      case 'snowman':
        if (p.snowmanStage < 3) {
          p.snowmanStage += 1;
        }
        break;
      case 'boat':
        if (payload.position) {
          p.boatPos = payload.position;
          if (typeof payload.rotationY === 'number') p.boatRotY = payload.rotationY;
        }
        break;
      case 'heartlight':
        if (payload.active) {
          if (!p.heartlightPlayers.includes(player.id)) p.heartlightPlayers.push(player.id);
        } else {
          p.heartlightPlayers = p.heartlightPlayers.filter((id) => id !== player.id);
        }
        // Advance progress if at least both connected players (or solo test if alone) hold E
        const connectedCount = Object.values(room.players).filter((pl) => pl.isConnected).length;
        if (p.heartlightPlayers.length >= Math.max(1, connectedCount)) {
          p.heartlightProgress = Math.min(1, p.heartlightProgress + 0.08);
          if (p.heartlightProgress >= 1) {
            p.chapterComplete = true;
            room.phase = 'ending';
            io.to(room.code).emit('game:ending', { room });
          }
        }
        break;
      case 'collect':
        if (payload.targetId) {
          const added = rooms.addCollectible(room, payload.targetId);
          if (added.added) {
            io.to(room.code).emit('collectible:found', {
              id: payload.targetId,
              title: added.title,
              memoryText: added.memoryText,
              collectibles: room.collectibles,
              memoriesFound: room.memoriesFound,
            });
          }
        }
        break;
      case 'portal':
        if (room.chapterId >= 1 && room.chapterId < 6) {
          const next = (room.chapterId + 1) as ChapterId;
          rooms.setChapter(room, next);
          io.to(room.code).emit('chapter:changed', { room, chapterId: next });
          return;
        }
        break;
      default:
        break;
    }

    // Evaluate chapter objective completion server-side
    evaluateChapterGoal(room);
    io.to(room.code).emit('puzzle:updated', { puzzle: p });
  });

  socket.on('house:place', (item: HouseDecorItem) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx || !item) return;
    rooms.addHouseDecor(ctx.room, {
      ...item,
      id: `decor_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      placedBy: ctx.player.role,
    });
    io.to(ctx.room.code).emit('room:updated', { room: ctx.room });
  });

  socket.on('house:remove', (decorId: string) => {
    const ctx = rooms.getRoomBySocket(socket.id);
    if (!ctx || !decorId) return;
    rooms.removeHouseDecor(ctx.room, decorId);
    io.to(ctx.room.code).emit('room:updated', { room: ctx.room });
  });

  socket.on('room:leave', () => {
    const res = rooms.disconnectSocket(socket.id);
    if (!res) return;
    socket.leave(res.room.code);
    socket.to(res.room.code).emit('room:updated', {
      room: res.room,
      notice: `${res.player.name} left the room.`,
    });
  });

  socket.on('disconnect', () => {
    const res = rooms.disconnectSocket(socket.id);
    if (!res) return;
    socket.to(res.room.code).emit('room:updated', {
      room: res.room,
      notice: `${res.player.name} disconnected. Waiting for reconnection...`,
    });
  });
});

function evaluateChapterGoal(room: { chapterId: ChapterId; puzzle: any }): void {
  const p = room.puzzle;
  if (room.chapterId === 1) {
    if (p.switches['ch1_crystal']) {
      p.chapterComplete = true;
      p.objectiveText = 'The First Crystal glows! Walk into the shimmering portal ahead.';
    }
  } else if (room.chapterId === 2) {
    if (p.switches['ch2_bridge_locked'] || (p.plates['ch2_plate_a'] && p.plates['ch2_plate_b'])) {
      p.switches['ch2_bridge_locked'] = true;
      p.chapterComplete = true;
      p.objectiveText = 'The Frozen Bridge is restored! Cross together to the forest portal.';
    }
  } else if (room.chapterId === 3) {
    const lit = ['ch3_lantern_1', 'ch3_lantern_2', 'ch3_lantern_3'].filter((k) => p.switches[k]).length;
    if (lit >= 3) {
      p.chapterComplete = true;
      p.objectiveText = 'All 3 lanterns shine! Enter the moonlit arch to reach the mountain.';
    } else {
      p.objectiveText = `Find and light the lost lanterns together (${lit}/3).`;
    }
  } else if (room.chapterId === 4) {
    const anchors = ['ch4_anchor_1', 'ch4_anchor_2'].filter((k) => p.switches[k]).length;
    if (anchors >= 2) {
      p.chapterComplete = true;
      p.objectiveText = 'Summit anchors ignited! Step through the ridge portal to the Starlight Ocean.';
    } else {
      p.objectiveText = `Climb together and ignite the summit anchors (${anchors}/2).`;
    }
  } else if (room.chapterId === 5) {
    const beacons = ['ch5_beacon_1', 'ch5_beacon_2', 'ch5_beacon_3'].filter((k) => p.switches[k]).length;
    if (beacons >= 3) {
      p.chapterComplete = true;
      p.objectiveText = 'The Starlight Path awakens! Sail to the northern portal for the Summit.';
    } else {
      p.objectiveText = `Light the 3 island beacons together (${beacons}/3).`;
    }
  }
}

setInterval(() => {
  rooms.cleanupStaleRooms();
}, 1000 * 60 * 10);

server.listen(PORT, HOST, () => {
  console.log(`TWO HEARTS multiplayer server listening on http://${HOST}:${PORT}`);
});

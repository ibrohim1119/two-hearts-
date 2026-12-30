# TWO HEARTS: A Journey Together

A browser-based 3D cooperative multiplayer adventure game built with **Three.js**, **TypeScript**, **Vite**, **Express**, and **Socket.IO**.

> *"Two little penguins, one unforgettable journey."*

## Features

- **Real Online 2-Player Multiplayer**: Private room codes (6 characters), shareable invite links (`?room=CODE`), session token reconnection, real-time movement/animation/puzzle/collectible/decoration sync, and graceful disconnect handling.
- **Expressive 3D Penguin Characters**: Procedurally sculpted male (blue knitted scarf with snowflake emblem) and female (pink knitted scarf with pink blossom flower) penguins with feather textures, blinking eyes, articulated flippers, physics-animated scarf tails, customizable scarves/hats/accessories, and smooth crossfaded animations.
- **6 Chapters + Shared Cozy Cabin**:
  - **Home — Our Cozy Cabin**: Warm wooden interior, flickering fireplace, two beds, picture frames, and synced decoration placement.
  - **Chapter I — The Forgotten Village**: Snowy cottages, glowing windows, frozen fountain, cooperative snowman builder, snowball throwing, and the First Crystal.
  - **Chapter II — The Frozen River**: Transparent crystalline ice, pressure plates, pushable ice block, and a raiseable bridge.
  - **Chapter III — The Mysterious Forest**: Glowing mushrooms, moonlight fog, and 3 lost lanterns to ignite together.
  - **Chapter IV — The Ice Mountain**: Rising snowy & icy terraces, gusting snowstorm particles, and summit anchors.
  - **Chapter V — The Starlight Ocean**: Glowing starlight sea, islands, cooperative boat, and 3 star beacons.
  - **Chapter VI — The Heartlight**: Summit crystal dual activation, expanding Northern Lights aurora shader, and emotional ending sequence.
- **Romantic Interactions**: Hold flippers, hug, kiss, send hearts, wave, dance, sit together, throw snowballs, build a snowman, and save PNG photographs.
- **Procedural Audio & WebGL Optimization**: Dynamic Web Audio chord progressions per chapter, wind ambience, footsteps, crystal chimes, and penguin chirps. Includes **Low / Medium / High** graphics presets, adaptive pixel ratio capping, and object-pooled particles.
- **Desktop & Mobile Ready**: WASD + Space + Shift + E + Mouse drag orbit (ESC pause) on desktop; responsive virtual joystick, camera touch pad, and large touch buttons on Android & iPhone Safari.

## Project Structure

```text
two-hearts/
├── client/
│   ├── index.html
│   └── src/
│       ├── characters/penguin.ts      # Sculpted male/female penguins & animations
│       ├── engine/                    # Quality presets, PBR canvas textures, audio, camera, input, particles
│       ├── game/Game.ts               # Core game loop, physics, chapter transitions, sync
│       ├── multiplayer/network.ts     # Socket.IO client & session reconnection
│       ├── ui/styles.css              # Responsive glassmorphic UI & mobile controls
│       ├── world/                     # Sky/aurora shaders, props, 6 chapters & cozy cabin
│       └── main.ts                    # UI wiring & touch controls
├── server/
│   ├── index.ts                       # Express + Socket.IO multiplayer server
│   └── roomManager.ts                 # Private rooms, validation, reconnection, cleanup
├── shared/
│   ├── types.ts                       # Shared protocol & state types
│   └── chapters.ts                    # Chapter metadata, collectibles, cosmetics & house catalog
├── .env.example
├── package.json
├── tsconfig.json
├── tsconfig.server.json
└── vite.config.ts
```

## Quick Start (Local Development)

### Prerequisites
- [Bun](https://bun.sh/) (recommended) **or** Node.js 18+ with npm

### 1. Install Dependencies
```bash
bun install
# or: npm install
```

### 2. Start the Multiplayer Server (Terminal 1)
```bash
bun run dev:server
# Runs on http://localhost:3001
```

### 3. Start the Frontend Client (Terminal 2)
```bash
bun run dev:client
# Runs on http://localhost:5173 (proxies /socket.io and /api to :3001)
```

Open `http://localhost:5173` in two browser windows (or two devices on the same Wi-Fi using your machine's LAN IP) to create and join a private room together! You can also click **Explore Solo (All Chapters)** to try any chapter immediately.

## Production Build & Deployment

```bash
cp .env.example .env
bun run build
bun run start
# Or with Node.js: npm run start:node
```

The Express server automatically serves the built `dist/` frontend alongside Socket.IO on the configured `PORT` (default `3001`).

### Environment Variables
- `PORT`: Server port (default `3001`)
- `HOST`: Bind address (default `0.0.0.0`)
- `CORS_ORIGIN`: Allowed origins (default `*`)
- `VITE_SERVER_URL`: Optional backend URL if hosting frontend and backend on separate domains

## Controls

| Action | Desktop | Mobile |
| :--- | :--- | :--- |
| Move | `WASD` / Arrow Keys | Left Virtual Joystick |
| Rotate Camera | Click & Drag Mouse | Right Touch Pad |
| Jump | `Space` | `JUMP` Button |
| Run / Ice Slide | `Shift` | `RUN` Button |
| Interact / Hold Heartlight | `E` | `ACT` Button |
| Pause & Chapters | `ESC` / `☰` | `☰` Button |
| Emotes / Photo | Bottom Emote Bar | Bottom Emote Bar / `📷` |

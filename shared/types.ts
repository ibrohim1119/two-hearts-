export type PenguinRole = 'male' | 'female';

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'slide'
  | 'getup'
  | 'wave'
  | 'look'
  | 'celebrate'
  | 'hug'
  | 'holdhands'
  | 'kiss'
  | 'sit'
  | 'dance'
  | 'sad'
  | 'help';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 0; // 0 = Shared Cozy House

export type GraphicsPreset = 'low' | 'medium' | 'high';

export type EmoteType =
  | 'holdhands'
  | 'hug'
  | 'kiss'
  | 'wave'
  | 'dance'
  | 'sit'
  | 'photo'
  | 'heart'
  | 'snowball'
  | 'snowman';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CosmeticLoadout {
  scarfId: string;
  hatId: string;
  accessoryId: string;
}

export interface PlayerState {
  id: string;
  sessionToken: string;
  name: string;
  role: PenguinRole;
  position: Vec3;
  rotationY: number;
  velocity: Vec3;
  anim: AnimationState;
  isGrounded: boolean;
  isReady: boolean;
  isConnected: boolean;
  lastSeen: number;
  cosmetics: CosmeticLoadout;
  holdingHandsWith: string | null;
  activeEmote: EmoteType | null;
  carryingItemId: string | null;
  inBoat: boolean;
}

export interface CollectibleDef {
  id: string;
  chapterId: ChapterId;
  type: 'star' | 'heart' | 'snowflake' | 'memory';
  position: Vec3;
  title: string;
  storyText?: string;
}

export interface PuzzleState {
  chapterId: ChapterId;
  /** Pressure plates currently pressed by a player or box */
  plates: Record<string, boolean>;
  /** Switches / lanterns / crystals activated */
  switches: Record<string, boolean>;
  /** Movable physics boxes / ice blocks */
  blocks: Record<string, Vec3>;
  /** Snowman build stage (0-3) in Chapter 1 */
  snowmanStage: number;
  /** Boat transform in Chapter 5 */
  boatPos: Vec3;
  boatRotY: number;
  /** Cooperative crystal activation progress (0-1) in Chapter 6 */
  heartlightProgress: number;
  heartlightPlayers: string[];
  /** Whether the chapter exit portal/condition is unlocked */
  chapterComplete: boolean;
  /** Objective message shown to both players */
  objectiveText: string;
}

export interface HouseDecorItem {
  id: string;
  itemId: string;
  position: Vec3;
  rotationY: number;
  placedBy: PenguinRole;
}

export interface RoomState {
  code: string;
  chapterId: ChapterId;
  unlockedChapter: number;
  phase: 'lobby' | 'playing' | 'paused' | 'ending';
  players: Record<string, PlayerState>;
  collectibles: string[];
  unlockedCosmetics: string[];
  houseDecor: HouseDecorItem[];
  puzzle: PuzzleState;
  createdAt: number;
  memoriesFound: string[];
}

export interface SnowballEvent {
  id: string;
  fromId: string;
  origin: Vec3;
  direction: Vec3;
  timestamp: number;
}

export interface ChatBubbleEvent {
  fromId: string;
  role: PenguinRole;
  kind: 'heart' | 'emote' | 'note';
  value: string;
  timestamp: number;
}

// Socket.IO typed event payloads
export interface JoinRoomPayload {
  code: string;
  name: string;
  sessionToken?: string;
  preferredRole?: PenguinRole;
}

export interface CreateRoomPayload {
  name: string;
  preferredRole?: PenguinRole;
}

export interface PlayerMovePayload {
  position: Vec3;
  rotationY: number;
  velocity: Vec3;
  anim: AnimationState;
  isGrounded: boolean;
  carryingItemId: string | null;
  inBoat: boolean;
}

export interface InteractPayload {
  type: 'plate' | 'switch' | 'block' | 'snowman' | 'boat' | 'heartlight' | 'collect' | 'door' | 'portal' | 'help';
  targetId?: string;
  position?: Vec3;
  rotationY?: number;
  active?: boolean;
}

export interface CosmeticDef {
  id: string;
  name: string;
  slot: 'scarf' | 'hat' | 'accessory';
  color: string;
  accentColor?: string;
  cost: number; // collectibles required (stars+hearts+snowflakes)
  defaultFor?: PenguinRole;
}

export interface HouseCatalogItem {
  id: string;
  name: string;
  category: 'cozy' | 'plant' | 'lamp' | 'decor' | 'memory';
  color: string;
  accent: string;
  cost: number;
}

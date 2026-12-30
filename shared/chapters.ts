import { ChapterId, CollectibleDef, CosmeticDef, HouseCatalogItem, PuzzleState, Vec3 } from './types.js';

export interface ChapterMeta {
  id: ChapterId;
  code: string;
  title: string;
  subtitle: string;
  storyIntro: string;
  objective: string;
  spawnMale: Vec3;
  spawnFemale: Vec3;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogDensity: number;
  ambientColor: number;
  ambientIntensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: Vec3;
  auroraStrength: number;
  snowIntensity: number;
  musicMood: 'village' | 'river' | 'forest' | 'mountain' | 'ocean' | 'heartlight' | 'house';
}

export const CHAPTERS: Record<ChapterId, ChapterMeta> = {
  0: {
    id: 0,
    code: 'HOME',
    title: 'Our Cozy Cabin',
    subtitle: 'A warm little place just for two',
    storyIntro: 'Between adventures, there is always a warm fire, two soft beds, and memories waiting to be displayed.',
    objective: 'Relax together, decorate your cabin, or step out to continue the journey.',
    spawnMale: { x: -1.4, y: 0, z: 2.2 },
    spawnFemale: { x: 1.4, y: 0, z: 2.2 },
    skyTop: 0x1b2745,
    skyBottom: 0x4b425c,
    fogColor: 0x2c2538,
    fogDensity: 0.018,
    ambientColor: 0xffd5a8,
    ambientIntensity: 0.65,
    sunColor: 0xffc68a,
    sunIntensity: 1.2,
    sunPosition: { x: 6, y: 12, z: 8 },
    auroraStrength: 0.35,
    snowIntensity: 0.35,
    musicMood: 'house',
  },
  1: {
    id: 1,
    code: 'CH I',
    title: 'The Forgotten Village',
    subtitle: 'One heart can find the way. Two hearts can bring back the light.',
    storyIntro: 'The Heartlight Crystal shattered, and the sky grew quiet. Explore the cozy village and awaken the first fragment together.',
    objective: 'Explore the village, enter the cozy houses, build the snowman, and awaken the first crystal.',
    spawnMale: { x: -1.8, y: 0, z: 12 },
    spawnFemale: { x: 1.8, y: 0, z: 12 },
    skyTop: 0x1d2b53,
    skyBottom: 0x6f8ab7,
    fogColor: 0x4f688f,
    fogDensity: 0.011,
    ambientColor: 0xadc6f0,
    ambientIntensity: 0.72,
    sunColor: 0xffe4b8,
    sunIntensity: 1.55,
    sunPosition: { x: 24, y: 26, z: 18 },
    auroraStrength: 0.15,
    snowIntensity: 0.6,
    musicMood: 'village',
  },
  2: {
    id: 2,
    code: 'CH II',
    title: 'The Frozen River',
    subtitle: 'Trust across thin ice',
    storyIntro: 'A crystalline river blocks the path. Step together onto the plates and push the ice block to raise the bridge.',
    objective: 'Hold the pressure plates, push the ice block, and cross the river bridge together.',
    spawnMale: { x: -2.0, y: 0, z: 22 },
    spawnFemale: { x: 2.0, y: 0, z: 22 },
    skyTop: 0x152c4e,
    skyBottom: 0x5c8db3,
    fogColor: 0x497699,
    fogDensity: 0.012,
    ambientColor: 0xb0dcff,
    ambientIntensity: 0.7,
    sunColor: 0xdff2ff,
    sunIntensity: 1.4,
    sunPosition: { x: -20, y: 24, z: 16 },
    auroraStrength: 0.2,
    snowIntensity: 0.45,
    musicMood: 'river',
  },
  3: {
    id: 3,
    code: 'CH III',
    title: 'The Whispering Forest',
    subtitle: 'Lanterns in the silver mist',
    storyIntro: 'Ancient pines glow with softly humming mushrooms. Light the three lost lanterns to reveal the moonlit arch.',
    objective: 'Find and light all 3 lost lanterns together, then pass through the glowing arch.',
    spawnMale: { x: -1.6, y: 0, z: 22 },
    spawnFemale: { x: 1.6, y: 0, z: 22 },
    skyTop: 0x0b1630,
    skyBottom: 0x264463,
    fogColor: 0x1b334f,
    fogDensity: 0.021,
    ambientColor: 0x7cb0e0,
    ambientIntensity: 0.62,
    sunColor: 0xbce0ff,
    sunIntensity: 1.1,
    sunPosition: { x: 10, y: 30, z: -15 },
    auroraStrength: 0.4,
    snowIntensity: 0.3,
    musicMood: 'forest',
  },
  4: {
    id: 4,
    code: 'CH IV',
    title: 'The Mountain of Promises',
    subtitle: 'Higher together, step by step',
    storyIntro: 'High winds sweep across the frozen cliffs. Climb carefully and ignite both summit anchors together.',
    objective: 'Climb the ice terraces, activate both summit anchors, and reach the high ridge.',
    spawnMale: { x: -2.0, y: 0, z: 24 },
    spawnFemale: { x: 2.0, y: 0, z: 24 },
    skyTop: 0x162447,
    skyBottom: 0x7c8fb5,
    fogColor: 0x6c82ab,
    fogDensity: 0.013,
    ambientColor: 0xd0e2ff,
    ambientIntensity: 0.72,
    sunColor: 0xffe0cc,
    sunIntensity: 1.45,
    sunPosition: { x: 28, y: 20, z: -12 },
    auroraStrength: 0.35,
    snowIntensity: 1.0,
    musicMood: 'mountain',
  },
  5: {
    id: 5,
    code: 'CH V',
    title: 'The Starlight Ocean',
    subtitle: 'Where the sky meets the sea',
    storyIntro: 'Beyond the mountain lies a mirror-dark sea reflecting fallen stars. Sail between islands and light the beacons.',
    objective: 'Board the boat together, light the 3 island beacons, and reach the Heartlight Isle.',
    spawnMale: { x: -1.4, y: 0.4, z: 22 },
    spawnFemale: { x: 1.4, y: 0.4, z: 22 },
    skyTop: 0x050a1f,
    skyBottom: 0x1a3059,
    fogColor: 0x102242,
    fogDensity: 0.0085,
    ambientColor: 0x6ea6ff,
    ambientIntensity: 0.6,
    sunColor: 0x99d6ff,
    sunIntensity: 1.0,
    sunPosition: { x: -18, y: 28, z: -26 },
    auroraStrength: 0.72,
    snowIntensity: 0.25,
    musicMood: 'ocean',
  },
  6: {
    id: 6,
    code: 'CH VI',
    title: 'Heartlight Summit',
    subtitle: 'The brightest light is the one we create together',
    storyIntro: 'At the summit of the world, the Heartlight Crystal awaits two steady hearts to restore the Northern Lights.',
    objective: 'Stand beside the Heartlight Crystal together and hold Interact (E) to restore the sky.',
    spawnMale: { x: -2.0, y: 0, z: 16 },
    spawnFemale: { x: 2.0, y: 0, z: 16 },
    skyTop: 0x080f29,
    skyBottom: 0x2f3b6e,
    fogColor: 0x1e2b54,
    fogDensity: 0.008,
    ambientColor: 0xaad4ff,
    ambientIntensity: 0.68,
    sunColor: 0xffd1e8,
    sunIntensity: 1.35,
    sunPosition: { x: 0, y: 22, z: -20 },
    auroraStrength: 0.55,
    snowIntensity: 0.5,
    musicMood: 'heartlight',
  },
};

export const COLLECTIBLES: CollectibleDef[] = [
  // Chapter 1: Village
  { id: 'c1_star_1', chapterId: 1, type: 'star', position: { x: -9, y: 1.0, z: 4 }, title: 'Lantern Star' },
  { id: 'c1_heart_1', chapterId: 1, type: 'heart', position: { x: 9, y: 1.0, z: 2 }, title: 'Warmth Crystal' },
  { id: 'c1_flake_1', chapterId: 1, type: 'snowflake', position: { x: 0, y: 1.2, z: -12 }, title: 'First Snow' },
  { id: 'c1_mem_1', chapterId: 1, type: 'memory', position: { x: -12, y: 1.1, z: -7 }, title: 'Village Lullaby', storyText: 'Before the storm, we used to watch the lights dance from the fountain square.' },
  // Chapter 2: Frozen River
  { id: 'c2_star_1', chapterId: 2, type: 'star', position: { x: -10, y: 1.1, z: 12 }, title: 'River Star' },
  { id: 'c2_heart_1', chapterId: 2, type: 'heart', position: { x: 10, y: 1.1, z: -6 }, title: 'Icefall Heart' },
  { id: 'c2_flake_1', chapterId: 2, type: 'snowflake', position: { x: 0, y: 1.3, z: -14 }, title: 'Crystal Frost' },
  { id: 'c2_mem_1', chapterId: 2, type: 'memory', position: { x: 11, y: 1.1, z: 12 }, title: 'First Bridge', storyText: 'Even thin ice feels safe when someone waits on the other side.' },
  // Chapter 3: Mysterious Forest
  { id: 'c3_star_1', chapterId: 3, type: 'star', position: { x: -12, y: 1.2, z: 8 }, title: 'Glowcap Star' },
  { id: 'c3_heart_1', chapterId: 3, type: 'heart', position: { x: 12, y: 1.2, z: 2 }, title: 'Moonbeam Heart' },
  { id: 'c3_flake_1', chapterId: 3, type: 'snowflake', position: { x: -6, y: 1.2, z: -12 }, title: 'Whispering Flake' },
  { id: 'c3_mem_1', chapterId: 3, type: 'memory', position: { x: 9, y: 1.2, z: -10 }, title: 'Lost Lanterns', storyText: 'A tiny flame is enough to chase away a whole forest of shadows.' },
  // Chapter 4: Ice Mountain
  { id: 'c4_star_1', chapterId: 4, type: 'star', position: { x: -7, y: 2.8, z: 10 }, title: 'Gale Star' },
  { id: 'c4_heart_1', chapterId: 4, type: 'heart', position: { x: 7, y: 5.0, z: -2 }, title: 'Summit Heart' },
  { id: 'c4_flake_1', chapterId: 4, type: 'snowflake', position: { x: 0, y: 7.4, z: -14 }, title: 'Glacier Crown' },
  { id: 'c4_mem_1', chapterId: 4, type: 'memory', position: { x: -6, y: 5.0, z: -4 }, title: 'Tethered Steps', storyText: 'Every steep climb became easy the moment we stopped rushing alone.' },
  // Chapter 5: Starlight Ocean
  { id: 'c5_star_1', chapterId: 5, type: 'star', position: { x: -18, y: 1.5, z: 6 }, title: 'Tide Star' },
  { id: 'c5_heart_1', chapterId: 5, type: 'heart', position: { x: 18, y: 1.5, z: -2 }, title: 'Aurora Heart' },
  { id: 'c5_flake_1', chapterId: 5, type: 'snowflake', position: { x: 0, y: 1.5, z: -22 }, title: 'Starlight Shard' },
  { id: 'c5_mem_1', chapterId: 5, type: 'memory', position: { x: -14, y: 1.5, z: -14 }, title: 'Ancient Legend', storyText: 'The legend never said one hero would save the sky. It always said two.' },
  // Chapter 6: Heartlight
  { id: 'c6_heart_1', chapterId: 6, type: 'heart', position: { x: -6, y: 1.5, z: 4 }, title: 'Promise Heart' },
  { id: 'c6_heart_2', chapterId: 6, type: 'heart', position: { x: 6, y: 1.5, z: 4 }, title: 'Forever Heart' },
];

export const COSMETICS: CosmeticDef[] = [
  { id: 'scarf_blue', name: 'Winter Blue Knit', slot: 'scarf', color: '#4a90d9', accentColor: '#e8f4ff', cost: 0, defaultFor: 'male' },
  { id: 'scarf_pink', name: 'Rose Petal Knit', slot: 'scarf', color: '#f07ba5', accentColor: '#ffe4ef', cost: 0, defaultFor: 'female' },
  { id: 'scarf_gold', name: 'Starlight Gold', slot: 'scarf', color: '#f0b84d', accentColor: '#fff5d1', cost: 3 },
  { id: 'scarf_aurora', name: 'Aurora Mint', slot: 'scarf', color: '#4cd6b5', accentColor: '#d9fff6', cost: 6 },
  { id: 'scarf_crimson', name: 'Fireplace Red', slot: 'scarf', color: '#d94d5c', accentColor: '#ffe6e8', cost: 9 },
  { id: 'hat_none', name: 'No Hat', slot: 'hat', color: '#888888', cost: 0 },
  { id: 'hat_beanie_blue', name: 'Cozy Beanie', slot: 'hat', color: '#3b6ea5', accentColor: '#ffffff', cost: 2 },
  { id: 'hat_beanie_pink', name: 'Berry Beanie', slot: 'hat', color: '#e56b99', accentColor: '#fff0f6', cost: 2 },
  { id: 'hat_crown', name: 'Starlight Crown', slot: 'hat', color: '#ffd166', accentColor: '#fff3b0', cost: 10 },
  { id: 'acc_none', name: 'Classic', slot: 'accessory', color: '#888888', cost: 0, defaultFor: 'male' },
  { id: 'acc_flower', name: 'Pink Blossom', slot: 'accessory', color: '#ff8fb8', accentColor: '#ffd966', cost: 0, defaultFor: 'female' },
  { id: 'acc_bow', name: 'Velvet Bow', slot: 'accessory', color: '#e04f7b', accentColor: '#ffc2d4', cost: 4 },
  { id: 'acc_glasses', name: 'Round Glasses', slot: 'accessory', color: '#d4a359', accentColor: '#a8dadc', cost: 5 },
];

export const HOUSE_CATALOG: HouseCatalogItem[] = [
  { id: 'decor_plant', name: 'Frosted Pine Pot', category: 'plant', color: '#4e8c68', accent: '#9b6b43', cost: 0 },
  { id: 'decor_lamp', name: 'Warm Paper Lantern', category: 'lamp', color: '#ffcf7d', accent: '#b8763b', cost: 0 },
  { id: 'decor_heart_pillow', name: 'Heart Cushion', category: 'cozy', color: '#f07ba5', accent: '#ffd6e5', cost: 1 },
  { id: 'decor_crystal_jar', name: 'Starlight Jar', category: 'decor', color: '#7ee8fa', accent: '#fff6b8', cost: 3 },
  { id: 'decor_musicbox', name: 'Wooden Music Box', category: 'decor', color: '#9c6644', accent: '#f4c95d', cost: 5 },
  { id: 'decor_mini_snowman', name: 'Tabletop Snowman', category: 'memory', color: '#f2f7ff', accent: '#ff9642', cost: 4 },
];

export function createInitialPuzzleState(chapterId: ChapterId): PuzzleState {
  const meta = CHAPTERS[chapterId];
  return {
    chapterId,
    plates: {},
    switches: {},
    blocks:
      chapterId === 2
        ? { ice_block_1: { x: -4.5, y: 0.65, z: 12.5 } }
        : {},
    snowmanStage: 0,
    boatPos: { x: 0, y: 0.1, z: 18 },
    boatRotY: Math.PI,
    heartlightProgress: 0,
    heartlightPlayers: [],
    chapterComplete: false,
    objectiveText: meta.objective,
  };
}

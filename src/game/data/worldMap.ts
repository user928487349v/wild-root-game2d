import type { MonsterKind } from './monsters';

export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 100;
export const TILE_SIZE = 32;

export const TILE = {
  GRASS_1: 0,
  GRASS_FLOWER: 1,
  GRASS_CLOVER: 2,
  DIRT_PATH: 3,
  HOMESTEAD_WOOD: 4,
  MOSS_GRASS_1: 5,
  MOSS_GRASS_2: 6,
  CRAG_STONE: 7,
  CRAG_RUINS: 8,
  WATER_1: 9,
  WATER_2: 10,
  SOIL_DRY: 11,
  SOIL_WET: 12,
  CLIFF_WALL: 13,
  BRIDGE: 14,
  CAMP_PLAZA: 15,
  SAND_1: 16,
  SAND_DECOR: 17,
  DIRT_PEBBLE: 18,
  GRASS_DARK_TUFT: 19,
  WATER_FOAM_N: 20,
  WATER_FOAM_S: 21,
  WATER_FOAM_W: 22,
  WATER_FOAM_E: 23,
  WATER_FOAM_NW: 24,
  WATER_FOAM_NE: 25,
  WATER_FOAM_SW: 26,
  WATER_FOAM_SE: 27,
  CLIFF_CORNER_L: 28,
  CLIFF_CORNER_R: 29,
  BRIDGE_V: 30,
  BRIDGE_H: 31,
  PATH_MEADOW_BASE: 32,
  PATH_MOSS_BASE: 48,
} as const;

export type ResourceKind = 'oak_tree' | 'pine_tree' | 'birch_tree' | 'boulder' | 'iron_vein' | 'herb_bush';

export interface ResourceSpec {
  id: string;
  kind: ResourceKind;
  tileX: number;
  tileY: number;
}

export interface StaticPropSpec {
  kind:
    | 'cabin'
    | 'campfire'
    | 'workbench'
    | 'crate'
    | 'npc_ranger'
    | 'sign_north'
    | 'sign_east'
    | 'ruin_pillar';
  tileX: number;
  tileY: number;
  label?: string;
}

export interface FarmPlotSpec {
  id: string;
  tileX: number;
  tileY: number;
}

export interface MonsterZoneSpec {
  id: string;
  kind: MonsterKind;
  centerX: number;
  centerY: number;
  radiusPx: number;
  maxCount: number;
}

export interface GeneratedWorld {
  ground: number[][];
  collision: boolean[][];
  resources: ResourceSpec[];
  staticProps: StaticPropSpec[];
  farmPlots: FarmPlotSpec[];
  monsterZones: MonsterZoneSpec[];
  spawnTile: { x: number; y: number };
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getBiomeAtTile(tx: number, ty: number): string {
  if (tx >= 40 && tx <= 60 && ty >= 47 && ty <= 65) {
    return 'Homestead (Safe Camp)';
  }
  if (tx >= 43 && tx <= 57 && ty >= 3 && ty <= 14) {
    return 'Iron Crag: Titan Arena (BOSS)';
  }
  if (ty < 35) {
    return 'Iron Crag Ruins (Tier 3)';
  }
  if (tx > 68 && ty >= 35) {
    return 'Mossy Woods (Tier 2)';
  }
  return 'Whispering Meadow (Tier 1)';
}

export function isSafeZoneTile(tx: number, ty: number): boolean {
  return tx >= 39 && tx <= 61 && ty >= 46 && ty <= 66;
}

export function generateWorldMap(): GeneratedWorld {
  const rng = createRng(20261127);
  const ground: number[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => TILE.GRASS_1),
  );
  const collision: boolean[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => false),
  );

  // 1. Base biomes & organic terrain
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const borderNoise = Math.sin(x * 0.35) + Math.cos(y * 0.35);
      if (x <= 1 || y <= 1 || x >= MAP_WIDTH - 2 || y >= MAP_HEIGHT - 2 || (x <= 2 && borderNoise > 0.3)) {
        ground[y][x] = TILE.CLIFF_WALL;
        collision[y][x] = true;
        continue;
      }

      if (y < 35 + Math.sin(x * 0.2) * 1.5) {
        ground[y][x] = rng() < 0.22 ? TILE.CRAG_RUINS : TILE.CRAG_STONE;
      } else if (x > 68 + Math.cos(y * 0.18) * 1.5) {
        ground[y][x] = rng() < 0.18 ? TILE.MOSS_GRASS_2 : TILE.MOSS_GRASS_1;
      } else {
        const r = rng();
        if (r < 0.11) ground[y][x] = TILE.GRASS_FLOWER;
        else if (r < 0.21) ground[y][x] = TILE.GRASS_CLOVER;
        else if (r < 0.34) ground[y][x] = TILE.GRASS_DARK_TUFT;
        else ground[y][x] = TILE.GRASS_1;
      }
    }
  }

  // 2. Rivers separating northern Iron Crag & eastern Mossy Woods, plus scenic Sandy Pond
  for (let x = 2; x < MAP_WIDTH - 2; x++) {
    const ry = Math.round(35 + Math.sin(x * 0.12) * 1.1);
    for (let dy = 0; dy <= 1; dy++) {
      const y = ry + dy;
      if (y > 2 && y < MAP_HEIGHT - 2) {
        ground[y][x] = (x + y) % 3 === 0 ? TILE.WATER_2 : TILE.WATER_1;
        collision[y][x] = true;
      }
    }
  }
  for (let y = 36; y < MAP_HEIGHT - 2; y++) {
    const rx = Math.round(68 + Math.cos(y * 0.11) * 1.1);
    for (let dx = 0; dx <= 1; dx++) {
      const x = rx + dx;
      if (x > 2 && x < MAP_HEIGHT - 2) {
        ground[y][x] = (x + y) % 3 === 0 ? TILE.WATER_2 : TILE.WATER_1;
        collision[y][x] = true;
      }
    }
  }

  // Small Sandy Meadow Pond at Southwest (Beach Sand ring + Water)
  for (let y = 70; y <= 79; y++) {
    for (let x = 20; x <= 31; x++) {
      const dist = Math.hypot((x - 25.5) / 3.8, (y - 74.5) / 2.6);
      if (dist <= 1.0) {
        ground[y][x] = (x + y) % 2 === 0 ? TILE.WATER_1 : TILE.WATER_2;
        collision[y][x] = true;
      } else if (dist <= 1.55) {
        ground[y][x] = rng() < 0.22 ? TILE.SAND_DECOR : TILE.SAND_1;
      }
    }
  }

  // 3. Homestead Safe Camp plaza & winding autotiled dirt paths
  for (let y = 51; y <= 59; y++) {
    for (let x = 46; x <= 54; x++) {
      ground[y][x] = TILE.CAMP_PLAZA;
    }
  }
  for (let y = 57; y <= 59; y++) {
    for (let x = 41; x <= 45; x++) {
      ground[y][x] = TILE.GRASS_1;
    }
  }

  const pathMaskMap: boolean[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => false),
  );

  const carveLine = (x0: number, y0: number, x1: number, y1: number) => {
    let cx = x0;
    let cy = y0;
    while (true) {
      if (cx > 1 && cy > 1 && cx < MAP_WIDTH - 2 && cy < MAP_HEIGHT - 2) {
        if (ground[cy][cx] === TILE.WATER_1 || ground[cy][cx] === TILE.WATER_2) {
          ground[cy][cx] = x0 === x1 ? TILE.BRIDGE_V : TILE.BRIDGE_H;
          collision[cy][cx] = false;
        } else if (ground[cy][cx] !== TILE.CAMP_PLAZA) {
          pathMaskMap[cy][cx] = true;
          collision[cy][cx] = false;
        }
      }
      if (cx === x1 && cy === y1) break;
      if (cx !== x1) cx += cx < x1 ? 1 : -1;
      else if (cy !== y1) cy += cy < y1 ? 1 : -1;
    }
  };

  // North road (x=50 from plaza y=51 up across river bridge into Iron Crag & Boss Arena)
  carveLine(50, 51, 50, 12);
  // East road (y=55 from plaza x=54 across bridge, winding through Mossy Woods)
  carveLine(54, 55, 76, 55);
  carveLine(76, 55, 76, 62);
  carveLine(76, 62, 86, 62);
  // West road (y=55 from plaza x=46 curving down toward the Sandy Pond & West Meadow!)
  carveLine(46, 55, 25, 55);
  carveLine(25, 55, 25, 69);
  carveLine(25, 55, 13, 55);
  // South road (x=50 from plaza y=59 winding in South Meadow)
  carveLine(50, 59, 50, 74);
  carveLine(50, 74, 44, 74);
  carveLine(44, 74, 44, 86);

  // Boss Arena floor at far north of Iron Crag Ruins
  for (let y = 5; y <= 12; y++) {
    for (let x = 46; x <= 54; x++) {
      ground[y][x] = TILE.CRAG_RUINS;
      pathMaskMap[y][x] = false;
      collision[y][x] = false;
    }
  }

  // Apply 4-bit NESW Autotile to carved paths
  const isPathOrHub = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) return false;
    const t = ground[ty][tx];
    return (
      pathMaskMap[ty][tx] ||
      t === TILE.CAMP_PLAZA ||
      t === TILE.BRIDGE_V ||
      t === TILE.BRIDGE_H
    );
  };

  for (let y = 2; y < MAP_HEIGHT - 2; y++) {
    for (let x = 2; x < MAP_WIDTH - 2; x++) {
      if (!pathMaskMap[y][x]) continue;
      if (y < 35) {
        // Inside rocky Iron Crag: use warm pebble dirt & chiseled stone path
        ground[y][x] = (x + y) % 3 === 0 ? TILE.DIRT_PEBBLE : TILE.DIRT_PATH;
        continue;
      }
      let mask = 0;
      if (isPathOrHub(x, y - 1)) mask |= 1; // N
      if (isPathOrHub(x + 1, y)) mask |= 2; // E
      if (isPathOrHub(x, y + 1)) mask |= 4; // S
      if (isPathOrHub(x - 1, y)) mask |= 8; // W

      const isMossBiome = x > 68 && y >= 35;
      ground[y][x] = (isMossBiome ? TILE.PATH_MOSS_BASE : TILE.PATH_MEADOW_BASE) + mask;
    }
  }

  // Apply Water Shoreline Foam Autotiles
  const isWaterTile = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) return true;
    const t = ground[ty][tx];
    return t === TILE.WATER_1 || t === TILE.WATER_2 || (t >= TILE.WATER_FOAM_N && t <= TILE.WATER_FOAM_SE);
  };

  for (let y = 2; y < MAP_HEIGHT - 2; y++) {
    for (let x = 2; x < MAP_WIDTH - 2; x++) {
      if (ground[y][x] !== TILE.WATER_1 && ground[y][x] !== TILE.WATER_2) continue;
      const landN = !isWaterTile(x, y - 1);
      const landS = !isWaterTile(x, y + 1);
      const landW = !isWaterTile(x - 1, y);
      const landE = !isWaterTile(x + 1, y);
      if (landN && landW) ground[y][x] = TILE.WATER_FOAM_NW;
      else if (landN && landE) ground[y][x] = TILE.WATER_FOAM_NE;
      else if (landS && landW) ground[y][x] = TILE.WATER_FOAM_SW;
      else if (landS && landE) ground[y][x] = TILE.WATER_FOAM_SE;
      else if (landN) ground[y][x] = TILE.WATER_FOAM_N;
      else if (landS) ground[y][x] = TILE.WATER_FOAM_S;
      else if (landW) ground[y][x] = TILE.WATER_FOAM_W;
      else if (landE) ground[y][x] = TILE.WATER_FOAM_E;
    }
  }

  // 4. Farm plots (2x4 = 8 plots at Homestead)
  const farmPlots: FarmPlotSpec[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const fx = 42 + col;
      const fy = 57 + row * 2;
      ground[fy][fx] = TILE.SOIL_DRY;
      farmPlots.push({
        id: `plot_${row}_${col}`,
        tileX: fx,
        tileY: fy,
      });
    }
  }

  // 5. Static Props at Homestead & Ruins
  const staticProps: StaticPropSpec[] = [
    { kind: 'cabin', tileX: 43, tileY: 52 },
    { kind: 'campfire', tileX: 50, tileY: 54, label: 'Campfire (F: Rest & Heal)' },
    { kind: 'workbench', tileX: 47, tileY: 52, label: 'Anvil Workbench (F: Craft Gear)' },
    { kind: 'crate', tileX: 53, tileY: 52, label: 'Storage Chest (F: Simpan / Ambil Item)' },
    { kind: 'npc_ranger', tileX: 48, tileY: 55, label: 'Elder Rowan (F: Papan Bounty & Misi)' },
    { kind: 'sign_north', tileX: 52, tileY: 48, label: 'Utara: Iron Crag & Crag Titan (Boss) | Timur: Mossy Woods' },
    { kind: 'sign_east', tileX: 58, tileY: 54, label: 'Timur: Mossy Woods (Wild Boar & Berry Seeds)' },
    // Boss Arena & Ruins decorative pillars
    { kind: 'ruin_pillar', tileX: 46, tileY: 6 },
    { kind: 'ruin_pillar', tileX: 54, tileY: 6 },
    { kind: 'ruin_pillar', tileX: 46, tileY: 11 },
    { kind: 'ruin_pillar', tileX: 54, tileY: 11 },
    { kind: 'ruin_pillar', tileX: 45, tileY: 22 },
    { kind: 'ruin_pillar', tileX: 55, tileY: 22 },
    { kind: 'ruin_pillar', tileX: 28, tileY: 18 },
    { kind: 'ruin_pillar', tileX: 74, tileY: 16 },
  ];

  // Mark static prop tiles as blocked/occupied so trees don't overlap them
  const occupied = new Set<string>();
  for (const p of staticProps) {
    occupied.add(`${p.tileX},${p.tileY}`);
  }
  for (const fp of farmPlots) {
    occupied.add(`${fp.tileX},${fp.tileY}`);
  }
  occupied.add('50,56'); // player spawn

  // 6. Scatter Resource Nodes by Biome (avoiding roads, water, Homestead core, occupied)
  const resources: ResourceSpec[] = [];
  let resIdx = 1;

  const isRoadOrProtected = (tx: number, ty: number) => {
    const t = ground[ty][tx];
    if (
      t === TILE.DIRT_PATH ||
      t === TILE.DIRT_PEBBLE ||
      t === TILE.BRIDGE ||
      t === TILE.BRIDGE_V ||
      t === TILE.BRIDGE_H ||
      t === TILE.SAND_1 ||
      t === TILE.SAND_DECOR ||
      t === TILE.WATER_1 ||
      t === TILE.WATER_2 ||
      (t >= TILE.WATER_FOAM_N && t <= TILE.WATER_FOAM_SE) ||
      t === TILE.CLIFF_WALL ||
      t === TILE.CLIFF_CORNER_L ||
      t === TILE.CLIFF_CORNER_R ||
      t === TILE.CAMP_PLAZA ||
      t === TILE.HOMESTEAD_WOOD ||
      t === TILE.SOIL_DRY ||
      t >= TILE.PATH_MEADOW_BASE
    ) {
      return true;
    }
    // Keep 1 tile margin around roads clear of trees/boulders
    if (
      pathMaskMap[ty - 1]?.[tx] ||
      pathMaskMap[ty + 1]?.[tx] ||
      pathMaskMap[ty]?.[tx - 1] ||
      pathMaskMap[ty]?.[tx + 1]
    ) {
      return true;
    }
    if (tx >= 40 && tx <= 59 && ty >= 48 && ty <= 61) return true;
    if (tx >= 45 && tx <= 55 && ty >= 4 && ty <= 13) return true;
    return occupied.has(`${tx},${ty}`);
  };

  for (let y = 4; y < MAP_HEIGHT - 4; y += 2) {
    for (let x = 4; x < MAP_WIDTH - 4; x += 2) {
      const tx = x + (rng() < 0.5 ? 0 : 1);
      const ty = y + (rng() < 0.5 ? 0 : 1);
      if (isRoadOrProtected(tx, ty)) continue;

      const roll = rng();
      let kind: ResourceKind | null = null;

      if (ty < 34) {
        // Iron Crag Ruins
        if (roll < 0.055) kind = 'iron_vein';
        else if (roll < 0.115) kind = 'boulder';
        else if (roll < 0.13) kind = 'pine_tree';
      } else if (tx > 69) {
        // Mossy Woods
        if (roll < 0.12) kind = 'pine_tree';
        else if (roll < 0.165) kind = 'herb_bush';
        else if (roll < 0.19) kind = 'boulder';
      } else {
        // Whispering Meadow
        if (roll < 0.065) kind = 'oak_tree';
        else if (roll < 0.095) kind = 'birch_tree';
        else if (roll < 0.135) kind = 'boulder';
        else if (roll < 0.165) kind = 'herb_bush';
      }

      if (kind) {
        occupied.add(`${tx},${ty}`);
        resources.push({
          id: `res_${resIdx++}`,
          kind,
          tileX: tx,
          tileY: ty,
        });
      }
    }
  }

  // 7. Monster Respawn Zones (scaled for 32x32 tiles)
  const monsterZones: MonsterZoneSpec[] = [
    { id: 'zone_meadow_west', kind: 'slime', centerX: 27 * TILE_SIZE, centerY: 54 * TILE_SIZE, radiusPx: 260, maxCount: 5 },
    { id: 'zone_meadow_south', kind: 'slime', centerX: 50 * TILE_SIZE, centerY: 77 * TILE_SIZE, radiusPx: 280, maxCount: 5 },
    { id: 'zone_meadow_nw', kind: 'slime', centerX: 25 * TILE_SIZE, centerY: 42 * TILE_SIZE, radiusPx: 230, maxCount: 4 },
    { id: 'zone_woods_east', kind: 'boar', centerX: 83 * TILE_SIZE, centerY: 55 * TILE_SIZE, radiusPx: 260, maxCount: 4 },
    { id: 'zone_woods_se', kind: 'boar', centerX: 82 * TILE_SIZE, centerY: 79 * TILE_SIZE, radiusPx: 280, maxCount: 4 },
    { id: 'zone_crag_center', kind: 'golem', centerX: 50 * TILE_SIZE, centerY: 20 * TILE_SIZE, radiusPx: 220, maxCount: 3 },
    { id: 'zone_crag_east', kind: 'golem', centerX: 77 * TILE_SIZE, centerY: 18 * TILE_SIZE, radiusPx: 250, maxCount: 3 },
    { id: 'zone_boss_titan', kind: 'titan', centerX: 50 * TILE_SIZE, centerY: 8 * TILE_SIZE, radiusPx: 48, maxCount: 1 },
  ];

  return {
    ground,
    collision,
    resources,
    staticProps,
    farmPlots,
    monsterZones,
    spawnTile: { x: 50, y: 56 },
  };
}

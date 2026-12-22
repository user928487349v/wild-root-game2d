export type MonsterKind = 'slime' | 'boar' | 'golem' | 'titan';

export interface DropEntry {
  itemId: string;
  chance: number; // 0..1
  min: number;
  max: number;
}

export interface MonsterDef {
  id: MonsterKind;
  name: string;
  subtitle?: string;
  biomeName: string;
  textureKey: string;
  animKey: string;
  maxHp: number;
  damage: number;
  speed: number;
  aggroRadius: number;
  attackRange: number;
  telegraphMs: number;
  attackCooldownMs: number;
  xp: number;
  respawnSec: number;
  telegraphFrame: number;
  bodyW: number;
  bodyH: number;
  offsetX: number;
  offsetY: number;
  scale?: number;
  isBoss?: boolean;
  slamRadius?: number;
  drops: DropEntry[];
}

export const MONSTERS: Record<MonsterKind, MonsterDef> = {
  slime: {
    id: 'slime',
    name: 'Green Slime',
    biomeName: 'Whispering Meadow',
    textureKey: 'enemy_slime',
    animKey: 'monster-slime-walk',
    maxHp: 32,
    damage: 6,
    speed: 78,
    aggroRadius: 215,
    attackRange: 38,
    telegraphMs: 360,
    attackCooldownMs: 1150,
    xp: 14,
    respawnSec: 18,
    telegraphFrame: 3,
    bodyW: 18,
    bodyH: 12,
    offsetX: 7,
    offsetY: 16,
    drops: [
      { itemId: 'slime_gel', chance: 0.95, min: 1, max: 2 },
      { itemId: 'herb_seed', chance: 0.35, min: 1, max: 1 },
    ],
  },
  boar: {
    id: 'boar',
    name: 'Wild Boar',
    biomeName: 'Mossy Woods',
    textureKey: 'enemy_boar',
    animKey: 'monster-boar-walk',
    maxHp: 64,
    damage: 12,
    speed: 124,
    aggroRadius: 255,
    attackRange: 46,
    telegraphMs: 420,
    attackCooldownMs: 1350,
    xp: 28,
    respawnSec: 25,
    telegraphFrame: 2,
    bodyW: 26,
    bodyH: 14,
    offsetX: 11,
    offsetY: 18,
    drops: [
      { itemId: 'beast_fang', chance: 0.85, min: 1, max: 2 },
      { itemId: 'tough_hide', chance: 0.75, min: 1, max: 1 },
      { itemId: 'berry_seed', chance: 0.35, min: 1, max: 1 },
    ],
  },
  golem: {
    id: 'golem',
    name: 'Stone Golem',
    biomeName: 'Iron Crag Ruins',
    textureKey: 'enemy_golem',
    animKey: 'monster-golem-walk',
    maxHp: 125,
    damage: 20,
    speed: 68,
    aggroRadius: 270,
    attackRange: 50,
    telegraphMs: 560,
    attackCooldownMs: 1700,
    xp: 60,
    respawnSec: 34,
    telegraphFrame: 3,
    bodyW: 24,
    bodyH: 16,
    offsetX: 12,
    offsetY: 28,
    drops: [
      { itemId: 'iron_shard', chance: 0.95, min: 1, max: 3 },
      { itemId: 'stone', chance: 0.9, min: 1, max: 2 },
      { itemId: 'ancient_core', chance: 0.55, min: 1, max: 1 },
    ],
  },
  titan: {
    id: 'titan',
    name: 'Crag Titan',
    subtitle: 'Ancient Overlord',
    biomeName: 'Iron Crag Ruins (Boss Arena)',
    textureKey: 'enemy_titan',
    animKey: 'monster-titan-walk',
    maxHp: 380,
    damage: 28,
    speed: 88,
    aggroRadius: 340,
    attackRange: 64,
    telegraphMs: 650,
    attackCooldownMs: 1650,
    xp: 180,
    respawnSec: 75,
    telegraphFrame: 3,
    bodyW: 34,
    bodyH: 20,
    offsetX: 15,
    offsetY: 38,
    scale: 1.25,
    isBoss: true,
    slamRadius: 88,
    drops: [
      { itemId: 'titan_crest', chance: 1.0, min: 1, max: 2 },
      { itemId: 'ancient_core', chance: 1.0, min: 2, max: 3 },
      { itemId: 'iron_shard', chance: 1.0, min: 3, max: 5 },
      { itemId: 'berry_seed', chance: 0.85, min: 1, max: 2 },
    ],
  },
};

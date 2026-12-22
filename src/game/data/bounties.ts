import type { MonsterKind } from './monsters';

export interface BountyReward {
  itemId: string;
  qty: number;
}

export interface BountyDef {
  id: string;
  title: string;
  description: string;
  targetKind: MonsterKind;
  targetCount: number;
  xpReward: number;
  rewards: BountyReward[];
}

export const BOUNTIES: BountyDef[] = [
  {
    id: 'bounty_slime',
    title: 'Pembersih Padang Rumput',
    description: 'Kalahkan Green Slime di Whispering Meadow untuk menjaga keamanan sekitar camp.',
    targetKind: 'slime',
    targetCount: 5,
    xpReward: 35,
    rewards: [
      { itemId: 'healing_potion', qty: 2 },
      { itemId: 'herb_seed', qty: 2 },
    ],
  },
  {
    id: 'bounty_boar',
    title: 'Pemburu Mossy Woods',
    description: 'Berburu Wild Boar di hutan timur dan kumpulkan bahan buruan.',
    targetKind: 'boar',
    targetCount: 4,
    xpReward: 65,
    rewards: [
      { itemId: 'berserk_brew', qty: 2 },
      { itemId: 'berry_seed', qty: 2 },
    ],
  },
  {
    id: 'bounty_golem',
    title: 'Penghancur Batu Kuno',
    description: 'Hancurkan Stone Golem di reruntuhan Iron Crag bagian utara.',
    targetKind: 'golem',
    targetCount: 3,
    xpReward: 115,
    rewards: [
      { itemId: 'iron_shard', qty: 4 },
      { itemId: 'ancient_core', qty: 1 },
    ],
  },
  {
    id: 'bounty_titan',
    title: 'Penakluk Ujung Utara (Boss)',
    description: 'Tumbangkan Boss Crag Titan di arena paling utara Iron Crag Ruins!',
    targetKind: 'titan',
    targetCount: 1,
    xpReward: 260,
    rewards: [
      { itemId: 'titan_elixir', qty: 1 },
      { itemId: 'healing_potion', qty: 3 },
    ],
  },
];

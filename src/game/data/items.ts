export type ItemCategory = 'weapon' | 'armor' | 'material' | 'seed' | 'consumable';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  /** Path to 32x32 icon PNG under public/ */
  iconPath: string;
  /** Phaser texture key for modular weapon overlay */
  weaponTextureKey?: string;
  badgeColor: string;
  badgeLabel: string;
  attackBonus?: number;
  defenseBonus?: number;
  healAmount?: number;
  staminaAmount?: number;
  buffAttackBonus?: number;
  buffDurationSec?: number;
  cropId?: 'red_herb' | 'sun_berry';
}

export const ITEMS: Record<string, ItemDef> = {
  // Weapons (Modular Overlay)
  wooden_sword: {
    id: 'wooden_sword',
    name: 'Oak Adventurer Sword',
    category: 'weapon',
    description: 'Pedang kayu ringan milik petualang pemula. (+8 ATK)',
    iconPath: '/assets/weapons/wooden_sword.png',
    weaponTextureKey: 'weapon_wooden_sword',
    badgeColor: '#9c6239',
    badgeLabel: 'SWD',
    attackBonus: 8,
  },
  iron_sword: {
    id: 'iron_sword',
    name: 'Iron Fang Blade',
    category: 'weapon',
    description: 'Pedang besi tajam yang ditempa dengan taring monster. (+15 ATK)',
    iconPath: '/assets/weapons/iron_sword.png',
    weaponTextureKey: 'weapon_iron_sword',
    badgeColor: '#7eb6d9',
    badgeLabel: 'IRN',
    attackBonus: 15,
  },
  golem_blade: {
    id: 'golem_blade',
    name: 'Ancient Core Greatsword',
    category: 'weapon',
    description: 'Pedang bertenaga inti golem kuno. Tebasan sangat mematikan. (+25 ATK)',
    iconPath: '/assets/weapons/golem_blade.png',
    weaponTextureKey: 'weapon_golem_blade',
    badgeColor: '#4ee6ff',
    badgeLabel: 'ANC',
    attackBonus: 25,
  },
  titan_blade: {
    id: 'titan_blade',
    name: 'Titan Overlord Sunblade',
    category: 'weapon',
    description: 'Senjata legenda tempaan Titan Crest. Kekuatan puncak petualang! (+38 ATK)',
    iconPath: '/assets/weapons/titan_blade.png',
    weaponTextureKey: 'weapon_titan_blade',
    badgeColor: '#ff5252',
    badgeLabel: 'TTN',
    attackBonus: 38,
  },

  // Armor
  traveler_tunic: {
    id: 'traveler_tunic',
    name: 'Green Traveler Tunic',
    category: 'armor',
    description: 'Pakaian petualang standar yang nyaman. (+1 DEF)',
    iconPath: '/assets/equipment/traveler_tunic.png',
    badgeColor: '#44894f',
    badgeLabel: 'ARM',
    defenseBonus: 1,
  },
  hunter_coat: {
    id: 'hunter_coat',
    name: 'Boarhide Hunter Coat',
    category: 'armor',
    description: 'Jaket kulit tebal yang meredam serangan monster hutan. (+4 DEF)',
    iconPath: '/assets/equipment/hunter_coat.png',
    badgeColor: '#9e5d38',
    badgeLabel: 'HNT',
    defenseBonus: 4,
  },
  crag_plate: {
    id: 'crag_plate',
    name: 'Iron Crag Armor',
    category: 'armor',
    description: 'Pelindung lapis besi & inti kuno untuk zona reruntuhan. (+9 DEF)',
    iconPath: '/assets/equipment/crag_plate.png',
    badgeColor: '#69839e',
    badgeLabel: 'PLT',
    defenseBonus: 9,
  },
  titan_aegis: {
    id: 'titan_aegis',
    name: 'Titan Overlord Aegis',
    category: 'armor',
    description: 'Zirah kuno bertenaga Titan Crest dengan ketahanan luar biasa. (+15 DEF)',
    iconPath: '/assets/equipment/titan_aegis.png',
    badgeColor: '#ff7b29',
    badgeLabel: 'AEG',
    defenseBonus: 15,
  },

  // Materials
  wood: {
    id: 'wood',
    name: 'Oak Wood',
    category: 'material',
    description: 'Kayu kokoh dari penebangan pohon. Bahan dasar crafting.',
    iconPath: '/assets/items/wood.png',
    badgeColor: '#9c6239',
    badgeLabel: 'WOD',
  },
  stone: {
    id: 'stone',
    name: 'Stone Chunk',
    category: 'material',
    description: 'Batu alam hasil tambang untuk menempa peralatan.',
    iconPath: '/assets/items/stone.png',
    badgeColor: '#767d8c',
    badgeLabel: 'STN',
  },
  iron_shard: {
    id: 'iron_shard',
    name: 'Iron Shard',
    category: 'material',
    description: 'Serpihan bijih besi langka dari area Iron Crag & Stone Golem.',
    iconPath: '/assets/items/iron_shard.png',
    badgeColor: '#6ec2e6',
    badgeLabel: 'ORE',
  },
  slime_gel: {
    id: 'slime_gel',
    name: 'Slime Gel',
    category: 'material',
    description: 'Gel kenyal dari Green Slime. Bahan utama racikan potion.',
    iconPath: '/assets/items/slime_gel.png',
    badgeColor: '#59d474',
    badgeLabel: 'GEL',
  },
  beast_fang: {
    id: 'beast_fang',
    name: 'Beast Fang',
    category: 'material',
    description: 'Taring tajam Wild Boar untuk memperkuat bilah pedang & brew.',
    iconPath: '/assets/items/beast_fang.png',
    badgeColor: '#e8dec3',
    badgeLabel: 'FNG',
  },
  tough_hide: {
    id: 'tough_hide',
    name: 'Tough Hide',
    category: 'material',
    description: 'Kulit keras Wild Boar. Cocok untuk membuat armor.',
    iconPath: '/assets/items/tough_hide.png',
    badgeColor: '#ad6b42',
    badgeLabel: 'HID',
  },
  ancient_core: {
    id: 'ancient_core',
    name: 'Ancient Core',
    category: 'material',
    description: 'Inti energi langka yang dijatuhkan Stone Golem.',
    iconPath: '/assets/items/ancient_core.png',
    badgeColor: '#7ce8ff',
    badgeLabel: 'COR',
  },
  titan_crest: {
    id: 'titan_crest',
    name: 'Titan Crest',
    category: 'material',
    description: 'Relik unik dari Boss Crag Titan di ujung utara Iron Crag Ruins.',
    iconPath: '/assets/items/titan_crest.png',
    badgeColor: '#ff5252',
    badgeLabel: 'TRS',
  },

  // Micro-Farming Seeds & Crops
  herb_seed: {
    id: 'herb_seed',
    name: 'Red Herb Seed',
    category: 'seed',
    description: 'Tanam di lahan Homestead (F). Panen menjadi Red Herb dalam ~18 detik.',
    iconPath: '/assets/items/herb_seed.png',
    badgeColor: '#5cb85c',
    badgeLabel: 'HSD',
    cropId: 'red_herb',
  },
  berry_seed: {
    id: 'berry_seed',
    name: 'Sun Berry Seed',
    category: 'seed',
    description: 'Tanam di lahan Homestead (F). Panen menjadi Sun Berry dalam ~24 detik.',
    iconPath: '/assets/items/berry_seed.png',
    badgeColor: '#f2b63d',
    badgeLabel: 'BSD',
    cropId: 'sun_berry',
  },
  red_herb: {
    id: 'red_herb',
    name: 'Red Herb',
    category: 'material',
    description: 'Tanaman obat hasil panen. Bisa dimakan (+15 HP) atau diracik jadi Potion.',
    iconPath: '/assets/items/red_herb.png',
    badgeColor: '#e84141',
    badgeLabel: 'HRB',
    healAmount: 15,
  },
  sun_berry: {
    id: 'sun_berry',
    name: 'Sun Berry',
    category: 'material',
    description: 'Buah cerah penuh energi (+25 Stamina) & bahan Berserk Brew.',
    iconPath: '/assets/items/sun_berry.png',
    badgeColor: '#f5a623',
    badgeLabel: 'BRY',
    healAmount: 10,
    staminaAmount: 25,
  },

  // Consumables
  healing_potion: {
    id: 'healing_potion',
    name: 'Healing Potion',
    category: 'consumable',
    description: 'Memulihkan +50 HP dan +25 Stamina seketika.',
    iconPath: '/assets/items/healing_potion.png',
    badgeColor: '#e3394c',
    badgeLabel: 'POT',
    healAmount: 50,
    staminaAmount: 25,
  },
  berserk_brew: {
    id: 'berserk_brew',
    name: 'Berserk Berry Brew',
    category: 'consumable',
    description: 'Pulihkan +30 HP, +40 Stamina, dan +8 ATK selama 45 detik!',
    iconPath: '/assets/items/berserk_brew.png',
    badgeColor: '#f59e0b',
    badgeLabel: 'BRW',
    healAmount: 30,
    staminaAmount: 40,
    buffAttackBonus: 8,
    buffDurationSec: 45,
  },
  roasted_berry: {
    id: 'roasted_berry',
    name: 'Campfire Berry Snack',
    category: 'consumable',
    description: 'Camilan hangat dari hasil kebun. (+22 HP, +45 Stamina)',
    iconPath: '/assets/items/roasted_berry.png',
    badgeColor: '#fb923c',
    badgeLabel: 'SNK',
    healAmount: 22,
    staminaAmount: 45,
  },
  titan_elixir: {
    id: 'titan_elixir',
    name: 'Titan Heart Elixir',
    category: 'consumable',
    description: 'Ramuan agung: pulihkan +100 HP, +80 Stamina & +14 ATK selama 60 detik!',
    iconPath: '/assets/items/titan_elixir.png',
    badgeColor: '#ff4757',
    badgeLabel: 'ELX',
    healAmount: 100,
    staminaAmount: 80,
    buffAttackBonus: 14,
    buffDurationSec: 60,
  },
};

export const DEFAULT_HOTBAR_ITEMS = [
  'healing_potion',
  'berserk_brew',
  'roasted_berry',
  'herb_seed',
  'berry_seed',
];

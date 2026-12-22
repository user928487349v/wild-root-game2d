export interface RecipeIngredient {
  itemId: string;
  qty: number;
}

export interface RecipeDef {
  id: string;
  resultItemId: string;
  resultQty: number;
  group: 'potions' | 'gear' | 'seeds';
  requiresWorkbench?: boolean;
  ingredients: RecipeIngredient[];
}

export const RECIPES: RecipeDef[] = [
  {
    id: 'craft_healing_potion',
    resultItemId: 'healing_potion',
    resultQty: 1,
    group: 'potions',
    ingredients: [
      { itemId: 'red_herb', qty: 1 },
      { itemId: 'slime_gel', qty: 2 },
    ],
  },
  {
    id: 'craft_berserk_brew',
    resultItemId: 'berserk_brew',
    resultQty: 1,
    group: 'potions',
    ingredients: [
      { itemId: 'sun_berry', qty: 1 },
      { itemId: 'beast_fang', qty: 2 },
    ],
  },
  {
    id: 'craft_roasted_berry',
    resultItemId: 'roasted_berry',
    resultQty: 2,
    group: 'potions',
    ingredients: [
      { itemId: 'sun_berry', qty: 1 },
      { itemId: 'wood', qty: 1 },
    ],
  },
  {
    id: 'craft_iron_sword',
    resultItemId: 'iron_sword',
    resultQty: 1,
    group: 'gear',
    requiresWorkbench: true,
    ingredients: [
      { itemId: 'wood', qty: 6 },
      { itemId: 'stone', qty: 5 },
      { itemId: 'iron_shard', qty: 4 },
      { itemId: 'beast_fang', qty: 3 },
    ],
  },
  {
    id: 'craft_hunter_coat',
    resultItemId: 'hunter_coat',
    resultQty: 1,
    group: 'gear',
    requiresWorkbench: true,
    ingredients: [
      { itemId: 'tough_hide', qty: 5 },
      { itemId: 'slime_gel', qty: 4 },
    ],
  },
  {
    id: 'craft_golem_blade',
    resultItemId: 'golem_blade',
    resultQty: 1,
    group: 'gear',
    requiresWorkbench: true,
    ingredients: [
      { itemId: 'iron_shard', qty: 8 },
      { itemId: 'ancient_core', qty: 3 },
      { itemId: 'beast_fang', qty: 4 },
    ],
  },
  {
    id: 'craft_crag_plate',
    resultItemId: 'crag_plate',
    resultQty: 1,
    group: 'gear',
    requiresWorkbench: true,
    ingredients: [
      { itemId: 'iron_shard', qty: 7 },
      { itemId: 'tough_hide', qty: 5 },
      { itemId: 'ancient_core', qty: 2 },
    ],
  },
  {
    id: 'craft_titan_blade',
    resultItemId: 'titan_blade',
    resultQty: 1,
    group: 'gear',
    requiresWorkbench: true,
    ingredients: [
      { itemId: 'titan_crest', qty: 2 },
      { itemId: 'ancient_core', qty: 4 },
      { itemId: 'iron_shard', qty: 10 },
    ],
  },
  {
    id: 'craft_titan_aegis',
    resultItemId: 'titan_aegis',
    resultQty: 1,
    group: 'gear',
    requiresWorkbench: true,
    ingredients: [
      { itemId: 'titan_crest', qty: 2 },
      { itemId: 'iron_shard', qty: 9 },
      { itemId: 'tough_hide', qty: 6 },
    ],
  },
  {
    id: 'craft_titan_elixir',
    resultItemId: 'titan_elixir',
    resultQty: 1,
    group: 'potions',
    ingredients: [
      { itemId: 'titan_crest', qty: 1 },
      { itemId: 'red_herb', qty: 2 },
      { itemId: 'sun_berry', qty: 2 },
    ],
  },
  {
    id: 'craft_herb_seed',
    resultItemId: 'herb_seed',
    resultQty: 2,
    group: 'seeds',
    ingredients: [{ itemId: 'slime_gel', qty: 2 }],
  },
  {
    id: 'craft_berry_seed',
    resultItemId: 'berry_seed',
    resultQty: 2,
    group: 'seeds',
    ingredients: [
      { itemId: 'wood', qty: 2 },
      { itemId: 'beast_fang', qty: 1 },
    ],
  },
];

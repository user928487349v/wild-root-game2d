import { get, set, del } from 'idb-keyval';

const SAVE_KEY = 'wildroot_save_v1';

export interface SavedFarmPlot {
  id: string;
  cropId: 'red_herb' | 'sun_berry' | null;
  progress: number;
  watered: boolean;
}

export interface SaveDataV1 {
  version: 1;
  savedAt: string;
  playerTileX: number;
  playerTileY: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  level: number;
  xp: number;
  xpToNext: number;
  baseAttack: number;
  baseDefense: number;
  equippedWeaponId: string;
  equippedArmorId: string;
  inventory: Record<string, number>;
  storage?: Record<string, number>;
  bountyKills?: Record<string, number>;
  bountiesCompleted?: number;
  killsCount: number;
  farmPlots: SavedFarmPlot[];
}

export async function saveGameToDB(data: SaveDataV1): Promise<void> {
  await set(SAVE_KEY, data);
}

export async function loadGameFromDB(): Promise<SaveDataV1 | null> {
  const data = await get<SaveDataV1>(SAVE_KEY);
  if (!data || data.version !== 1) return null;
  return data;
}

export async function clearGameDB(): Promise<void> {
  await del(SAVE_KEY);
}

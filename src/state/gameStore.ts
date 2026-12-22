import { create } from 'zustand';
import { DEFAULT_HOTBAR_ITEMS, ITEMS } from '../game/data/items';
import type { MonsterKind } from '../game/data/monsters';
import { soundManager } from '../game/audio/SoundManager';

export interface MinimapMonsterDot {
  tx: number;
  ty: number;
  kind: MonsterKind;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'loot' | 'info' | 'warn' | 'level';
}

export interface BossHudState {
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
}

export interface GameActionsBridge {
  craftRecipe: (recipeId: string) => void;
  useItem: (itemId: string) => void;
  equipItem: (itemId: string) => void;
  depositToStorage: (itemId: string, qty: number) => void;
  withdrawFromStorage: (itemId: string, qty: number) => void;
  claimBounty: (bountyId: string) => void;
  claimAllBounties: () => void;
  saveNow: () => void;
  exportSave: () => void;
  importSave: (json: string) => void;
  resetSave: () => void;
}

export interface GameStoreState {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  level: number;
  xp: number;
  xpToNext: number;
  baseAttack: number;
  baseDefense: number;
  attackBuff: number;
  attackBuffRemainingSec: number;

  equippedWeaponId: string;
  equippedArmorId: string;
  inventory: Record<string, number>;
  storage: Record<string, number>;
  hotbar: string[];
  selectedHotbarIndex: number;

  currentBiome: string;
  playerTileX: number;
  playerTileY: number;
  isNearCampfire: boolean;
  isNearWorkbench: boolean;
  nearbyHint: string | null;
  activeModal: 'none' | 'inventory' | 'crafting' | 'help' | 'paused' | 'storage' | 'bounty';
  isTitleScreenOpen: boolean;
  hasSavedGame: boolean;
  muted: boolean;
  bgmEnabled: boolean;
  killsCount: number;
  bountyKills: Record<MonsterKind, number>;
  bountiesCompleted: number;
  activeMonstersCount: number;
  monsterDots: MinimapMonsterDot[];
  bossHud: BossHudState | null;
  showMinimap: boolean;
  fps: number;
  lastSavedAt: string | null;
  toasts: ToastMessage[];

  bridge: GameActionsBridge | null;

  setBridge: (bridge: GameActionsBridge) => void;
  setStats: (patch: Partial<GameStoreState>) => void;
  setInventory: (inventory: Record<string, number>) => void;
  addItem: (itemId: string, qty: number) => void;
  removeItem: (itemId: string, qty: number) => boolean;
  selectHotbarIndex: (index: number) => void;
  setActiveModal: (modal: 'none' | 'inventory' | 'crafting' | 'help' | 'paused' | 'storage' | 'bounty') => void;
  toggleModal: (modal: 'inventory' | 'crafting' | 'help' | 'paused' | 'storage' | 'bounty') => void;
  setTitleScreenOpen: (open: boolean) => void;
  toggleMinimap: () => void;
  toggleMute: () => void;
  toggleBgm: () => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  getEffectiveAttack: () => number;
  getEffectiveDefense: () => number;
}

let toastSeq = 1;

export const INITIAL_INVENTORY: Record<string, number> = {
  wooden_sword: 1,
  traveler_tunic: 1,
  healing_potion: 2,
  herb_seed: 3,
  berry_seed: 1,
};

export const INITIAL_STORAGE: Record<string, number> = {
  wood: 4,
  stone: 4,
};

export const INITIAL_BOUNTY_KILLS: Record<MonsterKind, number> = {
  slime: 0,
  boar: 0,
  golem: 0,
  titan: 0,
};

export const useGameStore = create<GameStoreState>((set, get) => ({
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  level: 1,
  xp: 0,
  xpToNext: 50,
  baseAttack: 4,
  baseDefense: 0,
  attackBuff: 0,
  attackBuffRemainingSec: 0,

  equippedWeaponId: 'wooden_sword',
  equippedArmorId: 'traveler_tunic',
  inventory: { ...INITIAL_INVENTORY },
  storage: { ...INITIAL_STORAGE },
  hotbar: [...DEFAULT_HOTBAR_ITEMS],
  selectedHotbarIndex: 0,

  currentBiome: 'Homestead (Safe Camp)',
  playerTileX: 60,
  playerTileY: 66,
  isNearCampfire: false,
  isNearWorkbench: false,
  nearbyHint: null,
  activeModal: 'none',
  isTitleScreenOpen: true,
  hasSavedGame: false,
  muted: false,
  bgmEnabled: true,
  killsCount: 0,
  bountyKills: { ...INITIAL_BOUNTY_KILLS },
  bountiesCompleted: 0,
  activeMonstersCount: 0,
  monsterDots: [],
  bossHud: null,
  showMinimap: true,
  fps: 60,
  lastSavedAt: null,
  toasts: [],

  bridge: null,

  setBridge: (bridge) => set({ bridge }),

  setStats: (patch) => set((state) => ({ ...state, ...patch })),

  setInventory: (inventory) => set({ inventory }),

  addItem: (itemId, qty) =>
    set((state) => {
      const next = { ...state.inventory };
      next[itemId] = (next[itemId] ?? 0) + qty;
      return { inventory: next };
    }),

  removeItem: (itemId, qty) => {
    const current = get().inventory[itemId] ?? 0;
    if (current < qty) return false;
    set((state) => {
      const next = { ...state.inventory };
      const remain = (next[itemId] ?? 0) - qty;
      if (remain <= 0) {
        delete next[itemId];
      } else {
        next[itemId] = remain;
      }
      return { inventory: next };
    });
    return true;
  },

  selectHotbarIndex: (index) => set({ selectedHotbarIndex: index }),

  setActiveModal: (modal) => set({ activeModal: modal }),

  toggleModal: (modal) =>
    set((state) => ({
      activeModal: state.activeModal === modal ? 'none' : modal,
    })),

  setTitleScreenOpen: (open) => set({ isTitleScreenOpen: open }),

  toggleMinimap: () => set((state) => ({ showMinimap: !state.showMinimap })),

  toggleMute: () =>
    set((state) => {
      const muted = !state.muted;
      soundManager.setMuted(muted);
      return { muted };
    }),

  toggleBgm: () =>
    set((state) => {
      const bgmEnabled = !state.bgmEnabled;
      soundManager.setBgmEnabled(bgmEnabled);
      return { bgmEnabled };
    }),

  pushToast: (text, tone = 'info') => {
    const id = toastSeq++;
    set((state) => ({
      toasts: [...state.toasts.slice(-4), { id, text, tone }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3200);
  },

  getEffectiveAttack: () => {
    const state = get();
    const weaponAtk = ITEMS[state.equippedWeaponId]?.attackBonus ?? 0;
    return state.baseAttack + weaponAtk + state.attackBuff;
  },

  getEffectiveDefense: () => {
    const state = get();
    const armorDef = ITEMS[state.equippedArmorId]?.defenseBonus ?? 0;
    return state.baseDefense + armorDef;
  },
}));

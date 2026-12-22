import React, { useState } from 'react';
import { Flame, Hammer, Sparkles } from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { RECIPES } from '../game/data/recipes';
import { useGameStore } from '../state/gameStore';
import { ItemIcon } from './ItemIcon';
import { ModalTabs } from './ModalTabs';

type CraftFilter = 'all' | 'weapon' | 'armor' | 'consumable' | 'seed';

const CRAFT_FILTERS: Array<{ id: CraftFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'weapon', label: 'Senjata' },
  { id: 'armor', label: 'Armor' },
  { id: 'consumable', label: 'Consumable' },
  { id: 'seed', label: 'Bibit' },
];

export const CraftingModal: React.FC = () => {
  const state = useGameStore();
  const [filter, setFilter] = useState<CraftFilter>('all');

  if (state.activeModal !== 'crafting') return null;

  const filteredRecipes = RECIPES.filter((recipe) => {
    if (filter === 'all') return true;
    const cat = ITEMS[recipe.resultItemId]?.category;
    return cat === filter;
  });

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) state.setActiveModal('none');
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
    >
      <div className="rpg-window rounded-2xl w-full max-w-2xl p-5 text-[#f5ecd7]">
        <ModalTabs
          title="Blacksmith Forge & Alchemy"
          subtitle="Racik potion & bibit di mana saja, atau dekati Forge di Homestead untuk menempa gear."
          icon={<Hammer size={18} className="text-orange-300" />}
        />

        {/* Forge Status Banner */}
        <div
          className={`mt-3 rounded-xl px-3.5 py-2 border text-xs flex items-center gap-2.5 ${
            state.isNearWorkbench
              ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
              : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
          }`}
        >
          {state.isNearWorkbench ? (
            <>
              <Flame size={15} className="text-emerald-300 shrink-0" />
              <span>
                <b>Blacksmith Forge Aktif!</b> Semua resep Penempaan Pedang, Armor &amp; Alchemy dapat dibuat.
              </span>
            </>
          ) : (
            <>
              <Sparkles size={15} className="text-amber-300 shrink-0" />
              <span>
                Mode Alchemy Portabel — dekati <b>Blacksmith Forge</b> di Homestead untuk membuka resep Pedang &amp; Armor.
              </span>
            </>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          {CRAFT_FILTERS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                filter === t.id
                  ? 'bg-amber-500/25 border border-[#f6c25b] text-[#ffe5a3]'
                  : 'rpg-btn-subtle text-[#cbb697]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-3 max-h-[54vh] overflow-y-auto rpg-scroll space-y-2.5 pr-1">
          {filteredRecipes.map((recipe) => {
            const outDef = ITEMS[recipe.resultItemId];
            const hasMaterials = recipe.ingredients.every(
              (ing) => (state.inventory[ing.itemId] ?? 0) >= ing.qty,
            );
            const workbenchOk = !recipe.requiresWorkbench || state.isNearWorkbench;
            const canCraft = hasMaterials && workbenchOk;

            return (
              <div
                key={recipe.id}
                className={`rpg-slot rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  canCraft ? 'border-amber-500/45' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-lg bg-black/50 border border-[#7d5434] flex items-center justify-center shrink-0">
                    <ItemIcon itemId={recipe.resultItemId} size={32} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-sm text-[#ffe29a]">
                        {outDef?.name ?? recipe.resultItemId}
                        {recipe.resultQty > 1 ? ` x${recipe.resultQty}` : ''}
                      </span>
                      {outDef?.attackBonus && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono-rpg font-bold">
                          +{outDef.attackBonus} ATK
                        </span>
                      )}
                      {outDef?.defenseBonus && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 font-mono-rpg font-bold">
                          +{outDef.defenseBonus} DEF
                        </span>
                      )}
                      {recipe.requiresWorkbench && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                            state.isNearWorkbench
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          Butuh Forge
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#cbb597] mt-0.5">{outDef?.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {recipe.ingredients.map((ing) => {
                        const owned = state.inventory[ing.itemId] ?? 0;
                        const enough = owned >= ing.qty;
                        return (
                          <span
                            key={ing.itemId}
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] border font-mono-rpg ${
                              enough
                                ? 'border-emerald-500/45 bg-emerald-950/45 text-emerald-200'
                                : 'border-rose-500/45 bg-rose-950/45 text-rose-200'
                            }`}
                          >
                            <ItemIcon itemId={ing.itemId} size={14} />
                            <span className="font-sans">{ITEMS[ing.itemId]?.name ?? ing.itemId}:</span>
                            {owned}/{ing.qty}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canCraft}
                  onClick={() => state.bridge?.craftRecipe(recipe.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 ${
                    canCraft
                      ? 'rpg-btn-primary cursor-pointer'
                      : 'bg-white/10 border border-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  {recipe.requiresWorkbench ? 'Tempa' : 'Racik'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

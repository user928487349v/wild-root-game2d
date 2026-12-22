import React, { useRef, useState } from 'react';
import { Backpack, Download, Heart, RotateCcw, Save, Shield, Skull, Sword, Upload, Zap } from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { useGameStore } from '../state/gameStore';
import { ItemIcon } from './ItemIcon';
import { ModalTabs } from './ModalTabs';
import { PixelPortrait } from './PixelPortrait';

type InvFilter = 'all' | 'gear' | 'consumable' | 'seed' | 'material';

const FILTER_TABS: Array<{ id: InvFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'gear', label: 'Gear' },
  { id: 'consumable', label: 'Consumable' },
  { id: 'seed', label: 'Bibit' },
  { id: 'material', label: 'Material' },
];

export const InventoryModal: React.FC = () => {
  const state = useGameStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<InvFilter>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (state.activeModal !== 'inventory') return null;

  const entries = Object.entries(state.inventory).filter(([itemId, qty]) => {
    if (qty <= 0) return false;
    const cat = ITEMS[itemId]?.category;
    if (filter === 'all') return true;
    if (filter === 'gear') return cat === 'weapon' || cat === 'armor';
    return cat === filter;
  });

  const activeId =
    selectedId && (state.inventory[selectedId] ?? 0) > 0 && entries.some(([id]) => id === selectedId)
      ? selectedId
      : entries[0]?.[0] ?? null;
  const activeDef = activeId ? ITEMS[activeId] : null;

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        state.bridge?.importSave(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) state.setActiveModal('none');
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
    >
      <div className="rpg-window rounded-2xl w-full max-w-3xl p-5 text-[#f5ecd7]">
        <ModalTabs
          title="Tas & Perlengkapan Petualang"
          subtitle={`Lv.${state.level} • ${state.currentBiome} • Total Item: ${Object.values(state.inventory).reduce((a, b) => a + b, 0)}`}
          icon={<Backpack size={18} className="text-amber-300" />}
        />

        {/* Hero Status + Equipped Gear Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-3">
          <div className="rpg-slot rounded-xl p-2.5 flex items-center gap-3">
            <PixelPortrait kind="player" mode="full" scale={2} />
            <div className="space-y-1 text-[11px] min-w-0">
              <div className="font-display font-bold text-xs text-[#ffe29a]">Status Hero</div>
              <div className="flex items-center gap-1.5 text-rose-200 font-mono-rpg">
                <Heart size={11} className="text-rose-400" /> {Math.ceil(state.hp)}/{state.maxHp}
              </div>
              <div className="flex items-center gap-1.5 text-amber-200 font-mono-rpg">
                <Zap size={11} className="text-amber-400" /> {Math.floor(state.stamina)}/{state.maxStamina}
              </div>
              <div className="flex items-center gap-2 text-[#d6c2a5] font-mono-rpg">
                <span className="flex items-center gap-0.5"><Sword size={11} className="text-amber-300" /> {state.getEffectiveAttack()}</span>
                <span className="flex items-center gap-0.5"><Shield size={11} className="text-sky-300" /> {state.getEffectiveDefense()}</span>
              </div>
              <div className="flex items-center gap-1 text-rose-300/90 font-mono-rpg">
                <Skull size={11} /> {state.killsCount} Kills
              </div>
            </div>
          </div>

          <div className="rpg-slot rounded-xl p-3 flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-black/50 border border-amber-500/40 flex items-center justify-center shrink-0">
              <ItemIcon itemId={state.equippedWeaponId} size={32} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Senjata Aktif</div>
              <div className="text-sm font-bold truncate">{ITEMS[state.equippedWeaponId]?.name}</div>
              <div className="text-[11px] text-amber-200/85 font-mono-rpg">
                +{ITEMS[state.equippedWeaponId]?.attackBonus ?? 0} ATK
              </div>
            </div>
          </div>

          <div className="rpg-slot rounded-xl p-3 flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-black/50 border border-sky-500/40 flex items-center justify-center shrink-0">
              <ItemIcon itemId={state.equippedArmorId} size={32} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Armor Aktif</div>
              <div className="text-sm font-bold truncate">{ITEMS[state.equippedArmorId]?.name}</div>
              <div className="text-[11px] text-sky-200/85 font-mono-rpg">
                +{ITEMS[state.equippedArmorId]?.defenseBonus ?? 0} DEF
              </div>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {FILTER_TABS.map((t) => (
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

        {/* Items Grid + Detail Inspector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-60 overflow-y-auto rpg-scroll pr-1 content-start">
            {entries.length === 0 && (
              <div className="col-span-full text-xs text-[#9c876c] py-8 text-center rpg-slot rounded-xl">
                Tidak ada item di kategori ini.
              </div>
            )}
            {entries.map(([itemId, qty]) => {
              const def = ITEMS[itemId];
              const isSelected = activeId === itemId;
              const isEquipped =
                itemId === state.equippedWeaponId || itemId === state.equippedArmorId;
              return (
                <button
                  key={itemId}
                  type="button"
                  onClick={() => setSelectedId(itemId)}
                  className={`relative h-14 rounded-xl flex flex-col items-center justify-center cursor-pointer transition ${
                    isSelected ? 'rpg-slot rpg-slot-active' : 'rpg-slot hover:border-[#b5804a]'
                  }`}
                  title={def?.name ?? itemId}
                >
                  <ItemIcon itemId={itemId} size={28} />
                  <span className="absolute bottom-0.5 right-1 px-1 rounded bg-black/70 text-[10px] font-mono-rpg font-bold text-white">
                    {qty}
                  </span>
                  {isEquipped && (
                    <span className="absolute top-0.5 left-1 px-1 rounded bg-emerald-900/85 border border-emerald-400/50 text-[8px] font-bold text-emerald-200">
                      EQ
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rpg-slot rounded-xl p-3.5 flex flex-col justify-between min-h-[210px]">
            {activeDef && activeId ? (
              <>
                <div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <div className="w-11 h-11 rounded-lg bg-black/50 border border-[#7d5434] flex items-center justify-center shrink-0">
                      <ItemIcon itemId={activeId} size={32} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#ffe29a] leading-tight">{activeDef.name}</div>
                      <div className="text-[10px] uppercase tracking-wider text-[#b59d7e] mt-0.5">
                        {activeDef.category}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#e2d0b4] leading-relaxed">{activeDef.description}</p>

                  {/* Stat Bonus Chips */}
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {activeDef.attackBonus && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold font-mono-rpg">
                        +{activeDef.attackBonus} ATK
                      </span>
                    )}
                    {activeDef.defenseBonus && (
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10px] font-bold font-mono-rpg">
                        +{activeDef.defenseBonus} DEF
                      </span>
                    )}
                    {activeDef.healAmount && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-bold font-mono-rpg">
                        +{activeDef.healAmount} HP
                      </span>
                    )}
                    {activeDef.staminaAmount && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold font-mono-rpg">
                        +{activeDef.staminaAmount} Stam
                      </span>
                    )}
                    {activeDef.buffAttackBonus && (
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px] font-bold font-mono-rpg">
                        +{activeDef.buffAttackBonus} ATK ({activeDef.buffDurationSec}s)
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  {(activeDef.category === 'weapon' || activeDef.category === 'armor') && (
                    <button
                      type="button"
                      disabled={activeId === state.equippedWeaponId || activeId === state.equippedArmorId}
                      onClick={() => state.bridge?.equipItem(activeId)}
                      className={`w-full py-2 rounded-lg text-xs font-bold ${
                        activeId === state.equippedWeaponId || activeId === state.equippedArmorId
                          ? 'bg-white/10 border border-white/15 text-emerald-300 cursor-default'
                          : 'rpg-btn-primary cursor-pointer'
                      }`}
                    >
                      {activeId === state.equippedWeaponId || activeId === state.equippedArmorId
                        ? 'Sedang Dipakai'
                        : 'Pakai Gear'}
                    </button>
                  )}
                  {(activeDef.healAmount || activeDef.staminaAmount || activeDef.buffAttackBonus) && (
                    <button
                      type="button"
                      onClick={() => state.bridge?.useItem(activeId)}
                      className="rpg-btn-emerald w-full py-2 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Gunakan Item
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="text-xs text-[#9c876c] my-auto text-center">Pilih item untuk melihat detail.</div>
            )}
          </div>
        </div>

        {/* Local Save Management */}
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#b8a286]">
            Save Lokal (IndexedDB){state.lastSavedAt ? ` • Tersimpan ${state.lastSavedAt}` : ''}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => state.bridge?.saveNow()}
              className="rpg-btn-emerald px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Save size={13} /> Simpan
            </button>
            <button
              type="button"
              onClick={() => state.bridge?.exportSave()}
              className="rpg-btn-subtle px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Download size={13} /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rpg-btn-subtle px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Upload size={13} /> Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset seluruh progress game ke awal?')) {
                  state.bridge?.resetSave();
                  state.setActiveModal('none');
                }
              }}
              className="rpg-btn-crimson px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer font-semibold"
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

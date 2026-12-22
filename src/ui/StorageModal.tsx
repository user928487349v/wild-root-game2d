import React from 'react';
import { Archive, ArrowLeft, ArrowRight } from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { useGameStore } from '../state/gameStore';
import { ItemIcon } from './ItemIcon';
import { ModalTabs } from './ModalTabs';

export const StorageModal: React.FC = () => {
  const state = useGameStore();

  if (state.activeModal !== 'storage') return null;

  const invEntries = Object.entries(state.inventory).filter(([, qty]) => qty > 0);
  const chestEntries = Object.entries(state.storage).filter(([, qty]) => qty > 0);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) state.setActiveModal('none');
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
    >
      <div className="rpg-window rounded-2xl w-full max-w-3xl p-5 text-[#f5ecd7]">
        <ModalTabs
          title="Storage Chest (Homestead)"
          subtitle="Simpan material, bibit, atau potion cadangan dengan aman. Tersimpan otomatis ke save lokal."
          icon={<Archive size={18} className="text-sky-300" />}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {/* Tas Petualang */}
          <div className="rpg-slot rounded-xl p-3">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-white/10">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                Tas Petualang
              </h3>
              <span className="text-[11px] font-mono-rpg text-[#cbb597]">
                {invEntries.length} jenis
              </span>
            </div>
            <div className="space-y-1.5 max-h-72 overflow-y-auto rpg-scroll pr-1">
              {invEntries.length === 0 && (
                <div className="text-xs text-[#9c876c] py-6 text-center">Tas kosong.</div>
              )}
              {invEntries.map(([itemId, qty]) => {
                const def = ITEMS[itemId];
                const isEquippedOnly =
                  (itemId === state.equippedWeaponId || itemId === state.equippedArmorId) && qty <= 1;
                return (
                  <div
                    key={itemId}
                    className="flex items-center justify-between gap-2 bg-black/40 border border-white/10 hover:border-[#b5804a]/60 rounded-lg px-2.5 py-1.5 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded bg-black/45 border border-white/10 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={itemId} size={22} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">{def?.name ?? itemId}</span>
                          {isEquippedOnly && (
                            <span className="px-1 rounded bg-emerald-900/80 border border-emerald-400/40 text-[9px] font-bold text-emerald-200">
                              EQ
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#baa588] font-mono-rpg">Jumlah: {qty}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isEquippedOnly}
                        onClick={() => state.bridge?.depositToStorage(itemId, 1)}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-0.5 ${
                          isEquippedOnly
                            ? 'bg-white/5 text-white/30 cursor-not-allowed'
                            : 'rpg-btn-subtle hover:border-amber-400 text-amber-200 cursor-pointer'
                        }`}
                        title={isEquippedOnly ? 'Sedang dipakai' : 'Simpan 1 ke Chest'}
                      >
                        1 <ArrowRight size={11} />
                      </button>
                      <button
                        type="button"
                        disabled={isEquippedOnly}
                        onClick={() => state.bridge?.depositToStorage(itemId, qty)}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                          isEquippedOnly
                            ? 'bg-white/5 text-white/30 cursor-not-allowed'
                            : 'rpg-btn-primary cursor-pointer'
                        }`}
                        title="Simpan semua ke Chest"
                      >
                        Semua
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Storage Chest */}
          <div className="rpg-slot rounded-xl p-3">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-white/10">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-emerald-300">
                Isi Storage Chest
              </h3>
              <span className="text-[11px] font-mono-rpg text-[#cbb597]">
                {chestEntries.length} jenis
              </span>
            </div>
            <div className="space-y-1.5 max-h-72 overflow-y-auto rpg-scroll pr-1">
              {chestEntries.length === 0 && (
                <div className="text-xs text-[#9c876c] py-6 text-center">Storage Chest kosong.</div>
              )}
              {chestEntries.map(([itemId, qty]) => {
                const def = ITEMS[itemId];
                return (
                  <div
                    key={itemId}
                    className="flex items-center justify-between gap-2 bg-black/40 border border-white/10 hover:border-emerald-400/50 rounded-lg px-2.5 py-1.5 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded bg-black/45 border border-white/10 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={itemId} size={22} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{def?.name ?? itemId}</div>
                        <div className="text-[10px] text-[#baa588] font-mono-rpg">Tersimpan: {qty}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => state.bridge?.withdrawFromStorage(itemId, 1)}
                        className="rpg-btn-subtle hover:border-emerald-400 text-emerald-200 px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                        title="Ambil 1 ke Tas"
                      >
                        <ArrowLeft size={11} /> 1
                      </button>
                      <button
                        type="button"
                        onClick={() => state.bridge?.withdrawFromStorage(itemId, qty)}
                        className="rpg-btn-emerald px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer"
                        title="Ambil semua ke Tas"
                      >
                        Semua
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Backpack,
  Compass,
  Hammer,
  HelpCircle,
  Music,
  Pause,
  Save,
  Shield,
  Skull,
  Sword,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { useGameStore } from '../state/gameStore';
import { ItemIcon } from './ItemIcon';
import { Minimap } from './Minimap';
import { PixelPortrait } from './PixelPortrait';

export const HUD: React.FC = () => {
  const state = useGameStore();
  const effectiveAtk = state.getEffectiveAttack();
  const effectiveDef = state.getEffectiveDefense();

  const hpPct = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
  const stamPct = Math.max(0, Math.min(100, (state.stamina / state.maxStamina) * 100));
  const xpPct = Math.max(0, Math.min(100, (state.xp / state.xpToNext) * 100));

  const handleHotbarClick = (slotIdx: number) => {
    state.selectHotbarIndex(slotIdx);
    if (slotIdx > 0) {
      const itemId = state.hotbar[slotIdx - 1];
      if (itemId && ITEMS[itemId]?.category === 'consumable') {
        state.bridge?.useItem(itemId);
      }
    }
  };

  const biomeStyle = state.currentBiome.includes('Homestead')
    ? 'text-emerald-200 border-emerald-400/45 bg-emerald-950/65'
    : state.currentBiome.includes('Meadow')
      ? 'text-lime-200 border-lime-400/45 bg-lime-950/65'
      : state.currentBiome.includes('Woods')
        ? 'text-amber-200 border-amber-400/45 bg-amber-950/65'
        : 'text-cyan-200 border-cyan-400/45 bg-cyan-950/65';

  const activeBeltItemId =
    state.selectedHotbarIndex === 0
      ? state.equippedWeaponId
      : state.hotbar[state.selectedHotbarIndex - 1];
  const activeBeltItemName = ITEMS[activeBeltItemId]?.name ?? '';

  const hasFPrefix = state.nearbyHint?.startsWith('F: ') ?? false;
  const hintLabel = hasFPrefix ? state.nearbyHint!.slice(3) : state.nearbyHint;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        {/* Left Column: Hero Plaque + Minimap */}
        <div className="flex flex-col items-start gap-2">
          <div className="pointer-events-auto rpg-panel rounded-xl px-3 py-2.5 w-72">
            <div className="flex items-center gap-2.5 mb-2">
              <PixelPortrait kind="player" mode="head" scale={2} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-xs font-bold text-[#ffe29a] truncate tracking-wide">
                    Wildroot Hero
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-[#f6c25b]/50 text-[#ffe29a] font-mono-rpg text-[10px] font-bold shrink-0">
                    Lv.{state.level}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#cbb697] mt-1">
                  <span className="flex items-center gap-1 text-rose-300 font-medium" title="Monster Dikalahkan">
                    <Skull size={11} /> {state.killsCount} Kills
                  </span>
                  <span className="font-mono-rpg text-sky-300/90">
                    XP {state.xp}/{state.xpToNext}
                  </span>
                </div>
              </div>
            </div>

            {/* HP Bar */}
            <div className="mb-1.5">
              <div className="flex justify-between text-[10px] font-semibold text-[#efe1ca] mb-0.5">
                <span className="text-rose-200">HP</span>
                <span className="font-mono-rpg">
                  {Math.ceil(state.hp)} / {state.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-black/70 border border-white/15 overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-700 via-rose-500 to-red-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {/* Stamina Bar */}
            <div className="mb-1.5">
              <div className="flex justify-between text-[10px] font-semibold text-[#efe1ca] mb-0.5">
                <span className="text-amber-200">Stamina</span>
                <span className="font-mono-rpg">
                  {Math.floor(state.stamina)} / {state.maxStamina}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/70 border border-white/15 overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-75"
                  style={{ width: `${stamPct}%` }}
                />
              </div>
            </div>

            {/* XP Bar */}
            <div className="mb-2">
              <div className="h-1.5 w-full rounded-full bg-black/70 border border-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-150"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            {/* Combat Stats & Equipped Mini Badges */}
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#e5d2b5] pt-1.5 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex items-center gap-1 bg-black/35 border border-white/10 rounded px-1.5 py-0.5"
                  title={ITEMS[state.equippedWeaponId]?.name}
                >
                  <ItemIcon itemId={state.equippedWeaponId} size={14} />
                  <Sword size={11} className="text-amber-300" />
                  <span className="font-mono-rpg font-bold">{effectiveAtk}</span>
                </span>
                <span
                  className="flex items-center gap-1 bg-black/35 border border-white/10 rounded px-1.5 py-0.5"
                  title={ITEMS[state.equippedArmorId]?.name}
                >
                  <ItemIcon itemId={state.equippedArmorId} size={14} />
                  <Shield size={11} className="text-sky-300" />
                  <span className="font-mono-rpg font-bold">{effectiveDef}</span>
                </span>
              </div>

              {state.attackBuffRemainingSec > 0 && (
                <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold animate-pulse">
                  <Zap size={10} /> +{state.attackBuff} ({Math.ceil(state.attackBuffRemainingSec)}s)
                </span>
              )}
            </div>
          </div>

          <Minimap />
        </div>

        {/* Top-Right Biome Plaque & Quick Dock */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="rpg-panel rounded-xl px-3 py-2 flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-md border font-mono-rpg text-[11px] font-bold ${
                  state.fps >= 50
                    ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/65'
                    : state.fps >= 30
                      ? 'text-amber-300 border-amber-500/40 bg-amber-950/65'
                      : 'text-rose-300 border-rose-500/40 bg-rose-950/65'
                }`}
                title="Frame rate render game"
              >
                {state.fps} FPS
              </span>
              <div className={`px-2.5 py-0.5 rounded-md border font-display text-xs font-bold tracking-wide ${biomeStyle}`}>
                {state.currentBiome}
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#d5c1a3]">
              <span className="flex items-center gap-1 font-mono-rpg">
                <Compass size={12} className="text-amber-300" /> ({state.playerTileX}, {state.playerTileY})
              </span>
              <span className="text-white/25">•</span>
              <span>Monster Aktif: {state.activeMonstersCount}</span>
            </div>
            <div className="text-[10px] text-[#9e896d]">
              Utara: Iron Crag • Timur: Mossy Woods • Tengah: Homestead
            </div>
          </div>

          {/* Quick Menu Dock */}
          <div className="rpg-panel rounded-xl p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => state.toggleModal('inventory')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                state.activeModal === 'inventory'
                  ? 'bg-amber-500/25 border border-[#f6c25b] text-[#ffe5a3]'
                  : 'rpg-btn-subtle'
              }`}
            >
              <Backpack size={14} className="text-amber-300" />
              <span>Tas</span>
              <span className="rpg-kbd scale-90">I</span>
            </button>
            <button
              type="button"
              onClick={() => state.toggleModal('crafting')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                state.activeModal === 'crafting'
                  ? 'bg-amber-500/25 border border-[#f6c25b] text-[#ffe5a3]'
                  : 'rpg-btn-subtle'
              }`}
            >
              <Hammer size={14} className="text-orange-300" />
              <span>Craft</span>
              <span className="rpg-kbd scale-90">C</span>
            </button>
            <button
              type="button"
              onClick={() => state.bridge?.saveNow()}
              className="rpg-btn-subtle p-1.5 rounded-lg cursor-pointer hover:border-emerald-400"
              title={state.lastSavedAt ? `Terakhir disimpan: ${state.lastSavedAt}` : 'Simpan Game'}
            >
              <Save size={14} className="text-emerald-300" />
            </button>
            <button
              type="button"
              onClick={() => state.toggleBgm()}
              className="rpg-btn-subtle p-1.5 rounded-lg cursor-pointer"
              title={state.bgmEnabled ? 'Matikan Musik Latar (BGM)' : 'Nyalakan Musik Latar (BGM)'}
            >
              <Music size={14} className={state.bgmEnabled ? 'text-amber-300' : 'text-white/35'} />
            </button>
            <button
              type="button"
              onClick={() => state.toggleMute()}
              className="rpg-btn-subtle p-1.5 rounded-lg cursor-pointer"
              title={state.muted ? 'Aktifkan Suara' : 'Bisukan Semua Suara'}
            >
              {state.muted ? <VolumeX size={14} className="text-rose-300" /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              onClick={() => state.toggleModal('help')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                state.activeModal === 'help' ? 'bg-sky-500/25 border border-sky-400' : 'rpg-btn-subtle'
              }`}
              title="Panduan & Kontrol [H]"
            >
              <HelpCircle size={14} className="text-sky-300" />
            </button>
            <button
              type="button"
              onClick={() => state.toggleModal('paused')}
              className="rpg-btn-subtle p-1.5 rounded-lg cursor-pointer"
              title="Pause Game [Esc]"
            >
              <Pause size={14} className="text-amber-200" />
            </button>
          </div>
        </div>
      </div>

      {/* Top-Center Boss Health Bar */}
      {state.bossHud && (
        <div className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-20 w-96 max-w-[90vw]">
          <div className="rpg-window rounded-xl px-4 py-2.5 border-rose-500/80 shadow-[0_8px_28px_rgba(190,24,54,0.35)]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-display font-bold text-rose-200 tracking-wide flex items-center gap-1.5">
                <Skull size={14} className="text-rose-400" />
                {state.bossHud.name}
                <span className="font-sans text-[10px] font-medium text-amber-300">— {state.bossHud.subtitle}</span>
              </span>
              <span className="font-mono-rpg text-[11px] font-bold text-rose-200">
                {Math.ceil(state.bossHud.hp)} / {state.bossHud.maxHp}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-black/75 border border-rose-400/40 overflow-hidden p-[1px]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-700 via-red-500 to-amber-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (state.bossHud.hp / state.bossHud.maxHp) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Area: Interaction Callout + Belt Hotbar */}
      <div className="flex flex-col items-center gap-1.5">
        {state.nearbyHint && (
          <div className="rpg-panel rounded-full px-4 py-1.5 text-xs font-semibold text-[#ffe5a3] border-[#f6c25b]/75 shadow-lg flex items-center gap-2">
            {hasFPrefix && <span className="rpg-kbd animate-pulse">F</span>}
            <span>{hintLabel}</span>
          </div>
        )}

        <div className="pointer-events-auto flex flex-col items-center gap-1">
          {activeBeltItemName && (
            <div className="text-[11px] font-semibold text-[#ffe29a] bg-black/55 border border-[#b5804a]/40 px-2.5 py-0.5 rounded-full">
              {activeBeltItemName}
            </div>
          )}

          <div className="rpg-panel rounded-2xl p-1.5 flex items-center gap-1.5">
            {/* Slot 0: Equipped Weapon */}
            <button
              type="button"
              onClick={() => handleHotbarClick(0)}
              className={`relative w-13 h-13 rounded-xl flex flex-col items-center justify-center cursor-pointer transition ${
                state.selectedHotbarIndex === 0
                  ? 'rpg-slot rpg-slot-active -translate-y-0.5'
                  : 'rpg-slot hover:border-[#b5804a]'
              }`}
              title={`${ITEMS[state.equippedWeaponId]?.name ?? 'Weapon'} (Klik Kiri / Spasi untuk serang)`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] text-amber-200/85 font-mono-rpg font-bold">
                1
              </span>
              <ItemIcon itemId={state.equippedWeaponId} size={28} />
            </button>

            {/* Slots 1..5: Consumables & Seeds */}
            {state.hotbar.map((itemId, idx) => {
              const slotNum = idx + 1;
              const qty = state.inventory[itemId] ?? 0;
              const def = ITEMS[itemId];
              const isActive = state.selectedHotbarIndex === slotNum;
              const isConsumable = def?.category === 'consumable';

              return (
                <button
                  key={itemId}
                  type="button"
                  onClick={() => handleHotbarClick(slotNum)}
                  className={`relative w-13 h-13 rounded-xl flex items-center justify-center cursor-pointer transition ${
                    isActive
                      ? 'rpg-slot rpg-slot-active -translate-y-0.5'
                      : 'rpg-slot hover:border-[#b5804a]'
                  } ${qty <= 0 ? 'opacity-45' : ''}`}
                  title={`${def?.name ?? itemId}${isConsumable ? ' (Klik / tekan angka untuk pakai)' : ' (Pilih untuk tanam di plot)'}`}
                >
                  <span className="absolute top-0.5 left-1 text-[9px] text-amber-200/85 font-mono-rpg font-bold">
                    {slotNum + 1}
                  </span>
                  <ItemIcon itemId={itemId} size={28} />
                  <span className="absolute bottom-0.5 right-1 px-1 rounded bg-black/70 text-[10px] font-mono-rpg font-bold text-white">
                    {qty}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-[#c7b396] bg-black/55 border border-white/10 px-3 py-1 rounded-full">
          <span className="flex items-center gap-1"><span className="rpg-kbd scale-90">WASD</span> Gerak</span>
          <span className="flex items-center gap-1"><span className="rpg-kbd scale-90">Spasi</span> Serang</span>
          <span className="flex items-center gap-1"><span className="rpg-kbd scale-90">Shift</span> Dash</span>
          <span className="flex items-center gap-1"><span className="rpg-kbd scale-90">F</span> Interaksi</span>
          <span className="flex items-center gap-1"><span className="rpg-kbd scale-90">Esc</span> Pause</span>
          <span className="flex items-center gap-1"><span className="rpg-kbd scale-90">H</span> Bantuan</span>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Award,
  Backpack,
  Hammer,
  HelpCircle,
  Home,
  Music,
  Play,
  Save,
  Skull,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGameStore } from '../state/gameStore';
import { PixelPortrait } from './PixelPortrait';

export const PauseModal: React.FC = () => {
  const state = useGameStore();

  if (state.activeModal !== 'paused') return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) state.setActiveModal('none');
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 backdrop-blur-[2.5px] p-4"
    >
      <div className="rpg-window rounded-2xl w-full max-w-md p-5 text-[#f5ecd7] text-center">
        <div className="flex flex-col items-center">
          <PixelPortrait kind="player" mode="head" scale={2} className="mb-2 border-[#e5b366]" />
          <h2 className="font-display text-2xl font-bold text-[#ffe29a] tracking-wide">Game Dijeda</h2>
          <p className="text-xs text-[#cbb597] mt-0.5">{state.currentBiome}</p>
        </div>

        {/* 3 Stat Tiles */}
        <div className="grid grid-cols-3 gap-2 my-4">
          <div className="rpg-slot rounded-xl py-2 px-2">
            <div className="text-[10px] uppercase text-[#a89275]">Level</div>
            <div className="font-mono-rpg text-sm font-bold text-amber-200 mt-0.5">Lv.{state.level}</div>
          </div>
          <div className="rpg-slot rounded-xl py-2 px-2">
            <div className="text-[10px] uppercase text-[#a89275] flex items-center justify-center gap-1">
              <Skull size={10} className="text-rose-300" /> Kills
            </div>
            <div className="font-mono-rpg text-sm font-bold text-rose-200 mt-0.5">{state.killsCount}</div>
          </div>
          <div className="rpg-slot rounded-xl py-2 px-2">
            <div className="text-[10px] uppercase text-[#a89275] flex items-center justify-center gap-1">
              <Award size={10} className="text-emerald-300" /> Bounty
            </div>
            <div className="font-mono-rpg text-sm font-bold text-emerald-200 mt-0.5">
              {state.bountiesCompleted}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => state.setActiveModal('none')}
            className="rpg-btn-primary w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play size={16} fill="currentColor" /> Lanjutkan Petualangan [Esc]
          </button>

          <button
            type="button"
            onClick={() => state.bridge?.saveNow()}
            className="rpg-btn-emerald w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={15} /> Simpan Progress Sekarang
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => state.setActiveModal('inventory')}
              className="rpg-btn-subtle py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Backpack size={14} className="text-amber-300" /> Tas
            </button>
            <button
              type="button"
              onClick={() => state.setActiveModal('crafting')}
              className="rpg-btn-subtle py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Hammer size={14} className="text-orange-300" /> Craft
            </button>
            <button
              type="button"
              onClick={() => state.setActiveModal('help')}
              className="rpg-btn-subtle py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <HelpCircle size={14} className="text-sky-300" /> Panduan
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => state.toggleMute()}
              className="rpg-btn-subtle py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {state.muted ? (
                <>
                  <VolumeX size={14} className="text-rose-300" /> Suara: Bisu
                </>
              ) : (
                <>
                  <Volume2 size={14} className="text-emerald-300" /> Suara: Aktif
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => state.toggleBgm()}
              className="rpg-btn-subtle py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Music size={14} className={state.bgmEnabled ? 'text-amber-300' : 'text-white/40'} />
              BGM: {state.bgmEnabled ? 'Aktif' : 'Mati'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              state.setActiveModal('none');
              state.setTitleScreenOpen(true);
            }}
            className="rpg-btn-subtle w-full py-2 rounded-lg text-xs font-semibold text-[#e5d2b5] hover:text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer mt-1"
          >
            <Home size={14} className="text-amber-300" /> Kembali ke Menu Utama
          </button>
        </div>

        {state.lastSavedAt && (
          <div className="mt-3 text-[11px] text-[#9e896d]">
            Terakhir disimpan pukul {state.lastSavedAt}
          </div>
        )}
      </div>
    </div>
  );
};

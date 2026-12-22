import React, { useRef } from 'react';
import {
  Compass,
  HelpCircle,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundManager } from '../game/audio/SoundManager';
import { useGameStore } from '../state/gameStore';
import { PixelPortrait } from './PixelPortrait';

export const TitleMenuModal: React.FC = () => {
  const state = useGameStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!state.isTitleScreenOpen || state.activeModal !== 'none') return null;

  const handleStart = () => {
    soundManager.unlockFromGesture();
    state.setTitleScreenOpen(false);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        soundManager.unlockFromGesture();
        state.bridge?.importSave(reader.result);
        state.setTitleScreenOpen(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-black/55 via-black/35 to-black/75 backdrop-blur-[1.5px] p-4">
      <div className="rpg-window rounded-2xl w-full max-w-md p-6 text-[#f5ecd7] text-center relative overflow-hidden">
        {/* Subtle decorative corner flourishes */}
        <div className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#f6c25b]/60 rounded-tl-sm" />
        <div className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#f6c25b]/60 rounded-tr-sm" />
        <div className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#f6c25b]/60 rounded-bl-sm" />
        <div className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#f6c25b]/60 rounded-br-sm" />

        {/* Crest & Hero Portrait */}
        <div className="flex flex-col items-center">
          <div className="relative mb-3">
            <PixelPortrait
              kind="player"
              mode="full"
              scale={2}
              className="border-2 border-[#e5b366] shadow-[0_0_24px_rgba(246,194,91,0.22)]"
            />
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#241812] border border-[#cfa063] text-[10px] font-bold text-[#ffe29a] whitespace-nowrap flex items-center gap-1">
              <Sparkles size={10} className="text-amber-300" /> Adventurer
            </span>
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-[0.14em] bg-gradient-to-b from-[#fff5cf] via-[#f6c25b] to-[#c97e2a] bg-clip-text text-transparent drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)] mt-1">
            WILDROOT
          </h1>
          <p className="text-xs text-[#d6c2a5] mt-1 tracking-wide">
            2D Open-World Grinding &amp; Micro-Farming RPG
          </p>
        </div>

        {/* Save Status Pill */}
        <div className="mt-4 mb-4">
          {state.hasSavedGame ? (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/65 border border-emerald-400/45 text-emerald-200 text-xs font-medium">
              <Compass size={13} className="text-emerald-300" />
              Save Lokal Ditemukan • Lv.{state.level} • {state.currentBiome}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/55 border border-amber-400/40 text-amber-200 text-xs font-medium">
              <Sparkles size={13} className="text-amber-300" />
              Petualangan Baru Siap Dimulai
            </div>
          )}
        </div>

        {/* Primary Action */}
        <button
          type="button"
          onClick={handleStart}
          className="rpg-btn-primary w-full py-3 rounded-xl text-sm font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play size={17} fill="currentColor" />
          {state.hasSavedGame ? 'Lanjutkan Petualangan' : 'Mulai Petualangan'}
        </button>

        {/* Secondary Actions Grid */}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button
            type="button"
            onClick={() => state.setActiveModal('help')}
            className="rpg-btn-subtle py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <HelpCircle size={14} className="text-sky-300" /> Panduan &amp; Kontrol
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rpg-btn-subtle py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload size={14} className="text-amber-300" /> Import Save (.json)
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
              soundManager.unlockFromGesture();
              state.toggleBgm();
            }}
            className="rpg-btn-subtle py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Music size={14} className={state.bgmEnabled ? 'text-amber-300' : 'text-white/35'} />
            BGM: {state.bgmEnabled ? 'Aktif' : 'Mati'}
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.unlockFromGesture();
              state.toggleMute();
            }}
            className="rpg-btn-subtle py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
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
        </div>

        {state.hasSavedGame && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Mulai petualangan baru dan hapus progress save saat ini?')) {
                soundManager.unlockFromGesture();
                state.bridge?.resetSave();
                state.setTitleScreenOpen(false);
              }
            }}
            className="mt-3 text-xs text-rose-300/85 hover:text-rose-200 underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={12} /> Mulai Baru (Reset Save)
          </button>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-white/10 text-[11px] text-[#b49f83] flex items-center justify-center gap-2">
          <span>Tekan</span>
          <span className="rpg-kbd">Enter</span>
          <span>untuk Mulai • Phaser 3 &amp; React</span>
        </div>
      </div>
    </div>
  );
};

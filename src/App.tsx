import React, { useEffect, useRef } from 'react';
import type Phaser from 'phaser';
import { createPhaserGame } from './game/config';
import { soundManager } from './game/audio/SoundManager';
import { useGameStore } from './state/gameStore';
import { HUD } from './ui/HUD';
import { TitleMenuModal } from './ui/TitleMenuModal';
import { InventoryModal } from './ui/InventoryModal';
import { CraftingModal } from './ui/CraftingModal';
import { HelpModal } from './ui/HelpModal';
import { PauseModal } from './ui/PauseModal';
import { StorageModal } from './ui/StorageModal';
import { BountyModal } from './ui/BountyModal';
import { ToastFeed } from './ui/ToastFeed';

export const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isTitleScreenOpen = useGameStore((s) => s.isTitleScreenOpen);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let game: Phaser.Game | null = null;
    const rafId = window.requestAnimationFrame(() => {
      if (containerRef.current) {
        game = createPhaserGame(containerRef.current);
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const store = useGameStore.getState();
      const key = e.key.toLowerCase();

      if (store.activeModal !== 'none') {
        if (e.key === 'Escape') {
          store.setActiveModal('none');
          return;
        }
        if (store.isTitleScreenOpen) {
          if (key === 'h') store.toggleModal('help');
          return;
        }
      } else if (store.isTitleScreenOpen) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundManager.unlockFromGesture();
          store.setTitleScreenOpen(false);
        } else if (key === 'h') {
          store.toggleModal('help');
        }
        return;
      }

      if (e.key === 'Escape') {
        store.setActiveModal(store.activeModal === 'none' ? 'paused' : 'none');
      } else if (key === 'i') {
        store.toggleModal('inventory');
      } else if (key === 'c') {
        store.toggleModal('crafting');
      } else if (key === 'h') {
        store.toggleModal('help');
      } else if (key === 'm') {
        store.toggleMinimap();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      game?.destroy(true);
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#141013]">
      <div ref={containerRef} className="w-full h-full" />
      <div className="rpg-vignette fixed inset-0 z-10" />
      <TitleMenuModal />
      {!isTitleScreenOpen && <HUD />}
      <ToastFeed />
      <InventoryModal />
      <CraftingModal />
      <HelpModal />
      <PauseModal />
      <StorageModal />
      <BountyModal />
    </div>
  );
};

export default App;

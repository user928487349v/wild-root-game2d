import React from 'react';
import { Archive, ArrowLeft, Backpack, Hammer, HelpCircle, Pause, ScrollText, X } from 'lucide-react';
import { useGameStore } from '../state/gameStore';

interface ModalTabsProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
}

const CORE_TABS: Array<{
  id: 'inventory' | 'crafting' | 'help' | 'paused';
  label: string;
  hotkey: string;
  icon: React.ReactNode;
}> = [
  { id: 'inventory', label: 'Tas & Gear', hotkey: 'I', icon: <Backpack size={13} /> },
  { id: 'crafting', label: 'Crafting', hotkey: 'C', icon: <Hammer size={13} /> },
  { id: 'help', label: 'Panduan', hotkey: 'H', icon: <HelpCircle size={13} /> },
  { id: 'paused', label: 'Jeda', hotkey: 'Esc', icon: <Pause size={13} /> },
];

export const ModalTabs: React.FC<ModalTabsProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
}) => {
  const activeModal = useGameStore((s) => s.activeModal);
  const isTitleScreenOpen = useGameStore((s) => s.isTitleScreenOpen);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  return (
    <div className="pb-3 border-b border-[#b5804a]/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#ffe29a] tracking-wide flex items-center gap-2">
            {icon}
            <span className="truncate">{title}</span>
          </h2>
          {subtitle && (
            <p className="text-xs text-[#cbb597] mt-0.5 leading-relaxed">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {headerRight}
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="rpg-btn-subtle p-1.5 rounded-lg cursor-pointer text-[#e9d8bd] hover:text-amber-200"
            title={isTitleScreenOpen ? 'Kembali ke Menu Utama [Esc]' : 'Tutup [Esc]'}
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {isTitleScreenOpen ? (
        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="rpg-btn-subtle px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-amber-200"
          >
            <ArrowLeft size={14} /> Kembali ke Menu Utama
          </button>
          <span className="text-[11px] text-[#a89275]">Tekan Esc untuk kembali</span>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {CORE_TABS.map((tab) => {
            const isActive = activeModal === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveModal(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                  isActive
                    ? 'bg-amber-500/20 border border-[#f6c25b] text-[#ffe5a3] shadow-[inset_0_0_8px_rgba(246,194,91,0.2)]'
                    : 'rpg-btn-subtle text-[#cbb597] hover:text-[#fff3d6]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span className="rpg-kbd scale-90">{tab.hotkey}</span>
              </button>
            );
          })}

          {activeModal === 'bounty' && (
            <span className="ml-auto px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-semibold flex items-center gap-1.5">
              <ScrollText size={13} /> Papan Bounty Camp
            </span>
          )}
          {activeModal === 'storage' && (
            <span className="ml-auto px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/45 text-sky-200 text-xs font-semibold flex items-center gap-1.5">
              <Archive size={13} /> Peti Homestead
            </span>
          )}
        </div>
      )}
    </div>
  );
};

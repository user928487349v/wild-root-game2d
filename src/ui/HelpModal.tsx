import React from 'react';
import { BookOpen, Compass, Gamepad2, Sprout } from 'lucide-react';
import { useGameStore } from '../state/gameStore';
import { ModalTabs } from './ModalTabs';

const CONTROLS = [
  { keys: ['W', 'A', 'S', 'D'], desc: 'Berjalan 4 arah (atau tombol Panah)' },
  { keys: ['Klik', 'Spasi'], desc: 'Tebas pedang (serang monster, tebang pohon, tambang)' },
  { keys: ['Shift'], desc: 'Dash / Dodge cepat untuk hindari serangan Boss' },
  { keys: ['F'], desc: 'Interaksi (Bounty NPC, Chest, Kebun, Campfire, Forge)' },
  { keys: ['1', '–', '6'], desc: 'Pilih slot Hotbar (2–4 otomatis pakai Potion/Snack)' },
  { keys: ['I', 'C', 'M'], desc: 'Buka Tas / Crafting / Tampilkan Peta Dunia' },
];

const BIOMES = [
  {
    name: 'Whispering Meadow',
    zone: 'Sekitar Homestead (Tier 1)',
    drop: 'Green Slime → Slime Gel & Herb Seed',
    accent: 'border-lime-500/45 text-lime-200',
  },
  {
    name: 'Mossy Woods',
    zone: 'Timur (Tier 2)',
    drop: 'Wild Boar → Beast Fang, Tough Hide & Berry Seed',
    accent: 'border-amber-500/45 text-amber-200',
  },
  {
    name: 'Iron Crag Ruins',
    zone: 'Utara (Tier 3)',
    drop: 'Stone Golem → Iron Shard & Ancient Core',
    accent: 'border-cyan-500/45 text-cyan-200',
  },
  {
    name: 'Ujung Utara (Boss)',
    zone: 'Arena Crag Titan',
    drop: 'Crag Titan → Titan Crest (hindari lingkaran merah AoE!)',
    accent: 'border-rose-500/55 text-rose-200',
  },
];

export const HelpModal: React.FC = () => {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  if (activeModal !== 'help') return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveModal('none');
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
    >
      <div className="rpg-window rounded-2xl w-full max-w-2xl p-5 text-[#f5ecd7]">
        <ModalTabs
          title="Panduan Petualang Wildroot"
          subtitle="Pelajari kontrol dasar, lokasi biome monster, dan aktivitas harian di Homestead."
          icon={<BookOpen size={18} className="text-sky-300" />}
        />

        <div className="mt-3 max-h-[60vh] overflow-y-auto rpg-scroll pr-1 space-y-4 text-xs text-[#e2d0b4]">
          {/* Controls */}
          <div>
            <h3 className="font-display font-bold text-amber-300 mb-2 flex items-center gap-1.5 text-sm">
              <Gamepad2 size={15} /> Kontrol Permainan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CONTROLS.map((ctrl) => (
                <div key={ctrl.desc} className="rpg-slot rounded-lg p-2.5 flex items-center gap-2.5">
                  <div className="flex items-center gap-1 shrink-0">
                    {ctrl.keys.map((k, idx) =>
                      k === '–' ? (
                        <span key={idx} className="text-[#9e896d]">–</span>
                      ) : (
                        <span key={idx} className="rpg-kbd">{k}</span>
                      ),
                    )}
                  </div>
                  <span className="leading-snug">{ctrl.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Open World & Boss */}
          <div>
            <h3 className="font-display font-bold text-emerald-300 mb-2 flex items-center gap-1.5 text-sm">
              <Compass size={15} /> Zona Open World &amp; Monster
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BIOMES.map((b) => (
                <div key={b.name} className={`rpg-slot rounded-lg p-2.5 border ${b.accent}`}>
                  <div className="font-bold text-xs">{b.name}</div>
                  <div className="text-[10px] opacity-80">{b.zone}</div>
                  <div className="text-[11px] text-[#e2d0b4] mt-1">{b.drop}</div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#baa588] mt-1.5">
              Semua monster, pohon, batu, dan bijih besi akan <b>respawn otomatis</b> setelah beberapa detik.
            </p>
          </div>

          {/* Homestead Farming, Bounty & Storage */}
          <div className="rpg-slot rounded-xl p-3 border-sky-500/35">
            <h3 className="font-display font-bold text-sky-300 mb-1 flex items-center gap-1.5 text-sm">
              <Sprout size={15} /> Homestead: Kebun, Bounty &amp; Storage
            </h3>
            <p className="leading-relaxed">
              Tanam bibit di petak tanah lalu siram agar tumbuh 2x lebih cepat (<span className="rpg-kbd scale-90">F</span>).
              Temui <b>Elder Rowan [!]</b> untuk mengambil serta mengklaim <b>Bounty Misi</b>, tempa senjata &amp; armor di <b>Blacksmith Forge</b>, dan simpan material cadangan ke <b>Storage Chest</b> di kanan atas plaza.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

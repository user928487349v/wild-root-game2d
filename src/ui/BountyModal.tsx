import React from 'react';
import { Award, CheckCheck, ScrollText } from 'lucide-react';
import { BOUNTIES } from '../game/data/bounties';
import { ITEMS } from '../game/data/items';
import { useGameStore } from '../state/gameStore';
import { ItemIcon } from './ItemIcon';
import { ModalTabs } from './ModalTabs';
import { PixelPortrait } from './PixelPortrait';

export const BountyModal: React.FC = () => {
  const state = useGameStore();

  if (state.activeModal !== 'bounty') return null;

  const totalClaimable = BOUNTIES.reduce((sum, bounty) => {
    const current = state.bountyKills[bounty.targetKind] ?? 0;
    return sum + Math.floor(current / bounty.targetCount);
  }, 0);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) state.setActiveModal('none');
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
    >
      <div className="rpg-window rounded-2xl w-full max-w-2xl p-5 text-[#f5ecd7]">
        <ModalTabs
          title="Elder Rowan — Papan Bounty Camp"
          subtitle="Selesaikan misi berburu di seluruh biome untuk hadiah XP, Potion & Bibit langka."
          icon={<ScrollText size={18} className="text-amber-300" />}
        />

        {/* Elder Rowan Dialogue Header & Claim All */}
        <div className="mt-3 rpg-slot rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PixelPortrait kind="rowan" mode="head" scale={2} />
            <div className="text-xs leading-relaxed text-[#e6d5b8]">
              <p className="italic">
                “Selamat datang, petualang! Semua misi dapat diulang kapan saja setelah hadiahnya diklaim.”
              </p>
              <div className="mt-1 inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <Award size={13} /> Bounty Selesai: <span className="font-mono-rpg">{state.bountiesCompleted}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={totalClaimable <= 0}
            onClick={() => state.bridge?.claimAllBounties()}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 ${
              totalClaimable > 0
                ? 'rpg-btn-emerald cursor-pointer'
                : 'bg-white/10 border border-white/10 text-white/35 cursor-not-allowed'
            }`}
            title="Klaim semua hadiah misi yang sudah selesai sekaligus"
          >
            <CheckCheck size={15} />
            Claim All{totalClaimable > 0 ? ` (${totalClaimable}x)` : ''}
          </button>
        </div>

        <div className="mt-3 max-h-[54vh] overflow-y-auto rpg-scroll space-y-2.5 pr-1">
          {BOUNTIES.map((bounty) => {
            const current = state.bountyKills[bounty.targetKind] ?? 0;
            const claimableTimes = Math.floor(current / bounty.targetCount);
            const progress = Math.min(bounty.targetCount, current);
            const pct = Math.min(100, (progress / bounty.targetCount) * 100);
            const canClaim = claimableTimes >= 1;

            return (
              <div
                key={bounty.id}
                className={`rpg-slot rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  canClaim
                    ? 'border-emerald-400/75 shadow-[0_0_16px_rgba(52,211,153,0.16)]'
                    : ''
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#ffe5a3]">{bounty.title}</span>
                      {claimableTimes > 1 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-bold font-mono-rpg">
                          Siap x{claimableTimes}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono-rpg font-bold text-amber-300">
                      {current} / {bounty.targetCount}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbb597] mt-0.5">{bounty.description}</p>

                  <div className="h-2 w-full rounded-full bg-black/70 border border-white/10 overflow-hidden my-2 p-[1px]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        canClaim
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                          : 'bg-gradient-to-r from-amber-600 to-yellow-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-200 border border-sky-400/35 font-bold font-mono-rpg">
                      +{bounty.xpReward} XP
                    </span>
                    {bounty.rewards.map((rew) => (
                      <span
                        key={rew.itemId}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-black/45 border border-white/15 text-[#f5ecd7]"
                      >
                        <ItemIcon itemId={rew.itemId} size={14} />
                        {ITEMS[rew.itemId]?.name ?? rew.itemId}
                        <span className="font-mono-rpg font-bold text-amber-200">x{rew.qty}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canClaim}
                  onClick={() => state.bridge?.claimBounty(bounty.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 ${
                    canClaim
                      ? 'rpg-btn-emerald cursor-pointer'
                      : 'bg-white/10 border border-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  Klaim Hadiah
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

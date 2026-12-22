import React from 'react';
import { AlertTriangle, Crown, Info, Sparkles } from 'lucide-react';
import { useGameStore } from '../state/gameStore';

const TONE_STYLES = {
  loot: {
    cls: 'border-[#5eb86c]/75 bg-[#16291b]/95 text-[#c7fad0]',
    icon: <Sparkles size={13} className="text-emerald-300 shrink-0" />,
  },
  info: {
    cls: 'border-[#cfa063]/75 bg-[#2a1d16]/95 text-[#f7e7cc]',
    icon: <Info size={13} className="text-amber-300 shrink-0" />,
  },
  warn: {
    cls: 'border-[#e05d5d]/80 bg-[#331717]/95 text-[#ffc4c4]',
    icon: <AlertTriangle size={13} className="text-rose-300 shrink-0" />,
  },
  level: {
    cls: 'border-[#f5c542] bg-[#362811]/95 text-[#ffe899] font-semibold shadow-[0_0_16px_rgba(245,197,66,0.25)]',
    icon: <Crown size={13} className="text-amber-300 shrink-0" />,
  },
} as const;

export const ToastFeed: React.FC = () => {
  const toasts = useGameStore((s) => s.toasts);
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed left-4 bottom-28 z-30 flex flex-col gap-1.5 max-w-xs">
      {toasts.map((t) => {
        const tone = TONE_STYLES[t.tone];
        return (
          <div
            key={t.id}
            className={`px-3 py-1.5 rounded-lg border text-xs shadow-lg backdrop-blur-xs flex items-center gap-2 transition-all ${tone.cls}`}
          >
            {tone.icon}
            <span>{t.text}</span>
          </div>
        );
      })}
    </div>
  );
};

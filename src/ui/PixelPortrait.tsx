import React from 'react';

interface PixelPortraitProps {
  kind: 'player' | 'rowan';
  mode?: 'head' | 'full';
  scale?: 2 | 3;
  className?: string;
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  kind,
  mode = 'head',
  scale = 2,
  className = '',
}) => {
  const isPlayer = kind === 'player';
  const src = isPlayer
    ? '/assets/characters/player/player_unarmed.png'
    : '/assets/characters/npc/elder_rowan.png';

  const sheetCols = isPlayer ? 9 : 2;
  const sheetRows = isPlayer ? 4 : 1;

  const spriteW = 32 * scale;
  const spriteH = 48 * scale;
  const bgW = spriteW * sheetCols;
  const bgH = spriteH * sheetRows;

  const boxW = mode === 'head' ? Math.round(24 * scale) : spriteW;
  const boxH = mode === 'head' ? Math.round(24 * scale) : spriteH;
  const offsetX = mode === 'head' ? -Math.round(4 * scale) : 0;
  const offsetY = mode === 'head' ? -Math.round(4 * scale) : 0;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg rpg-slot border-[#9f7040] flex items-center justify-center ${className}`}
      style={{
        width: `${boxW}px`,
        height: `${boxH}px`,
        backgroundImage:
          'radial-gradient(circle at 50% 35%, rgba(246, 194, 91, 0.16), rgba(16, 11, 9, 0.92))',
      }}
    >
      <div
        className="pixel-sprite w-full h-full"
        style={{
          backgroundImage: `url("${src}")`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: `${bgW}px ${bgH}px`,
          backgroundPosition: `${offsetX}px ${offsetY}px`,
        }}
      />
    </div>
  );
};

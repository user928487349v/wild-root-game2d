import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';
import { MAP_HEIGHT, MAP_WIDTH, TILE, generateWorldMap } from '../game/data/worldMap';
import { useGameStore } from '../state/gameStore';

const TILE_COLORS: Record<number, string> = {
  [TILE.GRASS_1]: '#80b808',
  [TILE.GRASS_FLOWER]: '#94c814',
  [TILE.GRASS_CLOVER]: '#88bc0c',
  [TILE.GRASS_DARK_TUFT]: '#64a812',
  [TILE.DIRT_PATH]: '#e89848',
  [TILE.DIRT_PEBBLE]: '#d9853b',
  [TILE.HOMESTEAD_WOOD]: '#b0723e',
  [TILE.MOSS_GRASS_1]: '#389020',
  [TILE.MOSS_GRASS_2]: '#48a42c',
  [TILE.CRAG_STONE]: '#848794',
  [TILE.CRAG_RUINS]: '#948798',
  [TILE.WATER_1]: '#0088d8',
  [TILE.WATER_2]: '#0078cc',
  [TILE.WATER_FOAM_N]: '#3bb8ff',
  [TILE.WATER_FOAM_S]: '#3bb8ff',
  [TILE.WATER_FOAM_W]: '#3bb8ff',
  [TILE.WATER_FOAM_E]: '#3bb8ff',
  [TILE.WATER_FOAM_NW]: '#3bb8ff',
  [TILE.WATER_FOAM_NE]: '#3bb8ff',
  [TILE.WATER_FOAM_SW]: '#3bb8ff',
  [TILE.WATER_FOAM_SE]: '#3bb8ff',
  [TILE.SAND_1]: '#f8c868',
  [TILE.SAND_DECOR]: '#f8d478',
  [TILE.SOIL_DRY]: '#9e5c34',
  [TILE.SOIL_WET]: '#5c321a',
  [TILE.CLIFF_WALL]: '#804542',
  [TILE.CLIFF_CORNER_L]: '#804542',
  [TILE.CLIFF_CORNER_R]: '#804542',
  [TILE.BRIDGE]: '#b87842',
  [TILE.BRIDGE_V]: '#b87842',
  [TILE.BRIDGE_H]: '#b87842',
  [TILE.CAMP_PLAZA]: '#9e9399',
};

function getMinimapTileColor(tileId: number): string {
  if (tileId >= TILE.PATH_MEADOW_BASE) {
    return '#e89848';
  }
  return TILE_COLORS[tileId] ?? '#80b808';
}

const MONSTER_DOT_COLORS = {
  slime: '#6bf282',
  boar: '#f59e0b',
  golem: '#38bdf8',
  titan: '#ff2e63',
} as const;

export const Minimap: React.FC = () => {
  const playerTileX = useGameStore((s) => s.playerTileX);
  const playerTileY = useGameStore((s) => s.playerTileY);
  const monsterDots = useGameStore((s) => s.monsterDots);
  const showMinimap = useGameStore((s) => s.showMinimap);
  const toggleMinimap = useGameStore((s) => s.toggleMinimap);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const baseMapCanvas = useMemo(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = MAP_WIDTH;
    offscreen.height = MAP_HEIGHT;
    const ctx = offscreen.getContext('2d');
    if (ctx) {
      const world = generateWorldMap();
      for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
          ctx.fillStyle = getMinimapTileColor(world.ground[y][x]);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.strokeStyle = 'rgba(255, 226, 138, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(40.5, 47.5, 20, 18);
    }
    return offscreen;
  }, []);

  useEffect(() => {
    if (!showMinimap) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sx = w / MAP_WIDTH;
    const sy = h / MAP_HEIGHT;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(baseMapCanvas, 0, 0, w, h);

    ctx.fillStyle = '#ff7b29';
    ctx.fillRect(Math.round(50 * sx) - 2, Math.round(54 * sy) - 2, 4, 4);

    for (const m of monsterDots) {
      ctx.fillStyle = MONSTER_DOT_COLORS[m.kind];
      if (m.kind === 'titan') {
        const bx = Math.round(m.tx * sx);
        const by = Math.round(m.ty * sy);
        ctx.fillStyle = '#140f0c';
        ctx.fillRect(bx - 3, by - 3, 7, 7);
        ctx.fillStyle = MONSTER_DOT_COLORS.titan;
        ctx.fillRect(bx - 2, by - 2, 5, 5);
      } else {
        ctx.fillRect(Math.round(m.tx * sx) - 1, Math.round(m.ty * sy) - 1, 3, 3);
      }
    }

    const px = Math.round(playerTileX * sx);
    const py = Math.round(playerTileY * sy);
    ctx.fillStyle = '#140f0c';
    ctx.fillRect(px - 3, py - 3, 7, 7);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(px - 2, py - 2, 5, 5);
  }, [baseMapCanvas, monsterDots, playerTileX, playerTileY, showMinimap]);

  return (
    <div className="pointer-events-auto rpg-panel rounded-xl p-2 w-44">
      <button
        type="button"
        onClick={toggleMinimap}
        className="w-full flex items-center justify-between text-[11px] font-semibold text-[#ffe29a] hover:text-amber-100 cursor-pointer"
        title="Buka/Tutup Peta [M]"
      >
        <span className="flex items-center gap-1">
          <MapIcon size={12} className="text-amber-300" /> Peta [M]
        </span>
        <span className="flex items-center gap-1 font-mono-rpg text-[10px] text-[#cbb697]">
          ({playerTileX},{playerTileY})
          {showMinimap ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </span>
      </button>

      {showMinimap && (
        <div className="mt-1.5">
          <div className="relative rounded-lg border-2 border-[#7d5434] overflow-hidden bg-black/55 shadow-inner">
            <canvas ref={canvasRef} width={156} height={156} className="w-full h-auto block pixel-sprite" />
            <span className="absolute top-0.5 left-1/2 -translate-x-1/2 px-1 rounded bg-black/45 text-[9px] font-bold text-amber-100">
              U
            </span>
            <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 px-1 rounded bg-black/45 text-[9px] font-bold text-amber-100">
              S
            </span>
            <span className="absolute left-1 top-1/2 -translate-y-1/2 px-1 rounded bg-black/45 text-[9px] font-bold text-amber-100">
              B
            </span>
            <span className="absolute right-1 top-1/2 -translate-y-1/2 px-1 rounded bg-black/45 text-[9px] font-bold text-amber-100">
              T
            </span>
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] text-[#d5c1a3] px-0.5">
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-xs bg-[#fff5b8] border border-black" /> Kamu
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-xs bg-[#ff7b29]" /> Camp
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-xs bg-[#6bf282]" /> Monster
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-xs bg-[#ff2e63]" /> Boss
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

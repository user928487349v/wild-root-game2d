import React from 'react';
import { ITEMS } from '../game/data/items';

interface ItemIconProps {
  itemId: string;
  size?: number;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, size = 28 }) => {
  const item = ITEMS[itemId];
  if (!item) return null;

  return (
    <img
      src={item.iconPath}
      alt={item.name}
      width={size}
      height={size}
      className="pixel-sprite shrink-0 pointer-events-none select-none"
      style={{ width: `${size}px`, height: `${size}px` }}
      title={item.name}
      draggable={false}
    />
  );
};

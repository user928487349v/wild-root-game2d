import Phaser from 'phaser';
import { TILE, TILE_SIZE } from '../data/worldMap';
import { soundManager } from '../audio/SoundManager';
import { useGameStore } from '../../state/gameStore';

export type CropId = 'red_herb' | 'sun_berry';

const CROP_GROW_SEC: Record<CropId, number> = {
  red_herb: 18,
  sun_berry: 24,
};

export class FarmPlot {
  public readonly id: string;
  public readonly tileX: number;
  public readonly tileY: number;
  public cropId: CropId | null = null;
  public progress = 0; // 0..1
  public watered = false;

  private sprite: Phaser.GameObjects.Sprite;
  private readyBadge: Phaser.GameObjects.Image;
  private groundLayer: Phaser.Tilemaps.TilemapLayer;

  constructor(
    scene: Phaser.Scene,
    groundLayer: Phaser.Tilemaps.TilemapLayer,
    id: string,
    tileX: number,
    tileY: number,
  ) {
    this.id = id;
    this.tileX = tileX;
    this.tileY = tileY;
    this.groundLayer = groundLayer;

    const wx = tileX * TILE_SIZE + TILE_SIZE / 2;
    const wy = tileY * TILE_SIZE + TILE_SIZE / 2;
    this.sprite = scene.add.sprite(wx, wy - 2, 'props', 9);
    this.sprite.setDepth(wy + 1);
    this.sprite.setVisible(false);

    this.readyBadge = scene.add
      .image(wx + 6, wy - 14, 'pixel_spark')
      .setTint(0xffeaa7)
      .setScale(1.6)
      .setDepth(wy + 6)
      .setVisible(false);
    scene.tweens.add({
      targets: this.readyBadge,
      y: wy - 18,
      scale: 2.1,
      alpha: 0.45,
      yoyo: true,
      repeat: -1,
      duration: 620,
      ease: 'Sine.easeInOut',
    });
  }

  public get worldX(): number {
    return this.tileX * TILE_SIZE + TILE_SIZE / 2;
  }

  public get worldY(): number {
    return this.tileY * TILE_SIZE + TILE_SIZE / 2;
  }

  public get isReady(): boolean {
    return this.cropId !== null && this.progress >= 1;
  }

  public getHintText(): string {
    if (!this.cropId) {
      return 'F: Tanam Bibit (Herb/Berry Seed)';
    }
    if (this.isReady) {
      return `F: Panen ${this.cropId === 'red_herb' ? 'Red Herb' : 'Sun Berry'}`;
    }
    const pct = Math.floor(this.progress * 100);
    if (!this.watered) {
      return `F: Siram Tanaman (${pct}%)`;
    }
    return `Tumbuh cepat (${pct}%)`;
  }

  public interact(): void {
    const store = useGameStore.getState();

    // 1. Harvest if ready
    if (this.isReady && this.cropId) {
      const harvestId = this.cropId;
      store.addItem(harvestId, 2);
      const seedBack = harvestId === 'red_herb' ? 'herb_seed' : 'berry_seed';
      const gotSeed = Math.random() < 0.55;
      if (gotSeed) {
        store.addItem(seedBack, 1);
      }
      store.pushToast(
        gotSeed
          ? `Panen +2 ${harvestId === 'red_herb' ? 'Red Herb' : 'Sun Berry'} & +1 Seed!`
          : `Panen +2 ${harvestId === 'red_herb' ? 'Red Herb' : 'Sun Berry'}!`,
        'loot',
      );
      soundManager.playHarvest();
      this.cropId = null;
      this.progress = 0;
      this.watered = false;
      this.syncVisual();
      return;
    }

    // 2. Plant if empty
    if (!this.cropId) {
      const hotbarItem = store.hotbar[store.selectedHotbarIndex - 1];
      let seedToUse: 'herb_seed' | 'berry_seed' | null = null;
      if (hotbarItem === 'herb_seed' && (store.inventory.herb_seed ?? 0) > 0) {
        seedToUse = 'herb_seed';
      } else if (hotbarItem === 'berry_seed' && (store.inventory.berry_seed ?? 0) > 0) {
        seedToUse = 'berry_seed';
      } else if ((store.inventory.herb_seed ?? 0) > 0) {
        seedToUse = 'herb_seed';
      } else if ((store.inventory.berry_seed ?? 0) > 0) {
        seedToUse = 'berry_seed';
      }

      if (!seedToUse) {
        store.pushToast('Tidak punya bibit! Cari dari Slime/Boar atau craft di menu [C].', 'warn');
        return;
      }

      store.removeItem(seedToUse, 1);
      this.cropId = seedToUse === 'herb_seed' ? 'red_herb' : 'sun_berry';
      this.progress = 0;
      this.watered = false;
      soundManager.playPlant();
      store.pushToast(`Menanam ${this.cropId === 'red_herb' ? 'Red Herb' : 'Sun Berry'}. Tekan F lagi untuk siram!`, 'info');
      this.syncVisual();
      return;
    }

    // 3. Water if unwatered
    if (!this.watered) {
      this.watered = true;
      soundManager.playWater();
      store.pushToast('Tanaman disiram (tumbuh 2x lebih cepat!)', 'info');
      this.syncVisual();
    }
  }

  public updateGrowth(dtSec: number): void {
    if (!this.cropId || this.progress >= 1) return;
    const growTime = CROP_GROW_SEC[this.cropId];
    const speedMult = this.watered ? 2.0 : 1.0;
    const prevStage = this.getStage();
    this.progress = Math.min(1, this.progress + (dtSec * speedMult) / growTime);
    if (this.getStage() !== prevStage) {
      this.syncVisual();
    }
  }

  public loadState(cropId: CropId | null, progress: number, watered: boolean): void {
    this.cropId = cropId;
    this.progress = progress;
    this.watered = watered;
    this.syncVisual();
  }

  private getStage(): number {
    if (!this.cropId) return 0;
    if (this.progress >= 1) return 3;
    if (this.progress >= 0.45) return 2;
    return 1;
  }

  public syncVisual(): void {
    this.groundLayer.putTileAt(this.watered ? TILE.SOIL_WET : TILE.SOIL_DRY, this.tileX, this.tileY);

    if (!this.cropId) {
      this.sprite.setVisible(false);
      this.readyBadge.setVisible(false);
      return;
    }

    this.sprite.setVisible(true);
    this.readyBadge.setVisible(this.isReady);
    const stage = this.getStage();
    if (stage === 1) {
      this.sprite.setFrame(9); // seeds
    } else if (stage === 2) {
      this.sprite.setFrame(10); // young sprout
    } else {
      this.sprite.setFrame(this.cropId === 'red_herb' ? 11 : 12);
    }
  }
}

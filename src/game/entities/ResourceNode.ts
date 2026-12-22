import Phaser from 'phaser';
import type { ResourceKind } from '../data/worldMap';
import { soundManager } from '../audio/SoundManager';

interface ResourceConfig {
  texture: 'trees' | 'props';
  frame: number;
  maxHp: number;
  respawnSec: number;
  dropItemId: string;
  dropMin: number;
  dropMax: number;
  bonusSeedId?: string;
  originY: number;
  bodyW: number;
  bodyH: number;
  offsetX: number;
  offsetY: number;
}

const RESOURCE_CONFIGS: Record<ResourceKind, ResourceConfig> = {
  oak_tree: {
    texture: 'trees',
    frame: 0,
    maxHp: 3,
    respawnSec: 40,
    dropItemId: 'wood',
    dropMin: 2,
    dropMax: 3,
    originY: 0.9,
    bodyW: 16,
    bodyH: 12,
    offsetX: 24,
    offsetY: 76,
  },
  pine_tree: {
    texture: 'trees',
    frame: 1,
    maxHp: 4,
    respawnSec: 45,
    dropItemId: 'wood',
    dropMin: 2,
    dropMax: 4,
    originY: 0.9,
    bodyW: 16,
    bodyH: 12,
    offsetX: 24,
    offsetY: 76,
  },
  birch_tree: {
    texture: 'trees',
    frame: 2,
    maxHp: 3,
    respawnSec: 40,
    dropItemId: 'wood',
    dropMin: 2,
    dropMax: 3,
    originY: 0.9,
    bodyW: 14,
    bodyH: 12,
    offsetX: 25,
    offsetY: 76,
  },
  boulder: {
    texture: 'props',
    frame: 0,
    maxHp: 3,
    respawnSec: 38,
    dropItemId: 'stone',
    dropMin: 2,
    dropMax: 3,
    originY: 0.82,
    bodyW: 20,
    bodyH: 12,
    offsetX: 6,
    offsetY: 16,
  },
  iron_vein: {
    texture: 'props',
    frame: 1,
    maxHp: 4,
    respawnSec: 50,
    dropItemId: 'iron_shard',
    dropMin: 1,
    dropMax: 3,
    originY: 0.82,
    bodyW: 20,
    bodyH: 12,
    offsetX: 6,
    offsetY: 16,
  },
  herb_bush: {
    texture: 'props',
    frame: 2,
    maxHp: 1,
    respawnSec: 28,
    dropItemId: 'red_herb',
    dropMin: 1,
    dropMax: 2,
    bonusSeedId: 'herb_seed',
    originY: 0.82,
    bodyW: 18,
    bodyH: 12,
    offsetX: 7,
    offsetY: 16,
  },
};

export class ResourceNode extends Phaser.Physics.Arcade.Sprite {
  public readonly resourceId: string;
  public readonly kind: ResourceKind;
  private cfg: ResourceConfig;
  private hp: number;
  private shadow: Phaser.GameObjects.Image;
  public depleted = false;
  private respawnTimer = 0;

  constructor(scene: Phaser.Scene, id: string, kind: ResourceKind, x: number, y: number) {
    const cfg = RESOURCE_CONFIGS[kind];
    super(scene, x, y, cfg.texture, cfg.frame);
    this.resourceId = id;
    this.kind = kind;
    this.cfg = cfg;
    this.hp = cfg.maxHp;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.setOrigin(0.5, cfg.originY);
    this.setDepth(y);

    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(cfg.bodyW, cfg.bodyH);
    body.setOffset(cfg.offsetX, cfg.offsetY);

    const isTree = cfg.texture === 'trees';
    this.shadow = scene.add
      .image(x, y + 2, 'entity_shadow')
      .setScale(isTree ? 1.35 : 0.85, isTree ? 1.05 : 0.75)
      .setDepth(y - 2);
  }

  public hit(
    damageScale: number,
    onDrop: (x: number, y: number, itemId: string, qty: number) => void,
  ): void {
    if (this.depleted) return;

    this.hp -= Math.max(1, damageScale);
    soundManager.playHit();

    this.setTint(0xffe0b2);
    this.scene.time.delayedCall(90, () => {
      if (this.active) this.clearTint();
    });

    const baseX = this.x;
    this.scene.tweens.add({
      targets: this,
      x: baseX + 3,
      yoyo: true,
      duration: 45,
      repeat: 1,
      onComplete: () => {
        if (this.active) this.x = baseX;
      },
    });

    const chipColors: Record<ResourceKind, [number, number]> = {
      oak_tree: [0x8ccf3a, 0xb0723e],
      birch_tree: [0x8ccf3a, 0xb0723e],
      pine_tree: [0x3b8c47, 0x8c5832],
      boulder: [0xb2bec3, 0x7f8c8d],
      iron_vein: [0x7ce8ff, 0x95a5a6],
      herb_bush: [0xeb4d4b, 0x6ab04c],
    };
    const [cA, cB] = chipColors[this.kind] ?? [0xffeaa7, 0xb0723e];
    for (let i = 0; i < 6; i++) {
      const ang = Phaser.Math.FloatBetween(-Math.PI, 0);
      const dist = Phaser.Math.Between(10, 22);
      const chip = this.scene.add
        .image(this.x, this.y - 10, 'pixel_spark')
        .setTint(i % 2 === 0 ? cA : cB)
        .setDepth(this.depth + 8);
      this.scene.tweens.add({
        targets: chip,
        x: this.x + Math.cos(ang) * dist,
        y: this.y - 4 + Math.sin(ang) * dist + 10,
        alpha: 0,
        scale: 0.4,
        duration: 260,
        ease: 'Quad.easeOut',
        onComplete: () => chip.destroy(),
      });
    }

    if (this.hp <= 0) {
      this.deplete(onDrop);
    }
  }

  private deplete(onDrop: (x: number, y: number, itemId: string, qty: number) => void): void {
    this.depleted = true;
    this.respawnTimer = this.cfg.respawnSec;
    this.setVisible(false);
    this.shadow?.setVisible(false);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.enable = false;

    const qty = Phaser.Math.Between(this.cfg.dropMin, this.cfg.dropMax);
    onDrop(this.x, this.y - 6, this.cfg.dropItemId, qty);

    if (this.cfg.bonusSeedId && Math.random() < 0.45) {
      onDrop(this.x, this.y - 6, this.cfg.bonusSeedId, 1);
    }
    if (this.kind === 'iron_vein' && Math.random() < 0.65) {
      onDrop(this.x, this.y - 6, 'stone', 1);
    }
  }

  public updateRespawn(dtSec: number, playerX: number, playerY: number): void {
    if (!this.depleted) return;
    this.respawnTimer -= dtSec;
    if (this.respawnTimer <= 0) {
      if (Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY) < 48) {
        this.respawnTimer = 2;
        return;
      }
      this.depleted = false;
      this.hp = this.cfg.maxHp;
      this.setVisible(true);
      this.shadow?.setVisible(true);
      this.setScale(0.2);
      this.scene.tweens.add({
        targets: this,
        scale: 1,
        duration: 280,
        ease: 'Back.easeOut',
      });
      const body = this.body as Phaser.Physics.Arcade.StaticBody;
      body.enable = true;
    }
  }

  public override destroy(fromScene?: boolean): void {
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}

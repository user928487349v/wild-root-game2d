import Phaser from 'phaser';
import { ITEMS } from '../data/items';
import { soundManager } from '../audio/SoundManager';
import { useGameStore } from '../../state/gameStore';

export class LootDrop extends Phaser.Physics.Arcade.Sprite {
  public readonly itemId: string;
  public readonly qty: number;
  private spawnTime: number;
  private collected = false;
  private groundX: number;
  private groundY: number;
  private shadow: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number, itemId: string, qty = 1) {
    super(scene, x, y, `item_${itemId}`);
    this.itemId = itemId;
    this.qty = qty;
    this.spawnTime = scene.time.now;
    this.groundX = x;
    this.groundY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setScale(0.68);
    this.setDepth(y - 1);

    this.shadow = scene.add
      .image(x, y + 5, 'entity_shadow')
      .setScale(0.52, 0.45)
      .setDepth(y - 3);

    this.glow = scene.add
      .image(x, y, 'light_glow')
      .setScale(0.28)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xffe28a)
      .setDepth(y - 2);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(20, 20);
    body.setAllowGravity(false);

    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const dist = Phaser.Math.FloatBetween(16, 34);
    const targetX = x + Math.cos(angle) * dist;
    const targetY = y + Math.sin(angle) * dist;

    scene.tweens.add({
      targets: this,
      groundX: targetX,
      groundY: targetY,
      duration: 240,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        this.x = this.groundX;
        this.y = this.groundY;
      },
    });

    scene.tweens.add({
      targets: this,
      scaleX: 0.78,
      scaleY: 0.78,
      yoyo: true,
      repeat: -1,
      duration: 600,
      ease: 'Sine.easeInOut',
    });
  }

  public updateMagnet(playerX: number, playerY: number, dtSec: number): boolean {
    if (this.collected || !this.active) return false;
    const now = this.scene.time.now;
    const age = now - this.spawnTime;

    if (age < 260) {
      this.shadow?.setPosition(this.groundX, this.groundY + 5).setDepth(this.groundY - 3);
      this.glow?.setPosition(this.groundX, this.groundY).setDepth(this.groundY - 2);
      return false;
    }

    const dx = playerX - this.groundX;
    const dy = playerY - this.groundY;
    const dist = Math.hypot(dx, dy);

    if (dist < 22) {
      this.collect();
      return true;
    }

    if (dist < 84) {
      const speed = 260;
      this.groundX += (dx / dist) * speed * dtSec;
      this.groundY += (dy / dist) * speed * dtSec;
    }

    const hoverY = Math.sin(age * 0.006) * 3 - 3;
    this.x = this.groundX;
    this.y = this.groundY + hoverY;
    this.setDepth(this.groundY - 1);
    this.shadow?.setPosition(this.groundX, this.groundY + 5).setDepth(this.groundY - 3);
    this.glow?.setPosition(this.groundX, this.y).setDepth(this.groundY - 2);
    return false;
  }

  private collect(): void {
    if (this.collected) return;
    this.collected = true;
    const store = useGameStore.getState();
    store.addItem(this.itemId, this.qty);
    const name = ITEMS[this.itemId]?.name ?? this.itemId;
    store.pushToast(`+${this.qty} ${name}`, 'loot');
    soundManager.playPickup();
    this.destroy();
  }

  public override destroy(fromScene?: boolean): void {
    this.shadow?.destroy();
    this.glow?.destroy();
    super.destroy(fromScene);
  }
}

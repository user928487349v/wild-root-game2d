import Phaser from 'phaser';
import { MONSTERS, type MonsterDef, type MonsterKind } from '../data/monsters';
import { soundManager } from '../audio/SoundManager';
import { TILE_SIZE, isSafeZoneTile } from '../data/worldMap';
import { useGameStore } from '../../state/gameStore';

type AIState = 'idle' | 'chase' | 'telegraph' | 'cooldown';

export class Monster extends Phaser.Physics.Arcade.Sprite {
  public readonly kind: MonsterKind;
  public readonly def: MonsterDef;
  public readonly zoneId: string;
  public readonly homeX: number;
  public readonly homeY: number;

  public hp: number;
  private aiState: AIState = 'idle';
  private stateUntil = 0;
  private wanderAngle = 0;
  private wanderNextChange = 0;
  private hitFlashUntil = 0;
  private shadow: Phaser.GameObjects.Image;
  private hpBar: Phaser.GameObjects.Graphics;
  private alertText: Phaser.GameObjects.Text;
  private bossAura: Phaser.GameObjects.Arc | null = null;
  private slamIndicator: Phaser.GameObjects.Arc | null = null;

  constructor(scene: Phaser.Scene, zoneId: string, kind: MonsterKind, x: number, y: number) {
    const def = MONSTERS[kind];
    super(scene, x, y, def.textureKey, 0);
    this.kind = kind;
    this.def = def;
    this.zoneId = zoneId;
    this.homeX = x;
    this.homeY = y;
    this.hp = def.maxHp;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.84);
    this.setCollideWorldBounds(true);

    if (def.scale) {
      this.setScale(def.scale);
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(def.bodyW, def.bodyH);
    body.setOffset(def.offsetX, def.offsetY);

    const shadowScaleByKind: Record<MonsterKind, number> = {
      slime: 0.78,
      boar: 1.08,
      golem: 1.18,
      titan: 1.85,
    };
    const shScale = shadowScaleByKind[kind] ?? 0.85;
    this.shadow = scene.add
      .image(x, y + 2, 'entity_shadow')
      .setScale(shScale, shScale * 0.82)
      .setDepth(y - 3);

    if (def.isBoss) {
      this.bossAura = scene.add
        .circle(x, y - 4, 28, 0xff4757, 0.22)
        .setStrokeStyle(1.5, 0xff9f43, 0.75)
        .setDepth(y - 5);
      this.slamIndicator = scene.add
        .circle(x, y - 4, def.slamRadius ?? 88, 0xff4757, 0.16)
        .setStrokeStyle(2, 0xff5252, 0.85)
        .setDepth(y - 4)
        .setVisible(false);
    }

    this.hpBar = scene.add.graphics().setDepth(9000).setVisible(false);
    this.alertText = scene.add
      .text(x, y - 34, def.isBoss ? 'BOSS!' : '!', {
        fontFamily: 'monospace',
        fontSize: def.isBoss ? '12px' : '14px',
        fontStyle: 'bold',
        color: '#ff4757',
        stroke: '#1a0e0e',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(9500)
      .setVisible(false);

    this.anims.play(def.animKey, true);
  }

  public updateAI(
    playerX: number,
    playerY: number,
    onDealDamage: (damage: number, fromX: number, fromY: number) => void,
  ): void {
    if (!this.active) return;

    const now = this.scene.time.now;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const playerTileX = Math.floor(playerX / TILE_SIZE);
    const playerTileY = Math.floor(playerY / TILE_SIZE);
    const playerInSafeCamp = isSafeZoneTile(playerTileX, playerTileY);

    const distToPlayer = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);
    const distFromHome = Phaser.Math.Distance.Between(this.x, this.y, this.homeX, this.homeY);

    if (now < this.hitFlashUntil) {
      this.syncOverlay();
      return;
    }

    if (this.aiState === 'telegraph') {
      body.setVelocity(0, 0);
      this.alertText.setVisible(true);
      this.anims.stop();
      this.setFrame(this.def.telegraphFrame);

      if (this.slamIndicator) {
        this.slamIndicator.setPosition(this.x, this.y - 4).setVisible(true);
      }

      if (now >= this.stateUntil) {
        this.alertText.setVisible(false);
        this.slamIndicator?.setVisible(false);
        this.aiState = 'cooldown';
        this.stateUntil = now + this.def.attackCooldownMs;

        if (this.def.isBoss) {
          this.triggerBossSlam(distToPlayer, playerInSafeCamp, onDealDamage);
        } else {
          const dx = playerX - this.x;
          const dy = playerY - this.y;
          const len = Math.hypot(dx, dy) || 1;
          body.setVelocity((dx / len) * (this.def.speed * 1.9), (dy / len) * (this.def.speed * 1.9));
          if (distToPlayer <= this.def.attackRange + 14 && !playerInSafeCamp) {
            onDealDamage(this.def.damage, this.x, this.y);
          }
        }
      }
      this.syncOverlay();
      return;
    }

    this.alertText.setVisible(false);
    this.slamIndicator?.setVisible(false);

    if (this.aiState === 'cooldown') {
      if (now >= this.stateUntil) {
        this.aiState = 'chase';
      } else {
        body.setVelocity(body.velocity.x * 0.9, body.velocity.y * 0.9);
        this.syncOverlay();
        return;
      }
    }

    if (!playerInSafeCamp && distToPlayer <= this.def.aggroRadius && distFromHome < 480) {
      this.aiState = 'chase';
      if (distToPlayer <= this.def.attackRange) {
        this.aiState = 'telegraph';
        this.stateUntil = now + this.def.telegraphMs;
        body.setVelocity(0, 0);
      } else {
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const len = Math.hypot(dx, dy) || 1;
        body.setVelocity((dx / len) * this.def.speed, (dy / len) * this.def.speed);
        this.setFlipX(dx < 0 && this.kind === 'boar');
        this.anims.play(this.def.animKey, true);
      }
    } else {
      this.aiState = 'idle';
      if (distFromHome > (this.def.isBoss ? 68 : 130)) {
        const dx = this.homeX - this.x;
        const dy = this.homeY - this.y;
        const len = Math.hypot(dx, dy) || 1;
        body.setVelocity((dx / len) * (this.def.speed * 0.65), (dy / len) * (this.def.speed * 0.65));
        this.setFlipX(dx < 0 && this.kind === 'boar');
      } else if (now >= this.wanderNextChange) {
        this.wanderNextChange = now + Phaser.Math.Between(1400, 3200);
        if (Math.random() < 0.45) {
          body.setVelocity(0, 0);
        } else {
          this.wanderAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
          const vx = Math.cos(this.wanderAngle) * (this.def.speed * 0.4);
          const vy = Math.sin(this.wanderAngle) * (this.def.speed * 0.4);
          body.setVelocity(vx, vy);
          this.setFlipX(vx < 0 && this.kind === 'boar');
        }
      }
      this.anims.play(this.def.animKey, true);
    }

    this.syncOverlay();
  }

  private triggerBossSlam(
    distToPlayer: number,
    playerInSafeCamp: boolean,
    onDealDamage: (damage: number, fromX: number, fromY: number) => void,
  ): void {
    const slamRadius = this.def.slamRadius ?? 88;
    soundManager.playBossSlam();
    this.scene.cameras.main.shake(140, 0.004);

    const wave = this.scene.add
      .circle(this.x, this.y - 4, 20, 0xff5252, 0.25)
      .setStrokeStyle(3, 0xff9f43, 0.95)
      .setDepth(this.y - 1);
    this.scene.tweens.add({
      targets: wave,
      radius: slamRadius,
      alpha: 0,
      duration: 300,
      ease: 'Quad.easeOut',
      onComplete: () => wave.destroy(),
    });

    if (!playerInSafeCamp && distToPlayer <= slamRadius) {
      onDealDamage(this.def.damage, this.x, this.y);
    }
  }

  private syncOverlay(): void {
    this.setDepth(this.y);
    this.shadow?.setPosition(this.x, this.y + 2).setDepth(this.depth - 3).setVisible(this.visible);
    const alertY = this.def.isBoss ? 68 : this.kind === 'golem' ? 46 : 34;
    this.alertText.setPosition(this.x, this.y - alertY);

    if (this.bossAura) {
      this.bossAura.setPosition(this.x, this.y - 4).setDepth(this.y - 4);
    }

    if (!this.def.isBoss && this.hp < this.def.maxHp) {
      this.hpBar.setVisible(true);
      this.hpBar.clear();
      const w = this.kind === 'golem' ? 34 : 28;
      const h = 5;
      const bx = this.x - w / 2;
      const by = this.y - (this.kind === 'golem' ? 42 : 30);
      this.hpBar.fillStyle(0x120d0b, 0.95);
      this.hpBar.fillRect(bx - 1, by - 1, w + 2, h + 2);
      this.hpBar.fillStyle(0x2a1b18, 0.95);
      this.hpBar.fillRect(bx, by, w, h);
      const ratio = Math.max(0, this.hp / this.def.maxHp);
      const fillW = Math.max(1, Math.round(w * ratio));
      this.hpBar.fillStyle(ratio < 0.35 ? 0xf59e0b : 0xef4444, 1);
      this.hpBar.fillRect(bx, by, fillW, h);
      this.hpBar.fillStyle(0xffb4b4, 0.45);
      this.hpBar.fillRect(bx, by, fillW, 1);
    }
  }

  public takeHit(
    damage: number,
    knockDirX: number,
    knockDirY: number,
    onDied: (monster: Monster) => void,
  ): void {
    if (!this.active || this.hp <= 0) return;

    this.hp -= damage;
    soundManager.playHit();
    this.hitFlashUntil = this.scene.time.now + 130;

    const txt = this.scene.add
      .text(this.x, this.y - (this.def.isBoss ? 52 : 28), `${damage}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffeaa7',
        stroke: '#1e1312',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setScale(1.25)
      .setDepth(9999);
    this.scene.tweens.add({
      targets: txt,
      y: txt.y - 22,
      scale: 1,
      alpha: 0,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => txt.destroy(),
    });

    for (let i = 0; i < 5; i++) {
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(12, 24);
      const spark = this.scene.add
        .image(this.x, this.y - 10, 'pixel_spark')
        .setTint(i % 2 === 0 ? 0xffeaa7 : 0xff6b6b)
        .setDepth(9500);
      this.scene.tweens.add({
        targets: spark,
        x: this.x + Math.cos(ang) * dist,
        y: this.y - 10 + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.35,
        duration: 220,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }

    this.setTint(0xffffff);
    this.scene.time.delayedCall(110, () => {
      if (this.active) this.clearTint();
    });

    const body = this.body as Phaser.Physics.Arcade.Body;
    const kbForce = this.def.isBoss ? 42 : this.kind === 'golem' ? 95 : 195;
    body.setVelocity(knockDirX * kbForce, knockDirY * kbForce);

    if (this.hp <= 0) {
      const store = useGameStore.getState();
      const nextBountyKills = {
        ...store.bountyKills,
        [this.kind]: (store.bountyKills[this.kind] ?? 0) + 1,
      };
      store.setStats({
        killsCount: store.killsCount + 1,
        bountyKills: nextBountyKills,
      });
      onDied(this);
      this.cleanupAndDestroy();
    } else {
      this.syncOverlay();
    }
  }

  public cleanupAndDestroy(): void {
    this.shadow?.destroy();
    this.hpBar.destroy();
    this.alertText.destroy();
    this.bossAura?.destroy();
    this.slamIndicator?.destroy();
    this.destroy();
  }
}

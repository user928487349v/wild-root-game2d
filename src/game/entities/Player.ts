import Phaser from 'phaser';
import { soundManager } from '../audio/SoundManager';
import { ITEMS } from '../data/items';
import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE } from '../data/worldMap';
import { useGameStore } from '../../state/gameStore';

export type Facing = 'down' | 'left' | 'right' | 'up';

export interface AttackHitbox {
  x: number;
  y: number;
  radius: number;
  damage: number;
  dirX: number;
  dirY: number;
}

interface HandPose {
  dx: number;
  dy: number;
  angleDeg: number;
  behind: boolean;
}

// 9 poses per direction row:
// 0=Idle, 1..4=Walk, 5..8=Attack (synchronized with player_unarmed.png 32x48)
const HAND_POSES: Record<Facing, HandPose[]> = {
  down: [
    { dx: 8, dy: -8, angleDeg: 135, behind: false },
    { dx: 8, dy: -9, angleDeg: 142, behind: false },
    { dx: 8, dy: -8, angleDeg: 135, behind: false },
    { dx: 8, dy: -7, angleDeg: 128, behind: false },
    { dx: 8, dy: -8, angleDeg: 135, behind: false },
    // Attack sweep: raised right -> slash down -> front -> follow-through
    { dx: 10, dy: -19, angleDeg: 25, behind: false },
    { dx: 9, dy: -5, angleDeg: 135, behind: false },
    { dx: 2, dy: -2, angleDeg: 195, behind: false },
    { dx: -5, dy: -4, angleDeg: 230, behind: false },
  ],
  left: [
    { dx: -3, dy: -8, angleDeg: -55, behind: false },
    { dx: -2, dy: -9, angleDeg: -48, behind: false },
    { dx: -3, dy: -8, angleDeg: -55, behind: false },
    { dx: -4, dy: -7, angleDeg: -62, behind: false },
    { dx: -3, dy: -8, angleDeg: -55, behind: false },
    // Attack sweep left
    { dx: 1, dy: -19, angleDeg: -20, behind: false },
    { dx: -11, dy: -12, angleDeg: -88, behind: false },
    { dx: -12, dy: -9, angleDeg: -118, behind: false },
    { dx: -5, dy: -6, angleDeg: -85, behind: false },
  ],
  right: [
    { dx: 3, dy: -8, angleDeg: 55, behind: false },
    { dx: 4, dy: -9, angleDeg: 62, behind: false },
    { dx: 3, dy: -8, angleDeg: 55, behind: false },
    { dx: 2, dy: -7, angleDeg: 48, behind: false },
    { dx: 3, dy: -8, angleDeg: 55, behind: false },
    // Attack sweep right
    { dx: -1, dy: -19, angleDeg: 20, behind: false },
    { dx: 11, dy: -12, angleDeg: 88, behind: false },
    { dx: 12, dy: -9, angleDeg: 118, behind: false },
    { dx: 5, dy: -6, angleDeg: 85, behind: false },
  ],
  up: [
    { dx: 8, dy: -10, angleDeg: 30, behind: true },
    { dx: 8, dy: -11, angleDeg: 35, behind: true },
    { dx: 8, dy: -10, angleDeg: 30, behind: true },
    { dx: 8, dy: -9, angleDeg: 25, behind: true },
    { dx: 8, dy: -10, angleDeg: 30, behind: true },
    // Attack sweep up
    { dx: 9, dy: -19, angleDeg: 35, behind: true },
    { dx: 6, dy: -22, angleDeg: -5, behind: true },
    { dx: -1, dy: -21, angleDeg: -48, behind: true },
    { dx: 6, dy: -12, angleDeg: 20, behind: true },
  ],
};

const ROW_BY_FACING: Record<Facing, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

export class Player extends Phaser.Physics.Arcade.Sprite {
  public facing: Facing = 'down';
  private weaponSprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image;
  private attackCooldownUntil = 0;
  private dashUntil = 0;
  private dashCooldownUntil = 0;
  private dashVec = new Phaser.Math.Vector2(0, 0);
  private invulnerableUntil = 0;
  private attackAnimUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.88);
    this.setCollideWorldBounds(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 10);
    body.setOffset(9, 34);

    // Ground Shadow
    this.shadow = scene.add.image(x, y + 2, 'entity_shadow');
    this.shadow.setScale(0.78, 0.72);
    this.shadow.setDepth(y - 2);

    // Modular Weapon Overlay (Option B: diagonal +45deg blade with bottom-left grip pivot)
    this.weaponSprite = scene.add.sprite(x, y, 'weapon_wooden_sword');
    this.weaponSprite.setOrigin(0.24, 0.76);
    this.weaponSprite.setScale(0.82);
    this.syncWeaponOverlay();
  }

  public syncWeaponOverlay(): void {
    const store = useGameStore.getState();
    const weaponDef = ITEMS[store.equippedWeaponId];
    const texKey = weaponDef?.weaponTextureKey ?? 'weapon_wooden_sword';
    if (this.weaponSprite.texture.key !== texKey) {
      this.weaponSprite.setTexture(texKey);
    }

    const frameIdx = Number(this.frame.name) || 0;
    const col = frameIdx % 9;
    const poseList = HAND_POSES[this.facing];
    const pose = poseList[col] ?? poseList[0];

    this.shadow?.setPosition(this.x, this.y + 2).setDepth(this.depth - 2).setVisible(this.visible);

    this.weaponSprite.setPosition(this.x + pose.dx, this.y + pose.dy);
    this.weaponSprite.setAngle(pose.angleDeg - 45);
    this.weaponSprite.setDepth(pose.behind ? this.depth - 1 : this.depth + 1);
    this.weaponSprite.setVisible(this.visible);
    this.weaponSprite.setTint(this.tintTopLeft);
  }

  public updateMovement(
    dtSec: number,
    moveX: number,
    moveY: number,
    wantDash: boolean,
    nearCampfire: boolean,
  ): void {
    const now = this.scene.time.now;
    const store = useGameStore.getState();

    // Regenerate stamina and decay buff
    if (now > this.dashUntil) {
      const regenRate = nearCampfire ? 34 : 13;
      const nextStamina = Math.min(store.maxStamina, store.stamina + regenRate * dtSec);
      const updates: Partial<typeof store> = { stamina: nextStamina };
      if (store.attackBuffRemainingSec > 0) {
        const rem = Math.max(0, store.attackBuffRemainingSec - dtSec);
        updates.attackBuffRemainingSec = rem;
        if (rem <= 0) {
          updates.attackBuff = 0;
          store.pushToast('Efek buff berakhir.', 'info');
        }
      }
      store.setStats(updates);
    }

    // Near campfire passive slow heal
    if (nearCampfire && store.hp < store.maxHp) {
      store.setStats({ hp: Math.min(store.maxHp, store.hp + 8 * dtSec) });
    }

    // Trigger Dash
    if (wantDash && now > this.dashCooldownUntil && store.stamina >= 18 && (moveX !== 0 || moveY !== 0)) {
      const len = Math.hypot(moveX, moveY) || 1;
      this.dashVec.set(moveX / len, moveY / len);
      this.dashUntil = now + 165;
      this.dashCooldownUntil = now + 480;
      this.invulnerableUntil = Math.max(this.invulnerableUntil, now + 200);
      store.setStats({ stamina: Math.max(0, store.stamina - 18) });
      soundManager.playDash();

      this.setTint(0x9be7ff);
      this.scene.time.delayedCall(165, () => {
        if (this.active) this.clearTint();
      });

      // Staggered dash afterimage trail
      for (const delay of [0, 45, 90]) {
        this.scene.time.delayedCall(delay, () => {
          if (!this.active) return;
          const ghost = this.scene.add
            .sprite(this.x, this.y, 'player', this.frame.name)
            .setOrigin(0.5, 0.88)
            .setDepth(this.depth - 1)
            .setTint(0x7ce8ff)
            .setAlpha(0.45);
          this.scene.tweens.add({
            targets: ghost,
            alpha: 0,
            duration: 160,
            onComplete: () => ghost.destroy(),
          });
        });
      }
    }

    const body = this.body as Phaser.Physics.Arcade.Body;

    if (now < this.dashUntil) {
      body.setVelocity(this.dashVec.x * 400, this.dashVec.y * 400);
      this.setDepth(this.y);
      this.syncWeaponOverlay();
      return;
    }

    const speed = 180;
    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      const vx = (moveX / len) * speed;
      const vy = (moveY / len) * speed;
      body.setVelocity(vx, vy);

      if (now >= this.attackAnimUntil) {
        if (Math.abs(moveX) > Math.abs(moveY)) {
          this.facing = moveX > 0 ? 'right' : 'left';
        } else {
          this.facing = moveY > 0 ? 'down' : 'up';
        }
        this.anims.play(`player-walk-${this.facing}`, true);
      }
    } else {
      body.setVelocity(0, 0);
      if (now >= this.attackAnimUntil) {
        this.anims.stop();
        this.setFrame(ROW_BY_FACING[this.facing] * 9);
      }
    }

    this.setDepth(this.y);
    this.syncWeaponOverlay();
  }

  public tryAttack(targetWorldX?: number, targetWorldY?: number): AttackHitbox | null {
    const now = this.scene.time.now;
    if (now < this.attackCooldownUntil) return null;

    const store = useGameStore.getState();
    this.attackCooldownUntil = now + 290;
    this.attackAnimUntil = now + 200;

    let dirX = 0;
    let dirY = 0;

    if (targetWorldX !== undefined && targetWorldY !== undefined) {
      const dx = targetWorldX - this.x;
      const dy = targetWorldY - (this.y - 12);
      const len = Math.hypot(dx, dy) || 1;
      dirX = dx / len;
      dirY = dy / len;
      if (Math.abs(dirX) > Math.abs(dirY)) {
        this.facing = dirX > 0 ? 'right' : 'left';
      } else {
        this.facing = dirY > 0 ? 'down' : 'up';
      }
    } else {
      const dirMap: Record<Facing, [number, number]> = {
        down: [0, 1],
        up: [0, -1],
        right: [1, 0],
        left: [-1, 0],
      };
      [dirX, dirY] = dirMap[this.facing];
    }

    this.anims.play(`player-attack-${this.facing}`, true);
    soundManager.playSlash();

    // Crescent Slash Arc VFX
    const slashX = this.x + dirX * 26;
    const slashY = this.y - 12 + dirY * 26;
    const fxFrame = store.equippedWeaponId === 'titan_blade' ? 1 : 0;
    const slash = this.scene.add.sprite(slashX, slashY, 'slash_fx', fxFrame);
    slash.setDepth(this.y + 16);
    slash.setRotation(Math.atan2(dirY, dirX));
    slash.setScale(0.9);
    this.scene.tweens.add({
      targets: slash,
      alpha: 0,
      scale: 1.15,
      duration: 150,
      onComplete: () => slash.destroy(),
    });

    if (store.stamina >= 3) {
      store.setStats({ stamina: store.stamina - 3 });
    }

    this.syncWeaponOverlay();

    return {
      x: slashX,
      y: slashY,
      radius: 34,
      damage: store.getEffectiveAttack(),
      dirX,
      dirY,
    };
  }

  public takeDamage(rawDamage: number, fromX: number, fromY: number, onRespawn: () => void): void {
    const now = this.scene.time.now;
    if (now < this.invulnerableUntil) return;

    const store = useGameStore.getState();
    const def = store.getEffectiveDefense();
    const damage = Math.max(1, rawDamage - def);
    const nextHp = Math.max(0, store.hp - damage);

    this.invulnerableUntil = now + 680;
    soundManager.playHurt();
    store.setStats({ hp: nextHp });

    const txt = this.scene.add
      .text(this.x, this.y - 38, `-${damage}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ff5252',
        stroke: '#1a0f0f',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(9999);
    this.scene.tweens.add({
      targets: txt,
      y: txt.y - 20,
      alpha: 0,
      duration: 600,
      onComplete: () => txt.destroy(),
    });

    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity((dx / len) * 240, (dy / len) * 240);

    this.setTint(0xff6b6b);
    this.scene.time.delayedCall(150, () => {
      if (this.active) this.clearTint();
    });

    if (nextHp <= 0) {
      soundManager.playDeath();
      store.pushToast('HP habis! Kamu kembali ke Homestead Campfire.', 'warn');
      onRespawn();
    }
  }

  public grantXp(amount: number): void {
    const store = useGameStore.getState();
    let xp = store.xp + amount;
    let level = store.level;
    let xpToNext = store.xpToNext;
    let maxHp = store.maxHp;
    let maxStamina = store.maxStamina;
    let baseAttack = store.baseAttack;
    let leveled = false;

    while (xp >= xpToNext) {
      xp -= xpToNext;
      level += 1;
      xpToNext = Math.round(xpToNext * 1.45);
      maxHp += 15;
      maxStamina += 10;
      baseAttack += 2;
      leveled = true;
    }

    if (leveled) {
      soundManager.playLevelUp();
      store.setStats({
        level,
        xp,
        xpToNext,
        maxHp,
        hp: maxHp,
        maxStamina,
        stamina: maxStamina,
        baseAttack,
      });
      store.pushToast(`LEVEL UP! Sekarang Level ${level} (+HP, +Stamina, +2 ATK)`, 'level');

      // Golden level-up aura ring & spark burst
      const ring = this.scene.add
        .circle(this.x, this.y - 10, 10, 0xf6c25b, 0.25)
        .setStrokeStyle(2, 0xffeaa7, 0.95)
        .setDepth(this.depth + 20);
      this.scene.tweens.add({
        targets: ring,
        radius: 44,
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => ring.destroy(),
      });

      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12;
        const dist = Phaser.Math.Between(20, 36);
        const spark = this.scene.add
          .image(this.x, this.y - 12, 'pixel_spark')
          .setTint(i % 2 === 0 ? 0xffeaa7 : 0xf6c25b)
          .setScale(1.1)
          .setDepth(this.depth + 21);
        this.scene.tweens.add({
          targets: spark,
          x: this.x + Math.cos(ang) * dist,
          y: this.y - 16 + Math.sin(ang) * dist,
          alpha: 0,
          scale: 0.3,
          duration: 380,
          ease: 'Quad.easeOut',
          onComplete: () => spark.destroy(),
        });
      }

      const lvlTxt = this.scene.add
        .text(this.x, this.y - 46, 'LEVEL UP!', {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#ffeaa7',
          stroke: '#1e1312',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(9999);
      this.scene.tweens.add({
        targets: lvlTxt,
        y: lvlTxt.y - 24,
        alpha: 0,
        duration: 850,
        ease: 'Quad.easeOut',
        onComplete: () => lvlTxt.destroy(),
      });
    } else {
      store.setStats({ xp });
    }
  }

  public getTilePos(): { x: number; y: number } {
    return {
      x: Phaser.Math.Clamp(Math.floor(this.x / TILE_SIZE), 0, MAP_WIDTH - 1),
      y: Phaser.Math.Clamp(Math.floor(this.y / TILE_SIZE), 0, MAP_HEIGHT - 1),
    };
  }

  public override destroy(fromScene?: boolean): void {
    this.weaponSprite?.destroy();
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}

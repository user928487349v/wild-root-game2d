import Phaser from 'phaser';
import { ITEMS } from '../data/items';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    // Environment & Buildings
    this.load.image('tileset', '/assets/environment/terrain/terrain_tileset.png');
    this.load.image('cabin', '/assets/environment/buildings/homestead_cabin.png');
    this.load.image('forge', '/assets/environment/buildings/blacksmith_forge.png');
    this.load.spritesheet('trees', '/assets/environment/trees/trees.png', {
      frameWidth: 64,
      frameHeight: 96,
    });
    this.load.spritesheet('props', '/assets/environment/props/props.png', {
      frameWidth: 32,
      frameHeight: 32,
    });

    // Effects
    this.load.spritesheet('slash_fx', '/assets/effects/slash_fx.png', {
      frameWidth: 48,
      frameHeight: 48,
    });

    // Characters: Unarmed Player & NPC (32x48; Rows: 0=Down, 1=Left, 2=Right, 3=Up)
    this.load.spritesheet('player', '/assets/characters/player/player_unarmed.png', {
      frameWidth: 32,
      frameHeight: 48,
    });
    this.load.spritesheet('npc_rowan', '/assets/characters/npc/elder_rowan.png', {
      frameWidth: 32,
      frameHeight: 48,
    });

    // Enemies
    this.load.spritesheet('enemy_slime', '/assets/characters/enemies/slime/slime_green.png', {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('enemy_boar', '/assets/characters/enemies/wolf/boar.png', {
      frameWidth: 48,
      frameHeight: 36,
    });
    this.load.spritesheet('enemy_golem', '/assets/characters/enemies/golem/golem.png', {
      frameWidth: 48,
      frameHeight: 48,
    });
    this.load.spritesheet('enemy_titan', '/assets/characters/enemies/boss/titan_boss.png', {
      frameWidth: 64,
      frameHeight: 64,
    });

    // Modular Weapons
    this.load.image('weapon_wooden_sword', '/assets/weapons/wooden_sword.png');
    this.load.image('weapon_iron_sword', '/assets/weapons/iron_sword.png');
    this.load.image('weapon_golem_blade', '/assets/weapons/golem_blade.png');
    this.load.image('weapon_titan_blade', '/assets/weapons/titan_blade.png');

    // Individual 32x32 Item Icons for world LootDrops
    for (const def of Object.values(ITEMS)) {
      this.load.image(`item_${def.id}`, def.iconPath);
    }
  }

  private createProceduralVisualTextures(): void {
    const g = this.make.graphics({ x: 0, y: 0 });

    // Soft pixel-art elliptical ground shadow (32x14)
    g.clear();
    g.fillStyle(0x0b0807, 0.14);
    g.fillEllipse(16, 7, 30, 12);
    g.fillStyle(0x0b0807, 0.24);
    g.fillEllipse(16, 7, 24, 9);
    g.fillStyle(0x0b0807, 0.36);
    g.fillEllipse(16, 7, 16, 6);
    g.generateTexture('entity_shadow', 32, 14);

    // Multi-ring soft warm radial glow for campfire, forge, and loot (96x96)
    g.clear();
    const rings: Array<[number, number]> = [
      [46, 0.06],
      [36, 0.1],
      [26, 0.16],
      [17, 0.24],
      [9, 0.34],
    ];
    for (const [radius, alpha] of rings) {
      g.fillStyle(0xffb347, alpha);
      g.fillCircle(48, 48, radius);
    }
    g.generateTexture('light_glow', 96, 96);

    // Crisp 4x4 white pixel spark for tintable particles
    g.clear();
    g.fillStyle(0xffffff, 0.55);
    g.fillRect(0, 0, 4, 4);
    g.fillStyle(0xffffff, 1);
    g.fillRect(1, 1, 2, 2);
    g.generateTexture('pixel_spark', 4, 4);

    g.destroy();
  }

  public create(): void {
    this.createProceduralVisualTextures();

    // Player 4-dir animations (9 cols per row: 0=Idle, 1..4=Walk, 5..8=Attack)
    // Row order: 0=Down, 1=Left, 2=Right, 3=Up
    const dirRows: Array<[string, number]> = [
      ['down', 0],
      ['left', 1],
      ['right', 2],
      ['up', 3],
    ];

    for (const [dir, row] of dirRows) {
      const base = row * 9;
      this.anims.create({
        key: `player-walk-${dir}`,
        frames: this.anims.generateFrameNumbers('player', { start: base + 1, end: base + 4 }),
        frameRate: 9,
        repeat: -1,
      });
      this.anims.create({
        key: `player-attack-${dir}`,
        frames: this.anims.generateFrameNumbers('player', { start: base + 5, end: base + 8 }),
        frameRate: 20,
        repeat: 0,
      });
    }

    this.anims.create({
      key: 'npc-rowan-idle',
      frames: this.anims.generateFrameNumbers('npc_rowan', { frames: [0, 1] }),
      frameRate: 2,
      repeat: -1,
    });

    // Monster animations
    this.anims.create({
      key: 'monster-slime-walk',
      frames: this.anims.generateFrameNumbers('enemy_slime', { frames: [0, 1, 2, 0] }),
      frameRate: 5,
      repeat: -1,
    });
    this.anims.create({
      key: 'monster-boar-walk',
      frames: this.anims.generateFrameNumbers('enemy_boar', { frames: [0, 1, 0, 3] }),
      frameRate: 7,
      repeat: -1,
    });
    this.anims.create({
      key: 'monster-golem-walk',
      frames: this.anims.generateFrameNumbers('enemy_golem', { frames: [0, 1, 0, 2] }),
      frameRate: 4,
      repeat: -1,
    });
    this.anims.create({
      key: 'monster-titan-walk',
      frames: this.anims.generateFrameNumbers('enemy_titan', { frames: [0, 1, 0, 2] }),
      frameRate: 4,
      repeat: -1,
    });

    // Campfire flicker (props frames 3 & 4)
    this.anims.create({
      key: 'campfire-burn',
      frames: this.anims.generateFrameNumbers('props', { frames: [3, 4] }),
      frameRate: 6,
      repeat: -1,
    });

    this.scene.start('WorldScene');
  }
}

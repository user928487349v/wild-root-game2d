import Phaser from 'phaser';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  TILE,
  TILE_SIZE,
  generateWorldMap,
  getBiomeAtTile,
  type GeneratedWorld,
} from '../data/worldMap';
import { ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';
import { BOUNTIES } from '../data/bounties';
import { Player } from '../entities/Player';
import { Monster } from '../entities/Monster';
import { LootDrop } from '../entities/LootDrop';
import { ResourceNode } from '../entities/ResourceNode';
import { FarmPlot } from '../entities/FarmPlot';
import { SpawnerManager } from '../systems/SpawnerManager';
import {
  clearGameDB,
  loadGameFromDB,
  saveGameToDB,
  type SaveDataV1,
} from '../systems/SaveSystem';
import { soundManager, type BgmTrack } from '../audio/SoundManager';
import {
  INITIAL_BOUNTY_KILLS,
  INITIAL_INVENTORY,
  INITIAL_STORAGE,
  useGameStore,
} from '../../state/gameStore';

interface InteractiveProp {
  kind: 'campfire' | 'workbench' | 'storage' | 'bounty' | 'sign';
  x: number;
  y: number;
  hint: string;
}

export class WorldScene extends Phaser.Scene {
  private worldData!: GeneratedWorld;
  private groundLayer!: Phaser.Tilemaps.TilemapLayer;
  private player!: Player;
  private spawner!: SpawnerManager;
  private resourceNodes: ResourceNode[] = [];
  private farmPlots: FarmPlot[] = [];
  private lootDrops: LootDrop[] = [];
  private interactiveProps: InteractiveProp[] = [];
  private staticGroup!: Phaser.Physics.Arcade.StaticGroup;

  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    F: Phaser.Input.Keyboard.Key;
    ONE: Phaser.Input.Keyboard.Key;
    TWO: Phaser.Input.Keyboard.Key;
    THREE: Phaser.Input.Keyboard.Key;
    FOUR: Phaser.Input.Keyboard.Key;
    FIVE: Phaser.Input.Keyboard.Key;
    SIX: Phaser.Input.Keyboard.Key;
  };

  private autoSaveAccumulator = 0;
  private fpsSampleAccumulator = 0;
  private interactRing!: Phaser.GameObjects.Ellipse;
  private interactKeyText!: Phaser.GameObjects.Text;
  private ambientEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private currentAmbientTrack: BgmTrack = 'homestead';

  constructor() {
    super('WorldScene');
  }

  public create(): void {
    this.worldData = generateWorldMap();
    const worldPxW = MAP_WIDTH * TILE_SIZE;
    const worldPxH = MAP_HEIGHT * TILE_SIZE;

    this.physics.world.setBounds(0, 0, worldPxW, worldPxH);

    // 1. Tilemap
    const map = this.make.tilemap({
      data: this.worldData.ground,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tileset = map.addTilesetImage('tileset', 'tileset', TILE_SIZE, TILE_SIZE, 0, 0);
    if (!tileset) throw new Error('Failed to load tileset');

    this.groundLayer = map.createLayer(0, tileset, 0, 0)!;
    this.groundLayer.setDepth(-1000);
    this.groundLayer.setCollision([
      TILE.CLIFF_WALL,
      TILE.CLIFF_CORNER_L,
      TILE.CLIFF_CORNER_R,
      TILE.WATER_1,
      TILE.WATER_2,
      TILE.WATER_FOAM_N,
      TILE.WATER_FOAM_S,
      TILE.WATER_FOAM_W,
      TILE.WATER_FOAM_E,
      TILE.WATER_FOAM_NW,
      TILE.WATER_FOAM_NE,
      TILE.WATER_FOAM_SW,
      TILE.WATER_FOAM_SE,
    ]);

    // 2. Static Props & Interactive Stations
    this.staticGroup = this.physics.add.staticGroup();
    for (const prop of this.worldData.staticProps) {
      const wx = prop.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = prop.tileY * TILE_SIZE + TILE_SIZE / 2;

      if (prop.kind === 'cabin') {
        this.add.image(wx, wy + 12, 'entity_shadow').setScale(3.4, 1.5).setDepth(wy + 6);
        const cabin = this.staticGroup.create(wx, wy + 12, 'cabin') as Phaser.Physics.Arcade.Sprite;
        cabin.setOrigin(0.5, 0.85).setDepth(wy + 12);
        (cabin.body as Phaser.Physics.Arcade.StaticBody).setSize(102, 38).setOffset(13, 52);
      } else if (prop.kind === 'campfire') {
        this.add.image(wx, wy + 2, 'entity_shadow').setScale(0.85, 0.75).setDepth(wy - 2);
        const campGlow = this.add
          .image(wx, wy - 4, 'light_glow')
          .setScale(1.3)
          .setAlpha(0.28)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(wy - 1);
        this.tweens.add({
          targets: campGlow,
          scale: 1.45,
          alpha: 0.36,
          yoyo: true,
          repeat: -1,
          duration: 1100,
          ease: 'Sine.easeInOut',
        });
        this.add
          .particles(wx, wy - 8, 'pixel_spark', {
            speedY: { min: -26, max: -10 },
            speedX: { min: -8, max: 8 },
            scale: { start: 0.9, end: 0 },
            alpha: { start: 0.85, end: 0 },
            tint: [0xffbe76, 0xff793f],
            lifespan: 1100,
            frequency: 320,
          })
          .setDepth(wy + 2);
        const fire = this.staticGroup.create(wx, wy, 'props', 3) as Phaser.Physics.Arcade.Sprite;
        fire.setOrigin(0.5, 0.82).setDepth(wy).play('campfire-burn');
        (fire.body as Phaser.Physics.Arcade.StaticBody).setSize(22, 14).setOffset(5, 16);
        this.interactiveProps.push({
          kind: 'campfire',
          x: wx,
          y: wy,
          hint: 'F: Istirahat di Campfire (Pulihkan HP & Stamina + Save)',
        });
      } else if (prop.kind === 'workbench') {
        this.add.image(wx, wy + 10, 'entity_shadow').setScale(2.6, 1.35).setDepth(wy + 2);
        const forgeGlow = this.add
          .image(wx, wy + 2, 'light_glow')
          .setScale(1.15)
          .setAlpha(0.24)
          .setTint(0xff8c42)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(wy + 3);
        this.tweens.add({
          targets: forgeGlow,
          scale: 1.28,
          alpha: 0.32,
          yoyo: true,
          repeat: -1,
          duration: 1250,
          ease: 'Sine.easeInOut',
        });
        this.add
          .particles(wx, wy - 2, 'pixel_spark', {
            speedY: { min: -22, max: -8 },
            speedX: { min: -7, max: 7 },
            scale: { start: 0.8, end: 0 },
            alpha: { start: 0.78, end: 0 },
            tint: [0xffbe76, 0xff6b6b],
            lifespan: 950,
            frequency: 420,
          })
          .setDepth(wy + 10);
        const forge = this.staticGroup.create(wx, wy + 8, 'forge') as Phaser.Physics.Arcade.Sprite;
        forge.setOrigin(0.5, 0.85).setDepth(wy + 8);
        (forge.body as Phaser.Physics.Arcade.StaticBody).setSize(76, 32).setOffset(10, 56);
        this.interactiveProps.push({
          kind: 'workbench',
          x: wx,
          y: wy + 12,
          hint: 'F: Buka Blacksmith Forge (Craft & Upgrade Gear)',
        });
      } else if (prop.kind === 'crate') {
        this.add.image(wx, wy + 2, 'entity_shadow').setScale(0.82, 0.72).setDepth(wy - 2);
        const crate = this.staticGroup.create(wx, wy, 'props', 6) as Phaser.Physics.Arcade.Sprite;
        crate.setOrigin(0.5, 0.82).setDepth(wy);
        (crate.body as Phaser.Physics.Arcade.StaticBody).setSize(22, 14).setOffset(5, 16);
        this.interactiveProps.push({
          kind: 'storage',
          x: wx,
          y: wy,
          hint: prop.label ?? 'F: Buka Storage Chest (Simpan / Ambil Item)',
        });
      } else if (prop.kind === 'npc_ranger') {
        this.add.image(wx, wy + 2, 'entity_shadow').setScale(0.78, 0.72).setDepth(wy - 2);
        const npc = this.staticGroup.create(wx, wy, 'npc_rowan', 0) as Phaser.Physics.Arcade.Sprite;
        npc.setOrigin(0.5, 0.88).setDepth(wy).play('npc-rowan-idle');
        (npc.body as Phaser.Physics.Arcade.StaticBody).setSize(16, 12).setOffset(8, 32);
        const badgeHalo = this.add.circle(wx, wy - 44, 10, 0xf6c25b, 0.24).setDepth(wy + 9);
        const badge = this.add
          .text(wx, wy - 44, '[!]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd369',
            stroke: '#1b1410',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(wy + 10);
        this.tweens.add({
          targets: [badge, badgeHalo],
          y: wy - 48,
          yoyo: true,
          repeat: -1,
          duration: 700,
          ease: 'Sine.easeInOut',
        });
        this.interactiveProps.push({
          kind: 'bounty',
          x: wx,
          y: wy,
          hint: prop.label ?? 'F: Bicara dengan Elder Rowan (Bounty & Misi)',
        });
      } else if (prop.kind === 'sign_north' || prop.kind === 'sign_east') {
        this.add.image(wx, wy + 2, 'entity_shadow').setScale(0.65, 0.6).setDepth(wy - 2);
        const sign = this.staticGroup.create(wx, wy, 'props', 7) as Phaser.Physics.Arcade.Sprite;
        sign.setOrigin(0.5, 0.82).setDepth(wy);
        (sign.body as Phaser.Physics.Arcade.StaticBody).setSize(16, 12).setOffset(8, 18);
        this.interactiveProps.push({
          kind: 'sign',
          x: wx,
          y: wy,
          hint: `F: Baca Papan — ${prop.label ?? ''}`,
        });
      } else if (prop.kind === 'ruin_pillar') {
        this.add.image(wx, wy + 2, 'entity_shadow').setScale(0.75, 0.68).setDepth(wy - 2);
        const pillar = this.staticGroup.create(wx, wy, 'props', 8) as Phaser.Physics.Arcade.Sprite;
        pillar.setOrigin(0.5, 0.84).setDepth(wy);
        (pillar.body as Phaser.Physics.Arcade.StaticBody).setSize(16, 12).setOffset(8, 18);
      }
    }

    // 3. Farm Plots (Micro-Farming)
    this.farmPlots = this.worldData.farmPlots.map(
      (fp) => new FarmPlot(this, this.groundLayer, fp.id, fp.tileX, fp.tileY),
    );

    // 4. Resource Nodes (Respawning Trees, Rocks, Ore, Herb Bushes)
    const resourceGroup = this.physics.add.staticGroup();
    this.resourceNodes = this.worldData.resources.map((spec) => {
      const wx = spec.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = spec.tileY * TILE_SIZE + TILE_SIZE / 2;
      const node = new ResourceNode(this, spec.id, spec.kind, wx, wy);
      resourceGroup.add(node);
      return node;
    });

    // 5. Player
    const spawnX = this.worldData.spawnTile.x * TILE_SIZE + TILE_SIZE / 2;
    const spawnY = this.worldData.spawnTile.y * TILE_SIZE + TILE_SIZE / 2;
    this.player = new Player(this, spawnX, spawnY);

    // 6. Monster Spawner Zones
    this.spawner = new SpawnerManager(this, this.worldData.monsterZones, this.worldData.collision);
    this.spawner.spawnInitialPopulation();

    // Colliders
    this.physics.add.collider(this.player, this.groundLayer);
    this.physics.add.collider(this.player, this.staticGroup);
    this.physics.add.collider(this.player, resourceGroup);
    this.physics.add.collider(this.spawner.group, this.groundLayer);
    this.physics.add.collider(this.spawner.group, this.staticGroup);
    this.physics.add.collider(this.spawner.group, resourceGroup);
    this.physics.add.collider(this.spawner.group, this.spawner.group);

    // 7. Camera (2x crisp integer zoom for 32x32 tiles)
    const cam = this.cameras.main;
    cam.setZoom(2);
    cam.setBounds(0, 0, worldPxW, worldPxH);
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.roundPixels = true;

    // 7b. Interactive Target Ring & Biome Ambient Floating Motes
    this.interactRing = this.add
      .ellipse(0, 0, 30, 14, 0xf6c25b, 0.12)
      .setStrokeStyle(1.5, 0xf6c25b, 0.85)
      .setDepth(8900)
      .setVisible(false);
    this.tweens.add({
      targets: this.interactRing,
      scaleX: 1.15,
      scaleY: 1.15,
      alpha: 0.65,
      yoyo: true,
      repeat: -1,
      duration: 550,
      ease: 'Sine.easeInOut',
    });
    this.interactKeyText = this.add
      .text(0, 0, 'F', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffeaa7',
        backgroundColor: '#2a1d15',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(9200)
      .setVisible(false);

    this.ambientEmitter = this.add
      .particles(spawnX, spawnY, 'pixel_spark', {
        x: { min: -260, max: 260 },
        y: { min: -180, max: 180 },
        speedX: { min: -10, max: 10 },
        speedY: { min: -12, max: -3 },
        scale: { start: 0.85, end: 0.2 },
        alpha: { start: 0.45, end: 0 },
        tint: [0xfff3b0, 0xffe28a],
        lifespan: 3200,
        frequency: 220,
      })
      .setDepth(8500);

    // 8. Input
    const kb = this.input.keyboard!;
    this.keys = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      F: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      ONE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      TWO: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      THREE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      FOUR: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      FIVE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE),
      SIX: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SIX),
    };

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      soundManager.unlockFromGesture();
      if (pointer.event.target !== this.game.canvas) return;
      const st = useGameStore.getState();
      if (pointer.leftButtonDown() && !st.isTitleScreenOpen && st.activeModal === 'none') {
        const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
        this.performPlayerAttack(worldPt.x, worldPt.y);
      }
    });

    kb.on('keydown', () => {
      soundManager.unlockFromGesture();
    });

    // 9. Bridge actions for React UI & Load Saved Game
    this.registerBridge();
    this.registerPauseListener();
    void this.restoreSavedGame();
  }

  private registerPauseListener(): void {
    const unsubscribe = useGameStore.subscribe((state, prevState) => {
      if (state.activeModal === prevState.activeModal) return;
      if (state.activeModal === 'paused') {
        this.input.keyboard?.resetKeys();
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        soundManager.setPaused(true);
        this.scene.pause();
      } else if (prevState.activeModal === 'paused') {
        this.input.keyboard?.resetKeys();
        soundManager.setPaused(false);
        this.scene.resume();
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
    this.events.once(Phaser.Scenes.Events.DESTROY, unsubscribe);
  }

  public update(_time: number, deltaMs: number): void {
    const dtSec = Math.min(0.05, deltaMs / 1000);
    const store = useGameStore.getState();

    // Sample actual Phaser loop FPS & minimap monster positions (~4x per second)
    this.fpsSampleAccumulator += deltaMs;
    if (this.fpsSampleAccumulator >= 250) {
      this.fpsSampleAccumulator = 0;
      const nextFps = Math.round(this.game.loop.actualFps);
      const monsters = this.spawner.group.getChildren() as Monster[];
      const monsterDots = monsters
        .filter((m) => m.active)
        .map((m) => ({
          tx: Math.floor(m.x / TILE_SIZE),
          ty: Math.floor(m.y / TILE_SIZE),
          kind: m.kind,
        }));
      store.setStats({ fps: nextFps, monsterDots });
    }

    // Hotbar shortcuts
    if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) store.selectHotbarIndex(0);
    if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) this.handleHotbarSlotKey(1);
    if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) this.handleHotbarSlotKey(2);
    if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) this.handleHotbarSlotKey(3);
    if (Phaser.Input.Keyboard.JustDown(this.keys.FIVE)) store.selectHotbarIndex(4);
    if (Phaser.Input.Keyboard.JustDown(this.keys.SIX)) store.selectHotbarIndex(5);

    // Farm crops always grow in real-time even while exploring!
    for (const plot of this.farmPlots) {
      plot.updateGrowth(dtSec);
    }

    // Resource & monster respawns
    for (const node of this.resourceNodes) {
      node.updateRespawn(dtSec, this.player.x, this.player.y);
    }
    this.spawner.update(dtSec, this.player.x, this.player.y);

    this.ambientEmitter.setPosition(this.player.x, this.player.y);

    // Pause player controls while Title Screen or UI modal is open
    if (store.isTitleScreenOpen || store.activeModal !== 'none') {
      (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      this.interactRing.setVisible(false);
      this.interactKeyText.setVisible(false);
      return;
    }

    // Movement input
    let moveX = 0;
    let moveY = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) moveX -= 1;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) moveX += 1;
    if (this.keys.W.isDown || this.keys.UP.isDown) moveY -= 1;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) moveY += 1;

    const wantDash = Phaser.Input.Keyboard.JustDown(this.keys.SHIFT);

    // Proximity checks (campfire, workbench, farm plots, signs)
    const { nearCampfire, nearWorkbench, hint, nearestPlot, nearestProp } = this.scanNearbyInteractions();

    if (nearestPlot) {
      this.interactRing.setPosition(nearestPlot.worldX, nearestPlot.worldY + 4).setVisible(true);
      this.interactKeyText.setPosition(nearestPlot.worldX, nearestPlot.worldY - 22).setVisible(true);
    } else if (nearestProp) {
      this.interactRing.setPosition(nearestProp.x, nearestProp.y + 4).setVisible(true);
      this.interactKeyText.setPosition(nearestProp.x, nearestProp.y - 26).setVisible(true);
    } else {
      this.interactRing.setVisible(false);
      this.interactKeyText.setVisible(false);
    }

    this.player.updateMovement(dtSec, moveX, moveY, wantDash, nearCampfire);

    if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
      this.performPlayerAttack();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F)) {
      if (nearestPlot) {
        nearestPlot.interact();
      } else if (nearestProp) {
        if (nearestProp.kind === 'campfire') {
          store.setStats({ hp: store.maxHp, stamina: store.maxStamina });
          soundManager.playHeal();
          store.pushToast('Beristirahat di Campfire — HP & Stamina pulih penuh!', 'info');
          void this.persistSave(true);
        } else if (nearestProp.kind === 'workbench') {
          store.setActiveModal('crafting');
        } else if (nearestProp.kind === 'storage') {
          store.setActiveModal('storage');
        } else if (nearestProp.kind === 'bounty') {
          store.setActiveModal('bounty');
        } else if (nearestProp.kind === 'sign') {
          store.pushToast(nearestProp.hint.replace('F: Baca Papan — ', ''), 'info');
        }
      }
    }

    // Update monsters AI
    const monsters = this.spawner.group.getChildren() as Monster[];
    for (const m of monsters) {
      if (m.active) {
        m.updateAI(this.player.x, this.player.y, (dmg, fx, fy) => {
          this.player.takeDamage(dmg, fx, fy, () => this.respawnAtHomestead());
        });
      }
    }

    // Update loot magnets
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      if (!drop.active) {
        this.lootDrops.splice(i, 1);
        continue;
      }
      if (drop.updateMagnet(this.player.x, this.player.y, dtSec)) {
        this.lootDrops.splice(i, 1);
      }
    }

    // Update store biome/coords/hints/bossHud & Biome BGM
    const tilePos = this.player.getTilePos();
    const biome = getBiomeAtTile(tilePos.x, tilePos.y);

    let activeBossHud = null;
    for (const m of monsters) {
      if (m.active && m.def.isBoss) {
        const distBoss = Phaser.Math.Distance.Between(this.player.x, this.player.y, m.x, m.y);
        if (distBoss <= 420 || m.hp < m.def.maxHp) {
          activeBossHud = {
            name: m.def.name,
            subtitle: m.def.subtitle ?? 'Boss',
            hp: Math.max(0, m.hp),
            maxHp: m.def.maxHp,
          };
          break;
        }
      }
    }

    const desiredTrack: BgmTrack = activeBossHud
      ? 'boss'
      : biome.includes('Homestead')
        ? 'homestead'
        : biome.includes('Meadow')
          ? 'meadow'
          : biome.includes('Woods')
            ? 'woods'
            : 'crag';
    soundManager.setBgmTrack(desiredTrack);

    if (desiredTrack !== this.currentAmbientTrack) {
      this.currentAmbientTrack = desiredTrack;
      if (desiredTrack === 'woods') {
        this.ambientEmitter.setParticleTint([0x88f79e, 0xd4f788]);
      } else if (desiredTrack === 'crag' || desiredTrack === 'boss') {
        this.ambientEmitter.setParticleTint([0x9be7ff, 0xc7ecee]);
      } else {
        this.ambientEmitter.setParticleTint([0xfff3b0, 0xffe28a]);
      }
    }

    const bossChanged =
      (store.bossHud?.hp ?? -1) !== (activeBossHud?.hp ?? -1) ||
      (store.bossHud?.name ?? '') !== (activeBossHud?.name ?? '');

    if (
      store.currentBiome !== biome ||
      store.playerTileX !== tilePos.x ||
      store.playerTileY !== tilePos.y ||
      store.nearbyHint !== hint ||
      store.isNearCampfire !== nearCampfire ||
      store.isNearWorkbench !== nearWorkbench ||
      store.activeMonstersCount !== this.spawner.getActiveCount() ||
      bossChanged
    ) {
      store.setStats({
        currentBiome: biome,
        playerTileX: tilePos.x,
        playerTileY: tilePos.y,
        nearbyHint: hint,
        isNearCampfire: nearCampfire,
        isNearWorkbench: nearWorkbench,
        activeMonstersCount: this.spawner.getActiveCount(),
        bossHud: activeBossHud,
      });
    }

    // Auto-save every 15 seconds
    this.autoSaveAccumulator += dtSec;
    if (this.autoSaveAccumulator >= 15) {
      this.autoSaveAccumulator = 0;
      void this.persistSave(false);
    }
  }

  private handleHotbarSlotKey(slotIndex: number): void {
    const store = useGameStore.getState();
    store.selectHotbarIndex(slotIndex);
    const itemId = store.hotbar[slotIndex - 1];
    if (itemId && ITEMS[itemId]?.category === 'consumable') {
      this.useInventoryItem(itemId);
    }
  }

  private performPlayerAttack(targetWorldX?: number, targetWorldY?: number): void {
    const hitbox = this.player.tryAttack(targetWorldX, targetWorldY);
    if (!hitbox) return;

    // Hit monsters
    const monsters = this.spawner.group.getChildren() as Monster[];
    for (const m of monsters) {
      if (!m.active) continue;
      const monsterRadius = m.def.isBoss ? 30 : 18;
      const dist = Phaser.Math.Distance.Between(hitbox.x, hitbox.y, m.x, m.y - 8);
      if (dist <= hitbox.radius + monsterRadius) {
        m.takeHit(hitbox.damage, hitbox.dirX, hitbox.dirY, (deadMonster) => {
          this.player.grantXp(deadMonster.def.xp);
          for (const drop of deadMonster.def.drops) {
            if (Math.random() <= drop.chance) {
              const qty = Phaser.Math.Between(drop.min, drop.max);
              this.spawnLoot(deadMonster.x, deadMonster.y - 4, drop.itemId, qty);
            }
          }
          if (deadMonster.def.isBoss) {
            useGameStore.getState().pushToast(
              `BOSS DIKALAHKAN! ${deadMonster.def.name} menjatuhkan relik langka!`,
              'level',
            );
          }
          const curKills = useGameStore.getState().bountyKills[deadMonster.kind] ?? 0;
          const matchingBounty = BOUNTIES.find((b) => b.targetKind === deadMonster.kind);
          if (matchingBounty && curKills === matchingBounty.targetCount) {
            useGameStore.getState().pushToast(
              `Bounty "${matchingBounty.title}" selesai! Klaim hadiah di Elder Rowan.`,
              'level',
            );
          }
          this.spawner.notifyMonsterDied(deadMonster.kind, deadMonster.zoneId);
        });
      }
    }

    // Hit resource nodes (trees, boulders, iron veins, herb bushes)
    const toolPower = Math.max(1, Math.floor(useGameStore.getState().getEffectiveAttack() / 10));
    for (const node of this.resourceNodes) {
      if (node.depleted) continue;
      const dist = Phaser.Math.Distance.Between(hitbox.x, hitbox.y, node.x, node.y - 8);
      if (dist <= hitbox.radius + 20) {
        node.hit(toolPower, (lx, ly, itemId, qty) => {
          this.spawnLoot(lx, ly, itemId, qty);
        });
      }
    }
  }

  private spawnLoot(x: number, y: number, itemId: string, qty: number): void {
    const drop = new LootDrop(this, x, y, itemId, qty);
    this.lootDrops.push(drop);
  }

  private scanNearbyInteractions(): {
    nearCampfire: boolean;
    nearWorkbench: boolean;
    hint: string | null;
    nearestPlot: FarmPlot | null;
    nearestProp: InteractiveProp | null;
  } {
    let nearCampfire = false;
    let nearWorkbench = false;
    let hint: string | null = null;
    let nearestPlot: FarmPlot | null = null;
    let nearestProp: InteractiveProp | null = null;
    let bestDist = 9999;

    for (const plot of this.farmPlots) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, plot.worldX, plot.worldY);
      if (d < 38 && d < bestDist) {
        bestDist = d;
        nearestPlot = plot;
        hint = plot.getHintText();
      }
    }

    for (const prop of this.interactiveProps) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, prop.x, prop.y);
      if (prop.kind === 'campfire' && d < 86) nearCampfire = true;
      if (prop.kind === 'workbench' && d < 88) nearWorkbench = true;
      if (d < 56 && d < bestDist) {
        bestDist = d;
        nearestProp = prop;
        nearestPlot = null;
        hint = prop.hint;
      }
    }

    return { nearCampfire, nearWorkbench, hint, nearestPlot, nearestProp };
  }

  private respawnAtHomestead(): void {
    const store = useGameStore.getState();
    const sx = this.worldData.spawnTile.x * TILE_SIZE + TILE_SIZE / 2;
    const sy = this.worldData.spawnTile.y * TILE_SIZE + TILE_SIZE / 2;
    this.player.setPosition(sx, sy);
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    store.setStats({ hp: store.maxHp, stamina: store.maxStamina });
  }

  private useInventoryItem(itemId: string): void {
    const store = useGameStore.getState();
    const def = ITEMS[itemId];
    if (!def) return;

    if (def.category === 'weapon' || def.category === 'armor') {
      this.equipInventoryItem(itemId);
      return;
    }

    if ((store.inventory[itemId] ?? 0) <= 0) {
      store.pushToast(`${def.name} habis!`, 'warn');
      return;
    }

    if (!def.healAmount && !def.staminaAmount && !def.buffAttackBonus) {
      return;
    }

    store.removeItem(itemId, 1);
    const patch: Partial<typeof store> = {};
    if (def.healAmount) {
      patch.hp = Math.min(store.maxHp, store.hp + def.healAmount);
    }
    if (def.staminaAmount) {
      patch.stamina = Math.min(store.maxStamina, store.stamina + def.staminaAmount);
    }
    if (def.buffAttackBonus && def.buffDurationSec) {
      patch.attackBuff = def.buffAttackBonus;
      patch.attackBuffRemainingSec = def.buffDurationSec;
    }
    store.setStats(patch);
    soundManager.playHeal();
    store.pushToast(`Menggunakan ${def.name}!`, 'info');
  }

  private equipInventoryItem(itemId: string): void {
    const store = useGameStore.getState();
    const def = ITEMS[itemId];
    if (!def || (store.inventory[itemId] ?? 0) <= 0) return;

    if (def.category === 'weapon') {
      store.setStats({ equippedWeaponId: itemId });
      this.player.syncWeaponOverlay();
      soundManager.playCraft();
      store.pushToast(`Memakai senjata: ${def.name}`, 'info');
    } else if (def.category === 'armor') {
      store.setStats({ equippedArmorId: itemId });
      soundManager.playCraft();
      store.pushToast(`Memakai armor: ${def.name}`, 'info');
    }
  }

  private craftRecipe(recipeId: string): void {
    const store = useGameStore.getState();
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;

    if (recipe.requiresWorkbench && !store.isNearWorkbench) {
      store.pushToast('Dekati Anvil Workbench di Homestead untuk menempa gear ini!', 'warn');
      return;
    }

    for (const ing of recipe.ingredients) {
      if ((store.inventory[ing.itemId] ?? 0) < ing.qty) {
        store.pushToast('Material belum cukup!', 'warn');
        return;
      }
    }

    for (const ing of recipe.ingredients) {
      store.removeItem(ing.itemId, ing.qty);
    }
    store.addItem(recipe.resultItemId, recipe.resultQty);
    soundManager.playCraft();

    const resultDef = ITEMS[recipe.resultItemId];
    store.pushToast(`Berhasil craft +${recipe.resultQty} ${resultDef?.name ?? recipe.resultItemId}!`, 'loot');

    // Auto-equip newly crafted better gear
    if (resultDef?.category === 'weapon' || resultDef?.category === 'armor') {
      this.equipInventoryItem(recipe.resultItemId);
    }
  }

  private buildSaveSnapshot(): SaveDataV1 {
    const store = useGameStore.getState();
    const tilePos = this.player.getTilePos();
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      playerTileX: tilePos.x,
      playerTileY: tilePos.y,
      hp: Math.round(store.hp),
      maxHp: store.maxHp,
      stamina: Math.round(store.stamina),
      maxStamina: store.maxStamina,
      level: store.level,
      xp: store.xp,
      xpToNext: store.xpToNext,
      baseAttack: store.baseAttack,
      baseDefense: store.baseDefense,
      equippedWeaponId: store.equippedWeaponId,
      equippedArmorId: store.equippedArmorId,
      inventory: { ...store.inventory },
      storage: { ...store.storage },
      bountyKills: { ...store.bountyKills },
      bountiesCompleted: store.bountiesCompleted,
      killsCount: store.killsCount,
      farmPlots: this.farmPlots.map((fp) => ({
        id: fp.id,
        cropId: fp.cropId,
        progress: fp.progress,
        watered: fp.watered,
      })),
    };
  }

  private async persistSave(notifyUser: boolean): Promise<void> {
    const snapshot = this.buildSaveSnapshot();
    await saveGameToDB(snapshot);
    const timeLabel = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    useGameStore.getState().setStats({ lastSavedAt: timeLabel, hasSavedGame: true });
    if (notifyUser) {
      useGameStore.getState().pushToast(`Progress tersimpan (${timeLabel}).`, 'info');
    }
  }

  private applySaveData(data: SaveDataV1): void {
    const store = useGameStore.getState();
    store.setStats({
      hp: data.hp,
      maxHp: data.maxHp,
      stamina: data.stamina,
      maxStamina: data.maxStamina,
      level: data.level,
      xp: data.xp,
      xpToNext: data.xpToNext,
      baseAttack: data.baseAttack,
      baseDefense: data.baseDefense,
      equippedWeaponId: data.equippedWeaponId,
      equippedArmorId: data.equippedArmorId,
      inventory: { ...data.inventory },
      storage: data.storage ? { ...data.storage } : { ...INITIAL_STORAGE },
      bountyKills: {
        ...INITIAL_BOUNTY_KILLS,
        ...(data.bountyKills ?? {}),
      },
      bountiesCompleted: data.bountiesCompleted ?? 0,
      killsCount: data.killsCount ?? 0,
      lastSavedAt: new Date(data.savedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });

    const px = Phaser.Math.Clamp(data.playerTileX, 3, MAP_WIDTH - 4) * TILE_SIZE + TILE_SIZE / 2;
    const py = Phaser.Math.Clamp(data.playerTileY, 3, MAP_HEIGHT - 4) * TILE_SIZE + TILE_SIZE / 2;
    this.player.setPosition(px, py);
    this.player.syncWeaponOverlay();

    for (const savedPlot of data.farmPlots ?? []) {
      const target = this.farmPlots.find((fp) => fp.id === savedPlot.id);
      if (target) {
        target.loadState(savedPlot.cropId, savedPlot.progress, savedPlot.watered);
      }
    }
  }

  private async restoreSavedGame(): Promise<void> {
    const saved = await loadGameFromDB();
    const store = useGameStore.getState();
    if (saved) {
      this.applySaveData(saved);
      store.setStats({ hasSavedGame: true });
      if (!store.isTitleScreenOpen) {
        store.pushToast('Save lokal dimuat! Selamat datang kembali.', 'info');
      }
    } else {
      store.setStats({ hasSavedGame: false });
      if (!store.isTitleScreenOpen) {
        store.pushToast(
          'Selamat datang di Wildroot! Jalan ke luar camp untuk berburu Slime.',
          'info',
        );
      }
    }
  }

  private depositToStorage(itemId: string, qty: number): void {
    const store = useGameStore.getState();
    if (itemId === store.equippedWeaponId || itemId === store.equippedArmorId) {
      if ((store.inventory[itemId] ?? 0) <= 1) {
        store.pushToast('Lepas/ganti gear dulu sebelum menyimpan gear yang sedang dipakai!', 'warn');
        return;
      }
    }
    const available = store.inventory[itemId] ?? 0;
    const moveQty = Math.min(qty, available);
    if (moveQty <= 0) return;
    store.removeItem(itemId, moveQty);
    const nextStorage = { ...store.storage };
    nextStorage[itemId] = (nextStorage[itemId] ?? 0) + moveQty;
    store.setStats({ storage: nextStorage });
    soundManager.playPickup();
  }

  private withdrawFromStorage(itemId: string, qty: number): void {
    const store = useGameStore.getState();
    const available = store.storage[itemId] ?? 0;
    const moveQty = Math.min(qty, available);
    if (moveQty <= 0) return;
    const nextStorage = { ...store.storage };
    const remain = available - moveQty;
    if (remain <= 0) delete nextStorage[itemId];
    else nextStorage[itemId] = remain;
    store.setStats({ storage: nextStorage });
    store.addItem(itemId, moveQty);
    soundManager.playPickup();
  }

  private applyBountyClaim(bountyId: string, times: number): number {
    const store = useGameStore.getState();
    const bounty = BOUNTIES.find((b) => b.id === bountyId);
    if (!bounty || times <= 0) return 0;

    const current = store.bountyKills[bounty.targetKind] ?? 0;
    const maxTimes = Math.floor(current / bounty.targetCount);
    const claimCount = Math.min(times, maxTimes);
    if (claimCount <= 0) return 0;

    const nextKills = {
      ...store.bountyKills,
      [bounty.targetKind]: current - bounty.targetCount * claimCount,
    };
    store.setStats({
      bountyKills: nextKills,
      bountiesCompleted: store.bountiesCompleted + claimCount,
    });

    for (const rew of bounty.rewards) {
      store.addItem(rew.itemId, rew.qty * claimCount);
    }
    const xpTotal = bounty.xpReward * claimCount;
    this.player.grantXp(xpTotal);
    return xpTotal;
  }

  private claimBounty(bountyId: string): void {
    const store = useGameStore.getState();
    const bounty = BOUNTIES.find((b) => b.id === bountyId);
    if (!bounty) return;
    const xpGained = this.applyBountyClaim(bountyId, 1);
    if (xpGained <= 0) {
      store.pushToast('Target bounty belum tercapai!', 'warn');
      return;
    }
    soundManager.playCraft();
    store.pushToast(`Bounty "${bounty.title}" diklaim! (+${xpGained} XP)`, 'loot');
  }

  private claimAllBounties(): void {
    const store = useGameStore.getState();
    let totalClaimed = 0;
    let totalXp = 0;

    for (const bounty of BOUNTIES) {
      const current = useGameStore.getState().bountyKills[bounty.targetKind] ?? 0;
      const times = Math.floor(current / bounty.targetCount);
      if (times > 0) {
        totalXp += this.applyBountyClaim(bounty.id, times);
        totalClaimed += times;
      }
    }

    if (totalClaimed <= 0) {
      store.pushToast('Belum ada hadiah bounty yang siap diklaim!', 'warn');
      return;
    }

    soundManager.playCraft();
    store.pushToast(`Klaim Semua: ${totalClaimed}x Bounty (+${totalXp} XP)!`, 'loot');
  }

  private registerBridge(): void {
    useGameStore.getState().setBridge({
      craftRecipe: (id) => this.craftRecipe(id),
      useItem: (id) => this.useInventoryItem(id),
      equipItem: (id) => this.equipInventoryItem(id),
      depositToStorage: (id, qty) => this.depositToStorage(id, qty),
      withdrawFromStorage: (id, qty) => this.withdrawFromStorage(id, qty),
      claimBounty: (id) => this.claimBounty(id),
      claimAllBounties: () => this.claimAllBounties(),
      saveNow: () => void this.persistSave(true),
      exportSave: () => {
        const json = JSON.stringify(this.buildSaveSnapshot(), null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wildroot-save-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        useGameStore.getState().pushToast('File save .json berhasil diunduh.', 'info');
      },
      importSave: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson) as SaveDataV1;
          if (parsed.version !== 1 || !parsed.inventory) {
            throw new Error('Format save tidak valid');
          }
          this.applySaveData(parsed);
          void this.persistSave(true);
        } catch {
          useGameStore.getState().pushToast('Gagal import save: file JSON tidak valid.', 'warn');
        }
      },
      resetSave: () => {
        void clearGameDB().then(() => {
          const store = useGameStore.getState();
          store.setStats({
            hp: 100,
            maxHp: 100,
            stamina: 100,
            maxStamina: 100,
            level: 1,
            xp: 0,
            xpToNext: 50,
            baseAttack: 4,
            baseDefense: 0,
            attackBuff: 0,
            attackBuffRemainingSec: 0,
            equippedWeaponId: 'wooden_sword',
            equippedArmorId: 'traveler_tunic',
            inventory: { ...INITIAL_INVENTORY },
            storage: { ...INITIAL_STORAGE },
            bountyKills: { ...INITIAL_BOUNTY_KILLS },
            bountiesCompleted: 0,
            killsCount: 0,
            lastSavedAt: null,
            hasSavedGame: false,
          });
          for (const fp of this.farmPlots) {
            fp.loadState(null, 0, false);
          }
          this.respawnAtHomestead();
          this.player.syncWeaponOverlay();
          store.pushToast('Save direset ke awal.', 'warn');
        });
      },
    });
  }
}

import Phaser from 'phaser';
import { MONSTERS, type MonsterKind } from '../data/monsters';
import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE, type MonsterZoneSpec } from '../data/worldMap';
import { Monster } from '../entities/Monster';

interface PendingRespawn {
  zone: MonsterZoneSpec;
  remainingSec: number;
}

export class SpawnerManager {
  private scene: Phaser.Scene;
  private zones: MonsterZoneSpec[];
  private collisionGrid: boolean[][];
  public group: Phaser.Physics.Arcade.Group;
  private pendingRespawns: PendingRespawn[] = [];

  constructor(scene: Phaser.Scene, zones: MonsterZoneSpec[], collisionGrid: boolean[][]) {
    this.scene = scene;
    this.zones = zones;
    this.collisionGrid = collisionGrid;
    this.group = scene.physics.add.group();
  }

  public spawnInitialPopulation(): void {
    for (const zone of this.zones) {
      for (let i = 0; i < zone.maxCount; i++) {
        const pos = this.findValidSpawnPoint(zone, 0, 0, 0);
        if (pos) {
          this.spawnMonster(zone, pos.x, pos.y);
        }
      }
    }
  }

  private spawnMonster(zone: MonsterZoneSpec, x: number, y: number): Monster {
    const monster = new Monster(this.scene, zone.id, zone.kind, x, y);
    const targetScale = monster.def.scale ?? 1;
    this.group.add(monster);
    monster.setScale(0.2 * targetScale);
    this.scene.tweens.add({
      targets: monster,
      scale: targetScale,
      duration: 240,
      ease: 'Back.easeOut',
    });
    return monster;
  }

  public notifyMonsterDied(kind: MonsterKind, zoneId: string): void {
    const zone = this.zones.find((z) => z.id === zoneId);
    if (!zone) return;
    const def = MONSTERS[kind];
    this.pendingRespawns.push({
      zone,
      remainingSec: def.respawnSec,
    });
  }

  public update(dtSec: number, playerX: number, playerY: number): void {
    for (let i = this.pendingRespawns.length - 1; i >= 0; i--) {
      const item = this.pendingRespawns[i];
      item.remainingSec -= dtSec;
      if (item.remainingSec <= 0) {
        const pos = this.findValidSpawnPoint(item.zone, playerX, playerY, 220);
        if (pos) {
          this.spawnMonster(item.zone, pos.x, pos.y);
          this.pendingRespawns.splice(i, 1);
        } else {
          // Wait briefly if player is standing right over the zone
          item.remainingSec = 2.5;
        }
      }
    }
  }

  public getActiveCount(): number {
    return this.group.countActive(true);
  }

  private findValidSpawnPoint(
    zone: MonsterZoneSpec,
    playerX: number,
    playerY: number,
    minDistFromPlayer: number,
  ): { x: number; y: number } | null {
    const minRadius = zone.radiusPx <= 60 ? 0 : 24;
    for (let attempt = 0; attempt < 20; attempt++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const r = Phaser.Math.FloatBetween(minRadius, zone.radiusPx);
      const wx = zone.centerX + Math.cos(angle) * r;
      const wy = zone.centerY + Math.sin(angle) * r;
      const tx = Math.floor(wx / TILE_SIZE);
      const ty = Math.floor(wy / TILE_SIZE);

      if (tx <= 2 || ty <= 2 || tx >= MAP_WIDTH - 3 || ty >= MAP_HEIGHT - 3) continue;
      if (this.collisionGrid[ty][tx]) continue;
      if (minDistFromPlayer > 0 && Phaser.Math.Distance.Between(wx, wy, playerX, playerY) < minDistFromPlayer) {
        continue;
      }
      return { x: wx, y: wy };
    }
    return null;
  }
}

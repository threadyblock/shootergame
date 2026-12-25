import {
  INVULNERABLE_STEPS, PLAY_HEIGHT, RESPAWN_STEPS, SCROLL_SPEED, START_LIVES, WIDTH,
} from '../config';
import type { InputState } from '../engine/input';
import { activatePowerUp, collectCapsule, newLoadout } from './powerups';
import { lastCheckpoint, terrainAt, type Spawn, type Stage } from './stage';
import {
  overlaps, type Boss, type Box, type Bullet, type Capsule, type Enemy, type EnemyKind,
  type Particle, type Shot, type SoundName, type Squad,
} from './types';

const OPTION_SPACING = 14;
const SPAWN_X = WIDTH + 16;
const EXTRA_LIFE_EVERY = 20000;

const ENEMY_STATS: Record<EnemyKind, { hp: number; hw: number; hh: number; score: number }> = {
  fan: { hp: 1, hw: 6, hh: 6, score: 100 },
  rusher: { hp: 1, hw: 7, hh: 5, score: 150 },
  carrier: { hp: 2, hw: 7, hh: 6, score: 200 },
  turret: { hp: 2, hw: 7, hh: 5, score: 200 },
};

export const BOSS_CORE_HP = 24;
const BOSS_PLATE_HP = 5;
/** Horizontal offsets, from the boss centre, of the plates shielding the core. */
export const BOSS_PLATE_X = [-26, -18, -10];
/** Half height of the channel leading to the core. */
export const BOSS_CHANNEL = 6;

/**
 * The whole game simulation. It has no DOM, canvas or audio dependencies, so it can be
 * stepped headlessly in tests; the renderer reads its state and `sounds` is drained by the shell.
 */
export class World {
  /** Drawn position of the ship, plus its deliberately small hitbox. */
  player: Box = { x: 60, y: PLAY_HEIGHT / 2, hw: 6, hh: 3 };
  loadout = newLoadout();
  /** Recent ship positions, newest first. Options follow this path. */
  trail: { x: number; y: number }[] = [];
  shots: Shot[] = [];
  bullets: Bullet[] = [];
  enemies: Enemy[] = [];
  capsules: Capsule[] = [];
  particles: Particle[] = [];
  boss?: Boss;

  distance = 0;
  score = 0;
  lives = START_LIVES;
  /** Times the stage has been cleared; raises enemy fire rate and bullet speed. */
  loop = 0;
  invulnerable = INVULNERABLE_STEPS;
  /** Steps until the ship returns, or 0 while it is alive. */
  respawning = 0;
  gameOver = false;
  tick = 0;
  sounds: SoundName[] = [];

  private nextSpawn = 0;
  private fireCooldown = 0;
  private missileCooldown = 0;
  private nextExtraLife = EXTRA_LIFE_EVERY;

  constructor(readonly stage: Stage, private random: () => number = Math.random) {
    this.resetTrail();
  }

  step(input: InputState): void {
    if (this.gameOver) return;
    this.tick++;
    if (this.respawning > 0) {
      if (--this.respawning === 0) this.respawn();
    } else {
      this.updatePlayer(input);
    }
    this.advanceStage();
    this.updateShots();
    this.updateEnemies();
    this.updateBoss();
    this.updateBullets();
    this.updateCapsules();
    this.updateParticles();
    if (this.respawning === 0) this.checkPlayerHit();
    this.removeDead();
  }

  /** Positions of the active options. */
  options(): { x: number; y: number }[] {
    return Array.from(
      { length: this.loadout.options },
      (_, i) => this.trail[(i + 1) * OPTION_SPACING] ?? this.player,
    );
  }

  /** Playable vertical range at a screen x. */
  gapAt(x: number): { top: number; bottom: number } {
    const { floor, ceiling } = terrainAt(this.stage, this.distance + x - WIDTH);
    return { top: ceiling, bottom: PLAY_HEIGHT - floor };
  }

  // --- player ---

  private updatePlayer(input: InputState): void {
    const p = this.player;
    if (this.invulnerable > 0) this.invulnerable--;
    let dx = Number(input.held('right')) - Number(input.held('left'));
    let dy = Number(input.held('down')) - Number(input.held('up'));
    if (dx && dy) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }
    const speed = 1.3 + this.loadout.speed * 0.45;
    const x = Math.min(WIDTH - 12, Math.max(12, p.x + dx * speed));
    const y = Math.min(PLAY_HEIGHT - 4, Math.max(4, p.y + dy * speed));
    if (x !== p.x || y !== p.y) {
      p.x = x;
      p.y = y;
      // Recorded only while moving, so options hold formation when the ship stops.
      this.trail.unshift({ x, y });
      this.trail.pop();
    }

    if (input.pressed('power') && activatePowerUp(this.loadout)) this.sounds.push('power');

    this.fireCooldown--;
    this.missileCooldown--;
    if (!input.held('fire')) return;
    const muzzles = [p, ...this.options()];
    if (this.fireCooldown <= 0) {
      const { weapon } = this.loadout;
      this.fireCooldown = weapon === 'laser' ? 16 : 9;
      this.sounds.push(weapon === 'laser' ? 'laser' : 'shot');
      for (const m of muzzles) {
        if (weapon === 'laser') {
          this.addShot({ kind: 'laser', x: m.x + 20, y: m.y, hw: 14, hh: 1.5, vx: 9, vy: 0, damage: 2 });
        } else {
          this.addShot({ kind: 'normal', x: m.x + 10, y: m.y, hw: 4, hh: 1.5, vx: 6, vy: 0, damage: 1 });
          if (weapon === 'double') {
            this.addShot({ kind: 'double', x: m.x + 6, y: m.y - 3, hw: 3, hh: 3, vx: 4.2, vy: -4.2, damage: 1 });
          }
        }
      }
    }
    if (this.loadout.missile && this.missileCooldown <= 0) {
      this.missileCooldown = 40;
      for (const m of muzzles) {
        this.addShot({ kind: 'missile', x: m.x, y: m.y + 4, hw: 3, hh: 2, vx: 1.6, vy: 2.2, damage: 2 });
      }
    }
  }

  private addShot(shot: Omit<Shot, 'dead' | 'struck'>): void {
    this.shots.push({ ...shot, dead: false, struck: new Set() });
  }

  private checkPlayerHit(): void {
    const p = this.player;
    for (const c of this.capsules) {
      if (!c.dead && overlaps({ ...p, hw: 11, hh: 8 }, c)) {
        c.dead = true;
        collectCapsule(this.loadout);
        this.addScore(500);
        this.sounds.push('capsule');
      }
    }
    if (this.invulnerable > 0) return;

    const gap = this.gapAt(p.x);
    if (p.y - p.hh < gap.top || p.y + p.hh > gap.bottom || (this.boss && overlaps(p, this.boss))) {
      this.killPlayer(); // Shields don't stop terrain or the boss hull.
      return;
    }
    const shielded = this.loadout.shield > 0;
    const hull = shielded ? { ...p, hw: 12, hh: 9 } : p;
    for (const threat of [...this.bullets, ...this.enemies] as (Bullet | Enemy)[]) {
      if (threat.dead || !overlaps(hull, threat)) continue;
      if (this.loadout.shield > 0) {
        this.loadout.shield--;
        this.sounds.push('hit');
        if ('hp' in threat) this.damageEnemy(threat, 99);
        else threat.dead = true;
      } else if (!shielded) {
        this.killPlayer();
        return;
      }
    }
  }

  private killPlayer(): void {
    this.explode(this.player.x, this.player.y, 40, '#ffd27a');
    this.sounds.push('death');
    this.loadout = newLoadout();
    this.lives--;
    if (this.lives <= 0) this.gameOver = true;
    else this.respawning = RESPAWN_STEPS;
  }

  /** Go back to the last checkpoint with an empty screen. */
  private respawn(): void {
    this.startFrom(lastCheckpoint(this.stage, this.distance));
    this.player.x = 60;
    this.player.y = PLAY_HEIGHT / 2;
    this.invulnerable = INVULNERABLE_STEPS;
    this.resetTrail();
  }

  private startFrom(distance: number): void {
    this.distance = distance;
    const next = this.stage.spawns.findIndex((s) => s.at >= distance);
    this.nextSpawn = next === -1 ? this.stage.spawns.length : next;
    this.shots = [];
    this.bullets = [];
    this.enemies = [];
    this.capsules = [];
    this.boss = undefined;
  }

  private resetTrail(): void {
    const { x, y } = this.player;
    this.trail = Array.from({ length: OPTION_SPACING * 4 + 1 }, () => ({ x, y }));
  }

  // --- stage ---

  /** Distance scrolled per step right now; zero during the boss fight. */
  get scroll(): number {
    return this.distance < this.stage.length ? SCROLL_SPEED : 0;
  }

  private advanceStage(): void {
    this.distance += this.scroll;
    const { spawns } = this.stage;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn].at <= this.distance) {
      this.spawn(spawns[this.nextSpawn++]);
    }
    if (this.distance >= this.stage.length && !this.boss) {
      this.boss = {
        x: WIDTH + 50, y: PLAY_HEIGHT / 2, hw: 34, hh: 28,
        hp: BOSS_CORE_HP, plates: BOSS_PLATE_X.map(() => BOSS_PLATE_HP), age: 0,
      };
    }
  }

  private spawn({ kind, y = PLAY_HEIGHT / 2, count = 1, onCeiling = false }: Spawn): void {
    const { hp, hw, hh } = ENEMY_STATS[kind];
    const squad: Squad | undefined = count > 1 ? { size: count, killed: 0 } : undefined;
    for (let i = 0; i < count; i++) {
      this.enemies.push({
        kind, hp, hw, hh, squad, onCeiling,
        x: SPAWN_X + i * 20, y, baseY: y, vx: 0, vy: 0, age: -i * 8, dead: false,
      });
    }
  }

  // --- enemies ---

  private updateEnemies(): void {
    for (const e of this.enemies) {
      e.age++;
      switch (e.kind) {
        case 'fan':
          e.x -= 1.8;
          e.y = e.baseY + Math.sin(e.age * 0.06) * 24;
          break;
        case 'rusher':
          // Line up with the ship, then charge.
          if (e.x > WIDTH * 0.7) {
            e.x -= 1.3;
            e.y += Math.sign(this.player.y - e.y) * Math.min(0.9, Math.abs(this.player.y - e.y));
          } else {
            e.vx = Math.max(-4.5, e.vx - 0.12);
            e.x += e.vx;
          }
          break;
        case 'carrier':
          e.x -= 1;
          e.y = e.baseY + Math.sin(e.age * 0.03) * 12;
          break;
        case 'turret': {
          e.x -= this.scroll;
          const gap = this.gapAt(e.x);
          e.y = e.onCeiling ? gap.top + e.hh : gap.bottom - e.hh;
          break;
        }
      }
      this.maybeShoot(e);
      if (e.x < -20) e.dead = true;
    }
  }

  private maybeShoot(e: Enemy): void {
    if (e.x > WIDTH - 8 || e.x < this.player.x + 40 || this.respawning > 0) return;
    const chance = e.kind === 'turret' ? 0.011 : e.kind === 'rusher' ? 0 : 0.0025;
    if (this.random() < chance * (1 + this.loop * 0.5)) this.fireAtPlayer(e.x, e.y);
  }

  private fireAtPlayer(x: number, y: number): void {
    const angle = Math.atan2(this.player.y - y, this.player.x - x);
    const speed = 1.7 + this.loop * 0.3;
    this.addBullet(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  private addBullet(x: number, y: number, vx: number, vy: number, hw = 2, hh = 2): void {
    this.bullets.push({ x, y, vx, vy, hw, hh, dead: false });
  }

  private damageEnemy(e: Enemy, damage: number): void {
    e.hp -= damage;
    if (e.hp > 0) {
      this.sounds.push('hit');
      return;
    }
    e.dead = true;
    this.addScore(ENEMY_STATS[e.kind].score);
    this.explode(e.x, e.y, 12, '#ff9b54');
    this.sounds.push('explode');
    const squadWiped = e.squad && ++e.squad.killed === e.squad.size;
    if (e.kind === 'carrier' || squadWiped) {
      this.capsules.push({ x: e.x, y: e.y, hw: 6, hh: 5, dead: false });
    }
  }

  // --- boss ---

  private updateBoss(): void {
    const b = this.boss;
    if (!b) return;
    b.age++;
    const restX = WIDTH - 56;
    if (b.x > restX) {
      b.x -= 0.8;
      return;
    }
    b.y = PLAY_HEIGHT / 2 + Math.sin((b.age - 130) * 0.018) * 56;
    if (this.respawning > 0) return;
    if (b.age % Math.max(50, 80 - this.loop * 10) === 0) {
      for (const dy of [-24, -12, 12, 24]) this.addBullet(b.x - 34, b.y + dy, -3.2, 0, 8, 1.5);
      this.sounds.push('laser');
    }
    if (b.age % 130 === 0) this.fireAtPlayer(b.x - 34, b.y);
  }

  /** The hull absorbs everything except shots down the central channel. */
  private hitBoss(b: Boss, shot: Shot): void {
    const front = shot.x + shot.hw;
    if (Math.abs(shot.y - b.y) <= BOSS_CHANNEL) {
      const plate = b.plates.findIndex((hp) => hp > 0);
      const targetX = b.x + (plate === -1 ? 0 : BOSS_PLATE_X[plate]);
      if (front < targetX) return; // Still travelling down the channel.
      if (plate === -1) b.hp -= shot.damage;
      else b.plates[plate] -= shot.damage;
      this.sounds.push('hit');
      this.explode(targetX, shot.y, 3, '#7ad7ff');
    }
    shot.dead = true;
    if (b.hp <= 0) this.defeatBoss(b);
  }

  private defeatBoss(b: Boss): void {
    for (let i = 0; i < 5; i++) {
      this.explode(b.x + (this.random() - 0.5) * 60, b.y + (this.random() - 0.5) * 50, 25, '#ffd27a');
    }
    this.addScore(10000);
    this.sounds.push('clear');
    this.loop++;
    this.startFrom(0);
    this.invulnerable = INVULNERABLE_STEPS;
  }

  // --- projectiles, pickups, effects ---

  private updateShots(): void {
    for (const s of this.shots) {
      s.x += s.vx;
      s.y += s.vy;
      const gap = this.gapAt(s.x);
      if (s.kind === 'missile') {
        // Fall to the ground, then run along it.
        if (s.y + s.hh >= gap.bottom) {
          s.y = gap.bottom - s.hh;
          s.vx = 3;
        }
      } else if (s.y < gap.top || s.y > gap.bottom) {
        s.dead = true;
      }
      if (s.x - s.hw > WIDTH || s.y < -8) s.dead = true;
      if (s.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || s.struck.has(e) || e.x > WIDTH + 4 || !overlaps(s, e)) continue;
        s.struck.add(e);
        this.damageEnemy(e, s.damage);
        if (s.kind !== 'laser') {
          s.dead = true;
          break;
        }
      }
      if (!s.dead && this.boss && overlaps(s, this.boss)) {
        this.hitBoss(this.boss, s);
        if (!this.boss) return; // Defeated: every list was just reset.
      }
    }
  }

  private updateBullets(): void {
    for (const b of this.bullets) {
      b.x += b.vx;
      b.y += b.vy;
      const gap = this.gapAt(b.x);
      if (b.x < -10 || b.x > WIDTH + 10 || b.y < gap.top || b.y > gap.bottom) b.dead = true;
    }
  }

  private updateCapsules(): void {
    for (const c of this.capsules) {
      c.x -= SCROLL_SPEED;
      if (c.x < -10) c.dead = true;
    }
  }

  private updateParticles(): void {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    }
  }

  private explode(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2;
      const speed = this.random() * 2;
      this.particles.push({
        x, y, color, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 12 + this.random() * 20,
      });
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score >= this.nextExtraLife) {
      this.nextExtraLife += EXTRA_LIFE_EVERY;
      this.lives++;
      this.sounds.push('power');
    }
  }

  private removeDead(): void {
    const alive = (o: { dead: boolean }) => !o.dead;
    this.shots = this.shots.filter(alive);
    this.bullets = this.bullets.filter(alive);
    this.enemies = this.enemies.filter(alive);
    this.capsules = this.capsules.filter(alive);
    this.particles = this.particles.filter((p) => p.life > 0);
  }
}

import {
  BASE_UI_WIDTH, INSET, INVULNERABLE_STEPS, PLAY_HEIGHT, RESPAWN_STEPS, ROOM, SCROLL_SPEED, START_LIVES, WIDTH,
} from '../config';
import type { InputState } from '../engine/input';
import { BOSSES } from './bosses';
import {
  BONUS_STEPS, type Dylan, DYLAN_BONUS, DYLAN_ENTERS, DYLAN_HP, DYLAN_INTRO, DYLAN_LEAVES, DYLAN_THROWS,
} from './dylan';
import { HEROES, type Hero } from './heroes';
import { activatePowerUp, BURGERS, collectToken, loseUpgrades, newLoadout, turboBoost, SHIELD_HITS } from './powerups';
import { JUICE, lookFor } from './cast';
import { lastCheckpoint, terrainAt, type Spawn, type Stage } from './stage';
import {
  overlaps, type Boss, type Box, type Bullet, type BulletLook, type Enemy, type EnemyKind,
  type Particle, type Puff, type Shot, type SoundName, type Squad, type Token,
} from './types';

const ANNOUNCE_STEPS = 150;
const PIG_SPEED = 1.5 * ROOM;
/** A thumb can move the pig faster than the keys, so that it keeps up. */
const TOUCH_SPEED = 3.25 * ROOM;
/** Furthest the pig may lag behind the thumb, in px. */
const MAX_OWED = 24;
const TRAIL_STEP = PIG_SPEED;
const PIGLET_SPACING = 14;
const spawnX = () => WIDTH + 16;
/** Where a boss hovers. Wide screens bring it in a little, clear of a phone's buttons. */
export const bossRestX = () => WIDTH - 56 - (WIDTH - BASE_UI_WIDTH * ROOM) * 0.35;
const EXTRA_LIFE_EVERY = 20000;

const ENEMY_STATS: Record<EnemyKind, { hp: number; hw: number; hh: number; score: number }> = {
  fan: { hp: 1, hw: 7, hh: 7, score: 100 },
  rusher: { hp: 1, hw: 8, hh: 5, score: 150 },
  carrier: { hp: 2, hw: 7, hh: 9, score: 200 },
  turret: { hp: 2, hw: 7, hh: 8, score: 200 },
};

/** Times the boss is fought in each level. Beating it the last time ends the level. */
export const FIGHTS_PER_LEVEL = 3;
/** Earlier fights are much lighter than the one that ends the level. */
const BOSS_FIGHT = {
  visit: { hp: 12, plateHp: 4, score: 2000, throwEvery: 150, poops: [-26, 26] },
  finale: { hp: 110, plateHp: 14, score: 20000, throwEvery: 110, poops: [] },
  final: { hp: 36, plateHp: 6, score: 10000, throwEvery: 120, poops: [-26, -13, 13, 26] },
};
/** Points needed, from the start of a level or the last fight, to bring the boss on. */
const FIGHT_EVERY = 4000;
/** Steps for the terrain to sink away for a fight, or rise back afterwards. */
const TERRAIN_SHIFT_STEPS = 90;
/** Horizontal offsets, from the boss centre, of the teeth (plates) shielding the tongue (core). */
export const BOSS_PLATE_X = [-14, -4, 6];
const BOSS_CORE_X = 12;
/** Half height of the mouth, the only place a boss can be hurt. */
export const BOSS_CHANNEL = 9;
/** Steps after the boss appears between which it introduces itself. It fights once finished. */
const TALK_FROM = 75;
/** Steps a beaten boss takes to swell up and pop. */
const POP_AFTER = { visit: 75, final: 130 };
const PARTY_COLORS = ['#ff5fc4', '#ffe81f', '#6ff2d6', '#ff8a1f', '#b06bff', '#7cf06a', '#ffffff'];
export const UPGRADE_STEPS = 100;
export const FLASH_STEPS = 14;
/** Steps the shield bubble wobbles after a knock. */
export const SHIELD_JOLT_STEPS = 24;
/** Steps Dad stays up cheering after a boss is beaten. */
export const CHEER_STEPS = 180;
/** Where the finale's straw ends, relative to the boss, and the angles it sprays at, below straight ahead. */
const STRAW = { x: -20, y: -58 };
const SPRAY_ANGLES = [-0.1, 0.2, 0.5, 0.8, 1.1];

/** Longer lines get longer to be read out. */
function talkUntil(boss: Boss): number {
  return TALK_FROM + Math.max(260, BOSSES[boss.name].line.length * 5);
}

/** How much fight a boss has left, teeth included, from 1 down to 0. */
export function bossHealth({ hp, plates, maxHealth }: Boss): number {
  return plates.reduce((sum, plate) => sum + Math.max(0, plate), Math.max(0, hp)) / maxHealth;
}

/** How far through swelling up a beaten boss is, from 0 to 1. */
export function popProgress({ defeated = 0, final }: Boss): number {
  return defeated / POP_AFTER[final ? 'final' : 'visit'];
}

export function isBossTalking(boss: Boss): boolean {
  return boss.age >= TALK_FROM && boss.age < talkUntil(boss);
}

/**
 * The whole game simulation. It has no DOM, canvas or audio dependencies, so it can be
 * stepped headlessly in tests; the renderer reads its state and `sounds` is drained by the shell.
 */
export class World {
  /** The pig's position, plus a hitbox deliberately smaller than the drawing. */
  private viewWidth = WIDTH;
  player: Box = { x: 60, y: PLAY_HEIGHT / 2, hw: 7, hh: 5 };
  loadout = newLoadout();
  /** Recent pig positions, newest first. Piglets follow this path. */
  trail: { x: number; y: number }[] = [];
  shots: Shot[] = [];
  bullets: Bullet[] = [];
  enemies: Enemy[] = [];
  tokens: Token[] = [];
  particles: Particle[] = [];
  puffs: Puff[] = [];
  boss?: Boss;
  dylan?: Dylan;
  /** Where Dylan was beaten, while the bonus is on show. */
  bonus?: { x: number; y: number; age: number };

  distance = 0;
  score = 0;
  lives = START_LIVES;
  /** Steps left to show the level number for. */
  announcing = ANNOUNCE_STEPS;
  /** Steps left of the sweep that upgrades the graphics. */
  upgrading = 0;
  /** Who the player is. Only changes how things look and what they're called. */
  hero: Hero = 'pig';
  /** Steps left of the shield bubble wobbling. */
  shieldJolt = 0;
  /** Steps left of Dad cheering. */
  cheering = 0;
  /** Steps left of the flash as a boss pops. */
  flash = 0;
  /** Times all the stages have been cleared; raises enemy fire rate and bullet speed. */
  loop = 0;
  invulnerable = INVULNERABLE_STEPS;
  /** Steps until the pig returns, or 0 while it is alive. */
  respawning = 0;
  gameOver = false;
  tick = 0;
  /** Sounds since last drained; 'taunt', 'cheer' and 'dylan' ask for the boss's, Dad's or Dylan's line to be spoken. */
  sounds: (SoundName | 'taunt' | 'cheer' | 'dylan')[] = [];

  /** Terrain height multiplier: sinks to 0 to clear the stage for the boss. */
  private terrainLevel = 1;
  private nextFightScore = FIGHT_EVERY;
  /** Boss fights won so far in this level. */
  private fightsWon = 0;
  stageIndex = 0;
  private nextSpawn = 0;
  /** Thumb movement the pig hasn't caught up with yet. */
  private owed = { x: 0, y: 0 };
  private fireCooldown = 0;
  private ringCooldown = 0;
  private nextToot = 120;
  private nextExtraLife = EXTRA_LIFE_EVERY;
  /** Steps of ordinary play until Dylan turns up. */
  dylanIn: number;

  constructor(readonly stages: Stage[], private random: () => number = Math.random) {
    this.resetTrail();
    this.dylanIn = this.dylanDelay();
  }

  get stage(): Stage {
    return this.stages[this.stageIndex];
  }

  /** Level number shown to the player, which keeps counting up as the stages repeat. */
  get level(): number {
    const levels = this.stages.filter((stage) => !stage.finale).length;
    return this.loop * levels + Math.min(this.stageIndex + 1, levels);
  }

  /** Art style: it gets fancier every level, and stays at its best from then on. */
  get graphics(): 1 | 2 | 3 {
    if (this.loop > 0 || this.stageIndex > 1) return 3;
    return this.stageIndex === 1 ? 2 : 1;
  }

  /** What to call the current stage on screen. */
  get stageTitle(): string {
    return this.stage.finale ? 'FINAL BOSS' : `LEVEL ${this.level}`;
  }

  private get fights(): number {
    return this.stage.finale ? 1 : FIGHTS_PER_LEVEL;
  }

  private bossRules(final: boolean) {
    return BOSS_FIGHT[this.stage.finale ? 'finale' : final ? 'final' : 'visit'];
  }

  step(input: InputState): void {
    if (this.gameOver) return;
    this.fitView();
    if (this.dylan && this.dylan.age < DYLAN_INTRO) {
      this.introduceDylan(this.dylan);
      return; // Everything else stands still.
    }
    this.tick++;
    if (this.announcing > 0) this.announcing--;
    if (this.upgrading > 0) this.upgrading--;
    if (this.flash > 0) this.flash--;
    if (this.cheering > 0) this.cheering--;
    if (this.shieldJolt > 0) this.shieldJolt--;
    if (this.respawning > 0) {
      if (--this.respawning === 0) this.respawn();
    } else {
      this.updatePlayer(input);
    }
    this.advanceStage();
    this.updateShots();
    this.updateEnemies();
    this.updateBoss();
    this.updateDylan();
    this.updateBullets();
    this.updateTokens();
    this.updateParticles();
    this.updatePuffs();
    if (this.respawning === 0) this.checkPlayerHit();
    this.removeDead();
  }

  /**
   * When the screen changes shape, as when a phone is turned, add or remove room on the left.
   * Everything moves together, so nothing jumps into anything else.
   */
  private fitView(): void {
    const change = WIDTH - this.viewWidth;
    if (!change) return;
    this.viewWidth = WIDTH;
    const { player, trail, shots, bullets, enemies, tokens, particles, puffs, boss, dylan, bonus } = this;
    for (const thing of [player, ...trail, ...shots, ...bullets, ...enemies, ...tokens, ...particles, ...puffs]) thing.x += change;
    for (const thing of [boss, dylan, bonus]) if (thing) thing.x += change;
    // A moment to get their bearings.
    this.invulnerable = Math.max(this.invulnerable, 60);
  }

  /** Positions of the active piglets. */
  piglets(): { x: number; y: number }[] {
    return Array.from(
      { length: this.loadout.piglets },
      (_, i) => this.trail[(i + 1) * PIGLET_SPACING] ?? this.player,
    );
  }

  /** Playable vertical range at a screen x. */
  gapAt(x: number): { top: number; bottom: number } {
    const { floor, ceiling } = terrainAt(this.stage, this.distance + x - WIDTH);
    return { top: ceiling * this.terrainLevel, bottom: PLAY_HEIGHT - floor * this.terrainLevel };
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
    dx *= PIG_SPEED;
    dy *= PIG_SPEED;
    const { owed } = this;
    if (input.drag) {
      owed.x += input.drag.x;
      owed.y += input.drag.y;
    }
    const distance = Math.hypot(owed.x, owed.y);
    if (distance > 0) {
      const step = Math.min(1, TOUCH_SPEED / distance);
      dx = owed.x * step;
      dy = owed.y * step;
      // Forget what's left of a very fast swipe, or the pig would drift on after the thumb.
      const keep = Math.min(1 - step, MAX_OWED / distance);
      owed.x *= keep;
      owed.y *= keep;
    }
    const x = Math.min(WIDTH - 18 - INSET.right * ROOM, Math.max(18 + INSET.left * ROOM, p.x + dx));
    const y = Math.min(PLAY_HEIGHT - 12, Math.max(12, p.y + dy));
    // Don't save up movement into the edge of the screen, so coming back is immediate.
    if (x !== p.x + dx) owed.x = 0;
    if (y !== p.y + dy) owed.y = 0;
    p.x = x;
    p.y = y;
    this.extendTrail();

    if (input.pressed('power') && activatePowerUp(this.loadout)) {
      this.sounds.push('power');
      if (this.loadout.shield === SHIELD_HITS) this.shieldJolt = SHIELD_JOLT_STEPS;
    }

    // A gentle trail, with a proper toot every few seconds.
    if (this.tick % 22 === 0) this.puff(1, 3);
    if (--this.nextToot <= 0) {
      this.nextToot = 200 + this.random() * 260;
      this.puff(4, 5);
      this.sounds.push('toot');
    }

    this.fireCooldown--;
    this.ringCooldown--;
    if (!input.held('fire')) return;
    const throwers = [p, ...this.piglets()];
    if (this.fireCooldown <= 0) {
      const { damage, cooldown, hw, hh, fries } = BURGERS[this.loadout.burger];
      const { rate, flight } = turboBoost(this.loadout.turbo);
      this.fireCooldown = Math.round(cooldown / rate);
      this.sounds.push('shot');
      for (const t of throwers) {
        const x = t.x + 14;
        this.addShot({ kind: 'burger', x, y: t.y, hw, hh, vx: 5 * ROOM * flight, vy: 0, damage });
        if (!fries) continue;
        for (const direction of [-1, 1]) {
          this.addShot({
            kind: 'fry', x, y: t.y + direction * 5, hw: 4, hh: 4, vx: 3.8 * flight, vy: 3.8 * flight * direction, damage: 1.5,
          });
        }
      }
    }
    if (this.loadout.rings && this.ringCooldown <= 0) {
      this.ringCooldown = 40;
      for (const t of throwers) {
        this.addShot({ kind: 'ring', x: t.x, y: t.y + 6, hw: 4, hh: 4, vx: 1.6, vy: 2.2, damage: 2 });
      }
    }
  }

  /** Record the pig's path in even steps, only while moving, so piglets hold formation at any speed. */
  private extendTrail(): void {
    const { x, y } = this.player;
    const from = this.trail[0];
    const distance = Math.hypot(x - from.x, y - from.y);
    if (distance < 1) return;
    const points = Math.max(1, Math.round(distance / TRAIL_STEP));
    for (let i = 1; i <= points; i++) {
      this.trail.unshift({ x: from.x + ((x - from.x) * i) / points, y: from.y + ((y - from.y) * i) / points });
      this.trail.pop();
    }
  }

  private addShot(shot: Omit<Shot, 'dead' | 'level'>): void {
    this.shots.push({ ...shot, level: this.loadout.burger, dead: false });
  }

  private checkPlayerHit(): void {
    const p = this.player;
    for (const c of this.tokens) {
      if (!c.dead && overlaps({ ...p, hw: 14, hh: 11 }, c)) {
        c.dead = true;
        collectToken(this.loadout);
        this.addScore(500);
        this.sounds.push('token', 'blast');
        this.puff(14, 9);
      }
    }
    if (this.invulnerable > 0) return;

    const gap = this.gapAt(p.x);
    if (p.y - p.hh < gap.top || p.y + p.hh > gap.bottom || (this.boss && overlaps(p, this.boss))) {
      this.killPlayer(); // Shields don't stop terrain or the boss hull.
      return;
    }
    const shielded = this.loadout.shield > 0;
    const hull = shielded ? { ...p, hw: 15, hh: 12 } : p;
    for (const threat of [...this.bullets, ...this.enemies] as (Bullet | Enemy)[]) {
      if (threat.dead || !overlaps(hull, threat)) continue;
      if (this.loadout.shield > 0) {
        this.loadout.shield--;
        this.shieldJolt = SHIELD_JOLT_STEPS;
        this.sounds.push('hit');
        // The last knock bursts the bubble.
        if (this.loadout.shield === 0) for (const color of ['#b8f6ff', '#ff9fe0', '#ffffff']) this.explode(p.x, p.y, 14, color, 1.6);
        if ('hp' in threat) this.damageEnemy(threat, 99);
        else threat.dead = true;
      } else if (!shielded) {
        this.killPlayer();
        return;
      }
    }
  }

  private killPlayer(): void {
    this.explode(this.player.x, this.player.y, 40, HEROES[this.hero].splat);
    this.sounds.push('death');
    loseUpgrades(this.loadout);
    this.lives--;
    if (this.lives <= 0) this.gameOver = true;
    else this.respawning = RESPAWN_STEPS;
  }

  /** Go back to the last checkpoint with an empty screen, or carry on the fight if the boss is here. */
  private respawn(): void {
    if (this.boss) this.clearField();
    else this.startFrom(lastCheckpoint(this.stage, this.distance));
    this.player.x = 60;
    this.player.y = PLAY_HEIGHT / 2;
    this.invulnerable = INVULNERABLE_STEPS;
    this.resetTrail();
  }

  private startFrom(distance: number): void {
    this.distance = distance;
    const next = this.stage.spawns.findIndex((s) => s.at >= distance);
    this.nextSpawn = next === -1 ? this.stage.spawns.length : next;
    this.boss = undefined;
    this.clearField();
  }

  private clearField(): void {
    this.shots = [];
    this.bullets = [];
    this.enemies = [];
    this.tokens = [];
    this.dylan = undefined;
  }

  private resetTrail(): void {
    this.owed = { x: 0, y: 0 };
    const { x, y } = this.player;
    this.trail = Array.from({ length: PIGLET_SPACING * 4 + 1 }, () => ({ x, y }));
  }

  // --- stage ---

  /** Distance scrolled per step right now; zero during a boss fight. */
  get scroll(): number {
    return this.distance < this.stage.length && !this.boss ? SCROLL_SPEED : 0;
  }

  private advanceStage(): void {
    this.distance += this.scroll;
    const { spawns } = this.stage;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn].at <= this.distance) {
      this.spawn(spawns[this.nextSpawn++]);
    }
    this.shiftTerrain();
    if (this.boss || this.dylan || this.respawning > 0) return;
    // A slow scorer still meets the boss, at even distances through the level.
    const latest = (this.stage.length * (this.fightsWon + 1)) / this.fights;
    if (this.score >= this.nextFightScore || this.distance >= latest) this.summonBoss();
  }

  private summonBoss(): void {
    const fight = this.fightsWon + 1;
    const final = fight === this.fights;
    const { hp, plateHp } = this.bossRules(final);
    this.boss = {
      name: this.stage.boss,
      x: WIDTH + 50, y: PLAY_HEIGHT / 2, hw: 34, hh: 30, hp, maxHp: hp, fight, final,
      maxHealth: hp + plateHp * BOSS_PLATE_X.length,
      plates: BOSS_PLATE_X.map(() => plateHp), age: 0,
    };
    // Turrets would be stranded when their ground sinks away.
    for (const e of this.enemies) {
      if (e.kind !== 'turret') continue;
      e.dead = true;
      this.explode(e.x, e.y, 14, JUICE[e.look]);
    }
  }

  private shiftTerrain(): void {
    const change = (this.boss ? -1 : 1) / TERRAIN_SHIFT_STEPS;
    this.terrainLevel = Math.min(1, Math.max(0, this.terrainLevel + change));
    if (this.boss || this.terrainLevel === 1) return;
    // Nudge the pig clear as the ground rises back.
    const p = this.player;
    const { top, bottom } = this.gapAt(p.x);
    p.y = Math.min(bottom - p.hh - 3, Math.max(top + p.hh + 3, p.y));
  }

  private spawn({ kind, y = PLAY_HEIGHT / 2, count = 1, onCeiling = false }: Spawn): void {
    const { hp, hw, hh } = ENEMY_STATS[kind];
    const look = lookFor(this.stage.cast, kind, this.nextSpawn, onCeiling);
    const squad: Squad | undefined = count > 1 ? { size: count, killed: 0 } : undefined;
    for (let i = 0; i < count; i++) {
      this.enemies.push({
        kind, look, hp, hw, hh, squad, onCeiling,
        x: spawnX() + i * 20, y, baseY: y, vx: 0, vy: 0, age: -i * 8, dead: false,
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
          // Line up with the pig, then charge.
          if (e.x > WIDTH * 0.7) {
            e.x -= 1.3;
            e.y += Math.sign(this.player.y - e.y) * Math.min(0.9, Math.abs(this.player.y - e.y));
          } else {
            e.vx = Math.max(-3.6, e.vx - 0.09);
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
    // Enemies take longer to cross a roomier screen, so they shoot less often.
    const chance = e.kind === 'turret' ? 0.0055 : e.kind === 'rusher' ? 0 : 0.0012;
    if (this.random() < chance * (1 + this.loop * 0.5)) this.fireAtPlayer(e.x, e.y);
  }

  private fireAtPlayer(x: number, y: number, look: BulletLook = 'seed', size = 2.5): void {
    const angle = Math.atan2(this.player.y - y, this.player.x - x);
    const speed = 1.4 + this.loop * 0.3;
    this.addBullet(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, look, size, size);
  }

  private addBullet(x: number, y: number, vx: number, vy: number, look: BulletLook, hw: number, hh: number): void {
    this.bullets.push({ x, y, vx, vy, look, hw, hh, dead: false });
  }

  private damageEnemy(e: Enemy, damage: number): void {
    e.hp -= damage;
    if (e.hp > 0) {
      this.sounds.push('hit');
      return;
    }
    e.dead = true;
    this.addScore(ENEMY_STATS[e.kind].score);
    this.explode(e.x, e.y, 14, JUICE[e.look]);
    this.sounds.push('explode');
    const squadWiped = e.squad && ++e.squad.killed === e.squad.size;
    if (e.kind === 'carrier' || squadWiped) {
      this.tokens.push({ x: e.x, y: e.y, hw: 7, hh: 7, dead: false });
    }
  }

  // --- boss ---

  private updateBoss(): void {
    const b = this.boss;
    if (!b) return;
    b.age++;
    if (b.defeated !== undefined) {
      this.popBoss(b, ++b.defeated);
      return;
    }
    if (b.age === TALK_FROM) this.sounds.push('taunt');
    const restX = bossRestX();
    if (b.x > restX) {
      b.x -= 0.8;
      return;
    }
    const fighting = b.age - talkUntil(b);
    if (fighting < 0) return;
    b.y = PLAY_HEIGHT / 2 + Math.sin(fighting * 0.008) * 45;
    if (this.respawning > 0) return;
    const { throwEvery, poops } = this.bossRules(b.final);
    if (b.age % Math.max(60, throwEvery - this.loop * 15) === 0) {
      for (const dy of poops) this.addBullet(b.x - 34, b.y + dy, -2.5, 0, BOSSES[b.name].throws, 5, 4);
      if (this.stage.finale) this.sprayFarts(b);
      this.sounds.push('toot');
    }
    if (b.age % 160 === 0) {
      this.fireAtPlayer(b.x - 24, b.y, BOSSES[b.name].lobs, 4);
      this.sounds.push('spit');
    }
  }

  /** A fan of farts from the end of the straw, with gaps to slip through. */
  private sprayFarts(b: Boss): void {
    const speed = 1.7 + this.loop * 0.3;
    for (const angle of SPRAY_ANGLES) {
      this.addBullet(b.x + STRAW.x, b.y + STRAW.y, -Math.cos(angle) * speed, Math.sin(angle) * speed, BOSSES[b.name].throws, 5, 4);
    }
  }

  /** The body absorbs everything except shots into the mouth, and a boss can't be hurt while introducing itself. */
  private hitBoss(b: Boss, shot: Shot): void {
    if (b.defeated !== undefined) return;
    const front = shot.x + shot.hw;
    if (b.age >= talkUntil(b) && Math.abs(shot.y - b.y) <= BOSS_CHANNEL) {
      const plate = b.plates.findIndex((hp) => hp > 0);
      const targetX = b.x + (plate === -1 ? BOSS_CORE_X : BOSS_PLATE_X[plate]);
      if (front < targetX) return; // Still on its way into the mouth.
      if (plate === -1) b.hp -= shot.damage;
      else b.plates[plate] -= shot.damage;
      this.sounds.push('hit');
      this.explode(targetX, shot.y, 3, plate === -1 ? '#ff7a9c' : '#ffffff');
    }
    shot.dead = true;
    if (b.hp <= 0) this.defeatBoss(b);
  }

  private defeatBoss(b: Boss): void {
    b.defeated = 0;
    this.cheering = CHEER_STEPS;
    this.bullets = [];
    this.enemies = [];
    this.invulnerable = POP_AFTER.final + INVULNERABLE_STEPS;
    this.addScore(this.bossRules(b.final).score);
    this.sounds.push('blast', 'explode', 'cheer');
  }

  /** Small bangs all over a beaten boss, then a huge one. */
  private popBoss(b: Boss, age: number): void {
    const color = () => PARTY_COLORS[Math.floor(this.random() * PARTY_COLORS.length)];
    if (age % 6 === 0) this.explode(b.x + (this.random() - 0.5) * 70, b.y + (this.random() - 0.5) * 70, 9, color());
    if (age % 20 === 0) this.sounds.push(age % 40 ? 'toot' : 'explode');
    if (popProgress(b) < 1) return;
    this.flash = FLASH_STEPS;
    for (const party of PARTY_COLORS) this.explode(b.x, b.y, b.final ? 26 : 12, party, 3.2);
    this.explode(b.x, b.y, 40, BOSSES[b.name].splat, 2);
    this.sounds.push('clear', 'blast');
    this.nextFightScore = this.score + FIGHT_EVERY;
    if (b.final) this.nextStage();
    else {
      // A bonus pig, then carry on from the same spot in the level.
      this.fightsWon++;
      this.lives++;
      this.boss = undefined;
    }
    this.invulnerable = INVULNERABLE_STEPS;
  }

  private nextStage(): void {
    const before = this.graphics;
    this.fightsWon = 0;
    this.stageIndex = (this.stageIndex + 1) % this.stages.length;
    if (this.stageIndex === 0) {
      this.loop++;
      this.cheering = 0; // The win screen takes over.
    }
    this.announcing = ANNOUNCE_STEPS;
    if (this.graphics > before) {
      this.upgrading = UPGRADE_STEPS;
      this.sounds.push('power');
    }
    this.startFrom(0);
  }

  // --- Dylan ---

  /** 20 to 60 seconds. */
  private dylanDelay(): number {
    return 1200 + Math.floor(this.random() * 2400);
  }

  /** Slide in and say his piece, while everything else is frozen. */
  private introduceDylan(d: Dylan): void {
    d.age++;
    const left = 1 - Math.min(1, d.age / DYLAN_ENTERS);
    d.x = bossRestX() + left ** 2 * 130;
    if (d.age === DYLAN_ENTERS) this.sounds.push('dylan');
    // A moment to get going again.
    if (d.age === DYLAN_INTRO) this.invulnerable = Math.max(this.invulnerable, 60);
  }

  private updateDylan(): void {
    if (this.bonus && ++this.bonus.age > BONUS_STEPS) this.bonus = undefined;
    const d = this.dylan;
    if (!d) {
      if (this.boss || this.stage.finale || this.respawning > 0 || this.announcing > 0 || this.upgrading > 0) return;
      if (--this.dylanIn > 0) return;
      this.dylanIn = this.dylanDelay();
      this.dylan = { x: bossRestX() + 130, y: PLAY_HEIGHT / 2, hw: 20, hh: 34, hp: DYLAN_HP, age: 0, hurt: 0 };
      this.sounds.push('power');
      return;
    }
    d.age++;
    if (d.hurt > 0) d.hurt--;
    if (d.age > DYLAN_LEAVES) {
      d.x += 2.5;
      if (d.x > WIDTH + 60) this.dylan = undefined;
      return;
    }
    // Swagger about, staying clear of the ground.
    const t = d.age - DYLAN_INTRO;
    d.x = bossRestX() - (1 - Math.cos(t * 0.013)) * 45;
    const { top, bottom } = this.gapAt(d.x);
    const reach = Math.max(0, (bottom - top) / 2 - d.hh - 4);
    d.y += ((top + bottom) / 2 + Math.sin(t * 0.024) * Math.min(60, reach) - d.y) * 0.1;
    if (t % DYLAN_THROWS === DYLAN_THROWS / 2 && this.respawning === 0) {
      // They come in pairs.
      for (const dy of [-10, 10]) this.fireAtPlayer(d.x - 24, d.y + dy, 'nut', 4);
      this.sounds.push('spit');
    }
  }

  private hitDylan(d: Dylan, shot: Shot): void {
    shot.dead = true;
    d.hp -= shot.damage;
    d.hurt = 8;
    this.sounds.push('hit');
    this.explode(shot.x, shot.y, 3, '#ffd02e');
    if (d.hp > 0) return;
    this.dylan = undefined;
    this.bonus = { x: d.x, y: d.y, age: 0 };
    this.addScore(DYLAN_BONUS);
    this.nextFightScore += DYLAN_BONUS; // A bonus shouldn't hurry the boss along.
    for (const color of ['#ffd02e', '#d9583f', '#f2bd74']) this.explode(d.x, d.y, 18, color, 2.2);
    this.tokens.push({ x: d.x, y: d.y, hw: 7, hh: 7, dead: false });
    this.sounds.push('clear', 'blast');
  }

  // --- projectiles, pickups, effects ---

  private updateShots(): void {
    for (const s of this.shots) {
      s.x += s.vx;
      s.y += s.vy;
      const gap = this.gapAt(s.x);
      if (s.kind === 'ring') {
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
        if (e.dead || e.x > WIDTH + 4 || !overlaps(s, e)) continue;
        this.damageEnemy(e, s.damage);
        s.dead = true;
        break;
      }
      if (!s.dead && this.boss && overlaps(s, this.boss)) {
        this.hitBoss(this.boss, s);
        if (!this.boss) return; // Defeated.
      }
      if (!s.dead && this.dylan && overlaps(s, this.dylan)) this.hitDylan(this.dylan, s);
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

  private updateTokens(): void {
    for (const c of this.tokens) {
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

  private explode(x: number, y: number, count: number, color: string, power = 1): void {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2;
      const speed = this.random() * 2 * power;
      this.particles.push({
        x, y, color, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: (12 + this.random() * 20) * Math.sqrt(power),
      });
    }
  }

  /** Let one rip behind the pig. Purely for show: it doesn't hurt anything. */
  private puff(count: number, size: number): void {
    for (let i = 0; i < count; i++) {
      this.puffs.push({
        x: this.player.x - 15,
        y: this.player.y + 2 + (this.random() - 0.5) * size,
        vx: -0.5 - this.random() * size * 0.25,
        vy: (this.random() - 0.5) * size * 0.16,
        size: size * (0.6 + this.random() * 0.6),
        age: 0,
        life: 35 + this.random() * 30,
      });
    }
  }

  private updatePuffs(): void {
    for (const p of this.puffs) {
      p.age++;
      p.x += p.vx;
      p.y += p.vy - 0.1;
      p.vx *= 0.97;
      p.vy *= 0.97;
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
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
    this.tokens = this.tokens.filter(alive);
    this.particles = this.particles.filter((p) => p.life > 0);
  }
}

import { afterEach, expect, test } from 'vitest';
import { ASPECTS, BASE_UI_WIDTH, PLAY_HEIGHT, RESPAWN_STEPS, setView, START_LIVES, UI_HEIGHT, WIDTH } from '../src/config';
import type { Action, InputState } from '../src/engine/input';
import { BUTTERFLIES } from '../src/game/cast';
import { DYLAN_BONUS, DYLAN_ENTERS, DYLAN_INTRO, DYLAN_LEAVES } from '../src/game/dylan';
import { BURGERS } from '../src/game/powerups';
import { lastCheckpoint, STAGES, terrainAt, type Stage } from '../src/game/stage';
import { bossHealth, isBossTalking, World } from '../src/game/world';

const hold = (...actions: Action[]): InputState => ({
  held: (a) => actions.includes(a),
  pressed: () => false,
});
const EMPTY: Stage = { theme: 'sunset', music: 'march', cast: 'produce', boss: 'sarah', length: 100000, checkpoints: [0], terrain: [[0, 0, 0]], spawns: [] };
const WIDEST = UI_HEIGHT * ASPECTS.max;
afterEach(() => setView(BASE_UI_WIDTH));
/** Never triggers random enemy fire. */
const calm = () => 0.999;

function run(world: World, steps: number, input = hold()): void {
  for (let i = 0; i < steps; i++) world.step(input);
}

test.each(STAGES.map((stage, i) => [i + 1, stage] as const))('level %i data is well formed', (_, stage) => {
  const ascending = (n: number[]) => n.every((v, i) => i === 0 || v >= n[i - 1]);
  expect(ascending(stage.spawns.map((s) => s.at))).toBe(true);
  expect(ascending(stage.terrain.map(([d]) => d))).toBe(true);
  expect(ascending(stage.checkpoints)).toBe(true);
  for (let d = 0; d < stage.length; d += 10) {
    const { floor, ceiling } = terrainAt(stage, d);
    expect(PLAY_HEIGHT - floor - ceiling).toBeGreaterThan(60);
  }
});

test('terrain interpolates and checkpoints resolve', () => {
  const stage: Stage = { ...EMPTY, terrain: [[0, 0, 0], [100, 50, 20]], checkpoints: [0, 60] };
  expect(terrainAt(stage, 50)).toEqual({ floor: 25, ceiling: 10 });
  expect(terrainAt(stage, 999)).toEqual({ floor: 50, ceiling: 20 });
  expect(lastCheckpoint(stage, 59)).toBe(0);
  expect(lastCheckpoint(stage, 61)).toBe(60);
});

test('the pig stays on screen', () => {
  const world = new World([EMPTY], calm);
  run(world, 600, hold('left', 'up'));
  expect(world.player.x).toBeGreaterThan(0);
  expect(world.player.y).toBeGreaterThan(0);
});

test('wiping out a formation drops one token', () => {
  const stage = { ...EMPTY, spawns: [{ at: 1, kind: 'fan' as const, y: 100, count: 3 }] };
  const world = new World([stage], calm);
  run(world, 5);
  world.enemies.forEach((e) => {
    e.x = 200;
    world.shots.push({
      kind: 'burger', level: 0, x: 200, y: e.y, hw: 50, hh: 50, vx: 0, vy: 0, damage: 9, dead: false,
    });
  });
  run(world, 1);
  expect(world.enemies).toHaveLength(0);
  expect(world.tokens).toHaveLength(1);
});

test('being hit costs a life and one topping, then returns to the checkpoint', () => {
  const world = new World([{ ...EMPTY, checkpoints: [0, 50] }], calm);
  run(world, 200);
  Object.assign(world.loadout, { burger: 3, turbo: 3, piglets: 1, shield: 0 });
  world.bullets.push({ ...world.player, vx: 0, vy: 0, look: 'seed', dead: false });
  run(world, 1);
  expect(world.lives).toBe(START_LIVES - 1);
  expect(world.loadout).toMatchObject({ burger: 2, turbo: 3, piglets: 0 });
  run(world, RESPAWN_STEPS);
  expect(world.respawning).toBe(0);
  expect(world.distance).toBeLessThan(55);
});

test('a shield absorbs a bullet', () => {
  const world = new World([EMPTY], calm);
  world.invulnerable = 0;
  world.loadout.shield = 2;
  world.bullets.push({ ...world.player, vx: 0, vy: 0, look: 'seed', dead: false });
  run(world, 1);
  expect(world.lives).toBe(START_LIVES);
  expect(world.loadout.shield).toBe(1);
  expect(world.shieldJolt).toBeGreaterThan(0);
});

test('beating the boss three times from the front starts the next loop', () => {
  const world = new World([{ ...EMPTY, length: 10 }], calm);
  world.lives = 999;
  for (let i = 0; i < 15000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss) world.player.y = world.boss.y;
    world.step(hold('fire'));
  }
  expect(world.loop).toBe(1);
  expect(world.boss).toBeUndefined();
  expect(world.score).toBeGreaterThanOrEqual(10000);
});

test('an idle player eventually reaches game over', () => {
  const world = new World(STAGES);
  run(world, 60000);
  expect(world.gameOver).toBe(true);
});

test('only the last burger level adds fries, at 45 degrees either side', () => {
  for (const level of BURGERS.keys()) {
    const world = new World([EMPTY], calm);
    world.loadout.burger = level;
    run(world, 1, hold('fire'));
    const fries = world.shots.filter((s) => s.kind === 'fry');
    expect(world.shots.filter((s) => s.kind === 'burger')).toHaveLength(1);
    expect(fries.map((f) => f.vy / f.vx)).toEqual(level === BURGERS.length - 1 ? [-1, 1] : []);
  }
});

test('touching a token upgrades the burger', () => {
  const world = new World([EMPTY], calm);
  world.tokens.push({ ...world.player, dead: false });
  run(world, 1);
  expect(world.loadout.burger).toBe(1);
  expect(world.tokens).toHaveLength(0);
});

test('the boss introduces herself once before fighting', () => {
  const world = new World([{ ...EMPTY, length: 1 }], calm);
  let taunts = 0;
  let spokeAt = 0;
  for (let i = 0; i < 700 && world.bullets.length === 0; i++) {
    world.invulnerable = 10;
    world.step(hold('fire'));
    if (world.sounds.splice(0).includes('taunt')) {
      taunts++;
      spokeAt = i;
    }
    if (world.boss && isBossTalking(world.boss)) expect(world.boss.plates).toEqual([4, 4, 4]);
    if (world.bullets.length) expect(i - spokeAt).toBeGreaterThan(200);
  }
  expect(taunts).toBe(1);
  expect(world.bullets.length).toBeGreaterThan(0);
});

const TUNNEL: Stage = { ...EMPTY, terrain: [[0, 40, 40]] };

test('the boss turns up at a score milestone, then the level carries on from the same spot', () => {
  const world = new World([TUNNEL], calm);
  run(world, 100);
  expect(world.boss).toBeUndefined();
  world.score = 4000;
  run(world, 1);
  const { distance } = world;
  expect(world.boss).toMatchObject({ fight: 1, final: false });
  run(world, 100);
  expect(world.distance).toBe(distance);
  expect(world.gapAt(200)).toEqual({ top: 0, bottom: PLAY_HEIGHT });

  for (let i = 0; i < 6000 && world.boss; i++) {
    world.invulnerable = 200;
    world.player.y = world.boss.y;
    world.step(hold('fire'));
  }
  expect(world.boss).toBeUndefined();
  expect(world.loop).toBe(0);
  world.player.y = PLAY_HEIGHT - 12;
  run(world, 100);
  expect(world.distance).toBeGreaterThan(distance);
  expect(world.gapAt(200)).toEqual({ top: 40, bottom: PLAY_HEIGHT - 40 });
  expect(world.player.y).toBeLessThan(PLAY_HEIGHT - 40);
  expect(world.boss).toBeUndefined();
});

test('losing a pig to the boss keeps the damage already done', () => {
  const world = new World([{ ...EMPTY, length: 1 }], calm);
  run(world, 400);
  world.boss!.plates[0] = 0;
  world.invulnerable = 0;
  world.bullets.push({ ...world.player, vx: 0, vy: 0, look: 'seed', dead: false });
  run(world, 1);
  expect(world.respawning).toBeGreaterThan(0);
  run(world, RESPAWN_STEPS);
  expect(world.respawning).toBe(0);
  expect(world.boss?.plates[0]).toBe(0);
});

test('beating each final boss leads to the next level, then round again harder', () => {
  const short = STAGES.map((stage) => ({ ...stage, length: 1, terrain: EMPTY.terrain, spawns: [] }));
  const world = new World(short, calm);
  const met: string[] = [];
  const levels = [world.level];
  for (let i = 0; i < 60000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss) {
      world.player.y = world.boss.y;
      if (!met.includes(world.boss.name)) met.push(world.boss.name);
    }
    world.step(hold('fire'));
    if (world.level !== levels.at(-1)) levels.push(world.level);
  }
  expect(met).toEqual(['sarah', 'richard', 'kelly', 'boba']);
  expect(levels).toEqual([1, 2, 3, 4]);
  expect(world.stage.theme).toBe('sunset');
});

test('level 2 enemies are all butterflies', () => {
  const world = new World([STAGES[1]], calm);
  const looks = new Set<string>();
  for (let i = 0; i < 15000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss) world.player.y = world.boss.y;
    world.step(hold(...(world.boss ? ['fire' as const] : [])));
    for (const e of world.enemies) looks.add(e.look);
  }
  expect([...looks].every((look) => (BUTTERFLIES as readonly string[]).includes(look))).toBe(true);
  expect(looks.size).toBe(BUTTERFLIES.length);
});

test('level 3 enemies are all Chinese food', () => {
  const world = new World([STAGES[2]], calm);
  const looks = new Set<string>();
  for (let i = 0; i < 15000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss) world.player.y = world.boss.y;
    world.step(hold(...(world.boss ? ['fire' as const] : [])));
    for (const e of world.enemies) looks.add(e.look);
  }
  expect([...looks].sort()).toEqual(['bao', 'cookie', 'dumpling', 'eggroll', 'noodles', 'shrimp', 'takeout']);
});

test('the boss health meter runs from full down to empty', () => {
  const world = new World([{ ...EMPTY, length: 1 }], calm);
  const readings: number[][] = [];
  for (let i = 0; i < 15000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss && world.boss.defeated === undefined) {
      world.player.y = world.boss.y;
      (readings[world.boss.fight - 1] ??= []).push(bossHealth(world.boss));
    }
    world.step(hold('fire'));
  }
  expect(readings).toHaveLength(3);
  for (const fight of readings) {
    expect(fight[0]).toBe(1);
    expect(fight.every((h, i) => h > 0 && (i === 0 || h <= fight[i - 1]))).toBe(true);
    expect(fight.at(-1)).toBeLessThan(0.15);
  }
});

test.each([['fast', 4000], ['slow', 0]])('a %s scorer fights each boss three times, then the last boss once', (_, bonus) => {
  const stages = STAGES.map((stage) => ({ ...stage, terrain: EMPTY.terrain, spawns: [] }));
  const world = new World(stages, calm);
  world.loadout.burger = 3;
  const fights: string[] = [];
  let boss = world.boss;
  for (let i = 0; i < 60000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss && world.boss !== boss) fights.push(`${world.boss.name} ${world.boss.fight}${world.boss.final ? ' final' : ''}`);
    if (!world.boss) world.score += bonus / 100;
    boss = world.boss;
    if (world.boss) world.player.y = world.boss.y;
    world.step(hold('fire'));
  }
  expect(fights).toEqual([
    ...['sarah', 'richard', 'kelly'].flatMap((name) => [`${name} 1`, `${name} 2`, `${name} 3 final`]),
    'boba 1 final',
  ]);
});

test('turbo throws burgers more often and faster', () => {
  const thrown = (turbo: number) => {
    const world = new World([EMPTY], calm);
    world.loadout.turbo = turbo;
    run(world, 40, hold('fire'));
    return { count: world.shots.length, speed: world.shots[0].vx };
  };
  expect(thrown(4).count).toBeGreaterThan(thrown(0).count);
  expect(thrown(4).speed).toBeGreaterThan(thrown(0).speed);
});

const drag = (x: number, y: number): InputState => ({ ...hold(), drag: { x, y } });

test('the pig copies a thumb movement exactly', () => {
  const world = new World([EMPTY], calm);
  const { x, y } = world.player;
  for (let i = 0; i < 10; i++) world.step(drag(2, -1));
  world.step(hold());
  expect(world.player.x).toBeCloseTo(x + 20);
  expect(world.player.y).toBeCloseTo(y - 10);
});

test('a fast swipe is caught up with quickly, then the pig stops', () => {
  const world = new World([EMPTY], calm);
  const { x } = world.player;
  world.step(drag(20, 0));
  expect(world.player.x).toBeLessThan(x + 5);
  for (let i = 0; i < 10; i++) world.step(hold());
  expect(world.player.x).toBeCloseTo(x + 20);
  world.step(drag(300, 0));
  for (let i = 0; i < 10; i++) world.step(hold());
  const stopped = world.player.x;
  expect(stopped).toBeLessThan(x + 50);
  world.step(hold());
  expect(world.player.x).toBe(stopped);
});

test('dragging into the edge of the screen does not delay coming back', () => {
  const world = new World([EMPTY], calm);
  for (let i = 0; i < 60; i++) world.step(drag(-10, 0));
  const { x } = world.player;
  world.step(drag(3, 0));
  expect(world.player.x).toBeCloseTo(x + 3);
});

test('the finale is titled as the final boss, not as a level', () => {
  const world = new World(STAGES.slice(-1), calm);
  expect(world.stageTitle).toBe('FINAL BOSS');
  expect(new World(STAGES, calm).stageTitle).toBe('LEVEL 1');
});

test('a beaten boss swells up and pops before play goes on', () => {
  const world = new World([{ ...EMPTY, length: 1 }], calm);
  world.loadout.burger = 3;
  let popping = 0;
  for (let i = 0; i < 6000 && world.lives === START_LIVES; i++) {
    if (world.boss) world.player.y = world.boss.y;
    if (world.boss?.defeated !== undefined) {
      popping++;
      expect(bossHealth(world.boss)).toBe(0);
      expect(world.cheering).toBeGreaterThan(0);
      expect(world.bullets).toHaveLength(0);
    }
    world.invulnerable = 10;
    world.step(hold('fire'));
  }
  expect(popping).toBeGreaterThan(60);
  expect(popping).toBeLessThan(120);
  expect(world.lives).toBe(START_LIVES + 1);
});

test('the graphics get fancier each level and stay that way', () => {
  const short = STAGES.map((stage) => ({ ...stage, length: 1, terrain: EMPTY.terrain, spawns: [] }));
  const world = new World(short, calm);
  const seen = [world.graphics];
  let upgrades = 0;
  for (let i = 0; i < 60000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss) world.player.y = world.boss.y;
    world.step(hold('fire'));
    if (world.graphics !== seen.at(-1)) {
      seen.push(world.graphics);
      if (world.upgrading > 0) upgrades++;
    }
  }
  expect(seen).toEqual([1, 2, 3]);
  expect(upgrades).toBe(2);
});

test('every level has its own music', () => {
  expect(new Set(STAGES.map(({ music }) => music)).size).toBe(STAGES.length);
});

test.each([BASE_UI_WIDTH, 468, WIDEST])('nobody starts or restarts inside a wall when the view is %i wide', (width) => {
  setView(width);
  for (const stage of STAGES) {
    for (const checkpoint of stage.checkpoints) {
      const world = new World([stage], calm);
      world.distance = checkpoint;
      const { top, bottom } = world.gapAt(world.player.x);
      expect(world.player.y - top).toBeGreaterThan(20);
      expect(bottom - world.player.y).toBeGreaterThan(20);
    }
  }
});

test('turning the phone keeps everything in place around the pig', () => {
  const world = new World([STAGES[0]], calm);
  run(world, 400);
  const look = () => [world.gapAt(world.player.x), ...world.enemies.map((e) => Math.round(e.x - world.player.x))];
  const [gap, ...enemies] = look();
  const lives = world.lives;
  const width = WIDTH;
  setView(468);
  world.step(hold());
  const [turned, ...turnedEnemies] = look();
  expect((turned as { bottom: number }).bottom).toBeCloseTo((gap as { bottom: number }).bottom, 0);
  turnedEnemies.slice(0, enemies.length).forEach((x, i) => expect(Math.abs((x as number) - (enemies[i] as number))).toBeLessThan(5));
  expect(world.player.x).toBeCloseTo(60 + WIDTH - width);
  expect(world.lives).toBe(lives);
});

test('the pig keeps clear of a notch', () => {
  setView(468, 26, 26);
  const world = new World([EMPTY], calm);
  run(world, 600, hold('left'));
  expect(world.player.x).toBeCloseTo(18 + 26 * 1.2);
});

/** A world where Dylan has just turned up. */
function meetDylan(): World {
  const world = new World([EMPTY], calm);
  world.announcing = 0;
  world.dylanIn = 1;
  run(world, 1);
  expect(world.dylan).toBeDefined();
  return world;
}

test('everything stands still while Dylan introduces himself', () => {
  const world = meetDylan();
  world.bullets.push({ x: 200, y: 50, vx: -1, vy: 0, look: 'seed', hw: 2, hh: 2, dead: false });
  const { distance, player } = world;
  const before = { ...player };
  world.sounds = [];
  run(world, DYLAN_ENTERS, hold('up', 'fire'));
  expect(world.sounds).toEqual(['dylan']);
  run(world, DYLAN_INTRO - DYLAN_ENTERS - 1, hold('up', 'fire'));
  expect(world.distance).toBe(distance);
  expect(world.player).toEqual(before);
  expect(world.bullets[0].x).toBe(200);
  expect(world.shots).toHaveLength(0);
  run(world, 5, hold('up'));
  expect(world.distance).toBeGreaterThan(distance);
  expect(world.player.y).toBeLessThan(before.y);
});

test('beating Dylan pays a bonus and drops a token, without hurrying the boss', () => {
  const world = meetDylan();
  run(world, DYLAN_INTRO + 5);
  world.score = 2000;
  const { x, y } = world.dylan!;
  world.shots.push({ kind: 'burger', level: 0, x, y, hw: 5, hh: 5, vx: 0, vy: 0, damage: 99, dead: false });
  run(world, 2);
  expect(world.dylan).toBeUndefined();
  expect(world.score).toBe(2000 + DYLAN_BONUS);
  expect(world.tokens).toHaveLength(1);
  expect(world.boss).toBeUndefined();
});

test('Dylan throws nuts in pairs, does no harm by touch, and leaves in the end', () => {
  const world = meetDylan();
  run(world, DYLAN_INTRO + 56);
  expect(world.bullets.map(({ look }) => look)).toEqual(['nut', 'nut']);
  world.bullets = [];
  world.invulnerable = 0;
  world.player.x = world.dylan!.x;
  world.player.y = world.dylan!.y;
  run(world, 1);
  expect(world.lives).toBe(START_LIVES);
  world.invulnerable = 1e6;
  run(world, DYLAN_LEAVES);
  expect(world.dylan).toBeUndefined();
});

test('Dylan stays away during boss fights, and bosses wait for him', () => {
  const world = meetDylan();
  world.score = 50000;
  run(world, DYLAN_INTRO + 10);
  expect(world.boss).toBeUndefined();
  world.dylan = undefined;
  world.dylanIn = 5;
  run(world, 50);
  expect(world.boss).toBeDefined();
});

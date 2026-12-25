import { expect, test } from 'vitest';
import { PLAY_HEIGHT, RESPAWN_STEPS, START_LIVES } from '../src/config';
import type { Action, InputState } from '../src/engine/input';
import { BURGERS } from '../src/game/powerups';
import { lastCheckpoint, STAGE_1, terrainAt, type Stage } from '../src/game/stage';
import { isBossTalking, World } from '../src/game/world';

const hold = (...actions: Action[]): InputState => ({
  held: (a) => actions.includes(a),
  pressed: () => false,
});
const EMPTY: Stage = { length: 100000, checkpoints: [0], terrain: [[0, 0, 0]], spawns: [] };
/** Never triggers random enemy fire. */
const calm = () => 0.999;

function run(world: World, steps: number, input = hold()): void {
  for (let i = 0; i < steps; i++) world.step(input);
}

test('stage data is well formed', () => {
  const ascending = (n: number[]) => n.every((v, i) => i === 0 || v >= n[i - 1]);
  expect(ascending(STAGE_1.spawns.map((s) => s.at))).toBe(true);
  expect(ascending(STAGE_1.terrain.map(([d]) => d))).toBe(true);
  expect(ascending(STAGE_1.checkpoints)).toBe(true);
  for (let d = 0; d < STAGE_1.length; d += 10) {
    const { floor, ceiling } = terrainAt(STAGE_1, d);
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
  const world = new World(EMPTY, calm);
  run(world, 600, hold('left', 'up'));
  expect(world.player.x).toBeGreaterThan(0);
  expect(world.player.y).toBeGreaterThan(0);
});

test('wiping out a formation drops one token', () => {
  const stage = { ...EMPTY, spawns: [{ at: 1, kind: 'fan' as const, y: 100, count: 3 }] };
  const world = new World(stage, calm);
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
  const world = new World({ ...EMPTY, checkpoints: [0, 50] }, calm);
  run(world, 200);
  Object.assign(world.loadout, { burger: 3, speed: 3, piglets: 1, shield: 0 });
  world.bullets.push({ ...world.player, vx: 0, vy: 0, look: 'seed', dead: false });
  run(world, 1);
  expect(world.lives).toBe(START_LIVES - 1);
  expect(world.loadout).toMatchObject({ burger: 2, speed: 3, piglets: 0 });
  run(world, RESPAWN_STEPS);
  expect(world.respawning).toBe(0);
  expect(world.distance).toBeLessThan(55);
});

test('a shield absorbs a bullet', () => {
  const world = new World(EMPTY, calm);
  world.invulnerable = 0;
  world.loadout.shield = 2;
  world.bullets.push({ ...world.player, vx: 0, vy: 0, look: 'seed', dead: false });
  run(world, 1);
  expect(world.lives).toBe(START_LIVES);
  expect(world.loadout.shield).toBe(1);
});

test('the boss can be beaten from the front, which starts the next loop', () => {
  const world = new World({ ...EMPTY, length: 10 }, calm);
  world.lives = 999;
  for (let i = 0; i < 6000 && world.loop === 0; i++) {
    world.invulnerable = 10;
    if (world.boss) world.player.y = world.boss.y;
    world.step(hold('fire'));
  }
  expect(world.loop).toBe(1);
  expect(world.boss).toBeUndefined();
  expect(world.score).toBeGreaterThanOrEqual(10000);
});

test('an idle player eventually reaches game over', () => {
  const world = new World(STAGE_1);
  run(world, 60000);
  expect(world.gameOver).toBe(true);
});

test('only the last burger level adds fries, at 45 degrees either side', () => {
  for (const level of BURGERS.keys()) {
    const world = new World(EMPTY, calm);
    world.loadout.burger = level;
    run(world, 1, hold('fire'));
    const fries = world.shots.filter((s) => s.kind === 'fry');
    expect(world.shots.filter((s) => s.kind === 'burger')).toHaveLength(1);
    expect(fries.map((f) => f.vy / f.vx)).toEqual(level === BURGERS.length - 1 ? [-1, 1] : []);
  }
});

test('touching a token upgrades the burger', () => {
  const world = new World(EMPTY, calm);
  world.tokens.push({ ...world.player, dead: false });
  run(world, 1);
  expect(world.loadout.burger).toBe(1);
  expect(world.tokens).toHaveLength(0);
});

test('the boss introduces herself once before fighting', () => {
  const world = new World({ ...EMPTY, length: 1 }, calm);
  let taunts = 0;
  let spokeAt = 0;
  for (let i = 0; i < 700 && world.bullets.length === 0; i++) {
    world.invulnerable = 10;
    world.step(hold('fire'));
    if (world.sounds.splice(0).includes('taunt')) {
      taunts++;
      spokeAt = i;
    }
    if (world.boss && isBossTalking(world.boss)) expect(world.boss.plates).toEqual([5, 5, 5]);
    if (world.bullets.length) expect(i - spokeAt).toBeGreaterThan(200);
  }
  expect(taunts).toBe(1);
  expect(world.bullets.length).toBeGreaterThan(0);
});

const TUNNEL: Stage = { ...EMPTY, terrain: [[0, 40, 40]] };

test('the boss visits at a score milestone, then the level carries on from the same spot', () => {
  const world = new World(TUNNEL, calm);
  run(world, 100);
  expect(world.boss).toBeUndefined();
  world.score = 4000;
  run(world, 1);
  const { distance } = world;
  expect(world.boss?.final).toBe(false);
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
  const world = new World({ ...EMPTY, length: 1 }, calm);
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

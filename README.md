# Shootergame

A side-scrolling space shooter for the browser, in the spirit of *Gradius*. TypeScript and Canvas 2D, with no game engine and no runtime dependencies. All art and sound is generated in code.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # type-check and build to dist/
```

## Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | Arrows / WASD | D-pad / left stick | Drag anywhere |
| Fire (hold) | Space / Z | A | Automatic |
| Activate power-up | X / Shift | B / X | Round button |
| Start / pause | Enter / P / Esc | Start | Tap / pause button |
| Mute | M | | |

## How it plays

- Red carriers, and formations you wipe out completely, drop capsules.
- Each capsule moves the highlight along the power meter: speed, missile, double, laser, option, shield. Press the power-up button to buy the highlighted one.
- Options trail your ship and copy its weapons. The shield absorbs five hits, but not terrain.
- Losing a ship costs all power-ups and returns you to the last checkpoint.
- The boss is only vulnerable down its central channel: break the plates, then hit the core. The stage then repeats, harder.

## Code layout

| Path | What it does |
| --- | --- |
| `src/main.ts` | Canvas setup and wiring |
| `src/config.ts` | Resolution, scroll speed, lives |
| `src/engine/` | Fixed-timestep loop, keyboard/gamepad/touch input, screen layout, synth audio |
| `src/game/game.ts` | Title, playing, paused and game-over screens |
| `src/game/world.ts` | The simulation: player, enemies, boss, collisions |
| `src/game/stage.ts` | Level data: terrain, enemy waves, checkpoints |
| `src/game/powerups.ts` | Power meter rules |
| `src/game/render.ts`, `sprites.ts` | Drawing and pixel art |

The simulation doesn't touch the DOM, so the tests run it headlessly. To change the level, edit `STAGE_1` in `stage.ts`.

## Ideas for next steps

- More stages, each with its own boss and enemies
- Music and richer sound effects
- Difficulty and balance tuning
- Online play link via GitHub Pages

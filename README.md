# Shootergame

A side-scrolling shooter for the browser, in the spirit of *Gradius*, starring a flying pig. TypeScript and Canvas 2D, with no game engine and no runtime dependencies. All art and sound is generated in code.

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
| Sound on / off | M | | ♪ button |

## How it plays

- You are a flying pig throwing hamburgers at grumpy fruit and vegetables.
- Pineapples, and formations you wipe out completely, drop star tokens.
- Every token upgrades your burger: plain, then bacon, then bacon and cheese, then loaded with vegetables, and finally loaded with french fries flying out at 45 degrees.
- Tokens also move the highlight along the power meter: speed, rings (onion rings that roll along the ground), piglet (a helper that copies your weapons) and shield. Press the power-up button to buy the highlighted one.
- The pig farts as it flies, and lets out a big one with every token. It's just for show.
- The shield absorbs five hits, but not terrain.
- You start with five pigs. Losing one costs a topping, a piglet and any shield, and returns you to the last checkpoint, or straight back into the fight if Auntie Sarah is on screen.
- The boss is Auntie Sarah, a giant poop. Once she has introduced herself, throw burgers into her mouth to knock out her teeth, then hit her tongue. She drops in for a shorter fight at 4,000 points and then every 6,000 points after you beat her (each win earns a bonus pig), and waits at the end of the stage for the full one. The stage then repeats, harder.

## Code layout

| Path | What it does |
| --- | --- |
| `src/main.ts` | Canvas setup and wiring |
| `src/config.ts` | Resolution, scroll speed, lives |
| `src/engine/` | Fixed-timestep loop, keyboard/gamepad/touch input, screen layout, synthesised sound effects and music (`song.ts` is the tune) |
| `src/game/game.ts` | Title, playing, paused and game-over screens |
| `src/game/world.ts` | The simulation: player, enemies, boss, collisions |
| `src/game/stage.ts` | Level data: terrain, enemy waves, checkpoints |
| `src/game/powerups.ts` | Power meter rules |
| `src/game/produce.ts` | Which fruit or vegetable each enemy is |
| `src/game/art.ts` | Cartoon characters and food |
| `src/game/background.ts` | The sunset |
| `src/game/logo.ts` | Title text and its lettering |
| `src/game/render.ts` | Puts the scene and HUD together |

The simulation doesn't touch the DOM, so the tests run it headlessly. To change the level, edit `STAGE_1` in `stage.ts`.

## Ideas for next steps

- More stages, each with its own boss and enemies
- Difficulty and balance tuning

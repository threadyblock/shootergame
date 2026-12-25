# Shootergame

A side-scrolling shooter for the browser, in the spirit of *Gradius*, starring a flying pig, cow or chicken. TypeScript and Canvas 2D, with no game engine and no runtime dependencies. All art and sound is generated in code.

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
| Move | Arrows / WASD | D-pad / left stick | Slide a thumb anywhere; the pig copies it |
| Fire (hold) | Space / Z | A | Automatic |
| Activate power-up | X / Shift | B / X | Round button |
| Start / pause | Enter / P / Esc | Start | Tap / pause button |
| Sound on / off | M | | ♪ button |

## How it plays

- Choose a flying pig, cow or chicken, then throw hamburgers at grumpy fruit and vegetables. The heroes look different but play the same, and their helpers are piglets, calves or chicks.
- Pineapples, golden butterflies, takeout boxes, and formations you wipe out completely, drop star tokens.
- Every token upgrades your burger: plain, then bacon, then bacon and cheese, then loaded with vegetables, and finally loaded with french fries flying out at 45 degrees.
- Tokens also move the highlight along the power meter: turbo (burgers come out and fly faster), rings (onion rings that roll along the ground), piglet (a helper that copies your weapons) and shield. Press the power-up button to buy the highlighted one.
- The pig farts as it flies, and lets out a big one with every token. It's just for show.
- The graphics upgrade as you go: flat cartoon in level 1, shaded in level 2, and 3D from level 3 on.
- The shield absorbs five hits, but not terrain.
- You start with five pigs. Losing one costs a topping, a piglet and any shield, and returns you to the last checkpoint, or straight back into the fight if a boss is on screen.
- Level 1 is a sunset full of grumpy fruit and vegetables, with Auntie Sarah, a giant poop, as the boss. Level 2 is a blue and green lagoon full of butterflies, ruled by Uncle Richard, a wedge of moldy cheese. Level 3 is a purple twilight full of Chinese food, with Auntie Kelly, a grumpy bottom with a blonde ponytail. Beat her and you face the last boss, a giant bubble tea full of bottom-shaped boba, in a single big fight. Then comes the win screen, and the levels repeat, harder.
- Beating the game unlocks the four bosses as heroes on that device. Winners go back to the hero screen to pick one, then carry on with their score. Until then they show as mystery shadows.
- Once a boss has introduced itself, throw burgers into its mouth to knock out the teeth, then hit the tongue. The meter at the top shows how much fight it has left. You fight each level's boss three times, and the meter shows which fight you're on. It turns up every 4,000 points, or a third of the way further through the level if that comes first. The first two fights are short and earn a bonus pig; winning the third, bigger one ends the level.
- Every so often Dylan, a tattooed hot dog, drops in. The game freezes while he introduces himself, then he throws peanuts in pairs. Beat him for 3,000 bonus points and a token, or he leaves after 15 seconds. Touching him does no harm.
- The top 10 scores are shared by everyone who plays. See them any time with the button on the title screen, or L on a keyboard. If you make the list, you can enter a name of up to 10 characters after a game over or after beating the last boss.

## Code layout

| Path | What it does |
| --- | --- |
| `src/main.ts` | Canvas setup and wiring |
| `src/config.ts` | Resolution, scroll speed, lives |
| `src/engine/` | Fixed-timestep loop, keyboard/gamepad/touch input, screen layout, synthesised sound effects and music (`song.ts` has the tunes: techno for the menus, one for each level, and a spooky one for boss fights; `orchestra.ts` and `rave.ts` play them) |
| `src/game/game.ts` | Title, playing, paused and game-over screens |
| `src/game/leaderboard.ts` | The top 10's rules, shared by the game and the server |
| `src/game/scores.ts`, `entry.ts`, `board.ts` | Sending and fetching scores, typing a name, and drawing the top 10 |
| `netlify/` | The leaderboard's server: a Netlify function that keeps the scores in Netlify Blobs. `npm run dev` uses a temporary practice board instead |
| `src/game/win.ts` | The party for beating the last boss |
| `src/game/world.ts` | The simulation: player, enemies, boss, collisions |
| `src/game/stage.ts` | Level data: terrain, enemy waves, checkpoints |
| `src/game/powerups.ts` | Power meter rules |
| `src/game/cast.ts` | Which food or butterfly each enemy is |
| `src/game/bosses.ts` | The bosses' lines, voices and ammunition |
| `src/game/dylan.ts` | Dylan's line, timing and bonus |
| `src/game/art.ts` | Cartoon characters and food, in three styles |
| `src/game/cheer.ts` | Dad popping up to cheer when a boss is beaten |
| `src/game/effects.ts` | Shield bubble, turbo trails and other glowing power-up effects |
| `src/game/heroes.ts`, `select.ts` | The heroes, and the screen for choosing one |
| `src/game/light.ts` | The lighting that makes the art look shaded or 3D |
| `src/game/background.ts` | The skies and each level's colours |
| `src/game/logo.ts` | Title text and its lettering |
| `src/game/render.ts` | Puts the scene and HUD together |

The simulation doesn't touch the DOM, so the tests run it headlessly. To change a level or add one, edit `STAGES` in `stage.ts`.

## Ideas for next steps

- More stages, each with its own boss and enemies
- Difficulty and balance tuning

import { STEP_MS } from '../config';

/** Fixed-timestep loop: gameplay speed is independent of the display refresh rate. */
export function startLoop(step: () => void, render: () => void): void {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now: number) => {
    // Clamp so a stalled tab doesn't fast-forward the game.
    accumulator += Math.min(now - last, 100);
    last = now;
    while (accumulator >= STEP_MS) {
      step();
      accumulator -= STEP_MS;
    }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

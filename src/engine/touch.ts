import type { Action, Input } from './input';

/** Distances in CSS px: ignored jitter, the drag that gives full speed, and how far the centre may lag. */
const DEADZONE = 3;
const FULL_SPEED = 18;
const RADIUS = 26;

/** Convert a drag into a direction at any angle: short drags creep, longer ones go flat out. */
export function stickVector(dx: number, dy: number): { x: number; y: number } {
  const length = Math.hypot(dx, dy);
  if (length < DEADZONE) return { x: 0, y: 0 };
  const speed = Math.min(1, length / FULL_SPEED);
  return { x: (dx / length) * speed, y: (dy / length) * speed };
}

export interface TouchView {
  playing: boolean;
  /** Highlighted power-up, if any. */
  power?: string;
  /** Whether the highlighted power-up can be bought. */
  ready: boolean;
  muted: boolean;
}

/**
 * Touch play: drag anywhere to steer with a floating stick, fire automatically, and tap
 * the on-screen buttons. Outside play, a tap anywhere acts as Start.
 */
export class TouchControls {
  private stick?: { id: number; x: number; y: number };
  private playing = false;
  private root = document.querySelector<HTMLElement>('#touch')!;
  private ring = document.querySelector<HTMLElement>('#stick')!;
  private knob = document.querySelector<HTMLElement>('#knob')!;
  private powerButton = document.querySelector<HTMLElement>('#power')!;
  private muteButton = document.querySelector<HTMLElement>('#mute')!;

  constructor(private input: Input) {
    input.touch = matchMedia('(pointer: coarse)').matches;
    this.bindButton(this.powerButton, 'power');
    this.bindButton(document.querySelector<HTMLElement>('#pause')!, 'start');
    this.bindButton(this.muteButton, 'mute');

    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      // Leave anything the host page adds, such as a badge, tappable.
      const target = e.target as Element;
      if (target !== document.body && target !== document.documentElement && target.id !== 'game') return;
      input.touch = true;
      if (!this.playing) input.tap('start');
      else if (!this.stick) {
        this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
        this.moveStick(e.clientX, e.clientY);
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stick?.id) this.moveStick(e.clientX, e.clientY);
    });
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.stick?.id) this.releaseStick();
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    addEventListener('blur', () => this.releaseStick());
    addEventListener('contextmenu', (e) => {
      if (input.touch) e.preventDefault();
    });
  }

  /** Bring the buttons and automatic fire in line with the game. Call before each step. */
  sync({ playing, power, ready, muted }: TouchView): void {
    this.playing = playing;
    if (!playing && this.stick) this.releaseStick();
    const active = playing && this.input.touch;
    if (active) this.input.virtual.add('fire');
    else this.input.virtual.delete('fire');
    this.root.hidden = !active;
    const label = (power ?? 'power').toUpperCase();
    if (this.powerButton.textContent !== label) this.powerButton.textContent = label;
    this.powerButton.classList.toggle('ready', ready);
    this.muteButton.classList.toggle('off', muted);
  }

  private bindButton(button: HTMLElement, action: Action): void {
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.input.tap(action);
    });
  }

  private moveStick(x: number, y: number): void {
    const stick = this.stick!;
    const dx = x - stick.x;
    const dy = y - stick.y;
    // Drag the centre along behind the thumb, so reversing direction is immediate.
    const excess = Math.max(0, 1 - RADIUS / Math.hypot(dx, dy));
    if (excess > 0) {
      stick.x += dx * excess;
      stick.y += dy * excess;
    }
    this.input.stick = stickVector(x - stick.x, y - stick.y);
    this.ring.hidden = false;
    this.ring.style.transform = `translate(${stick.x}px, ${stick.y}px)`;
    this.knob.style.transform = `translate(${x - stick.x}px, ${y - stick.y}px)`;
  }

  private releaseStick(): void {
    this.stick = undefined;
    this.ring.hidden = true;
    this.input.stick = undefined;
  }
}

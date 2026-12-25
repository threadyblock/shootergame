import type { Action, Input } from './input';

const DEADZONE = 8;
const RADIUS = 44;

/** Convert a stick offset in CSS px to 8-way movement. */
export function stickActions(dx: number, dy: number): Action[] {
  const length = Math.hypot(dx, dy);
  if (length < DEADZONE) return [];
  // sin(22.5deg): splits the circle into eight equal sectors.
  const threshold = length * 0.383;
  const actions: Action[] = [];
  if (dx < -threshold) actions.push('left');
  if (dx > threshold) actions.push('right');
  if (dy < -threshold) actions.push('up');
  if (dy > threshold) actions.push('down');
  return actions;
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
    this.setDirection(stickActions(x - stick.x, y - stick.y));
    this.ring.hidden = false;
    this.ring.style.transform = `translate(${stick.x}px, ${stick.y}px)`;
    this.knob.style.transform = `translate(${x - stick.x}px, ${y - stick.y}px)`;
  }

  private releaseStick(): void {
    this.stick = undefined;
    this.ring.hidden = true;
    this.setDirection([]);
  }

  private setDirection(actions: Action[]): void {
    for (const a of ['up', 'down', 'left', 'right'] as const) this.input.virtual.delete(a);
    for (const a of actions) this.input.virtual.add(a);
  }
}

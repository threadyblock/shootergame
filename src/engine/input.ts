export type Action = 'up' | 'down' | 'left' | 'right' | 'fire' | 'power' | 'start' | 'mute' | 'scores';

/** What the simulation sees each step. */
export interface InputState {
  held(action: Action): boolean;
  /** True only on the first step after the button goes down. */
  pressed(action: Action): boolean;
  /** How far a thumb has moved since the last step, in world units. */
  readonly drag?: { x: number; y: number };
}

const KEYS: Record<string, Action> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'fire', KeyZ: 'fire',
  KeyX: 'power', ShiftLeft: 'power', ShiftRight: 'power',
  Enter: 'start', KeyP: 'start', Escape: 'start',
  KeyM: 'mute',
  KeyL: 'scores',
};

/** Standard gamepad mapping: button index -> action. */
const PAD_BUTTONS: Record<number, Action> = {
  0: 'fire', 1: 'power', 2: 'power', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right',
};
const DEADZONE = 0.35;

export class Input implements InputState {
  /** True while the player is using touch rather than keys. */
  touch = false;
  /** Actions held by on-screen controls. */
  readonly virtual = new Set<Action>();
  /** Where the screen was tapped or clicked since the last step, as fractions of the game's width and height. */
  point?: { x: number; y: number };
  private pointed?: { x: number; y: number };
  drag = { x: 0, y: 0 };
  private dragging = { x: 0, y: 0 };
  private keys = new Set<string>();
  /** Key taps since the last step, so a tap shorter than one step still counts. */
  private tapped = new Set<Action>();
  private current = new Set<Action>();
  private previous = new Set<Action>();

  constructor(target: Window) {
    target.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return; // Typing a name.
      const action = KEYS[e.code];
      if (!action || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      this.touch = false;
      if (!e.repeat) this.tapped.add(action);
      this.keys.add(e.code);
    });
    target.addEventListener('keyup', (e) => this.keys.delete(e.code));
    target.addEventListener('blur', () => this.keys.clear());
  }

  /** Register a momentary press from an on-screen control. */
  tap(action: Action): void {
    this.tapped.add(action);
  }

  /** Report a tap or click at a spot on the game, as fractions of its width and height. */
  pointAt(x: number, y: number): void {
    this.pointed = { x, y };
  }

  /** Report thumb movement, in world units. */
  dragBy(x: number, y: number): void {
    this.dragging.x += x;
    this.dragging.y += y;
  }

  /** Call once at the start of each simulation step. */
  poll(): void {
    this.point = this.pointed;
    this.pointed = undefined;
    this.drag = this.dragging;
    this.dragging = { x: 0, y: 0 };
    this.previous = this.current;
    this.current = new Set(this.tapped);
    this.tapped.clear();
    for (const action of this.virtual) this.current.add(action);
    for (const code of this.keys) this.current.add(KEYS[code]);
    for (const pad of navigator.getGamepads?.() ?? []) {
      if (!pad) continue;
      for (const [index, action] of Object.entries(PAD_BUTTONS)) {
        if (pad.buttons[Number(index)]?.pressed) this.current.add(action);
      }
      const [x = 0, y = 0] = pad.axes;
      if (x < -DEADZONE) this.current.add('left');
      if (x > DEADZONE) this.current.add('right');
      if (y < -DEADZONE) this.current.add('up');
      if (y > DEADZONE) this.current.add('down');
    }
  }

  held(action: Action): boolean {
    return this.current.has(action);
  }

  pressed(action: Action): boolean {
    return this.current.has(action) && !this.previous.has(action);
  }
}

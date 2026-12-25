import { WIDTH } from '../config';
import type { Action, Input } from './input';

export interface TouchView {
  playing: boolean;
  /** Highlighted power-up, if any. */
  power?: string;
  /** Whether the highlighted power-up can be bought. */
  ready: boolean;
  muted: boolean;
}

/**
 * Touch play: the pig copies the thumb's movement from wherever it lands, fires
 * automatically, and has on-screen buttons. Outside play, a tap anywhere acts as Start.
 */
export class TouchControls {
  /** The steering thumb and where it was last seen. */
  private thumb?: { id: number; x: number; y: number };
  private playing = false;
  private root = document.querySelector<HTMLElement>('#touch')!;
  private canvas = document.querySelector<HTMLElement>('#game')!;
  private powerButton = document.querySelector<HTMLElement>('#power')!;
  private muteButton = document.querySelector<HTMLElement>('#mute')!;

  constructor(private input: Input) {
    input.touch = matchMedia('(pointer: coarse)').matches;
    this.bindButton(this.powerButton, 'power');
    this.bindButton(document.querySelector<HTMLElement>('#pause')!, 'start');
    this.bindButton(this.muteButton, 'mute');

    addEventListener('pointerdown', (e) => {
      // Leave anything the host page adds, such as a badge, tappable.
      const target = e.target as Element;
      if (target !== document.body && target !== document.documentElement && target.id !== 'game') return;
      if (!this.playing) {
        const box = this.canvas.getBoundingClientRect();
        input.pointAt((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
      }
      if (e.pointerType !== 'touch') return;
      input.touch = true;
      if (!this.playing) input.tap('start');
      else this.thumb ??= { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    addEventListener('pointermove', (e) => {
      const { thumb } = this;
      if (e.pointerId !== thumb?.id) return;
      // Convert to world units, so on screen the pig travels exactly as far as the thumb.
      const scale = WIDTH / this.canvas.clientWidth;
      input.dragBy((e.clientX - thumb.x) * scale, (e.clientY - thumb.y) * scale);
      thumb.x = e.clientX;
      thumb.y = e.clientY;
    });
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.thumb?.id) this.thumb = undefined;
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    addEventListener('blur', () => { this.thumb = undefined; });
    addEventListener('contextmenu', (e) => {
      if (input.touch) e.preventDefault();
    });
  }

  /** Bring the buttons and automatic fire in line with the game. Call before each step. */
  sync({ playing, power, ready, muted }: TouchView): void {
    this.playing = playing;
    if (!playing) this.thumb = undefined;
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
}

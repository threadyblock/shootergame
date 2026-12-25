import { BURGERS } from './powerups';
import type { Produce } from './produce';

/** Cartoon art, drawn once with canvas paths at high resolution and then reused as images. */
type Ctx = CanvasRenderingContext2D;
type Drawing = (c: Ctx) => void;
export interface Sprite { image: HTMLCanvasElement; width: number; height: number }

/** Pixels per game unit in the cached images. */
const DETAIL = 6;
const INK = '#3b1233';
const BROWN = '#8a5230';
const BROWN_SHINE = '#b87b4e';

/** Coordinates inside `draw` are centred on the sprite. */
function sprite(width: number, height: number, draw: Drawing): Sprite {
  const image = document.createElement('canvas');
  image.width = width * DETAIL;
  image.height = height * DETAIL;
  const c = image.getContext('2d')!;
  c.scale(DETAIL, DETAIL);
  c.translate(width / 2, height / 2);
  c.lineWidth = 1;
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  draw(c);
  return { image, width, height };
}

function shape(c: Ctx, fill: string, path: () => void, outline = true): void {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  if (outline) c.stroke();
}

function oval(c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx, outline = true, tilt = 0): void {
  shape(c, fill, () => c.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2), outline);
}

function polygon(c: Ctx, fill: string, points: [number, number][], outline = true): void {
  shape(c, fill, () => {
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  }, outline);
}

function line(c: Ctx, color: string, width: number, path: () => void): void {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  path();
  c.stroke();
  c.restore();
}

// --- pig ---

/** Soft ear with the tip folded forward. */
function ear(c: Ctx, x: number, y: number, tilt: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  shape(c, '#ff86bd', () => {
    c.moveTo(-2.8, 1.4);
    c.bezierCurveTo(-4, -4.6, 1.6, -5.4, 4.6, -1.4);
    c.quadraticCurveTo(3.4, -0.6, 2.8, 1.4);
    c.quadraticCurveTo(0, 0, -2.8, 1.4);
  });
  c.restore();
}

function pig(wing: 'up' | 'down'): Drawing {
  return (c) => {
    line(c, INK, 2.4, () => { c.moveTo(-13, 0); c.bezierCurveTo(-19, 1, -18, -6, -15, -4); });
    line(c, '#ff86bd', 1.3, () => { c.moveTo(-13, 0); c.bezierCurveTo(-19, 1, -18, -6, -15, -4); });
    for (const x of [-9, -4, 1, 5]) shape(c, '#ff86bd', () => c.roundRect(x - 1.6, 6, 3.4, 5, 1.2));
    oval(c, '#ffa9d0', -3, 1.5, 11.5, 8.3);
    oval(c, '#ffc6e0', -3, 5, 7, 3, false);
    ear(c, 3, -7.4, -0.5);
    oval(c, '#ffa9d0', 7, -2, 7.6, 7.2);
    ear(c, 10, -8, 0.35);
    oval(c, '#ff6fae', 4.6, 1.2, 1.8, 1.2, false);
    oval(c, '#ffffff', 8.6, -4, 2.1, 2.6);
    oval(c, INK, 9.4, -3.7, 1, 1.4, false);
    oval(c, '#ffffff', 9.7, -4.3, 0.4, 0.4, false);
    oval(c, '#ff86bd', 13.6, -0.4, 2.9, 3.4);
    oval(c, INK, 13.2, -0.6, 0.5, 1, false);
    oval(c, INK, 14.9, -0.6, 0.5, 1, false);
    line(c, INK, 0.9, () => c.arc(9, 1.8, 2.6, 0.3, Math.PI * 0.75));
    // Fluffy wing, hinged at the shoulder.
    c.translate(-4, -2);
    c.rotate(wing === 'up' ? 0.35 : -0.75);
    shape(c, '#ffffff', () => {
      c.moveTo(3, 1);
      c.quadraticCurveTo(1, -11, -9, -11);
      c.quadraticCurveTo(-8, -8.5, -9.5, -7);
      c.quadraticCurveTo(-7, -5.5, -8, -3.5);
      c.quadraticCurveTo(-5.5, -2.5, -5.5, 0);
      c.quadraticCurveTo(-1, 3.5, 3, 1);
    });
  };
}

// --- food you throw ---

/** Stack a burger from the bottom bun up; each level keeps the layers before it. */
function burger(level: number): Drawing {
  const loaded = level >= 3;
  const layers: [height: number, draw: (c: Ctx, y: number) => void][] = [
    [2.6, (c, y) => shape(c, '#e79a3f', () => c.roundRect(-6.5, y - 2.8, 13, 3.2, [0.6, 0.6, 2, 2]))],
    [2.6, (c, y) => shape(c, '#7a3b1d', () => c.roundRect(-7.2, y - 2.8, 14.4, 3, 1.4))],
  ];
  if (level >= 1) {
    layers.push([1.8, (c, y) => {
      const wave = () => {
        c.moveTo(-7.8, y - 0.8);
        for (let x = -7.8; x < 7; x += 3.9) c.quadraticCurveTo(x + 1, y - 2.8, x + 1.95, y - 0.8), c.quadraticCurveTo(x + 2.9, y + 1, x + 3.9, y - 0.8);
      };
      line(c, INK, 2.8, wave);
      line(c, '#e0393e', 1.7, wave);
      line(c, '#ffc9b0', 0.5, wave);
    }]);
  }
  if (level >= 2) {
    // Melted over the bacon, so both show.
    layers.push([1.5, (c, y) =>
      polygon(c, '#ffd02e', [[-7.2, y - 1.6], [7.2, y - 1.6], [6.6, y], [4.6, y + 3], [2.6, y], [-0.6, y], [-2.8, y + 3.6], [-5, y], [-6.8, y]])]);
  }
  if (loaded) {
    layers.push([1.8, (c, y) => {
      shape(c, '#ff4a3d', () => c.roundRect(-6.8, y - 1.9, 6.4, 2, 0.8));
      shape(c, '#ff4a3d', () => c.roundRect(0.4, y - 1.9, 6.4, 2, 0.8));
    }]);
    layers.push([1.1, (c, y) => shape(c, '#f3e3ff', () => c.roundRect(-6, y - 1.2, 12, 1.3, 0.6))]);
    layers.push([1.9, (c, y) => shape(c, '#6ddb45', () => {
      c.moveTo(-8, y - 1.8);
      for (let x = -8; x < 7.9; x += 3.2) c.quadraticCurveTo(x + 1.6, y + 2.4, x + 3.2, y - 1);
      c.lineTo(7.4, y - 2.2);
      c.lineTo(-7.4, y - 2.2);
      c.closePath();
    })]);
  }
  layers.push([4.6, (c, y) => {
    shape(c, '#f2ab4b', () => {
      c.moveTo(-6.9, y);
      c.bezierCurveTo(-7.2, y - 6.4, 7.2, y - 6.4, 6.9, y);
      c.closePath();
    });
    for (const [x, dy] of [[-3.4, -2.6], [-0.6, -3.7], [2.2, -2.9], [0.6, -1.7], [4.4, -1.6]]) {
      oval(c, '#fff3cf', x, y + dy, 0.75, 0.42, false, x * 0.15);
    }
  }]);
  const total = layers.reduce((sum, [h]) => sum + h, 0);
  return (c) => {
    c.lineWidth = 0.8;
    let y = total / 2;
    for (const [height, draw] of layers) {
      draw(c, y);
      y -= height;
    }
  };
}

const fry: Drawing = (c) => {
  shape(c, '#ffd54a', () => c.roundRect(-6, -1.4, 12, 2.8, 0.6));
  shape(c, '#fff0a3', () => c.roundRect(-5.2, -0.9, 10, 0.8, 0.4), false);
};

const ring: Drawing = (c) => {
  shape(c, '#e8a23c', () => {
    c.arc(0, 0, 4.6, 0, Math.PI * 2);
    c.moveTo(1.9, 0);
    c.arc(0, 0, 1.9, 0, Math.PI * 2, true);
  });
  line(c, '#ffd98a', 0.9, () => c.arc(0, 0, 3.4, 3.4, 5));
  oval(c, '#a86414', 2.4, 2, 0.4, 0.4, false);
  oval(c, '#a86414', -2, 2.6, 0.4, 0.4, false);
};

const token: Drawing = (c) => {
  oval(c, '#ffb800', 0, 0, 7.2);
  oval(c, '#ffe45c', 0, 0, 5.4, 5.4, false);
  const star = Array.from({ length: 10 }, (_, i): [number, number] => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? 1.9 : 4.4;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  });
  c.lineWidth = 0.6;
  polygon(c, '#ff5fa8', star);
};

// --- produce ---

/** Grumpy cartoon face, looking left towards the pig. */
function face(c: Ctx, x: number, y: number, s = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineWidth = 0.6;
  for (const side of [-1, 1]) {
    oval(c, '#ffffff', side * 2.1, 0, 1.7, 2);
    oval(c, INK, side * 2.1 - 0.5, 0.3, 0.8, 1, false);
    line(c, INK, 0.9, () => { c.moveTo(side * 0.6, -1.5); c.lineTo(side * 3.6, -2.8); });
  }
  line(c, INK, 0.8, () => c.arc(0, 5.2, 1.9, Math.PI * 1.15, Math.PI * 1.85));
  c.restore();
}

const LEAF = '#3fae49';

const PRODUCE: Record<Produce, [number, number, Drawing]> = {
  strawberry: [22, 24, (c) => {
    shape(c, '#ff3355', () => {
      c.moveTo(0, 10);
      c.bezierCurveTo(-7, 6, -10, -1, -7.5, -5);
      c.bezierCurveTo(-5, -8, 5, -8, 7.5, -5);
      c.bezierCurveTo(10, -1, 7, 6, 0, 10);
    });
    for (const [x, y] of [[-6, -2.5], [6, -2.5], [-5, 3], [5, 3], [-1.8, 7], [2, 6.8]]) oval(c, '#ffe07a', x, y, 0.5, 0.8, false);
    polygon(c, LEAF, [[-7, -7], [-3, -8], [-2, -11], [0.5, -8.2], [4, -10.5], [4, -7.8], [7.5, -6.5], [3, -5], [0, -3.6], [-3, -5]]);
    face(c, 0, 0);
  }],
  orange: [22, 24, (c) => {
    oval(c, '#ff9a1f', 0, 1, 8.8);
    oval(c, '#ffc463', -4.4, -3.2, 2, 1.3, false, -0.7);
    oval(c, LEAF, 3.4, -8.4, 3.8, 1.8, true, -0.4);
    line(c, INK, 1.4, () => { c.moveTo(0, -7.6); c.lineTo(0.4, -9.8); });
    face(c, 0, 0.6);
  }],
  watermelon: [24, 22, (c) => {
    const wedge = (r: number, top: number) => () => {
      c.arc(0, -6, r, 0.12, Math.PI - 0.12);
      c.lineTo(0, top);
      c.closePath();
    };
    shape(c, '#2f9e44', wedge(11, -6.5));
    shape(c, '#e9ffd0', wedge(9.2, -6.4), false);
    shape(c, '#ff4f6d', wedge(8.1, -6.3), false);
    for (const [x, y] of [[-5.6, -2.6], [5.6, -2.6], [-3.2, 0.6], [3.4, 0.4]]) oval(c, INK, x, y, 0.5, 0.9, false);
    face(c, 0, -2.8, 0.85);
  }],
  carrot: [30, 18, (c) => {
    for (const [y, tilt] of [[-3, -0.5], [0, 0], [3, 0.5]]) oval(c, LEAF, 10, y, 4.4, 1.7, true, tilt);
    shape(c, '#ff8420', () => {
      c.moveTo(-14, 0.5);
      c.quadraticCurveTo(-4, -6.5, 6, -5.6);
      c.quadraticCurveTo(9.6, 0, 6, 5.6);
      c.quadraticCurveTo(-4, 6, -14, 0.5);
    });
    for (const [x, y] of [[-8, -1.4], [-5, 3], [5.4, -2.8]]) line(c, '#c9560a', 0.9, () => { c.moveTo(x, y); c.lineTo(x + 1.8, y); });
    face(c, 0.6, -1, 0.85);
  }],
  eggplant: [32, 18, (c) => {
    shape(c, '#7b3fc0', () => {
      c.moveTo(8, -3.6);
      c.bezierCurveTo(0, -5, -4, -7.5, -9, -6);
      c.bezierCurveTo(-15, -4, -15, 5, -8.6, 6.6);
      c.bezierCurveTo(-3, 7.6, 1, 4.6, 8, 3.6);
      c.closePath();
    });
    oval(c, '#b98af0', -9.4, -3.4, 2.4, 1, false, -0.5);
    polygon(c, LEAF, [[7, -5], [11, -2], [14, -1.6], [14, 1.2], [11, 2], [7, 5], [7.6, 1.6], [4, 0], [7.6, -1.6]]);
    face(c, -5, 0, 0.9);
  }],
  pineapple: [22, 36, (c) => {
    for (const [x, tilt, h] of [[-3.4, -0.6, 5], [3.4, 0.6, 5], [0, 0, 6.4]]) oval(c, LEAF, x, -9.4, 1.9, h, true, tilt);
    oval(c, '#ffc928', 0, 3.6, 7.6, 9.4);
    c.save();
    c.beginPath();
    c.ellipse(0, 3.6, 7, 8.8, 0, 0, Math.PI * 2);
    c.clip();
    for (let i = -20; i <= 20; i += 4) {
      line(c, '#d98a12', 0.6, () => { c.moveTo(i, -8); c.lineTo(i + 16, 16); c.moveTo(i, -8); c.lineTo(i - 16, 16); });
    }
    c.restore();
    face(c, 0, 2.6);
  }],
  broccoli: [24, 22, (c) => {
    shape(c, '#a5dd6a', () => {
      c.moveTo(-3.4, -1);
      c.lineTo(-4.4, 10);
      c.lineTo(4.4, 10);
      c.lineTo(3.4, -1);
      c.closePath();
    });
    const florets: [number, number, number][] = [[-6.4, -1.4, 3.8], [6.4, -1.4, 3.8], [-3.4, -5.4, 4], [3.4, -5.4, 4], [0, -2, 4.4]];
    for (const [x, y, r] of florets) oval(c, '#2f9e44', x, y, r);
    for (const [x, y, r] of florets) oval(c, '#43bd55', x, y, r - 0.7, r - 0.7, false);
    face(c, 0, -2.4);
  }],
  grapes: [24, 30, (c) => {
    line(c, INK, 2, () => { c.moveTo(0, -12.5); c.lineTo(0, -7); });
    oval(c, LEAF, 4.4, -9.4, 4.2, 2, true, 0.3);
    const rows: [number, number][] = [[-6, -4.5], [6, -4.5], [-3.6, 1.2], [3.6, 1.2], [0, 7.6], [0, -4]];
    for (const [x, y] of rows) {
      oval(c, '#9a4fe0', x, y, 3.9);
      oval(c, '#cfa0ff', x - 1.4, y - 1.6, 0.9, 0.7, false);
    }
    face(c, 0, -2);
  }],
};

const seed: Drawing = (c) => {
  oval(c, '#fff6d8', 0, 0, 2.7);
  oval(c, '#ffffff', -0.8, -0.8, 0.9, 0.7, false);
};

const miniPoop: Drawing = (c) => {
  c.scale(0.2, 0.2);
  c.translate(0, 5);
  c.lineWidth = 4;
  swirl(c, BROWN, BROWN_SHINE);
  for (const x of [-9, 9]) {
    oval(c, '#ffffff', x, -4, 7, 8, false);
    oval(c, INK, x - 2, -3, 3.4, 4, false);
  }
};

const cheese: Drawing = (c) => {
  polygon(c, '#ffd02e', [[-6.5, 1], [5, -5], [6.5, 1], [6.5, 5], [-6.5, 5]]);
  line(c, INK, 0.7, () => { c.moveTo(-6.5, 1); c.lineTo(6.5, 1); });
  oval(c, '#e0a800', -2, 3, 1.1, 1.1, false);
  oval(c, '#e0a800', 3, 3.2, 0.8, 0.8, false);
  oval(c, '#e0a800', 3, -1.5, 1.1, 0.8, false);
};

const puff: Drawing = (c) => {
  const lobes: [number, number, number][] = [[-4.4, 1.6, 4], [4.4, 1.8, 3.8], [-1.6, -2.8, 4.4], [3, -2, 3.8], [0, 2.6, 4.4]];
  c.strokeStyle = '#4c8a1c';
  for (const [x, y, r] of lobes) oval(c, '#a6e34a', x, y, r);
  for (const [x, y, r] of lobes) oval(c, '#b9ef5e', x, y, r - 0.6, r - 0.6, false);
  oval(c, '#e2ffa0', -2.4, -4, 1.6, 1, false, -0.4);
};

export const ART = {
  pig: { up: sprite(42, 36, pig('up')), down: sprite(42, 36, pig('down')) },
  burgers: BURGERS.map((_, level) => sprite(20, 24, burger(level))),
  fry: sprite(14, 5, fry),
  ring: sprite(12, 12, ring),
  token: sprite(18, 18, token),
  puff: sprite(20, 18, puff),
  bullets: {
    seed: sprite(8, 8, seed),
    poop: sprite(18, 18, miniPoop),
    cheese: sprite(16, 14, cheese),
  },
  produce: Object.fromEntries(
    Object.entries(PRODUCE).map(([name, [w, h, draw]]) => [name, sprite(w, h, draw)]),
  ) as Record<Produce, Sprite>,
};

/** Draw a sprite centred on a point. */
export function stamp(c: Ctx, { image, width, height }: Sprite, x: number, y: number, scale = 1, angle = 0): void {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (scale !== 1) c.scale(scale, scale);
  c.drawImage(image, -width / 2, -height / 2, width, height);
  c.restore();
}

/** The emoji's three-tier swirl, shared by the boss and what she throws. */
function swirl(c: Ctx, fill: string, shine: string): void {
  shape(c, fill, () => {
    c.moveTo(-10, -24);
    c.bezierCurveTo(-6, -31, 1, -31, -2, -40);
    c.bezierCurveTo(9, -38, 16, -30, 12, -23);
    c.closePath();
  });
  oval(c, fill, 0, -19, 20, 10);
  oval(c, fill, 0, -1, 29, 14);
  oval(c, fill, 0, 17, 36, 13.5);
  // Cover the outlines where the tiers meet, so they read as one squishy pile.
  oval(c, fill, 1, -24, 9, 5, false);
  oval(c, fill, 0, -10, 16, 6, false);
  oval(c, fill, 0, 9, 25, 6, false);
  oval(c, shine, -14, -23, 3.4, 1.8, false, -0.5);
  oval(c, shine, -23, -5, 3.6, 2, false, -0.6);
  oval(c, shine, -29, 13, 4, 2.2, false, -0.5);
}

/** Auntie Sarah. Her teeth and tongue are the targets. */
export function drawAuntieSarah(
  c: Ctx, mouth: number, teeth: { x: number; alive: boolean }[], hurt: number, age: number, talking: boolean,
): void {
  c.save();
  c.lineWidth = 1.5;
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;

  // Wafting stink lines.
  for (const x of [-30, 31]) {
    line(c, 'rgba(190, 240, 90, 0.85)', 2, () => {
      for (let i = 0; i <= 10; i++) c.lineTo(x + Math.sin(i * 0.9 + age * 0.06) * 3, -14 - i * 2.4);
    });
  }
  swirl(c, BROWN, BROWN_SHINE);

  // Big emoji eyes, which narrow as she gets hurt.
  for (const x of [-8, 8]) {
    oval(c, '#ffffff', x, -18, 6.6, 7.6 - hurt * 2.5);
    oval(c, INK, x - 1.6, -17.4, 3, 3.6 - hurt, false);
    oval(c, '#ffffff', x - 2.6, -19, 1, 1, false);
  }

  // Mouth: a wide grin that flaps while she talks.
  const open = talking ? mouth * (0.65 + 0.35 * Math.sin(age * 0.45)) : mouth;
  const grin = () => {
    c.moveTo(-21, -open);
    c.lineTo(21, -open);
    c.bezierCurveTo(20, open * 1.5, -20, open * 1.5, -21, -open);
    c.closePath();
  };
  shape(c, '#571a2e', grin);
  c.save();
  c.beginPath();
  grin();
  c.clip();
  oval(c, `hsl(345, 95%, ${64 - hurt * 14}%)`, 10, open * 0.75, 10 + Math.sin(age * 0.08), 6);
  c.restore();
  for (const { x, alive } of teeth) {
    if (alive) shape(c, '#ffffff', () => c.roundRect(x - 1, -open, 9, open * 1.15, [0, 0, 2, 2]));
  }
  c.restore();
}

/** Speech bubble with its tail pointing right, towards the speaker. */
export function drawBubble(c: Ctx, x: number, y: number, width: number, height: number): void {
  c.save();
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  const r = 9;
  shape(c, '#ffffff', () => {
    c.moveTo(x + r, y);
    c.arcTo(x + width, y, x + width, y + height, r);
    c.lineTo(x + width, y + height * 0.45);
    c.lineTo(x + width + 18, y + height * 0.8);
    c.lineTo(x + width, y + height * 0.72);
    c.arcTo(x + width, y + height, x, y + height, r);
    c.arcTo(x, y + height, x, y, r);
    c.arcTo(x, y, x + width, y, r);
    c.closePath();
  });
  c.restore();
}

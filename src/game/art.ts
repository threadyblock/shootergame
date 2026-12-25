import type { Hero } from './heroes';
import { inflate, shadeRound, withShadow } from './light';
import { BURGERS } from './powerups';
import type { BossName } from './bosses';
import { BUTTERFLIES, type Butterfly, type Look } from './cast';

/** Cartoon art, drawn once with canvas paths at high resolution and then reused as images. */
type Ctx = CanvasRenderingContext2D;
type Drawing = (c: Ctx) => void;
type Point = [number, number];
export interface Sprite { image: HTMLCanvasElement; width: number; height: number }

/** How fancy the art looks: 1 is flat cartoon, 2 is softly shaded, 3 is glossy and 3D. */
export type Graphics = 1 | 2 | 3;
/** The style shapes are being drawn in right now. */
let style: Graphics = 1;

/** Pixels per game unit in the cached images. */
const DETAIL = 6;
/** Room for a shadow around each image, in game units. */
const SHADOW_ROOM = 4;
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
  if (style === 1) return { image, width, height };
  if (style === 2) inflate(image, DETAIL * 2, 1.1, 0.06);
  else inflate(image, Math.round(DETAIL * 1.6), 2.3, 0.75);
  return {
    image: withShadow(image, SHADOW_ROOM * DETAIL), width: width + SHADOW_ROOM * 2, height: height + SHADOW_ROOM * 2,
  };
}

/** A darker version of a "#rrggbb" colour. */
function darker(color: string): string {
  const channels = [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.55));
  return `rgb(${channels.join(', ')})`;
}

/** `size` is roughly the shape's smaller radius, so that 3D edges suit it. */
function shape(c: Ctx, fill: string, path: () => void, outline = true, size?: number): void {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  if (!outline) return;
  if (style < 3 || !fill.startsWith('#')) {
    c.stroke();
    return;
  }
  // In 3D, round off the edges with light on one side and shade on the other, instead of an ink line.
  const edge = size === undefined ? c.lineWidth * 1.6 : Math.min(size * 0.3, 4);
  c.save();
  c.clip();
  for (const [side, color] of [[-1, 'rgba(70, 0, 70, 0.2)'], [1, 'rgba(255, 255, 255, 0.3)']] as const) {
    c.save();
    c.translate(side * edge * 0.5, side * edge * 0.6);
    c.beginPath();
    path();
    c.restore();
    c.strokeStyle = color;
    // Overlay brightens without washing the colour out.
    c.globalCompositeOperation = side === 1 ? 'overlay' : 'multiply';
    for (const width of [0.8, 1.6, 2.4]) {
      c.lineWidth = edge * width;
      c.stroke();
    }
  }
  c.restore();
  c.save();
  c.strokeStyle = darker(fill);
  c.lineWidth *= 0.6;
  c.beginPath();
  path();
  c.stroke();
  c.restore();
}

function oval(c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx, outline = true, tilt = 0): void {
  shape(c, fill, () => c.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2), outline, Math.min(rx, ry));
}

function polygon(c: Ctx, fill: string, points: [number, number][], outline = true): void {
  const spread = (axis: 0 | 1) => Math.max(...points.map((p) => p[axis])) - Math.min(...points.map((p) => p[axis]));
  shape(c, fill, () => {
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  }, outline, Math.min(spread(0), spread(1)) / 2);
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

// --- heroes ---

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

type Wing = 'up' | 'down';

function pig(wing: Wing): Drawing {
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
    flapping(c, wing, '#ffffff');
  };
}

/** Fluffy wing, hinged at the shoulder. */
function flapping(c: Ctx, wing: Wing, color: string): void {
  c.translate(-4, -2);
  c.rotate(wing === 'up' ? 0.35 : -0.75);
  shape(c, color, () => {
    c.moveTo(3, 1);
    c.quadraticCurveTo(1, -11, -9, -11);
    c.quadraticCurveTo(-8, -8.5, -9.5, -7);
    c.quadraticCurveTo(-7, -5.5, -8, -3.5);
    c.quadraticCurveTo(-5.5, -2.5, -5.5, 0);
    c.quadraticCurveTo(-1, 3.5, 3, 1);
  });
}

function cow(wing: Wing): Drawing {
  const [hide, patch, pink] = ['#fff6ea', '#5b4256', '#ffb3c4'];
  return (c) => {
    const tail = () => { c.moveTo(-13, 0); c.bezierCurveTo(-18, 0, -17, 4, -18, 7); };
    line(c, INK, 2.6, tail);
    line(c, hide, 1.3, tail);
    oval(c, patch, -18, 8, 1.7, 2.4);
    for (const x of [-9, -4.5, 1, 5]) {
      shape(c, hide, () => c.roundRect(x - 1.7, 6, 3.5, 5.4, 1));
      shape(c, patch, () => c.roundRect(x - 1.7, 9.4, 3.5, 2.2, 0.8));
    }
    oval(c, pink, -5.6, 9, 3.2, 2.2);
    oval(c, hide, -3, 1.5, 11.5, 8.3);
    oval(c, patch, -10, -0.4, 2.8, 3.9, false, 0.3);
    oval(c, patch, 0.2, 5.4, 3.6, 2.6, false, -0.2);
    oval(c, patch, -4.6, 6.6, 1.5, 1.2, false);
    // Horns first, so the head overlaps them.
    for (const [x, lean] of [[3.6, -1], [9.6, 1]]) {
      shape(c, '#ffe2a0', () => {
        c.moveTo(x - 1.7, -7);
        c.quadraticCurveTo(x - 1.4 + lean, -11, x + lean * 2.6, -13.2);
        c.quadraticCurveTo(x + 2.2 + lean, -10, x + 1.7, -7);
        c.closePath();
      });
    }
    oval(c, patch, -0.8, -5.6, 3.6, 2, true, 0.35);
    oval(c, hide, 7, -2.6, 7, 7);
    oval(c, patch, 4, -4.4, 2.9, 3.6, false, 0.3);
    oval(c, '#ffffff', 8.4, -4.8, 2.1, 2.6);
    oval(c, INK, 9.2, -4.5, 1, 1.4, false);
    oval(c, '#ffffff', 9.5, -5.1, 0.4, 0.4, false);
    oval(c, pink, 11.4, 1.4, 5.2, 3.7);
    oval(c, INK, 10.4, 0.3, 0.6, 0.9, false);
    oval(c, INK, 13.8, 0.3, 0.6, 0.9, false);
    line(c, INK, 0.9, () => c.arc(11.6, 1.2, 2.6, 0.35, Math.PI * 0.75));
    flapping(c, wing, '#ffffff');
  };
}

function chicken(wing: Wing): Drawing {
  const [feather, red, orange] = ['#ffd34f', '#f0433f', '#ff9326'];
  return (c) => {
    for (const [tilt, color] of [[0.95, '#f29a2e'], [0.5, '#ffb93b'], [0.05, '#f29a2e']] as const) {
      oval(c, color, -13.5 - Math.cos(tilt) * 1.5, -1 - Math.sin(tilt) * 5, 5.4, 2.3, true, tilt);
    }
    // Feet tucked back in flight.
    for (const x of [-6, 0]) {
      const leg = () => {
        c.moveTo(x, 9); c.lineTo(x - 2, 13);
        c.moveTo(x - 4.6, 12.6); c.lineTo(x - 2, 13); c.lineTo(x - 3.4, 15.4);
        c.moveTo(x - 2, 13); c.lineTo(x + 0.6, 14.8);
      };
      line(c, INK, 2.6, leg);
      line(c, orange, 1.2, leg);
    }
    for (const [x, y, r] of [[4, -10.4, 2], [7, -12, 2.4], [10, -10.6, 2]]) oval(c, red, x, y, r, r * 1.15);
    oval(c, feather, -3, 1.8, 11.5, 8.6);
    oval(c, '#ffeaa0', -2, 5.6, 7, 3, false);
    polygon(c, orange, [[12, -5.4], [18.6, -2.6], [12, -0.6]]);
    line(c, INK, 0.8, () => { c.moveTo(12.6, -2.8); c.lineTo(16.6, -2.7); });
    oval(c, red, 12, 2, 1.7, 2.5);
    oval(c, feather, 7, -3.4, 6.6, 7);
    oval(c, '#ff9d5c', 5.4, 0, 1.8, 1.2, false);
    oval(c, '#ffffff', 8.8, -5, 2.1, 2.6);
    oval(c, INK, 9.6, -4.7, 1, 1.4, false);
    oval(c, '#ffffff', 9.9, -5.3, 0.4, 0.4, false);
    flapping(c, wing, '#fff3c4');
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

const FOOD: Record<Exclude<Look, Butterfly>, [number, number, Drawing]> = {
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
  dumpling: [24, 20, (c) => {
    shape(c, '#fff0d0', () => {
      c.moveTo(-10, 5);
      c.bezierCurveTo(-11, -9, 11, -9, 10, 5);
      c.quadraticCurveTo(0, 9.5, -10, 5);
    });
    // Pinched pleats along the top.
    for (let i = -2; i <= 2; i++) oval(c, '#ffe2b0', i * 3.4, -5.4 + Math.abs(i) * 1.3, 2, 2.4, true, i * 0.35);
    oval(c, '#e8b878', 0, 6, 6, 1, false);
    face(c, 0, 1.6);
  }],
  eggroll: [28, 16, (c) => {
    shape(c, '#d98a35', () => c.roundRect(-11.5, -5.5, 23, 11, 5));
    oval(c, '#f4cf8a', 9.4, 0, 2.6, 4.6);
    oval(c, '#7cc55a', 9.6, -1.6, 1.3, 1.3, false);
    oval(c, '#ff8a3d', 9.4, 1.6, 1.3, 1.3, false);
    for (const [x, y] of [[-8, -3], [3, -3.6], [5, 3], [-6, 3.4]]) oval(c, '#b5651d', x, y, 1.3, 0.8, false);
    line(c, '#a85a1a', 0.9, () => { c.moveTo(2, -5); c.quadraticCurveTo(6, 0, 3, 5); });
    face(c, -3, 0);
  }],
  cookie: [26, 22, (c) => {
    // The paper fortune sticks out of the fold.
    polygon(c, '#ffffff', [[5, 1], [12, 4], [11, 7.4], [4, 5]]);
    line(c, '#ff5a5a', 0.7, () => { c.moveTo(7, 3.6); c.lineTo(10.6, 5.2); });
    shape(c, '#f0b35a', () => {
      c.moveTo(-10.5, 4);
      c.bezierCurveTo(-11, -11, 11, -11, 10.5, 4);
      c.bezierCurveTo(8, 9.5, 2.6, 8, 0, 3.4);
      c.bezierCurveTo(-2.6, 8, -8, 9.5, -10.5, 4);
    });
    line(c, '#ffd994', 1.4, () => { c.moveTo(-7, -3); c.quadraticCurveTo(-4, -6.4, 0, -6.6); });
    face(c, 0, -1);
  }],
  shrimp: [28, 22, (c) => {
    polygon(c, '#ff6b4a', [[7, 3], [13, 1], [11, 5], [13, 9], [7, 6.6]]);
    shape(c, '#ff9d7a', () => {
      c.moveTo(-10, 1);
      c.bezierCurveTo(-10, -9, 8, -10, 9.4, 3.4);
      c.quadraticCurveTo(9, 7, 6.4, 7);
      c.quadraticCurveTo(4, 2, -1, 4.4);
      c.quadraticCurveTo(-8, 7, -10, 1);
    });
    line(c, '#ffd0ba', 1.2, () => { c.moveTo(2, -6); c.quadraticCurveTo(1, -2, 2.6, 2); c.moveTo(6, -4); c.quadraticCurveTo(4.6, -1, 6, 3); });
    line(c, INK, 0.8, () => { c.moveTo(-8, -4); c.quadraticCurveTo(-11, -9, -13, -7); c.moveTo(-6, -5.4); c.quadraticCurveTo(-8, -10, -10, -10); });
    face(c, -4.4, -0.6, 0.95);
  }],
  takeout: [24, 28, (c) => {
    line(c, '#8a8fa8', 1, () => { c.moveTo(-7, -5); c.bezierCurveTo(-7, -14, 7, -14, 7, -5); });
    for (const x of [-4, 0, 4]) line(c, '#ffd76a', 1.8, () => { c.moveTo(x, -4); c.quadraticCurveTo(x + 3, -9, x - 1.4, -8.6); });
    polygon(c, '#ffffff', [[-9.5, -5], [9.5, -5], [7, 11], [-7, 11]]);
    polygon(c, '#e9e3f5', [[-9.5, -5], [-5, -7.4], [0, -5]]);
    polygon(c, '#e9e3f5', [[9.5, -5], [5, -7.4], [0, -5]]);
    polygon(c, '#ff4d5e', [[-4.6, 7], [0, 4.6], [4.6, 7]], false);
    polygon(c, '#ff4d5e', [[-3, 7], [3, 7], [3, 9.4], [-3, 9.4]], false);
    face(c, 0, 0);
  }],
  noodles: [28, 30, (c) => {
    for (const x of [4, 8]) line(c, INK, 2.2, () => { c.moveTo(x - 2, -4); c.lineTo(x + 3, -13); });
    for (const x of [4, 8]) line(c, '#e0a458', 1.2, () => { c.moveTo(x - 2, -4); c.lineTo(x + 3, -13); });
    for (const x of [-6, -2, 2, 6]) oval(c, '#ffd76a', x, -3.6, 3.2, 2.8);
    oval(c, '#7cc55a', -4, -5.4, 1.6, 1, false);
    oval(c, '#ff8f6b', 1, -5.6, 1.6, 1, false);
    shape(c, '#e8364f', () => {
      c.moveTo(-11, -2.6);
      c.lineTo(11, -2.6);
      c.bezierCurveTo(10, 5, 6, 8, 4, 8);
      c.lineTo(-4, 8);
      c.bezierCurveTo(-6, 8, -10, 5, -11, -2.6);
    });
    line(c, '#ffd76a', 1, () => { c.moveTo(-9.6, -0.8); c.lineTo(9.6, -0.8); });
    face(c, 0, 2.8);
  }],
  bao: [26, 28, (c) => {
    line(c, '#e8364f', 1.6, () => { c.moveTo(0, -12); c.lineTo(0, -5); });
    shape(c, '#fff6ea', () => {
      c.moveTo(0, -8);
      c.bezierCurveTo(4, -5, 11, -5, 10.4, 3);
      c.bezierCurveTo(10, 9.4, -10, 9.4, -10.4, 3);
      c.bezierCurveTo(-11, -5, -4, -5, 0, -8);
    });
    for (const x of [-5, -1.8, 1.8, 5]) line(c, '#e3c9b0', 1, () => { c.moveTo(0, -6.4); c.quadraticCurveTo(x * 0.6, -4.6, x, -2.6); });
    face(c, 0, 2);
  }],
};

// --- butterflies ---

/** Wing colours: main, spots. */
const WINGS: Record<Butterfly, [string, string]> = {
  monarch: ['#ff8a1f', '#fff1c9'],
  rose: ['#ff6fb5', '#ffe0f0'],
  lemon: ['#fff05a', '#ff9d2e'],
  violet: ['#b06bff', '#ffd93b'],
  golden: ['#ffc928', '#ffffff'],
  perched: ['#ff5a5a', '#ffe07a'],
  hanging: ['#ff5a5a', '#ffe07a'],
};

/** Wings are separate from the body so they can flap. */
const wings = (name: Butterfly): Drawing => (c) => {
  const [main, spots] = WINGS[name];
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    shape(c, main, () => {
      c.moveTo(0, 1);
      c.bezierCurveTo(2, -5, 7, -12, 11.5, -9.5);
      c.bezierCurveTo(14, -6, 10, 0, 5, 1.6);
      c.bezierCurveTo(10, 1.6, 11, 6, 8, 8.8);
      c.bezierCurveTo(5, 11, 1.4, 7, 0, 1);
    });
    oval(c, spots, 8.8, -5.8, 2, 1.6, false, -0.7);
    oval(c, spots, 6.6, 5.4, 1.5, 1.7, false);
    oval(c, INK, 11, -8, 0.8, 0.8, false);
    line(c, INK, 0.5, () => { c.moveTo(1, 0); c.lineTo(6.5, -4); c.moveTo(1, 1.6); c.lineTo(5, 4); });
    c.restore();
  }
};

const butterflyBody: Drawing = (c) => {
  for (const side of [-1, 1]) {
    line(c, INK, 0.9, () => { c.moveTo(side, -5); c.quadraticCurveTo(side * 2, -9, side * 4.4, -9.6); });
    oval(c, INK, side * 4.4, -9.6, 0.9, 0.9, false);
  }
  oval(c, '#5b3a78', 0, 3.4, 1.9, 6);
  oval(c, '#7a52a0', 0, -2.4, 4.4, 4);
  face(c, 0, -2.8, 0.85);
};

/** A daisy for turret butterflies to sit on, stem down. */
const daisy: Drawing = (c) => {
  line(c, INK, 3, () => { c.moveTo(0, 0); c.lineTo(0, 8); });
  line(c, LEAF, 1.8, () => { c.moveTo(0, 0); c.lineTo(0, 8); });
  oval(c, LEAF, 4, 5.6, 3.6, 1.5, true, -0.4);
  c.lineWidth = 0.8;
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    oval(c, '#ffffff', Math.cos(angle) * 6, Math.sin(angle) * 2.4 - 1, 3, 1.8);
  }
  oval(c, '#ffc928', 0, -1, 3.2, 1.8);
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

const mold: Drawing = (c) => {
  const lumps: [number, number, number][] = [[-3, -1.6, 3.2], [3, -2, 3], [-1.8, 2.4, 3], [3, 2, 3.2], [0, 0, 3.6]];
  for (const [x, y, r] of lumps) oval(c, '#4fae8a', x, y, r);
  for (const [x, y, r] of lumps) oval(c, '#7fd4a8', x, y, r - 0.7, r - 0.7, false);
  for (const [x, y] of [[-3, -1], [2.6, -2.4], [3, 2.6], [-1.4, 3]]) oval(c, '#2f7a6a', x, y, 0.8, 0.8, false);
  for (const x of [-1.6, 1.6]) {
    oval(c, '#ffffff', x, -0.2, 1.4, 1.6, false);
    oval(c, INK, x - 0.4, 0, 0.7, 0.8, false);
  }
};

/** A small cloud of something that smells dreadful. */
const stink: Drawing = (c) => {
  const lumps: [number, number, number][] = [[-4, 1, 3.4], [4, 1, 3.4], [-1.6, -2.2, 3.6], [2.4, -2, 3], [0, 2, 3.6]];
  for (const [x, y, r] of lumps) oval(c, '#b9dc4c', x, y, r);
  for (const [x, y, r] of lumps) oval(c, '#d6ee7c', x, y, r - 0.7, r - 0.7, false);
  face(c, 0, 0.4, 0.8);
};

/** A tapioca pearl that looks remarkably like a bottom. */
function bobaButt(c: Ctx, x: number, y: number, r: number, tilt = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(r, r);
  c.lineWidth = 1 / r;
  // Narrow at the waist, with two round cheeks below.
  shape(c, '#8a4b2e', () => {
    c.moveTo(-0.6, -0.95);
    c.bezierCurveTo(-0.75, -0.4, -1.3, -0.3, -1.25, 0.3);
    c.bezierCurveTo(-1.2, 1.05, -0.3, 1.1, 0, 0.62);
    c.bezierCurveTo(0.3, 1.1, 1.2, 1.05, 1.25, 0.3);
    c.bezierCurveTo(1.3, -0.3, 0.75, -0.4, 0.6, -0.95);
    c.quadraticCurveTo(0, -0.75, -0.6, -0.95);
  });
  line(c, INK, 1.2 / r, () => { c.moveTo(0, 0.62); c.quadraticCurveTo(0.12, 0.1, 0, -0.4); });
  for (const side of [-1, 1]) oval(c, '#d49a74', side * 0.68, 0.05, 0.26, 0.17, false, side * 0.5);
  c.restore();
}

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

/** One flexed arm, mirrored for the other side. */
function dylanArm(c: Ctx, side: number, tattoo: () => void): void {
  const arm = () => { c.moveTo(side * 15, -2); c.lineTo(side * 31, 4); c.lineTo(side * 32, -14); };
  line(c, INK, 11.5, arm);
  line(c, '#d9583f', 9.5, arm);
  oval(c, '#d9583f', side * 32, -18, 5.6, 5.4);
  for (const x of [-2.4, 0, 2.4]) line(c, INK, 0.7, () => { c.moveTo(side * 32 + x, -22.5); c.lineTo(side * 32 + x, -19.5); });
  c.save();
  c.translate(side * 25, 1.5);
  tattoo();
  c.restore();
}

/** A hot dog with attitude: mustard mohawk, sunglasses and plenty of ink. */
const dylan: Drawing = (c) => {
  const blue = '#22306e';
  // Legs and high-tops.
  for (const x of [-7, 7]) {
    line(c, INK, 5, () => { c.moveTo(x, 30); c.lineTo(x, 39); });
    shape(c, '#ffffff', () => c.roundRect(x - 7, 37, 11, 6, [4, 2, 2, 2]));
  }
  shape(c, '#d99548', () => c.roundRect(-19, -27, 38, 60, 17));
  dylanArm(c, -1, () => {
    // An anchor.
    line(c, blue, 1.1, () => {
      c.moveTo(0, -3); c.lineTo(0, 3); c.moveTo(-1.8, -1.4); c.lineTo(1.8, -1.4);
      c.moveTo(-3, 0.8); c.quadraticCurveTo(-2.4, 3.2, 0, 3.2); c.quadraticCurveTo(2.4, 3.2, 3, 0.8);
    });
  });
  dylanArm(c, 1, () => {
    polygon(c, blue, [[1.2, -4], [-2.4, 0.6], [-0.2, 0.6], [-1.2, 4], [2.6, -0.8], [0.4, -0.8]], false); // A lightning bolt.
  });
  // Mustard mohawk.
  shape(c, '#ffd02e', () => {
    c.moveTo(-7, -36);
    c.quadraticCurveTo(-9, -43, -4, -41);
    c.quadraticCurveTo(-3, -48, 1, -43);
    c.quadraticCurveTo(5, -48, 5, -41);
    c.quadraticCurveTo(10, -42, 7, -35);
    c.closePath();
  });
  shape(c, '#d9583f', () => c.roundRect(-11.5, -39, 23, 74, 11.5));
  line(c, 'rgba(255, 205, 180, 0.7)', 2, () => { c.moveTo(-7.6, -30); c.lineTo(-7.6, -27); });
  // The bun hugs him from both sides.
  for (const side of [-1, 1]) shape(c, '#f2bd74', () => c.roundRect(side * 15 - 5.5, -23, 11, 54, 5.5));
  // Sunglasses and a cocky grin.
  line(c, INK, 1.8, () => { c.moveTo(-11, -27); c.lineTo(11, -27); });
  for (const side of [-1, 1]) {
    shape(c, '#1a0730', () => c.roundRect(side * 5.3 - 4.6, -28, 9.2, 7.4, [1, 1, 3.6, 3.6]));
    line(c, 'rgba(255, 255, 255, 0.85)', 1, () => { c.moveTo(side * 5.3 - 2.6, -23.4); c.lineTo(side * 5.3 + 0.2, -26.4); });
  }
  shape(c, '#ffffff', () => { c.moveTo(-6, -15.5); c.quadraticCurveTo(1, -13.6, 7.5, -17.4); c.quadraticCurveTo(5, -8.6, -1, -10); c.quadraticCurveTo(-5, -11, -6, -15.5); });
  // A heart for his mum, a star and some barbed wire.
  shape(c, '#ff2f5e', () => {
    c.moveTo(0, 11);
    c.bezierCurveTo(-11, 2, -7, -5.5, 0, -0.5);
    c.bezierCurveTo(7, -5.5, 11, 2, 0, 11);
  });
  shape(c, '#fff3d0', () => c.roundRect(-8.6, 1, 17.2, 5.4, 1));
  c.fillStyle = blue;
  c.font = 'bold 5px ui-monospace, Menlo, Consolas, monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('MOM', 0, 4);
  polygon(c, blue, Array.from({ length: 10 }, (_, i): [number, number] => {
    const [angle, r] = [(i / 10) * Math.PI * 2 - Math.PI / 2, i % 2 ? 1.6 : 4];
    return [Math.cos(angle) * r, 18 + Math.sin(angle) * r];
  }), false);
  line(c, blue, 1, () => {
    for (let x = -8.4; x <= 8.4; x += 2.1) c.lineTo(x, 27 + (Math.round(x / 2.1) % 2 ? 1.4 : -1.4));
  });
};

const nut: Drawing = (c) => {
  shape(c, '#dda55f', () => {
    c.moveTo(-1, -3);
    c.bezierCurveTo(-3, -6, -9, -5, -9, 0);
    c.bezierCurveTo(-9, 5, -3, 6, -1, 3);
    c.bezierCurveTo(1, 6, 8.4, 5, 8.4, 0);
    c.bezierCurveTo(8.4, -5, 1, -6, -1, -3);
  });
  line(c, '#a86f32', 0.8, () => {
    for (const x of [-6, -3.6, 2.4, 5]) { c.moveTo(x, -2.4); c.lineTo(x + 0.6, 2.4); }
  });
};

/** How far to shrink each boss to hero size, and how far down to move it first. */
const MINI: Record<BossName, [scale: number, down: number]> = {
  sarah: [0.43, 5], richard: [0.38, 8], kelly: [0.36, 3], boba: [0.33, 10],
};

/** A boss as a hero: small, facing the other way, and with wings. */
const miniBoss = (name: BossName) => (wing: Wing): Drawing => (c) => {
  const [scale, down] = MINI[name];
  c.save();
  c.scale(-scale, scale);
  c.translate(0, down);
  paintBoss(c, name, {
    mouth: 9, teeth: [-15, -4, 7].map((x) => ({ x, alive: true })), hurt: 0, age: 0, talking: false, mini: true,
  });
  c.restore();
  c.translate(-10.5, 2);
  flapping(c, wing, '#ffffff');
};

const flyer = (draw: (wing: Wing) => Drawing, width = 42) => ({ up: sprite(width, 36, draw('up')), down: sprite(width, 36, draw('down')) });

const drawArt = () => ({
  heroes: {
    pig: flyer(pig), cow: flyer(cow), chicken: flyer(chicken),
    sarah: flyer(miniBoss('sarah'), 60), richard: flyer(miniBoss('richard'), 60), kelly: flyer(miniBoss('kelly'), 60), boba: flyer(miniBoss('boba'), 60),
  } satisfies Record<Hero, unknown>,
  burgers: BURGERS.map((_, level) => sprite(20, 24, burger(level))),
  dylan: sprite(82, 96, dylan),
  fry: sprite(14, 5, fry),
  ring: sprite(12, 12, ring),
  token: sprite(18, 18, token),
  puff: sprite(20, 18, puff),
  bullets: {
    seed: sprite(8, 8, seed),
    poop: sprite(18, 18, miniPoop),
    mold: sprite(16, 14, mold),
    stink: sprite(18, 16, stink),
    boba: sprite(20, 18, (c) => bobaButt(c, 0, 0, 6.6)),
    cheese: sprite(16, 14, cheese),
    nut: sprite(20, 13, nut),
    cookie: sprite(...FOOD.cookie),
  },
  food: Object.fromEntries(
    Object.entries(FOOD).map(([name, [w, h, draw]]) => [name, sprite(w, h, draw)]),
  ) as Record<Exclude<Look, Butterfly>, Sprite>,
  wings: Object.fromEntries(
    BUTTERFLIES.map((name) => [name, sprite(30, 26, wings(name))]),
  ) as Record<Butterfly, Sprite>,
  butterflyBody: sprite(14, 26, butterflyBody),
  daisy: sprite(22, 18, daisy),
});

function inStyle<T>(graphics: Graphics, draw: () => T): T {
  style = graphics;
  try {
    return draw();
  } finally {
    style = 1;
  }
}

const artCache = new Map<Graphics, ReturnType<typeof drawArt>>();
/** Draw a style's images ahead of time, so switching to it doesn't pause the game. */
export function prepareArt(graphics: Graphics): ReturnType<typeof drawArt> {
  let art = artCache.get(graphics);
  if (!art) artCache.set(graphics, (art = inStyle(graphics, drawArt)));
  return art;
}

/** The images for the style in use. */
export let ART = prepareArt(1);
let graphicsInUse: Graphics = 1;

export function useGraphics(graphics: Graphics): void {
  graphicsInUse = graphics;
  ART = prepareArt(graphics);
}

/** Draw a sprite centred on a point. `squeeze` narrows it, for flapping wings. */
export function stamp(c: Ctx, { image, width, height }: Sprite, x: number, y: number, scale = 1, angle = 0, squeeze = 1): void {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (scale !== 1 || squeeze !== 1) c.scale(scale * squeeze, scale);
  c.drawImage(image, -width / 2, -height / 2, width, height);
  c.restore();
}

const silhouettes = new WeakMap<Sprite, Sprite>();
/** A sprite as a dark, mysterious shape. */
export function silhouette(from: Sprite): Sprite {
  let dark = silhouettes.get(from);
  if (!dark) {
    const image = document.createElement('canvas');
    image.width = from.image.width;
    image.height = from.image.height;
    const c = image.getContext('2d')!;
    c.drawImage(from.image, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#1a0730';
    c.fillRect(0, 0, image.width, image.height);
    silhouettes.set(from, (dark = { ...from, image }));
  }
  return dark;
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

/** What the drawing needs to know about a boss, with coordinates centred on its mouth. */
export interface BossPose {
  /** Half height of the open mouth. */
  mouth: number;
  teeth: { x: number; alive: boolean }[];
  /** Damage so far, from 0 to 1. */
  hurt: number;
  age: number;
  talking: boolean;
  /** Drawn at hero size, so with bolder outlines and nothing drifting off it. */
  mini?: true;
}

/** Draw a boss. Their teeth and tongue are the targets. */
export function drawBoss(c: Ctx, name: BossName, pose: BossPose): void {
  if (graphicsInUse === 1) {
    paintBoss(c, name, pose);
    return;
  }
  // Paint on a separate layer first, so the light falls only on the boss.
  const { a, b } = c.getTransform();
  const scale = Math.hypot(a, b);
  const pixels = Math.ceil(LAYER_SIZE * scale);
  if (bossLayer.canvas.width !== pixels) bossLayer.canvas.width = bossLayer.canvas.height = pixels;
  bossLayer.setTransform(1, 0, 0, 1, 0, 0);
  bossLayer.clearRect(0, 0, pixels, pixels);
  bossLayer.setTransform(scale, 0, 0, scale, pixels / 2, pixels / 2);
  inStyle(graphicsInUse, () => paintBoss(bossLayer, name, pose));
  bossLayer.setTransform(scale, 0, 0, scale, 0, 0);
  shadeRound(bossLayer, LAYER_SIZE, graphicsInUse === 3 ? 1 : 0.7);
  c.drawImage(bossLayer.canvas, -LAYER_SIZE / 2, -LAYER_SIZE / 2, LAYER_SIZE, LAYER_SIZE);
}

const LAYER_SIZE = 140;
const bossLayer = document.createElement('canvas').getContext('2d')!;

function paintBoss(c: Ctx, name: BossName, pose: BossPose): void {
  c.save();
  c.lineWidth = pose.mini ? 2.5 : 1.5;
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  if (name === 'sarah') auntieSarah(c, pose);
  else if (name === 'richard') uncleRichard(c, pose);
  else if (name === 'kelly') auntieKelly(c, pose);
  else bubbleTea(c, pose);
  bossMouth(c, pose);
  c.restore();
}

/** Big emoji eyes, which narrow as the boss gets hurt. */
function bossEyes(c: Ctx, y: number, hurt: number): void {
  for (const x of [-8, 8]) {
    oval(c, '#ffffff', x, y, 6.6, 7.6 - hurt * 2.5);
    oval(c, INK, x - 1.6, y + 0.6, 3, 3.6 - hurt, false);
    oval(c, '#ffffff', x - 2.6, y - 1, 1, 1, false);
  }
}

/** A wide grin that flaps while the boss talks. */
function bossMouth(c: Ctx, { mouth, teeth, hurt, age, talking }: BossPose): void {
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
}

function auntieSarah(c: Ctx, { hurt, age, mini }: BossPose): void {
  // Wafting stink lines.
  for (const x of mini ? [] : [-30, 31]) {
    line(c, 'rgba(190, 240, 90, 0.85)', 2, () => {
      for (let i = 0; i <= 10; i++) c.lineTo(x + Math.sin(i * 0.9 + age * 0.06) * 3, -14 - i * 2.4);
    });
  }
  swirl(c, BROWN, BROWN_SHINE);
  bossEyes(c, -18, hurt);
}

/** A block of cheese that has been at the back of the fridge for far too long. */
function uncleRichard(c: Ctx, { hurt, age }: BossPose): void {
  // A wedge of blue cheese lying on its side: tip on the left, orange rind at the back.
  polygon(c, '#fff6cf', [[-43, -2], [18, -47], [38, -27]]);
  polygon(c, '#c9834a', [[18, -47], [24, -48], [43, -29], [38, -27]]);
  polygon(c, '#c9834a', [[38, -27], [43, -29], [43, 28], [38, 31]]);
  polygon(c, '#f3dc94', [[-43, -2], [38, -27], [38, 31], [-43, 31]]);
  const veins: Point[][] = [
    [[-42, 9], [-34, 11], [-30, 17], [-22, 18]], [[37, 2], [30, 5], [29, 12], [22, 17], [12, 18]],
    [[36, -17], [30, -14], [29, -7]], [[-8, 30], [-3, 22], [4, 25]],
  ];
  for (const vein of veins) line(c, '#5a8fa8', 2.2, () => vein.forEach(([x, y]) => c.lineTo(x, y)));
  for (const [x, y, r] of [[-34, 3, 2.6], [-13, 24, 3.4], [12, 25, 2.6], [32, -1, 2.4]]) {
    oval(c, '#cfae5c', x, y, r, r * 0.9);
  }
  const patches: [number, number, number][] = [
    [-29, 9, 4.6], [-35, 25, 5], [-27, 28, 3.6], [28, 10, 5], [33, 16, 3.8], [3, 28, 4.2], [30, 28, 4.4],
    [19, -41, 4.6], [27, -34, 3.8], [40, -8, 3.6],
  ];
  for (const [x, y, r] of patches) {
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const fur = r + 1.8 + Math.sin(age * 0.05 + i * 2) * 0.5;
      line(c, '#3f9478', 1, () => { c.moveTo(x, y); c.lineTo(x + Math.cos(angle) * fur, y + Math.sin(angle) * fur); });
    }
    oval(c, '#5fbf98', x, y, r, r * 0.9, false);
    oval(c, '#9be0bf', x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.35, false);
  }
  bossEyes(c, -19, hurt);
  // Thick round glasses, with an arm reaching back past the rind.
  line(c, INK, 2.4, () => { c.moveTo(17.6, -20); c.lineTo(37, -24); });
  line(c, INK, 2.4, () => { c.moveTo(-2, -20); c.quadraticCurveTo(0, -22.5, 2, -20); });
  for (const x of [-9.4, 9.4]) {
    c.save();
    c.lineWidth = 2.6;
    oval(c, 'rgba(170, 225, 255, 0.28)', x, -19, 8.4, 8.6);
    c.restore();
    line(c, 'rgba(255, 255, 255, 0.9)', 1.3, () => { c.moveTo(x + 2.4, -24); c.lineTo(x + 5, -20.5); });
  }
  // Bushy eyebrows and an uncle's moustache.
  for (const side of [-1, 1]) {
    line(c, INK, 3.6, () => { c.moveTo(side * 4, -30.5); c.quadraticCurveTo(side * 9, -34.5, side * 15, -31); });
    shape(c, '#6b4a2a', () => {
      c.moveTo(0, -12.5);
      c.quadraticCurveTo(side * 8, -16, side * 14, -10.5);
      c.quadraticCurveTo(side * 19, -8.5, side * 22, -12.5);
      c.quadraticCurveTo(side * 21, -4.5, side * 11, -6);
      c.quadraticCurveTo(side * 4, -6.5, 0, -9);
      c.closePath();
    });
  }
}

/** A big round bottom in spotty bloomers, in a bad mood, with a blonde ponytail. */
function auntieKelly(c: Ctx, { hurt, age }: BossPose): void {
  const [skin, shade] = ['#ffc4ad', '#ee9a86'];
  const sway = Math.sin(age * 0.05) * 4;
  // Ponytail swinging behind her.
  const tail = () => {
    c.moveTo(17, -37);
    c.bezierCurveTo(34, -52, 52 + sway, -36, 45 + sway, -14);
    c.bezierCurveTo(43 + sway, -4, 46 + sway, 2, 39 + sway * 1.5, 7);
    c.bezierCurveTo(37 + sway, -4, 31, -10, 32, -20);
    c.bezierCurveTo(32, -28, 26, -30, 17, -29);
    c.closePath();
  };
  shape(c, '#ffd84d', tail);
  line(c, '#d9a520', 1.2, () => {
    c.moveTo(24, -36); c.bezierCurveTo(38, -40, 42 + sway, -26, 39 + sway, -8);
    c.moveTo(24, -33); c.bezierCurveTo(34, -34, 37, -26, 36 + sway, -14);
  });
  // Legs and trainers.
  for (const x of [-15, 15]) {
    shape(c, skin, () => c.rect(x - 5, 26, 10, 13));
    shape(c, '#a85cff', () => c.roundRect(x - 11, 36, 17, 8, [5, 3, 2, 2]));
    line(c, '#ffffff', 1.4, () => { c.moveTo(x - 10, 42); c.lineTo(x + 5, 42); });
  }
  // Two round cheeks under a narrower back, outlined first so they join up.
  const parts: [number, number, number, number][] = [[0, -14, 25, 22], [-15, 9, 21, 24], [15, 9, 21, 24]];
  for (const part of parts) oval(c, skin, ...part);
  for (const [x, y, rx, ry] of parts) oval(c, skin, x, y, rx - 0.7, ry - 0.7, false);
  // Spotty bloomers with a frilly waistband.
  c.save();
  c.beginPath();
  for (const side of [-15, 15]) {
    c.moveTo(side + 20.3, 9);
    c.ellipse(side, 9, 20.3, 23.3, 0, 0, Math.PI * 2);
  }
  c.clip();
  c.fillStyle = '#8f4fe0';
  c.fillRect(-40, 14, 80, 30);
  for (const [x, y] of [[-29, 20], [-20, 26], [-12, 20], [-28, 30], [-10, 30], [10, 20], [20, 26], [29, 20], [12, 30], [28, 30]]) {
    oval(c, '#ffe07a', x, y, 2, 2, false);
  }
  c.restore();
  line(c, '#5f2ba8', 2, () => { c.moveTo(0, 25.5); c.quadraticCurveTo(-1.4, 21, 0, 17); });
  for (let x = -32; x <= 32; x += 6.4) oval(c, '#ffffff', x, 15, 3.6, 2.2);
  for (const side of [-1, 1]) oval(c, '#ff9fa0', side * 27, 3, 5, 3.4, false);
  // Hair swept back into a scrunchie.
  shape(c, '#ffd84d', () => {
    c.moveTo(-25, -19);
    c.bezierCurveTo(-27, -44, 24, -46, 25, -19);
    c.bezierCurveTo(20, -28, 8, -30, 2, -29);
    c.bezierCurveTo(-10, -29, -20, -27, -25, -19);
  });
  line(c, '#d9a520', 1.2, () => {
    c.moveTo(-19, -28); c.quadraticCurveTo(-4, -37, 15, -33);
    c.moveTo(-10, -31); c.quadraticCurveTo(2, -35, 15, -32);
  });
  oval(c, '#ff5fc4', 18, -33, 3.6, 5.6, true, 0.5);
  bossEyes(c, -18, hurt);
  // Fed-up eyelids and frowning brows.
  for (const side of [-1, 1]) {
    shape(c, shade, () => c.ellipse(side * 8, -18, 6.6, 7.6 - hurt * 2.5, 0, Math.PI * 1.08, Math.PI * 1.92));
    line(c, '#c98a1c', 3, () => { c.moveTo(side * 3, -25); c.lineTo(side * 15, -29); });
  }
}

/** A giant bubble tea, full of bottoms, with a bendy straw that never stops tooting. */
function bubbleTea(c: Ctx, { hurt, age, mini }: BossPose): void {
  // Farts puffing out of the straw.
  for (let i = 0; i < (mini ? 0 : 4); i++) {
    const t = ((age + i * 15) % 60) / 60;
    c.save();
    c.globalAlpha *= 0.8 * (1 - t);
    stamp(c, ART.puff, -23 - t * 26, -58 - Math.sin(t * 3 + i) * 7, 0.4 + t * 0.7, t);
    c.restore();
  }
  // Fat stripy straw with an elbow.
  const straw = () => { c.moveTo(12, -34); c.lineTo(9, -54); c.quadraticCurveTo(8, -58, 3, -58); c.lineTo(-19, -58); };
  c.save();
  c.lineCap = 'butt';
  line(c, INK, 11, straw);
  line(c, '#ff7ac0', 8, straw);
  c.setLineDash([4, 5]);
  line(c, '#ffffff', 8, straw);
  c.restore();
  oval(c, '#7a2a5a', -19.5, -58, 1.8, 4.6);

  const cup = () => {
    c.moveTo(-34, -32);
    c.lineTo(34, -32);
    c.lineTo(26, 38);
    c.quadraticCurveTo(25, 41, 21, 41);
    c.lineTo(-21, 41);
    c.quadraticCurveTo(-25, 41, -26, 38);
    c.closePath();
  };
  shape(c, '#e3b88a', cup);
  c.save();
  c.beginPath();
  cup();
  c.clip();
  // A creamy top, darker tea below, and a layer of boba jiggling about.
  oval(c, '#fff0dc', 0, -34, 40, 9, false);
  c.fillStyle = 'rgba(168, 104, 62, 0.3)';
  c.fillRect(-40, 14, 80, 30);
  const pearls: Point[] = [[-15.5, 33], [0, 33.5], [15.5, 33], [-23, 20.5], [-7.6, 21.5], [7.6, 21.5], [23, 20.5]];
  for (const [i, [x, y]] of pearls.entries()) {
    bobaButt(c, x, y + Math.sin(age * 0.08 + i * 1.7) * 0.9, 6.2, Math.sin(age * 0.05 + i) * 0.2);
  }
  // Light catching the side of the cup.
  line(c, 'rgba(255, 255, 255, 0.55)', 3, () => { c.moveTo(-28.5, -20); c.lineTo(-24.5, 14); });
  c.restore();
  c.beginPath();
  cup();
  c.stroke();
  shape(c, '#ff9fd2', () => c.roundRect(-37, -37, 74, 7, 3));
  bossEyes(c, -18, hurt);
  for (const side of [-1, 1]) {
    line(c, INK, 3, () => { c.moveTo(side * 3, -25); c.lineTo(side * 14, -28.5); });
    oval(c, '#ff9fa0', side * 24, -7, 4, 2.8, false);
  }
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

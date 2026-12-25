/** Chunky space-opera lettering, drawn as thick strokes so the project needs no font files. */
type Point = [number, number];
interface Glyph { width: number; strokes: Point[][] }

/** Thickness of a stroke, in glyph units. Capitals are 10 units tall. */
const WEIGHT = 2.6;
const SPACING = WEIGHT + 1.3;
const WORD_GAP = 5;

const ZERO: Point[] = [[4, 0], [5.5, 0], [7.5, 2], [7.5, 8], [5.5, 10], [2, 10], [0, 8], [0, 2], [2, 0], [4, 0]];

const GLYPHS: Record<string, Glyph> = {
  A: { width: 8.6, strokes: [[[0.3, 10], [2.9, 0], [5.7, 0], [8.3, 10]], [[1.9, 6.6], [6.7, 6.6]]] },
  C: { width: 7, strokes: [[[7, 0], [2, 0], [0, 2], [0, 8], [2, 10], [7, 10]]] },
  E: { width: 7, strokes: [[[7, 0], [0, 0], [0, 10], [7, 10]], [[0, 5], [6, 5]]] },
  F: { width: 7, strokes: [[[7, 0], [0, 0], [0, 10]], [[0, 5], [6, 5]]] },
  G: { width: 7.5, strokes: [[[7, 0], [2, 0], [0, 2], [0, 8], [2, 10], [7.5, 10], [7.5, 5.5], [4.5, 5.5]]] },
  H: { width: 7.5, strokes: [[[0, 0], [0, 10]], [[7.5, 0], [7.5, 10]], [[0, 5], [7.5, 5]]] },
  I: { width: 0, strokes: [[[0, 0], [0, 10]]] },
  J: { width: 6, strokes: [[[6, 0], [6, 8], [4, 10], [2, 10], [0, 8], [0, 7]]] },
  K: { width: 7, strokes: [[[0, 0], [0, 10]], [[7, 0], [1.4, 5], [7, 10]]] },
  L: { width: 6, strokes: [[[0, 0], [0, 10], [6, 10]]] },
  N: { width: 7.5, strokes: [[[0, 10], [0, 0], [1, 0], [6.5, 10], [7.5, 10], [7.5, 0]]] },
  O: { width: 7.5, strokes: [ZERO] },
  P: { width: 7, strokes: [[[0, 10], [0, 0], [5.5, 0], [7, 1.5], [7, 4.5], [5.5, 6], [0, 6]]] },
  R: { width: 9, strokes: [[[0, 10], [0, 0], [5.5, 0], [7, 1.5], [7, 4], [5.5, 5.5], [0, 5.5]], [[2, 5.5], [3.6, 5.5], [6.8, 10], [9, 10]]] },
  S: { width: 7, strokes: [[[7, 0], [2, 0], [0, 1.5], [0, 3.5], [2, 5], [5, 5], [7, 6.5], [7, 8.5], [5, 10], [0, 10]]] },
  T: { width: 8, strokes: [[[0, 0], [8, 0]], [[4, 0], [4, 10]]] },
  // S and T share one long top bar.
  ST: { width: 18, strokes: [[[18, 0], [2, 0], [0, 1.5], [0, 3.5], [2, 5], [5, 5], [7, 6.5], [7, 8.5], [5, 10], [0, 10]], [[14, 0], [14, 10]]] },
  U: { width: 7.5, strokes: [[[0, 0], [0, 8], [2, 10], [5.5, 10], [7.5, 8], [7.5, 0]]] },
  V: { width: 8, strokes: [[[0, 0], [3, 10], [5, 10], [8, 0]]] },
  W: { width: 11, strokes: [[[0, 0], [2.4, 10], [3.6, 10], [5.5, 2.5], [7.4, 10], [8.6, 10], [11, 0]]] },
  Y: { width: 8, strokes: [[[0, 0], [4, 5], [8, 0]], [[4, 5], [4, 10]]] },
  '0': { width: 7.5, strokes: [ZERO] },
  '1': { width: 2, strokes: [[[0, 1], [2, 0], [2, 10]]] },
  '2': { width: 7, strokes: [[[0, 0], [5, 0], [7, 1.5], [7, 3.5], [5, 5], [2, 5], [0, 6.5], [0, 10], [7, 10]]] },
  ',': { width: 0, strokes: [[[0, 10], [-0.8, 12]]] },
  '!': { width: 0, strokes: [[[0, 0], [0, 5.4]], [[0, 10], [0, 10.01]]] },
};

/** Position each glyph along a line. Throws if a character hasn't been drawn yet. */
export function layoutLogo(text: string): { strokes: Point[][]; width: number } {
  const strokes: Point[][] = [];
  let x = 0;
  for (const key of text.toUpperCase().match(/ST|./g) ?? []) {
    if (key === ' ') {
      x += WORD_GAP;
      continue;
    }
    const glyph = GLYPHS[key];
    if (!glyph) throw new Error(`No logo lettering for "${key}"`);
    for (const stroke of glyph.strokes) strokes.push(stroke.map(([px, py]) => [px + x, py]));
    x += glyph.width + SPACING;
  }
  return { strokes, width: x - SPACING };
}

/** Draw a centred line of lettering with its capitals starting at `top`. */
export function drawLogo(
  ctx: CanvasRenderingContext2D, text: string, centreX: number, top: number, scale: number, hollow: boolean,
): void {
  const { strokes, width } = layoutLogo(text);
  const path = new Path2D();
  for (const stroke of strokes) stroke.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  ctx.save();
  ctx.translate(centreX - (width * scale) / 2, top);
  ctx.scale(scale, scale);
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 3;
  const layer = (color: string, lineWidth: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke(path);
  };
  layer('#1a0730', WEIGHT + 1.3);
  layer('#ffe81f', WEIGHT);
  if (hollow) layer('#1a0730', WEIGHT - 1.1);
  ctx.restore();
}

export const WIN_TITLE = 'You win!!!';
export const BOARD_TITLE = 'Top 10 Farters';
export const ENTRY_TITLE = 'New high score!';
export const TITLE = ['Jackie, Penelope, Evelyn', 'Fart Fest', '2000!!!'] as const;

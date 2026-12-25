/** Pixel art as text: each character is a palette entry, '.' is transparent. */
const PALETTE: Record<string, string> = {
  w: '#f4f7ff', g: '#9aa7bd', d: '#4d5a73', b: '#3f8cff', c: '#7ad7ff',
  r: '#ff4d5e', o: '#ff9b54', y: '#ffe07a', p: '#b46bff', n: '#3ecf8e',
};

const ART = {
  ship: [
    '..gg................',
    '..ggg...............',
    '...gggg.............',
    'dd.gwwwgg...ccc.....',
    'ddggwwwwwwwcccbbww..',
    'rrggwwwwwwwwwwwwwwww',
    'ddgggggggggggggggg..',
    'dd.dggggggg.........',
    '....dddd............',
  ],
  fan: [
    '....pp......',
    '...pppp..pp.',
    '...pppp.pppp',
    '....ppp.pppp',
    '.....wwwppp.',
    '.pp.wwyyww..',
    '..wwyyww.pp.',
    '.pppwww.....',
    'pppp.ppp....',
    'pppp.pppp...',
    '.pp..pppp...',
    '......pp....',
  ],
  rusher: [
    '........nnnn..',
    '.....nnnnn....',
    '...nnnwwnnnnn.',
    '.nnnwwwwwnnndd',
    'nnrrwwwwwnnndo',
    'nnrrwwwwwnnndo',
    '.nnnwwwwwnnndd',
    '...nnnwwnnnnn.',
    '.....nnnnn....',
    '........nnnn..',
  ],
  carrier: [
    '...rrrrrrrr...',
    '..rrrrrrrrrr..',
    '.rrrooooooorr.',
    'rrrooyyyyoorrr',
    'rrooyywwyyoorr',
    'rrooyywwyyoorr',
    'rrrooyyyyoorrr',
    '.rrrooooooorr.',
    '..rrrrrrrrrr..',
    '...rrrrrrrr...',
  ],
  turret: [
    'gg............',
    'gggg..dddd....',
    '..gggdggggd...',
    '...ggggwwggd..',
    '....dggwwggd..',
    '....dggggggd..',
    '...dddddddddd.',
    '..dgdgdgdgdgdd',
    '..dddddddddddd',
    '.gggggggggggg.',
  ],
  capsule: [
    '...rrrrrr...',
    '.rroooooorr.',
    'grooyyyyoorg',
    'groyywwyyorg',
    'groyywwyyorg',
    'grooyyyyoorg',
    '.rroooooorr.',
    '...rrrrrr...',
  ],
} satisfies Record<string, string[]>;

export type SpriteName = keyof typeof ART;

function draw(rows: string[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(...rows.map((r) => r.length));
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((char, x) => {
      if (char === '.') return;
      ctx.fillStyle = PALETTE[char];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}

export const SPRITES = Object.fromEntries(
  Object.entries(ART).map(([name, rows]) => [name, draw(rows)]),
) as Record<SpriteName, HTMLCanvasElement>;

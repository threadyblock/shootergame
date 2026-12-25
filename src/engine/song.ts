/** The music: techno for the menus, then for orchestra, a bouncy oom-pah march and something spookier for the bosses. All loop. */
export const STEPS_PER_BAR = 8;
/** Length of one step, an eighth note. */
const stepSeconds = (bpm: number) => 60 / bpm / 2;

// One token per step: a note, "-" to hold the previous one, "." for silence.
const VERSE_1 = [
  'E5 G5 E5 C5 D5 E5 C5 .',
  'F5 A5 F5 C5 A4 C5 F5 .',
  'G5 E5 G5 E5 C5 D5 E5 -',
  'D5 .  B4 .  G4 A4 B4 D5',
];
const VERSE_2 = [
  ...VERSE_1.slice(0, 2),
  'G5 F5 D5 B4 G4 A4 B4 D5',
  'C5 .  E5 .  C5 -  .  .',
];
const BRIDGE = [
  'A5 -  F5 A5 C6 -  A5 .',
  'G5 -  E5 G5 C5 -  -  .',
  'F#5 - D5 F#5 A5 - F#5 .',
  'G5 F5 D5 B4 G4 .  G5 .',
];
const MELODY = [...VERSE_1, ...VERSE_2, ...BRIDGE, ...VERSE_2];
const CHORDS = 'C F C G  C F G C  F C D G  C F G C'.split(/\s+/);

/** Bass root, bass fifth, then the notes of the off-beat chord. */
const VOICINGS: Record<string, string[]> = {
  C: ['C3', 'G2', 'E4', 'G4'],
  D: ['D3', 'A2', 'F#4', 'A4'],
  F: ['F2', 'C3', 'F4', 'A4'],
  G: ['G2', 'D3', 'D4', 'G4'],
};

const SEMITONES: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

export function frequency(note: string): number {
  const match = /^([A-G])(#?)(\d)$/.exec(note);
  if (!match) throw new Error(`Bad note "${note}"`);
  const semitone = SEMITONES[match[1]] + (match[2] ? 1 : 0) + (Number(match[3]) - 4) * 12;
  return 440 * 2 ** (semitone / 12);
}

export type Voice =
  | 'flute' | 'violins' | 'trumpet' | 'horn' | 'strings' | 'tremolo' | 'choir' | 'cellos' | 'pizzicato' | 'harp' | 'bells'
  | 'timpani' | 'snare' | 'cymbal' | 'gong' | 'clock' | 'fart'
  | 'kick' | 'clap' | 'hat' | 'openHat' | 'acid' | 'sub' | 'stab' | 'hoover' | 'piano' | 'riser';
export interface Note {
  voice: Voice;
  frequency: number;
  steps: number;
  /** Volume, where 1 is normal for the instrument. */
  level?: number;
}

export interface Tune {
  stepSeconds: number;
  /** Everything that starts on each step of the loop. */
  steps: Note[][];
}

/** The melody note starting at a step, if any, moved up or down by whole octaves. */
function melodyNote(voice: Voice, bar: string[], step: number, octaves = 0, level = 1): Note[] {
  if (bar[step] === '.' || bar[step] === '-') return [];
  let steps = 1;
  while (bar[step + steps] === '-') steps++;
  return [{ voice, frequency: frequency(bar[step]) * 2 ** octaves, steps, level }];
}

/** Who plays the tune in each four-bar section. The orchestra builds up to everyone at the end. */
const MELODY_PLAYERS: [voice: Voice, octaves: number, level: number][][] = [
  [['flute', 0, 1], ['bells', 1, 0.7]],
  [['violins', 0, 1], ['flute', 0, 0.5]],
  [['horn', -1, 1.1], ['violins', 0, 0.75]],
  [['trumpet', 0, 0.9], ['violins', 0, 0.8], ['flute', 1, 0.45], ['bells', 1, 0.5]],
];

const MARCH: Note[][] = MELODY.flatMap((bar, barIndex) => {
  const lead = bar.split(/\s+/);
  const [root, fifth, ...chord] = VOICINGS[CHORDS[barIndex]].map(frequency);
  const section = Math.floor(barIndex / 4);
  const [gentle, bridge, finale] = [section === 0, section === 2, section === 3];
  return lead.map((_, step) => {
    const notes = MELODY_PLAYERS[section].flatMap(([voice, octaves, level]) => melodyNote(voice, lead, step, octaves, level));
    const add = (voice: Voice, frequency: number, steps: number, level = 1) => notes.push({ voice, frequency, steps, level });

    // Oom...
    if (step % 4 === 0) {
      const bass = step ? fifth : root;
      add(gentle ? 'pizzicato' : 'cellos', bass, 1.6, gentle ? 1.5 : 1);
      add('cellos', bass, 1.2, gentle ? 0.5 : 0.4);
      if (!gentle) add('timpani', bass, 1, step ? 0.45 : 0.75);
    }
    // ...pah.
    if (step % 4 === 2 && !bridge) {
      for (const f of chord) {
        add('pizzicato', f, 0.7);
        if (!gentle) add('horn', f, 0.7, 0.4);
      }
    }
    // Long chords underneath, with a harp rippling over them in the middle section.
    if (step === 0 && !gentle) for (const f of chord) add('strings', f, 7.8, bridge ? 1.2 : 0.8);
    if (bridge) add('harp', [root * 2, chord[0], chord[1], root * 4][step % 4], 1);

    if (step % 2 === 1 && !gentle) add('snare', 0, 0.2, step === 7 ? 1 : 0.6);
    if (finale && step % 4 === 2) add('snare', 0, 0.2, 1.2);
    // A drum roll up to the big finish, and a crash as it lands.
    if (barIndex === 11 && step >= 4) add('timpani', root, 1, 0.3 + (step - 4) * 0.15);
    if (step === 0 && (barIndex === 4 || barIndex === 8)) add('cymbal', 0, 1, 0.6);
    if (step === 0 && barIndex === 12) add('cymbal', 0, 1, 1.3);
    // The punchline, in the gap at the end of each verse.
    if (step === 6 && (barIndex === 7 || barIndex === 15)) add('fart', 0, 1);
    return notes;
  });
});

/** Each bar: a wailing melody, the bass under it, and a held chord. */
const SPOOKY_BARS: [melody: string, bass: string, chord: string][] = [
  ['A4 -  -  -  C5 -  B4 -', 'A2', 'A3 C4 E4'],
  ['G#4 - -  -  -  -  .  .', 'G#2', 'G#3 B3 E4'],
  ['A4 -  -  -  D#5 - D5 -', 'F#2', 'A3 C4 D#4'],
  ['C5 -  B4 -  G#4 - -  .', 'E2', 'G#3 B3 E4'],
  ['E5 -  -  -  F5 -  E5 -', 'F2', 'A3 C4 F4'],
  ['D#5 - -  -  -  -  .  .', 'F#2', 'A3 C4 D#4'],
  ['D5 -  C5 -  B4 -  A#4 -', 'A#2', 'A#3 D4 F4'],
  ['A4 -  -  -  G#4 - -  -', 'E2', 'G#3 B3 E4'],
];

const SPOOKY: Note[][] = SPOOKY_BARS.flatMap(([melody, bass, chord], barIndex) => {
  const lead = melody.split(/\s+/);
  const root = frequency(bass);
  const harmony = chord.split(' ').map(frequency);
  const louder = barIndex >= 4;
  return lead.map((_, step) => {
    const notes = [
      ...melodyNote('choir', lead, step),
      ...melodyNote('violins', lead, step, louder ? 1 : 0, louder ? 0.7 : 0.5),
      ...(louder ? melodyNote('horn', lead, step, -1, 0.9) : []),
    ];
    const add = (voice: Voice, frequency: number, steps: number, level = 1) => notes.push({ voice, frequency, steps, level });

    if (step === 0) {
      for (const f of harmony) add('tremolo', f, 7.6);
      // Brass snarls at the start of each louder bar.
      if (louder) for (const f of harmony) add('trumpet', f, 1.5, 0.5);
      if (barIndex % 4 === 0) add('gong', 98, 1, barIndex ? 0.7 : 1);
    }
    // The bass creeps up a semitone and back at the end of each bar.
    if (step === 0 || step === 3 || step === 4 || step >= 6) {
      const f = step === 6 ? root * 2 ** (1 / 12) : root;
      add('cellos', f, 0.9);
      add('cellos', f * 2, 0.9, 0.5);
    }
    // A heartbeat, a clock ticking between beats, and a music box gone wrong.
    if (step % 4 < 2) add('timpani', step % 4 ? 73 : 82, 1, step % 4 ? 0.6 : 0.9);
    if (step % 4 === 2) add('clock', 1900, 0.2);
    if (louder && step % 2 === 1) add('bells', harmony[(step - 1) / 2 % 3] * 4, 1, 0.5);
    return notes;
  });
});

/** Techno has four steps to a beat, so sixteen to a bar. */
export const TECHNO_STEPS_PER_BAR = 16;
const TECHNO_BPM = 138;

/** Four bars, repeated: the bass note, the chord, and the riff that goes over them. */
const RAVE_BARS: [bass: string, chord: string, riff: string][] = [
  ['A2', 'A3 C4 E4 A4', 'A4 . A4 C5 . A4 . E5 . D5 . C5 . A4 . .'],
  ['A2', 'A3 C4 E4 A4', 'G4 . A4 . . C5 . D5 . E5 - - . . . .'],
  ['F2', 'A3 C4 F4 A4', 'C5 . C5 F5 . C5 . A5 . G5 . F5 . C5 . .'],
  ['G2', 'B3 D4 G4 B4', 'B4 . B4 D5 . G5 - - . D5 . E5 . G5 - -'],
];
/** The bass line in sixteenths, as jumps up from the bass note in semitones. */
const ACID = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 7, 0, 12, 7];
const STABS = 'x..x..x...x.x...';
const PIANO = 'x..x..x.x..x..x.';

/** Four bars each of: the groove, the riff over it, a breakdown that builds up, and the drop with everything. */
const TECHNO: Note[][] = [0, 1, 2, 3].flatMap((section) => RAVE_BARS.flatMap(([bass, chord, riff], bar) => {
  const root = frequency(bass);
  const harmony = chord.split(' ').map(frequency);
  const lead = riff.split(' ');
  const [breakdown, drop] = [section === 2, section === 3];
  return lead.map((_, step) => {
    const notes: Note[] = [];
    const add = (voice: Voice, frequency: number, steps: number, level = 1) => notes.push({ voice, frequency, steps, level });
    // The beat stops for the last half bar of a section, to leave room for the punchline.
    const gap = bar === 3 && step >= 12 && (section === 1 || drop);

    if (step === 0 && bar === 0 && !breakdown) add('cymbal', 0, 1, drop ? 2 : 1.3);
    if (breakdown) {
      if (PIANO[step] === 'x') for (const f of harmony) add('piano', f, 3);
      if (step === 0) {
        add('sub', root / 2, 14, 0.7);
        for (const f of harmony.slice(0, 3)) add('strings', f, 15.5, 1);
      }
      // A snare roll that doubles in speed, under a rush of noise.
      if (bar === 2 && step % 2 === 0) add('snare', 0, 1, 1.5 + step * 0.08);
      if (bar === 3) add('snare', 0, 1, 2.2 + step * 0.15);
      if (bar === 3 && step === 0) add('riser', 0, 16);
      return notes;
    }

    add('acid', root * 2 ** (ACID[step] / 12), 1, step % 4 === 0 ? 0.7 : 1);
    if (!gap) {
      if (step % 4 === 0) add('kick', 0, 1);
      if (step % 4 === 2) {
        add('openHat', 0, 1);
        add('sub', root / 2, 1.8);
      }
      add('hat', 0, 1, step % 2 ? 0.6 : 1);
      if (step % 8 === 4) add('clap', 0, 1);
    }
    if (STABS[step] === 'x' && !gap) for (const f of harmony) add('stab', f, 1, section === 1 ? 0.7 : 1);
    if (section > 0 && !gap) {
      notes.push(...melodyNote('hoover', lead, step));
      if (drop) notes.push(...melodyNote('piano', lead, step, 1, 0.8));
    }
    if (gap && (step === 12 || step === 14)) add('fart', 0, 1, 1.3);
    return notes;
  });
}));

export const TUNES = {
  techno: { stepSeconds: 60 / TECHNO_BPM / 4, steps: TECHNO },
  march: { stepSeconds: stepSeconds(132), steps: MARCH },
  spooky: { stepSeconds: stepSeconds(104), steps: SPOOKY },
} satisfies Record<string, Tune>;
export type TuneName = keyof typeof TUNES;

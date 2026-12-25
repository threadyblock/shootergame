/** The music: a bouncy oom-pah march, and something spookier for the bosses. Both loop. */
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

export type Voice = 'lead' | 'tuba' | 'chord' | 'tick' | 'fart' | 'ghost' | 'organ' | 'thud';
export interface Note { voice: Voice; frequency: number; steps: number }

export interface Tune {
  stepSeconds: number;
  /** Everything that starts on each step of the loop. */
  steps: Note[][];
}

/** The melody note starting at a step, if any. */
function melodyNote(voice: Voice, bar: string[], step: number): Note[] {
  if (bar[step] === '.' || bar[step] === '-') return [];
  let steps = 1;
  while (bar[step + steps] === '-') steps++;
  return [{ voice, frequency: frequency(bar[step]), steps }];
}

const MARCH: Note[][] = MELODY.flatMap((bar, barIndex) => {
  const lead = bar.split(/\s+/);
  const [root, fifth, ...chord] = VOICINGS[CHORDS[barIndex]].map(frequency);
  return lead.map((_, step) => {
    const notes = melodyNote('lead', lead, step);
    if (step === 0) notes.push({ voice: 'tuba', frequency: root, steps: 1.5 });
    if (step === 4) notes.push({ voice: 'tuba', frequency: fifth, steps: 1.5 });
    if (step === 2 || step === 6) for (const f of chord) notes.push({ voice: 'chord', frequency: f, steps: 0.7 });
    if (step % 2 === 1) notes.push({ voice: 'tick', frequency: 0, steps: 0.2 });
    // The punchline, in the gap at the end of each verse.
    if (step === 6 && (barIndex === 7 || barIndex === 15)) notes.push({ voice: 'fart', frequency: 0, steps: 1 });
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

const SPOOKY: Note[][] = SPOOKY_BARS.flatMap(([melody, bass, chord]) => {
  const lead = melody.split(/\s+/);
  const root = frequency(bass);
  return lead.map((_, step) => {
    const notes = melodyNote('ghost', lead, step);
    if (step === 0) for (const note of chord.split(' ')) notes.push({ voice: 'organ', frequency: frequency(note), steps: 7.6 });
    // The bass creeps up a semitone and back at the end of each bar.
    if (step === 0 || step === 3 || step === 4) notes.push({ voice: 'tuba', frequency: root, steps: 1 });
    if (step === 6) notes.push({ voice: 'tuba', frequency: root * 2 ** (1 / 12), steps: 1 });
    if (step === 7) notes.push({ voice: 'tuba', frequency: root, steps: 1 });
    // A heartbeat, and a clock ticking between beats.
    if (step % 4 < 2) notes.push({ voice: 'thud', frequency: step % 4 ? 75 : 95, steps: 1 });
    if (step % 4 === 2) notes.push({ voice: 'tick', frequency: 0, steps: 0.2 });
    return notes;
  });
});

export const TUNES = {
  march: { stepSeconds: stepSeconds(132), steps: MARCH },
  spooky: { stepSeconds: stepSeconds(104), steps: SPOOKY },
} satisfies Record<string, Tune>;
export type TuneName = keyof typeof TUNES;

export type Speaker = 'woman' | 'man';

/** The clearest voices on common phones and computers, best first. */
const PREFERRED: Record<Speaker, string[]> = {
  woman: ['Ava', 'Samantha', 'Allison', 'Aria', 'Jenny', 'Google US English', 'Zira', 'Karen'],
  man: ['Evan', 'Aaron', 'Tom', 'Alex', 'Guy', 'Daniel', 'David', 'Google UK English Male', 'Reed'],
};

interface NamedVoice { name: string; lang: string }

/** The best voice the device has for a speaker, or undefined to leave it to the device. */
export function pickVoice<T extends NamedVoice>(voices: readonly T[], speaker: Speaker): T | undefined {
  // Some browsers write "en_US".
  const english = voices.filter(({ lang }) => /^en\b|^en_/i.test(lang));
  for (const name of PREFERRED[speaker]) {
    const matches = english.filter((voice) => new RegExp(`\\b${name}\\b`).test(voice.name));
    // Devices often have a better-sounding download of the same voice.
    const best = matches.find((voice) => /enhanced|premium|natural/i.test(voice.name)) ?? matches[0];
    if (best) return best;
  }
  return undefined;
}

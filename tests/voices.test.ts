import { expect, test } from 'vitest';
import { pickVoice } from '../src/engine/voices';

const voice = (name: string, lang = 'en-US') => ({ name, lang });

test('picks the clearest voice available, preferring better versions of it', () => {
  const mac = [voice('Albert'), voice('Bubbles'), voice('Daniel', 'en-GB'), voice('Samantha'), voice('Samantha (Enhanced)')];
  expect(pickVoice(mac, 'woman')?.name).toBe('Samantha (Enhanced)');
  expect(pickVoice(mac, 'man')?.name).toBe('Daniel');
});

test('ignores other languages, and leaves unknown devices to choose', () => {
  expect(pickVoice([voice('Daniel', 'fr-FR')], 'man')).toBeUndefined();
  expect(pickVoice([voice('English United States', 'en_US')], 'woman')).toBeUndefined();
  expect(pickVoice([], 'man')).toBeUndefined();
});

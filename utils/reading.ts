import { katakanaToHiragana, toHiragana, toRomaji } from './kana';

/** Only explicit readings on the card are accepted; guesses and fuzzy matches are never graded correct. */
export function normalizeReading(value: string): string {
  return katakanaToHiragana(value.normalize('NFKC').trim().replace(/\s+/g, ''));
}

export function acceptedReadings(furigana: string): string[] {
  return [...new Set(furigana.split(/[/／,、;；]/).map(normalizeReading)
    .filter((reading) => /^[ぁ-ゖー]+$/.test(reading)))];
}

export function canQuizReading(card: { kanji: string; furigana: string }): boolean {
  return /[㐀-鿿々]/.test(card.kanji) && acceptedReadings(card.furigana).length > 0;
}

/** `retry` means the answer was the wrong kind (katakana, English, leftover romaji); it is not graded. */
export type AnswerCheck =
  | { result: 'correct'; closeMatch?: boolean }
  | { result: 'incorrect' }
  | { result: 'retry'; message: string };

const JAPANESE = /[぀-ヿ㐀-鿿々]/;

export function checkReading(answer: string, card: { furigana: string; meaning: string }): AnswerCheck {
  const converted = toHiragana(answer.normalize('NFKC'), true).trim();
  const input = converted.replace(/\s+/g, '');
  if (!input) return { result: 'retry', message: 'Type the reading first.' };
  const readings = acceptedReadings(card.furigana);
  if (readings.includes(input)) return { result: 'correct' };
  if (matchesMeaning(toRomaji(converted), card.meaning, false)) {
    return { result: 'retry', message: 'That looks like the meaning. Type the reading in hiragana instead.' };
  }
  if (/[a-z]/i.test(input)) return { result: 'retry', message: 'Some letters didn’t turn into kana. Check the spelling and try again.' };
  if (/[ァ-ヶ]/.test(input)) {
    return { result: 'retry', message: readings.includes(katakanaToHiragana(input))
      ? 'Right reading, but in katakana. Type it in hiragana.' : 'Type the reading in hiragana, not katakana.' };
  }
  if (!/^[ぁ-ゖー]+$/.test(input)) return { result: 'retry', message: 'Type the reading in hiragana only (no kanji or symbols).' };
  return { result: 'incorrect' };
}

export function checkMeaning(answer: string, card: { furigana: string; meaning: string }): AnswerCheck {
  const input = answer.normalize('NFKC').trim();
  if (!input) return { result: 'retry', message: 'Type the English meaning first.' };
  const readings = acceptedReadings(card.furigana);
  if (JAPANESE.test(input) || readings.includes(toHiragana(input.replace(/\s+/g, ''), true))) {
    return { result: 'retry', message: readings.includes(normalizeReading(toHiragana(input, true)))
      ? 'That’s the reading. Now type the meaning in English.' : 'Type the meaning in English.' };
  }
  if (matchesMeaning(input, card.meaning, false)) return { result: 'correct' };
  if (matchesMeaning(input, card.meaning, true)) return { result: 'correct', closeMatch: true };
  return { result: 'incorrect' };
}

export function acceptedMeanings(meaning: string): string[] {
  return meaning.split(/[,;/、；]/).map((part) => part.replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim()).filter(Boolean);
}

function normalizeMeaning(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(to|a|an|the) /, '');
}

function matchesMeaning(answer: string, meaning: string, allowTypos: boolean): boolean {
  const input = normalizeMeaning(answer);
  if (!input) return false;
  return acceptedMeanings(meaning).map(normalizeMeaning).some((target) => {
    if (target === input) return true;
    if (!allowTypos) return false;
    const allowed = target.length <= 3 ? 0 : target.length <= 6 ? 1 : 2;
    return allowed > 0 && editDistance(input, target) <= allowed;
  });
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

// Built-in Romaji -> Hiragana IME and WaniKani-style Reading/Meaning evaluators.

const ROWS: Record<string, string> = {
  '': 'あいうえお',
  k: 'かきくけこ',
  s: 'さしすせそ',
  t: 'たちつてと',
  n: 'なにぬねの',
  h: 'はひふへほ',
  m: 'まみむめも',
  r: 'らりるれろ',
  g: 'がぎぐげご',
  z: 'ざじずぜぞ',
  d: 'だぢづでど',
  b: 'ばびぶべぼ',
  p: 'ぱぴぷぺぽ',
};

const YOON: Record<string, string> = {
  ky: 'き', sh: 'し', sy: 'し', ch: 'ち', ty: 'ち', ny: 'に', hy: 'ひ',
  my: 'み', ry: 'り', gy: 'ぎ', j: 'じ', jy: 'じ', zy: 'じ', by: 'び', py: 'ぴ',
};

const PAIRS: [string, string][] = [
  ['shi', 'し'], ['chi', 'ち'], ['tsu', 'つ'], ['fu', 'ふ'], ['ji', 'じ'],
  ['wa', 'わ'], ['wo', 'を'], ['ya', 'や'], ['yu', 'ゆ'], ['yo', 'よ'], ["n'", 'ん'],
  ['si', 'し'], ['ti', 'ち'], ['tu', 'つ'], ['hu', 'ふ'], ['zi', 'じ'],
  ['xtu', 'っ'], ['xtsu', 'っ'], ['ltu', 'っ'], ['ltsu', 'っ'],
  ['xa', 'ぁ'], ['xi', 'ぃ'], ['xu', 'ぅ'], ['xe', 'ぇ'], ['xo', 'ぉ'],
  ['xya', 'ゃ'], ['xyu', 'ゅ'], ['xyo', 'ょ'], ['-', 'ー'],
];

for (const [consonant, kana] of Object.entries(ROWS)) {
  'aiueo'.split('').forEach((v, idx) => PAIRS.push([consonant + v, kana[idx]]));
}
for (const [prefix, kana] of Object.entries(YOON)) {
  PAIRS.push([prefix + 'a', kana + 'ゃ'], [prefix + 'u', kana + 'ゅ'], [prefix + 'o', kana + 'ょ']);
}

const TO_KANA = new Map<string, string>();
for (const [r, k] of PAIRS) {
  if (!TO_KANA.has(r)) TO_KANA.set(r, k);
}

const VOWEL_OR_Y = /[aiueoy]/;
const DOUBLING = /[bcdfghjkmpqrstvwxz]/;

function convertRun(run: string, commitTrailingN: boolean): string {
  let out = '';
  let i = 0;
  while (i < run.length) {
    const c = run[i];
    const next = run[i + 1];
    if (c === 'n') {
      if (next === "'") { out += 'ん'; i += 2; continue; }
      if (next === 'n') {
        const after = run[i + 2];
        if (after !== undefined && VOWEL_OR_Y.test(after)) { out += 'ん'; i += 1; continue; }
        if (after !== undefined || commitTrailingN) { out += 'ん'; i += 2; continue; }
        out += 'nn'; i += 2; continue;
      }
      if (next === undefined) { out += commitTrailingN ? 'ん' : 'n'; i += 1; continue; }
      if (!VOWEL_OR_Y.test(next)) { out += 'ん'; i += 1; continue; }
    }
    if ((c === next && DOUBLING.test(c)) || (c === 't' && run.startsWith('ch', i + 1))) {
      out += 'っ'; i += 1; continue;
    }
    let matched = false;
    for (let len = 4; len > 0; len--) {
      const kana = TO_KANA.get(run.slice(i, i + len));
      if (kana) { out += kana; i += len; matched = true; break; }
    }
    if (!matched) { out += c; i += 1; }
  }
  return out;
}

export function toHiragana(text: string, commitTrailingN = false): string {
  return text.replace(/[A-Za-z'-]+/g, (run) => convertRun(run.toLowerCase(), commitTrailingN));
}

export type AnswerVerdict =
  | { kind: 'correct'; closeMatch?: boolean }
  | { kind: 'shake'; hint: string }
  | { kind: 'incorrect' };

export function evaluateReading(rawInput: string, acceptedReadings: string[]): AnswerVerdict {
  const converted = toHiragana(rawInput.normalize('NFKC').trim(), true).replace(/\s+/g, '');
  if (!converted) return { kind: 'shake', hint: 'Enter the kana reading.' };
  if (/[A-Za-z]/.test(converted)) {
    return { kind: 'shake', hint: 'Finish typing the kana reading (no leftover romaji).' };
  }
  if (!/^[ぁ-ゖー]+$/.test(converted)) {
    return { kind: 'shake', hint: 'Reading answers must be in hiragana.' };
  }
  const normalizedTargets = acceptedReadings.map((r) => r.normalize('NFKC').trim().replace(/\s+/g, ''));
  return normalizedTargets.includes(converted) ? { kind: 'correct' } : { kind: 'incorrect' };
}

function normalizeEnglish(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(to|a|an|the) /, '');
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[b.length];
}

export function evaluateMeaning(
  rawInput: string,
  meanings: string[],
  synonyms: string[] = []
): AnswerVerdict {
  const trimmed = rawInput.trim();
  if (!trimmed) return { kind: 'shake', hint: 'Enter the English meaning.' };
  if (/[぀-ヿ㐀-鿿]/.test(trimmed)) {
    return { kind: 'shake', hint: 'Prompt asks for the English meaning, not Japanese.' };
  }

  const input = normalizeEnglish(trimmed);
  const targets = [...meanings, ...synonyms].map(normalizeEnglish).filter(Boolean);

  for (const target of targets) {
    if (input === target) return { kind: 'correct' };
    const maxDist = target.length <= 4 ? 0 : target.length <= 7 ? 1 : 2;
    if (maxDist > 0 && editDistance(input, target) <= maxDist) {
      return { kind: 'correct', closeMatch: true };
    }
  }
  return { kind: 'incorrect' };
}

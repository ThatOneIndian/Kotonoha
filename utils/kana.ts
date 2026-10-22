// Romaji → hiragana conversion for typing readings without a Japanese keyboard.
// Accepts Hepburn (shi, chi, tsu, fu, ji) and Kunrei/wapuro spellings (si, ti, tu, hu, zi).

const ROWS: Record<string, string> = {
  '': 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの',
  h: 'はひふへほ', m: 'まみむめも', r: 'らりるれろ', g: 'がぎぐげご', z: 'ざじずぜぞ',
  d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
};
const YOON: Record<string, string> = {
  ky: 'き', sh: 'し', sy: 'し', ch: 'ち', ty: 'ち', cy: 'ち', ny: 'に', hy: 'ひ', my: 'み', ry: 'り',
  gy: 'ぎ', j: 'じ', jy: 'じ', zy: 'じ', dy: 'ぢ', by: 'び', py: 'ぴ',
};

// Earlier entries win when converting back to romaji, so list Hepburn spellings first.
const PAIRS: [string, string][] = [
  ['shi', 'し'], ['chi', 'ち'], ['tsu', 'つ'], ['fu', 'ふ'], ['ji', 'じ'], ['wa', 'わ'], ['wo', 'を'],
  ['ya', 'や'], ['yu', 'ゆ'], ['yo', 'よ'], ['n\'', 'ん'],
  ['si', 'し'], ['ti', 'ち'], ['tu', 'つ'], ['hu', 'ふ'], ['zi', 'じ'], ['di', 'ぢ'], ['du', 'づ'],
  ['she', 'しぇ'], ['che', 'ちぇ'], ['je', 'じぇ'], ['tsa', 'つぁ'],
  ['fa', 'ふぁ'], ['fi', 'ふぃ'], ['fe', 'ふぇ'], ['fo', 'ふぉ'], ['fyu', 'ふゅ'],
  ['va', 'ゔぁ'], ['vi', 'ゔぃ'], ['vu', 'ゔ'], ['ve', 'ゔぇ'], ['vo', 'ゔぉ'],
  ['thi', 'てぃ'], ['dhi', 'でぃ'], ['twu', 'とぅ'], ['dwu', 'どぅ'], ['wi', 'うぃ'], ['we', 'うぇ'],
  ['xa', 'ぁ'], ['xi', 'ぃ'], ['xu', 'ぅ'], ['xe', 'ぇ'], ['xo', 'ぉ'], ['la', 'ぁ'], ['li', 'ぃ'], ['lu', 'ぅ'], ['le', 'ぇ'], ['lo', 'ぉ'],
  ['xya', 'ゃ'], ['xyu', 'ゅ'], ['xyo', 'ょ'], ['lya', 'ゃ'], ['lyu', 'ゅ'], ['lyo', 'ょ'],
  ['xtsu', 'っ'], ['xtu', 'っ'], ['ltsu', 'っ'], ['ltu', 'っ'], ['xwa', 'ゎ'], ['lwa', 'ゎ'], ['-', 'ー'],
];
for (const [consonant, kana] of Object.entries(ROWS)) {
  'aiueo'.split('').forEach((vowel, i) => PAIRS.push([consonant + vowel, kana[i]]));
}
for (const [prefix, kana] of Object.entries(YOON)) {
  PAIRS.push([prefix + 'a', kana + 'ゃ'], [prefix + 'u', kana + 'ゅ'], [prefix + 'o', kana + 'ょ']);
  if (prefix.endsWith('y')) PAIRS.push([prefix + 'e', kana + 'ぇ'], [prefix + 'i', kana + 'ぃ']);
}

const TO_KANA = new Map<string, string>();
const TO_ROMAJI = new Map<string, string>();
for (const [romaji, kana] of PAIRS) {
  if (!TO_KANA.has(romaji)) TO_KANA.set(romaji, kana);
  if (!TO_ROMAJI.has(kana)) TO_ROMAJI.set(kana, romaji.replace('\'', ''));
}
TO_ROMAJI.set('ん', 'n');

const VOWEL_OR_Y = /[aiueoy]/;
const DOUBLING = /[bcdfghjkmpqrstvwxz]/;

function convertRun(run: string, final: boolean): string {
  let out = '';
  let i = 0;
  while (i < run.length) {
    const c = run[i];
    const next = run[i + 1];
    if (c === 'n') {
      if (next === '\'') { out += 'ん'; i += 2; continue; }
      if (next === 'n') {
        const after = run[i + 2];
        // "nn" + vowel → ん + na-row (konnichiha). "nn" alone → ん. Otherwise wait for the next letter.
        if (after !== undefined && VOWEL_OR_Y.test(after)) { out += 'ん'; i += 1; continue; }
        if (after !== undefined || final) { out += 'ん'; i += 2; continue; }
        out += 'nn'; i += 2; continue;
      }
      if (next === undefined) { out += final ? 'ん' : 'n'; i += 1; continue; }
      if (!VOWEL_OR_Y.test(next)) { out += 'ん'; i += 1; continue; }
    }
    // Doubled consonant (kk, tt, tch) → small っ.
    if ((c === next && DOUBLING.test(c)) || (c === 't' && run.startsWith('ch', i + 1))) { out += 'っ'; i += 1; continue; }
    let matched = false;
    for (let length = 4; length > 0; length--) {
      const kana = TO_KANA.get(run.slice(i, i + length));
      if (kana) { out += kana; i += length; matched = true; break; }
    }
    if (!matched) { out += c; i += 1; }
  }
  return out;
}

/**
 * Converts romaji in `text` to hiragana, leaving existing kana alone.
 * While typing (final = false), incomplete letters such as a trailing "n" or "ky" stay as romaji.
 */
export function toHiragana(text: string, final = false): string {
  return text.replace(/[A-Za-z'-]+/g, (run) => convertRun(run.toLowerCase(), final));
}

/** Approximate romaji for kana, used only to spot English typed into the reading box. */
export function toRomaji(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const pair = TO_ROMAJI.get(text.slice(i, i + 2));
    if (pair) { out += pair; i += 1; continue; }
    if (text[i] === 'っ') {
      const following = TO_ROMAJI.get(text.slice(i + 1, i + 3)) ?? TO_ROMAJI.get(text[i + 1] ?? '');
      out += following?.[0] ?? '';
      continue;
    }
    out += TO_ROMAJI.get(text[i]) ?? text[i];
  }
  return out;
}

export function katakanaToHiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 0x60));
}

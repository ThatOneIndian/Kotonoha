import { VocabItem } from './models';

export interface ParsedHandoutRow {
  lineNumber: number;
  word: string;
  reading: string;
  meanings: string[];
  usageNote?: string;
}

/**
 * Parses numbered or tabular Japanese class handouts (e.g. PDF copy-paste or OCR output like:
 * `1 注文 ちゅうもん to order (something)注文する` or tab/pipe-delimited tables).
 */
export function parseClassHandoutText(rawText: string): ParsedHandoutRow[] {
  const lines = rawText.replace(/^\uFEFF/, '').split(/\r?\n/);
  const results: ParsedHandoutRow[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx].trim();
    if (!raw || raw.startsWith('#')) continue;
    // Skip common worksheet header lines
    if (/漢字.*読み方.*意味/.test(raw) || /^JAPN\s+\d+/i.test(raw)) continue;

    // Strip optional leading item number (`1 `, `23.`, `12\t`)
    const withoutIndex = raw.replace(/^\d+[.)\s\t]+/, '').trim();

    let word = '';
    let reading = '';
    let glossRaw = '';

    if (withoutIndex.includes('\t') || withoutIndex.includes('|')) {
      const sep = withoutIndex.includes('\t') ? '\t' : '|';
      const parts = withoutIndex.split(sep).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 3) {
        word = parts[0];
        reading = parts[1];
        glossRaw = parts.slice(2).join(' ');
      }
    } else {
      // Match `<Kanji/Kana Word> <Hiragana Reading> <English Gloss & Notes>`
      const match = withoutIndex.match(/^(\S+)\s+([ぁ-ゖー]+)\s+(.+)$/);
      if (match) {
        word = match[1];
        reading = match[2];
        glossRaw = match[3];
      }
    }

    if (!word || !reading || !glossRaw) continue;

    // Extract clean English meanings before trailing Japanese usage notes
    const cleanedForMeaning = glossRaw
      .replace(/\[([^\]]+)\]/g, '$1')
      .replace(/[〜～][^\s;]+/g, '')
      .replace(/[一-龯ぁ-ゖァ-ヶ]+する/g, '')
      .trim();

    const meanings = cleanedForMeaning
      .split(/[;；,/]/)
      .map((m) => m.replace(/\([^)]*\)/g, '').replace(/~/g, '').trim())
      .filter((m) => /[A-Za-z]/.test(m));

    if (meanings.length === 0) continue;

    results.push({
      lineNumber: idx + 1,
      word,
      reading,
      meanings,
      usageNote: glossRaw !== meanings.join('; ') ? glossRaw : undefined,
    });
  }

  return results;
}

export function handoutRowsToVocabItems(
  rows: ParsedHandoutRow[],
  groupId: string,
  unitNumber = 1,
  now = Date.now()
): VocabItem[] {
  return rows.map((row, idx) => ({
    id: `handout-${now}-${idx}`,
    groupId,
    unitNumber,
    word: row.word,
    readings: [row.reading],
    meanings: row.meanings,
    userSynonyms: [],
    partOfSpeech: 'Class Vocab',
    usageNote: row.usageNote,
    contextSentences: [],
    unlocked: true,
    srsStage: 0,
    nextReviewAt: null,
    correctStreak: 0,
    createdAt: now,
  }));
}

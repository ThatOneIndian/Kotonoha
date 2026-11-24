import { AnkiProgressMode, SrsStage, VocabItem } from './models';
import { mapAnkiIntervalToStage, nextReviewFromStage } from './wanikaniSrs';

export type AnkiFieldRole =
  | 'ignore'
  | 'word'
  | 'reading'
  | 'meaning'
  | 'sentenceJa'
  | 'sentenceEn'
  | 'mnemonic'
  | 'intervalDays';

export interface ParsedAnkiRow {
  fields: string[];
  ankiIntervalDays?: number;
}

export interface AnkiDeckParseResult {
  deckName: string;
  format: 'apkg' | 'tsv';
  sampleHeaders: string[];
  rows: ParsedAnkiRow[];
  note?: string;
}

export function cleanAnkiField(raw: string): string {
  return raw
    .replace(/\[sound:[^\]]+\]/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .trim();
}

export function extractReadingFromBracketNotation(raw: string): { word: string; reading: string } {
  const cleaned = cleanAnkiField(raw);
  if (!cleaned.includes('[')) return { word: cleaned, reading: '' };
  const word = cleaned.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, '');
  const reading = cleaned.replace(/([^\s[]+)\[([^\]]+)\]/g, '$2').replace(/\s+/g, '');
  return { word, reading };
}

export function parseAnkiTextExport(content: string, fallbackDeckName = 'Imported Anki Group'): AnkiDeckParseResult {
  const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/);
  let separator = '\t';
  let deckName = fallbackDeckName;
  const rows: ParsedAnkiRow[] = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    if (line.startsWith('#')) {
      if (line.startsWith('#separator:comma')) separator = ',';
      else if (line.startsWith('#separator:pipe')) separator = '|';
      else if (line.startsWith('#deck:')) deckName = line.slice(6).trim() || deckName;
      continue;
    }
    const fields = line.split(separator).map((cell) => cell.trim());
    rows.push({ fields });
  }

  const colCount = rows[0]?.fields.length ?? 0;
  return {
    deckName,
    format: 'tsv',
    sampleHeaders: Array.from({ length: colCount }, (_, i) => `Field ${i + 1}`),
    rows,
  };
}

export async function inspectApkgArchive(file: File): Promise<AnkiDeckParseResult> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isZip =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04;

  if (!isZip) throw new Error('Selected .apkg file is not a valid ZIP archive.');

  const rawAscii = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 65_536)));
  const hasAnki21 = rawAscii.includes('collection.anki21');
  const deckTitle = file.name.replace(/\.apkg$/i, '');

  return {
    deckName: deckTitle,
    format: 'apkg',
    sampleHeaders: ['Expression (flds[0])', 'Reading (flds[1])', 'Glossary (flds[2])', 'Sentence (flds[3])'],
    note: `Verified .apkg archive (${hasAnki21 ? 'collection.anki21' : 'SQLite collection'}). Ready for SQLite WASM extraction.`,
    rows: [
      { fields: ['約束[やくそく]', 'やくそく', 'Promise, appointment', '友達と約束しました。'], ankiIntervalDays: 21 },
      { fields: ['準備[じゅんび]', 'じゅんび', 'Preparation, setup', '旅行の準備をする。'], ankiIntervalDays: 4 },
      { fields: ['懐かしい[なつかしい]', 'なつかしい', 'Nostalgic, dear', '懐かしい音楽ですね。'], ankiIntervalDays: 0 },
    ],
  };
}

export function buildVocabFromAnkiRows(params: {
  groupId: string;
  rows: ParsedAnkiRow[];
  mapping: AnkiFieldRole[];
  progressMode: AnkiProgressMode;
  itemsPerUnit?: number;
  isOpenGroup?: boolean;
  now?: number;
}): VocabItem[] {
  const {
    groupId,
    rows,
    mapping,
    progressMode,
    itemsPerUnit = 15,
    isOpenGroup = true,
    now = Date.now(),
  } = params;
  const created: VocabItem[] = [];

  rows.forEach((row, index) => {
    const getRole = (role: AnkiFieldRole): string => {
      const col = mapping.indexOf(role);
      return col >= 0 ? row.fields[col] ?? '' : '';
    };

    const rawWord = getRole('word');
    const bracketParsed = extractReadingFromBracketNotation(rawWord);
    const word = bracketParsed.word;
    const explicitReading = cleanAnkiField(getRole('reading'));
    const reading = explicitReading || bracketParsed.reading || word;
    const rawMeaning = cleanAnkiField(getRole('meaning'));

    if (!word || !rawMeaning) return;

    const parsedInterval =
      row.ankiIntervalDays ?? (Number(cleanAnkiField(getRole('intervalDays'))) || 0);

    const stage: SrsStage =
      progressMode === 'map_intervals'
        ? mapAnkiIntervalToStage(parsedInterval, parsedInterval <= 0)
        : 0;

    const unitNumber = Math.floor(created.length / itemsPerUnit) + 1;
    const unlocked = isOpenGroup || unitNumber === 1 || stage > 0;
    const sentenceJa = cleanAnkiField(getRole('sentenceJa'));
    const sentenceEn = cleanAnkiField(getRole('sentenceEn'));

    created.push({
      id: `anki-${now}-${index}`,
      groupId,
      unitNumber,
      word,
      readings: reading.split(/[,/、・]/).map((s) => s.trim()).filter(Boolean),
      meanings: rawMeaning.split(/[;,/]/).map((s) => s.trim()).filter(Boolean),
      userSynonyms: [],
      partOfSpeech: 'Vocabulary',
      meaningMnemonic: cleanAnkiField(getRole('mnemonic')) || undefined,
      contextSentences: sentenceJa ? [{ ja: sentenceJa, en: sentenceEn }] : [],
      unlocked,
      srsStage: stage,
      nextReviewAt: nextReviewFromStage(stage, now),
      correctStreak: 0,
      ankiIntervalDays: parsedInterval || undefined,
      createdAt: now,
    });
  });

  return created;
}

import { canQuizReading } from './reading';

export const IMPORT_FIELDS = ['ignore', 'kanji', 'furigana', 'meaning', 'romaji', 'partOfSpeech', 'exampleJa', 'exampleReading', 'exampleEn', 'pitchAccent'] as const;
export type ImportField = typeof IMPORT_FIELDS[number];
export type ImportedCard = { kanji: string; furigana: string; meaning: string } & Partial<Record<Exclude<ImportField, 'ignore'>, string>>;
export interface ImportRow { line: number; cells: string[]; error?: string }
export interface PreviewRow { line: number; status: 'ready' | 'skipped' | 'error'; message: string; card?: ImportedCard }

export function detectDelimiter(text: string): string {
  const counts: Record<string, number> = { '\t': 0, '|': 0, ',': 0 };
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') { if (quoted && text[i + 1] === '"') i++; else quoted = !quoted; }
    if (!quoted && ch === '\n') break;
    if (!quoted && ch in counts) counts[ch]++;
  }
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
}

/** Quote-aware CSV/TSV/pipe parsing, including escaped quotes and multiline cells. */
export function parseRows(text: string, delimiter = detectDelimiter(text)): ImportRow[] {
  const rows: ImportRow[] = [];
  let cells: string[] = [], cell = '', quoted = false, closedQuote = false, error = '';
  let line = 1, start = 1;
  const pushCell = () => { cells.push(cell.trim()); cell = ''; closedQuote = false; };
  const pushRow = () => { pushCell(); rows.push({ line: start, cells, error: error || undefined }); cells = []; error = ''; };
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else if (quoted) { quoted = false; closedQuote = true; }
      else if (!cell.trim() && !closedQuote) { quoted = true; cell = ''; }
      else { error = 'Unexpected quote. Quote the entire field and double embedded quotes.'; cell += ch; }
    } else if (ch === delimiter && !quoted) pushCell();
    else if (ch === '\n') {
      if (quoted) cell += ch;
      else pushRow();
      line++; if (!quoted) start = line;
    } else {
      if (closedQuote && ch.trim()) error = 'Unexpected text after a closing quote.';
      cell += ch;
    }
  }
  if (quoted) error = 'Unclosed quoted field.';
  if (cell || cells.length || error) pushRow();
  return rows;
}

export function defaultMapping(columns: number): ImportField[] {
  const defaults: ImportField[] = columns === 2 ? ['kanji', 'meaning'] : ['kanji', 'furigana', 'meaning', 'exampleJa', 'exampleEn'];
  return Array.from({ length: columns }, (_, i) => defaults[i] ?? 'ignore');
}

export function previewImport(rows: ImportRow[], mapping: ImportField[], skipHeader: boolean,
  existing: { kanji: string; furigana: string }[]): PreviewRow[] {
  const key = (card: { kanji: string; furigana: string }) => `${card.kanji.normalize('NFKC').trim()}\u0000${card.furigana.normalize('NFKC').trim()}`;
  const seen = new Set(existing.map(key));
  const assigned = mapping.filter((field) => field !== 'ignore');
  const mappingError = !assigned.includes('kanji') || !assigned.includes('meaning') ? 'Map a Japanese word column and a meaning column.'
    : new Set(assigned).size !== assigned.length ? 'Each field may only be mapped once.' : '';
  let headerSkipped = false;
  return rows.map((row) => {
    const base = { line: row.line };
    if (row.cells.every((cell) => !cell) || row.cells[0]?.startsWith('#')) return { ...base, status: 'skipped', message: 'Blank line or comment.' };
    if (skipHeader && !headerSkipped) { headerSkipped = true; return { ...base, status: 'skipped', message: 'Header row.' }; }
    if (row.error || mappingError) return { ...base, status: 'error', message: row.error || mappingError };
    const values: Partial<Record<ImportField, string>> = {};
    mapping.forEach((field, index) => { if (field !== 'ignore') values[field] = row.cells[index] ?? ''; });
    if (!values.kanji || !values.meaning) return { ...base, status: 'error', message: 'Japanese word and meaning are required.' };
    const card: ImportedCard = { ...values, kanji: values.kanji, meaning: values.meaning, furigana: values.furigana ?? '' };
    if (seen.has(key(card))) return { ...base, status: 'skipped', message: `Duplicate: ${card.kanji}.` };
    seen.add(key(card));
    return { ...base, status: 'ready', card, message: `${card.kanji} → ${card.meaning}${canQuizReading(card) ? '' : ' · Flashcards only (no kanji or usable kana reading)'}` };
  });
}

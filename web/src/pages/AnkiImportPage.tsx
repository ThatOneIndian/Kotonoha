import React, { useState } from 'react';
import {
  AnkiDeckParseResult,
  AnkiFieldRole,
  buildVocabFromAnkiRows,
  inspectApkgArchive,
  parseAnkiTextExport,
} from '../domain/ankiImport';
import { AnkiProgressMode } from '../domain/models';
import { STAGE_NAMES } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

const SAMPLE_TSV = `#deck:Core 2k Sample
約束[やくそく]\tやくそく\tPromise, appointment\t友達と約束しました。\t18
準備[じゅんび]\tじゅんび\tPreparation, setup\t旅行の準備をする。\t5
懐かしい[なつかしい]\tなつかしい\tNostalgic\t懐かしい歌ですね。\t0`;

const ROLES: { value: AnkiFieldRole; label: string }[] = [
  { value: 'word', label: 'Vocabulary Word / Expression' },
  { value: 'reading', label: 'Kana Reading' },
  { value: 'meaning', label: 'English Meaning' },
  { value: 'sentenceJa', label: 'Context Sentence (JA)' },
  { value: 'sentenceEn', label: 'Context Sentence (EN)' },
  { value: 'mnemonic', label: 'Mnemonic / Notes' },
  { value: 'intervalDays', label: 'Anki Interval (Days)' },
  { value: 'ignore', label: 'Ignore Field' },
];

export function AnkiImportPage({ onImported }: { onImported: () => void }) {
  const { importAnkiDeck } = useFlashcards();
  const [rawText, setRawText] = useState(SAMPLE_TSV);
  const [parsed, setParsed] = useState<AnkiDeckParseResult>(() => parseAnkiTextExport(SAMPLE_TSV));
  const [mapping, setMapping] = useState<AnkiFieldRole[]>([
    'word',
    'reading',
    'meaning',
    'sentenceJa',
    'intervalDays',
  ]);
  const [progressMode, setProgressMode] = useState<AnkiProgressMode>('map_intervals');
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      if (file.name.toLowerCase().endsWith('.apkg')) {
        const result = await inspectApkgArchive(file);
        setParsed(result);
        setMapping(['word', 'reading', 'meaning', 'sentenceJa']);
      } else {
        const text = await file.text();
        setRawText(text);
        const result = parseAnkiTextExport(text, file.name.replace(/\.(txt|tsv|csv)$/i, ''));
        setParsed(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not parse Anki file.');
    }
  };

  const previewItems = buildVocabFromAnkiRows({
    deckId: `deck-anki-${Date.now()}`,
    rows: parsed.rows,
    mapping,
    progressMode,
  });

  const handleCommit = () => {
    if (previewItems.length === 0) return;
    importAnkiDeck(parsed.deckName, previewItems);
    onImported();
  };

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Import from Anki</h1>
        <p className="page-subtitle">
          Import `.apkg` SQLite deck packages or `.txt`/`.tsv` exports into WaniKani-style vocabulary stages.
        </p>
      </header>

      <div className="glass-card" style={{ marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
            1. Select `.apkg` archive or `.txt` / `.tsv` Anki export
          </label>
          <input type="file" accept=".apkg,.txt,.tsv,.csv" onChange={handleFileUpload} />
          {parsed.note && (
            <p style={{ color: 'var(--accent-periwinkle)', fontSize: '0.84rem', marginTop: '0.45rem' }}>
              {parsed.note}
            </p>
          )}
          {error && <p style={{ color: 'var(--status-wrong)', fontSize: '0.85rem', marginTop: '0.45rem' }}>{error}</p>}
        </div>

        {parsed.format === 'tsv' && (
          <div>
            <label style={{ display: 'block', fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
              Or paste Anki `.txt` / `.tsv` rows directly:
            </label>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setParsed(parseAnkiTextExport(e.target.value));
              }}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--surface-elevated)',
                color: 'var(--text-primary)',
                fontFamily: 'monospace',
                fontSize: '0.85rem',
              }}
            />
          </div>
        )}

        {/* Progress Mode Toggle */}
        <div>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
            2. Existing Anki Progress Handling
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              className={`nav-tab ${progressMode === 'map_intervals' ? 'active' : ''}`}
              onClick={() => setProgressMode('map_intervals')}
            >
              Map Anki Intervals → Apprentice..Burned
            </button>
            <button
              className={`nav-tab ${progressMode === 'lessons' ? 'active' : ''}`}
              onClick={() => setProgressMode('lessons')}
            >
              Start All in Lessons Queue (Stage 0)
            </button>
          </div>
        </div>

        {/* Field Mapping */}
        <div>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
            3. Map Note Fields ({parsed.sampleHeaders.length} columns detected)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.6rem' }}>
            {parsed.sampleHeaders.map((header, idx) => (
              <div key={idx} style={{ background: 'var(--surface-elevated)', padding: '0.65rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>{header}</div>
                <select
                  value={mapping[idx] ?? 'ignore'}
                  onChange={(e) => {
                    const next = [...mapping];
                    next[idx] = e.target.value as AnkiFieldRole;
                    setMapping(next);
                  }}
                  style={{
                    width: '100%',
                    background: 'var(--surface-glass)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '8px',
                    padding: '0.35rem',
                  }}
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preview Table */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
            Preview ({previewItems.length} Vocabulary Items → “{parsed.deckName}”)
          </h2>
          <button className="btn btn-primary" disabled={previewItems.length === 0} onClick={handleCommit}>
            Import {previewItems.length} Items
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {previewItems.slice(0, 8).map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.65rem 0.9rem',
                borderRadius: '10px',
                background: 'var(--surface-elevated)',
              }}
            >
              <span>
                <strong>{item.word}</strong> ({item.readings.join(', ')}) — {item.meanings.join(', ')}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--accent-periwinkle)' }}>
                Lv. {item.level} • {STAGE_NAMES[item.srsStage]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

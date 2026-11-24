import React, { useState } from 'react';
import {
  AnkiDeckParseResult,
  AnkiFieldRole,
  buildVocabFromAnkiRows,
  inspectApkgArchive,
  parseAnkiTextExport,
} from '../domain/ankiImport';
import {
  handoutRowsToVocabItems,
  parseClassHandoutText,
} from '../domain/handoutImport';
import { AnkiProgressMode } from '../domain/models';
import { STAGE_NAMES } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

const SAMPLE_HANDOUT = `1 注文 ちゅうもん to order (something)注文する
2 勤める つとめる to work for~; to be employed at~
3 卵 たまご egg
4 面白い おもしろい interesting`;

const SAMPLE_ANKI = `#deck:Core 2k Sample
約束[やくそく]\tやくそく\tPromise, appointment\t友達と約束しました。\t18
準備[じゅんび]\tじゅんび\tPreparation, setup\t旅行の準備をする。\t5`;

export function ImportPage({ onImported }: { onImported: () => void }) {
  const { groups, createGroup, addItemsToGroup } = useFlashcards();
  const [sourceKind, setSourceKind] = useState<'handout' | 'anki'>('handout');
  const [targetGroupId, setTargetGroupId] = useState<string>(groups[0]?.id ?? 'new');
  const [newGroupName, setNewGroupName] = useState('JAPN 3001 — Lesson 7');

  // Handout / PDF Table importer state
  const [handoutText, setHandoutText] = useState(SAMPLE_HANDOUT);
  const [unitNumber, setUnitNumber] = useState(7);

  // Anki importer state
  const [ankiText, setAnkiText] = useState(SAMPLE_ANKI);
  const [ankiParsed, setAnkiParsed] = useState<AnkiDeckParseResult>(() =>
    parseAnkiTextExport(SAMPLE_ANKI)
  );
  const [mapping] = useState<AnkiFieldRole[]>([
    'word',
    'reading',
    'meaning',
    'sentenceJa',
    'intervalDays',
  ]);
  const [progressMode, setProgressMode] = useState<AnkiProgressMode>('map_intervals');

  const resolveDestinationGroupId = (): string => {
    if (targetGroupId !== 'new') return targetGroupId;
    const created = createGroup({
      name: newGroupName.trim() || 'Imported Vocabulary Bucket',
      jpSubtitle: sourceKind === 'handout' ? '授業プリント語彙' : 'Anki インポート語彙',
      description: 'Imported vocabulary study group.',
      category: sourceKind === 'handout' ? 'class' : 'anki',
      progressionMode: 'open',
    });
    return created.id;
  };

  const handoutPreview = parseClassHandoutText(handoutText);
  const ankiPreview = buildVocabFromAnkiRows({
    groupId: targetGroupId,
    rows: ankiParsed.rows,
    mapping,
    progressMode,
  });

  const handleAnkiFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.apkg')) {
      setAnkiParsed(await inspectApkgArchive(file));
    } else {
      const txt = await file.text();
      setAnkiText(txt);
      setAnkiParsed(parseAnkiTextExport(txt, file.name));
    }
  };

  const handleImportCommit = () => {
    const destId = resolveDestinationGroupId();
    if (sourceKind === 'handout') {
      const items = handoutRowsToVocabItems(handoutPreview, destId, unitNumber);
      addItemsToGroup(destId, items);
    } else {
      addItemsToGroup(destId, ankiPreview);
    }
    onImported();
  };

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Import Vocabulary into a Group</h1>
        <p className="page-subtitle">
          Add words from a Class Worksheet / PDF table or an Anki `.apkg` / `.tsv` deck into any Study Group.
        </p>
      </header>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <button
          className={`nav-tab ${sourceKind === 'handout' ? 'active' : ''}`}
          onClick={() => setSourceKind('handout')}
        >
          Class Handout / PDF Table
        </button>
        <button
          className={`nav-tab ${sourceKind === 'anki' ? 'active' : ''}`}
          onClick={() => setSourceKind('anki')}
        >
          Anki Deck (.apkg / .tsv)
        </button>
      </div>

      {/* Destination Group Picker */}
      <div className="glass-card" style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.85rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Target Group Bucket:</span>
        <select
          value={targetGroupId}
          onChange={(e) => setTargetGroupId(e.target.value)}
          style={{ padding: '0.55rem', borderRadius: '10px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
        >
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
          <option value="new">+ Create New Study Group...</option>
        </select>

        {targetGroupId === 'new' && (
          <input
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="New Group Title"
            style={{ padding: '0.55rem 0.8rem', borderRadius: '10px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
          />
        )}
      </div>

      {sourceKind === 'handout' ? (
        <div className="glass-card" style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Paste extracted PDF / OCR lines (`# 漢字 読み方 英語の意味`):
            </span>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Lesson / Unit #:{' '}
              <input
                type="number"
                min={1}
                value={unitNumber}
                onChange={(e) => setUnitNumber(Number(e.target.value) || 1)}
                style={{ width: '65px', padding: '0.3rem', borderRadius: '8px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
              />
            </label>
          </div>

          <textarea
            rows={5}
            value={handoutText}
            onChange={(e) => setHandoutText(e.target.value)}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '12px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)', fontFamily: 'monospace' }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{handoutPreview.length} class vocabulary items parsed</span>
            <button
              className="btn btn-primary"
              disabled={handoutPreview.length === 0}
              onClick={handleImportCommit}
            >
              Add {handoutPreview.length} Items to Group
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-card" style={{ display: 'grid', gap: '1rem' }}>
          <input type="file" accept=".apkg,.txt,.tsv,.csv" onChange={handleAnkiFile} />
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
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
              Start All in Lessons Queue
            </button>
          </div>

          <textarea
            rows={4}
            value={ankiText}
            onChange={(e) => {
              setAnkiText(e.target.value);
              setAnkiParsed(parseAnkiTextExport(e.target.value));
            }}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '12px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)', fontFamily: 'monospace' }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              {ankiPreview.length} items ready ({ankiPreview.map((i) => STAGE_NAMES[i.srsStage])[0] ?? 'Lesson'})
            </span>
            <button
              className="btn btn-primary"
              disabled={ankiPreview.length === 0}
              onClick={handleImportCommit}
            >
              Import {ankiPreview.length} Anki Items
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

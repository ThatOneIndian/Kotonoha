import React, { useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, View, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFlashcardStore } from '../utils/flashcardStore';
import { defaultMapping, detectDelimiter, IMPORT_FIELDS, ImportField, parseRows, previewImport } from '../utils/vocabImport';
import { Action, Choice, Notice, ui } from './StudyUI';

const labels: Record<ImportField, string> = { ignore: 'Ignore', kanji: 'Japanese word', furigana: 'Kana reading', meaning: 'Meaning',
  romaji: 'Romaji', partOfSpeech: 'Part of speech', exampleJa: 'Japanese example', exampleReading: 'Example reading', exampleEn: 'English example', pitchAccent: 'Pitch / notes' };

export default function VocabImporter({ visible, deckId, onClose, onImported }: {
  visible: boolean; deckId: string; onClose: () => void; onImported: (count: number) => void;
}) {
  const { decks, cards, bulkImportCards } = useFlashcardStore();
  const [text, setText] = useState('');
  const [delimiter, setDelimiter] = useState('auto');
  const [skipHeader, setSkipHeader] = useState(false);
  const [mapping, setMapping] = useState<ImportField[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const rows = useMemo(() => parseRows(text, delimiter === 'auto' ? detectDelimiter(text) : delimiter), [text, delimiter]);
  const width = Math.max(0, ...rows.map((row) => row.cells.length));
  const effectiveMapping = mapping ?? defaultMapping(width);
  const preview = useMemo(() => previewImport(rows, effectiveMapping, skipHeader, cards.filter((card) => card.deckId === deckId)), [rows, effectiveMapping, skipHeader, cards, deckId]);
  const ready = preview.filter((row) => row.status === 'ready');
  const failed = preview.filter((row) => row.status === 'error').length;
  const skipped = preview.filter((row) => row.status === 'skipped').length;
  const importReady = async () => {
    if (lock.current || !ready.length) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const count = await bulkImportCards(deckId, ready.flatMap((row) => row.card ? [row.card] : []));
      setText(''); setMapping(null); onImported(count); onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not import cards.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!busy) onClose(); }}>
    <SafeAreaView style={ui.screen}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
      <Text style={ui.title}>Import class vocabulary</Text>
      <Text style={ui.body}>Into {decks.find((deck) => deck.id === deckId)?.name ?? 'no deck selected'}. Paste your list, map columns, then review the rows before importing.</Text>
      <Action label="Close import" secondary disabled={busy} onPress={onClose} />
      <TextInput accessibilityLabel="Vocabulary list" style={[ui.input, { minHeight: 160, textAlignVertical: 'top' }]}
        multiline editable={!busy} value={text} onChangeText={setText} autoCapitalize="none" autoCorrect={false}
        placeholder={'図書館 | としょかん | Library\n映画 | えいが | Movie'} placeholderTextColor="#8f99bc" />
      <Choice label="Column separator" value={delimiter} onChange={(value) => { setDelimiter(value); setMapping(null); }}
        options={[{ value: 'auto', label: 'Auto' }, { value: ',', label: 'Comma' }, { value: '\t', label: 'Tab' }, { value: '|', label: 'Pipe' }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Switch accessibilityLabel="First nonempty row is a header" value={skipHeader} onValueChange={setSkipHeader} />
        <Text style={[ui.body, { flex: 1 }]}>First row contains column names</Text>
      </View>
      {width > 20 ? <Notice error>More than 20 columns found. Check the separator or reduce the list to the columns you need.</Notice> :
        Array.from({ length: width }, (_, i) => <View style={ui.panel} key={i}>
          <Text style={ui.label}>Column {i + 1} · {rows.find((row) => row.cells[i])?.cells[i]?.slice(0, 45)}</Text>
          <Action secondary label={labels[effectiveMapping[i] ?? 'ignore']} disabled={busy} onPress={() => {
            const next = Array.from({ length: width }, (_, j) => effectiveMapping[j] ?? 'ignore');
            next[i] = IMPORT_FIELDS[(IMPORT_FIELDS.indexOf(next[i]) + 1) % IMPORT_FIELDS.length];
            setMapping(next);
          }} />
          <Text style={ui.body}>Tap to cycle the field for this column.</Text>
        </View>)}
      {text.trim() && <Notice>{ready.length} ready · {skipped} skipped · {failed} need correction. Only ready rows will be imported; fix other rows in the pasted list or import them later.</Notice>}
      {preview.slice(0, 100).map((row) => <Text key={row.line} style={[ui.body, row.status === 'error' && { color: '#ffb4b4' }]}>
        Line {row.line} · {row.status}: {row.message}
      </Text>)}
      {preview.length > 100 && <Text style={ui.body}>Showing the first 100 rows. The counts above include every row.</Text>}
      {error ? <Notice error>{error}</Notice> : null}
      <Action label={busy ? 'Importing…' : `Import ${ready.length} ready rows`} onPress={() => void importReady()}
        disabled={busy || !ready.length || width > 20 || !decks.some((deck) => deck.id === deckId)} />
    </ScrollView></SafeAreaView>
  </Modal>;
}

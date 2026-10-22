import React, { useRef, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFlashcardStore } from '../utils/flashcardStore';
import { parseBackup, PersistedPayload } from '../utils/backup';
import { pickBackupFile, saveBackupFile } from '../utils/backupFiles';
import { Action, Notice, ui } from './StudyUI';

export default function BackupManager() {
  const store = useFlashcardStore();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<{ json: string; data: PersistedPayload } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showExport, setShowExport] = useState(false);
  const lock = useRef(false);

  const run = async (operation: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setMessage('');
    try { await operation(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not complete backup operation.'); }
    finally { lock.current = false; setBusy(false); }
  };
  const prepare = () => {
    setError('');
    try { setPreview({ json: text, data: parseBackup(text) }); }
    catch (cause) { setPreview(null); setError(cause instanceof Error ? cause.message : 'Invalid backup.'); }
  };
  const exportFile = () => run(async () => {
    await saveBackupFile(store.exportAllDataJson()); setMessage('Backup file sent to your browser downloads or device share sheet.');
  });
  return <>
    <View style={ui.panel}>
      <Text style={ui.heading}>Backups</Text>
      <Text style={ui.body}>Save decks, settings, and review history as a JSON file. A restore replaces this collection after you review it.</Text>
      <Action label="Save backup file" disabled={busy} onPress={() => void exportFile()} />
      <Action label="Restore or copy JSON" secondary onPress={() => { setOpen(true); setPreview(null); setError(''); setMessage(''); }} />
      {message && !open ? <Notice>{message}</Notice> : null}
      {error && !open ? <Notice error>{error}</Notice> : null}
    </View>
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!busy) setOpen(false); }}>
      <SafeAreaView style={ui.screen}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
        <Text style={ui.title}>Restore a backup</Text>
        <Action label="Close backup tools" secondary disabled={busy} onPress={() => setOpen(false)} />
        <Action label="Choose backup file" disabled={busy} onPress={() => void run(async () => {
          const picked = await pickBackupFile();
          if (picked !== null) { setText(picked); setPreview(null); setShowExport(false); }
        })} />
        <Text style={ui.label}>Or paste backup JSON</Text>
        <TextInput accessibilityLabel="Backup JSON to restore" style={[ui.input, { minHeight: 160, textAlignVertical: 'top' }]}
          multiline editable={!busy} value={text} onChangeText={(value) => { setText(value); setPreview(null); }} autoCapitalize="none" autoCorrect={false} />
        <Action label="Validate and preview restore" disabled={busy || !text.trim()} onPress={prepare} />
        {preview && <View style={ui.panel}>
          <Text style={ui.heading}>Review the replacement</Text>
          <Text style={ui.body}>Current: {store.decks.length} decks · {store.cards.length} cards · {store.reviewLogs.length} reviews</Text>
          <Text style={ui.body}>Backup: {preview.data.decks.length} decks · {preview.data.cards.length} cards · {preview.data.reviewLogs.length} reviews</Text>
          <Text style={ui.body}>Decks: {preview.data.decks.map((deck) => deck.name).join(', ') || 'None'}</Text>
          <Text style={ui.body}>Settings will also be replaced. A recovery copy of your current collection is saved on this device before restoring.</Text>
          <Action label={busy ? 'Restoring…' : 'Replace collection with this backup'} disabled={busy} onPress={() => void run(async () => {
            const result = await store.importAllDataJson(preview.json);
            if (!result.success) throw new Error(result.message);
            setMessage(result.message); setText(''); setPreview(null);
          })} />
        </View>}
        <Action label="Preview collection saved before last restore / reset" secondary disabled={busy} onPress={() => void run(async () => {
          const recovery = await store.getRecoveryBackup();
          if (!recovery) throw new Error('No recovery copy has been saved yet.');
          setPreview({ json: recovery, data: parseBackup(recovery) }); setText(recovery);
        })} />
        <Action label={showExport ? 'Hide current backup JSON' : 'Show current backup JSON for copying'} secondary onPress={() => setShowExport(!showExport)} />
        {showExport && <Text selectable style={ui.body}>{store.exportAllDataJson()}</Text>}
        {error ? <Notice error>{error}</Notice> : null}
        {message ? <Notice>{message}</Notice> : null}
      </ScrollView></SafeAreaView>
    </Modal>
  </>;
}

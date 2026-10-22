import React, { useRef, useState } from 'react';
import { ScrollView, View, Text, TextInput, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Starfield from '../../components/Starfield';
import BackupManager from '../../components/BackupManager';
import { Action, Choice, Notice, ui } from '../../components/StudyUI';
import { useFlashcardStore } from '../../utils/flashcardStore';
import { DEFAULT_SCHEDULER, StudySettings, validateSettings } from '../../utils/studySettings';

export default function SettingsScreen() {
  const { settings, decks, cards, reviewLogs } = useFlashcardStore();
  // Remount the form when a restore replaces settings, keeping its draft in sync.
  return <SafeAreaView style={ui.screen}><Starfield />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
      <Text style={ui.title}>Settings</Text>
      <Text style={ui.body}>{decks.length} decks · {cards.length} cards · {reviewLogs.length} reviews stored locally</Text>
      <SettingsForm key={JSON.stringify(settings)} initial={settings} />
      <BackupManager />
      <ResetCollection />
    </ScrollView>
  </SafeAreaView>;
}

function SettingsForm({ initial }: { initial: StudySettings }) {
  const { updateSettings } = useFlashcardStore();
  const [draft, setDraft] = useState(initial);
  const [daily, setDaily] = useState(String(initial.dailyNewLimit));
  const [learning, setLearning] = useState(initial.learningStepsMinutes.join(', '));
  const [relearning, setRelearning] = useState(initial.relearningStepsMinutes.join(', '));
  const [graduation, setGraduation] = useState(String(initial.graduatingIntervalDays));
  const [easy, setEasy] = useState(String(initial.easyIntervalDays));
  const [ease, setEase] = useState(String(initial.startingEase));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const save = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const parseSteps = (value: string) => value.split(',').map((item) => item.trim() ? Number(item.trim()) : NaN);
      const numeric = (value: string) => value.trim() ? Number(value) : NaN;
      const next = validateSettings({ ...draft, dailyNewLimit: numeric(daily), learningStepsMinutes: parseSteps(learning),
        relearningStepsMinutes: parseSteps(relearning), graduatingIntervalDays: numeric(graduation), easyIntervalDays: numeric(easy), startingEase: numeric(ease) });
      await updateSettings(next);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save settings.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return <View style={ui.panel}>
    <Text style={ui.heading}>Study preferences</Text>
    <Field label="Display name" value={draft.userName} onChange={(userName) => setDraft({ ...draft, userName })} />
    <Text style={ui.label}>Default study format</Text>
    <Choice label="Default study format" value={draft.studyStyle} onChange={(studyStyle) => setDraft({ ...draft, studyStyle })}
      options={[{ value: 'flashcards', label: 'Flashcards' }, { value: 'reading', label: 'Type the reading' }]} />
    <Text style={ui.body}>You can also choose the format before each session. In reading quizzes you can type romaji (it turns into hiragana) or use a Japanese keyboard. Reading hints are hidden, and the quiz keeps its own review schedule.</Text>
    {([
      ['showFuriganaOnFront', 'Show furigana before revealing flashcards'],
      ['showRomaji', 'Show romaji on revealed answers'],
      ['reverseDirection', 'Reverse flashcards: English → Japanese'],
      ['quizMeaning', 'Reading quiz also asks for the English meaning'],
    ] as const).map(([key, label]) => <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Switch value={draft[key]} accessibilityLabel={label} onValueChange={(value) => setDraft({ ...draft, [key]: value })} />
      <Text style={[ui.body, { flex: 1 }]}>{label}</Text>
    </View>)}
    <Field label="Daily new-card limit (0 pauses new cards)" value={daily} onChange={setDaily} numeric />
    <Text style={ui.heading}>Review scheduling</Text>
    <Text style={ui.body}>Kotonoha uses a custom SM-2-inspired scheduler. New cards follow learning steps, then graduate to day-based reviews. It does not reproduce Anki or WaniKani’s full scheduling system.</Text>
    <Field label="Learning steps in minutes, separated by commas" value={learning} onChange={setLearning} />
    <Field label="Relearning steps after a missed review, in minutes" value={relearning} onChange={setRelearning} />
    <Field label="Graduation interval (days)" value={graduation} onChange={setGraduation} numeric />
    <Field label="Easy graduation interval (days)" value={easy} onChange={setEasy} numeric />
    <Field label="Starting ease multiplier for new cards" value={ease} onChange={setEase} numeric />
    <Text style={ui.body}>Again returns to the first learning step. Hard repeats the step with a longer wait. Good advances a step; after the last step, the card graduates. Easy graduates immediately.</Text>
    <Text style={ui.body}>For graduated cards: Hard multiplies the interval by 1.2 and reduces ease by 0.15. Good multiplies by ease. Easy adds a 1.3 bonus and increases ease by 0.15. Again enters relearning and reduces ease by 0.2. Ease stays at least 1.3; reviews advance by at least one day.</Text>
    <Text style={ui.body}>Relearning graduates to the configured graduation interval. Existing due dates stay unchanged until you review a card. Preferences are fixed for each session.</Text>
    <Action label="Use default scheduling values" secondary disabled={busy} onPress={() => {
      setLearning(DEFAULT_SCHEDULER.learningStepsMinutes.join(', ')); setRelearning(DEFAULT_SCHEDULER.relearningStepsMinutes.join(', '));
      setGraduation(String(DEFAULT_SCHEDULER.graduatingIntervalDays)); setEasy(String(DEFAULT_SCHEDULER.easyIntervalDays)); setEase(String(DEFAULT_SCHEDULER.startingEase));
    }} />
    {error ? <Notice error>{error}</Notice> : null}
    <Action label={busy ? 'Saving…' : 'Save study preferences'} disabled={busy} onPress={() => void save()} />
  </View>;
}

function Field({ label, value, onChange, numeric = false }: { label: string; value: string; onChange: (value: string) => void; numeric?: boolean }) {
  return <View><Text style={ui.label}>{label}</Text><TextInput accessibilityLabel={label} style={ui.input} value={value} onChangeText={onChange}
    keyboardType={numeric ? 'decimal-pad' : 'default'} autoCapitalize="none" autoCorrect={false} /></View>;
}

function ResetCollection() {
  const reset = useFlashcardStore((state) => state.resetToFactoryDecks);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return <View style={ui.panel}>
    <Text style={ui.heading}>Starter decks</Text>
    <Action secondary label="Reset collection to starter decks" onPress={() => setConfirm(true)} />
    {confirm && <>
      <Notice>This replaces your decks and clears review history. A recovery copy is saved first. Study preferences are kept.</Notice>
      <Action label={busy ? 'Resetting…' : 'Confirm reset'} disabled={busy} onPress={() => {
        setBusy(true); void reset().then(() => { setConfirm(false); setMessage('Starter decks restored.'); })
          .catch((error: Error) => setMessage(error.message)).finally(() => setBusy(false));
      }} />
      <Action secondary label="Cancel reset" disabled={busy} onPress={() => setConfirm(false)} />
    </>}
    {message ? <Notice>{message}</Notice> : null}
  </View>;
}

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, KeyboardAvoidingView, Platform, AppState, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Starfield from '../../components/Starfield';
import RubyText from '../../components/RubyText';
import { Action, Choice, Notice, ui } from '../../components/StudyUI';
import { useFlashcardStore } from '../../utils/flashcardStore';
import { Flashcard, Rating, cardForTrack, previewCardIntervals } from '../../utils/sm2';
import { StudySettings, StudyStyle } from '../../utils/studySettings';
import { buildStudyQueue } from '../../utils/studyQueue';
import { AnswerCheck, acceptedMeanings, acceptedReadings, canQuizReading, checkMeaning, checkReading } from '../../utils/reading';
import { toHiragana } from '../../utils/kana';

type Mode = 'due' | 'cram';
interface Session {
  mode: Mode; style: StudyStyle; settings: StudySettings;
  pending: { id: string; dueAt: number }[];
  activeId?: string;
  initialIds: string[]; completed: string[];
  attempts: { id: string; rating: Rating }[];
}

export default function StudySessionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ deckId: string; mode?: string; style?: string }>();
  const deckId = (Array.isArray(params.deckId) ? params.deckId[0] : params.deckId) || 'all';
  const { decks, cards, reviewLogs, settings, rateCard } = useFlashcardStore();
  const [mode, setMode] = useState<Mode>(params.mode === 'cram' ? 'cram' : 'due');
  const [style, setStyle] = useState<StudyStyle>(params.style === 'reading' ? 'reading' : settings.studyStyle);
  const [session, setSession] = useState<Session | null>(null);
  const [now, setNow] = useState(Date.now());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const ratingLock = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const listener = AppState.addEventListener('change', () => setNow(Date.now()));
    return () => { clearInterval(timer); listener.remove(); };
  }, []);
  // Keep the prompt stable while waiting cards become due in the background.
  useEffect(() => {
    if (!session) return;
    const existing = new Set(cards.map((card) => card.id));
    const pending = session.pending.filter((entry) => existing.has(entry.id));
    if (session.activeId && existing.has(session.activeId)) return;
    const ready = pending.find((entry) => entry.dueAt <= now);
    if (ready || session.activeId || pending.length !== session.pending.length) {
      setSession((current) => current ? { ...current, pending, activeId: ready?.id } : current);
    }
  }, [session, cards, now]);

  const scoped = cards.filter((card) => deckId === 'all' || card.deckId === deckId);
  const candidates = buildStudyQueue(cards, reviewLogs, settings, deckId, mode, style, now);
  const eligible = scoped.filter(canQuizReading).length;
  const deckName = deckId === 'all' ? 'All decks' : decks.find((deck) => deck.id === deckId)?.name ?? 'Deck unavailable';
  const activeCard = cards.find((card) => card.id === session?.activeId);
  const active = activeCard && session ? cardForTrack(activeCard, session.style) : undefined;
  const start = () => {
    const queue = buildStudyQueue(cards, reviewLogs, settings, deckId, mode, style);
    if (!queue.length) return;
    setError('');
    setSession({ mode, style, settings: { ...settings, learningStepsMinutes: [...settings.learningStepsMinutes],
      relearningStepsMinutes: [...settings.relearningStepsMinutes] },
      initialIds: queue.map((card) => card.id), pending: queue.map((card) => ({ id: card.id, dueAt: 0 })),
      activeId: queue[0].id, completed: [], attempts: [] });
  };
  const rate = async (rating: Rating) => {
    if (!active || !session || ratingLock.current) return;
    ratingLock.current = true; setSaving(true); setError('');
    try {
      const updated = session.mode === 'due'
        ? await rateCard(active.id, rating, session.settings, session.style) : active;
      const repeat = session.mode === 'cram' ? rating === 1 : updated.status === 'learning' || updated.status === 'relearning';
      setSession((current) => {
        if (!current) return current;
        const pending = current.pending.filter((entry) => entry.id !== active.id);
        if (repeat) pending.push({ id: active.id, dueAt: current.mode === 'cram' ? 0 : updated.dueDate });
        const ready = pending.find((entry) => entry.dueAt <= Date.now());
        return { ...current, pending, activeId: ready?.id,
          completed: repeat ? current.completed : [...current.completed, active.id],
          attempts: [...current.attempts, { id: active.id, rating }] };
      });
      setNow(Date.now());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this review. Please try again.');
    } finally { ratingLock.current = false; setSaving(false); }
  };
  const nextAt = session?.pending.length ? Math.min(...session.pending.map((entry) => entry.dueAt)) : undefined;
  const waitSeconds = nextAt === undefined ? 0 : Math.max(0, Math.ceil((nextAt - now) / 1000));
  const progress = session?.initialIds.length ? Math.round(session.completed.length / session.initialIds.length * 100) : 0;
  const passed = session?.attempts.filter((attempt) => attempt.rating >= 3).length ?? 0;

  return <SafeAreaView style={ui.screen}>
    <Starfield />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}><Text style={ui.title}>{deckName}</Text>
            <Text style={ui.body}>{session ? `${session.style === 'reading' ? 'Reading quiz' : 'Flashcards'} · ${session.mode === 'due' ? 'Due reviews' : 'Practice'}` : 'Choose how to study'}</Text></View>
          <Action label="Close study" secondary disabled={saving} onPress={() => router.back()} />
        </View>
        {!session ? <View style={ui.panel}>
          <Text style={ui.heading}>Study format</Text>
          <Choice label="Study format" value={style} onChange={setStyle} options={[
            { value: 'flashcards', label: 'Flashcards' }, { value: 'reading', label: 'Type the reading' }]} />
          <Text style={ui.body}>{style === 'reading'
            ? `See a word in kanji and type its reading. Type romaji (taberu → たべる) or use a Japanese keyboard. ${settings.quizMeaning ? 'Then type the English meaning. Both must be right to count as Good; otherwise it' : 'A correct reading counts as Good; a miss'} counts as Again. Press Enter to check and Enter again to continue. The reading quiz has its own review schedule, separate from flashcards.`
            : 'Recall the answer, reveal it, then choose Again, Hard, Good, or Easy.'}</Text>
          {style === 'reading' && <Notice>{eligible} of {scoped.length} cards have kanji and a usable reading. Kana-only cards and cards without a kana reading are excluded. Furigana hints and reverse recall are off in this format.</Notice>}
          <Text style={ui.heading}>Review mode</Text>
          <Choice label="Review mode" value={mode} onChange={setMode} options={[
            { value: 'due', label: 'Due reviews' }, { value: 'cram', label: 'Practice all' }]} />
          <Text style={ui.body}>{mode === 'due'
            ? 'Updates review dates. Learning cards return when their interval is up. Your daily new-card limit applies across all decks and sessions.'
            : 'Practice freely. Review dates and review-history statistics stay unchanged.'}</Text>
          <Text style={ui.body}>Preferences stay fixed during a session. Changes in Settings apply to the next session.</Text>
          {!candidates.length && <Notice>{!scoped.length ? 'Add cards to this deck to begin.' : style === 'reading' && !eligible
            ? 'Add a kana reading to a card containing kanji to enable this quiz.'
            : 'No cards are ready for this selection. You may have reached today’s new-card limit. Try Practice all or come back when reviews are due.'}</Notice>}
          <Action label={`Start ${candidates.length} cards`} disabled={!candidates.length} onPress={start} />
          {!scoped.length && <Action label={decks.length ? 'Add or import cards' : 'Create a deck'} secondary onPress={() =>
            decks.length ? router.push({ pathname: '/deck/add-card', params: { deckId: deckId === 'all' ? decks[0].id : deckId } }) : router.push('/create-deck')} />}
        </View> : <>
          <View style={ui.panel}>
            <Text style={ui.body}>{session.completed.length} / {session.initialIds.length} cards completed · {session.attempts.length} attempts</Text>
            <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: session.initialIds.length, now: session.completed.length }}
              style={{ height: 8, borderRadius: 4, backgroundColor: '#303654', overflow: 'hidden' }}>
              <View style={{ width: `${progress}%`, height: 8, backgroundColor: '#9cb6ff' }} />
            </View>
          </View>
          {error ? <Notice error>{error} Your answer is still here; try continuing again.</Notice> : null}
          {active ? <StudyCard key={`${active.id}-${session.attempts.length}`} card={active} session={session} saving={saving} onRate={rate} />
            : session.pending.length ? <View style={ui.panel}>
              <Text style={ui.title}>Time for a short break</Text>
              <Text style={ui.body}>{session.pending.length} learning cards waiting. Next review in {Math.floor(waitSeconds / 60)}m {waitSeconds % 60}s.</Text>
              <Text style={ui.body}>Keep this screen open to continue automatically, or close study and come back later. Your reviews are saved.</Text>
              <Action label="Finish for now" onPress={() => router.back()} />
            </View> : <View style={ui.panel}>
              <Text style={ui.title}>Session complete</Text><Text style={ui.body}>お疲れ様でした！</Text>
              <Text style={ui.body}>{new Set(session.attempts.map((attempt) => attempt.id)).size} unique cards · {session.attempts.length} attempts</Text>
              <Text style={ui.body}>{session.attempts.length ? `${Math.round(passed / session.attempts.length * 100)}%` : '—'} Good / Easy answers across all attempts</Text>
              <Notice>{session.mode === 'due' ? 'Your reviews and next review dates are saved.' : 'Practice complete. Your review schedule is unchanged.'}</Notice>
              <Action label="Choose another session" onPress={() => setSession(null)} />
              <Action label="Done" secondary onPress={() => router.back()} />
            </View>}
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function StudyCard(props: {
  card: Flashcard; session: Session; saving: boolean; onRate: (rating: Rating) => Promise<void>;
}) {
  return props.session.style === 'reading' ? <ReadingQuiz {...props} /> : <FlashcardView {...props} />;
}

function CardDetails({ card }: { card: Flashcard }) {
  return <>
    <Text style={ui.heading}>{card.meaning}</Text><Text style={ui.body}>{card.partOfSpeech}</Text>
    {card.pitchAccent ? <Text style={ui.body}>{card.pitchAccent}</Text> : null}
    {card.exampleJa ? <View style={{ gap: 6 }}><Text style={ui.heading}>{card.exampleJa}</Text>
      <Text style={ui.body}>{card.exampleReading}</Text><Text style={ui.body}>{card.exampleEn}</Text></View> : null}
  </>;
}

function FlashcardView({ card, session, saving, onRate }: {
  card: Flashcard; session: Session; saving: boolean; onRate: (rating: Rating) => Promise<void>;
}) {
  const [revealed, setRevealed] = useState(false);
  const [peek, setPeek] = useState(false);
  const reverse = session.settings.reverseDirection;
  const intervals = previewCardIntervals(card, Date.now(), session.settings);
  return <View style={ui.panel}>
    <Text style={ui.body}>{reverse ? 'Recall the Japanese word' : 'Recall the reading and meaning'}</Text>
    {reverse ? <Text style={[ui.title, { textAlign: 'center' }]}>{card.meaning}</Text> :
      <View style={{ alignItems: 'center', paddingVertical: 22 }}><RubyText kanji={card.kanji} furigana={card.furigana}
        romaji={card.romaji} size="hero" showFurigana={revealed || peek || session.settings.showFuriganaOnFront}
        showRomaji={revealed && session.settings.showRomaji} /></View>}
    {!revealed && <>
      {!reverse && !session.settings.showFuriganaOnFront && !peek && <Action label="Peek at reading" secondary onPress={() => setPeek(true)} />}
      <Action label="Show answer" onPress={() => setRevealed(true)} />
    </>}
    {revealed && <>
      {reverse && <RubyText kanji={card.kanji} furigana={card.furigana} romaji={card.romaji} showRomaji={session.settings.showRomaji} />}
      <CardDetails card={card} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(['Again', 'Hard', 'Good', 'Easy'] as const).map((label, index) => {
          const rating = (index + 1) as Rating;
          return <View key={label} style={{ flexGrow: 1, flexBasis: '45%' }}>
            <Action label={`${label}${session.mode === 'due' ? ` · ${intervals[rating]}` : ''}`} disabled={saving}
              secondary={rating < 3} onPress={() => void onRate(rating)} />
          </View>;
        })}
      </View>
    </>}
  </View>;
}

type QuizStep = 'reading' | 'meaning';
interface StepResult { check: Exclude<AnswerCheck, { result: 'retry' }>; answer: string; overridden?: boolean }

/** WaniKani-style quiz: type the reading (romaji converts to kana), then optionally the meaning. */
function ReadingQuiz({ card, session, saving, onRate }: {
  card: Flashcard; session: Session; saving: boolean; onRate: (rating: Rating) => Promise<void>;
}) {
  const steps: QuizStep[] = session.settings.quizMeaning ? ['reading', 'meaning'] : ['reading'];
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [results, setResults] = useState<StepResult[]>([]);
  const [retry, setRetry] = useState('');
  const shake = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);
  const step = steps[index];
  const current = results[index] as StepResult | undefined;
  const finished = results.length === steps.length;
  const passed = finished && results.every((entry) => entry.check.result === 'correct');
  const rating: Rating = passed ? 3 : 1;
  const intervals = previewCardIntervals(card, Date.now(), session.settings);

  const runShake = () => {
    const native = Platform.OS !== 'web';
    shake.setValue(0);
    Animated.sequence([10, -10, 6, -6, 0].map((toValue) =>
      Animated.timing(shake, { toValue, duration: 50, useNativeDriver: native }))).start();
  };
  const check = () => {
    const checked = step === 'reading' ? checkReading(answer, card) : checkMeaning(answer, card);
    if (checked.result === 'retry') { setRetry(checked.message); runShake(); return; }
    const shown = step === 'reading' ? toHiragana(answer, true).trim() : answer.trim();
    setAnswer(shown); setRetry('');
    setResults((previous) => [...previous, { check: checked, answer: shown }]);
  };
  const giveUp = () => {
    setRetry('');
    setResults((previous) => [...previous, { check: { result: 'incorrect' }, answer: '' }]);
    inputRef.current?.focus();
  };
  const markCorrect = () => {
    setResults((previous) => previous.map((entry, i) => i === index ? { ...entry, check: { result: 'correct' }, overridden: true } : entry));
    inputRef.current?.focus();
  };
  const advance = () => {
    if (!finished) { setIndex(index + 1); setAnswer(''); inputRef.current?.focus(); return; }
    if (!saving) void onRate(rating);
  };

  const correct = current?.check.result === 'correct';
  const feedback = !current ? '' : step === 'reading'
    ? correct ? `${current.overridden ? 'Counted as correct.' : 'Correct!'} ${acceptedReadings(card.furigana).join(' / ')}`
      : `Not quite.${current.answer ? ` You typed ${current.answer}.` : ''} Accepted reading: ${acceptedReadings(card.furigana).join(' / ')}`
    : correct ? `${current.overridden ? 'Counted as correct.' : current.check.result === 'correct' && current.check.closeMatch
      ? 'Close enough, watch the spelling.' : 'Correct!'} ${card.meaning}`
      : `Not quite.${current.answer ? ` You typed “${current.answer}”.` : ''} Accepted: ${acceptedMeanings(card.meaning).join(' / ')}`;
  const nextLabel = !finished ? 'Next: meaning' : saving ? 'Saving…' : session.mode === 'cram' ? 'Continue'
    : `Continue · ${passed ? 'Good' : 'Again'} · ${intervals[rating]}`;

  return <View style={ui.panel}>
    <View style={{ alignItems: 'center', paddingVertical: 22 }}>
      <RubyText kanji={card.kanji} furigana={card.furigana} romaji={card.romaji} size="hero"
        showFurigana={results.length > 0} showRomaji={results.length > 0 && session.settings.showRomaji} />
    </View>
    <View style={{ borderRadius: 10, paddingVertical: 8, backgroundColor: step === 'reading' ? '#2a2f55' : '#e4eaff' }}>
      <Text style={{ textAlign: 'center', fontFamily: 'Outfit_600SemiBold', fontSize: 15,
        color: step === 'reading' ? '#e4eaff' : '#0b0c1a' }}>
        {step === 'reading' ? 'Reading' : 'Meaning'}{steps.length > 1 ? ` · ${index + 1} of ${steps.length}` : ''}
      </Text>
    </View>
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <TextInput ref={inputRef} accessibilityLabel={step === 'reading' ? 'Your reading in hiragana' : 'Your English meaning'}
        style={[ui.input, { textAlign: 'center', fontSize: 24 },
          current && (correct ? { borderColor: '#34C759', backgroundColor: '#12301f' } : { borderColor: '#FF3B30', backgroundColor: '#3a161b' })]}
        placeholder={step === 'reading' ? 'ひらがな (romaji works too)' : 'English meaning'} placeholderTextColor="#8f99bc"
        value={answer} onChangeText={(text) => {
          if (current) return; // Locked after checking; Enter moves on.
          setRetry(''); setAnswer(step === 'reading' ? toHiragana(text) : text);
        }}
        onSubmitEditing={() => current ? advance() : check()} submitBehavior="submit" returnKeyType={current ? 'next' : 'done'}
        autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" autoFocus />
    </Animated.View>
    {retry ? <Notice>{retry}</Notice> : null}
    {current && <Notice error={!correct}>{feedback}</Notice>}
    {current && !correct && current.answer ? <Action label="I made a typo, count it as correct" secondary onPress={markCorrect} /> : null}
    {!current && <>
      <Action label={step === 'reading' ? 'Check reading' : 'Check meaning'} disabled={!answer.trim()} onPress={check} />
      <Action label="I don’t know" secondary onPress={giveUp} />
    </>}
    {finished && <CardDetails card={card} />}
    {current && <Action label={nextLabel} disabled={finished && saving} onPress={advance} />}
  </View>;
}

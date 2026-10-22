import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Starfield from '../../components/Starfield';
import { Action, EmptyState, Notice, ui } from '../../components/StudyUI';
import { useFlashcardStore, getDeckCounts, calculateStreak } from '../../utils/flashcardStore';
import { buildStudyQueue, remainingNewAllowance, reviewStats } from '../../utils/studyQueue';
import { useNow } from '../../utils/useNow';

export default function HomeScreen() {
  const router = useRouter();
  const { decks, cards, reviewLogs, settings, pinnedDeckIds } = useFlashcardStore();
  const now = useNow();
  const counts = getDeckCounts(cards, undefined, now);
  const ready = buildStudyQueue(cards, reviewLogs, settings, 'all', 'due', settings.studyStyle, now).length;
  const stats = reviewStats(reviewLogs, now);
  const allowance = remainingNewAllowance(cards, reviewLogs, settings.dailyNewLimit, now);
  const sortedDecks = [...decks].sort((a, b) => Number(pinnedDeckIds.includes(b.id)) - Number(pinnedDeckIds.includes(a.id)));
  const addCards = () => decks.length ? router.push({ pathname: '/deck/add-card', params: { deckId: decks[0].id } }) : router.push('/create-deck');
  return <SafeAreaView style={ui.screen}><Starfield />
    <ScrollView contentContainerStyle={ui.content}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1 }}><Text style={[ui.title, { fontSize: 40 }]}>Kotonoha</Text><Text style={ui.body}>言の葉 · JAPANESE STUDY</Text></View>
        <Action label="Add cards" secondary onPress={addCards} />
      </View>
      {!cards.length ? <EmptyState title="Your next word starts here" message={decks.length
        ? 'Add your first Japanese word or import a vocabulary list from class. Include a kana reading to use the reading quiz.'
        : 'Create a deck for your class or a topic, then add words or import a vocabulary list.'}
        action={decks.length ? 'Add or import vocabulary' : 'Create your first deck'} onPress={addCards} /> :
        <View style={ui.panel}>
          <Text style={ui.heading}>Welcome back, {settings.userName || 'student'}.</Text>
          <Text style={ui.body}>{calculateStreak(reviewLogs)} day streak · {stats.todayCount} review attempts today</Text>
          <Text style={[ui.title, { fontSize: 44 }]}>{ready} ready to study</Text>
          <Text style={ui.body}>Using {settings.studyStyle === 'reading' ? 'Type the reading' : 'Flashcards'} · Up to {allowance} more new cards today</Text>
          <Action label={ready ? 'Start due reviews' : 'Choose a study session'} onPress={() => router.push('/study/all')} />
          <Action label="Practice all cards" secondary onPress={() => router.push({ pathname: '/study/all', params: { mode: 'cram' } })} />
          <Action label="Try the hiragana reading quiz" secondary onPress={() => router.push({ pathname: '/study/all', params: { style: 'reading', mode: 'due' } })} />
          {!ready && <Notice>Nothing is ready for your current study format and daily limit. You can practice now or return when your next review is due.</Notice>}
          <Text style={ui.body}>{counts.newCount} unintroduced · {counts.learningDueCount} learning due · {counts.reviewDueCount} review due</Text>
          <Text style={ui.body}>{counts.masteredCount} of {cards.length} cards have review intervals of at least 7 days</Text>
          <View accessibilityRole="progressbar" accessibilityLabel="Cards with intervals of at least seven days"
            accessibilityValue={{ min: 0, max: cards.length, now: counts.masteredCount }} style={{ height: 8, backgroundColor: '#303654', borderRadius: 4, overflow: 'hidden' }}>
            <View style={{ height: 8, backgroundColor: '#9cb6ff', width: `${counts.masteredCount / cards.length * 100}%` }} />
          </View>
        </View>}
      <View style={ui.panel}>
        <Text style={ui.heading}>Review results</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
          <View style={{ flexGrow: 1 }}><Text style={ui.body}>Last 7 calendar days</Text>
            <Text style={ui.title}>{stats.recentRate === null ? '—' : `${stats.recentRate}%`}</Text><Text style={ui.body}>{stats.recentCount} attempts</Text></View>
          <View style={{ flexGrow: 1 }}><Text style={ui.body}>Stored review history</Text>
            <Text style={ui.title}>{stats.historyRate === null ? '—' : `${stats.historyRate}%`}</Text><Text style={ui.body}>{stats.historyCount} attempts</Text></View>
        </View>
        <Text style={ui.body}>Percentage rated Good or Easy, including repeated attempts. Reading quizzes use Good for correct and Again for incorrect answers. Practice sessions are excluded.</Text>
        {!reviewLogs.length && <Text style={ui.body}>Complete a due review to start tracking your results.</Text>}
      </View>
      <View style={ui.panel}>
        <Text style={ui.heading}>Your decks</Text>
        <Action label="Create a deck" secondary onPress={() => router.push('/create-deck')} />
        {sortedDecks.map((deck) => {
          const due = buildStudyQueue(cards, reviewLogs, settings, deck.id, 'due', settings.studyStyle, now).length;
          return <View key={deck.id} style={{ gap: 6 }}>
            <Action label={`${pinnedDeckIds.includes(deck.id) ? 'Pinned · ' : ''}${deck.name} · ${due} ready`} secondary
              onPress={() => router.push({ pathname: '/deck/[id]', params: { id: deck.id } })} />
            <Text style={ui.body}>{deck.jpSubtitle} · {cards.filter((card) => card.deckId === deck.id).length} cards</Text>
          </View>;
        })}
        {decks.length > 1 && <Text style={ui.body}>Each deck’s ready count uses your remaining daily allowance. The allowance is shared across decks.</Text>}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

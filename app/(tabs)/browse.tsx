import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Alert } from '../../utils/alerts';
import { EmptyState } from '../../components/StudyUI';
import { useNow } from '../../utils/useNow';
import Starfield from '../../components/Starfield';
import RubyText from '../../components/RubyText';
import { useFlashcardStore } from '../../utils/flashcardStore';
import {
  Flashcard,
  formatIntervalLabel,
  isCardDue,
  isCardMastered,
} from '../../utils/sm2';

type FilterChip = 'all' | 'due' | 'new' | 'learning' | 'mastered';

const FILTERS: { key: FilterChip; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'due', label: 'Due' },
  { key: 'new', label: 'New' },
  { key: 'learning', label: 'Learning' },
  { key: 'mastered', label: 'Mastered' },
];

export default function BrowseCardsScreen() {
  const router = useRouter();
  const now = useNow();
  const { decks, cards, deleteCard, resetCardProgress } = useFlashcardStore();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');
  const [selectedCard, setSelectedCard] = useState<Flashcard | null>(null);

  const deckNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    decks.forEach((d) => {
      map[d.id] = d.name;
    });
    return map;
  }, [decks]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((card) => {
      if (activeFilter === 'due' && !isCardDue(card, now)) return false;
      if (activeFilter === 'new' && card.status !== 'new') return false;
      if (
        activeFilter === 'learning' &&
        card.status !== 'learning' &&
        card.status !== 'relearning'
      )
        return false;
      if (activeFilter === 'mastered' && !isCardMastered(card)) return false;

      if (!q) return true;
      return (
        card.kanji.toLowerCase().includes(q) ||
        card.furigana.toLowerCase().includes(q) ||
        (card.romaji && card.romaji.toLowerCase().includes(q)) ||
        card.meaning.toLowerCase().includes(q) ||
        card.partOfSpeech.toLowerCase().includes(q)
      );
    });
  }, [cards, query, activeFilter, now]);

  const handleDeleteCard = (card: Flashcard) => {
    Alert.alert(
      'Delete Flashcard',
      `Are you sure you want to delete "${card.kanji}" (${card.meaning})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try { await deleteCard(card.id); setSelectedCard(null); } catch {}
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Starfield />

      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Card Browser</Text>
        <TouchableOpacity accessibilityRole="button"
          onPress={() =>
            decks.length ? router.push({ pathname: '/deck/add-card', params: { deckId: decks[0].id } }) : router.push('/create-deck')
          }
        >
          <Text style={styles.addCardLink}>+ New Card</Text>
        </TouchableOpacity>
      </View>

      {/* SEARCH INPUT BAR */}
      <View style={styles.searchWrapper}>
        <Ionicons
          name="search-outline"
          size={18}
          color="rgba(255,255,255,0.4)"
          style={{ marginRight: 10 }}
        />
        <TextInput accessibilityLabel="Search cards"
          style={styles.searchInput}
          placeholder="Search kanji, kana, romaji, or English..."
          placeholderTextColor="rgba(255,255,255,0.38)"
          value={query}
          onChangeText={setQuery}
        />
        {query.length > 0 && (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} style={{ minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' }} onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color="rgba(255,255,255,0.4)" />
          </TouchableOpacity>
        )}
      </View>

      {/* FILTER CHIPS */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const isActive = activeFilter === f.key;
          return (
            <TouchableOpacity accessibilityRole="button"
              key={f.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setActiveFilter(f.key)}
            >
              <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredCards}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="albums-outline" size={44} color="rgba(255,255,255,0.2)" />
            <EmptyState title={cards.length ? 'No matching cards' : 'Start your vocabulary collection'}
              message={cards.length ? 'Try another search or clear the filters.' : 'Add words or import a class list. Include kana readings to enable the reading quiz.'}
              action={cards.length ? 'Clear search and filters' : decks.length ? 'Add or import cards' : 'Create a deck'}
              onPress={() => cards.length ? (setQuery(''), setActiveFilter('all')) : decks.length
                ? router.push({ pathname: '/deck/add-card', params: { deckId: decks[0].id } }) : router.push('/create-deck')} />
          </View>
        }
        renderItem={({ item }) => {
          const due = isCardDue(item);
          const statusColor =
            item.status === 'new'
              ? '#7c9ef8'
              : item.status === 'learning' || item.status === 'relearning'
              ? '#FF9F0A'
              : '#34C759';

          return (
            <TouchableOpacity accessibilityRole="button"
              style={styles.cardRow}
              activeOpacity={0.75}
              onPress={() => setSelectedCard(item)}
            >
              <View style={styles.kanjiBadge}>
                <Text style={styles.kanjiBadgeText} numberOfLines={1}>
                  {item.kanji.slice(0, 2)}
                </Text>
              </View>

              <View style={styles.cardDetails}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.cardKanjiTitle} numberOfLines={1}>
                    {item.kanji}
                  </Text>
                  {item.furigana && item.furigana !== item.kanji && (
                    <Text style={styles.cardFuriganaInline} numberOfLines={1}>
                      【{item.furigana}】
                    </Text>
                  )}
                </View>
                <Text style={styles.cardMeaningText} numberOfLines={1}>
                  {item.meaning}
                </Text>
                <Text style={styles.cardDeckSub} numberOfLines={1}>
                  {deckNameMap[item.deckId] || 'Deck'} • {item.partOfSpeech}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <View
                  style={[
                    styles.statusPill,
                    {
                      borderColor: `${statusColor}44`,
                      backgroundColor: `${statusColor}18`,
                    },
                  ]}
                >
                  <Text style={[styles.statusPillText, { color: statusColor }]}>
                    {item.status === 'new'
                      ? 'NEW'
                      : due
                      ? 'DUE'
                      : formatIntervalLabel(item.interval)}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* CARD INSPECTION MODAL (Matches Xpenzes Settle/Detail Modal) */}
      <Modal
        visible={!!selectedCard}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedCard(null)}
      >
        <TouchableOpacity accessibilityRole="button"
          accessible={false} style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedCard(null)}
        >
          <TouchableWithoutFeedback>
            <View style={styles.detailModalCard}>
              {selectedCard && (
                <>
                  <View style={styles.modalTopRow}>
                    <View style={styles.posChip}>
                      <Text style={styles.posChipText}>{selectedCard.partOfSpeech}</Text>
                    </View>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close card details" hitSlop={12} style={{ minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' }} onPress={() => setSelectedCard(null)}>
                      <Ionicons
                        name="close-circle"
                        size={26}
                        color="rgba(255,255,255,0.4)"
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={{ alignItems: 'center', marginVertical: 14 }}>
                    <RubyText
                      kanji={selectedCard.kanji}
                      furigana={selectedCard.furigana}
                      romaji={selectedCard.romaji}
                      showFurigana
                      showRomaji
                      size="large"
                    />
                  </View>

                  <View style={styles.meaningHighlightBox}>
                    <Text style={styles.meaningLabel}>English Meaning</Text>
                    <Text style={styles.meaningMainText}>{selectedCard.meaning}</Text>
                  </View>

                  {Boolean(selectedCard.pitchAccent) && (
                    <Text style={styles.pitchNoteText}>{selectedCard.pitchAccent}</Text>
                  )}

                  {Boolean(selectedCard.exampleJa) && (
                    <View style={styles.exampleBox}>
                      <Text style={styles.exampleLabel}>Example Sentence</Text>
                      <Text style={styles.exampleJaText}>{selectedCard.exampleJa}</Text>
                      {Boolean(selectedCard.exampleReading) && (
                        <Text style={styles.exampleReadingText}>
                          {selectedCard.exampleReading}
                        </Text>
                      )}
                      {Boolean(selectedCard.exampleEn) && (
                        <Text style={styles.exampleEnText}>{selectedCard.exampleEn}</Text>
                      )}
                    </View>
                  )}

                  <View style={styles.srsMetricsRow}>
                    <Text style={styles.srsMetricItem}>
                      Ease: {Math.round((selectedCard.easeFactor || 2.5) * 100)}%
                    </Text>
                    <Text style={styles.srsMetricItem}>
                      Interval:{' '}
                      {selectedCard.status === 'new'
                        ? 'New'
                        : formatIntervalLabel(selectedCard.interval)}
                    </Text>
                    <Text style={styles.srsMetricItem}>
                      Reps: {selectedCard.repetition}
                    </Text>
                  </View>

                  <View style={styles.modalActionsRow}>
                    <TouchableOpacity accessibilityRole="button"
                      style={styles.resetBtn}
                      onPress={async () => {
                        try { await resetCardProgress(selectedCard.id); } catch { return; }
                        setSelectedCard(null);
                      }}
                    >
                      <Ionicons name="refresh-outline" size={16} color="#7c9ef8" />
                      <Text style={styles.resetBtnText}>Reset SRS</Text>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      style={styles.deleteBtn}
                      onPress={() => handleDeleteCard(selectedCard)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#FF3B30" />
                      <Text style={styles.deleteBtnText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0c1a' },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 10,
  },
  headerTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 36,
    color: '#ffffff',
  },
  addCardLink: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#7c9ef8',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#12132a',
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Outfit_400Regular',
    fontSize: 15,
    color: '#ffffff',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterChipActive: {
    backgroundColor: 'rgba(124,158,248,0.15)',
    borderColor: '#7c9ef8',
  },
  filterChipText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
  filterChipTextActive: {
    color: '#7c9ef8',
    fontFamily: 'Outfit_600SemiBold',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#12132a',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  kanjiBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(124,158,248,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  kanjiBadgeText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: '#7c9ef8',
  },
  cardDetails: {
    flex: 1,
    paddingRight: 8,
  },
  cardKanjiTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 17,
    color: '#ffffff',
  },
  cardFuriganaInline: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: '#7c9ef8',
  },
  cardMeaningText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  cardDeckSub: {
    fontFamily: 'Outfit_300Light',
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusPillText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 15,
    color: 'rgba(255,255,255,0.38)',
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11,12,26,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailModalCard: {
    width: '88%',
    backgroundColor: '#12132a',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  modalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  posChip: {
    backgroundColor: 'rgba(124,158,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.25)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  posChipText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#7c9ef8',
  },
  meaningHighlightBox: {
    backgroundColor: 'rgba(124,158,248,0.06)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.15)',
    alignItems: 'center',
    marginBottom: 12,
  },
  meaningLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  meaningMainText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 20,
    color: '#ffffff',
    marginTop: 4,
    textAlign: 'center',
  },
  pitchNoteText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    marginBottom: 12,
  },
  exampleBox: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  exampleLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: 'rgba(255,255,255,0.38)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  exampleJaText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 15,
    color: '#ffffff',
  },
  exampleReadingText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 12,
    color: '#7c9ef8',
    marginTop: 2,
  },
  exampleEnText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 4,
  },
  srsMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  srsMetricItem: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  resetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(124,158,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.25)',
    gap: 6,
  },
  resetBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
    color: '#7c9ef8',
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,59,48,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.25)',
    gap: 6,
  },
  deleteBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
    color: '#FF3B30',
  },
});

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Alert } from '../../utils/alerts';
import { Action } from '../../components/StudyUI';
import { buildStudyQueue } from '../../utils/studyQueue';
import { useNow } from '../../utils/useNow';
import Starfield from '../../components/Starfield';
import RubyText from '../../components/RubyText';
import { useFlashcardStore, getDeckCounts } from '../../utils/flashcardStore';
import {
  Flashcard,
  formatIntervalLabel,
  isCardDue,
} from '../../utils/sm2';

export default function DeckDetailsScreen() {
  const router = useRouter();
  const now = useNow();
  const { id: rawDeckId, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const deckId = Array.isArray(rawDeckId) ? rawDeckId[0] : rawDeckId;

  const {
    decks,
    cards,
    settings,
    reviewLogs,
    updateDeck,
    deleteDeck,
    resetDeckProgress,
    deleteCard,
    resetCardProgress,
  } = useFlashcardStore();

  const deck = useMemo(
    () => decks.find((d) => d.id === deckId),
    [decks, deckId]
  );

  const deckCards = useMemo(
    () => cards.filter((c) => c.deckId === deckId),
    [cards, deckId]
  );

  const counts = useMemo(
    () => getDeckCounts(cards, deckId, now),
    [cards, deckId, now]
  );

  const ready = buildStudyQueue(cards, reviewLogs, settings, deckId, 'due', settings.studyStyle, now).length;

  // --- MODALS STATE ---
  const [selectedCard, setSelectedCard] = useState<Flashcard | null>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editName, setEditName] = useState(deck?.name || name || '');
  const [editJpSubtitle, setEditJpSubtitle] = useState(deck?.jpSubtitle || '');
  const [editDescription, setEditDescription] = useState(deck?.description || '');

  const openEditDeckModal = () => {
    setEditName(deck?.name || '');
    setEditJpSubtitle(deck?.jpSubtitle || '');
    setEditDescription(deck?.description || '');
    setIsEditModalVisible(true);
  };

  const handleSaveDeck = async () => {
    if (!editName.trim() || !deckId) {
      Alert.alert('Error', 'Deck name cannot be empty.');
      return;
    }
    try {
    await updateDeck(deckId, {
      name: editName.trim(),
      jpSubtitle: editJpSubtitle.trim(),
      description: editDescription.trim(),
    });
    setIsEditModalVisible(false);
    } catch {}
  };

  const handleDeleteDeck = () => {
    if (!deckId) return;
    Alert.alert(
      'Delete Deck',
      'Are you sure you want to permanently delete this deck and all its flashcards? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try { await deleteDeck(deckId); } catch { return; }
            setIsEditModalVisible(false);
            router.replace('/(tabs)/decks');
          },
        },
      ]
    );
  };

  const handleResetDeckSrs = () => {
    if (!deckId) return;
    Alert.alert(
      'Reset Deck Progress',
      'Reset all cards in this deck back to "New" status?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Progress',
          style: 'destructive',
          onPress: async () => {
            try { await resetDeckProgress(deckId); } catch { return; }
            setIsEditModalVisible(false);
          },
        },
      ]
    );
  };

  const handleDeleteCard = (card: Flashcard) => {
    Alert.alert(
      'Delete Flashcard',
      `Are you sure you want to delete "${card.kanji}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try { await deleteCard(card.id); } catch { return; }
            setSelectedCard(null);
          },
        },
      ]
    );
  };

  const renderHeader = () => (
    <>
      {deck?.description ? (
        <View style={styles.descriptionContainer}>
          <Text style={styles.jpSubtitleBanner}>{deck.jpSubtitle}</Text>
          <Text style={styles.descriptionText}>{deck.description}</Text>
        </View>
      ) : null}

      {/* --- ACTIVE SRS MATRIX CARD (Mirrors Xpenzes Active Group Matrix) --- */}
      <View style={styles.balancesContainer}>
        <View style={styles.matrixHeaderRow}>
          <Text style={styles.sectionTitle}>Spaced Repetition Matrix</Text>
          <Text style={styles.totalCardsLabel}>{counts.totalCards} Total Cards</Text>
        </View>

        <View style={styles.matrixStatsGrid}>
          <View style={styles.matrixStatBox}>
            <Text style={[styles.matrixStatNumber, { color: '#7c9ef8' }]}>
              {counts.newCount}
            </Text>
            <Text style={styles.matrixStatCaption}>New</Text>
          </View>
          <View style={styles.matrixStatBox}>
            <Text style={[styles.matrixStatNumber, { color: '#FF9F0A' }]}>
              {counts.learningDueCount}
            </Text>
            <Text style={styles.matrixStatCaption}>Learning</Text>
          </View>
          <View style={styles.matrixStatBox}>
            <Text style={[styles.matrixStatNumber, { color: '#FF3B30' }]}>
              {counts.reviewDueCount}
            </Text>
            <Text style={styles.matrixStatCaption}>Due</Text>
          </View>
          <View style={styles.matrixStatBox}>
            <Text style={[styles.matrixStatNumber, { color: '#34C759' }]}>
              {counts.masteredCount}
            </Text>
            <Text style={styles.matrixStatCaption}>Mature</Text>
          </View>
        </View>

        <View style={styles.studyActionsRow}>
          <TouchableOpacity accessibilityRole="button"
            style={[
              styles.studyPrimaryBtn,
              deckCards.length === 0 && { opacity: 0.45 },
            ]}
            disabled={deckCards.length === 0}
            onPress={() =>
              router.push({
                pathname: `/study/${deckId}`,
                params: { mode: 'due' },
              })
            }
          >
            <Ionicons name="flash" size={18} color="#0b0c1a" />
            <Text style={styles.studyPrimaryBtnText}>
              {ready > 0
                ? `Study Due (${ready})`
                : 'Choose Study Mode'}
            </Text>
          </TouchableOpacity>

          {ready > 0 && deckCards.length > 0 && (
            <TouchableOpacity accessibilityRole="button"
              style={styles.cramSecondaryBtn}
              onPress={() =>
                router.push({
                  pathname: `/study/${deckId}`,
                  params: { mode: 'cram' },
                })
              }
            >
              <Ionicons name="infinite" size={18} color="#7c9ef8" />
              <Text style={styles.cramSecondaryBtnText}>Cram All</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text
        style={[
          styles.sectionTitle,
          { marginLeft: 20, marginTop: 24, marginBottom: 10 },
        ]}
      >
        Vocabulary & Kanji Cards
      </Text>
    </>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Starfield />
      <Stack.Screen
        options={{
          title: deck?.name || name || 'Deck',
          headerStyle: { backgroundColor: '#0b0c1a' },
          headerTintColor: '#ffffff',
          headerTitleStyle: {
            fontFamily: 'CormorantGaramond_600SemiBold',
            fontSize: 24,
          },
          headerRight: () => (
            <TouchableOpacity accessibilityRole="button" onPress={openEditDeckModal}>
              <Text style={styles.headerEditText}>Edit</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <View
        style={[
          styles.ledgerSection,
          {
            marginTop: 0,
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            borderWidth: 0,
          },
        ]}
      >
        <FlatList
          data={deckCards}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <View style={styles.emptyLedger}>
              <Ionicons
                name="language-outline"
                size={48}
                color="rgba(255,255,255,0.2)"
              />
              <Text style={styles.emptyLedgerText}>No flashcards yet.</Text>
              <Action label="Add or import vocabulary" onPress={() => router.push({ pathname: '/deck/add-card', params: { deckId } })} />
              <Text style={styles.emptyLedgerSubtext}>
                Add a Japanese card or bulk import your class list!
              </Text>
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
                style={styles.expenseCard}
                onPress={() => setSelectedCard(item)}
                activeOpacity={0.75}
              >
                <View style={styles.expenseIcon}>
                  <Text style={styles.kanjiAvatarText}>
                    {item.kanji.slice(0, 2)}
                  </Text>
                </View>
                <View style={styles.expenseDetails}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.expenseTitle} numberOfLines={1}>
                      {item.kanji}
                    </Text>
                    {item.furigana && item.furigana !== item.kanji && (
                      <Text style={styles.furiganaInline} numberOfLines={1}>
                        ({item.furigana})
                      </Text>
                    )}
                  </View>
                  <Text style={styles.expenseSubtext} numberOfLines={1}>
                    {item.meaning} • {item.partOfSpeech}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.expenseAmount, { color: statusColor }]}>
                    {item.status === 'new'
                      ? 'NEW'
                      : due
                      ? 'DUE'
                      : formatIntervalLabel(item.interval)}
                  </Text>
                  <Text style={styles.easeSubLabel}>
                    Ease {Math.round((item.easeFactor || 2.5) * 100)}%
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <TouchableOpacity accessibilityRole="button"
        style={styles.addExpenseButton}
        onPress={() =>
          router.push({ pathname: '/deck/add-card', params: { deckId } })
        }
      >
        <Ionicons name="add" size={24} color="#0b0c1a" />
        <Text style={styles.addExpenseButtonText}>Add Flashcard</Text>
      </TouchableOpacity>

      {/* --- CARD DETAIL & DELETION MODAL (Mirrors Xpenzes Expense Detail Modal) --- */}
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
            <View style={styles.settleCard}>
              {selectedCard && (
                <>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 12,
                    }}
                  >
                    <View style={styles.posBadge}>
                      <Text style={styles.posBadgeText}>
                        {selectedCard.partOfSpeech}
                      </Text>
                    </View>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close card details" hitSlop={12} style={{ minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' }} onPress={() => setSelectedCard(null)}>
                      <Ionicons
                        name="close-circle"
                        size={26}
                        color="rgba(255,255,255,0.4)"
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={{ alignItems: 'center', marginVertical: 10 }}>
                    <RubyText
                      kanji={selectedCard.kanji}
                      furigana={selectedCard.furigana}
                      romaji={selectedCard.romaji}
                      showFurigana
                      showRomaji
                      size="large"
                    />
                  </View>

                  <View style={styles.settleFormulaWrapper}>
                    <Text
                      style={{
                        fontFamily: 'Outfit_400Regular',
                        fontSize: 11,
                        color: 'rgba(255,255,255,0.45)',
                        textTransform: 'uppercase',
                        letterSpacing: 1,
                      }}
                    >
                      English Meaning
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'Outfit_600SemiBold',
                        fontSize: 22,
                        color: '#7c9ef8',
                        marginTop: 4,
                        textAlign: 'center',
                      }}
                    >
                      {selectedCard.meaning}
                    </Text>
                  </View>

                  {Boolean(selectedCard.pitchAccent) && (
                    <Text style={styles.pitchText}>{selectedCard.pitchAccent}</Text>
                  )}

                  {Boolean(selectedCard.exampleJa) && (
                    <View style={styles.exampleBox}>
                      <Text style={styles.exampleHeaderLabel}>Example Sentence</Text>
                      <Text style={styles.exampleJaText}>
                        {selectedCard.exampleJa}
                      </Text>
                      {Boolean(selectedCard.exampleReading) && (
                        <Text style={styles.exampleReadingText}>
                          {selectedCard.exampleReading}
                        </Text>
                      )}
                      {Boolean(selectedCard.exampleEn) && (
                        <Text style={styles.exampleEnText}>
                          {selectedCard.exampleEn}
                        </Text>
                      )}
                    </View>
                  )}

                  <View style={styles.settleButtons}>
                    <TouchableOpacity accessibilityRole="button"
                      style={styles.settleCancelBtn}
                      onPress={async () => {
                        try { await resetCardProgress(selectedCard.id); } catch { return; }
                        setSelectedCard(null);
                      }}
                    >
                      <Text style={styles.settleCancelText}>Reset SRS</Text>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      style={[
                        styles.deleteButton,
                        { flex: 1, marginTop: 0, paddingVertical: 14 },
                      ]}
                      onPress={() => handleDeleteCard(selectedCard)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                      <Text style={styles.deleteButtonText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* --- EDIT DECK SHEET MODAL (Mirrors Xpenzes Edit Group Sheet) --- */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity accessibilityRole="button" onPress={() => setIsEditModalVisible(false)}>
                <Text style={{ fontSize: 16, color: '#888' }}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Edit Deck</Text>
              <TouchableOpacity accessibilityRole="button" onPress={handleSaveDeck}>
                <Text style={styles.headerEditText}>Save</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 20 }}
            >
              <Text style={styles.label}>Deck Name</Text>
              <TextInput
                style={styles.input}
                value={editName}
                onChangeText={setEditName}
              />

              <Text style={styles.label}>Japanese Subtitle</Text>
              <TextInput
                style={styles.input}
                value={editJpSubtitle}
                onChangeText={setEditJpSubtitle}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                value={editDescription}
                onChangeText={setEditDescription}
                multiline
              />

              <TouchableOpacity accessibilityRole="button"
                style={styles.resetDeckButton}
                onPress={handleResetDeckSrs}
              >
                <Ionicons name="refresh-outline" size={20} color="#7c9ef8" />
                <Text style={styles.resetDeckButtonText}>
                  Reset All Cards to New
                </Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button"
                style={[styles.deleteButton, { marginTop: 14 }]}
                onPress={handleDeleteDeck}
              >
                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                <Text style={styles.deleteButtonText}>Delete Deck</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0c1a' },
  headerEditText: {
    fontFamily: 'Outfit_500Medium',
    color: '#7c9ef8',
    fontSize: 16,
  },
  descriptionContainer: {
    backgroundColor: '#12132a',
    padding: 16,
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  jpSubtitleBanner: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#7c9ef8',
    marginBottom: 4,
    letterSpacing: 1,
  },
  descriptionText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 20,
  },
  sectionTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.38)',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  balancesContainer: {
    backgroundColor: '#12132a',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    marginHorizontal: 20,
    marginTop: 14,
  },
  matrixHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  totalCardsLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
  matrixStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    marginBottom: 16,
  },
  matrixStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  matrixStatNumber: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 20,
  },
  matrixStatCaption: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: 'rgba(255,255,255,0.45)',
    marginTop: 2,
  },
  studyActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  studyPrimaryBtn: {
    flex: 1,
    backgroundColor: '#7c9ef8',
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  studyPrimaryBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: '#0b0c1a',
  },
  cramSecondaryBtn: {
    backgroundColor: 'rgba(124,158,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.3)',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  cramSecondaryBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
    color: '#7c9ef8',
  },
  ledgerSection: {
    flex: 1,
    backgroundColor: '#12132a',
    marginTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 0,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  emptyLedger: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyLedgerText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 18,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 10,
  },
  emptyLedgerSubtext: {
    fontFamily: 'Outfit_300Light',
    fontSize: 14,
    color: 'rgba(255,255,255,0.38)',
    marginTop: 5,
  },
  addExpenseButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    backgroundColor: '#7c9ef8',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 30,
    shadowColor: '#7c9ef8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  addExpenseButtonText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#0b0c1a',
    fontSize: 16,
    marginLeft: 8,
  },
  expenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 15,
    borderRadius: 16,
    marginBottom: 10,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  expenseIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(124,158,248,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  kanjiAvatarText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: '#7c9ef8',
  },
  expenseDetails: { flex: 1, paddingRight: 10 },
  expenseTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
    color: '#ffffff',
  },
  furiganaInline: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#7c9ef8',
  },
  expenseSubtext: {
    fontFamily: 'Outfit_300Light',
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 2,
  },
  expenseAmount: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
  },
  easeSubLabel: {
    fontFamily: 'Outfit_300Light',
    fontSize: 10,
    color: 'rgba(255,255,255,0.35)',
    marginTop: 2,
  },
  modalContainer: { flex: 1, backgroundColor: '#0b0c1a' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#12132a',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  modalTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 18,
    color: '#ffffff',
  },
  label: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    fontFamily: 'Outfit_400Regular',
    backgroundColor: 'rgba(255,255,255,0.05)',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  resetDeckButton: {
    backgroundColor: 'rgba(124,158,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
    marginTop: 32,
  },
  resetDeckButtonText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#7c9ef8',
    fontSize: 15,
    marginLeft: 8,
  },
  deleteButton: {
    backgroundColor: 'rgba(255,59,48,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
    marginTop: 40,
  },
  deleteButtonText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#FF3B30',
    fontSize: 16,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11,12,26,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settleCard: {
    width: '88%',
    backgroundColor: '#12132a',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  posBadge: {
    backgroundColor: 'rgba(124,158,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.25)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  posBadgeText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#7c9ef8',
  },
  settleFormulaWrapper: {
    backgroundColor: 'rgba(124,158,248,0.05)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.12)',
    marginBottom: 14,
    alignItems: 'center',
  },
  pitchText: {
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
    marginBottom: 18,
  },
  exampleHeaderLabel: {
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
  settleButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  settleCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  settleCancelText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 15,
    color: '#ffffff',
  },
});

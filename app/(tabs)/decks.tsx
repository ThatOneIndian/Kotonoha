import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Starfield from '../../components/Starfield';
import { useFlashcardStore, getDeckCounts } from '../../utils/flashcardStore';
import { EmptyState } from '../../components/StudyUI';
import { buildStudyQueue } from '../../utils/studyQueue';
import { useNow } from '../../utils/useNow';
import { Deck } from '../../utils/seedData';

export default function DecksScreen() {
  const router = useRouter();
  const now = useNow();
  const { width, fontScale } = useWindowDimensions();
  const columns = width < 380 || fontScale > 1.3 ? 1 : 2;
  const { decks, cards, settings, reviewLogs, pinnedDeckIds, togglePinDeck } = useFlashcardStore();

  const sortedDecks = useMemo(() => {
    return [...decks].sort((a, b) => {
      const aPinned = pinnedDeckIds.includes(a.id);
      const bPinned = pinnedDeckIds.includes(b.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return 0;
    });
  }, [decks, pinnedDeckIds]);

  const renderDeckCard = ({ item }: { item: Deck }) => {
    const isPinned = pinnedDeckIds.includes(item.id);
    const counts = getDeckCounts(cards, item.id, now);
    const ready = buildStudyQueue(cards, reviewLogs, settings, item.id, 'due', settings.studyStyle, now).length;

    return (
      <View style={[styles.cardContainer, { maxWidth: columns === 1 ? '100%' : '48.5%' }, isPinned && styles.cardContainerPinned]}>
        <TouchableOpacity accessibilityRole="button"
          style={styles.cardMainArea}
          activeOpacity={0.8}
          onPress={() =>
            router.push({
              pathname: `/deck/${item.id}`,
              params: { name: item.name },
            })
          }
        >
          <View style={styles.categoryTag}>
            <Text style={styles.categoryTagText}>{item.category}</Text>
          </View>

          <Text style={styles.deckName} numberOfLines={2} ellipsizeMode="tail">
            {item.name}
          </Text>
          <Text style={styles.jpSubtitle} numberOfLines={1}>
            {item.jpSubtitle}
          </Text>

          <View style={styles.metricsFooter}>
            <Text style={styles.cardSubText}>
              Ready:{' '}
              <Text
                style={{
                  color: ready > 0 ? '#FF3B30' : '#34C759',
                  fontFamily: 'Outfit_600SemiBold',
                }}
              >
                {ready}
              </Text>
            </Text>
            <Text style={styles.cardSubText}>Total: {counts.totalCards}</Text>
          </View>
        </TouchableOpacity>

        {/* PIN ACTION BUTTON (Exact Xpenzes Groups Pin Pattern) */}
        <TouchableOpacity accessibilityRole="button"
          style={styles.pinIconWrapper}
          accessibilityLabel={`${isPinned ? 'Unpin' : 'Pin'} ${item.name}`}
          accessibilityState={{ selected: isPinned }}
          onPress={() => void togglePinDeck(item.id).catch(() => {})}
        >
          <Ionicons
            name={isPinned ? 'pin' : 'pin-outline'}
            size={16}
            color={isPinned ? '#7c9ef8' : 'rgba(255,255,255,0.18)'}
          />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.SafeAreaView}>
      <Starfield />
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Decks</Text>
          <TouchableOpacity accessibilityRole="button"
            onPress={() =>
              decks.length ? router.push({ pathname: '/deck/add-card', params: { deckId: decks[0].id } }) : router.push('/create-deck')
            }
          >
            <Text style={styles.addCardHeaderAction}>+ Add Card</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.FlatList}>
          <FlatList
            data={sortedDecks}
            renderItem={renderDeckCard}
            keyExtractor={(item) => item.id}
            numColumns={columns}
            key={columns}
            showsVerticalScrollIndicator={false}
            columnWrapperStyle={
              columns > 1 && sortedDecks.length > 0 ? { justifyContent: 'space-between' } : undefined
            }
            contentContainerStyle={
              sortedDecks.length === 0
                ? { flexGrow: 1, justifyContent: 'center' }
                : { paddingBottom: 100 }
            }
            ListEmptyComponent={
              <EmptyState title="Create your first deck" message="Organize vocabulary by class, chapter, or topic. You can import a class list after creating a deck."
                action="Create a deck" onPress={() => router.push('/create-deck')} />
            }
          />
        </View>

        <TouchableOpacity accessibilityRole="button"
          style={styles.fab}
          onPress={() => router.push('/create-deck')}
        >
          <Text style={styles.fabText}>+ New Deck</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  SafeAreaView: {
    backgroundColor: '#0b0c1a',
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  headerContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  headerTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 36,
    color: '#ffffff',
  },
  addCardHeaderAction: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#7c9ef8',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  FlatList: {
    flex: 1,
  },
  cardContainer: {
    marginVertical: 8,
    flex: 1,
    maxWidth: '48.5%',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    backgroundColor: '#12132a',
    minHeight: 210,
    position: 'relative',
    overflow: 'hidden',
  },
  cardContainerPinned: {
    borderColor: 'rgba(124,158,248,0.35)',
    backgroundColor: '#161836',
  },
  cardMainArea: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  categoryTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124,158,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.25)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryTagText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: '#7c9ef8',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  deckName: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 17,
    color: '#ffffff',
    paddingRight: 36,
    marginTop: 6,
  },
  jpSubtitle: {
    fontFamily: 'Outfit_300Light',
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  metricsFooter: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardSubText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
  },
  pinIconWrapper: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Outfit_300Light',
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: 'rgba(255,255,255,0.38)',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#7c9ef8',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  fabText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#0b0c1a',
    fontSize: 15,
  },
});

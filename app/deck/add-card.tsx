import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Starfield from '../../components/Starfield';
import RubyText from '../../components/RubyText';
import VocabImporter from '../../components/VocabImporter';
import { EmptyState, Notice, ui } from '../../components/StudyUI';
import { useFlashcardStore } from '../../utils/flashcardStore';

const POS_OPTIONS = [
  'Noun',
  'Ichidan Verb (る)',
  'Godan Verb (う)',
  'Irregular Verb',
  'i-Adjective',
  'na-Adjective',
  'Kanji Compound',
  'Phrase',
];

export default function AddCardScreen() {
  const router = useRouter();
  const { deckId: rawDeckId } = useLocalSearchParams<{ deckId?: string }>();
  const { decks, addCard } = useFlashcardStore();

  const initialDeckId = Array.isArray(rawDeckId)
    ? rawDeckId[0]
    : rawDeckId || decks[0]?.id || '';

  const [selectedDeckId, setSelectedDeckId] = useState<string>(initialDeckId);
  const [kanji, setKanji] = useState('');
  const [furigana, setFurigana] = useState('');
  const [romaji, setRomaji] = useState('');
  const [meaning, setMeaning] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('Noun');
  const [pitchAccent, setPitchAccent] = useState('');
  const [includeExample, setIncludeExample] = useState(false);
  const [exampleJa, setExampleJa] = useState('');
  const [exampleReading, setExampleReading] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);

  // --- BULK IMPORT MODAL STATE ---
  const [isBulkModalVisible, setIsBulkModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const saveLock = useRef(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);

  // 1. Load Draft on Mount (Mirrors Xpenzes @expense_draft pattern)
  useEffect(() => {
    const loadDraft = async () => {
      try {
        const draftStr = await AsyncStorage.getItem(`@card_draft_${selectedDeckId}`);
        if (draftStr) {
          const draft = JSON.parse(draftStr);
          if (draft.kanji) setKanji(draft.kanji);
          if (draft.furigana) setFurigana(draft.furigana);
          if (draft.romaji) setRomaji(draft.romaji);
          if (draft.meaning) setMeaning(draft.meaning);
          if (draft.partOfSpeech) setPartOfSpeech(draft.partOfSpeech);
          if (draft.pitchAccent) setPitchAccent(draft.pitchAccent);
          if (draft.exampleJa) {
            setIncludeExample(true);
            setExampleJa(draft.exampleJa);
          }
          if (draft.exampleReading) setExampleReading(draft.exampleReading);
          if (draft.exampleEn) setExampleEn(draft.exampleEn);
        }
      } catch (e) {
        // Ignore draft read errors
      } finally {
        setIsDraftLoaded(true);
      }
    };
    loadDraft();
  }, [selectedDeckId]);

  // 2. Auto-Save Draft
  useEffect(() => {
    if (!isDraftLoaded) return;
    const saveDraft = async () => {
      try {
        const draft = {
          kanji,
          furigana,
          romaji,
          meaning,
          partOfSpeech,
          pitchAccent,
          exampleJa,
          exampleReading,
          exampleEn,
        };
        await AsyncStorage.setItem(
          `@card_draft_${selectedDeckId}`,
          JSON.stringify(draft)
        );
      } catch (e) {
        // Ignore silent save errors
      }
    };
    saveDraft();
  }, [
    kanji,
    furigana,
    romaji,
    meaning,
    partOfSpeech,
    pitchAccent,
    exampleJa,
    exampleReading,
    exampleEn,
    isDraftLoaded,
    selectedDeckId,
  ]);

  const handleSaveCard = async () => {
    if (saveLock.current) return;
    setSaveError('');
    if (!decks.some((deck) => deck.id === selectedDeckId)) {
      setSaveError('Create or select a deck first.'); return;
    }
    if (!kanji.trim() || !meaning.trim()) {
      setSaveError('Enter the Japanese word and its English meaning.');
      return;
    }

    saveLock.current = true; setSaving(true);
    try {
    await addCard({
      deckId: selectedDeckId,
      kanji: kanji.trim(),
      furigana: furigana.trim(),
      romaji: romaji.trim(),
      meaning: meaning.trim(),
      partOfSpeech,
      pitchAccent: pitchAccent.trim(),
      exampleJa: includeExample ? exampleJa.trim() : '',
      exampleReading: includeExample ? exampleReading.trim() : '',
      exampleEn: includeExample ? exampleEn.trim() : '',
    });

    await AsyncStorage.removeItem(`@card_draft_${selectedDeckId}`).catch(() => {});
    router.back();
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'Could not save card.'); }
    finally { saveLock.current = false; setSaving(false); }
  };


  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.container}>
        <Starfield />
        <Stack.Screen
          options={{
            title: 'Add Flashcard',
            headerStyle: { backgroundColor: '#0b0c1a' },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontFamily: 'CormorantGaramond_600SemiBold',
              fontSize: 24,
            },
          }}
        />

        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formCard}>
            {/* --- BULK IMPORT CLASS VOCAB BANNER (Mirrors Xpenzes Scan Receipt Banner) --- */}
            <TouchableOpacity
              style={[
                styles.scanReceiptBanner,
                bulkNotice && styles.scanReceiptBannerActive,
              ]}
              onPress={() => setIsBulkModalVisible(true)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.scanReceiptIconCircle,
                  bulkNotice && styles.scanReceiptIconCircleActive,
                ]}
              >
                <Ionicons
                  name={bulkNotice ? 'checkmark-done' : 'document-text'}
                  size={20}
                  color="#0b0c1a"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.scanReceiptTitle}>
                  {bulkNotice
                    ? 'Class List Imported'
                    : 'Bulk Import Class Vocab List'}
                </Text>
                <Text style={styles.scanReceiptSub} numberOfLines={1}>
                  {bulkNotice ||
                    'Paste multiple Japanese words (CSV / TSV / Pipe) at once'}
                </Text>
              </View>
              <View style={styles.scanReceiptAction}>
                <Text style={styles.scanReceiptActionText}>Paste</Text>
                <Ionicons name="chevron-forward" size={16} color="#7c9ef8" />
              </View>
            </TouchableOpacity>

            {!decks.length && <EmptyState title="Create a deck first" message="Your cards need a deck. Create one, then come back to add or import vocabulary."
              action="Create a deck" onPress={() => router.push('/create-deck')} />}
            {/* --- TARGET DECK SELECTOR --- */}
            <Text style={styles.label}>Target Deck</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.memberScroll}
              contentContainerStyle={{ paddingRight: 10 }}
            >
              {decks.map((deck) => {
                const isSelected = selectedDeckId === deck.id;
                return (
                  <TouchableOpacity
                    key={deck.id}
                    style={[
                      styles.memberTab,
                      isSelected && styles.memberTabSelected,
                    ]}
                    onPress={() => setSelectedDeckId(deck.id)}
                  >
                    <Text
                      style={[
                        styles.memberTabText,
                        isSelected && styles.memberTabTextSelected,
                      ]}
                    >
                      {isSelected ? '✓ ' : ''}
                      {deck.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* --- KANJI / FRONT PROMPT --- */}
            <Text style={styles.label}>Japanese Word / Kanji (Front)</Text>
            <View style={styles.amountContainer}>
              <Text style={styles.currencySymbol}>日</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="食べる, 図書館..."
                placeholderTextColor="rgba(255,255,255,0.38)"
                value={kanji}
                onChangeText={setKanji}
              />
            </View>

            {/* --- FURIGANA & ROMAJI --- */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Furigana (Kana)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="たべる"
                  placeholderTextColor="rgba(255,255,255,0.38)"
                  value={furigana}
                  onChangeText={setFurigana}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Romaji (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="taberu"
                  placeholderTextColor="rgba(255,255,255,0.38)"
                  value={romaji}
                  onChangeText={setRomaji}
                  autoCapitalize="none"
                />
              </View>
            </View>

            <Text style={ui.body}>Use the full kana reading for the reading quiz. Separate accepted alternatives with /, for example なま / せい. Leave blank for flashcards only.</Text>
            {/* --- ENGLISH MEANING --- */}
            <Text style={styles.label}>English Meaning (Back)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., To eat"
              placeholderTextColor="rgba(255,255,255,0.38)"
              value={meaning}
              onChangeText={setMeaning}
            />

            {/* --- LIVE RUBY CARD PREVIEW BADGE (Mirrors Xpenzes Conversion Badge) --- */}
            {(kanji.trim().length > 0 || meaning.trim().length > 0) && (
              <View style={styles.conversionBadge}>
                <View style={styles.conversionRateRow}>
                  <Ionicons
                    name="eye-outline"
                    size={14}
                    color="#7c9ef8"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.conversionRateLabel}>
                    Live Card Preview ({partOfSpeech})
                  </Text>
                </View>
                <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                  <RubyText
                    kanji={kanji || '日本語'}
                    furigana={furigana}
                    romaji={romaji}
                    showFurigana
                    showRomaji
                    size="medium"
                  />
                </View>
                {meaning.trim().length > 0 && (
                  <View style={styles.convertedTotalRow}>
                    <Text style={styles.convertedTotalLabel}>Meaning:</Text>
                    <Text style={styles.convertedTotalValue}>{meaning}</Text>
                  </View>
                )}
              </View>
            )}

            {/* --- PART OF SPEECH CHIPS --- */}
            <Text style={styles.label}>Grammar / Part of Speech</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.memberScroll}
            >
              {POS_OPTIONS.map((pos) => {
                const active = partOfSpeech === pos;
                return (
                  <TouchableOpacity
                    key={pos}
                    style={[styles.memberTab, active && styles.memberTabSelected]}
                    onPress={() => setPartOfSpeech(pos)}
                  >
                    <Text
                      style={[
                        styles.memberTabText,
                        active && styles.memberTabTextSelected,
                      ]}
                    >
                      {pos}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Pitch Accent / Conjugation Note</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., [2] たべ↓る • て-form: 食べて"
              placeholderTextColor="rgba(255,255,255,0.38)"
              value={pitchAccent}
              onChangeText={setPitchAccent}
            />

            {/* --- EXAMPLE SENTENCE TOGGLE (Mirrors Xpenzes Tax Toggle Container) --- */}
            <View style={styles.taxToggleContainer}>
              <TouchableOpacity
                style={styles.taxCheckboxRow}
                onPress={() => setIncludeExample(!includeExample)}
              >
                <View
                  style={[
                    styles.taxCheckbox,
                    includeExample && styles.taxCheckboxChecked,
                  ]}
                >
                  {includeExample && (
                    <Ionicons name="checkmark" size={12} color="#0b0c1a" />
                  )}
                </View>
                <Text style={styles.taxLabelText}>
                  Add Contextual Example Sentence
                </Text>
              </TouchableOpacity>
            </View>

            {includeExample && (
              <View style={{ marginTop: 4 }}>
                <Text style={styles.label}>Japanese Sentence</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 毎朝パンを食べます。"
                  placeholderTextColor="rgba(255,255,255,0.38)"
                  value={exampleJa}
                  onChangeText={setExampleJa}
                />

                <Text style={styles.label}>Sentence Reading (Kana)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., まいあさ パンを たべます。"
                  placeholderTextColor="rgba(255,255,255,0.38)"
                  value={exampleReading}
                  onChangeText={setExampleReading}
                />

                <Text style={styles.label}>English Sentence Translation</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., I eat bread every morning."
                  placeholderTextColor="rgba(255,255,255,0.38)"
                  value={exampleEn}
                  onChangeText={setExampleEn}
                />
              </View>
            )}
          </View>

          {saveError ? <Notice error>{saveError}</Notice> : null}
          <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: saving || !decks.length }}
            disabled={saving || !decks.length} style={styles.submitButton} onPress={handleSaveCard}>
            <Text style={styles.submitButtonText}>{saving ? 'Saving…' : 'Save Flashcard'}</Text>
          </TouchableOpacity>
        </ScrollView>

        <VocabImporter visible={isBulkModalVisible} deckId={selectedDeckId}
          onClose={() => setIsBulkModalVisible(false)} onImported={(count) => setBulkNotice(`Imported ${count} flashcards into deck`)} />
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0c1a', paddingHorizontal: 20 },
  formCard: {
    backgroundColor: '#12132a',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    marginTop: 10,
  },
  label: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: 'rgba(255,255,255,0.38)',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    fontFamily: 'Outfit_400Regular',
    backgroundColor: 'rgba(255,255,255,0.04)',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 15,
  },
  currencySymbol: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 20,
    color: 'rgba(124,158,248,0.55)',
    marginRight: 10,
  },
  amountInput: {
    flex: 1,
    fontFamily: 'Outfit_600SemiBold',
    paddingVertical: 12,
    fontSize: 24,
    color: '#ffffff',
  },
  submitButton: {
    backgroundColor: '#7c9ef8',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 25,
  },
  submitButtonText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#0b0c1a',
    fontSize: 16,
  },
  memberScroll: { flexDirection: 'row', marginTop: 4, minHeight: 48 },
  memberTab: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    minHeight: 48,
    justifyContent: 'center',
  },
  memberTabSelected: {
    backgroundColor: 'rgba(124,158,248,0.15)',
    borderColor: '#7c9ef8',
  },
  memberTabText: {
    fontFamily: 'Outfit_500Medium',
    color: 'rgba(255,255,255,0.65)',
  },
  memberTabTextSelected: {
    color: '#7c9ef8',
    fontFamily: 'Outfit_600SemiBold',
  },
  taxToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    height: 50,
  },
  taxCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  taxCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  taxCheckboxChecked: {
    backgroundColor: '#7c9ef8',
    borderColor: '#7c9ef8',
  },
  taxLabelText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 15,
    color: '#ffffff',
  },
  conversionBadge: {
    backgroundColor: 'rgba(124,158,248,0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.2)',
    padding: 12,
    marginTop: 14,
  },
  conversionRateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  conversionRateLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#7c9ef8',
  },
  convertedTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(124,158,248,0.15)',
  },
  convertedTotalLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
  },
  convertedTotalValue: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: '#34C759',
  },
  scanReceiptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(124,158,248,0.08)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(124,158,248,0.25)',
  },
  scanReceiptBannerActive: {
    backgroundColor: 'rgba(52,199,89,0.08)',
    borderColor: 'rgba(52,199,89,0.3)',
  },
  scanReceiptIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#7c9ef8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanReceiptIconCircleActive: {
    backgroundColor: '#34C759',
  },
  scanReceiptTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: '#ffffff',
  },
  scanReceiptSub: {
    fontFamily: 'Outfit_300Light',
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
  },
  scanReceiptAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(124,158,248,0.12)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginLeft: 8,
  },
  scanReceiptActionText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#7c9ef8',
    marginRight: 2,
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
  modalImportAction: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
    color: '#7c9ef8',
  },
  modalInstructions: {
    fontFamily: 'Outfit_300Light',
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 20,
    marginBottom: 14,
  },
  bulkTextArea: {
    flex: 1,
    backgroundColor: '#12132a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    color: '#ffffff',
    fontFamily: 'Outfit_400Regular',
    fontSize: 15,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
});

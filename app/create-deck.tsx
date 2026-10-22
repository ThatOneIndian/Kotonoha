import React, { useState, useRef } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { Notice } from '../components/StudyUI';
import Starfield from '../components/Starfield';
import { useFlashcardStore } from '../utils/flashcardStore';

const CATEGORIES = [
  'Genki I',
  'Genki II',
  'JLPT N5',
  'JLPT N4',
  'Kanji',
  'Verbs',
  'Grammar',
  'Class Phrases',
];

export default function CreateDeckScreen() {
  const router = useRouter();
  const { addDeck } = useFlashcardStore();

  const [name, setName] = useState('');
  const [jpSubtitle, setJpSubtitle] = useState('');
  const [category, setCategory] = useState('Genki I');
  const [description, setDescription] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const handleCreate = async () => {
    if (lock.current) return;
    setError('');
    if (!name.trim()) {
      setError('Enter a name for your deck.');
      return;
    }

    lock.current = true; setSaving(true);
    try {
    const newDeckId = await addDeck({
      name: name.trim(),
      jpSubtitle: jpSubtitle.trim() || '日本語クラス',
      category,
      description:
        description.trim() ||
        `Custom ${category} flashcard deck for Japanese study.`,
    });

    router.replace({
      pathname: `/deck/${newDeckId}`,
      params: { name: name.trim() },
    });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not create deck.'); }
    finally { lock.current = false; setSaving(false); }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.container}>
        <Starfield />
        <Stack.Screen
          options={{
            title: 'Create Deck',
            headerStyle: { backgroundColor: '#0b0c1a' },
            headerTintColor: '#ffffff',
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
            <Text style={styles.label}>Deck Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Lesson 4 Vocabulary, JLPT Kanji..."
              placeholderTextColor="rgba(255,255,255,0.38)"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Japanese Subtitle (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 第4課の単語"
              placeholderTextColor="rgba(255,255,255,0.38)"
              value={jpSubtitle}
              onChangeText={setJpSubtitle}
            />

            <Text style={styles.label}>Class Category / Tag</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => {
                const isActive = category === cat;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={cat}
                    style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        isActive && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Description / Study Notes</Text>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
              placeholder="What chapters, grammar points, or kanji are in this deck?"
              placeholderTextColor="rgba(255,255,255,0.38)"
              value={description}
              onChangeText={setDescription}
              multiline
            />
          </View>

          {error ? <Notice error>{error}</Notice> : null}
          <TouchableOpacity accessibilityRole="button" disabled={saving} style={styles.submitButton} onPress={handleCreate}>
            <Text style={styles.submitButtonText}>{saving ? 'Creating…' : 'Create Deck'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b0c1a',
    paddingHorizontal: 20,
  },
  formCard: {
    backgroundColor: '#12132a',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    marginTop: 12,
  },
  label: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  categoryChipActive: {
    backgroundColor: 'rgba(124,158,248,0.15)',
    borderColor: '#7c9ef8',
  },
  categoryChipText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
  },
  categoryChipTextActive: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#7c9ef8',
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
});

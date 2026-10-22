import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface RubyTextProps {
  kanji: string;
  furigana?: string;
  romaji?: string;
  showFurigana?: boolean;
  showRomaji?: boolean;
  size?: 'small' | 'medium' | 'large' | 'hero';
  align?: 'left' | 'center';
}

export default function RubyText({
  kanji,
  furigana,
  romaji,
  showFurigana = true,
  showRomaji = false,
  size = 'large',
  align = 'center',
}: RubyTextProps) {
  const hasDistinctFurigana =
    showFurigana && Boolean(furigana && furigana.trim() && furigana.trim() !== kanji.trim());

  const kanjiFontSize =
    size === 'hero' ? 46 : size === 'large' ? 34 : size === 'medium' ? 22 : 17;
  const furiganaFontSize =
    size === 'hero' ? 16 : size === 'large' ? 14 : size === 'medium' ? 12 : 10;

  return (
    <View style={[styles.container, align === 'left' ? styles.alignLeft : styles.alignCenter]}>
      {hasDistinctFurigana && (
        <Text
          style={[
            styles.furiganaText,
            { fontSize: furiganaFontSize, textAlign: align },
          ]}
        >
          {furigana}
        </Text>
      )}
      <Text
        style={[
          styles.kanjiText,
          { fontSize: kanjiFontSize, textAlign: align, lineHeight: kanjiFontSize * 1.25 },
        ]}
      >
        {kanji}
      </Text>
      {showRomaji && Boolean(romaji?.trim()) && (
        <Text style={[styles.romajiText, { textAlign: align }]}>{romaji}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  furiganaText: {
    fontFamily: 'Outfit_500Medium',
    color: '#7c9ef8',
    letterSpacing: 1,
    marginBottom: 2,
  },
  kanjiText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#ffffff',
  },
  romajiText: {
    fontFamily: 'Outfit_300Light',
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    marginTop: 4,
    letterSpacing: 0.5,
  },
});

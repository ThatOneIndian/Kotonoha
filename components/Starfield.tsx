import React, { useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function Starfield() {
  // Memoize star coordinates so the celestial background renders at 60fps
  const stars = useMemo(() => {
    return Array.from({ length: 120 }).map((_, i) => ({
      id: i,
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.5, // Random sizes between 0.5px and 2.5px
      opacity: Math.random() * 0.7 + 0.1, // Random brightness
    }));
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {stars.map((star) => (
        <View
          key={star.id}
          style={{
            position: 'absolute',
            left: star.x,
            top: star.y,
            width: star.size,
            height: star.size,
            backgroundColor: '#f5e9c9', // Exact celestial star color from Xpenzes
            opacity: star.opacity,
            borderRadius: star.size / 2,
          }}
        />
      ))}
    </View>
  );
}

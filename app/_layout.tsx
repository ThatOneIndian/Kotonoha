import { Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import {
  CormorantGaramond_300Light,
  CormorantGaramond_400Regular,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_300Light_Italic,
} from '@expo-google-fonts/cormorant-garamond';
import {
  Outfit_300Light,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
} from '@expo-google-fonts/outfit';
import { useFlashcardStore } from '../utils/flashcardStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { isHydrated, hydrate } = useFlashcardStore();
  const [appIsReady, setAppIsReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    ...FontAwesome.font,
    CormorantGaramond_300Light,
    CormorantGaramond_400Regular,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_300Light_Italic,
    Outfit_300Light,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
  });

  useEffect(() => {
    hydrate();
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isHydrated) {
      setAppIsReady(true);
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, isHydrated]);

  if (!appIsReady) {
    return null;
  }

  return (
    <React.Fragment>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0b0c1a' },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="create-deck" options={{ headerShown: true }} />
        <Stack.Screen name="deck/[id]" options={{ headerShown: true }} />
        <Stack.Screen name="deck/add-card" options={{ headerShown: true }} />
        <Stack.Screen
          name="study/[deckId]"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
      </Stack>
    </React.Fragment>
  );
}

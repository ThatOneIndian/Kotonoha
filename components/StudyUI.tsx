import React from 'react';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';

export function Action({ label, onPress, disabled = false, secondary = false }: {
  label: string; onPress: () => void; disabled?: boolean; secondary?: boolean;
}) {
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[ui.button, secondary && ui.secondaryButton, disabled && { opacity: 0.45 }]}>
    <Text style={[ui.buttonText, secondary && { color: '#c0d0ff' }]}>{label}</Text>
  </TouchableOpacity>;
}

export function Choice<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; label: string;
}) {
  return <View accessibilityLabel={label} style={ui.choices}>
    {options.map((option) => <TouchableOpacity key={option.value} accessibilityRole="radio"
      accessibilityLabel={option.label} accessibilityState={{ checked: value === option.value }}
      onPress={() => onChange(option.value)} style={[ui.choice, value === option.value && ui.selectedChoice]}>
      <Text style={ui.choiceText}>{value === option.value ? '✓ ' : ''}{option.label}</Text>
    </TouchableOpacity>)}
  </View>;
}

export function Notice({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return <Text accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite"
    style={[ui.notice, error && { color: '#ffb4b4', borderColor: '#b55a65' }]}>{children}</Text>;
}

export function EmptyState({ title, message, action, onPress }: {
  title: string; message: string; action: string; onPress: () => void;
}) {
  return <View style={ui.panel}><Text style={ui.title}>{title}</Text><Text style={ui.body}>{message}</Text>
    <Action label={action} onPress={onPress} /></View>;
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0c1a' },
  content: { padding: 20, gap: 16, width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 40 },
  panel: { padding: 20, borderRadius: 20, backgroundColor: '#12132a', borderWidth: 1, borderColor: '#303454', gap: 14 },
  title: { color: '#fff', fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 30 },
  heading: { color: '#fff', fontFamily: 'Outfit_600SemiBold', fontSize: 18 },
  body: { color: '#bdc3df', fontSize: 15, lineHeight: 23, fontFamily: 'Outfit_400Regular' },
  label: { color: '#d3daf4', fontSize: 14, fontFamily: 'Outfit_500Medium', marginBottom: 6 },
  input: { color: '#fff', backgroundColor: '#0b0c1a', borderColor: '#697399', borderWidth: 1,
    borderRadius: 12, padding: 14, minHeight: 48, fontSize: 17 },
  button: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#9cb6ff', borderRadius: 12 },
  buttonText: { color: '#0b0c1a', fontFamily: 'Outfit_600SemiBold', fontSize: 15, textAlign: 'center' },
  secondaryButton: { backgroundColor: '#252b4c', borderWidth: 1, borderColor: '#566797' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flexGrow: 1, padding: 12, minHeight: 48, justifyContent: 'center', backgroundColor: '#1a1e36',
    borderWidth: 1, borderColor: '#505978', borderRadius: 12 },
  selectedChoice: { borderColor: '#a4bbff', backgroundColor: '#303d64' },
  choiceText: { color: '#e4eaff', textAlign: 'center', fontFamily: 'Outfit_500Medium', fontSize: 15 },
  notice: { color: '#ccd8ff', backgroundColor: '#1c2340', padding: 14, borderWidth: 1, borderColor: '#52638f',
    borderRadius: 12, fontSize: 14, lineHeight: 21 },
});

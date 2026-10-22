import { Alert as NativeAlert, Platform } from 'react-native';
import type { AlertButton } from 'react-native';

// React Native's Alert is native-only; use browser dialogs for the existing web actions.
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== 'web') { NativeAlert.alert(title, message, buttons); return; }
    const prompt = [title, message].filter(Boolean).join('\n\n');
    if (!buttons?.length) { globalThis.alert(prompt); return; }
    const accepted = globalThis.confirm(prompt);
    const button = accepted ? buttons.find((entry) => entry.style !== 'cancel') : buttons.find((entry) => entry.style === 'cancel');
    button?.onPress?.();
  },
};

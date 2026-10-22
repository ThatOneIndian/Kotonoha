import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { MAX_BACKUP_BYTES } from './backup';

export async function pickBackupFile(): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true, multiple: false, base64: false });
  if (picked.canceled) return null;
  const asset = picked.assets[0];
  if (asset.size && asset.size > MAX_BACKUP_BYTES) throw new Error('Backup is too large (20 MB maximum).');
  if (Platform.OS === 'web') {
    if (!asset.file) throw new Error('Could not read this file. You can paste its contents instead.');
    return asset.file.text();
  }
  return FileSystem.readAsStringAsync(asset.uri);
}

export async function saveBackupFile(json: string): Promise<void> {
  const filename = `kotonoha-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (!FileSystem.cacheDirectory || !(await Sharing.isAvailableAsync())) {
    throw new Error('File sharing is unavailable on this device. Use the JSON text backup instead.');
  }
  const uri = FileSystem.cacheDirectory + filename;
  await FileSystem.writeAsStringAsync(uri, json);
  try { await Sharing.shareAsync(uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save Kotonoha backup' }); }
  finally { await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}); }
}

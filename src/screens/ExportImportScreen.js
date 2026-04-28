import React, { useState, useRef, useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { File, Paths } from 'expo-file-system';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getLakes, exportAllData, importData } from '../db/database';

async function buildExportFile(lakeIds) {
  const data = await exportAllData(lakeIds);
  const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), lakes: data }, null, 2);
  const fileName = `horgasz_export_${Date.now()}.json`;
  const file = new File(Paths.cache, fileName);
  file.write(payload);
  return { file, payload, fileName, count: data.length };
}

export default function ExportImportScreen() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [lakes, setLakes] = useState([]);
  const insets = useSafeAreaInsets();
  const [selectedIds, setSelectedIds] = useState(new Set());
  const dismissTimer = useRef(null);

  useFocusEffect(
    useCallback(() => {
      getLakes().then((data) => {
        setLakes(data);
        setSelectedIds(new Set(data.map((l) => l.id)));
      });
    }, [])
  );

  const showStatus = (s) => {
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    setStatus(s);
    dismissTimer.current = setTimeout(() => setStatus(null), 3500);
  };

  const toggleLake = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === lakes.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(lakes.map((l) => l.id)));
    }
  };

  const getSelectedIds = () => {
    const ids = [...selectedIds];
    if (ids.length === 0) {
      showStatus({ type: 'error', msg: 'Válassz ki legalább egy tavat az exporthoz!' });
      return null;
    }
    return ids;
  };

  const handleShare = async () => {
    const ids = getSelectedIds();
    if (!ids) return;
    setLoading(true);
    try {
      const { file } = await buildExportFile(ids);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export megosztása' });
      } else {
        showStatus({ type: 'error', msg: 'A megosztás nem elérhető ezen az eszközön.' });
      }
    } catch (e) {
      showStatus({ type: 'error', msg: 'Exportálási hiba: ' + e.message });
    }
    setLoading(false);
  };

  const handleSaveToDevice = async () => {
    const ids = getSelectedIds();
    if (!ids) return;
    setLoading(true);
    try {
      const { payload, fileName, count } = await buildExportFile(ids);
      const permissions = await FileSystemLegacy.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        showStatus({ type: 'error', msg: 'Nincs engedély a fájl mentéséhez.' });
        setLoading(false);
        return;
      }
      const uri = await FileSystemLegacy.StorageAccessFramework.createFileAsync(
        permissions.directoryUri,
        fileName,
        'application/json'
      );
      await FileSystemLegacy.writeAsStringAsync(uri, payload, { encoding: 'utf8' });
      showStatus({ type: 'success', msg: `${count} tó elmentve a kiválasztott mappába!` });
    } catch (e) {
      showStatus({ type: 'error', msg: 'Mentési hiba: ' + e.message });
    }
    setLoading(false);
  };

  const handleImport = async () => {
    setStatus(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;

      const uri = result.assets[0].uri;
      const content = await FileSystemLegacy.readAsStringAsync(uri, { encoding: 'utf8' });
      const parsed = JSON.parse(content);

      if (!parsed.lakes || !Array.isArray(parsed.lakes)) {
        showStatus({ type: 'error', msg: 'Érvénytelen fájlformátum.' });
        return;
      }

      Alert.alert(
        'Import megerősítése',
        `${parsed.lakes.length} tó importálása. A meglévő adatok megmaradnak, ezek hozzáadódnak.`,
        [
          { text: 'Mégse', style: 'cancel' },
          {
            text: 'Import',
            onPress: async () => {
              setLoading(true);
              try {
                await importData(parsed.lakes);
                showStatus({ type: 'success', msg: `${parsed.lakes.length} tó sikeresen importálva!` });
              } catch (e) {
                showStatus({ type: 'error', msg: 'Import hiba: ' + e.message });
              }
              setLoading(false);
            },
          },
        ]
      );
    } catch (e) {
      showStatus({ type: 'error', msg: 'Hiba a fájl megnyitásakor: ' + e.message });
    }
  };

  const allSelected = lakes.length > 0 && selectedIds.size === lakes.length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 24 + insets.bottom }]}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📤 Export</Text>

        <View style={styles.lakeListHeader}>
          <Text style={styles.lakeListLabel}>Exportálandó tavak</Text>
          <TouchableOpacity onPress={toggleAll}>
            <Text style={styles.toggleAll}>{allSelected ? 'Mind ellenőrzés törlése' : 'Összes kijelölése'}</Text>
          </TouchableOpacity>
        </View>

        {lakes.map((lake) => {
          const checked = selectedIds.has(lake.id);
          return (
            <TouchableOpacity
              key={lake.id}
              style={styles.lakeRow}
              onPress={() => toggleLake(lake.id)}
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.lakeName} numberOfLines={1}>{lake.name}</Text>
            </TouchableOpacity>
          );
        })}

        <View style={styles.exportButtons}>
          <TouchableOpacity
            style={[styles.button, styles.exportBtn, loading && styles.buttonDisabled]}
            onPress={handleShare}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>📨  Megosztás / Küldés</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.saveBtn, loading && styles.buttonDisabled]}
            onPress={handleSaveToDevice}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>💾  Mentés a telefonra</Text>}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📥 Import</Text>
        <Text style={styles.sectionDesc}>
          Visszatölti a korábban exportált JSON fájlt. A meglévő adataid
          megmaradnak, az importált tavak hozzáadódnak.
        </Text>
        <TouchableOpacity
          style={[styles.button, styles.importBtn, loading && styles.buttonDisabled]}
          onPress={handleImport}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>📂  Fájl importálása</Text>}
        </TouchableOpacity>
      </View>

      {status && (
        <View style={[styles.statusBox, status.type === 'success' ? styles.statusSuccess : styles.statusError]}>
          <Text style={styles.statusText}>{status.msg}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  content: { padding: 20 },
  section: { backgroundColor: '#fff', borderRadius: 14, padding: 20, marginBottom: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1a2b3c', marginBottom: 12 },
  sectionDesc: { fontSize: 14, color: '#6a7a8a', lineHeight: 20, marginBottom: 16 },
  lakeListHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  lakeListLabel: { fontSize: 13, fontWeight: '600', color: '#4a5a6a' },
  toggleAll: { fontSize: 13, color: '#2e7d5e', fontWeight: '600' },
  lakeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f4f8',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#b0c0d0',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxChecked: { backgroundColor: '#2e7d5e', borderColor: '#2e7d5e' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  lakeName: { flex: 1, fontSize: 15, color: '#1a2b3c' },
  exportButtons: { marginTop: 16 },
  divider: { height: 16 },
  button: { borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 10 },
  exportBtn: { backgroundColor: '#2e7d5e' },
  saveBtn: { backgroundColor: '#744210' },
  importBtn: { backgroundColor: '#3182ce' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  statusBox: { marginTop: 20, borderRadius: 12, padding: 16 },
  statusSuccess: { backgroundColor: '#c6f6d5' },
  statusError: { backgroundColor: '#fed7d7' },
  statusText: { fontSize: 15, fontWeight: '600', color: '#1a2b3c' },
});

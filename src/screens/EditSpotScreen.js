import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateSpot } from '../db/database';
import ColorPicker from '../components/ColorPicker';

export default function EditSpotScreen({ route, navigation }) {
  const { spot } = route.params;
  const [name, setName] = useState(spot.name);
  const [note, setNote] = useState(spot.note || '');
  const [color, setColor] = useState(spot.color || '#e53e3e');
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Hiányzó adat', 'A pont nevét kötelező kitölteni!');
      return;
    }
    setSaving(true);
    await updateSpot(spot.id, trimmed, note.trim(), color);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={[styles.form, { paddingBottom: 24 + insets.bottom }]}>
        <Text style={styles.coordText}>
          {spot.latitude.toFixed(6)}, {spot.longitude.toFixed(6)}
        </Text>

        <Text style={styles.label}>Elnevezés *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Pont neve..."
          placeholderTextColor="#aaa"
          autoFocus
        />

        <Text style={styles.label}>Megjegyzés</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={note}
          onChangeText={setNote}
          placeholder="pl. itt volt a nagy fogás..."
          placeholderTextColor="#aaa"
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Szín</Text>
        <ColorPicker selected={color} onSelect={setColor} />

        <TouchableOpacity
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.buttonText}>Mentés</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  form: { padding: 20 },
  coordText: {
    fontSize: 13,
    color: '#8a9aaa',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  label: { fontSize: 14, fontWeight: '600', color: '#4a5a6a', marginBottom: 6, marginTop: 16 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: '#1a2b3c',
    borderWidth: 1,
    borderColor: '#dde5ee',
  },
  textArea: { height: 90, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#2e7d5e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 32,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

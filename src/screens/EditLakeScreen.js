import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateLake } from '../db/database';

export default function EditLakeScreen({ route, navigation }) {
  const { lake } = route.params;
  const [name, setName] = useState(lake.name);
  const [description, setDescription] = useState(lake.description || '');
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Hiányzó adat', 'A tó nevét kötelező kitölteni!');
      return;
    }
    setSaving(true);
    await updateLake(lake.id, trimmed, description.trim());
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.form, { paddingBottom: 24 + insets.bottom }]}>
        <Text style={styles.label}>Tó neve *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Tó neve..."
          placeholderTextColor="#aaa"
          autoFocus
        />

        <Text style={styles.label}>Leírás (opcionális)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Megjegyzések a tóról..."
          placeholderTextColor="#aaa"
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.buttonText}>Mentés</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  form: { padding: 20 },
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

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addLake } from '../db/database';

export default function AddLakeScreen({ navigation }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Hiányzó adat', 'Kérlek add meg a tó nevét!');
      return;
    }
    setSaving(true);
    await addLake(trimmed, description.trim());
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
          placeholder="pl. Öreg-tó, Fehér-tó..."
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

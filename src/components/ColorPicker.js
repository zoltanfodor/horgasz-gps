import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';

export const SPOT_COLORS = [
  { hex: '#e53e3e', label: 'Piros' },
  { hex: '#ed8936', label: 'Narancs' },
  { hex: '#ecc94b', label: 'Sárga' },
  { hex: '#2e7d5e', label: 'Zöld' },
  { hex: '#3182ce', label: 'Kék' },
  { hex: '#00b5d8', label: 'Cián' },
  { hex: '#805ad5', label: 'Lila' },
  { hex: '#d53f8c', label: 'Rózsaszín' },
  { hex: '#1a2b3c', label: 'Fekete' },
  { hex: '#718096', label: 'Szürke' },
];

export default function ColorPicker({ selected, onSelect }) {
  return (
    <View style={styles.container}>
      {SPOT_COLORS.map((c) => (
        <TouchableOpacity
          key={c.hex}
          style={[styles.dot, { backgroundColor: c.hex }, selected === c.hex && styles.dotSelected]}
          onPress={() => onSelect(c.hex)}
        >
          {selected === c.hex && <Text style={styles.check}>✓</Text>}
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dotSelected: { borderColor: '#1a2b3c', transform: [{ scale: 1.15 }] },
  check: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSpots, deleteSpot } from '../db/database';

export default function SpotListScreen({ route, navigation }) {
  const { lake } = route.params;
  const [spots, setSpots] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  const loadSpots = useCallback(async () => {
    const data = await getSpots(lake.id);
    setSpots(data);
  }, [lake.id]);

  useFocusEffect(useCallback(() => { loadSpots(); }, [loadSpots]));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSpots();
    setRefreshing(false);
  };

  const handleDelete = (spot) => {
    Alert.alert(
      'Törlés',
      `Törlöd a(z) "${spot.name}" pontot?`,
      [
        { text: 'Mégse', style: 'cancel' },
        {
          text: 'Törlés',
          style: 'destructive',
          onPress: async () => {
            await deleteSpot(spot.id);
            loadSpots();
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Map', { lake, focusSpot: item })}
      onLongPress={() => handleDelete(item)}
    >
      <View style={[styles.colorDot, { backgroundColor: item.color || '#e53e3e' }]} />
      <View style={styles.cardContent}>
        <Text style={styles.spotName}>{item.name}</Text>
        <Text style={styles.coord}>
          {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
        </Text>
        {item.note ? <Text style={styles.note} numberOfLines={1}>{item.note}</Text> : null}
      </View>
      <TouchableOpacity
        style={styles.editBtn}
        onPress={() => navigation.navigate('EditSpot', { spot: item })}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.editIcon}>✏️</Text>
      </TouchableOpacity>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={spots}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📍</Text>
            <Text style={styles.emptyText}>Még nincs mentett pont.</Text>
            <Text style={styles.emptyHint}>Menj a térképre, és jelölj be egy pontot!</Text>
          </View>
        }
        contentContainerStyle={spots.length === 0 ? styles.emptyContainer : { paddingBottom: 20 + insets.bottom }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
    flexShrink: 0,
  },
  cardContent: { flex: 1 },
  spotName: { fontSize: 16, fontWeight: '600', color: '#1a2b3c' },
  coord: { fontSize: 12, color: '#8a9aaa', marginTop: 2, fontFamily: 'monospace' },
  note: { fontSize: 13, color: '#6a7a8a', marginTop: 3 },
  editBtn: { padding: 4, marginRight: 6 },
  editIcon: { fontSize: 16 },
  arrow: { fontSize: 24, color: '#b0c0d0' },
  emptyContainer: { flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 17, fontWeight: '600', color: '#4a5a6a', textAlign: 'center' },
  emptyHint: { fontSize: 14, color: '#8a9aaa', textAlign: 'center', marginTop: 8 },
});

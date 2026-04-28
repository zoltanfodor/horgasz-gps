import React, { useState, useCallback, useLayoutEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { getLakes, deleteLake } from '../db/database';

export default function LakesScreen({ navigation }) {
  const [lakes, setLakes] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('ExportImport')}
          style={{ marginRight: 4, padding: 6 }}
        >
          <Text style={{ color: '#fff', fontSize: 22 }}>⇅</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const loadLakes = useCallback(async () => {
    const data = await getLakes();
    setLakes(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLakes();
    }, [loadLakes])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLakes();
    setRefreshing(false);
  };

  const handleDelete = (lake) => {
    Alert.alert(
      'Törlés',
      `Biztosan törlöd a(z) "${lake.name}" tavat és az összes pontját?`,
      [
        { text: 'Mégse', style: 'cancel' },
        {
          text: 'Törlés',
          style: 'destructive',
          onPress: async () => {
            await deleteLake(lake.id);
            loadLakes();
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Map', { lake: item })}
      onLongPress={() => handleDelete(item)}
    >
      <View style={styles.cardContent}>
        <Text style={styles.lakeName}>{item.name}</Text>
        {item.description ? (
          <Text style={styles.lakeDesc} numberOfLines={1}>{item.description}</Text>
        ) : null}
      </View>
      <TouchableOpacity
        style={styles.editBtn}
        onPress={() => navigation.navigate('EditLake', { lake: item })}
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
        data={lakes}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🎣</Text>
            <Text style={styles.emptyText}>Még nincs horgásztó mentve.</Text>
            <Text style={styles.emptyHint}>Nyomd meg a + gombot az első hozzáadásához!</Text>
          </View>
        }
        contentContainerStyle={lakes.length === 0 ? styles.emptyContainer : { paddingBottom: 100 }}
      />
      <TouchableOpacity
        style={[styles.fab, { bottom: 16 + insets.bottom }]}
        onPress={() => navigation.navigate('AddLake')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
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
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardContent: { flex: 1 },
  lakeName: { fontSize: 17, fontWeight: '600', color: '#1a2b3c' },
  lakeDesc: { fontSize: 13, color: '#7a8a9a', marginTop: 3 },
  editBtn: { padding: 4, marginRight: 6 },
  editIcon: { fontSize: 18 },
  arrow: { fontSize: 24, color: '#b0c0d0' },
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#2e7d5e',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: '#fff', fontSize: 30, lineHeight: 34 },
  emptyContainer: { flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyText: { fontSize: 17, fontWeight: '600', color: '#4a5a6a', textAlign: 'center' },
  emptyHint: { fontSize: 14, color: '#8a9aaa', textAlign: 'center', marginTop: 8 },
});

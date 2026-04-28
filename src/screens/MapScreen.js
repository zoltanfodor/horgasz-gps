import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, Modal, TextInput, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { getSpots, addSpot, deleteSpot } from '../db/database';
import ColorPicker from '../components/ColorPicker';

const HUNGARY_REGION = {
  latitude: 47.1625,
  longitude: 19.5033,
  latitudeDelta: 3.5,
  longitudeDelta: 3.5,
};

export default function MapScreen({ route, navigation }) {
  const { lake, focusSpot } = route.params;
  const mapRef = useRef(null);
  const insets = useSafeAreaInsets();

  const [spots, setSpots] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [pendingCoord, setPendingCoord] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [spotName, setSpotName] = useState('');
  const [spotNote, setSpotNote] = useState('');
  const [spotColor, setSpotColor] = useState('#e53e3e');
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [spotDetailVisible, setSpotDetailVisible] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: lake.name });
  }, [lake]);

  const loadSpots = useCallback(async () => {
    const data = await getSpots(lake.id);
    setSpots(data);
  }, [lake.id]);

  useFocusEffect(
    useCallback(() => {
      loadSpots();
      if (focusSpot) {
        setTimeout(() => {
          mapRef.current?.animateToRegion({
            latitude: focusSpot.latitude,
            longitude: focusSpot.longitude,
            latitudeDelta: 0.005,
            longitudeDelta: 0.005,
          }, 600);
          setSelectedSpot(focusSpot);
          setSpotDetailVisible(true);
        }, 400);
      }
    }, [loadSpots, focusSpot])
  );

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationLoading(false);
        return;
      }
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setUserLocation(loc.coords);
        mapRef.current?.animateToRegion({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }, 800);
      } catch (_) {}
      setLocationLoading(false);
    })();
  }, []);

  const goToMyLocation = async () => {
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setUserLocation(loc.coords);
      mapRef.current?.animateToRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 600);
    } catch (_) {
      Alert.alert('Hiba', 'Nem sikerült lekérni a helyzeted.');
    }
  };

  const saveCurrentLocation = async () => {
    if (!userLocation) {
      Alert.alert('Nincs helyzet', 'Várj, amíg a GPS beolvassa a pozíciódat!');
      return;
    }
    openSaveModal(userLocation.latitude, userLocation.longitude);
  };

  const handleMapLongPress = (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    openSaveModal(latitude, longitude);
  };

  const openSaveModal = (lat, lon) => {
    setPendingCoord({ latitude: lat, longitude: lon });
    setSpotName('');
    setSpotNote('');
    setSpotColor('#e53e3e');
    setModalVisible(true);
  };

  const handleSaveSpot = async () => {
    const trimmed = spotName.trim();
    if (!trimmed) {
      Alert.alert('Hiányzó adat', 'Kérlek nevezd el a pontot!');
      return;
    }
    await addSpot(lake.id, trimmed, pendingCoord.latitude, pendingCoord.longitude, spotNote.trim(), spotColor);
    setModalVisible(false);
    loadSpots();
  };

  const handleMarkerPress = (spot) => {
    setSelectedSpot(spot);
    setSpotDetailVisible(true);
  };

  const handleDeleteSpot = (spot) => {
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
            setSpotDetailVisible(false);
            loadSpots();
          },
        },
      ]
    );
  };

  const navigateToSpot = (spot) => {
    navigation.navigate('Navigate', { spot });
  };

  const coordLabel = (val) => val.toFixed(6);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={HUNGARY_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        onLongPress={handleMapLongPress}
      >
        {spots.map((spot) => (
          <Marker
            key={`${spot.id}-${spot.color}`}
            coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
            title={spot.name}
            description={spot.note || undefined}
            onPress={() => handleMarkerPress(spot)}
            pinColor={spot.color || '#e53e3e'}
          />
        ))}
      </MapView>

      {locationLoading && (
        <View style={styles.loadingBadge}>
          <ActivityIndicator size="small" color="#2e7d5e" />
          <Text style={styles.loadingText}>GPS...</Text>
        </View>
      )}

      <View style={styles.hint}>
        <Text style={styles.hintText}>Hosszan nyomj a térképre pont jelöléséhez</Text>
      </View>

      <View style={[styles.actions, { bottom: 16 + insets.bottom }]}>
        <TouchableOpacity style={styles.actionBtn} onPress={goToMyLocation}>
          <Text style={styles.actionIcon}>📍</Text>
          <Text style={styles.actionLabel}>Helyzetem</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary]} onPress={saveCurrentLocation}>
          <Text style={styles.actionIcon}>💾</Text>
          <Text style={[styles.actionLabel, styles.actionLabelPrimary]}>Pont mentése</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('SpotList', { lake })}>
          <Text style={styles.actionIcon}>📋</Text>
          <Text style={styles.actionLabel}>Lista</Text>
        </TouchableOpacity>
      </View>

      {/* Save spot modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView style={styles.modal} contentContainerStyle={[styles.modalContent, { paddingBottom: 24 + insets.bottom }]}>
            <Text style={styles.modalTitle}>Pont mentése</Text>
            {pendingCoord && (
              <Text style={styles.coordText}>
                {coordLabel(pendingCoord.latitude)}, {coordLabel(pendingCoord.longitude)}
              </Text>
            )}
            <Text style={styles.inputLabel}>Elnevezés *</Text>
            <TextInput
              style={styles.input}
              value={spotName}
              onChangeText={setSpotName}
              placeholder="pl. Nádas sarok, Mélyebb rész..."
              placeholderTextColor="#aaa"
              autoFocus
            />
            <Text style={styles.inputLabel}>Megjegyzés (opcionális)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={spotNote}
              onChangeText={setSpotNote}
              placeholder="Például: itt volt a nagy fogás..."
              placeholderTextColor="#aaa"
              multiline
              numberOfLines={2}
            />
            <Text style={styles.inputLabel}>Szín</Text>
            <ColorPicker selected={spotColor} onSelect={setSpotColor} />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Mégse</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSpot}>
                <Text style={styles.saveBtnText}>Mentés</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Spot detail modal */}
      <Modal visible={spotDetailVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSpotDetailVisible(false)}
        >
          <View style={styles.modal}>
            <View style={[styles.modalContent, { paddingBottom: 24 + insets.bottom }]}>
              {selectedSpot && (
                <>
                  <View style={styles.detailHeader}>
                    <View style={[styles.colorDot, { backgroundColor: selectedSpot.color || '#e53e3e' }]} />
                    <Text style={styles.modalTitle}>{selectedSpot.name}</Text>
                  </View>
                  <Text style={styles.coordText}>
                    {coordLabel(selectedSpot.latitude)}, {coordLabel(selectedSpot.longitude)}
                  </Text>
                  {selectedSpot.note ? (
                    <Text style={styles.noteText}>{selectedSpot.note}</Text>
                  ) : null}
                  <TouchableOpacity
                    style={styles.navBtn}
                    onPress={() => {
                      setSpotDetailVisible(false);
                      navigateToSpot(selectedSpot);
                    }}
                  >
                    <Text style={styles.navBtnText}>🧭  Navigálás ide</Text>
                  </TouchableOpacity>
                  <View style={styles.modalButtons}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => setSpotDetailVisible(false)}>
                      <Text style={styles.cancelBtnText}>Bezárás</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() => {
                        setSpotDetailVisible(false);
                        navigation.navigate('EditSpot', { spot: selectedSpot });
                      }}
                    >
                      <Text style={styles.editBtnText}>Szerkesztés</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.cancelBtn, styles.deleteBtn]}
                      onPress={() => handleDeleteSpot(selectedSpot)}
                    >
                      <Text style={styles.deleteBtnText}>Törlés</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  loadingBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
  },
  loadingText: { marginLeft: 6, fontSize: 13, color: '#2e7d5e' },
  hint: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  hintText: { color: '#fff', fontSize: 12 },
  actions: {
    position: 'absolute',
    bottom: 28,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  actionBtnPrimary: { backgroundColor: '#2e7d5e' },
  actionIcon: { fontSize: 22 },
  actionLabel: { fontSize: 11, color: '#4a5a6a', marginTop: 3, fontWeight: '600' },
  actionLabelPrimary: { color: '#fff' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
  },
  modalContent: { padding: 24 },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  colorDot: { width: 18, height: 18, borderRadius: 9 },
  modalTitle: { fontSize: 19, fontWeight: '700', color: '#1a2b3c' },
  coordText: {
    fontSize: 13,
    color: '#7a8a9a',
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  noteText: { fontSize: 15, color: '#4a5a6a', marginBottom: 12 },
  navBtn: {
    backgroundColor: '#ebf8f2',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2e7d5e',
  },
  navBtnText: { color: '#2e7d5e', fontSize: 15, fontWeight: '700' },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#4a5a6a', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#f5f7fa',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#1a2b3c',
    borderWidth: 1,
    borderColor: '#dde5ee',
  },
  textArea: { height: 72, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 20, flexWrap: 'wrap' },
  cancelBtn: {
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#dde5ee',
  },
  cancelBtnText: { fontSize: 14, color: '#4a5a6a', fontWeight: '600' },
  editBtn: {
    backgroundColor: '#3182ce',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  editBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  saveBtn: {
    backgroundColor: '#2e7d5e',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 20,
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  deleteBtn: { borderColor: '#e53e3e' },
  deleteBtnText: { fontSize: 14, color: '#e53e3e', fontWeight: '600' },
});

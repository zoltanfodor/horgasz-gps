import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import RadarView from '../components/RadarView';

const { width } = Dimensions.get('window');
const ARROW_SIZE = width * 0.45;
const SMALL_ARROW_SIZE = 70;
const CLOSE_THRESHOLD = 10;

function getBearing(from, to) {
  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const dLon = ((to.longitude - from.longitude) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function getDistance(from, to) {
  const R = 6371000;
  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const dLat = lat2 - lat1;
  const dLon = ((to.longitude - from.longitude) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(m) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(2)} km`;
}

function Arrow({ size, rotate }) {
  return (
    <Animated.View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, { transform: [{ rotate }] }]}>
      <View style={{
        width: 0, height: 0,
        borderLeftWidth: size * 0.22, borderRightWidth: size * 0.22,
        borderBottomWidth: size * 0.45,
        borderLeftColor: 'transparent', borderRightColor: 'transparent',
        borderBottomColor: '#2e7d5e',
      }} />
      <View style={{
        width: size * 0.14, height: size * 0.3,
        backgroundColor: '#2e7d5e',
        borderBottomLeftRadius: 4, borderBottomRightRadius: 4,
        marginTop: -2,
      }} />
    </Animated.View>
  );
}

export default function NavigateScreen({ route, navigation }) {
  const { spot } = route.params;
  const mapRef = useRef(null);
  const arrowAnim = useRef(new Animated.Value(0)).current;
  const prevAngle = useRef(0);

  const [position, setPosition] = useState(null);
  const [heading, setHeading] = useState(0);
  const [headingAccuracy, setHeadingAccuracy] = useState(null);
  const [distance, setDistance] = useState(null);
  const [bearing, setBearing] = useState(null);
  const [arrived, setArrived] = useState(false);
  const insets = useSafeAreaInsets();

  const isClose = distance !== null && distance <= CLOSE_THRESHOLD;

  useEffect(() => {
    navigation.setOptions({ title: `Navigálás: ${spot.name}` });
  }, [spot]);

  useEffect(() => {
    let posWatcher;
    let headingWatcher;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      posWatcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 0.5 },
        (loc) => {
          const coords = loc.coords;
          setPosition(coords);
          const dist = getDistance(coords, spot);
          const bear = getBearing(coords, spot);
          setDistance(dist);
          setBearing(bear);
          setArrived(dist < 2);

          mapRef.current?.animateToRegion({
            latitude: (coords.latitude + spot.latitude) / 2,
            longitude: (coords.longitude + spot.longitude) / 2,
            latitudeDelta: Math.abs(coords.latitude - spot.latitude) * 2.5 + 0.002,
            longitudeDelta: Math.abs(coords.longitude - spot.longitude) * 2.5 + 0.002,
          }, 500);
        }
      );

      headingWatcher = await Location.watchHeadingAsync((h) => {
        const value = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setHeading(value);
        setHeadingAccuracy(h.accuracy);
      });
    })();

    return () => {
      posWatcher?.remove();
      headingWatcher?.remove();
    };
  }, []);

  useEffect(() => {
    if (bearing === null) return;
    const arrowAngle = (bearing - heading + 360) % 360;
    let delta = arrowAngle - prevAngle.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const next = prevAngle.current + delta;
    prevAngle.current = next;

    Animated.spring(arrowAnim, {
      toValue: next,
      useNativeDriver: true,
      speed: 14,
      bounciness: 0,
    }).start();
  }, [bearing, heading]);

  const rotate = arrowAnim.interpolate({
    inputRange: [-7200, 7200],
    outputRange: ['-7200deg', '7200deg'],
    extrapolate: 'extend',
  });

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        showsUserLocation
        showsMyLocationButton={false}
      >
        <Marker
          key={`nav-${spot.id}-${spot.color}`}
          coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
          pinColor={spot.color || '#e53e3e'}
        />
        {position && (
          <Polyline
            coordinates={[
              { latitude: position.latitude, longitude: position.longitude },
              { latitude: spot.latitude, longitude: spot.longitude },
            ]}
            strokeColor={spot.color || '#e53e3e'}
            strokeWidth={3}
            lineDashPattern={[8, 6]}
          />
        )}
      </MapView>

      {headingAccuracy !== null && headingAccuracy > 2 && (
        <View style={styles.calibrationBanner}>
          <Text style={styles.calibrationText}>
            🧲 Kalibrálj: forgasd körbe a telefont nyolcas alakban
          </Text>
        </View>
      )}

      <View style={[styles.panel, { paddingBottom: 20 + insets.bottom }]}>
        {arrived ? (
          <View style={styles.arrivedBox}>
            <Text style={styles.arrivedIcon}>🎯</Text>
            <Text style={styles.arrivedText}>Megérkeztél!</Text>
          </View>
        ) : isClose ? (
          // KÖZEL NÉZET: nagy radar + kis nyíl
          <View style={styles.closeView}>
            <Text style={styles.closeModeLabel}>Közel vagy — radar nézet</Text>
            <View style={styles.closeMain}>
              {distance !== null && bearing !== null && (
                <RadarView
                  distance={distance}
                  bearing={bearing}
                  heading={heading}
                  spotColor={spot.color}
                  maxDist={CLOSE_THRESHOLD}
                  size={width * 0.65}
                />
              )}
              <View style={styles.closeSide}>
                <Arrow size={SMALL_ARROW_SIZE} rotate={rotate} />
                <Text style={styles.closeDistance}>{formatDistance(distance)}</Text>
              </View>
            </View>
          </View>
        ) : (
          // TÁVOLABB: nagy nyíl + kis radar sarokba
          <View style={styles.farView}>
            <View style={styles.farMain}>
              <Arrow size={ARROW_SIZE} rotate={rotate} />
              {distance !== null && bearing !== null && (
                <View style={styles.miniRadarWrapper}>
                  <RadarView
                    distance={distance}
                    bearing={bearing}
                    heading={heading}
                    spotColor={spot.color}
                    maxDist={Math.max(distance * 1.2, 20)}
                    size={90}
                  />
                </View>
              )}
            </View>
            <View style={styles.infoRow}>
              <View style={styles.infoBox}>
                <Text style={styles.infoValue}>{distance !== null ? formatDistance(distance) : '—'}</Text>
                <Text style={styles.infoLabel}>Távolság</Text>
              </View>
              <View style={styles.infoBox}>
                <Text style={styles.infoValue}>{bearing !== null ? `${Math.round(bearing)}°` : '—'}</Text>
                <Text style={styles.infoLabel}>Irány</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.spotInfo}>
          <View style={[styles.colorDot, { backgroundColor: spot.color || '#e53e3e' }]} />
          <Text style={styles.spotName}>{spot.name}</Text>
        </View>
        <Text style={styles.coords}>
          {spot.latitude.toFixed(6)}, {spot.longitude.toFixed(6)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2b3c' },
  map: { flex: 1 },
  panel: {
    backgroundColor: '#1a2b3c',
    paddingTop: 16,
    paddingBottom: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  calibrationBanner: {
    backgroundColor: '#744210',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  calibrationText: { color: '#fefcbf', fontSize: 13, textAlign: 'center', fontWeight: '600' },

  // Távolabb nézet
  farView: { width: '100%', alignItems: 'center' },
  farMain: { position: 'relative', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  miniRadarWrapper: {
    position: 'absolute',
    right: -width * 0.18,
    bottom: 0,
  },
  infoRow: { flexDirection: 'row', gap: 20, marginBottom: 10 },
  infoBox: { alignItems: 'center', minWidth: 100 },
  infoValue: { fontSize: 26, fontWeight: '800', color: '#fff' },
  infoLabel: { fontSize: 11, color: '#7a8a9a', marginTop: 2, fontWeight: '600' },

  // Közel nézet
  closeView: { width: '100%', alignItems: 'center', marginBottom: 10 },
  closeModeLabel: { color: '#2e7d5e', fontSize: 12, fontWeight: '700', marginBottom: 10, letterSpacing: 0.5 },
  closeMain: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  closeSide: { alignItems: 'center', gap: 8 },
  closeDistance: { color: '#fff', fontSize: 20, fontWeight: '800' },

  // Megérkezett
  arrivedBox: { alignItems: 'center', paddingVertical: 16 },
  arrivedIcon: { fontSize: 52 },
  arrivedText: { fontSize: 22, fontWeight: '800', color: '#2e7d5e', marginTop: 6 },

  // Közös
  spotInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  colorDot: { width: 14, height: 14, borderRadius: 7 },
  spotName: { fontSize: 15, fontWeight: '700', color: '#fff' },
  coords: { fontSize: 11, color: '#5a6a7a', fontFamily: 'monospace' },
});

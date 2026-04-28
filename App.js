import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { initDatabase } from './src/db/database';
import LakesScreen from './src/screens/LakesScreen';
import AddLakeScreen from './src/screens/AddLakeScreen';
import EditLakeScreen from './src/screens/EditLakeScreen';
import MapScreen from './src/screens/MapScreen';
import SpotListScreen from './src/screens/SpotListScreen';
import EditSpotScreen from './src/screens/EditSpotScreen';
import ExportImportScreen from './src/screens/ExportImportScreen';
import NavigateScreen from './src/screens/NavigateScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initDatabase().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2e7d5e" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#2e7d5e' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen
          name="Lakes"
          component={LakesScreen}
          options={{ title: '🎣 Horgásztavaim' }}
        />
        <Stack.Screen
          name="AddLake"
          component={AddLakeScreen}
          options={{ title: 'Új tó hozzáadása' }}
        />
        <Stack.Screen
          name="EditLake"
          component={EditLakeScreen}
          options={{ title: 'Tó szerkesztése' }}
        />
        <Stack.Screen
          name="Map"
          component={MapScreen}
          options={{ title: 'Térkép' }}
        />
        <Stack.Screen
          name="SpotList"
          component={SpotListScreen}
          options={{ title: 'Mentett pontok' }}
        />
        <Stack.Screen
          name="EditSpot"
          component={EditSpotScreen}
          options={{ title: 'Pont szerkesztése' }}
        />
        <Stack.Screen
          name="ExportImport"
          component={ExportImportScreen}
          options={{ title: 'Export / Import' }}
        />
        <Stack.Screen
          name="Navigate"
          component={NavigateScreen}
          options={{ title: 'Navigálás' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0f4f8' },
});

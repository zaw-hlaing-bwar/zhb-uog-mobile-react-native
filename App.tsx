/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import HomeScreen from './src/screens/HomeScreen';
import AddHikeScreen from './src/screens/AddHikeScreen';
import ObservationsScreen from './src/screens/ObservationsScreen';
import ObservationDetailScreen from './src/screens/ObservationDetailScreen';
import ConfirmHikeScreen from './src/screens/ConfirmHikeScreen';

export type RootStackParamList = {
  Home: undefined;
  AddHike: { initial?: Partial<{ id?: number; name: string; location: string; date: string; parking: string; length: string; difficulty: string; description: string; trailType: string; photoUri?: string; latitude?: number; longitude?: number }> } | undefined;
  MapPicker: { latitude?: number; longitude?: number; onPick?: (p: { location: string; latitude: number; longitude: number }) => void } | undefined;
  Observations: { hikeId: number } | undefined;
  ObservationDetail: { observationId: number } | undefined;
  HikeDetail: { hikeId: number } | undefined;
  ConfirmHike: { hikeData?: { name: string; location: string; date: string; parking: string; length: string; difficulty: string; description?: string; trailType?: string; photoUri?: string; latitude?: number; longitude?: number }; hikeId?: number } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Home">
          <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
          <Stack.Screen name="AddHike" component={AddHikeScreen} options={{ title: 'Add Hike' }} />
          <Stack.Screen name="MapPicker" component={require('./src/screens/MapPickerScreen').default} options={{ title: 'Pick location' }} />
          <Stack.Screen name="Observations" component={ObservationsScreen} options={{ title: 'Observations' }} />
          <Stack.Screen name="ObservationDetail" component={ObservationDetailScreen} options={{ title: 'Observation' }} />
          <Stack.Screen name="HikeDetail" component={require('./src/screens/HikeDetailScreen').default} options={{ title: 'Hike' }} />
          <Stack.Screen name="ConfirmHike" component={ConfirmHikeScreen} options={{ title: 'Confirm Hike' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;

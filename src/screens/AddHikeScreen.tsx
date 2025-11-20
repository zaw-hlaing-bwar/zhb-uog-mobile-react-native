import React, { useState, useEffect } from 'react';
import { View, TextInput, Button, StyleSheet, Text, Switch, Platform, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import DifficultySelector from '../components/DifficultySelector';
import ImagePickerField from '../components/ImagePickerField';
import MapView, { Marker, MapEvent } from 'react-native-maps';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'AddHike'>;

export default function AddHikeScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const initial = route.params?.initial || {};
  const [name, setName] = useState(initial.name || '');
  const [location, setLocation] = useState(initial.location || '');
  const [date, setDate] = useState(initial.date || '');
  const [parking, setParking] = useState(initial.parking || 'Yes');
  const [length, setLength] = useState(initial.length || '');
  const [difficulty, setDifficulty] = useState(initial.difficulty || 'Easy');
  const [description, setDescription] = useState(initial.description || '');
  const [trailType, setTrailType] = useState(initial.trailType || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDate, setShowDate] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | undefined>((initial as any).photoUri || undefined);
  const [showMap, setShowMap] = useState(false);
  const [marker, setMarker] = useState<{ latitude: number; longitude: number } | null>(
    initial.location ? ((): any => {
      const parts = String(initial.location).split(',');
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      return !isNaN(lat) && !isNaN(lng) ? { latitude: lat, longitude: lng } : null;
    })() : null
  );
  const [latitude, setLatitude] = useState<number | undefined>((initial as any).latitude || undefined);
  const [longitude, setLongitude] = useState<number | undefined>((initial as any).longitude || undefined);
  const [geocoding, setGeocoding] = useState(false);
  const [lengthFocused, setLengthFocused] = useState(false);

  // normalize initial length (strip km if present)
  React.useEffect(() => {
    if (initial.length && typeof initial.length === 'string') {
      const v = String(initial.length).replace(/km/i, '').trim();
      setLength(v);
    }
  }, []);
  // listen for pickedLocation merged params from MapPicker
  useEffect(() => {
    const applyPickedFromParams = (params?: any) => {
      const picked = params?.initial;
      if (picked && (typeof picked.latitude === 'number' || typeof picked.longitude === 'number')) {
        setLatitude(picked.latitude);
        setLongitude(picked.longitude);
        setMarker(typeof picked.latitude === 'number' && typeof picked.longitude === 'number' ? { latitude: picked.latitude, longitude: picked.longitude } : null);
        setLocation(picked.location || picked.address || '');
      }
    };

    // run once in case params already present on the current route
    applyPickedFromParams(route.params as any);

    // On focus, read the current navigation state and find this route's latest params (more robust than relying on route.params alone).
    const unsub = navigation.addListener('focus', () => {
      try {
        const state = navigation.getState();
        const current = state.routes.find(r => r.key === route.key) || state.routes[state.index];
        applyPickedFromParams((current as any).params);
      } catch (err) {
        // fallback to route.params if anything goes wrong
        applyPickedFromParams(route.params as any);
      }
    });
    return () => unsub();
  }, [navigation, route.key, route.params]);

  const editingId = (initial as any).id as number | undefined;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Please enter hike name';
    if (!location.trim()) e.location = 'Please enter location';
    if (!date || !String(date).trim()) e.date = 'Please pick a date';
    if (!String(length).trim()) e.length = 'Please enter length';
    if (!difficulty.trim()) e.difficulty = 'Please select difficulty';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onReview = () => {
    if (!validate()) return;
    navigation.navigate('ConfirmHike', {
      // store length as numeric string (no unit)
      hikeData: { name, location, date, parking, length: String(length).replace(/km/i, '').trim(), difficulty, description, trailType, photoUri, latitude, longitude },
      hikeId: editingId,
    });
  };

  const onDateChange = (_: any, selected?: Date) => {
    setShowDate(Platform.OS === 'ios');
    if (selected) {
      const s = selected.toISOString().slice(0, 10);
      setDate(s);
    }
  };

  const formatDateDisplay = (d: string) => {
    if (!d) return '';
    try {
      const dt = new Date(d);
      return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(dt);
    } catch {
      return d;
    }
  };

  const onLengthChange = (text: string) => {
    // allow only digits and dot and comma
    const cleaned = text.replace(/[^0-9.,]/g, '').replace(/,/g, '.');
    setLength(cleaned);
  };

  const onLengthBlur = () => {
    setLengthFocused(false);
    if (!length) return;
    const n = parseFloat(String(length).replace(/[^0-9.]/g, ''));
    if (!isNaN(n)) {
      // show as minimal decimals
      const fixed = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
      setLength(fixed);
    }
  };

  const onLengthFocus = () => setLengthFocused(true);

  const onMapPress = async (e: MapEvent) => {
    const { latitude: lat, longitude: lon } = e.nativeEvent.coordinate as any;
    setMarker({ latitude: lat, longitude: lon });
    setLatitude(lat);
    setLongitude(lon);
    setLocation('Resolving address...');
    setGeocoding(true);
    try {
      const { reverseGeocode } = await import('../utils/geocode');
      const addr = await reverseGeocode(lat, lon);
      if (addr) setLocation(addr);
      else setLocation(`${lat.toFixed(5)},${lon.toFixed(5)}`);
    } catch {
      setLocation(`${lat.toFixed(5)},${lon.toFixed(5)}`);
    } finally {
      setGeocoding(false);
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.containerInner, { paddingBottom: insets.bottom + 20 }]} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Name *</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Snowdon" placeholderTextColor="#999" />

      <Text style={styles.label}>Location *</Text>
      <View style={styles.locationRow}>
        <TextInput
          style={[styles.input, styles.locationInput]}
          value={location}
          onChangeText={setLocation}
          placeholder="Type location or tap pin to choose"
          placeholderTextColor="#999"
        />
        <TouchableOpacity
          onPress={() => navigation.navigate('MapPicker', { latitude: latitude, longitude: longitude, onPick: (picked: any) => {
            // apply pick directly when MapPicker calls back
            setLatitude(picked.latitude);
            setLongitude(picked.longitude);
            setMarker(typeof picked.latitude === 'number' && typeof picked.longitude === 'number' ? { latitude: picked.latitude, longitude: picked.longitude } : null);
            setLocation(picked.location || picked.address || '');
          } })}
          style={styles.locationIcon}
          hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
        >
          <Text style={styles.locationIconText}>📍</Text>
        </TouchableOpacity>
      </View>
      {/* show selected address more prominently */}
      {location ? <Text style={styles.selectedAddress}>Selected: {location}</Text> : null}
      {geocoding ? <Text style={styles.smallText}>Resolving address…</Text> : null}
      {marker ? <Text style={styles.smallText}>Lat: {marker.latitude.toFixed(5)}, Lon: {marker.longitude.toFixed(5)}</Text> : null}

      <Text style={styles.label}>Date *</Text>
      <TouchableOpacity onPress={() => setShowDate(true)}>
        <TextInput style={styles.input} value={formatDateDisplay(date)} editable={false} placeholder="Tap to pick date" placeholderTextColor="#999" />
      </TouchableOpacity>
      {errors.date ? <Text style={styles.error}>{errors.date}</Text> : null}
      {showDate && (
        <DateTimePicker value={date ? new Date(date) : new Date()} mode="date" display="default" onChange={onDateChange} />
      )}

      <Text style={styles.label}>Parking *</Text>
      <View style={styles.row}> 
        <Text style={styles.smallText}>{parking === 'Yes' ? 'Yes' : 'No'}</Text>
        <Switch value={parking === 'Yes'} onValueChange={(v) => setParking(v ? 'Yes' : 'No')} />
      </View>

      <Text style={styles.label}>Length *</Text>
      <TextInput
        style={styles.input}
        value={lengthFocused ? String(length) : (length ? `${length} km` : '')}
        onChangeText={onLengthChange}
        onFocus={onLengthFocus}
        onBlur={onLengthBlur}
        keyboardType="numeric"
        placeholder="e.g. 8"
        placeholderTextColor="#999"
      />
      {errors.length ? <Text style={styles.error}>{errors.length}</Text> : null}

      <Text style={styles.label}>Difficulty *</Text>
      <DifficultySelector value={difficulty} onChange={(v) => setDifficulty(v)} />
      {errors.difficulty ? <Text style={styles.error}>{errors.difficulty}</Text> : null}

  <Text style={styles.label}>Description</Text>
  <TextInput style={styles.input} value={description} onChangeText={setDescription} placeholder="Optional description" placeholderTextColor="#999" />

  <Text style={styles.label}>Trail Type</Text>
  <TextInput style={styles.input} value={trailType} onChangeText={setTrailType} placeholder="e.g. Loop, Out and back" placeholderTextColor="#999" />

  <Text style={styles.label}>Photo</Text>
  <ImagePickerField value={photoUri} onChange={(u) => setPhotoUri(u)} />

  <Button title="Review" onPress={onReview} />
      {showMap && (
        <View style={styles.mapOverlay}>
          <MapView
            style={styles.map}
            initialRegion={{ latitude: marker?.latitude || 37.78825, longitude: marker?.longitude || -122.4324, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
            onPress={onMapPress}
          >
            {marker ? <Marker coordinate={marker} /> : null}
          </MapView>
          <View style={styles.mapButtons}>
            <Button title="Confirm location" onPress={() => setShowMap(false)} />
            <Button title="Cancel" onPress={() => setShowMap(false)} />
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  scroll: { flex: 1 },
  containerInner: { padding: 16 },
  label: { marginBottom: 6, marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 8 },
  error: { color: '#b00020', marginTop: 4, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  smallText: { marginRight: 8 },
  pickerWrap: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginTop: 6 },
  mapOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  map: { width: '95%', height: '70%', borderRadius: 8 },
  mapButtons: { flexDirection: 'row', justifyContent: 'space-around', width: '95%', marginTop: 12 }
  ,selectedAddress: { marginTop: 8, fontStyle: 'italic', color: '#333' }
  ,locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 }
  ,locationInput: { flex: 1, marginRight: 8 }
  ,locationIcon: { padding: 8, justifyContent: 'center', alignItems: 'center' }
  ,locationIconText: { fontSize: 20 }
});

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, MapEvent } from 'react-native-maps';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { reverseGeocode } from '../utils/geocode';

type Props = NativeStackScreenProps<RootStackParamList, 'MapPicker'>;

export default function MapPickerScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const initialLat = (route.params as any)?.latitude as number | undefined;
  const initialLon = (route.params as any)?.longitude as number | undefined;
  const [marker, setMarker] = useState<{ latitude: number; longitude: number } | null>(
    initialLat && initialLon ? { latitude: initialLat, longitude: initialLon } : null
  );
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const mapRef = useRef<any>(null);
  const [region, setRegion] = useState<{ latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }>(
    { latitude: marker?.latitude || 37.78825, longitude: marker?.longitude || -122.4324, latitudeDelta: 0.01, longitudeDelta: 0.01 }
  );

  // react-native-maps typing can be awkward for refs in our TS setup — use a cast helper in JSX below
  const AnyMapView: any = MapView;

  // Try to load react-native-permissions at runtime. If it's not installed, we'll fall back to the navigator geolocation flow.
  let RNPermissions: any = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    RNPermissions = require('react-native-permissions');
  } catch {
    RNPermissions = null;
  }

  // On mount try to focus to device current location (permission permitting). If the parent provided an initial lat/lon we keep that as marker.
  useEffect(() => {
    let mounted = true;
    const tryGetLocation = () => {
      try {
        const geo = (globalThis as any)?.navigator?.geolocation;
        if (!geo || typeof geo.getCurrentPosition !== 'function') return;
        geo.getCurrentPosition(
          (pos: any) => {
            if (!mounted) return;
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            const r = { latitude: lat, longitude: lon, latitudeDelta: 0.01, longitudeDelta: 0.01 };
            setRegion(r);
            // animate map to the obtained region
            if (mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
              try { mapRef.current.animateToRegion(r, 500); } catch { /* ignore */ }
            }
            // if no explicit marker provided by params, set marker to current location so user sees current position
            if (!marker) {
              setMarker({ latitude: lat, longitude: lon });
              // reverse geocode the current location
                (async () => {
                  setLoading(true);
                  try {
                    const addr = await reverseGeocode(lat, lon);
                    if (addr) setAddress(addr);
                  } catch { }
                  setLoading(false);
                })();
            }
          },
            (_err: any) => { /* permission denied or other error — keep default region */ },
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
        );
        } catch {
          // ignore — geolocation may not be available in this environment
        }
    };
      tryGetLocation();
      return () => { mounted = false; };
    }, [marker]);

    const centerToCurrent = async () => {
      // recenters the map to device location; uses react-native-permissions when available for clearer prompts
      setLocating(true);
      try {
        let allow = false;
        if (RNPermissions) {
          try {
            const PERMS = RNPermissions.PERMISSIONS || RNPermissions.PERMISSIONS || {};
            const RESULTS = RNPermissions.RESULTS || RNPermissions.RESULTS || {};
            const permissionName = Platform.OS === 'android' ? (PERMS.ANDROID?.ACCESS_FINE_LOCATION || PERMS.ANDROID?.ACCESS_COARSE_LOCATION) : (PERMS.IOS?.LOCATION_WHEN_IN_USE || PERMS.IOS?.LOCATION_ALWAYS);
            if (permissionName) {
              const status = await RNPermissions.check(permissionName);
              if (status === (RESULTS.GRANTED || 'granted')) allow = true;
              else {
                const req = await RNPermissions.request(permissionName);
                allow = req === (RESULTS.GRANTED || 'granted');
              }
            }
          } catch {
            // permissions helper failed — we'll fallback to native geolocation which may trigger the system prompt
            allow = true;
          }
        } else {
          // no permissions lib — proceed and let the platform prompt
          allow = true;
        }

        if (!allow) {
          // user denied; we won't attempt to get position
          setLocating(false);
          return;
        }

        const geo = (globalThis as any)?.navigator?.geolocation;
        if (!geo || typeof geo.getCurrentPosition !== 'function') {
          setLocating(false);
          return;
        }

        geo.getCurrentPosition(
          async (pos: any) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            const r = { latitude: lat, longitude: lon, latitudeDelta: 0.01, longitudeDelta: 0.01 };
            setRegion(r);
            if (mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
              try { mapRef.current.animateToRegion(r, 400); } catch { }
            }
            // only set marker if none present
            if (!marker) {
              setMarker({ latitude: lat, longitude: lon });
              setLoading(true);
              try {
                const addr = await reverseGeocode(lat, lon);
                if (addr) setAddress(addr);
              } catch { }
              setLoading(false);
            }
            setLocating(false);
          },
          (_err: any) => { setLocating(false); },
          { enableHighAccuracy: true, timeout: 7000, maximumAge: 5000 }
        );
      } catch {
        setLocating(false);
      }
    };

  const onPress = async (e: MapEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate as any;
    setMarker({ latitude, longitude });
    setAddress(null);
    setLoading(true);
    try {
      const addr = await reverseGeocode(latitude, longitude);
      setAddress(addr);
    } finally {
      setLoading(false);
    }
  };

  const onConfirm = () => {
    if (!marker) return;
    const pick = { location: address || `${marker.latitude.toFixed(5)},${marker.longitude.toFixed(5)}`, latitude: marker.latitude, longitude: marker.longitude };

    // If AddHike passed an onPick callback (non-serializable param), call it directly and return.
    const onPick = (route.params as any)?.onPick as ((p: any) => void) | undefined;
    if (onPick && typeof onPick === 'function') {
      try {
        onPick(pick);
      } catch (err) {
        console.error('MapPicker onPick callback error', err);
      }
      navigation.goBack();
      return;
    }

    // Fallback: navigate to AddHike with the picked params, then go back.
    navigation.navigate('AddHike', { initial: pick });
    setTimeout(() => navigation.goBack(), 50);
  };

  return (
    <View style={styles.container}>
      <AnyMapView ref={(r: any) => (mapRef.current = r)} style={styles.map} initialRegion={region} onPress={onPress}>
        {marker ? <Marker coordinate={marker} /> : null}
      </AnyMapView>
      <TouchableOpacity style={(styles as any).myLocationButton} onPress={centerToCurrent} hitSlop={{ top: 12, left: 12, right: 12, bottom: 12 }} accessibilityLabel="Center to my location">
        {locating ? <ActivityIndicator color="#fff" /> : <Text style={(styles as any).myLocationText}>📍</Text>}
      </TouchableOpacity>
      <View style={[styles.info, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
        <TextInput style={styles.input} editable={false} value={address ?? (marker ? `${marker.latitude.toFixed(5)},${marker.longitude.toFixed(5)}` : '')} placeholder="Tap map to pick location" placeholderTextColor="#999" />
        <View style={styles.rowButtons}>
          <TouchableOpacity
            onPress={onConfirm}
            activeOpacity={0.8}
            style={[styles.actionButton, !marker ? styles.disabledButton : null]}
            accessibilityState={{ disabled: !marker }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[styles.actionText, !marker ? styles.disabledText : null]}>Confirm</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.actionButton} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.actionText}>Cancel</Text>
          </TouchableOpacity>
        </View>
        {marker ? <Text style={styles.coordText}>Lat: {marker.latitude.toFixed(5)}, Lon: {marker.longitude.toFixed(5)}</Text> : null}
      </View>
      {loading ? <View style={styles.loading}><Text>Resolving address…</Text></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  info: { padding: 12, backgroundColor: '#fff' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 8, marginBottom: 8 },
  rowButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  actionButton: { flex: 1, paddingVertical: 10, marginHorizontal: 6, backgroundColor: '#2f95dc', borderRadius: 8, alignItems: 'center' },
  disabledButton: { backgroundColor: '#ddd' },
  actionText: { color: '#fff', fontWeight: '700' },
  disabledText: { color: '#777' },
  coordText: { marginTop: 8, color: '#444', fontSize: 12 },
  loading: { position: 'absolute', top: 12, left: 12, padding: 6, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 6 }
});

// floating my-location button styles
const extraStyles = StyleSheet.create({
  myLocationButton: { position: 'absolute', right: 16, bottom: 22, backgroundColor: '#2f95dc', width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  myLocationText: { color: '#fff', fontSize: 20 }
});

// merge the extra styles into main styles object to keep existing references working
Object.assign(styles, extraStyles);

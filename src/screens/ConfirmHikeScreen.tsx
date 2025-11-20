import React, { useEffect, useState } from 'react';
import { View, Text, Button, StyleSheet, Image, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { getDB } from '../db/db';

type Props = NativeStackScreenProps<RootStackParamList, 'ConfirmHike'>;

export default function ConfirmHikeScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const hikeId = route.params?.hikeId;
  const hikeData = route.params?.hikeData;
  const DEFAULT_IMAGE = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII=' };
  const [counts, setCounts] = useState({ observations: 0 });

  useEffect(() => {
    (async () => {
      if (hikeId) {
        const db = await getDB();
        const res = await db.executeSql('SELECT COUNT(*) as c FROM observations WHERE hikeId = ?', [hikeId]);
        const c = res[0].rows.item(0).c;
        setCounts({ observations: c });
      }
    })();
  }, [hikeId]);

  const saveHike = async () => {
    if (!hikeData) return;
    const db = await getDB();
    if (route.params?.hikeId) {
      // update existing
      await db.executeSql(
        'UPDATE hikes SET name=?, location=?, date=?, parking=?, length=?, difficulty=?, description=?, trailType=?, photoUri=?, latitude=?, longitude=? WHERE id=?',
        [
          hikeData.name,
          hikeData.location,
          hikeData.date,
          hikeData.parking,
          hikeData.length,
          hikeData.difficulty,
          hikeData.description || null,
          hikeData.trailType || null,
          hikeData.photoUri || null,
          (hikeData as any).latitude || null,
          (hikeData as any).longitude || null,
          route.params.hikeId,
        ]
      );
      // After updating, go to Home. Observations are added from hike detail screen.
      navigation.navigate('Home');
    } else {
      const res = await db.executeSql(
        'INSERT INTO hikes (name, location, date, parking, length, difficulty, description, trailType, photoUri, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          hikeData.name,
          hikeData.location,
          hikeData.date,
          hikeData.parking,
          hikeData.length,
          hikeData.difficulty,
          hikeData.description || null,
          hikeData.trailType || null,
          hikeData.photoUri || null,
          (hikeData as any).latitude || null,
          (hikeData as any).longitude || null,
        ]
      );
      // Navigate to observations for the newly created hike
      const insertedId = res[0].insertId;
      navigation.navigate('Home');
    }
  };

  if (hikeData) {
    return (
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 20 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Review Hike</Text>
        {/* show provided photo or a tiny embedded default placeholder */}
        <Image source={hikeData.photoUri ? { uri: hikeData.photoUri } : DEFAULT_IMAGE} style={styles.photo} />
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{hikeData.name}</Text>

        <Text style={styles.label}>Location</Text>
        <Text style={styles.value}>{hikeData.location}</Text>
        { (hikeData as any).latitude !== undefined && (hikeData as any).longitude !== undefined ? (
          <Text style={styles.valueSmall}>Lat: {(hikeData as any).latitude.toFixed ? (hikeData as any).latitude.toFixed(5) : (hikeData as any).latitude}, Lon: {(hikeData as any).longitude.toFixed ? (hikeData as any).longitude.toFixed(5) : (hikeData as any).longitude}</Text>
        ) : null}

        <Text style={styles.label}>Date</Text>
        <Text style={styles.value}>{formatDateDisplay(hikeData.date)}</Text>

        <Text style={styles.label}>Parking</Text>
        <Text style={styles.value}>{hikeData.parking}</Text>

        <Text style={styles.label}>Length</Text>
        <Text style={styles.value}>{formatLength(hikeData.length)}</Text>

        <Text style={styles.label}>Difficulty</Text>
        <Text style={styles.value}>{hikeData.difficulty}</Text>

        {hikeData.description ? (
          <>
            <Text style={styles.label}>Description</Text>
            <Text style={styles.value}>{hikeData.description}</Text>
          </>
        ) : null}

        {hikeData.trailType ? (
          <>
            <Text style={styles.label}>Trail Type</Text>
            <Text style={styles.value}>{hikeData.trailType}</Text>
          </>
        ) : null}

        <View style={styles.spacer} />
        <Button title="Save Hike" onPress={saveHike} />
      </ScrollView>
    );
  }

  function formatDateDisplay(d?: string) {
    if (!d) return '';
    try {
      const dt = new Date(d);
      return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(dt);
    } catch {
      return d;
    }
  }

  function formatLength(l?: string) {
    if (!l) return '';
    const n = parseFloat(String(l).replace(/[^0-9.]/g, ''));
    if (isNaN(n)) return l;
    return `${n}${Number.isInteger(n) ? '' : ''} km`;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Confirm Hike</Text>
      <Text style={styles.value}>Observations: {counts.observations}</Text>
      <Button title="Done" onPress={() => navigation.navigate('Home')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  heading: { fontSize: 20, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  photo: { width: '100%', height: 200, borderRadius: 8, marginBottom: 12 },
  label: { fontSize: 12, color: '#666', marginTop: 8 },
  value: { fontSize: 16, color: '#111', marginTop: 4 },
  valueSmall: { fontSize: 12, color: '#444', marginTop: 4 },
  spacer: { height: 12 },
});

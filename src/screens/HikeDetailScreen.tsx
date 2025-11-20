import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Image, Button, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { getDB } from '../db/db';

type Props = NativeStackScreenProps<RootStackParamList, 'HikeDetail'>;

export default function HikeDetailScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const hikeId = route.params?.hikeId;
  const [hike, setHike] = useState<any | null>(null);
  const [observations, setObservations] = useState<any[]>([]);

  useEffect(() => {
    // Fetch hike details
    (async () => {
      if (!hikeId) return;
      const db = await getDB();
      const res = await db.executeSql('SELECT * FROM hikes WHERE id = ?', [hikeId]);
      if (res[0].rows.length > 0) setHike(res[0].rows.item(0));
    })();
  }, [hikeId]);

  const loadObservations = useCallback(async () => {
    if (!hikeId) return;
    const db = await getDB();
    // Fetch observations for the hike
    const res = await db.executeSql('SELECT * FROM observations WHERE hikeId = ? ORDER BY id DESC', [hikeId]);
    const rows = res[0].rows;
    const out: any[] = [];
    for (let i = 0; i < rows.length; i++) out.push(rows.item(i));
    setObservations(out);
  }, [hikeId]);

  useFocusEffect(
    useCallback(() => {
      loadObservations();
    }, [loadObservations])
  );

  if (!hike) return (
    <View style={styles.container}><Text>Loading…</Text></View>
  );

  const renderHeader = () => (
    <View>
      {hike.photoUri ? <Image source={{ uri: hike.photoUri }} style={styles.photo} /> : null}
      <Text style={styles.label}>Name</Text>
      <Text style={styles.value}>{hike.name}</Text>

      <Text style={styles.label}>Location</Text>
      <Text style={styles.value}>{hike.location}</Text>

      <Text style={styles.label}>Date</Text>
      <Text style={styles.value}>{hike.date}</Text>

      <Text style={styles.label}>Length</Text>
      <Text style={styles.value}>{hike.length} km</Text>

      <Text style={styles.label}>Difficulty</Text>
      <Text style={styles.value}>{hike.difficulty}</Text>

      <View style={styles.spacer} />
      <Button title="Add Observation" onPress={() => navigation.navigate('Observations', { hikeId: hike.id })} />

      <Text style={styles.sectionLabel}>Observations</Text>
    </View>
  );

  return (
    <FlatList
      data={observations}
      keyExtractor={(i) => String(i.id)}
      contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 20 }]}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={<View><Text style={styles.small}>No observations yet.</Text></View>}
      renderItem={({ item }) => (
        <View style={styles.obsRow}>
          <TouchableOpacity style={styles.obsContent} onPress={() => navigation.navigate('ObservationDetail', { observationId: item.id })}>
            <Text style={styles.itemText}>{item.observation}</Text>
            <Text style={styles.small}>{new Date(item.time || item.createdAt).toLocaleString()}</Text>
          </TouchableOpacity>
          <View style={styles.obsActions}>
            <Button title="Delete" color="#c00" onPress={() => {
              Alert.alert('Delete', 'Delete this observation?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: async () => {
                  const db = await getDB();
                  await db.executeSql('DELETE FROM observations WHERE id = ?', [item.id]);
                  await loadObservations();
                } }
              ]);
            }} />
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  photo: { width: '100%', height: 220, borderRadius: 8, marginBottom: 12 },
  label: { fontSize: 12, color: '#666', marginTop: 10 },
  value: { fontSize: 16, color: '#111', marginTop: 4 },
  spacer: { height: 12 },
  sectionLabel: { fontSize: 12, color: '#666', marginTop: 16 },
  small: { fontSize: 12, color: '#666', marginTop: 4 },
  obsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: '#eee' },
  obsContent: { flex: 1 },
  obsActions: { width: 80, paddingLeft: 8 },
  itemText: { fontSize: 14, fontWeight: '500' },
});

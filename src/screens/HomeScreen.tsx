import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import HikeCard from '../components/HikeCard';
import { initDB, getDB } from '../db/db';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [hikes, setHikes] = useState<Array<{ id: number; title: string; date?: string; location?: string; photoUri?: string }>>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      await initDB();
      await loadHikes();
    })();
  }, []);

  // reload when the screen gains focus (e.g., after adding a hike)
  useFocusEffect(
    React.useCallback(() => {
      loadHikes(query);
    }, [query])
  );

  const loadHikes = async (q?: string) => {
    const db = await getDB();
    let res;
    if (q && q.trim()) {
      const like = `%${q.trim()}%`;
      res = await db.executeSql('SELECT id, name as title, date, location, photoUri FROM hikes WHERE name LIKE ? ORDER BY id DESC', [like]);
    } else {
      res = await db.executeSql('SELECT id, name as title, date, location, photoUri FROM hikes ORDER BY id DESC');
    }
    const rows = res[0].rows;
    const out: any[] = [];
    for (let i = 0; i < rows.length; i++) out.push(rows.item(i));
    setHikes(out);
  };

  const onDelete = (id: number) => {
    Alert.alert('Delete', 'Delete this hike?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const db = await getDB();
        await db.executeSql('DELETE FROM hikes WHERE id = ?', [id]);
        await loadHikes(query);
      } }
    ]);
  };

  const onEdit = async (id: number) => {
    const db = await getDB();
    const res = await db.executeSql('SELECT * FROM hikes WHERE id = ?', [id]);
    if (res[0].rows.length > 0) {
      const row = res[0].rows.item(0);
      navigation.navigate('AddHike', { initial: { id: row.id, name: row.name, location: row.location, date: row.date, parking: row.parking, length: row.length, difficulty: row.difficulty, description: row.description, trailType: row.trailType, photoUri: row.photoUri || null, latitude: row.latitude || null, longitude: row.longitude || null } });
    }
  };

  const onDeleteAll = () => {
    if (hikes.length === 0) {
      Alert.alert('No Hikes', 'There are no hikes to delete.');
      return;
    }
    Alert.alert(
      'Delete All Hikes',
      `Are you sure you want to delete all ${hikes.length} hike(s)? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete All', style: 'destructive', onPress: async () => {
          const db = await getDB();
          await db.executeSql('DELETE FROM hikes');
          await db.executeSql('DELETE FROM observations');
          await loadHikes(query);
          Alert.alert('Success', 'All hikes have been deleted.');
        } }
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>M-Hike</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search hikes by name"
          placeholderTextColor="#999"
          returnKeyType="search"
          onSubmitEditing={() => loadHikes(query)}
        />
        <TouchableOpacity style={styles.searchButton} onPress={() => loadHikes(query)}>
          <Text style={styles.searchButtonText}>Search</Text>
        </TouchableOpacity>
      </View>

      {/* Delete All button below search */}
      <View style={styles.deleteAllRow}>
        <TouchableOpacity style={styles.deleteAllButton} onPress={onDeleteAll}>
          <Text style={styles.deleteAllIcon}>🗑️</Text>
          <Text style={styles.deleteAllText}>Delete All Hikes</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
        data={hikes}
        keyExtractor={(i) => String(i.id)}
        renderItem={({ item }) => (
          <View style={styles.rowItem}>
            <HikeCard
              title={item.title}
              date={item.date}
              location={item.location}
              photoUri={item.photoUri}
              onPress={() => navigation.navigate('HikeDetail', { hikeId: item.id })}
              onEdit={() => onEdit(item.id)}
              onDelete={() => onDelete(item.id)}
            />
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No hikes yet — add one.</Text>}
      />

      <TouchableOpacity style={[styles.fab, { bottom: insets.bottom + 24 }]} onPress={() => navigation.navigate('AddHike')} activeOpacity={0.8}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 16, paddingBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#333' },
  heading: { fontSize: 22, fontWeight: '700' },
  empty: { padding: 16, textAlign: 'center', color: '#666' },
  searchRow: { flexDirection: 'row', paddingHorizontal: 16, alignItems: 'center', marginBottom: 8 },
  searchInput: { flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 12, marginRight: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e6e6e6', fontSize: 16, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4, elevation: 2 },
  searchButton: { backgroundColor: '#eee', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  searchButtonText: { color: '#333', fontWeight: '600' },
  deleteAllRow: { paddingHorizontal: 16, marginBottom: 12 },
  deleteAllButton: { backgroundColor: '#ffecec', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ffcccc' },
  deleteAllIcon: { fontSize: 18, marginRight: 8 },
  deleteAllText: { color: '#c00', fontWeight: '600', fontSize: 15 },
  listContent: { paddingBottom: 32, paddingTop: 8 },
  rowItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  actions: { width: 110, paddingLeft: 12, justifyContent: 'center', alignItems: 'flex-end' },
  actionBtn: { backgroundColor: '#f2f2f2', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6, marginBottom: 8 },
  actionText: { color: '#333', fontWeight: '600' },
  deleteBtn: { backgroundColor: '#ffecec' },
  deleteText: { color: '#c00' },
  flex: { flex: 1 },
  spacer: { height: 8 },
  fab: { position: 'absolute', right: 18, backgroundColor: '#1e90ff', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 6 },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 28 },
});


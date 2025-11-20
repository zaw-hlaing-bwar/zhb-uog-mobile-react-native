import React, { useState } from 'react';
import { View, Text, Button, StyleSheet, TextInput, Alert, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { getDB } from '../db/db';
import ImagePickerField from '../components/ImagePickerField';

type Props = NativeStackScreenProps<RootStackParamList, 'Observations'>;

export default function ObservationsScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const hikeId = route.params?.hikeId;
  const [observationText, setObservationText] = useState('');
  const [comments, setComments] = useState('');
  const [image, setImage] = useState<string | undefined>();
  // timestamp is recorded automatically; show non-editable current time
  const [when] = useState<Date>(new Date());

  const onAdd = async () => {
    if (!observationText.trim()) {
      Alert.alert('Validation', 'Please enter an observation');
      return;
    }
    const db = await getDB();
    await db.executeSql(
      'INSERT INTO observations (hikeId, observation, time, comments, imageUri, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      [hikeId, observationText.trim(), when.toISOString(), comments || null, image || null, new Date().toISOString()]
    );
    // after adding, go back to HikeDetail where the list is shown
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
      <View style={styles.addRow}>
        <TextInput style={styles.input} value={observationText} onChangeText={setObservationText} placeholder="Observation (required)" placeholderTextColor="#999" />
        <TextInput style={styles.input} value={comments} onChangeText={setComments} placeholder="Additional comments (optional)" placeholderTextColor="#999" />
        <View style={{ marginBottom: 8 }}>
          <Text style={styles.small}>{new Date(when).toLocaleString()} (auto)</Text>
        </View>
        <View style={styles.separator} />
        <View style={{ marginBottom: 8 }}>
          <ImagePickerField value={image} onChange={setImage} />
        </View>
        <Button title="Add Observation" onPress={onAdd} />
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  addRow: { marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 8, borderRadius: 8, marginBottom: 8 },
  item: { padding: 12, borderBottomWidth: 1, borderColor: '#eee' },
  itemText: { fontSize: 14 },
  small: { fontSize: 12, color: '#666', marginTop: 4 },
  separator: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
});

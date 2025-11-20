import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TextInput, Button, Alert, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';
import { RootStackParamList } from '../../App';
import { getDB } from '../db/db';
import ImagePickerField from '../components/ImagePickerField';

type Props = NativeStackScreenProps<RootStackParamList, 'ObservationDetail'>;

export default function ObservationDetailScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const observationId = route.params?.observationId;
  const [obs, setObs] = useState<any | null>(null);
  const [editing, setEditing] = useState(false);
  const [observationText, setObservationText] = useState('');
  const [comments, setComments] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [when, setWhen] = useState<Date>(new Date());
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    (async () => {
      if (!observationId) return;
      const db = await getDB();
      const res = await db.executeSql('SELECT * FROM observations WHERE id = ?', [observationId]);
      if (res[0].rows.length) {
        const r = res[0].rows.item(0);
        setObs(r);
        setObservationText(r.observation || '');
        setComments(r.comments || '');
        setImage(r.imageUri || undefined);
        setWhen(r.time ? new Date(r.time) : new Date());
      }
    })();
  }, [observationId]);

  if (!obs) return <View style={styles.container}><Text>Not found</Text></View>;

  const startEdit = () => setEditing(true);

  const onSave = async () => {
    if (!observationText.trim()) {
      Alert.alert('Validation', 'Observation is required');
      return;
    }
    const db = await getDB();
    await db.executeSql('UPDATE observations SET observation = ?, time = ?, comments = ?, imageUri = ? WHERE id = ?', [observationText.trim(), when.toISOString(), comments || null, image || null, observationId]);
    setEditing(false);
    navigation.goBack();
  };

  const onDelete = () => {
    Alert.alert('Delete', 'Delete this observation?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const db = await getDB();
        await db.executeSql('DELETE FROM observations WHERE id = ?', [observationId]);
        navigation.goBack();
      } }
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
      {!editing ? (
        <View>
          <Text style={styles.label}>Observation</Text>
          <Text style={styles.value}>{obs.observation}</Text>
          <Text style={styles.label}>Time</Text>
          <Text style={styles.value}>{new Date(obs.time || obs.createdAt).toLocaleString()}</Text>
          <Text style={styles.label}>Comments</Text>
          <Text style={styles.value}>{obs.comments}</Text>
          {obs.imageUri ? <Image source={{ uri: obs.imageUri }} style={styles.image} /> : null}
          <View style={{ height: 12 }} />
          <Button title="Edit" onPress={startEdit} />
          <View style={{ height: 8 }} />
          <Button title="Delete" color="#c00" onPress={onDelete} />
        </View>
      ) : (
        <View>
          <TextInput style={styles.input} value={observationText} onChangeText={setObservationText} placeholder="Observation" placeholderTextColor="#999" />
          <TextInput style={styles.input} value={comments} onChangeText={setComments} placeholder="Additional comments" placeholderTextColor="#999" />
          <Button title={new Date(when).toLocaleString()} onPress={() => setShowPicker(true)} />
          {showPicker && (
            <DateTimePicker
              value={when}
              mode="datetime"
              display="default"
              onChange={(_e, d) => {
                try {
                  if (Platform.OS === 'ios') {
                    setShowPicker(true);
                  } else {
                    // slight delay to avoid racing with native dialog dismiss
                    setTimeout(() => setShowPicker(false), 50);
                  }
                  if (d) setWhen(d);
                } catch (err) {
                  // eslint-disable-next-line no-console
                  console.warn('DateTimePicker onChange caught', err);
                  setShowPicker(false);
                }
              }}
            />
          )}
          <View style={{ height: 8 }} />
          <ImagePickerField value={image} onChange={setImage} />
          <View style={{ height: 12 }} />
          <Button title="Save" onPress={onSave} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  label: { fontSize: 12, color: '#666', marginTop: 8 },
  value: { fontSize: 16, color: '#111', marginTop: 4 },
  image: { width: '100%', height: 240, borderRadius: 8, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 8, borderRadius: 8, marginBottom: 8 },
});

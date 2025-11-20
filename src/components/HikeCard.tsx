import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';

type Props = {
  title: string;
  date?: string;
  location?: string;
  photoUri?: string | null;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function HikeCard({ title, date, location, photoUri, onPress, onEdit, onDelete }: Props) {
  const DEFAULT_IMAGE = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII=' };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      {/* show provided photo if present, otherwise use a small embedded default png (transparent) with thumb backgroundColor */}
      <Image source={photoUri ? { uri: photoUri } : DEFAULT_IMAGE} style={styles.thumb} />
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        {location ? (
          <Text style={styles.location} numberOfLines={1} ellipsizeMode="tail">{location}</Text>
        ) : null}
        {date ? <Text style={styles.date}>{date}</Text> : null}

        <View style={styles.actionsRow}>
          {onEdit ? (
            <TouchableOpacity style={styles.iconBtn} onPress={(e) => { e.stopPropagation && e.stopPropagation(); onEdit(); }}>
              <Text style={styles.iconText}>✏️</Text>
              <Text style={styles.btnText}>Edit</Text>
            </TouchableOpacity>
          ) : null}
          {onDelete ? (
            <TouchableOpacity style={[styles.iconBtn, styles.deleteIconBtn]} onPress={(e) => { e.stopPropagation && e.stopPropagation(); onDelete(); }}>
              <Text style={styles.iconText}>🗑️</Text>
              <Text style={[styles.btnText, styles.deleteBtnText]}>Delete</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    marginVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  thumb: { width: 64, height: 64, borderRadius: 8, marginRight: 12, backgroundColor: '#eee' },
  content: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: '#111' },
  location: { fontSize: 12, color: '#666', marginTop: 4, flexShrink: 1 },
  date: { fontSize: 12, color: '#888', marginTop: 6 },
  actionsRow: { flexDirection: 'row', marginTop: 10, gap: 8 },
  iconBtn: { backgroundColor: '#f5f5f5', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', flexDirection: 'row', alignItems: 'center', gap: 6 },
  deleteIconBtn: { backgroundColor: '#ffecec', borderColor: '#ffcccc' },
  iconText: { fontSize: 16 },
  btnText: { fontSize: 13, fontWeight: '600', color: '#333' },
  deleteBtnText: { color: '#c00' },
});

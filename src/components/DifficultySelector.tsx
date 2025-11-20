import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';

type Props = {
  value: string;
  onChange: (v: string) => void;
};

const OPTIONS = ['Easy', 'Moderate', 'Hard'];

export default function DifficultySelector({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => (
        <TouchableOpacity
          key={opt}
          style={[styles.button, value === opt ? styles.selected : null]}
          onPress={() => onChange(opt)}
        >
          <Text style={[styles.text, value === opt ? styles.selectedText : null]}>{opt}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  button: {
    flex: 1,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  selected: { backgroundColor: '#2f95dc', borderColor: '#2f95dc' },
  text: { color: '#333', fontWeight: '600' },
  selectedText: { color: '#fff' },
});

import React, { useState } from 'react';
import { View, Button, Image, StyleSheet, TouchableOpacity, Text, Modal, Dimensions } from 'react-native';
import { launchCamera, launchImageLibrary, Asset } from 'react-native-image-picker';

type Props = {
  value?: string | null;
  onChange: (uri?: string) => void;
};

export default function ImagePickerField({ value, onChange }: Props) {
  const [previewVisible, setPreviewVisible] = useState(false);
  const pickImage = async () => {
    const res = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
    const asset: Asset | undefined = res.assets && res.assets[0];
    if (asset && asset.uri) onChange(asset.uri);
  };

  const takePhoto = async () => {
    const res = await launchCamera({ mediaType: 'photo', quality: 0.8 });
    const asset: Asset | undefined = res.assets && res.assets[0];
    if (asset && asset.uri) onChange(asset.uri);
  };

  const removePhoto = () => {
    onChange(undefined);
  };

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.previewWrap}
        activeOpacity={0.8}
        onPress={() => { if (value) setPreviewVisible(true); else takePhoto(); }}
        accessibilityLabel={value ? 'View photo' : 'Take photo'}
      >
        {value ? (
          <Image source={{ uri: value }} style={styles.preview} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>No photo</Text>
            <Text style={styles.placeholderSub}>Tap to add</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.buttons}>
        <View style={styles.buttonRow}>
          <Button title={value ? 'Change' : 'Choose'} onPress={pickImage} />
          <Button title="Camera" onPress={takePhoto} />
        </View>
        {value ? (
          <View style={styles.removeRow}>
            <Button title="Remove" color="#c00" onPress={removePhoto} />
          </View>
        ) : null}
      </View>

      <Modal visible={previewVisible} transparent={false} animationType="fade" onRequestClose={() => setPreviewVisible(false)}>
        <TouchableOpacity style={styles.modalWrap} onPress={() => setPreviewVisible(false)} activeOpacity={1}>
          {value ? (
            <Image source={{ uri: value }} style={styles.fullImage} resizeMode="contain" />
          ) : null}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { margin: 12, flexDirection: 'row', alignItems: 'flex-start' },
  previewWrap: { width: 120, height: 80, borderRadius: 8, overflow: 'hidden', backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center' },
  preview: { width: '100%', height: '100%' },
  placeholder: { justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#666', fontWeight: '600' },
  placeholderSub: { color: '#999', fontSize: 12 },
  buttons: { marginLeft: 12, flex: 1, justifyContent: 'space-between' },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between' },
  removeRow: { marginTop: 8 },
  modalWrap: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  fullImage: { width: Dimensions.get('window').width, height: Dimensions.get('window').height },
});

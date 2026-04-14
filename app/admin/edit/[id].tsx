import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getProductById, saveImageToLocal, updateProduct } from '@/services/storage';

const CATEGORIES = ['Хүнс', 'Ундаа', 'Цайны газар', 'Цэвэрлэгч', 'Гоо сайхан', 'Хүүхдийн', 'Бусад'];
const UNITS = ['ширхэг', 'кг', 'г', 'л', 'мл', 'сав', 'хайрцаг'];

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [originalImageUri, setOriginalImageUri] = useState<string | undefined>();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageChanged, setImageChanged] = useState(false);
  const [form, setForm] = useState({
    barcode: '',
    name: '',
    price: '',
    unit: UNITS[0],
    category: CATEGORIES[0],
    description: '',
  });

  useEffect(() => {
    getProductById(id).then((p) => {
      if (p) {
        setForm({
          barcode: p.barcode,
          name: p.name,
          price: String(p.price),
          unit: p.unit,
          category: p.category,
          description: p.description,
        });
        setOriginalImageUri(p.imageUri);
        setImageUri(p.imageUri ?? null);
      }
      setLoading(false);
    });
  }, [id]);

  function set(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setImageChanged(true);
    }
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Камерын зөвшөөрөл хэрэгтэй');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setImageChanged(true);
    }
  }

  async function handleSave() {
    if (!form.barcode.trim() || !form.name.trim() || !form.price.trim()) {
      Alert.alert('Анхааруулга', 'Barcode, нэр, үнэ заавал оруулна уу');
      return;
    }
    const price = parseFloat(form.price);
    if (isNaN(price) || price < 0) {
      Alert.alert('Анхааруулга', 'Үнэ зөв оруулна уу');
      return;
    }
    setSaving(true);
    try {
      let savedImage: string | undefined = originalImageUri;
      if (imageChanged) {
        if (imageUri) {
          try {
            savedImage = await saveImageToLocal(imageUri);
          } catch {
            savedImage = imageUri;
          }
        } else {
          savedImage = undefined;
        }
      }
      await updateProduct(id, {
        barcode: form.barcode.trim(),
        name: form.name.trim(),
        price,
        unit: form.unit,
        category: form.category,
        description: form.description.trim(),
        imageUri: savedImage,
      });
      router.back();
    } catch (e: any) {
      Alert.alert('Алдаа', e?.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

        <Pressable style={styles.imagePicker} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.imagePreview} contentFit="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imageIcon}>📷</Text>
              <Text style={styles.imageHint}>Зураг сонгох</Text>
            </View>
          )}
        </Pressable>
        <View style={styles.imageButtons}>
          <Pressable style={styles.imageBtn} onPress={pickImage}>
            <Text style={styles.imageBtnText}>Галерей</Text>
          </Pressable>
          <Pressable style={styles.imageBtn} onPress={takePhoto}>
            <Text style={styles.imageBtnText}>Камер</Text>
          </Pressable>
          {imageUri && (
            <Pressable
              style={[styles.imageBtn, styles.imageBtnRemove]}
              onPress={() => { setImageUri(null); setImageChanged(true); }}>
              <Text style={[styles.imageBtnText, { color: '#C62828' }]}>Устгах</Text>
            </Pressable>
          )}
        </View>

        <FormField label="Barcode *" value={form.barcode} onChangeText={(v) => set('barcode', v)} placeholder="EAN13, UPC..." keyboardType="numeric" />
        <FormField label="Нэр *" value={form.name} onChangeText={(v) => set('name', v)} placeholder="Барааны нэр" />
        <FormField label="Үнэ ₮ *" value={form.price} onChangeText={(v) => set('price', v)} placeholder="0" keyboardType="numeric" />

        <Text style={styles.label}>Хэмжих нэгж</Text>
        <View style={styles.chips}>
          {UNITS.map((u) => (
            <Pressable
              key={u}
              style={[styles.chip, form.unit === u && styles.chipActive]}
              onPress={() => set('unit', u)}>
              <Text style={[styles.chipText, form.unit === u && styles.chipTextActive]}>{u}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Ангилал</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c}
              style={[styles.chip, form.category === c && styles.chipActive]}
              onPress={() => set('category', c)}>
              <Text style={[styles.chipText, form.category === c && styles.chipTextActive]}>{c}</Text>
            </Pressable>
          ))}
        </View>

        <FormField
          label="Тайлбар"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          placeholder="Барааны тайлбар..."
          multiline
        />

        <Pressable
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Хадгалж байна...' : 'Хадгалах'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FormField({
  label, value, onChangeText, placeholder, keyboardType, multiline,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
  multiline?: boolean;
}) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#BDBDBD"
        keyboardType={keyboardType ?? 'default'}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  content: { padding: 16, gap: 4, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  imagePicker: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  imagePreview: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  imageIcon: { fontSize: 40 },
  imageHint: { color: '#9E9E9E', fontSize: 14 },
  imageButtons: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  imageBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  imageBtnRemove: { borderColor: '#FFCDD2' },
  imageBtnText: { fontSize: 13, fontWeight: '600', color: '#2E7D32' },

  fieldContainer: { marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  inputMultiline: { height: 90, textAlignVertical: 'top' },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  chipActive: { backgroundColor: '#2E7D32', borderColor: '#2E7D32' },
  chipText: { fontSize: 13, color: '#555' },
  chipTextActive: { color: '#fff', fontWeight: '600' },

  saveBtn: {
    backgroundColor: '#2E7D32',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

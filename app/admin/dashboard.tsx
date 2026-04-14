import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { deleteProduct, getAllProducts } from '@/services/storage';
import { Product } from '@/types/product';

export default function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const load = useCallback(() => {
    getAllProducts().then((data) => {
      setProducts(data);
      setLoading(false);
    });
  }, []);

  useFocusEffect(load);

  function confirmDelete(product: Product) {
    Alert.alert(
      'Бараа устгах',
      `"${product.name}" устгах уу?`,
      [
        { text: 'Болих', style: 'cancel' },
        {
          text: 'Устгах',
          style: 'destructive',
          onPress: async () => {
            await deleteProduct(product.id);
            load();
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>Бараа байхгүй байна</Text>
            <Text style={styles.emptyHint}>Доорх + товчоор бараа нэмнэ үү</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            {item.imageUri ? (
              <Image source={{ uri: item.imageUri }} style={styles.thumb} contentFit="cover" />
            ) : (
              <View style={styles.thumbPlaceholder}>
                <Text style={styles.thumbIcon}>📦</Text>
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.barcode}>{item.barcode}</Text>
              <Text style={styles.price}>₮{item.price.toLocaleString()} / {item.unit}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                style={styles.editBtn}
                onPress={() =>
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                router.push({ pathname: '/admin/edit/[id]', params: { id: item.id } } as any)
                }>
                <Text style={styles.editBtnText}>Засах</Text>
              </Pressable>
              <Pressable style={styles.deleteBtn} onPress={() => confirmDelete(item)}>
                <Text style={styles.deleteBtnText}>Устгах</Text>
              </Pressable>
            </View>
          </View>
        )}
      />

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
        onPress={() => router.push('/admin/add' as any)}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <Pressable style={styles.logoutBtn} onPress={() => router.replace('/admin' as any)}>
        <Text style={styles.logoutText}>Гарах</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 16, color: '#555', fontWeight: '600' },
  emptyHint: { fontSize: 13, color: '#9E9E9E', marginTop: 6 },

  list: { padding: 12, gap: 10, paddingBottom: 100 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  thumb: { width: 80, height: 80 },
  thumbPlaceholder: {
    width: 80,
    height: 80,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbIcon: { fontSize: 28 },
  info: { flex: 1, padding: 10, justifyContent: 'center', gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: '#1B1B1B' },
  barcode: { fontSize: 12, color: '#9E9E9E' },
  price: { fontSize: 14, fontWeight: '700', color: '#2E7D32', marginTop: 2 },

  actions: { justifyContent: 'center', gap: 6, paddingRight: 10 },
  editBtn: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editBtnText: { color: '#1565C0', fontSize: 13, fontWeight: '600' },
  deleteBtn: {
    backgroundColor: '#FFEBEE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteBtnText: { color: '#C62828', fontSize: 13, fontWeight: '600' },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 30, lineHeight: 34, fontWeight: '300' },

  logoutBtn: {
    position: 'absolute',
    bottom: 34,
    left: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logoutText: { color: '#9E9E9E', fontSize: 14 },
});

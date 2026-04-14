import { Image } from 'expo-image';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { addGroceryItem, addToCart, getCart } from '@/services/cart';
import { getProductById } from '@/services/storage';
import { Product } from '@/types/product';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartQty, setCartQty] = useState(0);
  const [addedToList, setAddedToList] = useState(false);

  useEffect(() => {
    Promise.all([getProductById(id), getCart()]).then(([p, cart]) => {
      setProduct(p);
      if (p) {
        navigation.setOptions({ title: p.name });
        const cartItem = cart.find((c) => c.productId === p.id);
        setCartQty(cartItem?.quantity ?? 0);
      }
      setLoading(false);
    });
  }, [id]);

  async function handleAddToCart() {
    if (!product) return;
    await addToCart(product.id);
    setCartQty((q) => q + 1);
  }

  async function handleAddToList() {
    if (!product) return;
    await addGroceryItem(product.name, product.id);
    setAddedToList(true);
    Alert.alert('Нэмэгдлээ', `"${product.name}" жагсаалтад нэмэгдлээ`);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Бараа олдсонгүй</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {product.imageUri ? (
          <Image source={{ uri: product.imageUri }} style={styles.image} contentFit="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderText}>Зураг байхгүй</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.name}>{product.name}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>₮{product.price.toLocaleString()}</Text>
            <Text style={styles.unit}>/ {product.unit}</Text>
          </View>

          <View style={styles.divider} />

          <InfoRow label="Barcode" value={product.barcode} />
          <InfoRow label="Ангилал" value={product.category} />

          {product.description ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.descLabel}>Тайлбар</Text>
              <Text style={styles.desc}>{product.description}</Text>
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* Доод товчнууд */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.listBtn, pressed && { opacity: 0.8 }, addedToList && styles.listBtnDone]}
          onPress={handleAddToList}
          disabled={addedToList}>
          <Text style={styles.listBtnText}>{addedToList ? '✓ Жагсаалтад байна' : '+ Жагсаалт'}</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.cartBtn, pressed && { opacity: 0.8 }]}
          onPress={handleAddToCart}>
          <Text style={styles.cartBtnText}>
            {cartQty > 0 ? `🛒  Сагсанд нэмэх  (${cartQty})` : '🛒  Сагсанд нэмэх'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F5F5F5' },
  container: { flex: 1 },
  content: { paddingBottom: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, color: '#666' },

  image: { width: '100%', height: 260, backgroundColor: '#E0E0E0' },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: { color: '#9E9E9E', fontSize: 15 },

  card: {
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  name: { fontSize: 22, fontWeight: '700', color: '#1B1B1B', marginBottom: 8 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 4 },
  price: { fontSize: 28, fontWeight: '800', color: '#2E7D32' },
  unit: { fontSize: 15, color: '#666' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 14 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  infoLabel: { fontSize: 14, color: '#888' },
  infoValue: { fontSize: 14, color: '#333', fontWeight: '500' },
  descLabel: { fontSize: 14, color: '#888', marginBottom: 6 },
  desc: { fontSize: 15, color: '#333', lineHeight: 22 },

  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingBottom: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  listBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderWidth: 1.5,
    borderColor: '#2E7D32',
  },
  listBtnDone: { backgroundColor: '#F1F8E9', borderColor: '#AED581' },
  listBtnText: { color: '#2E7D32', fontWeight: '700', fontSize: 14 },
  cartBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#2E7D32',
  },
  cartBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

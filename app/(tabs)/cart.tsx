import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  CartItem,
  addToCart,
  clearCart,
  getBudget,
  getCart,
  setBudget,
  updateCartQuantity,
} from '@/services/cart';
import { getAllProducts, getProductByBarcode } from '@/services/storage';
import { Product } from '@/types/product';

interface CartRow {
  item: CartItem;
  product: Product;
}

export default function CartScreen() {
  const [rows, setRows] = useState<CartRow[]>([]);
  const [budget, setBudgetState] = useState<number | null>(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [scannerVisible, setScannerVisible] = useState(false);
  const [cartScanning, setCartScanning] = useState(true);
  const lastScanned = useRef<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const router = useRouter();

  const load = useCallback(async () => {
    const [cart, products, b] = await Promise.all([getCart(), getAllProducts(), getBudget()]);
    const mapped = cart
      .map((item) => ({ item, product: products.find((p) => p.id === item.productId)! }))
      .filter((r) => r.product);
    setRows(mapped);
    setBudgetState(b);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const total = rows.reduce((sum, r) => sum + r.product.price * r.item.quantity, 0);
  const overBudget = budget !== null && total > budget;

  async function changeQty(productId: string, delta: number, current: number) {
    await updateCartQuantity(productId, current + delta);
    load();
  }

  async function handleClearCart() {
    Alert.alert('Сагс цэвэрлэх', 'Бүх барааг сагснаас хасах уу?', [
      { text: 'Болих', style: 'cancel' },
      { text: 'Цэвэрлэх', style: 'destructive', onPress: async () => { await clearCart(); load(); } },
    ]);
  }

  async function saveBudget() {
    const val = parseFloat(budgetInput);
    if (!isNaN(val) && val > 0) {
      await setBudget(val);
      setBudgetState(val);
    }
    setEditingBudget(false);
  }

  function openScanner() {
    setCartScanning(false);
    lastScanned.current = null;
    setScannerVisible(true);
  }

  function handleStartCartScan() {
    lastScanned.current = null;
    setCartScanning(true);
  }

  const handleCartBarcode = useCallback(
    async ({ data }: { data: string }) => {
      if (!cartScanning || lastScanned.current === data) return;
      lastScanned.current = data;
      setCartScanning(false);

      const product = await getProductByBarcode(data);
      if (product) {
        await addToCart(product.id);
        await load();
        Alert.alert(
          'Нэмэгдлээ ✓',
          `"${product.name}" сагсанд нэмэгдлээ\n₮${product.price.toLocaleString()} / ${product.unit}`,
          [
            { text: 'Хаах', onPress: () => setScannerVisible(false) },
            {
              text: 'Үргэлжлүүлэх',
              onPress: () => {
                setCartScanning(true);
                lastScanned.current = null;
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Бараа олдсонгүй',
          `Barcode: ${data}\n\nЭнэ barcode-тай бараа бүртгэлгүй байна.`,
          [
            { text: 'Хаах', onPress: () => setScannerVisible(false) },
            {
              text: 'Дахин скан',
              onPress: () => {
                setCartScanning(true);
                lastScanned.current = null;
              },
            },
          ]
        );
      }
    },
    [cartScanning, load]
  );

  return (
    <View style={styles.container}>
      {/* Budget bar */}
      <View style={[styles.budgetBar, overBudget && styles.budgetBarOver]}>
        {editingBudget ? (
          <View style={styles.budgetEditRow}>
            <TextInput
              style={styles.budgetInput}
              value={budgetInput}
              onChangeText={setBudgetInput}
              keyboardType="numeric"
              placeholder="Төсөв оруулах..."
              placeholderTextColor="#aaa"
              autoFocus
              onSubmitEditing={saveBudget}
            />
            <Pressable style={styles.budgetSaveBtn} onPress={saveBudget}>
              <Text style={styles.budgetSaveBtnText}>Хадгалах</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.budgetRow} onPress={() => { setBudgetInput(budget ? String(budget) : ''); setEditingBudget(true); }}>
            {budget ? (
              <>
                <Text style={styles.budgetLabel}>Төсөв:</Text>
                <Text style={[styles.budgetAmount, overBudget && styles.budgetAmountOver]}>
                  ₮{total.toLocaleString()} / ₮{budget.toLocaleString()}
                </Text>
                {overBudget && <Text style={styles.overText}>  Хэтэрсэн!</Text>}
              </>
            ) : (
              <Text style={styles.budgetSet}>+ Төсөв тохируулах</Text>
            )}
          </Pressable>
        )}
      </View>

      {rows.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyText}>Сагс хоосон байна</Text>
          <Text style={styles.emptyHint}>Барааны дэлгэрэнгүй хуудаснаас нэмнэ үү</Text>
          <Pressable style={styles.scanEmptyBtn} onPress={openScanner}>
            <Text style={styles.scanEmptyBtnText}>📷  Скан хийх</Text>
          </Pressable>
          <Pressable style={styles.browseBtn} onPress={() => router.push('/(tabs)/browse' as any)}>
            <Text style={styles.browseBtnText}>Бараа харах</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={rows}
            keyExtractor={(r) => r.item.productId}
            contentContainerStyle={styles.list}
            renderItem={({ item: row }) => (
              <View style={styles.card}>
                {row.product.imageUri ? (
                  <Image source={{ uri: row.product.imageUri }} style={styles.thumb} contentFit="cover" />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    <Text style={styles.thumbIcon}>🛒</Text>
                  </View>
                )}
                <View style={styles.info}>
                  <Text style={styles.name} numberOfLines={1}>{row.product.name}</Text>
                  <Text style={styles.unitPrice}>₮{row.product.price.toLocaleString()} / {row.product.unit}</Text>
                  <Text style={styles.subtotal}>Нийт: ₮{(row.product.price * row.item.quantity).toLocaleString()}</Text>
                </View>
                <View style={styles.qtyControl}>
                  <Pressable style={styles.qtyBtn} onPress={() => changeQty(row.item.productId, -1, row.item.quantity)}>
                    <Text style={styles.qtyBtnText}>−</Text>
                  </Pressable>
                  <Text style={styles.qty}>{row.item.quantity}</Text>
                  <Pressable style={styles.qtyBtn} onPress={() => changeQty(row.item.productId, 1, row.item.quantity)}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </Pressable>
                </View>
              </View>
            )}
          />

          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Нийт дүн</Text>
              <Text style={[styles.totalAmount, overBudget && styles.totalOver]}>
                ₮{total.toLocaleString()}
              </Text>
            </View>
            <View style={styles.footerBtns}>
              <Pressable style={styles.scanBtn} onPress={openScanner}>
                <Text style={styles.scanBtnText}>📷  Скан</Text>
              </Pressable>
              <Pressable style={styles.clearBtn} onPress={handleClearCart}>
                <Text style={styles.clearBtnText}>Сагс цэвэрлэх</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}

      {/* Barcode scanner modal */}
      <Modal
        visible={scannerVisible}
        animationType="slide"
        onRequestClose={() => setScannerVisible(false)}
      >
        <View style={styles.scannerContainer}>
          {!permission?.granted ? (
            <View style={styles.permCenter}>
              <Text style={styles.permText}>Камерын зөвшөөрөл хэрэгтэй</Text>
              <Pressable style={styles.permBtn} onPress={requestPermission}>
                <Text style={styles.permBtnText}>Зөвшөөрөл олгох</Text>
              </Pressable>
              <Pressable style={styles.closePermBtn} onPress={() => setScannerVisible(false)}>
                <Text style={styles.closePermBtnText}>Болих</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                barcodeScannerSettings={{
                  barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr', 'datamatrix'],
                }}
                onBarcodeScanned={cartScanning ? handleCartBarcode : undefined}
              />

              {/* Scan overlay */}
              <View style={styles.scanOverlay}>
                <View style={styles.scanTopMask} />
                <View style={styles.scanMiddleRow}>
                  <View style={styles.scanSideMask} />
                  <Pressable
                    style={[styles.scanBox, cartScanning && styles.scanBoxActive]}
                    onPress={cartScanning ? undefined : handleStartCartScan}
                  >
                    <View style={[styles.corner, styles.tl, cartScanning && styles.cornerActive]} />
                    <View style={[styles.corner, styles.tr, cartScanning && styles.cornerActive]} />
                    <View style={[styles.corner, styles.bl, cartScanning && styles.cornerActive]} />
                    <View style={[styles.corner, styles.br, cartScanning && styles.cornerActive]} />
                    {!cartScanning && (
                      <View style={styles.scanBoxHint}>
                        <Text style={styles.scanBoxHintText}>Дарж скан хийх</Text>
                      </View>
                    )}
                  </Pressable>
                  <View style={styles.scanSideMask} />
                </View>
                <View style={styles.scanBottomMask}>
                  {cartScanning ? (
                    <View style={styles.scanningIndicator}>
                      <Text style={styles.scanningDot}>●</Text>
                      <Text style={styles.scanHint}>Barcode уншиж байна...</Text>
                    </View>
                  ) : (
                    <Pressable style={styles.scanTriggerBtn} onPress={handleStartCartScan}>
                      <Text style={styles.scanTriggerBtnText}>📷  Скан хийх</Text>
                    </Pressable>
                  )}
                </View>
              </View>

              <Pressable style={styles.closeScanBtn} onPress={() => setScannerVisible(false)}>
                <Text style={styles.closeScanBtnText}>✕  Хаах</Text>
              </Pressable>

              <View style={styles.scanTitle}>
                <Text style={styles.scanTitleText}>Сагсанд нэмэх</Text>
              </View>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const SCAN_SIZE = 260;
const MASK_COLOR = 'rgba(0,0,0,0.55)';
const CORNER_SIZE = 24;
const CORNER_THICK = 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },

  budgetBar: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  budgetBarOver: { backgroundColor: '#FFF3E0' },
  budgetRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  budgetLabel: { fontSize: 13, color: '#888' },
  budgetAmount: { fontSize: 14, fontWeight: '700', color: '#2E7D32' },
  budgetAmountOver: { color: '#E65100' },
  overText: { fontSize: 12, color: '#E65100', fontWeight: '700' },
  budgetSet: { fontSize: 14, color: '#2E7D32', fontWeight: '600' },
  budgetEditRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  budgetInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  budgetSaveBtn: { backgroundColor: '#2E7D32', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9 },
  budgetSaveBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyIcon: { fontSize: 56 },
  emptyText: { fontSize: 17, fontWeight: '600', color: '#555' },
  emptyHint: { fontSize: 13, color: '#9E9E9E' },
  scanEmptyBtn: {
    marginTop: 8,
    backgroundColor: '#2E7D32',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  scanEmptyBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  browseBtn: { marginTop: 4, backgroundColor: '#E8F5E9', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  browseBtnText: { color: '#2E7D32', fontWeight: '600', fontSize: 15 },

  list: { padding: 12, gap: 10, paddingBottom: 170 },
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
    alignItems: 'center',
  },
  thumb: { width: 80, height: 80 },
  thumbPlaceholder: { width: 80, height: 80, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center' },
  thumbIcon: { fontSize: 28 },
  info: { flex: 1, padding: 10, gap: 2 },
  name: { fontSize: 14, fontWeight: '600', color: '#1B1B1B' },
  unitPrice: { fontSize: 12, color: '#9E9E9E' },
  subtotal: { fontSize: 13, fontWeight: '700', color: '#2E7D32', marginTop: 2 },

  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 14 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 18, fontWeight: '600', color: '#2E7D32', lineHeight: 22 },
  qty: { fontSize: 16, fontWeight: '700', color: '#333', minWidth: 20, textAlign: 'center' },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    padding: 16,
    gap: 10,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 15, color: '#555', fontWeight: '500' },
  totalAmount: { fontSize: 22, fontWeight: '800', color: '#2E7D32' },
  totalOver: { color: '#E65100' },
  footerBtns: { flexDirection: 'row', gap: 10 },
  scanBtn: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#2E7D32',
  },
  scanBtnText: { color: '#2E7D32', fontWeight: '700', fontSize: 14 },
  clearBtn: {
    flex: 2,
    backgroundColor: '#FFEBEE',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  clearBtnText: { color: '#C62828', fontWeight: '600', fontSize: 14 },

  // Scanner modal
  scannerContainer: { flex: 1, backgroundColor: '#000' },
  permCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: '#fff' },
  permText: { fontSize: 16, color: '#333', textAlign: 'center', paddingHorizontal: 32 },
  permBtn: { backgroundColor: '#2E7D32', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  permBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  closePermBtn: { paddingHorizontal: 24, paddingVertical: 12 },
  closePermBtnText: { color: '#888', fontSize: 15 },

  scanOverlay: { flex: 1 },
  scanTopMask: { flex: 1, backgroundColor: MASK_COLOR },
  scanMiddleRow: { flexDirection: 'row', height: SCAN_SIZE },
  scanSideMask: { flex: 1, backgroundColor: MASK_COLOR },
  scanBox: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBoxActive: { backgroundColor: 'rgba(46,125,50,0.06)' },
  scanBoxHint: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  scanBoxHintText: { color: '#fff', fontSize: 13, fontWeight: '500' },
  scanBottomMask: { flex: 1, backgroundColor: MASK_COLOR, alignItems: 'center', paddingTop: 28 },
  scanHint: { color: '#fff', fontSize: 15, fontWeight: '500' },
  scanningIndicator: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scanningDot: { color: '#4CAF50', fontSize: 12 },
  scanTriggerBtn: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 36,
    paddingVertical: 15,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  scanTriggerBtnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },

  corner: { position: 'absolute', width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#fff' },
  cornerActive: { borderColor: '#4CAF50' },
  tl: { top: 0, left: 0, borderTopWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK },
  tr: { top: 0, right: 0, borderTopWidth: CORNER_THICK, borderRightWidth: CORNER_THICK },
  bl: { bottom: 0, left: 0, borderBottomWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK },
  br: { bottom: 0, right: 0, borderBottomWidth: CORNER_THICK, borderRightWidth: CORNER_THICK },

  scanTitle: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scanTitleText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  closeScanBtn: {
    position: 'absolute',
    bottom: 48,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#fff',
  },
  closeScanBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});

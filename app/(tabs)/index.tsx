import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getProductByBarcode } from '@/services/storage';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const router = useRouter();
  const lastScanned = useRef<string | null>(null);

  function handleStartScan() {
    lastScanned.current = null;
    setScanning(true);
  }

  const handleBarcodeScanned = useCallback(
    async ({ data }: { data: string }) => {
      if (!scanning || lastScanned.current === data) return;
      lastScanned.current = data;
      setScanning(false);

      const product = await getProductByBarcode(data);
      if (product) {
        router.push({ pathname: '/product/[id]', params: { id: product.id } } as any);
      } else {
        Alert.alert(
          'Бараа олдсонгүй',
          `Barcode: ${data}\n\nЭнэ barcode-тай бараа бүртгэлгүй байна.`,
          [
            {
              text: 'Admin-д нэмэх',
              onPress: () => router.push('/admin/' as any),
            },
            {
              text: 'Дахин скан',
              onPress: handleStartScan,
            },
          ]
        );
      }
    },
    [scanning, router]
  );

  if (!permission) {
    return <View style={styles.center} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.permText}>Камерын зөвшөөрөл хэрэгтэй</Text>
        <Pressable style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Зөвшөөрөл олгох</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: [
            'ean13', 'ean8', 'upc_a', 'upc_e',
            'code128', 'code39', 'qr', 'datamatrix',
          ],
        }}
        onBarcodeScanned={scanning ? handleBarcodeScanned : undefined}
      />

      {/* Overlay */}
      <View style={styles.overlay}>
        <View style={styles.topMask} />
        <View style={styles.middleRow}>
          <View style={styles.sideMask} />

          {/* Scan box — tap to activate */}
          <Pressable
            style={[styles.scanBox, scanning && styles.scanBoxActive]}
            onPress={scanning ? undefined : handleStartScan}
          >
            <View style={[styles.corner, styles.tl, scanning && styles.cornerActive]} />
            <View style={[styles.corner, styles.tr, scanning && styles.cornerActive]} />
            <View style={[styles.corner, styles.bl, scanning && styles.cornerActive]} />
            <View style={[styles.corner, styles.br, scanning && styles.cornerActive]} />

            {!scanning && (
              <View style={styles.scanBoxHint}>
                <Text style={styles.scanBoxHintText}>Дарж скан хийх</Text>
              </View>
            )}
          </Pressable>

          <View style={styles.sideMask} />
        </View>

        <View style={styles.bottomMask}>
          {scanning ? (
            <View style={styles.scanningIndicator}>
              <Text style={styles.scanningDot}>●</Text>
              <Text style={styles.hint}>Barcode уншиж байна...</Text>
            </View>
          ) : (
            <Pressable style={styles.scanTriggerBtn} onPress={handleStartScan}>
              <Text style={styles.scanTriggerBtnText}>📷  Скан хийх</Text>
            </Pressable>
          )}
        </View>
      </View>

      <Pressable style={styles.adminBtn} onPress={() => router.push('/admin/' as any)}>
        <Text style={styles.adminBtnText}>Admin</Text>
      </Pressable>
    </View>
  );
}

const SCAN_SIZE = 260;
const MASK_COLOR = 'rgba(0,0,0,0.55)';
const CORNER_SIZE = 28;
const CORNER_THICK = 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: '#fff' },
  permText: { fontSize: 16, color: '#333', textAlign: 'center', paddingHorizontal: 32 },
  btn: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },

  overlay: { flex: 1 },
  topMask: { flex: 1, backgroundColor: MASK_COLOR },
  middleRow: { flexDirection: 'row', height: SCAN_SIZE },
  sideMask: { flex: 1, backgroundColor: MASK_COLOR },

  scanBox: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBoxActive: {
    backgroundColor: 'rgba(46,125,50,0.06)',
  },
  scanBoxHint: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  scanBoxHintText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },

  bottomMask: {
    flex: 1,
    backgroundColor: MASK_COLOR,
    alignItems: 'center',
    paddingTop: 28,
  },
  scanningIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scanningDot: {
    color: '#4CAF50',
    fontSize: 12,
  },
  hint: { color: '#fff', fontSize: 15, fontWeight: '500' },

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
  scanTriggerBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: '#fff',
  },
  cornerActive: {
    borderColor: '#4CAF50',
  },
  tl: { top: 0, left: 0, borderTopWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK },
  tr: { top: 0, right: 0, borderTopWidth: CORNER_THICK, borderRightWidth: CORNER_THICK },
  bl: { bottom: 0, left: 0, borderBottomWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK },
  br: { bottom: 0, right: 0, borderBottomWidth: CORNER_THICK, borderRightWidth: CORNER_THICK },

  adminBtn: {
    position: 'absolute',
    bottom: 40,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#fff',
  },
  adminBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});

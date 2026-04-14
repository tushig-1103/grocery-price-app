import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { verifyAdminPin } from '@/services/storage';

export default function AdminLoginScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin() {
    if (!pin.trim()) return;
    setLoading(true);
    setError('');
    const ok = await verifyAdminPin(pin.trim());
    setLoading(false);
    if (ok) {
      router.replace('/admin/dashboard' as any);
    } else {
      setError('Нууц үг буруу байна');
      setPin('');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

      {/* Буцах товч */}
      <Pressable style={styles.backBtn} onPress={() => router.replace('/' as any)}>
        <Text style={styles.backBtnText}>← Хэрэглэгч рүү буцах</Text>
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.logo}>🛒</Text>
        <Text style={styles.title}>Admin Panel</Text>
        <Text style={styles.subtitle}>Нэвтрэх нууц үг оруулна уу</Text>

        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          placeholder="Нууц үг"
          placeholderTextColor="#9E9E9E"
          secureTextEntry
          value={pin}
          onChangeText={(t) => { setPin(t); setError(''); }}
          onSubmitEditing={handleLogin}
          returnKeyType="done"
          autoCapitalize="none"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }, loading && { opacity: 0.6 }]}
          onPress={handleLogin}
          disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Нэвтэрч байна...' : 'Нэвтрэх'}</Text>
        </Pressable>

        <Text style={styles.hint}>Анхны нууц үг: admin123</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    position: 'absolute',
    top: 56,
    left: 20,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backBtnText: {
    color: '#2E7D32',
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    width: '88%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  logo: { fontSize: 52, marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '800', color: '#1B1B1B', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 24 },
  input: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  inputError: { borderColor: '#E53935' },
  error: { color: '#E53935', fontSize: 13, marginBottom: 8 },
  btn: {
    width: '100%',
    backgroundColor: '#2E7D32',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  hint: { marginTop: 20, fontSize: 12, color: '#BDBDBD' },
});

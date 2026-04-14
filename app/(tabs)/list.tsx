import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  GroceryListItem,
  addGroceryItem,
  clearCheckedGroceryItems,
  deleteGroceryItem,
  getGroceryList,
  toggleGroceryItem,
} from '@/services/cart';

export default function GroceryListScreen() {
  const [items, setItems] = useState<GroceryListItem[]>([]);
  const [input, setInput] = useState('');

  const load = useCallback(async () => {
    const list = await getGroceryList();
    setItems(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleAdd() {
    const name = input.trim();
    if (!name) return;
    await addGroceryItem(name);
    setInput('');
    load();
  }

  async function handleToggle(id: string) {
    await toggleGroceryItem(id);
    load();
  }

  async function handleDelete(id: string) {
    await deleteGroceryItem(id);
    load();
  }

  async function handleClearChecked() {
    const checked = items.filter((i) => i.checked);
    if (checked.length === 0) return;
    Alert.alert('Арилгах', `${checked.length} чийрэгдсэн зүйлийг устгах уу?`, [
      { text: 'Болих', style: 'cancel' },
      { text: 'Устгах', style: 'destructive', onPress: async () => { await clearCheckedGroceryItems(); load(); } },
    ]);
  }

  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);

  return (
    <View style={styles.container}>
      {/* Оруулах хэсэг */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Дэлгүүрийн жагсаалтад нэмэх..."
          placeholderTextColor="#9E9E9E"
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
        <Pressable
          style={({ pressed }) => [styles.addBtn, !input.trim() && styles.addBtnDisabled, pressed && { opacity: 0.8 }]}
          onPress={handleAdd}
          disabled={!input.trim()}>
          <Text style={styles.addBtnText}>+</Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📝</Text>
          <Text style={styles.emptyText}>Жагсаалт хоосон байна</Text>
          <Text style={styles.emptyHint}>Дээрх талбарт бичиж нэмнэ үү</Text>
        </View>
      ) : (
        <FlatList
          data={[...unchecked, ...checked]}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListFooterComponent={
            checked.length > 0 ? (
              <Pressable style={styles.clearCheckedBtn} onPress={handleClearChecked}>
                <Text style={styles.clearCheckedText}>Чийрэгдсэнийг устгах ({checked.length})</Text>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={[styles.row, item.checked && styles.rowChecked]}>
              <Pressable style={styles.checkArea} onPress={() => handleToggle(item.id)}>
                <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                  {item.checked && <Text style={styles.checkmark}>✓</Text>}
                </View>
              </Pressable>
              <Text style={[styles.itemName, item.checked && styles.itemNameChecked]} numberOfLines={1}>
                {item.name}
              </Text>
              <Pressable style={styles.deleteBtn} onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteBtnText}>✕</Text>
              </Pressable>
            </View>
          )}
        />
      )}

      {/* Тоолуур */}
      {items.length > 0 && (
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {unchecked.length} үлдсэн · {checked.length} авсан
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },

  inputBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  input: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: { backgroundColor: '#C8E6C9' },
  addBtnText: { color: '#fff', fontSize: 24, fontWeight: '300', lineHeight: 28 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyIcon: { fontSize: 52 },
  emptyText: { fontSize: 17, fontWeight: '600', color: '#555' },
  emptyHint: { fontSize: 13, color: '#9E9E9E' },

  list: { padding: 12, gap: 8, paddingBottom: 60 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  rowChecked: { backgroundColor: '#F9F9F9' },
  checkArea: { padding: 2 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#2E7D32', borderColor: '#2E7D32' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  itemName: { flex: 1, fontSize: 15, color: '#1B1B1B', fontWeight: '500' },
  itemNameChecked: { color: '#BDBDBD', textDecorationLine: 'line-through' },
  deleteBtn: { padding: 4 },
  deleteBtnText: { color: '#BDBDBD', fontSize: 16, fontWeight: '600' },

  clearCheckedBtn: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    borderRadius: 10,
  },
  clearCheckedText: { color: '#C62828', fontWeight: '600', fontSize: 14 },

  counter: {
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
  },
  counterText: { fontSize: 13, color: '#9E9E9E' },
});

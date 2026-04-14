import { Stack } from 'expo-router';

const GREEN = '#2E7D32';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: GREEN },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
      }}>
      <Stack.Screen name="index" options={{ title: 'Admin нэвтрэх' }} />
      <Stack.Screen name="dashboard" options={{ title: 'Бараа удирдах', headerBackVisible: false }} />
      <Stack.Screen name="add" options={{ title: 'Бараа нэмэх' }} />
      <Stack.Screen name="edit/[id]" options={{ title: 'Бараа засах' }} />
    </Stack>
  );
}

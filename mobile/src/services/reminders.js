import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { formatTime } from '../utils/format';

// Lưu mã thông báo đã đặt cho từng buổi xem, để gỡ đúng khi đổi lịch hoặc hủy
const MAP_KEY = 'ps_viewing_reminders';
const CHANNEL_ID = 'viewing-reminders';
const LEAD_MS = 30 * 60 * 1000;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function readMap() {
  const raw = await AsyncStorage.getItem(MAP_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeMap(map) {
  await AsyncStorage.setItem(MAP_KEY, JSON.stringify(map));
}

async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Nhắc lịch xem nhà',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// Đặt nhắc trước giờ xem 30 phút. Lịch đã hủy hoặc đã xong thì gỡ nhắc.
export async function syncViewingReminder(viewing) {
  const map = await readMap();

  if (map[viewing.id]) {
    await Notifications.cancelScheduledNotificationAsync(map[viewing.id]).catch(() => {});
    delete map[viewing.id];
  }

  const fireAt = new Date(viewing.scheduledAt).getTime() - LEAD_MS;
  const isActive = viewing.status === 'pending' || viewing.status === 'confirmed';

  if (isActive && fireAt > Date.now() && (await ensurePermission())) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Sắp đến giờ xem nhà',
        body: `${viewing.customer?.name || 'Khách'} xem ${viewing.property?.code || 'căn nhà'} lúc ${formatTime(viewing.scheduledAt)}`,
        data: { viewingId: viewing.id },
      },
      trigger: { type: 'date', date: new Date(fireAt), channelId: CHANNEL_ID },
    });
    map[viewing.id] = id;
  }

  await writeMap(map);
}
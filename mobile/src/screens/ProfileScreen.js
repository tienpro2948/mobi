import { Alert, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api/client';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import { ROLE_LABELS } from '../utils/constants';
import { colors } from '../theme/colors';
import { font, spacing } from '../theme/spacing';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  const confirmLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn muốn đăng xuất khỏi thiết bị này?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <View style={styles.screen}>
      <Card>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.role}>{ROLE_LABELS[user.role]}</Text>
        {user.email ? <Text style={styles.line}>{user.email}</Text> : null}
        {user.phone ? <Text style={styles.line}>{user.phone}</Text> : null}
      </Card>

      <Card>
        <Text style={styles.label}>Máy chủ đang dùng</Text>
        <Text style={styles.small}>{API_URL}</Text>
      </Card>

      {user.role === 'manager' ? (
        <Text style={styles.note}>
          Ứng dụng này dành cho môi giới ghi nhận khách và lịch xem. Quản lý xem khách ở đây, còn thêm hoặc sửa dữ liệu thì dùng website.
        </Text>
      ) : null}

      <Button title="Đăng xuất" variant="outline" onPress={confirmLogout} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, padding: spacing.lg, paddingTop: 56 },
  name: { fontFamily: font.bold, fontSize: 22, color: colors.ink },
  role: { fontFamily: font.medium, fontSize: 14, color: colors.spruce, marginTop: 2, marginBottom: 8 },
  line: { fontFamily: font.regular, fontSize: 15, color: colors.ink, marginTop: 2 },
  label: { fontFamily: font.medium, fontSize: 14, color: colors.inkSoft, marginBottom: 4 },
  small: { fontFamily: font.regular, fontSize: 13, color: colors.ink },
  note: { fontFamily: font.regular, fontSize: 14, color: colors.inkSoft, marginBottom: spacing.lg },
});
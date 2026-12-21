import { StyleSheet, Text, View } from 'react-native';
import Button from './Button';
import { colors } from '../../theme/colors';
import { font } from '../../theme/spacing';

export default function ErrorView({ message, onRetry }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Không tải được dữ liệu</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? <Button title="Thử lại" variant="outline" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.paper },
  title: { fontFamily: font.bold, fontSize: 18, color: colors.ink, marginBottom: 8 },
  message: { fontFamily: font.regular, fontSize: 15, color: colors.danger, textAlign: 'center', marginBottom: 12 },
});
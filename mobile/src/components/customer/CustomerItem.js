import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { font, radius, spacing } from '../../theme/spacing';
import { formatBudget, formatDate } from '../../utils/format';

export default function CustomerItem({ customer, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.head}>
        <Text style={styles.name} numberOfLines={1}>{customer.name}</Text>
        <Text style={styles.phone}>{customer.phone}</Text>
      </View>
      <Text style={styles.meta} numberOfLines={1}>
        Ngân sách: {formatBudget(customer.budgetMin, customer.budgetMax)}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {customer.districts.length ? customer.districts.join(', ') : 'Chưa có khu vực'}
      </Text>
      <Text style={styles.foot}>
        Liên hệ gần nhất: {customer.lastContactAt ? formatDate(customer.lastContactAt) : 'chưa có'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  pressed: { backgroundColor: colors.spruceSoft },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  name: { flex: 1, fontFamily: font.bold, fontSize: 17, color: colors.ink, marginRight: 8 },
  phone: { fontFamily: font.medium, fontSize: 14, color: colors.inkSoft },
  meta: { fontFamily: font.regular, fontSize: 14, color: colors.ink, marginBottom: 2 },
  foot: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft, marginTop: 6 },
});
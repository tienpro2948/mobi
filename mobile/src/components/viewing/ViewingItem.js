import { StyleSheet, Text, View } from 'react-native';
import StatusChip from '../common/StatusChip';
import { colors } from '../../theme/colors';
import { font, radius, spacing } from '../../theme/spacing';
import { VIEWING_LABELS } from '../../utils/constants';
import { formatTime } from '../../utils/format';

export default function ViewingItem({ viewing }) {
  return (
    <View style={styles.card}>
      <Text style={styles.time}>{formatTime(viewing.scheduledAt)}</Text>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{viewing.customer?.name || 'Khách'}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {viewing.property?.code} {viewing.property?.title || ''}
        </Text>
      </View>
      <StatusChip tone={viewing.status} label={VIEWING_LABELS[viewing.status] || viewing.status} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  time: { fontFamily: font.bold, fontSize: 16, color: colors.spruce, width: 56 },
  body: { flex: 1 },
  name: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  meta: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft },
});
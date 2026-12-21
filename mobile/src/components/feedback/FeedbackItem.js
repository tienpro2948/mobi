import { StyleSheet, Text, View } from 'react-native';
import StatusChip from '../common/StatusChip';
import { colors } from '../../theme/colors';
import { font, radius, spacing } from '../../theme/spacing';
import { INTEREST_LABELS } from '../../utils/constants';
import { formatDate, formatPrice } from '../../utils/format';

const INTEREST_TONE = { high: 'available', medium: 'reserved', low: 'sold' };

export default function FeedbackItem({ feedback }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <StatusChip tone={INTEREST_TONE[feedback.interest]} label={INTEREST_LABELS[feedback.interest]} />
        <Text style={styles.date}>{formatDate(feedback.createdAt)}</Text>
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {feedback.customer?.name || 'Khách'}, {feedback.property?.code || ''}
      </Text>
      {feedback.offerPrice > 0 ? (
        <Text style={styles.line}>Khách đề nghị: {formatPrice(feedback.offerPrice)}</Text>
      ) : null}
      {feedback.comment ? <Text style={styles.line}>{feedback.comment}</Text> : null}
      {feedback.nextStep ? <Text style={styles.next}>Bước tiếp theo: {feedback.nextStep}</Text> : null}
    </View>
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
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  date: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft },
  title: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginBottom: 4 },
  line: { fontFamily: font.regular, fontSize: 15, color: colors.ink, marginTop: 4 },
  next: { fontFamily: font.medium, fontSize: 14, color: colors.spruce, marginTop: 6 },
});
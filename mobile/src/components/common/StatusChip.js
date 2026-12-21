import { StyleSheet, Text, View } from 'react-native';
import { tones } from '../../theme/colors';
import { font, radius } from '../../theme/spacing';

export default function StatusChip({ tone = 'neutral', label }) {
  const t = tones[tone] || tones.neutral;
  return (
    <View style={[styles.chip, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Text style={[styles.text, { color: t.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  text: { fontFamily: font.medium, fontSize: 12.5 },
});
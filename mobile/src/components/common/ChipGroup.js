import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { font, radius } from '../../theme/spacing';

// Chọn một giá trị trong các nút dạng viên thuốc
export default function ChipGroup({ options, value, onChange, disabled = false }) {
  return (
    <View style={styles.row}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on, disabled }}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            style={[styles.chip, on && styles.chipOn]}
          >
            <Text style={[styles.text, on && styles.textOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.spruceSoft, borderColor: colors.spruce },
  text: { fontFamily: font.medium, fontSize: 14, color: colors.inkSoft },
  textOn: { color: colors.spruceDeep },
});
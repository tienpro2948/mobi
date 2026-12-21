import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../../theme/colors';
import { font, radius } from '../../theme/spacing';

const VARIANTS = {
  primary: {
    box: { backgroundColor: colors.spruce, borderColor: colors.spruce },
    text: { color: colors.white },
  },
  outline: {
    box: { backgroundColor: colors.surface, borderColor: colors.spruce },
    text: { color: colors.spruce },
  },
  danger: {
    box: { backgroundColor: colors.surface, borderColor: colors.danger },
    text: { color: colors.danger },
  },
};

export default function Button({ title, onPress, variant = 'primary', disabled = false, loading = false }) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [styles.base, v.box, inactive && styles.inactive, pressed && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <Text style={[styles.text, v.text]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  text: { fontFamily: font.bold, fontSize: 16 },
  inactive: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
});
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../../theme/colors';
import { font, radius } from '../../theme/spacing';

export default function Input({ label, error, hint, style, ...props }) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.inkSoft}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontFamily: font.medium, fontSize: 14, color: colors.inkSoft, marginBottom: 6 },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    color: colors.ink,
    fontFamily: font.regular,
    fontSize: 16,
  },
  inputError: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  error: { fontFamily: font.regular, fontSize: 13, color: colors.danger, marginTop: 4 },
  hint: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft, marginTop: 4 },
});
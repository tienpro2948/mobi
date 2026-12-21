import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { font } from '../../theme/spacing';

export default function EmptyState({ children }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: 20 },
  text: { fontFamily: font.regular, fontSize: 15, color: colors.inkSoft, textAlign: 'center' },
});
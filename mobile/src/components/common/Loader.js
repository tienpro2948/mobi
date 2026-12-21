import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';

export default function Loader() {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="large" color={colors.spruce} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
});
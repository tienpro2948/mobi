import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

export default function LoginScreen() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Nhập email hoặc số điện thoại và mật khẩu');
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setError(err.response?.status === 401 ? 'Thông tin đăng nhập chưa đúng' : getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>Mặt bằng</Text>
        <Text style={styles.title}>Đăng nhập</Text>
        <Text style={styles.lead}>Dùng email hoặc số điện thoại đã gắn với tài khoản.</Text>

        {error ? (
          <View style={styles.alert}>
            <Text style={styles.alertText}>{error}</Text>
          </View>
        ) : null}

        <Input
          label="Email hoặc số điện thoại"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="ten@gmail.com hoặc 0901 234 567"
          editable={!loading}
        />
        <Input
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholder="Nhập mật khẩu"
          editable={!loading}
        />

        <Button title="Đăng nhập" onPress={submit} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  brand: { fontFamily: font.bold, fontSize: 18, color: colors.spruce, marginBottom: spacing.xl },
  title: { fontFamily: font.bold, fontSize: 30, color: colors.ink, marginBottom: spacing.sm },
  lead: { fontFamily: font.regular, fontSize: 15, color: colors.inkSoft, marginBottom: spacing.xl },
  alert: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: spacing.lg,
  },
  alertText: { fontFamily: font.regular, fontSize: 14, color: colors.danger },
});
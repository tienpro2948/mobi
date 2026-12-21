import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { customerApi } from '../api/customer.api';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import EmptyState from '../components/common/EmptyState';
import ErrorView from '../components/common/ErrorView';
import Loader from '../components/common/Loader';
import { INTERACTION_LABELS, PROPERTY_TYPE_LABELS } from '../utils/constants';
import { formatBudget, formatDateTime, formatPrice } from '../utils/format';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

const INTERACTION_TYPES = Object.keys(INTERACTION_LABELS);

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function CustomerDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const canEdit = user.role === 'agent';

  const { data, error, loading, refreshing, reload, refresh } = useApi(async () => {
    const [c, m] = await Promise.all([customerApi.get(id), customerApi.matches(id)]);
    return { customer: c.data.data.customer, matches: m.data.data };
  }, [id]);

  const [type, setType] = useState('call');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  if (loading && !data) return <Loader />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const { customer: c, matches } = data;

  const addInteraction = async () => {
    setActionError('');
    setSaving(true);
    try {
      await customerApi.addInteraction(id, { type, note: note.trim() });
      setNote('');
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    try {
      await customerApi.remove(id);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Không xóa được', getErrorMessage(err));
    }
  };

  const confirmDelete = () => {
    Alert.alert('Xóa khách hàng', `Xóa hồ sơ ${c.name}? Hồ sơ sẽ ẩn khỏi danh sách.`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: doDelete },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.spruce} />}
    >
      <Card>
        <Text style={styles.name}>{c.name}</Text>
        <Text style={styles.phone}>{c.phone}</Text>
        {c.email ? <Text style={styles.muted}>{c.email}</Text> : null}
      </Card>

      <Card>
        <Text style={styles.section}>Nhu cầu</Text>
        <Row label="Ngân sách" value={formatBudget(c.budgetMin, c.budgetMax)} />
        <Row label="Khu vực" value={c.districts.length ? c.districts.join(', ') : 'Chưa có'} />
        <Row
          label="Loại hình"
          value={c.types.length ? c.types.map((t) => PROPERTY_TYPE_LABELS[t]).join(', ') : 'Chưa có'}
        />
        <Row label="Phòng ngủ" value={c.bedrooms ? `Ít nhất ${c.bedrooms}` : 'Không yêu cầu'} />
        {c.note ? <Row label="Ghi chú" value={c.note} /> : null}
      </Card>

      <Card>
        <Text style={styles.section}>Căn phù hợp</Text>
        {matches.criteriaCount === 0 ? (
          <EmptyState>Khách chưa có tiêu chí tìm nhà.</EmptyState>
        ) : matches.matches.length === 0 ? (
          <EmptyState>Chưa có căn đang bán khớp nhu cầu.</EmptyState>
        ) : (
          matches.matches.slice(0, 5).map((m) => (
            <View key={m.property.id} style={styles.match}>
              <Text style={styles.matchTitle}>
                {m.property.code} - {m.property.title}
              </Text>
              <Text style={styles.muted}>
                {formatPrice(m.property.price)}, khớp {m.score}/{matches.criteriaCount} tiêu chí
              </Text>
              <Text style={styles.muted}>{m.reasons.join(', ')}</Text>
            </View>
          ))
        )}
      </Card>

      <Card>
        <Text style={styles.section}>Lịch sử tương tác</Text>

        {canEdit && (
          <View style={styles.form}>
            <View style={styles.chipRow}>
              {INTERACTION_TYPES.map((t) => {
                const on = type === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    accessibilityRole="button"
                    style={[styles.typeChip, on && styles.typeChipOn]}
                  >
                    <Text style={[styles.typeText, on && styles.typeTextOn]}>{INTERACTION_LABELS[t]}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Nội dung ngắn"
              placeholderTextColor={colors.inkSoft}
              style={styles.input}
              maxLength={500}
            />
            {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
            <Button title="Lưu tương tác" variant="outline" onPress={addInteraction} loading={saving} />
          </View>
        )}

        {c.interactions.length === 0 ? (
          <EmptyState>Chưa có tương tác nào.</EmptyState>
        ) : (
          c.interactions.map((i) => (
            <View key={i.id} style={styles.interaction}>
              <Text style={styles.interactionHead}>
                {INTERACTION_LABELS[i.type]}, {formatDateTime(i.at)}
              </Text>
              {i.note ? <Text style={styles.body}>{i.note}</Text> : null}
              <Text style={styles.muted}>{i.byName}</Text>
            </View>
          ))
        )}
      </Card>

      {canEdit && (
        <View style={styles.actions}>
          <Button title="Sửa hồ sơ" variant="outline" onPress={() => navigation.navigate('CustomerForm', { id })} />
          <Button title="Xóa hồ sơ" variant="danger" onPress={confirmDelete} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.lg, paddingBottom: 40 },
  name: { fontFamily: font.bold, fontSize: 22, color: colors.ink },
  phone: { fontFamily: font.medium, fontSize: 16, color: colors.spruce, marginTop: 2 },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  section: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  rowLabel: { fontFamily: font.regular, fontSize: 14, color: colors.inkSoft, flex: 1 },
  rowValue: { fontFamily: font.medium, fontSize: 14, color: colors.ink, flex: 2, textAlign: 'right' },
  match: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  matchTitle: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  form: { marginBottom: spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  typeChipOn: { backgroundColor: colors.spruceSoft, borderColor: colors.spruce },
  typeText: { fontFamily: font.medium, fontSize: 14, color: colors.inkSoft },
  typeTextOn: { color: colors.spruceDeep },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 10,
  },
  interaction: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  interactionHead: { fontFamily: font.medium, fontSize: 14, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 15, color: colors.ink, marginTop: 4 },
  error: { fontFamily: font.regular, fontSize: 14, color: colors.danger, marginBottom: 8 },
  actions: { gap: 10, marginTop: spacing.sm },
});
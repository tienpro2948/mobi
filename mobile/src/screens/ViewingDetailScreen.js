import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { viewingApi } from '../api/viewing.api';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import { syncViewingReminder } from '../services/reminders';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import ErrorView from '../components/common/ErrorView';
import Loader from '../components/common/Loader';
import StatusChip from '../components/common/StatusChip';
import { VIEWING_LABELS } from '../utils/constants';
import { formatDateTime } from '../utils/format';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

export default function ViewingDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const canEdit = user.role === 'agent';

  const { data: viewing, error, loading, reload } = useApi(
    () => viewingApi.get(id).then((res) => res.data.data.viewing),
    [id]
  );

  const [cancelMode, setCancelMode] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  if (loading && !viewing) return <Loader />;
  if (error && !viewing) return <ErrorView message={error} onRetry={reload} />;
  if (!viewing) return null;

  const isActive = viewing.status === 'pending' || viewing.status === 'confirmed';

  const update = async (status, cancelReason = '') => {
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const res = await viewingApi.setStatus(id, { status, cancelReason });
      await syncViewingReminder(res.data.data.viewing).catch(() => {});
      setCancelMode(false);
      setReason('');
      setNotice('Đã cập nhật lịch xem');
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = () => {
    if (reason.trim().length < 3) {
      setActionError('Nhập lý do hủy lịch');
      return;
    }
    update('cancelled', reason.trim());
  };

  const callCustomer = () => {
    Linking.openURL(`tel:${viewing.customer.phone}`).catch(() => {
      setActionError('Thiết bị không mở được ứng dụng gọi điện');
    });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card>
        <View style={styles.headRow}>
          <Text style={styles.time}>{formatDateTime(viewing.scheduledAt)}</Text>
          <StatusChip tone={viewing.status} label={VIEWING_LABELS[viewing.status]} />
        </View>
        <Text style={styles.title}>{viewing.customer?.name || 'Khách'}</Text>
        <Text style={styles.line}>
          {viewing.property?.code} {viewing.property?.title}
        </Text>
        {viewing.meetingPoint ? <Text style={styles.muted}>Điểm hẹn: {viewing.meetingPoint}</Text> : null}
        {viewing.status === 'cancelled' && viewing.cancelReason ? (
          <Text style={styles.line}>Lý do hủy: {viewing.cancelReason}</Text>
        ) : null}
        {viewing.customer?.phone ? (
          <Button title={`Gọi ${viewing.customer.phone}`} variant="outline" onPress={callCustomer} />
        ) : null}
      </Card>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}

      {canEdit && isActive && !cancelMode && (
        <Card>
          <Text style={styles.section}>Cập nhật</Text>
          {viewing.status === 'pending' ? (
            <Button title="Xác nhận lịch" onPress={() => update('confirmed')} loading={busy} />
          ) : (
            <>
              <Button title="Đã xem" onPress={() => update('done')} loading={busy} />
              <Button title="Khách vắng mặt" variant="outline" onPress={() => update('no_show')} disabled={busy} />
            </>
          )}
          <Button title="Hủy lịch" variant="danger" onPress={() => setCancelMode(true)} disabled={busy} />
        </Card>
      )}

      {canEdit && cancelMode && (
        <Card>
          <Text style={styles.section}>Lý do hủy lịch</Text>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="Ví dụ: Khách đổi lịch"
            placeholderTextColor={colors.inkSoft}
            style={styles.input}
            multiline
            maxLength={300}
          />
          <Button title="Xác nhận hủy" variant="danger" onPress={confirmCancel} loading={busy} />
          <Button
            title="Quay lại"
            variant="outline"
            onPress={() => {
              setCancelMode(false);
              setActionError('');
            }}
            disabled={busy}
          />
        </Card>
      )}

      {canEdit && viewing.status === 'done' && (
        <Card>
          <Text style={styles.section}>Sau buổi xem</Text>
          <Button title="Ghi phản hồi của khách" onPress={() => navigation.navigate('FeedbackForm', { viewingId: id })} />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.lg, paddingBottom: 40 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  time: { fontFamily: font.bold, fontSize: 16, color: colors.spruce },
  title: { fontFamily: font.bold, fontSize: 22, color: colors.ink, marginBottom: 2 },
  line: { fontFamily: font.regular, fontSize: 15, color: colors.ink, marginTop: 4 },
  muted: { fontFamily: font.regular, fontSize: 14, color: colors.inkSoft, marginTop: 4 },
  section: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginBottom: spacing.md },
  notice: { fontFamily: font.medium, fontSize: 14, color: colors.spruceDeep, marginBottom: spacing.md },
  error: { fontFamily: font.regular, fontSize: 14, color: colors.danger, marginBottom: spacing.md },
  input: {
    minHeight: 80,
    paddingHorizontal: 14,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.ink,
    textAlignVertical: 'top',
    marginBottom: 8,
  },
});
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { viewingApi } from '../api/viewing.api';
import { customerApi } from '../api/customer.api';
import { propertyApi } from '../api/property.api';
import { getErrorMessage } from '../api/client';
import { syncViewingReminder } from '../services/reminders';
import Button from '../components/common/Button';
import ChipGroup from '../components/common/ChipGroup';
import EmptyState from '../components/common/EmptyState';
import ErrorView from '../components/common/ErrorView';
import Input from '../components/common/Input';
import Loader from '../components/common/Loader';
import { DURATION_OPTIONS } from '../utils/constants';
import { dateInputOf, parseDateTime } from '../utils/format';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

const DURATION_CHOICES = DURATION_OPTIONS.map((d) => ({ value: d, label: `${d} phút` }));

function PickRow({ title, subtitle, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.pick, selected && styles.pickOn]}
    >
      <Text style={styles.pickTitle} numberOfLines={1}>{title}</Text>
      {subtitle ? <Text style={styles.pickSub} numberOfLines={1}>{subtitle}</Text> : null}
    </Pressable>
  );
}

export default function ViewingFormScreen({ navigation }) {
  const [customers, setCustomers] = useState(null);
  const [properties, setProperties] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [dateText, setDateText] = useState(() => dateInputOf(new Date().toISOString()));
  const [timeText, setTimeText] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [meetingPoint, setMeetingPoint] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoadError('');
    Promise.all([customerApi.list({ limit: 50 }), propertyApi.list({ limit: 50 })])
      .then(([c, p]) => {
        setCustomers(c.data.data.items);
        setProperties(p.data.data.items.filter((x) => x.status !== 'sold'));
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    const found = {};
    if (!customerId) found.customerId = 'Chọn khách hàng';
    if (!propertyId) found.propertyId = 'Chọn bất động sản';

    const when = parseDateTime(dateText, timeText);
    if (!when) found.when = 'Nhập ngày dạng dd/mm/yyyy và giờ dạng HH:mm';
    else if (when.getTime() < Date.now()) found.when = 'Chọn thời điểm trong tương lai';

    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const res = await viewingApi.create({
        customerId,
        propertyId,
        scheduledAt: when.toISOString(),
        durationMin: duration,
        meetingPoint: meetingPoint.trim(),
      });
      const viewing = res.data.data.viewing;
      await syncViewingReminder(viewing).catch(() => {});
      navigation.replace('ViewingDetail', { id: viewing.id });
    } catch (err) {
      const details = err.response?.data?.details;
      if (details && typeof details === 'object' && !Array.isArray(details)) setErrors(details);
      setFormError(getErrorMessage(err));
      setSaving(false);
    }
  };

  if (loadError && !customers) return <ErrorView message={loadError} onRetry={load} />;
  if (!customers || !properties) return <Loader />;

  const timeError = errors.when || errors.scheduledAt;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {formError ? (
        <View style={styles.alert}>
          <Text style={styles.alertText}>{formError}</Text>
        </View>
      ) : null}

      <Text style={styles.section}>Khách hàng</Text>
      {customers.length === 0 ? (
        <EmptyState>Chưa có khách. Thêm khách ở tab Khách hàng trước khi đặt lịch.</EmptyState>
      ) : (
        customers.map((c) => (
          <PickRow
            key={c.id}
            title={c.name}
            subtitle={c.phone}
            selected={customerId === c.id}
            onPress={() => setCustomerId(c.id)}
          />
        ))
      )}
      {errors.customerId ? <Text style={styles.error}>{errors.customerId}</Text> : null}

      <Text style={styles.section}>Bất động sản</Text>
      {properties.length === 0 ? (
        <EmptyState>Chưa có căn đang bán được giao cho bạn.</EmptyState>
      ) : (
        properties.map((p) => (
          <PickRow
            key={p.id}
            title={`${p.code} - ${p.title}`}
            subtitle={p.district}
            selected={propertyId === p.id}
            onPress={() => setPropertyId(p.id)}
          />
        ))
      )}
      {errors.propertyId ? <Text style={styles.error}>{errors.propertyId}</Text> : null}

      <Text style={styles.section}>Thời gian</Text>
      <View style={styles.row}>
        <View style={styles.half}>
          <Input
            label="Ngày"
            value={dateText}
            onChangeText={setDateText}
            placeholder="dd/mm/yyyy"
            editable={!saving}
          />
        </View>
        <View style={styles.half}>
          <Input
            label="Giờ"
            value={timeText}
            onChangeText={setTimeText}
            placeholder="HH:mm"
            error={timeError}
            editable={!saving}
          />
        </View>
      </View>

      <Text style={styles.section}>Thời lượng</Text>
      <ChipGroup options={DURATION_CHOICES} value={duration} onChange={setDuration} disabled={saving} />

      <View style={styles.spacer} />
      <Input
        label="Điểm hẹn"
        value={meetingPoint}
        onChangeText={setMeetingPoint}
        placeholder="Ví dụ: Cổng khu A"
        editable={!saving}
      />

      <Button title="Đặt lịch xem" onPress={submit} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.lg, paddingBottom: 40 },
  alert: { backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: 12, marginBottom: spacing.md },
  alertText: { fontFamily: font.regular, fontSize: 14, color: colors.danger },
  section: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginTop: spacing.md, marginBottom: spacing.sm },
  error: { fontFamily: font.regular, fontSize: 13, color: colors.danger, marginBottom: spacing.sm },
  pick: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  pickOn: { borderColor: colors.spruce, backgroundColor: colors.spruceSoft },
  pickTitle: { fontFamily: font.medium, fontSize: 15, color: colors.ink },
  pickSub: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  spacer: { height: 14 },
});
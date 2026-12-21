import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { customerApi } from '../api/customer.api';
import { getErrorMessage } from '../api/client';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Loader from '../components/common/Loader';
import { PROPERTY_TYPE_LABELS } from '../utils/constants';
import { billionsToVnd, toBillions } from '../utils/format';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

const EMPTY = {
  name: '',
  phone: '',
  email: '',
  budgetMin: '',
  budgetMax: '',
  districts: '',
  types: [],
  bedrooms: '0',
  note: '',
};

function fromCustomer(c) {
  return {
    name: c.name,
    phone: c.phone,
    email: c.email || '',
    budgetMin: toBillions(c.budgetMin),
    budgetMax: toBillions(c.budgetMax),
    districts: c.districts.join(', '),
    types: c.types,
    bedrooms: String(c.bedrooms || 0),
    note: c.note || '',
  };
}

function validate(f) {
  const errors = {};
  if (f.name.trim().length < 2) errors.name = 'Tên cần ít nhất 2 ký tự';

  const digits = f.phone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 11) errors.phone = 'Số điện thoại cần đủ 10 số';

  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) {
    errors.email = 'Email chưa đúng';
  }

  const min = billionsToVnd(f.budgetMin);
  const max = billionsToVnd(f.budgetMax);
  if (min && max && min > max) errors.budgetMax = 'Mức tối đa phải lớn hơn mức tối thiểu';

  const beds = Number(f.bedrooms || 0);
  if (!Number.isInteger(beds) || beds < 0 || beds > 20) errors.bedrooms = 'Số phòng ngủ từ 0 đến 20';

  return errors;
}

function toPayload(f) {
  return {
    name: f.name.trim(),
    phone: f.phone.trim(),
    email: f.email.trim(),
    budgetMin: billionsToVnd(f.budgetMin),
    budgetMax: billionsToVnd(f.budgetMax),
    districts: f.districts.split(',').map((s) => s.trim()).filter(Boolean),
    types: f.types,
    bedrooms: Number(f.bedrooms || 0),
    note: f.note.trim(),
  };
}

export default function CustomerFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    customerApi
      .get(id)
      .then((res) => {
        if (active) setForm(fromCustomer(res.data.data.customer));
      })
      .catch((err) => {
        if (active) setFormError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const toggleType = (t) =>
    setForm((f) => ({
      ...f,
      types: f.types.includes(t) ? f.types.filter((x) => x !== t) : [...f.types, t],
    }));

  const save = async () => {
    const found = validate(form);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const payload = toPayload(form);
      if (isEdit) {
        await customerApi.update(id, payload);
        navigation.goBack();
      } else {
        const res = await customerApi.create(payload);
        navigation.replace('CustomerDetail', { id: res.data.data.customer.id });
      }
    } catch (err) {
      const details = err.response?.data?.details;
      if (details && typeof details === 'object' && !Array.isArray(details)) setErrors(details);
      setFormError(getErrorMessage(err));
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {formError ? (
        <View style={styles.alert}>
          <Text style={styles.alertText}>{formError}</Text>
        </View>
      ) : null}

      <Input label="Họ tên" value={form.name} onChangeText={set('name')} error={errors.name} />
      <Input
        label="Số điện thoại"
        value={form.phone}
        onChangeText={set('phone')}
        error={errors.phone}
        keyboardType="phone-pad"
        hint="Dùng để tránh tạo trùng khách"
      />
      <Input
        label="Email"
        value={form.email}
        onChangeText={set('email')}
        error={errors.email}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Input
        label="Ngân sách từ (tỷ đồng)"
        value={form.budgetMin}
        onChangeText={set('budgetMin')}
        error={errors.budgetMin}
        keyboardType="decimal-pad"
      />
      <Input
        label="Ngân sách đến (tỷ đồng)"
        value={form.budgetMax}
        onChangeText={set('budgetMax')}
        error={errors.budgetMax}
        keyboardType="decimal-pad"
      />
      <Input
        label="Khu vực mong muốn"
        value={form.districts}
        onChangeText={set('districts')}
        hint="Ngăn cách bằng dấu phẩy"
      />
      <Input
        label="Ít nhất bao nhiêu phòng ngủ"
        value={form.bedrooms}
        onChangeText={set('bedrooms')}
        error={errors.bedrooms}
        keyboardType="number-pad"
        hint="0 nghĩa là không yêu cầu"
      />

      <Text style={styles.label}>Loại hình quan tâm</Text>
      <View style={styles.chipRow}>
        {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => {
          const on = form.types.includes(key);
          return (
            <Pressable
              key={key}
              onPress={() => toggleType(key)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.typeChip, on && styles.typeChipOn]}
            >
              <Text style={[styles.typeText, on && styles.typeTextOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Input
        label="Ghi chú"
        value={form.note}
        onChangeText={set('note')}
        multiline
        style={styles.multiline}
      />

      <Button title={isEdit ? 'Lưu thay đổi' : 'Tạo khách hàng'} onPress={save} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.lg, paddingBottom: 40 },
  alert: { backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: 12, marginBottom: spacing.md },
  alertText: { fontFamily: font.regular, fontSize: 14, color: colors.danger },
  label: { fontFamily: font.medium, fontSize: 14, color: colors.inkSoft, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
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
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
});
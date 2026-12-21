import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { feedbackApi } from '../api/feedback.api';
import { getErrorMessage } from '../api/client';
import Button from '../components/common/Button';
import ChipGroup from '../components/common/ChipGroup';
import Input from '../components/common/Input';
import { INTEREST_LABELS } from '../utils/constants';
import { billionsToVnd } from '../utils/format';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

const INTEREST_CHOICES = Object.entries(INTEREST_LABELS).map(([value, label]) => ({ value, label }));

export default function FeedbackFormScreen({ route, navigation }) {
  const { viewingId } = route.params;
  const [interest, setInterest] = useState('high');
  const [offer, setOffer] = useState('');
  const [comment, setComment] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setError('');
    if (offer.trim() && !(Number(offer.replace(',', '.')) >= 0)) {
      setError('Giá khách đề nghị phải là số, ví dụ 11,5');
      return;
    }

    setSaving(true);
    try {
      await feedbackApi.create({
        viewingId,
        interest,
        offerPrice: billionsToVnd(offer),
        comment: comment.trim(),
        nextStep: nextStep.trim(),
      });
      Alert.alert('Đã lưu phản hồi', 'Quản lý sẽ thấy phản hồi này trên website.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {error ? (
        <View style={styles.alert}>
          <Text style={styles.alertText}>{error}</Text>
        </View>
      ) : null}

      <Text style={styles.section}>Mức quan tâm của khách</Text>
      <ChipGroup options={INTEREST_CHOICES} value={interest} onChange={setInterest} disabled={saving} />

      <View style={styles.spacer} />
      <Input
        label="Khách đề nghị (tỷ đồng)"
        value={offer}
        onChangeText={setOffer}
        keyboardType="decimal-pad"
        placeholder="Ví dụ: 11,5"
        editable={!saving}
      />
      <Input
        label="Nhận xét của khách"
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={1000}
        style={styles.multiline}
        editable={!saving}
      />
      <Input
        label="Bước tiếp theo"
        value={nextStep}
        onChangeText={setNextStep}
        maxLength={300}
        placeholder="Ví dụ: Gửi bảng phí quản lý"
        editable={!saving}
      />

      <Button title="Lưu phản hồi" onPress={submit} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.lg, paddingBottom: 40 },
  alert: { backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: 12, marginBottom: spacing.md },
  alertText: { fontFamily: font.regular, fontSize: 14, color: colors.danger },
  section: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginBottom: spacing.sm },
  spacer: { height: 14 },
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
});
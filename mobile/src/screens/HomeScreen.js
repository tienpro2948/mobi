import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/dashboard.api';
import useApi from '../hooks/useApi';
import Card from '../components/common/Card';
import EmptyState from '../components/common/EmptyState';
import ErrorView from '../components/common/ErrorView';
import Loader from '../components/common/Loader';
import ViewingItem from '../components/viewing/ViewingItem';
import { OPEN_STAGES } from '../utils/constants';
import { colors } from '../theme/colors';
import { font, spacing } from '../theme/spacing';

function Metric({ label, value }) {
  return (
    <Card style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </Card>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { data, error, loading, refreshing, reload, refresh } = useApi(
    () => dashboardApi.summary().then((res) => res.data.data),
    []
  );

  if (loading && !data) return <Loader />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const openDeals = OPEN_STAGES.reduce((sum, s) => sum + (data.opportunities[s] || 0), 0);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.spruce} />}
    >
      <Text style={styles.greeting}>Xin chào, {user.name}</Text>
      <Text style={styles.lead}>Việc cần làm hôm nay.</Text>

      <View style={styles.metrics}>
        <Metric label="Khách hàng" value={data.customers} />
        <Metric label="Lịch xem hôm nay" value={data.viewingsToday} />
        <Metric label="Lịch 7 ngày tới" value={data.viewingsNext7Days} />
        <Metric label="Cơ hội đang mở" value={openDeals} />
      </View>

      <Text style={styles.section}>Lịch xem hôm nay</Text>
      {data.todayViewings.length === 0 ? (
        <EmptyState>Hôm nay không có buổi xem nào.</EmptyState>
      ) : (
        data.todayViewings.map((v) => <ViewingItem key={v.id} viewing={v} />)
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.lg, paddingTop: 56, paddingBottom: 32 },
  greeting: { fontFamily: font.bold, fontSize: 22, color: colors.ink },
  lead: { fontFamily: font.regular, fontSize: 14, color: colors.inkSoft, marginTop: 2, marginBottom: spacing.lg },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.md },
  metric: { width: '48%' },
  metricValue: { fontFamily: font.bold, fontSize: 26, color: colors.spruce },
  metricLabel: { fontFamily: font.regular, fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  section: { fontFamily: font.bold, fontSize: 16, color: colors.ink, marginTop: spacing.md, marginBottom: spacing.sm },
  error: { fontFamily: font.regular, fontSize: 14, color: colors.danger, marginTop: spacing.md },
});
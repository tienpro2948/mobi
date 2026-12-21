import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { feedbackApi } from '../api/feedback.api';
import useApi from '../hooks/useApi';
import EmptyState from '../components/common/EmptyState';
import ErrorView from '../components/common/ErrorView';
import Loader from '../components/common/Loader';
import FeedbackItem from '../components/feedback/FeedbackItem';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

export default function FeedbackListScreen() {
  const { data, error, loading, refreshing, reload, refresh } = useApi(
    () => feedbackApi.list({ limit: 50 }).then((res) => res.data.data),
    []
  );

  if (loading && !data) return <Loader />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      style={styles.screen}
      data={data?.items || []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <FeedbackItem feedback={item} />}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.spruce} />}
      ListEmptyComponent={
        <EmptyState>Chưa có phản hồi nào. Ghi phản hồi sau khi buổi xem đã hoàn thành.</EmptyState>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  list: { padding: spacing.lg, paddingBottom: 40 },
});
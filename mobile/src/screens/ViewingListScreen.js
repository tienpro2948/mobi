import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { viewingApi } from '../api/viewing.api';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import Button from '../components/common/Button';
import ChipGroup from '../components/common/ChipGroup';
import EmptyState from '../components/common/EmptyState';
import ErrorView from '../components/common/ErrorView';
import Loader from '../components/common/Loader';
import ViewingItem from '../components/viewing/ViewingItem';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

const FILTERS = [
  { value: 'upcoming', label: 'Sắp tới' },
  { value: 'done', label: 'Đã xem' },
  { value: 'cancelled', label: 'Đã hủy' },
];

function queryFor(filter) {
  if (filter === 'upcoming') {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return { from: start.toISOString(), order: 'asc', limit: 50 };
  }
  return { status: filter, order: 'desc', limit: 50 };
}

function emptyText(filter, canEdit) {
  if (filter === 'upcoming') {
    return canEdit ? 'Chưa có lịch xem sắp tới. Bấm Đặt lịch xem để thêm.' : 'Chưa có lịch xem sắp tới.';
  }
  if (filter === 'done') return 'Chưa có buổi xem nào đã hoàn thành.';
  return 'Chưa có lịch nào bị hủy.';
}

export default function ViewingListScreen({ navigation }) {
  const { user } = useAuth();
  const canEdit = user.role === 'agent';
  const [filter, setFilter] = useState('upcoming');

  const { data, error, loading, refreshing, reload, refresh } = useApi(
    () => viewingApi.list(queryFor(filter)).then((res) => res.data.data),
    [filter]
  );

  return (
    <View style={styles.screen}>
      <View style={styles.filters}>
        <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />
      </View>

      {loading && !data ? (
        <Loader />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data?.items || []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('ViewingDetail', { id: item.id })}
            >
              <ViewingItem viewing={item} />
            </Pressable>
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.spruce} />}
          ListEmptyComponent={<EmptyState>{emptyText(filter, canEdit)}</EmptyState>}
        />
      )}

      {canEdit && (
        <View style={styles.footer}>
          <Button title="Đặt lịch xem" onPress={() => navigation.navigate('ViewingForm')} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  filters: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
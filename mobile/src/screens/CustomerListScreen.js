import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { customerApi } from '../api/customer.api';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorView from '../components/common/ErrorView';
import Loader from '../components/common/Loader';
import CustomerItem from '../components/customer/CustomerItem';
import { colors } from '../theme/colors';
import { font, radius, spacing } from '../theme/spacing';

export default function CustomerListScreen({ navigation }) {
  const { user } = useAuth();
  const canEdit = user.role === 'agent';

  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const { data, error, loading, refreshing, reload, refresh } = useApi(() => {
    const params = { limit: 50 };
    if (search) params.q = search;
    return customerApi.list(params).then((res) => res.data.data);
  }, [search]);

  const emptyText = search
    ? 'Không có khách nào khớp tìm kiếm.'
    : canEdit
      ? 'Chưa có khách nào. Bấm Thêm khách để bắt đầu.'
      : 'Chưa có khách nào.';

  return (
    <View style={styles.screen}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Tìm theo tên hoặc số điện thoại"
        placeholderTextColor={colors.inkSoft}
        style={styles.search}
        autoCorrect={false}
      />

      {loading && !data ? (
        <Loader />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data?.items || []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CustomerItem customer={item} onPress={() => navigation.navigate('CustomerDetail', { id: item.id })} />
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.spruce} />}
          ListEmptyComponent={<EmptyState>{emptyText}</EmptyState>}
        />
      )}

      {canEdit && (
        <View style={styles.footer}>
          <Button title="Thêm khách" onPress={() => navigation.navigate('CustomerForm', {})} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  search: {
    margin: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: 14,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.ink,
  },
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
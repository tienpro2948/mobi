import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ViewingListScreen from '../screens/ViewingListScreen';
import ViewingDetailScreen from '../screens/ViewingDetailScreen';
import ViewingFormScreen from '../screens/ViewingFormScreen';
import FeedbackFormScreen from '../screens/FeedbackFormScreen';
import { colors } from '../theme/colors';
import { font } from '../theme/spacing';

const Stack = createNativeStackNavigator();

export default function ViewingStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: font.bold },
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Screen name="ViewingList" component={ViewingListScreen} options={{ title: 'Lịch xem nhà' }} />
      <Stack.Screen name="ViewingDetail" component={ViewingDetailScreen} options={{ title: 'Chi tiết lịch xem' }} />
      <Stack.Screen name="ViewingForm" component={ViewingFormScreen} options={{ title: 'Đặt lịch xem' }} />
      <Stack.Screen name="FeedbackForm" component={FeedbackFormScreen} options={{ title: 'Ghi phản hồi' }} />
    </Stack.Navigator>
  );
}
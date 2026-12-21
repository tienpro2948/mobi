import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CustomerListScreen from '../screens/CustomerListScreen';
import CustomerDetailScreen from '../screens/CustomerDetailScreen';
import CustomerFormScreen from '../screens/CustomerFormScreen';
import { colors } from '../theme/colors';
import { font } from '../theme/spacing';

const Stack = createNativeStackNavigator();

export default function CustomerStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: font.bold },
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Screen name="CustomerList" component={CustomerListScreen} options={{ title: 'Khách hàng' }} />
      <Stack.Screen name="CustomerDetail" component={CustomerDetailScreen} options={{ title: 'Chi tiết khách' }} />
      <Stack.Screen
        name="CustomerForm"
        component={CustomerFormScreen}
        options={({ route }) => ({ title: route.params?.id ? 'Sửa khách hàng' : 'Thêm khách hàng' })}
      />
    </Stack.Navigator>
  );
}
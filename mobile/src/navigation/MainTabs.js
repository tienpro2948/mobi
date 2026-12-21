import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import FeedbackListScreen from '../screens/FeedbackListScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CustomerStack from './CustomerStack';
import ViewingStack from './ViewingStack';
import { colors } from '../theme/colors';
import { font } from '../theme/spacing';

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.spruce,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12 },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Tổng quan' }} />
      <Tab.Screen name="Customers" component={CustomerStack} options={{ title: 'Khách hàng' }} />
      <Tab.Screen name="Viewings" component={ViewingStack} options={{ title: 'Lịch xem' }} />
      <Tab.Screen
        name="Feedback"
        component={FeedbackListScreen}
        options={{
          title: 'Phản hồi',
          headerShown: true,
          headerTitle: 'Nhật ký phản hồi',
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: font.bold },
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Cá nhân' }} />
    </Tab.Navigator>
  );
}
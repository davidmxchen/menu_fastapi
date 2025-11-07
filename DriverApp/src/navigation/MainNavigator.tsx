import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth } from '../context/AuthContext';

// Screens
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
// Try with explicit extension
import OrdersScreen from '../screens/OrdersScreen.tsx';
import ProfileScreen from '../screens/ProfileScreen';
import DeliveryScreen from '../screens/DeliveryScreen';

// Icons
import Ionicons from 'react-native-vector-icons/Ionicons';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
  </Stack.Navigator>
);

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName;

        if (route.name === 'Home') {
          iconName = focused ? 'home' : 'home-outline';
        } else if (route.name === 'Orders') {
          iconName = focused ? 'list' : 'list-outline';
        } else if (route.name === 'Profile') {
          iconName = focused ? 'person' : 'person-outline';
        }

        return <Ionicons name={iconName} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Orders" component={OrdersScreen} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

const DeliveryStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="Delivery" 
      component={DeliveryScreen}
      options={{ headerShown: false }} 
    />
  </Stack.Navigator>
);

const MainNavigator = () => {
  const { isAuthenticated, isInDelivery } = useAuth();

  if (!isAuthenticated) {
    return <AuthStack />;
  }

  if (isInDelivery) {
    return <DeliveryStack />;
  }

  return <MainTabs />;
};

export default MainNavigator;

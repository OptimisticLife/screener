import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { TouchableOpacity, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { Bookmark, Layers, TrendingUp, Wallet } from 'lucide-react-native';

import { AuthProvider, useApp } from './src/context/AuthContext';
import { COLORS } from './src/theme/tokens';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ScreenerScreen } from './src/screens/ScreenerScreen';
import { WatchlistScreen } from './src/screens/WatchlistScreen';
import { PortfolioScreen } from './src/screens/PortfolioScreen';
import { StockDetailScreen } from './src/screens/StockDetailScreen';
import { AuthScreen } from './src/screens/AuthScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs({ navigation }) {
  const { user, logout } = useApp();

  const headerRight = () => (
    <TouchableOpacity
      onPress={() => {
        Haptics.selectionAsync();
        if (user) logout();
        else navigation.navigate('Auth');
      }}
      style={{
        marginRight: 14,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: COLORS.subtle
      }}
    >
      <Text style={{ fontSize: 12, color: COLORS.ink }}>
        {user ? user.displayName?.split(' ')[0] || 'Account' : 'Sign In'}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.canvas },
        headerShadowVisible: false,
        headerTintColor: COLORS.ink,
        headerTitleStyle: { fontWeight: '400', fontSize: 18 },
        headerRight,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          paddingTop: 6
        },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.inkMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '400' }
      }}
      screenListeners={{
        tabPress: () => Haptics.selectionAsync()
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'BreezyTrade',
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => <Layers size={size - 2} color={color} />
        }}
      />
      <Tab.Screen
        name="Screener"
        component={ScreenerScreen}
        options={{
          title: 'Screener',
          tabBarIcon: ({ color, size }) => <TrendingUp size={size - 2} color={color} />
        }}
      />
      <Tab.Screen
        name="Watchlist"
        component={WatchlistScreen}
        options={{
          title: 'Watchlist',
          tabBarIcon: ({ color, size }) => <Bookmark size={size - 2} color={color} />
        }}
      />
      <Tab.Screen
        name="Portfolio"
        component={PortfolioScreen}
        options={{
          title: 'Portfolio',
          tabBarIcon: ({ color, size }) => <Wallet size={size - 2} color={color} />
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="dark" backgroundColor={COLORS.canvas} />
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: COLORS.canvas },
              headerShadowVisible: false,
              headerTintColor: COLORS.ink,
              headerTitleStyle: { fontWeight: '400', fontSize: 17 },
              contentStyle: { backgroundColor: COLORS.canvas }
            }}
          >
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="StockDetail" component={StockDetailScreen} />
            <Stack.Screen
              name="Auth"
              component={AuthScreen}
              options={{ presentation: 'modal', title: 'Account' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

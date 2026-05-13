import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StatusBar, Text, TouchableOpacity } from 'react-native';
import { LayoutDashboard, Container, FileText, AlertCircle, RefreshCw } from 'lucide-react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDb } from './src/database';
import { AuthProvider, useAuth } from './src/AuthContext';

import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import TanksScreen from './src/screens/TanksScreen';
import ReportScreen from './src/screens/ReportScreen';
import AddTransactionScreen from './src/screens/AddTransactionScreen';
import AddTankScreen from './src/screens/AddTankScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1e1e1e' },
        headerTintColor: '#fff',
        tabBarStyle: { backgroundColor: '#1e1e1e', borderTopColor: '#2a2a2a' },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#a0a0a0',
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Tanks"
        component={TanksScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Container color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportScreen}
        options={{
          tabBarIcon: ({ color, size }) => <FileText color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

function Navigation() {
  const { user } = useAuth();
  const [dbState, setDbState] = useState('loading'); // loading, ready, error
  const [errorMsg, setErrorMsg] = useState('');

  const setupDatabase = async () => {
    try {
      setDbState('loading');
      await initDb();
      setDbState('ready');
    } catch (e) {
      console.error("Database initialization failed", e);
      setErrorMsg(e.message || "Could not connect to local database.");
      setDbState('error');
    }
  };

  useEffect(() => {
    setupDatabase();
  }, []);

  if (dbState === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={{ color: '#a0a0a0', marginTop: 12 }}>Initializing Database...</Text>
      </View>
    );
  }

  if (dbState === 'error') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212', padding: 20 }}>
        <AlertCircle color="#ef4444" size={48} />
        <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: 'bold', marginTop: 16, textAlign: 'center' }}>Critical Error</Text>
        <Text style={{ color: '#a0a0a0', marginTop: 8, textAlign: 'center' }}>{errorMsg}</Text>
        <TouchableOpacity
          style={{ backgroundColor: '#2563eb', padding: 12, borderRadius: 8, marginTop: 24, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          onPress={setupDatabase}
        >
          <RefreshCw color="#fff" size={18} />
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Retry Connection</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" />
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#121212' } }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="MainApp" component={MainTabs} />
            <Stack.Screen name="AddTransaction" component={AddTransactionScreen} />
            <Stack.Screen name="AddTank" component={AddTankScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Navigation />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

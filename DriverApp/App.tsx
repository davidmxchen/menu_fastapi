/**
 * Driver App - React Native
 * Food Delivery Driver Mobile Application
 */

import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'react-native';

// Import the main navigator from src
import MainNavigator from './src/navigation/MainNavigator';
// Import global state provider if needed
import { AuthProvider } from './src/context/AuthContext';

const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AuthProvider>
        <NavigationContainer>
          <MainNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
};

export default App;

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/contexts/AppContext';
import { AuthProvider } from './src/contexts/AuthContext';
import Navigation from './src/navigation';
import { LogBox, Platform } from 'react-native';

// Ignore specific warnings
LogBox.ignoreLogs([
  'ViewPropTypes will be removed',
  'AsyncStorage has been extracted',
  'Sending `onAnimatedValueUpdate`',
  'Non-serializable values were found in the navigation state',
]);

// Create a placeholder logo asset
const createPlaceholderLogo = async () => {
  if (Platform.OS === 'web') return;
  
  const fs = require('expo-file-system');
  const assetDir = `${fs.documentDirectory}assets`;
  
  try {
    // Create assets directory if it doesn't exist
    const dirInfo = await fs.getInfoAsync(assetDir);
    if (!dirInfo.exists) {
      await fs.makeDirectoryAsync(assetDir);
    }
    
    // Check if logo already exists
    const logoPath = `${assetDir}/logo.png`;
    const logoInfo = await fs.getInfoAsync(logoPath);
    
    if (!logoInfo.exists) {
      // In a real app, you would include a real logo in the assets folder
      // For this example, we'll just create a placeholder
      console.log('Logo asset not found. In a real app, include a logo in the assets folder.');
    }
  } catch (error) {
    console.error('Error creating placeholder logo:', error);
  }
};

export default function App() {
  useEffect(() => {
    createPlaceholderLogo();
  }, []);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <AuthProvider>
          <Navigation />
          <StatusBar style="auto" />
        </AuthProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
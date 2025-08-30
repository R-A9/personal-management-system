import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/useColorScheme';
import { SyncService } from '@/services/syncService';
import { DatabaseManagementService } from '@/services/expenseService';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Initialize services when app starts
  useEffect(() => {
    const initializeServices = async () => {
      try {
        console.log('🚀 Initializing app services...');
        
        // Initialize database
        await DatabaseManagementService.migrateFromLegacy();
        
        // Initialize sync service
        await SyncService.initialize();
        
        console.log('✅ App services initialized successfully');
      } catch (error) {
        console.error('❌ Failed to initialize app services:', error);
      }
    };

    if (loaded) {
      initializeServices();
    }
  }, [loaded]);

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { AppProvider } from './src/context/AppContext';
import { AuthProvider } from './src/context/AuthContext';
import { BookingProvider } from './src/context/BookingContext';
import { PetProvider } from './src/context/PetContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { clinicService } from './src/services/clinicService';

void SplashScreen.preventAutoHideAsync();

/** Providers are scoped to the signed-in user: each one reloads when the session changes. */
function AppContent() {
  // Load registered clinics once so screens that read the shared cache have them.
  useEffect(() => {
    void clinicService.list().catch(() => {});
  }, []);

  return (
    <AuthProvider>
      <AppProvider>
        <PetProvider>
          <BookingProvider>
            <StatusBar style="dark" />
            <RootNavigator />
          </BookingProvider>
        </PetProvider>
      </AppProvider>
    </AuthProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

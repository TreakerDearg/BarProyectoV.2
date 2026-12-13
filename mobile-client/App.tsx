// ─────────────────────────────────────────────────────────────────────────────
// NEBULA BAR — App Entry Point (SDK 57 / React 19 / RN 0.86)
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// ── Fuentes NEBULA EMBER (Fraunces display + Inter UI, 6 pesos) ──────────────
import {
  useFonts,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';

// ── Core services ─────────────────────────────────────────────────────────────
import { socketService }  from './src/socket/socketService';
import { useAuthStore }   from './src/stores/useAuthStore';

// ── Navigator & Updates ───────────────────────────────────────────────────────
import AppNavigator from './src/navigation/AppNavigator';
import { AppUpdateBanner } from './src/components/AppUpdateBanner';

// ── Theme ─────────────────────────────────────────────────────────────────────
import { Colors } from './src/theme/colors';

// SDK 57: preventAutoHideAsync es async y puede fallar silenciosamente
SplashScreen.preventAutoHideAsync().catch(() => {});

// ── Navigation theme (Nocturne) ───────────────────────────────────────────────
// Definimos fonts explícitamente para no depender del build ESM de
// @react-navigation/native (que Metro no puede resolver con commonjs).
// react-navigation 7.x requiere las 4 claves: regular, medium, bold, heavy.
const NavigationTheme = {
  dark: true,
  colors: {
    primary:      Colors.primary,
    background:   Colors.background,
    card:         Colors.background,
    text:         Colors.onSurface,
    border:       Colors.outlineVariant,
    notification: Colors.error,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' as const },
    medium:  { fontFamily: 'System', fontWeight: '500' as const },
    bold:    { fontFamily: 'System', fontWeight: '600' as const },
    heavy:   { fontFamily: 'System', fontWeight: '700' as const },
  },
};

// ── Componente principal ──────────────────────────────────────────────────────
export default function App() {
  const loadSession = useAuthStore((s) => s.loadSession);

  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // Inicializar sesión y socket una sola vez
  useEffect(() => {
    loadSession();
    socketService.connect();
    return () => socketService.disconnect();
  }, []);

  // Ocultar splash cuando las fuentes estén listas
  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded || fontError) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  // Mostrar fondo mientras cargan las fuentes
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: Colors.background }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View
          style={{ flex: 1, backgroundColor: Colors.background }}
          onLayout={onLayoutRootView}
        >
          <StatusBar style="light" />
          <NavigationContainer theme={NavigationTheme}>
            <AppNavigator />
          </NavigationContainer>
          <AppUpdateBanner />
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

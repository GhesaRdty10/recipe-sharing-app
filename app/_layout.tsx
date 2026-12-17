import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { ToastProvider } from '../components/Toast';
import { motion } from '../constants/theme';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { RecipeDraftProvider } from '../context/RecipeDraftContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';

function AppStack() {
  const { colors, isDark, reduceMotion } = useTheme();
  const { session, configured, loading, onboardingSeen } = useAuth();
  const [loaded, error] = useFonts({
    ...Feather.font,
    ...Ionicons.font,
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
    Poppins_600SemiBold, Poppins_700Bold,
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {error ? (
        <Text style={{ margin: 32, color: colors.text }}>
          Could not load the app fonts. Please reload Dapur Bersama.
        </Text>
      ) : !loaded || loading ? (
        <ActivityIndicator accessibilityLabel="Starting Dapur Bersama" style={{ flex: 1 }} color={colors.focus} />
      ) : !configured ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 32, gap: 12 }}>
          <Text style={{ color: colors.text, fontFamily: 'Poppins_700Bold', fontSize: 22 }}>
            Set up Supabase
          </Text>
          <Text style={{ color: colors.textSoft, fontFamily: 'Inter_400Regular', lineHeight: 22 }}>
            In recipe-sharing-app, fill in both settings in .env using .env.example as a guide.
            Then restart Expo with npx expo start --clear.
          </Text>
        </View>
      ) : (
        <RecipeDraftProvider>
          <Stack screenOptions={{
            headerShown: false, contentStyle: { backgroundColor: colors.bg },
            animation: reduceMotion ? 'none' : Platform.OS === 'ios' ? 'simple_push' : 'slide_from_right',
            animationDuration: reduceMotion ? 0 : motion.base,
          }}>
            <Stack.Screen name="index" />
            <Stack.Protected guard={onboardingSeen || !!session}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="recipe/[id]/index" />
              <Stack.Screen name="recipe/[id]/comments" />
              <Stack.Screen name="user/[id]" />
            </Stack.Protected>
            <Stack.Protected guard={!!session}>
              <Stack.Screen name="settings" />
              <Stack.Screen name="recipe-form/basics" />
              <Stack.Screen name="recipe-form/manage" />
            </Stack.Protected>
            <Stack.Protected guard={!session}>
              <Stack.Screen name="welcome" />
              <Stack.Screen name="(auth)/login" />
              <Stack.Screen name="(auth)/register" />
            </Stack.Protected>
          </Stack>
        </RecipeDraftProvider>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppStack />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

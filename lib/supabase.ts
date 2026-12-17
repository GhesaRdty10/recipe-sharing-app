import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform, type AppStateStatus } from 'react-native';

function createSupabaseClient(): SupabaseClient | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;

  try {
    return createClient(url, key, {
      auth: {
        ...(Platform.OS !== 'web' && { storage: AsyncStorage }),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        lock: processLock,
      },
    });
  } catch {
    // Configuration errors must never expose credentials in a UI or log.
    return null;
  }
}

export const supabase = createSupabaseClient();

export function watchAppState(client: SupabaseClient) {
  if (Platform.OS === 'web') return;

  function updateRefresh(state: AppStateStatus) {
    if (state === 'active') {
      void client.auth.startAutoRefresh();
    } else {
      void client.auth.stopAutoRefresh();
    }
  }

  const subscription = AppState.addEventListener('change', updateRefresh);
  updateRefresh(AppState.currentState === 'active' ? 'active' : 'inactive');
  return () => {
    subscription.remove();
    void client.auth.stopAutoRefresh();
  };
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { colors } from '../constants/theme';
import type { ThemeMode } from '../types';

const THEME_KEY = 'dapur-bersama.theme';

interface ThemeState {
  mode: ThemeMode;
  isDark: boolean;
  reduceMotion: boolean;
  colors: typeof colors.light;
  setMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [mode, setPreference] = useState<ThemeMode>('system');
  const [ready, setReady] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';

  useEffect(() => {
    let awaitingInitial = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
      awaitingInitial = false;
      setReduceMotion(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (awaitingInitial) setReduceMotion(enabled);
    }).catch(() => { /* Keep motion off if the device preference is unavailable. */ });
    return () => {
      awaitingInitial = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        const saved = await AsyncStorage.getItem(THEME_KEY);
        if (mounted && (saved === 'light' || saved === 'dark' || saved === 'system')) {
          setPreference(saved);
        }
      } catch {
        // Stay in system mode if local storage is unavailable.
      } finally {
        if (mounted) setReady(true);
      }
    }
    void restore();
    return () => { mounted = false; };
  }, []);

  async function setMode(next: ThemeMode) {
    await AsyncStorage.setItem(THEME_KEY, next);
    setPreference(next);
  }

  if (!ready) return null;
  return (
    <ThemeContext.Provider value={{ mode, isDark, reduceMotion, colors: isDark ? colors.dark : colors.light, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme requires ThemeProvider');
  return value;
}

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius, shadows } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useEntrance } from './Motion';

type Notice = { id: number; message: string; info: boolean };
type ShowToast = (message: string, info?: boolean) => void;
const ToastContext = createContext<ShowToast | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [notice, setNotice] = useState<Notice>();
  const viewer = useMemo(() => ({ userId }), [userId]);
  const active = useRef(viewer);
  const serial = useRef(0);

  // Late writes from a previous login must not show feedback to another cook.
  useLayoutEffect(() => {
    active.current = viewer;
    setNotice(undefined);
  }, [viewer]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 2400);
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(notice.message);
    return () => clearTimeout(timer);
  }, [notice]);

  const show = useCallback<ShowToast>((message, info = false) => {
    if (active.current === viewer) setNotice({ id: ++serial.current, message, info });
  }, [viewer]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {notice && <Toast key={notice.id} notice={notice} />}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast requires ToastProvider');
  return show;
}

function Toast({ notice }: { notice: Notice }) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const entrance = useEntrance(-18);
  return (
    <View pointerEvents="none" style={[styles.position, { top: top + 8 }]}>
      <Animated.View style={[styles.pill, entrance, {
        backgroundColor: notice.info ? colors.chipText : colors.primary, borderColor: colors.outline,
      }]}>
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: colors.onPrimary }]}>
          {notice.message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  pill: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: radius.pill, borderWidth: 1, boxShadow: shadows.card },
  message: { fontFamily: fonts.medium, fontSize: 13, textAlign: 'center' },
});

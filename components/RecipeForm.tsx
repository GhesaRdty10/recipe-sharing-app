import Feather from '@expo/vector-icons/Feather';
import { useRef, useState, type ComponentProps, type PropsWithChildren } from 'react';
import {
  ActivityIndicator, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { pickPhoto } from '../lib/storage';
import { ErrorText } from './ui';

type IconName = ComponentProps<typeof Feather>['name'];

export function IconButton({ icon, label, onPress, disabled, danger, filled }: {
  icon: IconName; label: string; onPress: () => void;
  disabled?: boolean; danger?: boolean; filled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      accessibilityState={{ disabled }} hitSlop={4} onPress={onPress} style={({ pressed }) => [styles.icon, {
        backgroundColor: filled ? colors.chip : colors.surfaceElevated,
        opacity: disabled ? 0.3 : pressed ? 0.6 : 1,
      }]}>
      <Feather name={icon} color={danger ? colors.heart : filled ? colors.chipText : colors.text} size={17} />
    </Pressable>
  );
}

export function RecipePage({ title, step, onBack, children }: PropsWithChildren<{
  title: string; step?: 1 | 2; onBack: () => void;
}>) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <IconButton icon={step === 1 ? 'x' : 'arrow-left'} label={step === 1 ? 'Close' : 'Go back'} onPress={onBack} />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.counter, { color: colors.textMuted }]}>{step ? `${step} / 2` : ''}</Text>
      </View>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Choice({ label, selected, onPress, expand }: {
  label: string; selected: boolean; onPress: () => void; expand?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
      style={[styles.pill, expand && { flex: 1 }, {
        backgroundColor: selected ? colors.chip : colors.surface,
        borderColor: selected ? colors.chip : colors.border,
      }]}>
      <Text style={{
        fontSize: 13, fontFamily: selected ? fonts.semibold : fonts.medium,
        color: selected ? colors.chipText : colors.textMuted,
      }}>{label}</Text>
    </Pressable>
  );
}

export function PhotoField({ uri, onChange, step, error }: {
  uri?: string; onChange: (uri: string) => void; step?: number; error?: string;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const picking = useRef(false);
  const small = step !== undefined;

  async function choose() {
    if (picking.current) return;
    picking.current = true;
    Keyboard.dismiss();
    setIssue('');
    setBusy(true);
    try {
      const photo = await pickPhoto();
      if (photo) onChange(photo);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setIssue(message.startsWith('Allow photo access') ? message : 'Could not open Photos. Please try again.');
    } finally {
      setBusy(false);
      picking.current = false;
    }
  }

  const label = small ? (uri ? 'Replace photo' : 'Add optional photo')
    : uri ? 'Change photo' : 'Upload Dish Photo';
  return (
    <View style={{ gap: 8 }}>
      <View style={small && styles.smallRow}>
        <Pressable onPress={choose} disabled={busy} accessibilityRole="button"
          accessibilityState={{ busy, disabled: busy }} accessibilityHint={error}
          accessibilityLabel={small ? `${label} for step ${step}` : label}
          style={small ? styles.smallPhoto : [styles.hero, {
            backgroundColor: colors.surface, borderColor: error ? colors.heart : colors.outline,
            borderWidth: uri ? 0 : 2,
          }]}>
          {!!uri && <Image source={{ uri }} style={small ? styles.thumb : StyleSheet.absoluteFill} />}
          {!!uri && !small && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0000004D' }]} />}
          <View style={[styles.photoLabel, !!uri && !small && { backgroundColor: colors.onPrimary }]}>
            {busy ? <ActivityIndicator color={colors.focus} /> : (
              <Feather name="image" size={small ? 16 : 20} color={uri && !small ? colors.primary : colors.link} />
            )}
            <Text style={{ fontFamily: fonts.heading, fontSize: small ? 12 : 14,
              color: uri && !small ? colors.chipText : colors.link }}>{label}</Text>
          </View>
          {!uri && !small && <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 }}>
            Tap to choose a photo
          </Text>}
        </Pressable>
        {small && !!uri && (
          <IconButton icon="x" label={`Remove photo for step ${step}`} onPress={() => onChange('')} />
        )}
      </View>
      {!!(issue || error) && <ErrorText message={issue || error || ''} />}
    </View>
  );
}

export function Skeleton({ height = 44, label }: { height?: number; label?: string }) {
  const { colors } = useTheme();
  return <View accessible={!!label} accessibilityLabel={label} accessibilityState={label ? { busy: true } : undefined}
    style={{ height, backgroundColor: colors.easySurface, borderRadius: radius.input }} />;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 18,
    borderBottomWidth: 1,
  },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.title, fontSize: 17 },
  counter: { minWidth: 36, textAlign: 'right', fontSize: 12, fontFamily: fonts.semibold },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 40, gap: 20 },
  pill: {
    minHeight: 42, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14,
    paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1,
  },
  hero: {
    height: 176, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed',
    borderRadius: radius.card, overflow: 'hidden',
  },
  smallRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  smallPhoto: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 40 },
  thumb: { width: 44, height: 44, borderRadius: 10 },
  photoLabel: {
    flexDirection: 'row', gap: 7, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 12,
    borderRadius: radius.pill,
  },
});

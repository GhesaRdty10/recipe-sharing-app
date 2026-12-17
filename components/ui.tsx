import Feather from '@expo/vector-icons/Feather';
import { useState, type PropsWithChildren } from 'react';
import {
  ActivityIndicator, Animated, Image, Modal, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, type TextInputProps,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, motion, radius, shadows } from '../constants/theme';
import { FadeUp, useEntrance } from './Motion';
import { useTheme } from '../context/ThemeContext';
import { Logo } from './assets';
import type { Author, CommentItemData } from '../types';

export function Avatar({ author, size = 40 }: { author: Author; size?: number }) {
  const { colors } = useTheme();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (author.avatarUrl && failedUrl !== author.avatarUrl) {
    return <Image accessible={false} source={{ uri: author.avatarUrl }} style={shape}
      onError={() => setFailedUrl(author.avatarUrl)} />;
  }
  const initials = author.name.trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toUpperCase();
  return (
    <View style={[shape, { backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }]}>
      <Text accessible={false} numberOfLines={1} adjustsFontSizeToFit
        style={{ fontFamily: fonts.heading, fontSize: size * 0.36, color: colors.chipText }}>{initials}</Text>
    </View>
  );
}

export function relativeTime(timestamp: string) {
  const seconds = (Date.now() - Date.parse(timestamp)) / 1000;
  if (seconds < 60) return 'Just now';
  const [length, label] = seconds < 3600 ? [60, 'min'] as const
    : seconds < 86400 ? [3600, 'hour'] as const : [86400, 'day'] as const;
  const count = Math.floor(seconds / length);
  return `${count} ${label}${count === 1 ? '' : 's'} ago`;
}

export function CommentItem({ comment, children }: PropsWithChildren<{ comment: CommentItemData }>) {
  const { colors } = useTheme();
  return (
    <FadeUp style={[styles.comment, { backgroundColor: colors.surface }]}>
      <Avatar author={comment.author} size={38} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.heading, color: colors.text, fontSize: 13 }}>
            {comment.author.name}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11, fontFamily: fonts.body }}>
            {relativeTime(comment.createdAt)}
          </Text>
        </View>
        <Text style={{ color: colors.textSoft, fontSize: 14, fontFamily: fonts.body, lineHeight: 21 }}>
          {comment.text}
        </Text>
        {children}
      </View>
    </FadeUp>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, secondary, danger, busy, disabled }: ButtonProps) {
  const { colors } = useTheme();
  const ink = secondary ? colors.link : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled} onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary
          ? { borderWidth: 1, borderColor: colors.outline, opacity: pressed ? 0.65 : 1 }
          : danger ? { backgroundColor: pressed ? '#96212B' : '#B32433' }
          : { backgroundColor: pressed ? colors.primaryPressed : colors.primary, boxShadow: shadows.button },
        disabled && { opacity: 0.5 },
      ]}
    >
      {busy ? <ActivityIndicator color={ink} /> : (
        <Text style={{ fontFamily: fonts.heading, fontSize: 15, color: ink }}>{label}</Text>
      )}
    </Pressable>
  );
}

type InputProps = TextInputProps & {
  label: string;
  error?: string;
  icon?: 'user' | 'mail' | 'lock';
};

export function Input({ label, icon, error, secureTextEntry, ...props }: InputProps) {
  const { colors, isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.heart : focused ? colors.focus : colors.inputBorder;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.textSoft, fontFamily: fonts.medium, fontSize: 13 }}>{label}</Text>
      <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor }]}>
        {icon && <Feather name={icon} size={18} color={colors.textMuted} />}
        <TextInput
          accessibilityLabel={label} accessibilityHint={error}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secureTextEntry && !visible}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={[styles.input, { color: colors.text }, props.multiline && { minHeight: 90, textAlignVertical: 'top' }]}
          {...props}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button" accessibilityLabel={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            hitSlop={10} onPress={() => setVisible(value => !value)}
          >
            <Feather name={visible ? 'eye-off' : 'eye'} size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error && <ErrorText message={error} />}
    </View>
  );
}

export function ErrorText({ message }: { message: string }) {
  const { colors } = useTheme();
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
      style={{ color: colors.dangerText, fontFamily: fonts.medium, fontSize: 13 }}>
      {message}
    </Text>
  );
}

export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onCancel, busy, error }: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
  error?: string;
}) {
  const { colors } = useTheme();
  return (
    <Modal transparent visible onRequestClose={() => { if (!busy) onCancel(); }}>
      <View accessibilityViewIsModal style={[styles.dialogOverlay, { backgroundColor: colors.dialogOverlay }]}>
        <ScrollView style={[styles.dialog, { backgroundColor: colors.surface }]}
          contentContainerStyle={{ padding: 24, gap: 14 }}>
          <Text accessibilityRole="header" style={[styles.dialogTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.description, { color: colors.textMuted }]}>{description}</Text>
          {!!error && <ErrorText message={error} />}
          <Button label={confirmLabel} danger busy={busy} onPress={onConfirm} />
          <Button label="Cancel" secondary disabled={busy} onPress={onCancel} />
        </ScrollView>
      </View>
    </Modal>
  );
}

export function BottomSheet({ title, onClose, children, busy = false }: PropsWithChildren<{
  title: string;
  onClose: () => void;
  busy?: boolean;
}>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const entrance = useEntrance(36, motion.slow);
  return (
    <Modal transparent visible onRequestClose={() => { if (!busy) onClose(); }} statusBarTranslucent>
      <View accessibilityViewIsModal onAccessibilityEscape={() => { if (!busy) onClose(); }}
        style={[styles.overlay, { backgroundColor: colors.sheetOverlay }]}>
        <Pressable accessibilityLabel="Dismiss" accessibilityRole="button" disabled={busy} onPress={onClose} style={{ flex: 1 }} />
        <Animated.ScrollView
          style={[styles.sheet, { backgroundColor: colors.bg }, entrance]}
          contentContainerStyle={{ gap: 12, paddingBottom: 24 + insets.bottom }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={[styles.handle, { backgroundColor: colors.inputBorder }]} />
          <View style={styles.sheetHeader}>
            <Text accessibilityRole="header" style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={8}
              disabled={busy} onPress={onClose} style={[styles.close, { backgroundColor: colors.surface }]}>
              <Feather name="x" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
          {children}
        </Animated.ScrollView>
      </View>
    </Modal>
  );
}

// Guest profile prompt.
export function TabPlaceholder({ title, description, action }: {
  title: string;
  description: string;
  action?: ButtonProps;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.placeholder}>
        <Logo size={72} />
        <Text accessibilityRole="header" style={[styles.placeholderTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.placeholderBody, { color: colors.textMuted }]}>{description}</Text>
        {action && <View style={{ marginTop: 18, width: '100%', maxWidth: 320 }}><Button {...action} /></View>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dialogOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { flexGrow: 0, maxHeight: '90%', width: '100%', maxWidth: 380, borderRadius: radius.panel },
  dialogTitle: { fontFamily: fonts.title, fontSize: 18, textAlign: 'center' },
  description: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, textAlign: 'center' },
  comment: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.card, boxShadow: shadows.row },
  placeholder: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 8 },
  placeholderTitle: { fontFamily: fonts.title, fontSize: 23, textAlign: 'center', marginTop: 12 },
  placeholderBody: { fontFamily: fonts.body, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  button: {
    minHeight: 56, paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.pill,
    alignItems: 'center', justifyContent: 'center',
  },
  inputRow: {
    minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: radius.input, borderWidth: 1, paddingHorizontal: 14,
  },
  input: { flex: 1, minHeight: 48, paddingVertical: 10, fontFamily: fonts.body, fontSize: 14 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    flexGrow: 0, maxHeight: '82%', paddingTop: 12, paddingHorizontal: 20,
    borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, boxShadow: shadows.sheet,
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  sheetTitle: { flex: 1, fontFamily: fonts.title, fontSize: 18 },
  close: { height: 36, width: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});

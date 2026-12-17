import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import config from '../app.json';
import { Logo } from '../components/assets';
import { useValidationShake } from '../components/Motion';
import { IconButton } from '../components/RecipeForm';
import { Button, ConfirmDialog, ErrorText, Input } from '../components/ui';
import { fonts, radius, shadows } from '../constants/theme';
import { changePassword, useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import type { ThemeMode } from '../types';

const modes = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
  { id: 'system', label: 'System', icon: 'monitor' },
] as const;

function Appearance() {
  const { mode, setMode, colors } = useTheme();
  const [saving, setSaving] = useState(false);
  const [issue, setIssue] = useState('');

  async function select(next: ThemeMode) {
    if (saving || next === mode) return;
    setSaving(true);
    setIssue('');
    try {
      await setMode(next);
    } catch {
      setIssue('Could not save your preference. Tap the option again to retry.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.panel, { backgroundColor: colors.surface }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>Appearance</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Theme" style={styles.options}>
        {modes.map(option => {
          const selected = mode === option.id;
          const color = selected ? colors.chipText : colors.textMuted;
          return (
            <Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={option.label}
              accessibilityState={{ checked: selected, disabled: saving }}
              disabled={saving} onPress={() => select(option.id)}
              style={[styles.option, { backgroundColor: selected ? colors.chip : colors.surfaceElevated }]}>
              <Feather name={option.icon} size={15} color={color} />
              <Text style={[styles.optionText, { color }]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {!!issue && <ErrorText message={issue} />}
    </View>
  );
}

const emptyPasswords = { current: '', next: '', confirm: '' };
const passwordFields = [
  { key: 'current', label: 'Current password', placeholder: 'Enter your current password' },
  { key: 'next', label: 'New password', placeholder: 'At least 6 characters' },
  { key: 'confirm', label: 'Confirm new password', placeholder: 'Re-enter your new password' },
] as const;

export default function Settings() {
  const router = useRouter();
  const { colors } = useTheme();
  const validation = useValidationShake();
  const { session } = useAuth();
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [issue, setIssue] = useState('');
  const [changed, setChanged] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const danger = colors.dangerText;
  const panel = [styles.panel, { backgroundColor: colors.surface }];
  const heading = [styles.heading, { color: colors.text }];
  const muted = [styles.muted, { color: colors.textMuted }];

  async function submit() {
    if (!session || locked.current) return;
    Keyboard.dismiss();
    locked.current = true;
    setBusy(true);
    setIssue('');
    setChanged(false);
    try {
      const problem = await changePassword(session.user, passwords.current, passwords.next, passwords.confirm);
      if (problem) {
        validation.shake();
        setIssue(problem);
        return;
      }
      setPasswords(emptyPasswords);
      setChanged(true);
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  async function logout() {
    if (locked.current || !supabase || !session) return;
    locked.current = true;
    setBusy(true);
    setLogoutError('');
    try {
      // The SIGNED_OUT event removes this protected route and reveals guest browsing.
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch {
      setLogoutError('Could not confirm logout. Check your connection and retry.');
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  if (!session) return null;
  return (
    <SafeAreaView style={styles.screen}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <IconButton icon="arrow-left" label="Back to profile" disabled={busy}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')} />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.page} automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Appearance />
        <Animated.View style={[...panel, validation.style]}>
          <Text accessibilityRole="header" style={heading}>Change Password</Text>
          {passwordFields.map(field => (
            <Input key={field.key} secureTextEntry editable={!busy} autoCorrect={false} autoCapitalize="none"
              autoComplete={field.key === 'current' ? 'current-password' : 'new-password'}
              label={field.label} placeholder={field.placeholder} value={passwords[field.key]}
              onChangeText={value => {
                setPasswords(prev => ({ ...prev, [field.key]: value }));
                setIssue('');
                setChanged(false);
              }}
              onSubmitEditing={field.key === 'confirm' ? submit : undefined} />
          ))}
          {!!issue && <ErrorText message={issue} />}
          {changed && (
            <View style={styles.row}>
              <Feather name="check-circle" size={16} color={colors.link} />
              <Text accessibilityLiveRegion="polite" style={[styles.result, { color: colors.link }]}>
                Password updated successfully.
              </Text>
            </View>
          )}
          <Button label="Update Password" busy={busy && !logoutOpen} disabled={logoutOpen} onPress={submit} />
        </Animated.View>
        <View style={panel}>
          <View style={styles.row}>
            <Logo size={36} />
            <View style={styles.screen}>
              <Text style={heading}>{config.expo.name}</Text>
              <Text style={muted}>Version {config.expo.version} · Community Recipe Sharing</Text>
            </View>
          </View>
          <View style={[styles.about, { borderTopColor: colors.border }]}>
            <Feather name="info" size={16} color={colors.link} />
            <Text style={[...muted, styles.screen]}>Share recipes and cooking tips with other home cooks.</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Logout" disabled={busy} onPress={() => {
          Keyboard.dismiss();
          setLogoutError('');
          setLogoutOpen(true);
        }} style={({ pressed }) => [styles.logout, {
          backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder, opacity: busy || pressed ? 0.6 : 1,
        }]}>
          <Feather name="log-out" size={17} color={danger} />
          <Text style={[styles.logoutText, { color: danger }]}>Logout</Text>
        </Pressable>
      </ScrollView>
      {logoutOpen && (
        <ConfirmDialog title="Log out of Dapur Bersama?"
          description="You can still browse recipes on this device. Log back in to see your favorites."
          confirmLabel="Yes, Logout" onConfirm={logout} onCancel={() => setLogoutOpen(false)}
          busy={busy} error={logoutError} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20,
    paddingVertical: 14, borderBottomWidth: 1,
  },
  title: { fontFamily: fonts.title, fontSize: 18 },
  page: { width: '100%', alignSelf: 'center', maxWidth: 600, padding: 20, paddingBottom: 32, gap: 22 },
  panel: { padding: 16, gap: 12, borderRadius: radius.card, boxShadow: shadows.row },
  heading: { fontFamily: fonts.title, fontSize: 15 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexGrow: 1, flexBasis: 74, flexDirection: 'row', minHeight: 44, gap: 5, borderRadius: radius.pill,
    alignItems: 'center', justifyContent: 'center',
  },
  optionText: { fontFamily: fonts.heading, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  result: { flex: 1, fontFamily: fonts.medium, fontSize: 13 },
  muted: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  about: { flexDirection: 'row', paddingTop: 12, borderTopWidth: 1, gap: 8 },
  logout: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.pill, borderWidth: 1, minHeight: 56, gap: 8,
  },
  logoutText: { fontFamily: fonts.heading, fontSize: 15 },
});

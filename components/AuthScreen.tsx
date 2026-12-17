import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Animated, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { categoryImages, DecorativeLeaves, Logo } from './assets';
import { Button, ErrorText, Input } from './ui';
import { useValidationShake } from './Motion';

type Mode = 'login' | 'register';
type Fields = { name: string; email: string; password: string; confirm: string };
type Errors = Partial<Record<keyof Fields, string>>;

export function validateCredentials(mode: Mode, fields: Fields) {
  const errors: Errors = {};
  if (mode === 'register' && fields.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(fields.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (fields.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (mode === 'register' && fields.confirm !== fields.password) {
    errors.confirm = 'Passwords do not match.';
  }
  return errors;
}

function authError(code?: string) {
  switch (code) {
    case 'invalid_credentials': return 'Email or password is incorrect.';
    case 'email_not_confirmed': return 'Confirm your email before logging in.';
    case 'user_already_exists':
    case 'email_exists': return 'This email is already registered. Try logging in.';
    case 'email_address_invalid': return 'Please enter a valid email address.';
    case 'weak_password': return 'Please choose a stronger password.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Too many attempts. Please wait a moment and try again.';
    default: return 'Could not complete your request. Check your connection and try again.';
  }
}

export function AuthScreen({ mode }: { mode: Mode }) {
  const registering = mode === 'register';
  const router = useRouter();
  const { colors } = useTheme();
  const [fields, setFields] = useState<Fields>({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const validation = useValidationShake();

  function change(key: keyof Fields, value: string) {
    setFields(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: undefined }));
    setMessage('');
  }

  async function submit() {
    if (pending) return;
    Keyboard.dismiss();
    const next = validateCredentials(mode, fields);
    setErrors(next);
    if (Object.keys(next).length) {
      validation.shake();
      return;
    }
    if (!supabase) return;
    setMessage('');
    setPending(true);
    try {
      const email = fields.email.trim();
      const { name, password } = fields;
      const { data, error } = registering
        ? await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() } } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.code === 'invalid_credentials') validation.shake();
        setMessage(authError(error.code));
      } else if (!data.session) {
        if (registering) {
          setFields(prev => ({ ...prev, password: '', confirm: '' }));
          setCheckEmail(true);
        } else {
          setMessage('No session was created. Please log in again.');
        }
      }
      // A real session removes the auth routes and reveals the previous screen.
    } catch {
      setMessage(authError());
    } finally {
      setPending(false);
    }
  }

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  const photoSize = registering ? 80 : 112;
  const inputProps = { editable: !pending, autoCorrect: false, autoCapitalize: 'none' as const };
  return (
    <SafeAreaView style={styles.screen}>
      <DecorativeLeaves />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Go back" disabled={pending}
              style={styles.back} onPress={close}>
              <Feather name="arrow-left" size={21} color={colors.text} />
            </Pressable>
            <Logo size={32} />
            <Text style={[styles.wordmark, { color: colors.text }]}>Dapur Bersama</Text>
          </View>
          <View style={styles.intro}>
            <View style={[styles.ring, { width: photoSize, height: photoSize, backgroundColor: colors.surface }]}>
              <Image source={registering ? categoryImages.Dessert : categoryImages.Breakfast} style={styles.image} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text, fontSize: registering ? 22 : 24 }]}>
              {checkEmail ? 'Check your email' : registering ? 'Join the Kitchen' : 'Welcome Back'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {checkEmail ? 'If you received a confirmation email, follow the link in it. Then log in to continue.'
                : registering ? 'Create your free home cook profile' : 'Sign in to share & save community recipes'}
            </Text>
          </View>
          {checkEmail ? (
            <Button label="Log in" onPress={() => router.replace('/(auth)/login')} />
          ) : (
            <>
              <Animated.View style={[styles.form, { gap: registering ? 12 : 16 }, validation.style]}>
                {registering && (
                  <Input label="Full Name" icon="user" placeholder="e.g. Sari Dewi"
                    autoComplete="name" autoCapitalize="words" editable={!pending}
                    value={fields.name} onChangeText={v => change('name', v)} error={errors.name} />
                )}
                <Input {...inputProps} label="Email" icon="mail" placeholder="you@example.com"
                  keyboardType="email-address" autoComplete="email"
                  value={fields.email} onChangeText={v => change('email', v)} error={errors.email} />
                <Input {...inputProps} label="Password" icon="lock" secureTextEntry
                  autoComplete={registering ? 'new-password' : 'current-password'}
                  placeholder={registering ? 'At least 6 characters' : 'Enter your password'}
                  value={fields.password} onChangeText={v => change('password', v)} error={errors.password}
                  onSubmitEditing={registering ? undefined : submit} />
                {registering && (
                  <Input {...inputProps} label="Confirm Password" icon="lock" secureTextEntry
                    autoComplete="new-password" placeholder="Re-enter your password"
                    value={fields.confirm} onChangeText={v => change('confirm', v)}
                    error={errors.confirm} onSubmitEditing={submit} />
                )}
                {message && <ErrorText message={message} />}
                <View style={{ marginTop: 6 }}>
                  <Button label={registering ? 'Register' : 'Log in'} busy={pending} onPress={submit} />
                </View>
              </Animated.View>
              <View style={styles.footer}>
                <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: 13 }}>
                  {registering ? 'Already have an account?' : 'New to Dapur Bersama?'}
                </Text>
                <Pressable accessibilityRole="link" disabled={pending} hitSlop={10}
                  onPress={() => router.replace(registering ? '/(auth)/login' : '/(auth)/register')}>
                  <Text style={{ color: colors.link, fontFamily: fonts.heading, fontSize: 13 }}>
                    {registering ? 'Log in' : 'Create an account'}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: {
    flexGrow: 1, padding: 24, paddingTop: 16, maxWidth: 488, alignSelf: 'center', width: '100%',
  },
  header: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', minHeight: 44 },
  back: { position: 'absolute', left: -12, padding: 12 },
  wordmark: { fontFamily: fonts.title, fontSize: 17 },
  intro: { alignItems: 'center', marginTop: 12, marginBottom: 22 },
  ring: { borderRadius: radius.pill, padding: 5, boxShadow: '0px 12px 28px rgba(31,92,26,0.12)' },
  image: { width: '100%', height: '100%', borderRadius: radius.pill },
  title: { fontFamily: fonts.title, marginTop: 14, textAlign: 'center' },
  subtitle: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 3 },
  form: { flexGrow: 1 },
  footer: {
    marginTop: 22, minHeight: 44, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', flexWrap: 'wrap', gap: 5,
  },
});

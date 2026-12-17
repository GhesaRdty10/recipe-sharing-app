import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { useRouter } from 'expo-router';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { BottomSheet, Button } from '../components/ui';
import { supabase, watchAppState } from '../lib/supabase';

const ONBOARDING_KEY = 'dapur-bersama.onboardingSeen';

type Action =
  | 'like a recipe' | 'bookmark a recipe' | 'create a recipe' | 'view your favorites'
  | 'view your profile' | 'add a comment' | 'edit a comment' | 'delete a comment'
  | 'edit a recipe' | 'change your password' | 'log out';

interface AuthState {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  onboardingSeen: boolean;
  finishOnboarding: () => Promise<void>;
  requireSignIn: (action: Action) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export async function changePassword(
  user: Pick<Session['user'], 'id' | 'email'>, current: string, next: string, confirm: string,
): Promise<string | null> {
  if (!supabase || !user.email) return 'Please log in again before changing your password.';
  if (!current) return 'Enter your current password.';
  if (next.length < 6) return 'New password must be at least 6 characters.';
  if (next !== confirm) return 'New passwords do not match.';

  const retry = 'Could not verify your password. Check your connection and try again.';
  try {
    const verified = await supabase.auth.signInWithPassword({ email: user.email, password: current });
    if (verified.error) {
      if (verified.error.code === 'invalid_credentials') return 'Your current password is incorrect.';
      if (verified.error.status === 429) return 'Too many attempts. Please wait before trying again.';
      return retry;
    }
    if (verified.data.session?.user.id !== user.id) return 'Please log in again.';
  } catch {
    return retry;
  }

  try {
    const { data, error } = await supabase.auth.updateUser({ password: next });
    if (!error && data.user?.id === user.id) return null;
    if (error?.code === 'same_password') return 'Choose a password different from your current one.';
    if (error?.code === 'weak_password') return 'Please choose a stronger password.';
    if (error?.status === 429) return 'Too many attempts. Please wait before trying again.';
  } catch {
    // Never display raw authentication errors or credentials.
  }
  return 'Could not confirm the password change. Check your connection and try again.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(Boolean(supabase));
  const [seen, setSeen] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState<Action | null>(null);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then(value => { if (mounted) setSeen(value === 'true'); })
      .catch(() => { if (mounted) setSeen(false); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setRestoring(false);
      if (nextSession) setPrompt(null);
    });
    const stopWatching = watchAppState(supabase);
    return () => {
      data.subscription.unsubscribe();
      stopWatching?.();
    };
  }, []);

  async function finishOnboarding() {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    setSeen(true);
  }

  // Only the prompt text is retained. The caller must initiate any action again.
  function requireSignIn(action: Action) {
    if (session) return true;
    setPrompt(action);
    return false;
  }

  function openAuth(screen: 'login' | 'register') {
    setPrompt(null);
    router.push(screen === 'login' ? '/(auth)/login' : '/(auth)/register');
  }

  return (
    <AuthContext.Provider value={{
      configured: !!supabase, session, loading: restoring || seen === null,
      onboardingSeen: seen === true, finishOnboarding, requireSignIn,
    }}>
      {children}
      {prompt && !session && (
        <BottomSheet title={`Sign in to ${prompt}`} onClose={() => setPrompt(null)}>
          <Button label="Log in" onPress={() => openAuth('login')} />
          <Button label="Register" secondary onPress={() => openAuth('register')} />
        </BottomSheet>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth requires AuthProvider');
  return value;
}

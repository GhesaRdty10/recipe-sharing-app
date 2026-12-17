import Feather from '@expo/vector-icons/Feather';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { categoryImages, DecorativeLeaves, Logo } from '../components/assets';
import { Button, ErrorText } from '../components/ui';
import { FadeUp } from '../components/Motion';
import { fonts, radius } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const slides = [
  {
    image: categoryImages.Lunch,
    title: 'Cook Fresh Everyday',
    subtitle: 'Discover wholesome home-cooked meals shared by fellow kitchen lovers in your community.',
  },
  {
    image: require('../assets/nasi-goreng.jpg'),
    title: 'Share Your Kitchen',
    subtitle: 'Save your favorite recipes, swap cooking tips in comments, and publish your own dishes.',
  },
];

export default function Welcome() {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [destination, setDestination] = useState<'/(tabs)' | '/(auth)/login'>();
  const { finishOnboarding, onboardingSeen } = useAuth();
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.min(240, width - 64, Math.max(150, height * 0.31));

  async function finish(target: '/(tabs)' | '/(auth)/login') {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await finishOnboarding();
      setDestination(target);
    } catch {
      setError('Could not save your preference. Please try again.');
      setSaving(false);
    }
  }

  if (destination && onboardingSeen) return <Redirect href={destination} />;

  if (step === 0) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.primary }]}>
        <StatusBar style="light" />
        <DecorativeLeaves splash />
        <Pressable style={styles.splash} onPress={() => setStep(1)}
          accessibilityRole="button" accessibilityLabel="Dapur Bersama. Tap to continue">
          <View style={styles.brand}>
            <View style={styles.logoTile}><Logo size={60} splash /></View>
            <Text style={[styles.splashTitle, { color: colors.onPrimary }]}>Dapur Bersama</Text>
            <Text style={[styles.tagline, { color: colors.chip }]}>Share recipes. Cook together.</Text>
          </View>
          <View style={styles.continue}>
            <Text style={[styles.action, { color: colors.onPrimary }]}>Tap to continue</Text>
            <Feather name="arrow-right" color={colors.onPrimary} size={16} />
          </View>
        </Pressable>
      </SafeAreaView>
    );
  }

  const slide = slides[step - 1];
  return (
    <SafeAreaView style={styles.screen}>
      <DecorativeLeaves />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.header}>
          <Logo size={32} />
          <Text style={[styles.wordmark, { color: colors.text }]}>Dapur Bersama</Text>
          <Pressable accessibilityRole="button" disabled={saving} hitSlop={12} onPress={() => finish('/(tabs)')}>
            <Text style={[styles.action, { color: colors.textMuted }]}>Skip</Text>
          </Pressable>
        </View>
        <FadeUp key={step} style={styles.hero}>
          <View style={[styles.photo, { backgroundColor: colors.surface, width: size, height: size }]}>
            <Image source={slide.image} style={styles.image} />
          </View>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{slide.title}</Text>
          <Text style={[styles.description, { color: colors.textMuted }]}>{slide.subtitle}</Text>
        </FadeUp>
        <View style={styles.footer}>
          <View style={styles.dots} accessible accessibilityLabel={`Slide ${step} of 2`}>
            {slides.map((item, index) => (
              <View key={item.title} style={[styles.dot, {
                width: step === index + 1 ? 28 : 8,
                backgroundColor: step === index + 1 ? colors.focus : colors.inputBorder,
              }]} />
            ))}
          </View>
          {error && <ErrorText message={error} />}
          <Button label={step === 1 ? 'Next' : 'Get Started'} busy={saving}
            onPress={() => step === 1 ? setStep(2) : finish('/(tabs)')} />
          <Pressable accessibilityRole="link" disabled={saving} style={styles.login}
            onPress={() => finish('/(auth)/login')}>
            <Text style={[styles.action, { color: colors.link }]}>Log in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  splash: { flex: 1, padding: 32, alignItems: 'center', paddingBottom: 48 },
  brand: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logoTile: {
    width: 96, height: 96, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 28,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  splashTitle: { fontFamily: fonts.title, fontSize: 30, textAlign: 'center' },
  tagline: { fontFamily: fonts.medium, fontSize: 14, marginTop: 6 },
  continue: {
    backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.pill,
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14,
  },
  action: { fontFamily: fonts.heading, fontSize: 14 },
  page: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordmark: { flex: 1, fontFamily: fonts.title, fontSize: 16 },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 28 },
  photo: { borderRadius: radius.pill, padding: 10, boxShadow: '0px 16px 40px rgba(31,92,26,0.12)' },
  image: { width: '100%', height: '100%', borderRadius: radius.pill },
  title: { marginTop: 30, fontFamily: fonts.title, fontSize: 26, textAlign: 'center' },
  description: {
    fontFamily: fonts.body, fontSize: 14, lineHeight: 23, maxWidth: 290, marginTop: 10, textAlign: 'center',
  },
  footer: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 10 },
  dot: { height: 8, borderRadius: 4 },
  login: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
});

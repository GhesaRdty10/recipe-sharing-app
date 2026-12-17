import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, motion, shadows } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useRecipeDraft } from '../../context/RecipeDraftContext';
import { useTheme } from '../../context/ThemeContext';

const items = {
  index: { title: 'Home', icon: 'home' },
  search: { title: 'Search', icon: 'search' },
  favorites: { title: 'Favorites', icon: 'bookmark' },
  profile: { title: 'Profile', icon: 'user' },
} as const;

function BottomTabBar({ state, insets, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const { requireSignIn } = useAuth();
  const { resetDraft } = useRecipeDraft();
  const router = useRouter();

  function createRecipe() {
    if (!requireSignIn('create a recipe')) return;
    resetDraft();
    router.push('/recipe-form/basics');
  }

  return (
    <View style={[styles.bar, {
      paddingBottom: Math.max(8, insets.bottom), backgroundColor: colors.surface,
      borderTopColor: colors.border,
    }]}>
      {state.routes.map((route, index) => {
        const item = items[route.name as keyof typeof items];
        if (!item) return null;
        const active = state.index === index;
        const color = active ? colors.focus : colors.textMuted;
        function selectTab() {
          if (route.name === 'favorites' && !requireSignIn('view your favorites')) return;
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (event.defaultPrevented) return;
          if (!active) navigateToTab(route.key);
          if (route.name === 'profile') requireSignIn('view your profile');
        }

        return (
          <Fragment key={route.key}>
            {route.name === 'favorites' && (
              <View style={styles.slot}>
                <Pressable accessibilityRole="button" accessibilityLabel="Create Recipe"
                  onPress={createRecipe}
                  style={({ pressed }) => [styles.create, {
                    borderColor: colors.bg, backgroundColor: pressed ? colors.primaryPressed : colors.primary,
                  }]}>
                  <Feather name="plus" size={26} color={colors.onPrimary} />
                </Pressable>
              </View>
            )}
            <Pressable accessibilityRole="tab" accessibilityLabel={item.title}
              accessibilityState={{ selected: active }} onPress={selectTab} style={styles.slot}>
              <Feather name={item.icon} size={21} color={color} />
              {active && <Text style={[styles.label, { color }]}>{item.title}</Text>}
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  const { colors, reduceMotion } = useTheme();
  return (
    <Tabs tabBar={props => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false, sceneStyle: { backgroundColor: colors.bg },
        animation: reduceMotion ? 'none' : 'fade',
        transitionSpec: reduceMotion ? undefined : {
          animation: 'timing', config: { duration: motion.fast, easing: motion.easing },
        },
      }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="favorites" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', paddingTop: 6, paddingHorizontal: 10, borderTopWidth: 1,
  },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, gap: 2 },
  label: { fontFamily: fonts.heading, fontSize: 11 },
  create: {
    width: 56, height: 56, borderRadius: 28, marginTop: -22, borderWidth: 4, boxShadow: shadows.create,
    alignItems: 'center', justifyContent: 'center',
  },
});

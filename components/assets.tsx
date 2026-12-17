import { StyleSheet, View } from 'react-native';
import { colors } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import type { CategoryName } from '../types';

export const categoryImages: Record<CategoryName, number> = {
  Breakfast: require('../assets/avocado-toast.jpg'),
  Lunch: require('../assets/buddha-bowl.jpg'),
  Dinner: require('../assets/herb-salmon.jpg'),
  Dessert: require('../assets/berry-parfait.jpg'),
  Snack: require('../assets/spring-rolls.jpg'),
  Drink: require('../assets/matcha-latte.jpg'),
};

export function DecorativeLeaves({ splash = false }: { splash?: boolean }) {
  const { isDark } = useTheme();
  const backgroundColor = splash ? 'rgba(201,232,160,0.14)' : isDark
    ? 'rgba(109,175,47,0.12)' : 'rgba(109,175,47,0.14)';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <View style={[styles.leaf, styles.decoration, { backgroundColor, top: -18, right: -12 }]} />
      <View style={[styles.leaf, styles.decoration, { backgroundColor, bottom: -24, left: -26 }]} />
    </View>
  );
}

export function Logo({ size = 64, splash = false }: { size?: number; splash?: boolean }) {
  return (
    <View accessible={false} style={[styles.badge, { width: size, height: size, borderRadius: size * 0.28 },
      splash && { backgroundColor: 'transparent' }]}>
      <View style={[styles.leaf, styles.left]} />
      <View style={[styles.leaf, styles.right]} />
      <View style={styles.bowl} />
      <View style={styles.base} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { backgroundColor: colors.light.primary, alignItems: 'center' },
  leaf: { position: 'absolute', borderTopRightRadius: 60, borderBottomLeftRadius: 60 },
  decoration: { width: 116, height: 116, borderTopRightRadius: 116, borderBottomLeftRadius: 116 },
  left: {
    width: '19%', height: '19%', left: '30%', top: '29%',
    backgroundColor: colors.light.chip, transform: [{ rotate: '90deg' }],
  },
  right: {
    width: '23%', height: '24%', left: '51%', top: '23%',
    backgroundColor: colors.light.fresh,
  },
  bowl: {
    position: 'absolute', top: '53%', width: '54%', height: '26%',
    borderBottomLeftRadius: 60, borderBottomRightRadius: 60,
    backgroundColor: colors.light.onPrimary,
  },
  base: {
    position: 'absolute', top: '80%', width: '32%', height: '4%',
    borderRadius: 10, backgroundColor: colors.light.chip,
  },
});

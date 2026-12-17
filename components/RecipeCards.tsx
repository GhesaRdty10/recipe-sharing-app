import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, shadows } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import type { Reaction } from '../hooks/useRecipe';
import type { DifficultyLevel, RecipeSummary } from '../types';
import { Avatar, Button, ErrorText } from './ui';
import { FadeUp, Heart } from './Motion';

type CardProps = {
  recipe: RecipeSummary;
  onToggle: (recipe: RecipeSummary, type: Reaction) => void;
};

function RecipePhoto({ recipe, compact }: { recipe: RecipeSummary; compact?: boolean }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState<string>();
  return (
    <View style={[compact ? styles.thumbnail : styles.photo, styles.center,
      { backgroundColor: colors.surfaceElevated }]}>
      {failed === recipe.image ? (
        <Feather name="image" size={24} color={colors.textMuted} />
      ) : (
        <Image source={{ uri: recipe.image }} resizeMode="cover" style={StyleSheet.absoluteFill}
          onError={() => setFailed(recipe.image)} />
      )}
    </View>
  );
}

function CardActions({ recipe, onToggle, compact }: CardProps & { compact?: boolean }) {
  const { colors, isDark } = useTheme();
  const backgroundColor = isDark ? 'rgba(23,38,27,0.94)' : 'rgba(255,255,255,0.94)';
  const like = (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: recipe.liked }}
      accessibilityLabel={`${recipe.liked ? 'Unlike' : 'Like'} ${recipe.title}, ${recipe.likes} likes`}
      onPress={() => onToggle(recipe, 'liked')} hitSlop={3}
      style={({ pressed }) => [styles.action, { backgroundColor, opacity: pressed ? 0.7 : 1 }]}
    >
      <Heart liked={recipe.liked} size={18} />
      {!compact && <Text style={[styles.count, { color: colors.text }]}>{recipe.likes}</Text>}
    </Pressable>
  );
  const bookmark = (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: recipe.bookmarked }}
      accessibilityLabel={recipe.bookmarked ? `Remove ${recipe.title} from favorites` : `Bookmark ${recipe.title}`}
      onPress={() => onToggle(recipe, 'bookmarked')} hitSlop={3}
      style={({ pressed }) => [styles.action, { backgroundColor, opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={recipe.bookmarked ? 'bookmark' : 'bookmark-outline'} size={17}
        color={recipe.bookmarked ? colors.focus : colors.textMuted} />
    </Pressable>
  );
  return (
    <View style={compact ? styles.sideActions : styles.overlayActions}>
      {compact ? bookmark : like}
      {compact ? like : bookmark}
    </View>
  );
}

export function DifficultyBadge({ level }: { level: DifficultyLevel }) {
  const { colors } = useTheme();
  const [backgroundColor, color] = level === 'easy' ? [colors.easySurface, colors.easyText]
    : level === 'medium' ? [colors.mediumSurface, colors.mediumText]
      : [colors.hardSurface, colors.dangerText];
  const bars = level === 'easy' ? 1 : level === 'medium' ? 2 : 3;
  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <View style={styles.bars}>
        {[1, 2, 3].map(n => (
          <View key={n} style={{ width: 2, height: 2 + 3 * n, borderRadius: 1,
            backgroundColor: color, opacity: n <= bars ? 1 : 0.28 }} />
        ))}
      </View>
      <Text style={[styles.level, { color }]}>{level}</Text>
    </View>
  );
}

function AuthorLine({ recipe, size }: { recipe: RecipeSummary; size: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.author}>
      <Avatar author={recipe.author} size={size} />
      <Text numberOfLines={1} style={[styles.authorName, { color: colors.textMuted }]}>{recipe.author.name}</Text>
    </View>
  );
}

function TotalTime({ recipe, compact }: { recipe: RecipeSummary; compact?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.time}>
      <Feather name="clock" size={13} color={colors.accent} />
      <Text style={[styles.duration, { color: colors.text }]}>
        {recipe.prepTime + recipe.cookTime}{compact ? ' min' : 'm'}
      </Text>
    </View>
  );
}

export function RecipeCardLarge({ recipe, onToggle }: CardProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <FadeUp style={[styles.large, { backgroundColor: colors.surface }]}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={`${recipe.title} by ${recipe.author.name}, ${recipe.category.name}, ${recipe.prepTime + recipe.cookTime} minutes`}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
        style={({ pressed }) => [styles.open, { opacity: pressed ? 0.8 : 1 }]}>
        <View>
          <RecipePhoto recipe={recipe} />
          <View style={[styles.category, { backgroundColor: colors.surface }]}>
            <Text style={[styles.categoryLabel, { color: colors.link }]}>{recipe.category.name}</Text>
          </View>
        </View>
        <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{recipe.title}</Text>
        <View style={styles.meta}>
          <View style={styles.flex}><AuthorLine recipe={recipe} size={22} /></View>
          <TotalTime recipe={recipe} />
        </View>
      </Pressable>
      <CardActions recipe={recipe} onToggle={onToggle} />
    </FadeUp>
  );
}

export function RecipeCardCompact({ recipe, onToggle }: CardProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <FadeUp style={[styles.compact, { backgroundColor: colors.surface }]}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={`${recipe.title} by ${recipe.author.name}, ${recipe.difficulty}, ${recipe.prepTime + recipe.cookTime} minutes`}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
        style={({ pressed }) => [styles.openCompact, { opacity: pressed ? 0.8 : 1 }]}>
        <RecipePhoto compact recipe={recipe} />
        <View style={styles.flex}>
          <Text numberOfLines={1} style={[styles.compactName, { color: colors.text }]}>{recipe.title}</Text>
          <AuthorLine recipe={recipe} size={18} />
          <View style={styles.compactMeta}>
            <TotalTime compact recipe={recipe} />
            <DifficultyBadge level={recipe.difficulty} />
          </View>
        </View>
      </Pressable>
      <CardActions compact recipe={recipe} onToggle={onToggle} />
    </FadeUp>
  );
}

export function CompactCardSkeletons() {
  const { colors } = useTheme();
  const block = { backgroundColor: colors.inputBorder, borderRadius: radius.image };
  return (
    <View accessible accessibilityLabel="Loading recipes" accessibilityState={{ busy: true }} style={{ gap: 12 }}>
      {[1, 2, 3, 4].map(index => (
        <View key={index} style={[styles.compact, { backgroundColor: colors.surface, gap: 12, padding: 12 }]}>
          <View style={[styles.thumbnail, block]} />
          <View style={[styles.flex, { gap: 12 }]}>
            <View style={[block, { width: '80%', height: 16 }]} />
            <View style={[block, { width: '50%', height: 12 }]} />
            <View style={[block, { width: '34%', height: 12 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function FeedMessage({ title, text, retry, icon = 'search' }: {
  title: string; text: string; retry?: () => void; icon?: 'search' | 'bookmark' | 'message-circle';
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.message}>
      <View style={[styles.illustration, { backgroundColor: retry ? colors.dangerSurface : colors.easySurface }]}>
        <Feather name={retry ? 'alert-triangle' : icon} size={36} color={retry ? colors.heart : colors.link} />
      </View>
      <Text accessibilityRole={retry ? 'alert' : 'header'} accessibilityLiveRegion="polite"
        style={[styles.messageTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.messageText, { color: colors.textMuted }]}>{text}</Text>
      {retry && <View style={{ marginTop: 8, width: 168 }}>
        <Button secondary label="Try Again" onPress={retry} />
      </View>}
    </View>
  );
}

export function RecipeActionError({ message, onClose }: { message: string; onClose: () => void }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View style={[styles.notice, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <View style={styles.flex}><ErrorText message={message} /></View>
      <Pressable accessibilityLabel="Dismiss error" accessibilityRole="button" hitSlop={12} onPress={onClose}>
        <Feather name="x" size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  message: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 50, gap: 10 },
  illustration: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  messageTitle: { fontSize: 17, fontFamily: fonts.title, textAlign: 'center' },
  messageText: { fontFamily: fonts.body, fontSize: 14, textAlign: 'center', lineHeight: 22, maxWidth: 280 },
  notice: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, padding: 14, paddingHorizontal: 20, gap: 12 },
  flex: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderRadius: radius.image },
  large: { width: 248, borderRadius: radius.card, boxShadow: shadows.card },
  open: { padding: 12 },
  photo: { width: '100%', height: 144 },
  overlayActions: { position: 'absolute', top: 21, right: 21, flexDirection: 'row', gap: 7 },
  action: {
    minWidth: 36, height: 36, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', borderRadius: radius.pill, gap: 3, boxShadow: shadows.row,
  },
  count: { fontFamily: fonts.semibold, fontSize: 12 },
  category: { position: 'absolute', bottom: 10, left: 10, paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.pill },
  categoryLabel: { fontFamily: fonts.semibold, fontSize: 11 },
  name: { fontFamily: fonts.heading, fontSize: 15, marginTop: 11, marginBottom: 7 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorName: { flexShrink: 1, fontFamily: fonts.body, fontSize: 12 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  duration: { fontFamily: fonts.medium, fontSize: 12 },
  compact: {
    flexDirection: 'row', alignItems: 'center', borderRadius: radius.card,
    boxShadow: shadows.compact, marginHorizontal: 20,
  },
  openCompact: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingRight: 6 },
  thumbnail: { width: 80, height: 80 },
  compactName: { fontFamily: fonts.heading, fontSize: 14, marginBottom: 5 },
  compactMeta: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  sideActions: { gap: 7, paddingVertical: 10, paddingRight: 12 },
  badge: { flexDirection: 'row', gap: 5, alignItems: 'center', paddingVertical: 4, paddingHorizontal: 9, borderRadius: radius.pill },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  level: { fontFamily: fonts.medium, fontSize: 12, textTransform: 'capitalize' },
});

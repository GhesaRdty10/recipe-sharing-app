import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RecipePage, Skeleton } from '../../../components/RecipeForm';
import { Heart } from '../../../components/Motion';
import { Avatar, Button, CommentItem, ErrorText, relativeTime } from '../../../components/ui';
import { fonts, radius, shadows } from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { useRecipe, useRecipeActions } from '../../../hooks/useRecipe';
import type { Recipe } from '../../../types';

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const { recipe, loading, error, retry } = useRecipe(id);
  const back = () => router.canGoBack() ? router.back() : router.replace('/(tabs)');

  if (!loading && recipe && recipe.id === id) {
    return <Detail key={`${id}/${session?.user.id ?? 'guest'}`} recipe={recipe} back={back} />;
  }
  return (
    <RecipePage title="Recipe" onBack={back}>
      {loading ? (
        <View accessible accessibilityLabel="Loading recipe" accessibilityState={{ busy: true }} style={styles.content}>
          <Skeleton height={250} /><Skeleton /><Skeleton height={80} /><Skeleton height={120} />
        </View>
      ) : error ? (
        <>
          <ErrorText message="Could not load this recipe." />
          <Button label="Try Again" onPress={retry} />
        </>
      ) : (
        <>
          <ErrorText message="This recipe is no longer available." />
          <Button label="Back to Home" onPress={() => router.dismissTo('/(tabs)')} />
        </>
      )}
    </RecipePage>
  );
}

function Detail({ recipe, back }: { recipe: Recipe; back: () => void }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { session } = useAuth();
  const own = session?.user.id === recipe.authorId;
  const { likes, liked, bookmarked, toggleLike, toggleBookmark, error } = useRecipeActions(recipe);
  const heading = [styles.heading, { color: colors.text }];
  const body = [styles.body, { color: colors.textSoft }];
  const muted = [styles.small, { color: colors.textMuted }];
  const link = [styles.label, { color: colors.link }];
  const surface = { backgroundColor: colors.surface };
  const card = [styles.card, surface];
  const comments = () => router.push({ pathname: '/recipe/[id]/comments', params: { id: recipe.id } });
  const metrics = [
    { label: 'Prep', value: `${recipe.prepTime}m`, icon: 'time-outline' },
    { label: 'Cook', value: `${recipe.cookTime}m`, icon: 'restaurant-outline' },
    { label: 'Servings', value: recipe.servings, icon: 'people-outline' },
  ] as const;
  const level = recipe.difficulty;
  const badge = level === 'easy' ? [colors.easySurface, colors.easyText]
    : level === 'medium' ? [colors.mediumSurface, colors.mediumText] : [colors.hardSurface, colors.dangerText];
  const saveLabel = bookmarked ? 'Remove bookmark' : 'Save recipe';
  const bookmark = <Ionicons name={bookmarked ? 'bookmark' : 'bookmark-outline'} size={19}
    color={bookmarked ? colors.link : colors.text} />;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.surface }]}>
      <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.page}>
        <View style={styles.hero}>
          <Image accessible source={{ uri: recipe.image }} accessibilityLabel={recipe.title} style={StyleSheet.absoluteFill} />
          <View style={styles.controls}>
            <Pressable accessibilityLabel="Go back" accessibilityRole="button" onPress={back} style={[styles.circle, surface]}>
              <Feather name="arrow-left" size={20} color={colors.text} />
            </Pressable>
            <View style={styles.flex} />
            {own && (
              <Pressable accessibilityRole="button" accessibilityLabel="Edit recipe" style={[styles.pill, surface]}
                onPress={() => router.push({ pathname: '/recipe-form/basics', params: { id: recipe.id } })}>
                <Feather name="edit-2" size={15} color={colors.link} />
                <Text style={link}>Edit</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={saveLabel} accessibilityState={{ selected: bookmarked }}
              style={[styles.circle, surface]} onPress={toggleBookmark}>{bookmark}</Pressable>
          </View>
          <View style={[styles.category, { backgroundColor: colors.chip }]}>
            <Text style={[styles.label, { color: colors.chipText }]}>{recipe.category.name}</Text>
          </View>
        </View>
        <View style={styles.content}>
          <View style={styles.section}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{recipe.title}</Text>
            {!!recipe.description && <Text style={[styles.body, { color: colors.textMuted }]}>{recipe.description}</Text>}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`View ${recipe.author.name}’s profile`}
            style={[...card, styles.row]}
            onPress={() => router.push({ pathname: '/user/[id]', params: { id: recipe.authorId } })}>
            <Avatar author={recipe.author} />
            <View style={styles.flex}>
              <Text numberOfLines={1} style={[styles.label, { color: colors.text }]}>{recipe.author.name}</Text>
              <Text style={muted}>{relativeTime(recipe.createdAt)}</Text>
            </View>
            <Text style={link}>View profile</Text>
            <Feather name="chevron-right" color={colors.link} size={16} />
          </Pressable>

          <View style={styles.metrics}>
            {metrics.map(metric => (
              <View key={metric.label} style={[styles.metric, surface]}>
                <Ionicons name={metric.icon} size={18} color={metric.label === 'Servings' ? colors.fresh : colors.accent} />
                <Text style={muted}>{metric.label}</Text>
                <Text style={[styles.label, { color: colors.text }]}>{metric.value}</Text>
              </View>
            ))}
            <View style={[styles.metric, surface]}>
              <Text style={muted}>Level</Text>
              <View style={[styles.badge, { backgroundColor: badge[0] }]}>
                <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.level, { color: badge[1] }]}>{level}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={heading}>Ingredients ({recipe.ingredients.length})</Text>
            {!recipe.ingredients.length && <Text style={muted}>No ingredients listed.</Text>}
            {recipe.ingredients.map(item => (
              <View key={item.id} style={[styles.ingredient, surface, { borderColor: colors.border }]}>
                <View style={[styles.dot, { backgroundColor: colors.fresh }]} />
                <Text style={[...body, styles.flex]}>{item.name}</Text>
                <Text style={[...link, { maxWidth: '45%' }]}>{item.quantity} {item.unit}</Text>
              </View>
            ))}
          </View>
          <View style={styles.section}>
            <Text accessibilityRole="header" style={heading}>Cooking Steps</Text>
            {!recipe.steps.length && <Text style={muted}>No cooking steps listed.</Text>}
            {recipe.steps.map((step, index) => (
              <View key={step.id} style={[...card, styles.step]}>
                <View style={[styles.number, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.label, { color: colors.onPrimary }]}>{index + 1}</Text>
                </View>
                <View style={[styles.flex, styles.section]}>
                  <Text style={body}>{step.text}</Text>
                  {step.photo && <Image accessible source={{ uri: step.photo }} style={styles.stepImage}
                    accessibilityLabel={`Step ${index + 1} photo`} />}
                </View>
              </View>
            ))}
          </View>
          <View style={styles.section}>
            <View style={styles.row}>
              <Text accessibilityRole="header" style={[...heading, styles.flex]}>Comments ({recipe.commentCount})</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="View all comments" hitSlop={10} onPress={comments}>
                <Text style={link}>View all</Text>
              </Pressable>
            </View>
            {recipe.preview.length ? recipe.preview.map(comment => <CommentItem key={comment.id} comment={comment} />) : (
              <Pressable accessibilityRole="button" style={card} onPress={comments}>
                <Text style={muted}>No comments yet. Be the first to share a tip!</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        {!!error && <ErrorText message={error} />}
        <View style={styles.row}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${liked ? 'Unlike' : 'Like'} recipe, ${likes} likes`}
            accessibilityState={{ selected: liked }} onPress={toggleLike}
            style={[styles.pill, { backgroundColor: colors.surfaceElevated }]}>
            <Heart liked={liked} size={20} />
            <Text style={[styles.label, { color: colors.text }]}>{likes}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Open comments, ${recipe.commentCount}`}
            style={[styles.pill, { backgroundColor: colors.surfaceElevated }]} onPress={comments}>
            <Feather name="message-circle" size={18} color={colors.link} />
            <Text style={[styles.label, { color: colors.text }]}>{recipe.commentCount}</Text>
          </Pressable>
          <View style={styles.flex} />
          <Pressable accessibilityRole="button" accessibilityLabel={saveLabel} accessibilityState={{ selected: bookmarked }}
            onPress={toggleBookmark} style={[styles.pill, { backgroundColor: bookmarked ? colors.chip : colors.primary }]}>
            <Ionicons name={bookmarked ? 'bookmark' : 'bookmark-outline'} size={18}
              color={bookmarked ? colors.primary : colors.onPrimary} />
            <Text style={[styles.label, { color: bookmarked ? colors.chipText : colors.onPrimary }]}>
              {bookmarked ? 'Saved' : 'Save Recipe'}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { width: '100%', alignSelf: 'center', maxWidth: 640 },
  hero: { height: 288, padding: 16, justifyContent: 'space-between' },
  controls: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  circle: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', boxShadow: shadows.row },
  category: { alignSelf: 'flex-start', paddingHorizontal: 13, paddingVertical: 5, borderRadius: radius.pill },
  content: { padding: 20, gap: 20, paddingBottom: 30 },
  section: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.title, fontSize: 24, lineHeight: 32 },
  heading: { fontFamily: fonts.title, fontSize: 17 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 23 },
  label: { fontFamily: fonts.semibold, fontSize: 13 },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  card: { padding: 14, borderRadius: 18, boxShadow: shadows.row },
  metrics: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  metric: {
    flexGrow: 1, flexBasis: 65, paddingHorizontal: 3, paddingVertical: 11, alignItems: 'center',
    justifyContent: 'center', borderRadius: 16, gap: 4,
  },
  badge: { borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 4 },
  level: { fontSize: 12, fontFamily: fonts.semibold, textTransform: 'capitalize' },
  ingredient: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 14,
    borderRadius: radius.input, borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  step: { flexDirection: 'row', gap: 12 },
  number: { minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepImage: { width: '100%', height: 150, borderRadius: radius.input },
  footer: { borderTopWidth: 1, gap: 8, paddingVertical: 10, paddingHorizontal: 14 },
  pill: {
    minHeight: 44, flexDirection: 'row', paddingHorizontal: 12, alignItems: 'center',
    justifyContent: 'center', borderRadius: radius.pill, gap: 6,
  },
});

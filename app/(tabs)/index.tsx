import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { categoryImages, Logo } from '../../components/assets';
import { FeedMessage, RecipeActionError, RecipeCardCompact, RecipeCardLarge } from '../../components/RecipeCards';
import { fonts, radius, shadows } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useCategories } from '../../hooks/useCategories';
import { useDisplayName } from '../../hooks/useProfile';
import { homeSections, useRecipes } from '../../hooks/useRecipes';
import type { Category, RecipeSummary } from '../../types';

function HomeHeader({ name, guest, openSearch }: {
  name?: string; guest: boolean; openSearch: () => void;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const first = name?.trim().split(/\s+/)[0];

  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <Logo size={34} />
        <View style={styles.flex}>
          <Text numberOfLines={1} style={[styles.greeting, { color: colors.textMuted }]}>
            {guest ? 'Welcome to Dapur Bersama' : first ? `${greeting}, ${first}` : greeting}
          </Text>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            What are we cooking?
          </Text>
        </View>
        {guest && (
          <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push('/(auth)/login')}>
            <Text style={[styles.link, { color: colors.link }]}>Log in</Text>
          </Pressable>
        )}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Search recipes" onPress={openSearch}
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Feather name="search" size={18} color={colors.focus} />
        <Text style={[styles.placeholder, { color: colors.textMuted }]}>Search by recipe name...</Text>
      </Pressable>
    </View>
  );
}

function Categories({ items, selected, onSelect }: {
  items: Category[]; selected: number | null; onSelect: (id: number | null) => void;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
      {[null, ...items].map(category => {
        const id = category?.id ?? null;
        const active = id === selected;
        return (
          <Pressable key={id ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: active }}
            accessibilityLabel={category?.name ?? 'All categories'}
            onPress={() => onSelect(id)}
            style={[styles.chip, category && styles.imageChip, {
              backgroundColor: active ? colors.chip : colors.surface,
              borderColor: active ? colors.chip : colors.border,
            }]}>
            {category && <Image source={categoryImages[category.name]} style={styles.chipImage} />}
            <Text style={{ color: active ? colors.chipText : colors.textMuted,
              fontFamily: active ? fonts.semibold : fonts.medium, fontSize: 13 }}>
              {category?.name ?? 'All'}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function RecipeRail({ title, recipes, onToggle, seeAll }: {
  title: string;
  recipes: RecipeSummary[];
  onToggle: ReturnType<typeof useRecipes>['toggle'];
  seeAll?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
        {seeAll && (
          <Pressable accessibilityRole="link" accessibilityLabel="See all recipes" hitSlop={10} onPress={seeAll}>
            <Text style={[styles.link, { color: colors.link }]}>See all</Text>
          </Pressable>
        )}
      </View>
      <FlatList
        horizontal showsHorizontalScrollIndicator={false} data={recipes}
        contentContainerStyle={styles.cards} keyExtractor={item => item.id}
        initialNumToRender={3} windowSize={5}
        renderItem={({ item }) => <RecipeCardLarge recipe={item} onToggle={onToggle} />}
      />
    </View>
  );
}

function FeedSkeleton() {
  const { colors } = useTheme();
  const block = { backgroundColor: colors.inputBorder, borderRadius: radius.input };
  return (
    <View accessible accessibilityLabel="Loading recipes" accessibilityState={{ busy: true }} style={styles.skeleton}>
      <View style={styles.skeletonRow}>
        {[78, 116, 102, 114].map(width => <View key={width} style={[block, { width, height: 42, borderRadius: 24 }]} />)}
      </View>
      {[1, 2].map(section => (
        <View key={section} style={{ gap: 12 }}>
          <View style={[block, { width: 158, height: 21 }]} />
          <View style={styles.skeletonRow}>
            {[1, 2].map(item => (
              <View key={item} style={[styles.skeletonCard, { backgroundColor: colors.surface }]}>
                <View style={[block, { height: 144 }]} />
                <View style={[block, { height: 16, width: '82%' }]} />
                <View style={[block, { height: 12, width: '54%' }]} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { colors } = useTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const categories = useCategories();
  const feed = useRecipes();
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const { latest, popular, recommended } = useMemo(
    () => homeSections(feed.recipes, categoryId, userId), [feed.recipes, categoryId, userId],
  );
  const loading = categories.loading || feed.loading;
  const error = categories.error || feed.error;
  const openSearch = () => router.navigate('/(tabs)/search');
  const metadataName = session?.user.user_metadata.name;
  const profileName = useDisplayName();
  const name = userId ? profileName ?? feed.recipes.find(recipe => recipe.authorId === userId)?.author.name
    ?? (typeof metadataName === 'string' ? metadataName : undefined) : undefined;

  function retry() {
    categories.retry();
    feed.retry();
  }

  const ready = !loading && !error && categories.categories.length > 0;
  return (
    <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
      <FlatList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.page}
        data={ready ? recommended : []}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <RecipeCardCompact recipe={item} onToggle={feed.toggle} />}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          <>
            <HomeHeader name={name} guest={!userId} openSearch={openSearch} />
            {loading ? <FeedSkeleton /> : error ? (
              <FeedMessage title="Something went wrong" text="We could not load the recipe feed. Check your connection and try again." retry={retry} />
            ) : !categories.categories.length ? (
              <FeedMessage title="No categories yet" text="Food categories are currently unavailable." retry={retry} />
            ) : (
              <>
                <Categories items={categories.categories} selected={categoryId} onSelect={setCategoryId} />
                {!latest.length ? (
                  <FeedMessage title="No recipes yet" text={categoryId === null
                    ? 'Share the first recipe in Dapur Bersama.' : 'Try another category or share a recipe here.'} />
                ) : (
                  <>
                    <RecipeRail key={`latest-${categoryId}`} title="Latest Recipes" recipes={latest}
                      onToggle={feed.toggle} seeAll={openSearch} />
                    <RecipeRail key={`popular-${categoryId}`} title="Popular Recipes" recipes={popular}
                      onToggle={feed.toggle} />
                    <View style={[styles.sectionHeader, { marginBottom: 12 }]}>
                      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>
                        Recommended for You
                      </Text>
                    </View>
                    {!recommended.length && (
                      <Text style={[styles.noMatches, { color: colors.textMuted }]}>
                        No matching recipes from other cooks yet.
                      </Text>
                    )}
                  </>
                )}
              </>
            )}
          </>
        }
      />
      <RecipeActionError message={feed.actionError} onClose={feed.clearActionError} />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={{ height: 12 }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingBottom: 34 },
  header: { paddingHorizontal: 20, paddingTop: 16, gap: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  greeting: { fontFamily: fonts.body, fontSize: 12 },
  title: { fontFamily: fonts.title, fontSize: 19, lineHeight: 26 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16,
    borderRadius: radius.input, borderWidth: 1, boxShadow: '0px 2px 10px rgba(20,38,26,0.03)',
  },
  placeholder: { fontSize: 14, fontFamily: fonts.body },
  categories: { gap: 10, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  chip: {
    flexDirection: 'row', gap: 8, minHeight: 42, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.pill, paddingHorizontal: 16, borderWidth: 1,
  },
  imageChip: { paddingLeft: 6, paddingRight: 14 },
  chipImage: { height: 28, width: 28, borderRadius: 14 },
  sectionHeader: { flexDirection: 'row', paddingHorizontal: 20, alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontFamily: fonts.title },
  link: { fontFamily: fonts.semibold, fontSize: 13 },
  cards: { paddingTop: 12, paddingBottom: 24, paddingHorizontal: 20, gap: 14 },
  skeleton: { paddingTop: 16, paddingLeft: 20, gap: 22, overflow: 'hidden' },
  skeletonRow: { flexDirection: 'row', gap: 14 },
  skeletonCard: { width: 248, padding: 12, gap: 12, borderRadius: radius.card, boxShadow: shadows.card },
  noMatches: { marginHorizontal: 20, fontFamily: fonts.body, fontSize: 14, lineHeight: 22 },
});

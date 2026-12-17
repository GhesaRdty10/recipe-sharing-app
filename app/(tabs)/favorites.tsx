import { Redirect } from 'expo-router';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CompactCardSkeletons, FeedMessage, RecipeActionError, RecipeCardCompact,
} from '../../components/RecipeCards';
import { Choice, Skeleton } from '../../components/RecipeForm';
import { fonts } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useCategories } from '../../hooks/useCategories';
import { useFavorites } from '../../hooks/useFavorites';

export default function Favorites() {
  const { session } = useAuth();
  if (!session) return <Redirect href="/(tabs)" />;
  return <SavedRecipes key={session.user.id} />;
}

function SavedRecipes() {
  const { colors } = useTheme();
  const favorites = useFavorites();
  const categories = useCategories();
  const loading = favorites.loading || categories.loading;
  const failed = favorites.error || categories.error;
  const ready = !loading && !failed && categories.categories.length > 0;

  function retry() {
    categories.retry();
    favorites.retry();
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>My Favorites</Text>
        {ready && (
          <Text accessibilityLiveRegion="polite" style={[styles.count, { color: colors.textMuted }]}>
            {favorites.total} saved {favorites.total === 1 ? 'recipe' : 'recipes'}
          </Text>
        )}
      </View>
      {loading && <View style={styles.loading}><Skeleton height={42} label="Loading categories" /></View>}
      {ready && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}
          contentContainerStyle={styles.choices}>
          <Choice label="All" selected={favorites.categoryId === null}
            onPress={() => favorites.setCategoryId(null)} />
          {categories.categories.map(category => (
            <Choice key={category.id} label={category.name} selected={favorites.categoryId === category.id}
              onPress={() => favorites.setCategoryId(category.id)} />
          ))}
        </ScrollView>
      )}
      <FlatList
        key={favorites.categoryId ?? 'all'} data={ready ? favorites.recipes : []}
        keyExtractor={recipe => recipe.id} showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <RecipeCardCompact recipe={item} onToggle={favorites.toggle} />}
        ListEmptyComponent={
          loading ? <CompactCardSkeletons /> : failed ? (
            <FeedMessage title="Could not load favorites" text="Check your connection and try again." retry={retry} />
          ) : !categories.categories.length ? (
            <FeedMessage title="No categories yet" text="Food categories are currently unavailable." retry={retry} />
          ) : favorites.total === 0 ? (
            <FeedMessage icon="bookmark" title="No saved recipes yet"
              text="Tap the bookmark icon on any recipe to keep it handy for your next meal." />
          ) : (
            <FeedMessage icon="bookmark" title="No favorites in this category"
              text="Choose another category or tap All to see your saved recipes." />
          )
        }
      />
      <RecipeActionError message={favorites.actionError} onClose={favorites.clearActionError} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { paddingTop: 16, paddingHorizontal: 20, gap: 4, paddingBottom: 8 },
  title: { fontFamily: fonts.title, fontSize: 22 },
  count: { fontFamily: fonts.body, fontSize: 13 },
  loading: { marginHorizontal: 20, marginVertical: 8 },
  filterBar: { flexGrow: 0, flexShrink: 0 },
  choices: { gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  list: { paddingTop: 6, paddingBottom: 30, gap: 12 },
});

import Feather from '@expo/vector-icons/Feather';
import { useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CompactCardSkeletons, FeedMessage, RecipeActionError, RecipeCardCompact,
} from '../../components/RecipeCards';
import { Choice } from '../../components/RecipeForm';
import { BottomSheet, Button } from '../../components/ui';
import { fonts, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { useCategories } from '../../hooks/useCategories';
import {
  activeFilterCount, DEFAULT_FILTERS, searchRecipes, useRecipes, type SearchFilters,
} from '../../hooks/useRecipes';
import type { Category, RecipeSummary } from '../../types';

function FilterGroup({ title, children }: PropsWithChildren<{ title: string }>) {
  const { colors } = useTheme();
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={[styles.label, { color: colors.text }]}>{title}</Text>
      <View style={styles.choices}>{children}</View>
    </View>
  );
}

function FilterSheet({ categories, filters, resultCount, onChange, onClose }: {
  categories: Category[];
  filters: SearchFilters;
  resultCount: number;
  onChange: (filters: SearchFilters) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet title="Filter Recipes" onClose={onClose}>
      <View style={styles.groups}>
        <FilterGroup title="Category">
          <Choice label="All" selected={filters.categoryId === null}
            onPress={() => onChange({ ...filters, categoryId: null })} />
          {categories.map(category => (
            <Choice key={category.id} label={category.name} selected={filters.categoryId === category.id}
              onPress={() => onChange({ ...filters, categoryId: category.id })} />
          ))}
        </FilterGroup>
        <FilterGroup title="Cooking Time (prep + cook)">
          {([0, 15, 30, 60] as const).map(maxTime => (
            <Choice key={maxTime} label={maxTime ? `Up to ${maxTime} min` : 'Any'}
              selected={filters.maxTime === maxTime} onPress={() => onChange({ ...filters, maxTime })} />
          ))}
        </FilterGroup>
        <FilterGroup title="Difficulty">
          {([null, 'easy', 'medium', 'hard'] as const).map(difficulty => (
            <Choice key={difficulty ?? 'all'} selected={filters.difficulty === difficulty}
              label={difficulty ? difficulty[0].toUpperCase() + difficulty.slice(1) : 'All'}
              onPress={() => onChange({ ...filters, difficulty })} />
          ))}
        </FilterGroup>
        <FilterGroup title="Sort By">
          {(['Latest', 'Popular'] as const).map(sortBy => (
            <Choice key={sortBy} label={sortBy} selected={filters.sortBy === sortBy}
              onPress={() => onChange({ ...filters, sortBy })} />
          ))}
        </FilterGroup>
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label="Reset" secondary onPress={() => onChange(DEFAULT_FILTERS)} />
          </View>
          <View style={styles.flex}>
            <Button label={`Apply (${resultCount})`} onPress={onClose} />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

export default function Search() {
  const { colors, isDark } = useTheme();
  const feed = useRecipes();
  const categories = useCategories();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const list = useRef<FlatList<RecipeSummary>>(null);
  const results = useMemo(() => searchRecipes(feed.recipes, query, filters), [feed.recipes, query, filters]);
  const active = activeFilterCount(filters);
  const loading = feed.loading || categories.loading;
  const failed = feed.error || categories.error;
  const ready = !loading && !failed && categories.categories.length > 0;

  function retry() {
    categories.retry();
    feed.retry();
  }

  function changeQuery(text: string) {
    setQuery(text);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }

  function changeFilters(next: SearchFilters) {
    setFilters(next);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Search Recipes</Text>
        <View style={styles.row}>
          <View style={[styles.searchBox, {
            backgroundColor: colors.surface, borderColor: focused ? colors.focus : colors.inputBorder,
          }]}>
            <Feather name="search" size={18} color={colors.textMuted} />
            <TextInput
              accessibilityLabel="Search by recipe name" keyboardAppearance={isDark ? 'dark' : 'light'}
              placeholder="Search by recipe name..." placeholderTextColor={colors.textMuted}
              value={query} onChangeText={changeQuery} onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)} autoCapitalize="none" autoCorrect={false}
              returnKeyType="search" onSubmitEditing={Keyboard.dismiss}
              style={[styles.input, { color: colors.text }]}
            />
            {!!query && (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear search"
                hitSlop={10} onPress={() => changeQuery('')}>
                <Feather name="x" size={17} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button" accessibilityLabel={active ? `Open filters, ${active} active` : 'Open filters'}
            accessibilityState={{ expanded: filterOpen, disabled: !ready }} disabled={!ready}
            onPress={() => { Keyboard.dismiss(); setFilterOpen(true); }}
            style={[styles.filterButton, {
              backgroundColor: active ? colors.primary : colors.surface,
              borderColor: active ? colors.primary : colors.inputBorder,
              opacity: ready ? 1 : 0.5,
            }]}
          >
            <Feather name="sliders" size={19} color={active ? colors.onPrimary : colors.text} />
            {active > 0 && (
              <View style={[styles.count, { backgroundColor: colors.accent }]}>
                <Text style={[styles.countText, { color: colors.chipText }]}>{active}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
      <FlatList
        ref={list} data={ready ? results : []} keyExtractor={item => item.id}
        renderItem={({ item }) => <RecipeCardCompact recipe={item} onToggle={feed.toggle} />}
        keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false} contentContainerStyle={styles.results}
        ListEmptyComponent={
          loading ? <CompactCardSkeletons /> : failed ? (
            <FeedMessage title="Could not load recipes" text="Check your connection and try again." retry={retry} />
          ) : !categories.categories.length ? (
            <FeedMessage title="No categories yet" text="Food categories are currently unavailable." retry={retry} />
          ) : !feed.recipes.length ? (
            <FeedMessage title="No recipes yet" text="Recipes will appear here when the community starts sharing." />
          ) : (
            <FeedMessage title="No recipes found" text="Try another recipe name or adjust your filters." />
          )
        }
      />
      <RecipeActionError message={feed.actionError} onClose={feed.clearActionError} />
      {filterOpen && (
        <FilterSheet categories={categories.categories} filters={filters} resultCount={results.length}
          onChange={changeFilters} onClose={() => setFilterOpen(false)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 },
  title: { fontFamily: fonts.title, fontSize: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14,
    minHeight: 48, borderRadius: radius.input, borderWidth: 1,
  },
  input: { flex: 1, minHeight: 46, fontFamily: fonts.body, fontSize: 14, paddingVertical: 8, paddingHorizontal: 0 },
  filterButton: {
    width: 48, height: 48, borderRadius: radius.input, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  count: {
    position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  countText: { fontFamily: fonts.bold, fontSize: 11 },
  groups: { gap: 20 },
  group: { gap: 8 },
  label: { fontFamily: fonts.semibold, fontSize: 13 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 12, paddingTop: 6 },
  results: { paddingTop: 4, paddingBottom: 32, gap: 12 },
});

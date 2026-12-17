import { useCallback, useMemo } from 'react';
import { useScreenQuery } from './useScreenQuery';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { mapRecipeSummary, type RecipeSummaryRow } from '../lib/mappers';
import { supabase } from '../lib/supabase';
import type { DifficultyLevel, RecipeSummary } from '../types';
import { recipeSummaryColumns, setReaction, type Reaction } from './useRecipe';

const PAGE_SIZE = 200;
type RecipeScope = 'all' | 'favorites';

// Load summaries in stable order so older popular recipes and preferences
// aren't silently dropped at the server's per-request row limit.
export async function fetchRecipes(userId?: string, signal?: AbortSignal, scope: RecipeScope = 'all') {
  if (scope === 'favorites' && !userId) return [];
  if (!supabase) throw new Error('Set up Supabase.');
  const rows: RecipeSummary[] = [];
  let total: number | null = null;
  do {
    const query = supabase.from('recipes')
      .select(recipeSummaryColumns(userId, scope === 'favorites'), rows.length ? {} : { count: 'exact' })
      .order('created_at', { ascending: false }).order('id')
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (userId) query.eq('viewer_like.user_id', userId).eq('viewer_bookmark.user_id', userId);
    if (signal) query.abortSignal(signal);
    const { data, count, error } = await query.overrideTypes<RecipeSummaryRow[], { merge: false }>();
    if (error) throw error;
    if (!data.length) break;
    rows.push(...data.map(mapRecipeSummary));
    total ??= count;
    if (total === null && data.length < PAGE_SIZE) break;
  } while (total === null || rows.length < total);
  return rows;
}

export type SearchFilters = {
  categoryId: number | null;
  maxTime: 0 | 15 | 30 | 60;
  difficulty: DifficultyLevel | null;
  sortBy: 'Latest' | 'Popular';
};

export const DEFAULT_FILTERS: SearchFilters = {
  categoryId: null, maxTime: 0, difficulty: null, sortBy: 'Latest',
};

export function activeFilterCount(filters: SearchFilters) {
  return Number(filters.categoryId !== null) + Number(filters.maxTime !== 0)
    + Number(filters.difficulty !== null) + Number(filters.sortBy !== 'Latest');
}

function byPopularity(a: RecipeSummary, b: RecipeSummary) {
  return b.likes - a.likes;
}

export function searchRecipes(recipes: RecipeSummary[], query: string, filters: SearchFilters) {
  const needle = query.trim().toLowerCase();
  const { categoryId, maxTime, difficulty, sortBy } = filters;
  const matches = recipes.filter(recipe =>
    (!needle || recipe.title.toLowerCase().includes(needle))
    && (categoryId === null || recipe.category.id === categoryId)
    && (!maxTime || recipe.prepTime + recipe.cookTime <= maxTime)
    && (!difficulty || recipe.difficulty === difficulty));

  // Filtering preserves the newest-first order from fetchRecipes, including ties in Popular.
  return sortBy === 'Popular' ? matches.sort(byPopularity) : matches;
}

export function homeSections(recipes: RecipeSummary[], categoryId: number | null, userId?: string) {
  // The server already orders by newest. Stable sorting keeps that order for tied counts.
  const latest = categoryId === null ? recipes : recipes.filter(r => r.category.id === categoryId);
  const popular = [...latest].sort(byPopularity);
  if (!userId) return { latest, popular, recommended: popular };

  // Compute interests across the whole library, before filtering the displayed category.
  const scores = new Map<number, number>();
  for (const recipe of recipes) {
    const weight = Number(recipe.liked) + Number(recipe.bookmarked);
    if (!weight) continue;
    const id = recipe.category.id;
    scores.set(id, (scores.get(id) ?? 0) + weight);
  }
  const best = Math.max(0, ...scores.values());
  const recommended = popular.filter(recipe =>
    recipe.authorId !== userId && (best === 0 || scores.get(recipe.category.id) === best));
  return { latest, popular, recommended };
}

export function withReaction(recipe: RecipeSummary, type: Reaction, enabled: boolean): RecipeSummary {
  if (recipe[type] === enabled) return recipe;
  const delta = type === 'liked' ? (enabled ? 1 : -1) : 0;
  return { ...recipe, [type]: enabled, likes: Math.max(0, recipe.likes + delta) };
}

export function useRecipes(scope: RecipeScope = 'all') {
  const { session, requireSignIn } = useAuth();
  const toast = useToast();
  const userId = session?.user.id;
  // A new viewer must never wait for the previous viewer's pending writes.
  const writes = useMemo(() => ({
    userId, pending: new Map<string, Promise<void>>(), revision: 0,
  }), [userId]);

  const load = useCallback(async (signal: AbortSignal) => {
    // If an optimistic change races the refresh, wait for its write and read again.
    while (!signal.aborted) {
      const start = writes.revision;
      await Promise.allSettled([...writes.pending.values()]);
      if (signal.aborted) break;
      if (start !== writes.revision) continue;
      const recipes = await fetchRecipes(writes.userId, signal, scope);
      if (start === writes.revision) return { recipes, actionError: '' };
    }
    throw new Error('Request cancelled.');
  }, [writes, scope]);

  const { data, loading, error, retry, update } = useScreenQuery(load, { keepOnRefresh: true });

  async function toggle(recipe: RecipeSummary, type: Reaction) {
    const like = type === 'liked';
    if (!requireSignIn(like ? 'like a recipe' : 'bookmark a recipe') || !userId) return;
    const key = `${recipe.id}/${type}`;
    if (writes.pending.has(key)) return;

    function apply(enabled: boolean, actionError = '') {
      update(current => ({
        actionError,
        recipes: current.recipes.map(item => item.id === recipe.id
          ? withReaction(item, type, enabled) : item),
      }));
    }

    const before = recipe[type];
    writes.revision++;
    apply(!before);
    const write = setReaction(recipe.id, userId, type, !before);
    writes.pending.set(key, write);
    try {
      await write;
      if (!like) toast(before ? 'Removed from favorites' : 'Saved to favorites', true);
    } catch {
      apply(before, `Could not update the ${like ? 'like' : 'bookmark'}. Tap again to retry.`);
    } finally {
      writes.pending.delete(key);
    }
  }

  return {
    recipes: data?.recipes ?? [], loading, error, retry, toggle,
    actionError: data?.actionError ?? '',
    clearActionError: () => update(current => ({ ...current, actionError: '' })),
  };
}

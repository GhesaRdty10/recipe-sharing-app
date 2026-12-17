import { useMemo, useState } from 'react';
import { useRecipes } from './useRecipes';

export function useFavorites() {
  const feed = useRecipes('favorites');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  // Keep the row in the source list until the next fetch so a failed removal
  // can restore the card at its original position.
  const saved = useMemo(() => feed.recipes.filter(recipe => recipe.bookmarked), [feed.recipes]);
  const visible = categoryId === null ? saved : saved.filter(recipe => recipe.category.id === categoryId);
  return { ...feed, recipes: visible, total: saved.length, categoryId, setCategoryId };
}

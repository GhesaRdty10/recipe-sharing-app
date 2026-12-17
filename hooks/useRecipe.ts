import { useCallback, useRef, useState } from 'react';
import { useScreenQuery } from './useScreenQuery';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { mapRecipe, recipeImages, saveRecipeParams, type RecipeRow } from '../lib/mappers';
import { ownedImagePaths, removeRecipeImages, uploadRecipeImage } from '../lib/storage';
import { supabase } from '../lib/supabase';
import type { Recipe, RecipeDraft, RecipeStep, RecipeSummary } from '../types';

export function recipeSummaryColumns(userId?: string, favoritesOnly = false) {
  // Keep the community count independent of the viewer's filtered like.
  // Guests have no permission to query bookmarks, even through an embedded select.
  const bookmarkJoin = favoritesOnly ? 'recipe_bookmarks!inner' : 'recipe_bookmarks';
  const viewer = userId
    ? `, viewer_like:recipe_likes(user_id), viewer_bookmark:${bookmarkJoin}(user_id)` : '';
  return `
    id, title, description, image_url, author_id, prep_time_minutes, cook_time_minutes,
    servings, difficulty, created_at, updated_at, category:categories(id, name, sort_order),
    author:profiles!recipes_author_id_fkey(id, name, avatar_url), recipe_likes(count)${viewer}`;
}

export async function fetchRecipe(id: string, userId?: string, ownerOnly = false, signal?: AbortSignal) {
  if (!supabase) throw new Error('Set up Supabase.');
  if (ownerOnly && !userId) return null;
  const query = supabase.from('recipes').select(`
    ${recipeSummaryColumns(userId)}, recipe_comments(count),
    preview:recipe_comments(id, recipe_id, user_id, body, created_at, updated_at, author:profiles(id, name, avatar_url)),
    recipe_ingredients(id, position, name, quantity, unit),
    recipe_steps(id, position, instruction, photo_url)
  `).eq('id', id)
    .order('created_at', { referencedTable: 'preview', ascending: false })
    .limit(2, { referencedTable: 'preview' });
  if (userId) query.eq('viewer_like.user_id', userId).eq('viewer_bookmark.user_id', userId);
  if (ownerOnly) query.eq('author_id', userId!);
  if (signal) query.abortSignal(signal);
  const { data, error } = await query.maybeSingle<RecipeRow>();
  if (error) throw error;
  if (!data || (ownerOnly && data.author_id !== userId)) return null;
  return mapRecipe(data);
}

export function useRecipe(id: string, ownerOnly = false) {
  const load = useCallback((signal: AbortSignal, userId?: string) =>
    fetchRecipe(id, userId, ownerOnly, signal), [id, ownerOnly]);
  // Returning from Manage must preserve edits to Basics.
  const { data, loading, error, retry } = useScreenQuery(load, { refreshOnFocus: !ownerOnly });
  return { recipe: data ?? null, loading, error, retry };
}

export type PendingSave = { cover: string; paths: string[] };

export async function publishRecipe(
  draft: RecipeDraft, userId: string, progress: (message: string) => void,
  pending: { current: PendingSave | null },
): Promise<string> {
  if (!supabase || !userId) throw new Error('Please log in again.');
  if (draft.id && draft.original?.authorId !== userId) {
    throw new Error('Only the author can edit this recipe.');
  }
  // A dropped response can hide a successful insert. The new cover URL is unique
  // to that attempt, so check it before retrying with another set of uploads.
  if (pending.current) {
    progress('Checking the previous save…');
    const { data, error } = await supabase.from('recipes').select('id')
      .eq('author_id', userId).eq('image_url', pending.current.cover).maybeSingle();
    if (error) throw new Error('Could not check the previous save. Reconnect and retry.');
    const previous = pending.current;
    pending.current = null;
    if (data) return data.id;
    await removeRecipeImages(previous.paths);
  }
  const uploaded: string[] = [];
  const steps: RecipeStep[] = [];
  let cover: string;
  let label = 'dish photo';

  async function upload(uri: string) {
    if (draft.id && /^https?:\/\//.test(uri)) return uri;
    progress(`Uploading ${label}…`);
    const image = await uploadRecipeImage(userId, uri);
    uploaded.push(image.path);
    return image.url;
  }

  try {
    cover = await upload(draft.image);
    for (const [index, step] of draft.steps.entries()) {
      label = `photo for step ${index + 1}`;
      steps.push({ ...step, photo: step.photo ? await upload(step.photo) : undefined });
    }
  } catch {
    await removeRecipeImages(uploaded);
    throw new Error(`Could not upload the ${label}. Check your connection or choose another photo and retry.`);
  }

  progress('Saving recipe…');
  const params = saveRecipeParams(draft, cover, steps);
  if (!draft.id) pending.current = { cover, paths: uploaded };
  const uncertain = 'Could not confirm the save. Check your connection and retry.';
  const response = await supabase.rpc('save_recipe', params).then(
    result => result,
    () => { throw new Error(uncertain); },
  );
  if (response.error && response.status >= 400 && response.status < 500 && response.status !== 408) {
    pending.current = null;
    await removeRecipeImages(uploaded);
    throw new Error('Could not save your recipe. Check the details and try again.');
  }
  if (response.error || !response.data) throw new Error(uncertain);
  pending.current = null;
  if (draft.id && draft.original && response.data === draft.id) {
    const retained = recipeImages({ image: cover, steps });
    await removeRecipeImages(ownedImagePaths(userId, draft.original.images, retained));
  }
  return response.data;
}

export async function deleteRecipe(recipe: Recipe, userId: string) {
  if (!supabase || recipe.authorId !== userId) throw new Error('Only the author can delete this recipe.');
  const { data, error } = await supabase.from('recipes').delete()
    .eq('id', recipe.id).eq('author_id', userId).eq('updated_at', recipe.updatedAt)
    .select('id').maybeSingle();
  if (error || data?.id !== recipe.id) throw new Error('Deletion was not confirmed.');
  return removeRecipeImages(ownedImagePaths(userId, recipeImages(recipe)));
}

export type Reaction = 'liked' | 'bookmarked';

export async function setReaction(recipeId: string, userId: string, type: Reaction, enabled: boolean) {
  if (!supabase || !userId) throw new Error('Please log in again.');
  const table = supabase.from(type === 'liked' ? 'recipe_likes' : 'recipe_bookmarks');
  const row = { user_id: userId, recipe_id: recipeId };
  const { error } = enabled ? await table.insert(row) : await table.delete().match(row);
  // A retry after a lost response can find the same composite key already present.
  if (error && !(enabled && error.code === '23505')) throw error;
}

export function useRecipeActions(recipe: RecipeSummary) {
  const { session, requireSignIn } = useAuth();
  const toast = useToast();
  const [liked, setLiked] = useState(recipe.liked);
  const [bookmarked, setBookmarked] = useState(recipe.bookmarked);
  const [error, setError] = useState('');
  const pending = useRef(new Set<Reaction>());

  async function toggle(type: Reaction) {
    const like = type === 'liked';
    if (!requireSignIn(like ? 'like a recipe' : 'bookmark a recipe') || !session) return;
    if (pending.current.has(type)) return;
    pending.current.add(type);
    const before = like ? liked : bookmarked;
    const setValue = like ? setLiked : setBookmarked;
    setValue(!before);
    setError('');
    try {
      await setReaction(recipe.id, session.user.id, type, !before);
      if (!like) toast(before ? 'Removed from favorites' : 'Saved to favorites', true);
    } catch {
      setValue(before);
      setError(`Could not update the ${like ? 'like' : 'bookmark'}. Tap again to retry.`);
    } finally {
      pending.current.delete(type);
    }
  }

  return {
    liked, bookmarked, error,
    likes: Math.max(0, recipe.likes + Number(liked) - Number(recipe.liked)),
    toggleLike: () => toggle('liked'), toggleBookmark: () => toggle('bookmarked'),
  };
}

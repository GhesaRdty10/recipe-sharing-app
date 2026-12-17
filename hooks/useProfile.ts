import { useCallback } from 'react';
import { useScreenQuery } from './useScreenQuery';
import { mapAuthor } from '../lib/mappers';
import { uploadAvatar } from '../lib/storage';
import { supabase } from '../lib/supabase';
import type { Author } from '../types';

export type PublicProfile = Author & {
  bio: string;
  recipes: { id: string; title: string; image: string; likes: number; minutes: number }[];
};

export type ProfileChanges = { name: string; bio: string; photo?: string };

export async function updateProfile(profileId: string, userId: string, changes: ProfileChanges) {
  if (!supabase || !userId || userId !== profileId) throw new Error('Only the profile owner can make changes.');
  const name = changes.name.trim();
  if (!name) throw new Error('Please enter a display name.');

  let avatarUrl: string | undefined;
  if (changes.photo) {
    try {
      avatarUrl = await uploadAvatar(userId, changes.photo);
    } catch {
      throw new Error('Could not upload your photo. Check your connection or choose another photo and retry.');
    }
  }

  const { data, error } = await supabase.from('profiles')
    .update({ name, bio: changes.bio.trim(), ...(avatarUrl && { avatar_url: avatarUrl }) })
    .eq('id', userId).select('id, name, bio, avatar_url').single<Omit<ProfileRow, 'recipes'>>();
  if (error || data?.id !== userId) {
    throw new Error(avatarUrl
      ? 'Your photo uploaded, but the profile update was not confirmed. Please retry.'
      : 'Could not save your profile. Check your connection and retry.');
  }
  return { ...mapAuthor(data), bio: data.bio };
}

// Cooks without a published recipe also need their current profile name on Home.
async function fetchDisplayName(signal: AbortSignal, userId?: string) {
  if (!supabase || !userId) return undefined;
  const { data, error } = await supabase.from('profiles').select('name').eq('id', userId)
    .abortSignal(signal).maybeSingle<{ name: string }>();
  if (error) throw error;
  return data?.name;
}

export function useDisplayName() {
  return useScreenQuery(fetchDisplayName, { keepOnRefresh: true }).data;
}

type ProfileRow = {
  id: string; name: string; avatar_url: string | null; bio: string;
  recipes: {
    id: string; title: string; image_url: string; prep_time_minutes: number;
    cook_time_minutes: number; recipe_likes: { count: number }[];
  }[];
};

export function useProfile(id: string) {
  const load = useCallback(async (signal: AbortSignal): Promise<PublicProfile | null> => {
    if (!supabase) throw new Error('Set up Supabase.');
    const { data, error } = await supabase.from('profiles')
      .select(`id, name, avatar_url, bio,
        recipes!recipes_author_id_fkey(id, title, image_url, prep_time_minutes, cook_time_minutes, recipe_likes(count))`)
      .eq('id', id).order('created_at', { referencedTable: 'recipes', ascending: false })
      .abortSignal(signal).maybeSingle<ProfileRow>();
    if (error) throw error;
    if (!data || data.id !== id) return null;
    return {
      ...mapAuthor(data), bio: data.bio,
      recipes: data.recipes.map(row => ({
        id: row.id, title: row.title, image: row.image_url,
        likes: row.recipe_likes[0]?.count ?? 0, minutes: row.prep_time_minutes + row.cook_time_minutes,
      })),
    };
  }, [id]);

  const { data, loading, error, retry, update } = useScreenQuery(load);

  async function save(userId: string, changes: ProfileChanges) {
    const saved = await updateProfile(id, userId, changes);
    update(previous => previous?.id === saved.id ? { ...previous, ...saved } : previous);
  }

  return { profile: data ?? null, loading, error, retry, save };
}

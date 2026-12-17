import { useCallback } from 'react';
import { useScreenQuery } from './useScreenQuery';
import { mapComment, type CommentRow } from '../lib/mappers';
import { supabase } from '../lib/supabase';
import type { CommentItemData } from '../types';

const COMMENT_FIELDS = 'id, recipe_id, user_id, body, created_at, updated_at, author:profiles(id, name, avatar_url)';
const PAGE_SIZE = 200;

type ThreadRow = {
  title: string;
  recipe_comments: CommentRow[];
  total: { count: number }[];
};

export async function fetchComments(recipeId: string, signal: AbortSignal) {
  if (!supabase) throw new Error('Set up Supabase.');
  let title = '';
  const comments: CommentItemData[] = [];
  do {
    const { data, error } = await supabase.from('recipes')
      .select(`title, recipe_comments(${COMMENT_FIELDS}), total:recipe_comments(count)`)
      .eq('id', recipeId)
      .order('created_at', { referencedTable: 'recipe_comments', ascending: false })
      .order('id', { referencedTable: 'recipe_comments' })
      .range(comments.length, comments.length + PAGE_SIZE - 1, { referencedTable: 'recipe_comments' })
      .abortSignal(signal)
      .maybeSingle<ThreadRow>();
    if (error) throw error;
    if (!data) return { title: '', comments: [] };
    title = data.title;
    comments.push(...data.recipe_comments.map(mapComment));
    if (!data.recipe_comments.length || comments.length >= (data.total[0]?.count ?? 0)) break;
  } while (!signal.aborted);
  return { title, comments };
}

function canChange(comment: CommentItemData, recipeId: string, userId: string) {
  return !!userId && comment.userId === userId && comment.recipeId === recipeId;
}

export async function saveComment(recipeId: string, userId: string, text: string, editing?: CommentItemData) {
  const body = text.trim();
  if (!supabase || !userId || !body || (editing && !canChange(editing, recipeId, userId))) {
    throw new Error('Cannot save this comment.');
  }
  const table = supabase.from('recipe_comments');
  const owner = { recipe_id: recipeId, user_id: userId };
  const write = editing
    ? table.update({ body }).match({ id: editing.id, ...owner })
    : table.insert({ ...owner, body });
  const { data, error } = await write.select(COMMENT_FIELDS).single<CommentRow>();
  if (error || !data) throw new Error('Comment was not confirmed.');
  return mapComment(data);
}

export async function deleteComment(recipeId: string, userId: string, comment: CommentItemData) {
  if (!supabase || !canChange(comment, recipeId, userId)) throw new Error('Cannot delete this comment.');
  const { data, error } = await supabase.from('recipe_comments').delete()
    .match({ id: comment.id, recipe_id: recipeId, user_id: userId }).select('id').single();
  if (error || data?.id !== comment.id) throw new Error('Deletion was not confirmed.');
}

export function useComments(recipeId: string) {
  const load = useCallback((signal: AbortSignal) => fetchComments(recipeId, signal), [recipeId]);
  const { data, loading, error, retry, update } = useScreenQuery(load);

  async function save(userId: string, text: string, editing?: CommentItemData) {
    const saved = await saveComment(recipeId, userId, text, editing);
    update(thread => ({
      ...thread,
      comments: editing
        ? thread.comments.map(item => item.id === saved.id ? saved : item)
        : [saved, ...thread.comments],
    }));
  }

  async function remove(userId: string, comment: CommentItemData) {
    await deleteComment(recipeId, userId, comment);
    update(thread => ({ ...thread, comments: thread.comments.filter(item => item.id !== comment.id) }));
  }

  return { comments: data?.comments ?? [], title: data?.title ?? '', loading, error, retry, save, remove };
}

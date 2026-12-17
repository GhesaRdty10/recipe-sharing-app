import { mapCategory } from '../lib/mappers';
import { supabase } from '../lib/supabase';
import type { Category } from '../types';
import { useScreenQuery } from './useScreenQuery';

async function fetchCategories(signal: AbortSignal): Promise<Category[]> {
  if (!supabase) throw new Error('Set up Supabase.');
  const { data, error } = await supabase.from('categories')
    .select('id, name, sort_order').order('sort_order').abortSignal(signal);
  if (error) throw error;
  return data.map(mapCategory);
}

export function useCategories() {
  const { data, loading, error, retry } = useScreenQuery(fetchCategories, { refreshOnFocus: false });
  return { categories: data ?? [], loading, error, retry };
}

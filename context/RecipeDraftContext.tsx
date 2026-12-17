import {
  createContext, useCallback, useContext, useEffect, useState,
  type Dispatch, type PropsWithChildren, type SetStateAction,
} from 'react';
import { UNIT_OPTIONS, type RecipeDraft, type RecipeStep } from '../types';
import { useAuth } from './AuthContext';

function emptyDraft(): RecipeDraft {
  return {
    title: '', description: '', image: '', category: null,
    prepTime: 0, cookTime: 0, servings: 1, difficulty: 'easy',
    ingredients: [], steps: [],
  };
}

function validMinutes(value: string) {
  return /^\d+$/.test(value.trim()) && Number(value) <= 2147483647;
}

export function validateBasics(draft: RecipeDraft, prep = String(draft.prepTime), cook = String(draft.cookTime)) {
  const errors: Partial<Record<'title' | 'image' | 'category' | 'prep' | 'cook' | 'servings', string>> = {};
  if (!draft.title.trim()) errors.title = 'Please give your recipe a name.';
  if (!draft.image.trim()) errors.image = 'Choose a dish photo.';
  if (!draft.category) errors.category = 'Choose a category.';
  if (!validMinutes(prep)) errors.prep = 'Enter whole prep minutes, zero or more.';
  if (!validMinutes(cook)) errors.cook = 'Enter whole cooking minutes, zero or more.';
  if (!Number.isInteger(draft.servings) || draft.servings < 1 || draft.servings > 2147483647) {
    errors.servings = 'Servings must be a positive whole number.';
  }
  return errors;
}

export function validateContents(draft: RecipeDraft) {
  if (!draft.ingredients.length) return 'Add at least one ingredient.';
  for (const [i, item] of draft.ingredients.entries()) {
    if (!item.name.trim()) return `Enter a name for ingredient ${i + 1}.`;
    if (!item.quantity.trim()) return `Enter a quantity for ingredient ${i + 1}.`;
    if (!UNIT_OPTIONS.includes(item.unit)) return `Choose a unit for ingredient ${i + 1}.`;
  }
  if (!draft.steps.length) return 'Add at least one cooking step.';
  const blank = draft.steps.findIndex(step => !step.text.trim());
  return blank === -1 ? '' : `Add an instruction for step ${blank + 1}.`;
}

export function moveStep(steps: RecipeStep[], from: number, to: number) {
  if (from < 0 || from >= steps.length || to < 0 || to >= steps.length) return steps;
  const copy = [...steps];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

interface DraftState {
  draft: RecipeDraft;
  setDraft: Dispatch<SetStateAction<RecipeDraft>>;
  resetDraft: () => void;
}

const RecipeDraftContext = createContext<DraftState | null>(null);

export function RecipeDraftProvider({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const [draft, setDraft] = useState(emptyDraft);
  const resetDraft = useCallback(() => setDraft(emptyDraft()), []);
  useEffect(resetDraft, [resetDraft, session?.user.id]);
  return (
    <RecipeDraftContext.Provider value={{ draft, setDraft, resetDraft }}>
      {children}
    </RecipeDraftContext.Provider>
  );
}

export function useRecipeDraft() {
  const value = useContext(RecipeDraftContext);
  if (!value) throw new Error('useRecipeDraft requires RecipeDraftProvider');
  return value;
}

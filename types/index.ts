export const CATEGORY_NAMES = [
  'Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Drink',
] as const;

export const UNIT_OPTIONS = [
  'g', 'kg', 'ml', 'cup', 'tbsp', 'tsp', 'pcs', 'cloves', 'pinch', 'bunch',
] as const;

export type CategoryName = (typeof CATEGORY_NAMES)[number];
export type Unit = (typeof UNIT_OPTIONS)[number];
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Category {
  id: number;
  name: CategoryName;
  sortOrder: number;
}

export interface User {
  id: string;
  name: string;
  bio: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export type Author = Pick<User, 'id' | 'name' | 'avatarUrl'>;

export interface Ingredient {
  id: string;
  name: string;
  quantity: string;
  unit: Unit;
}

export interface RecipeStep {
  id: string;
  text: string;
  photo?: string;
}

export interface CommentItemData {
  id: string;
  recipeId: string;
  userId: string;
  author: Author;
  text: string;
  createdAt: string;
  updatedAt: string;
}

interface RecipeFields {
  title: string;
  description: string;
  image: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: DifficultyLevel;
}

export interface RecipeSummary extends RecipeFields {
  id: string;
  authorId: string;
  author: Author;
  category: Category;
  likes: number;
  liked: boolean;
  bookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Recipe extends RecipeSummary {
  commentCount: number;
  preview: CommentItemData[];
  ingredients: Ingredient[];
  steps: RecipeStep[];
}

export interface RecipeDraft extends RecipeFields {
  id?: string;
  original?: { authorId: string; images: string[] };
  category: Category | null;
  ingredients: Ingredient[];
  steps: RecipeStep[];
}

export interface ToastMessage {
  id: string;
  text: string;
  type?: 'success' | 'info' | 'error';
}

import type {
  Author, Category, CategoryName, CommentItemData, DifficultyLevel, Recipe, RecipeDraft, RecipeStep,
  RecipeSummary, Unit,
} from '../types';

type CategoryRow = { id: number; name: CategoryName; sort_order: number };
type AuthorRow = { id: string; name: string; avatar_url: string | null };

export function mapAuthor(row: AuthorRow): Author {
  return { id: row.id, name: row.name, avatarUrl: row.avatar_url };
}

export interface CommentRow {
  id: string;
  recipe_id: string;
  user_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  author: AuthorRow;
}

export function mapComment(row: CommentRow): CommentItemData {
  return {
    id: row.id, recipeId: row.recipe_id, userId: row.user_id, text: row.body,
    createdAt: row.created_at, updatedAt: row.updated_at, author: mapAuthor(row.author),
  };
}

export function mapCategory(row: CategoryRow): Category {
  return { id: row.id, name: row.name, sortOrder: row.sort_order };
}

export interface RecipeSummaryRow {
  id: string;
  title: string;
  description: string;
  image_url: string;
  author_id: string;
  author: AuthorRow;
  category: CategoryRow;
  prep_time_minutes: number;
  cook_time_minutes: number;
  servings: number;
  difficulty: DifficultyLevel;
  created_at: string;
  updated_at: string;
  recipe_likes: { count: number }[];
  viewer_like?: { user_id: string }[];
  viewer_bookmark?: { user_id: string }[];
}

export interface RecipeRow extends RecipeSummaryRow {
  recipe_comments: { count: number }[];
  preview: CommentRow[];
  recipe_ingredients: {
    id: string; position: number; name: string; quantity: string; unit: Unit;
  }[];
  recipe_steps: {
    id: string; position: number; instruction: string; photo_url: string | null;
  }[];
}

export function mapRecipeSummary(row: RecipeSummaryRow): RecipeSummary {
  return {
    id: row.id, title: row.title, description: row.description, image: row.image_url,
    authorId: row.author_id, author: mapAuthor(row.author), category: mapCategory(row.category),
    prepTime: row.prep_time_minutes, cookTime: row.cook_time_minutes,
    servings: row.servings, difficulty: row.difficulty,
    createdAt: row.created_at, updatedAt: row.updated_at,
    likes: row.recipe_likes[0]?.count ?? 0,
    liked: !!row.viewer_like?.length, bookmarked: !!row.viewer_bookmark?.length,
  };
}

export function mapRecipe(row: RecipeRow): Recipe {
  return {
    ...mapRecipeSummary(row),
    commentCount: row.recipe_comments[0]?.count ?? 0, preview: row.preview.map(mapComment),
    ingredients: [...row.recipe_ingredients].sort((a, b) => a.position - b.position)
      .map(({ id, name, quantity, unit }) => ({ id, name, quantity, unit })),
    steps: [...row.recipe_steps].sort((a, b) => a.position - b.position)
      .map(step => ({ id: step.id, text: step.instruction, photo: step.photo_url ?? undefined })),
  };
}

export function recipeImages(recipe: Pick<Recipe, 'image' | 'steps'>) {
  return [recipe.image, ...recipe.steps.flatMap(step => step.photo ? [step.photo] : [])];
}

export function editDraft(recipe: Recipe, userId: string): RecipeDraft {
  if (userId !== recipe.authorId) throw new Error('Only the author can edit this recipe.');
  const { id, title, description, image, category, prepTime, cookTime, servings, difficulty } = recipe;
  return {
    id, title, description, image, category, prepTime, cookTime, servings, difficulty,
    ingredients: recipe.ingredients.map(item => ({ ...item })),
    steps: recipe.steps.map(step => ({ ...step })),
    original: { authorId: userId, images: recipeImages(recipe) },
  };
}

export function saveRecipeParams(draft: RecipeDraft, imageUrl: string, steps: RecipeStep[]) {
  if (!draft.category) throw new Error('Choose a category.');
  return {
    p_recipe_id: draft.id ?? null,
    p_title: draft.title.trim(),
    p_description: draft.description.trim(),
    p_image_url: imageUrl,
    p_category_id: draft.category.id,
    p_prep_time_minutes: draft.prepTime,
    p_cook_time_minutes: draft.cookTime,
    p_servings: draft.servings,
    p_difficulty: draft.difficulty,
    p_ingredients: draft.ingredients.map(({ name, quantity, unit }) => ({
      name: name.trim(), quantity: quantity.trim(), unit,
    })),
    p_steps: steps.map(step => ({ instruction: step.text.trim(), photo_url: step.photo ?? null })),
  };
}

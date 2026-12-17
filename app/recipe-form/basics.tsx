import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useValidationShake } from '../../components/Motion';
import { useToast } from '../../components/Toast';
import { Choice, IconButton, PhotoField, RecipePage, Skeleton } from '../../components/RecipeForm';
import { Button, ErrorText, Input } from '../../components/ui';
import { fonts } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useRecipeDraft, validateBasics } from '../../context/RecipeDraftContext';
import { useTheme } from '../../context/ThemeContext';
import { useCategories } from '../../hooks/useCategories';
import { deleteRecipe, useRecipe } from '../../hooks/useRecipe';
import { editDraft } from '../../lib/mappers';
import type { Recipe } from '../../types';

export default function RecipeBasics() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const { draft, resetDraft } = useRecipeDraft();
  // Opening the create URL after closing an editor must not update the previous recipe.
  useEffect(() => {
    if (!id && draft.id) resetDraft();
  }, [id, draft.id, resetDraft]);
  if (!id && draft.id) return null;
  return id ? <LoadEditor key={`${id}/${session?.user.id}`} id={id} /> : <BasicsForm />;
}

function LoadEditor({ id }: { id: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const { setDraft } = useRecipeDraft();
  const { recipe, loading, error, retry } = useRecipe(id, true);
  const [source, setSource] = useState<Recipe | null>(null);
  const userId = session?.user.id;
  useEffect(() => {
    if (source || !recipe || !userId || recipe.authorId !== userId) return;
    setDraft(editDraft(recipe, userId));
    setSource(recipe);
  }, [recipe, userId, setDraft, source]);

  if (source && source.authorId === userId) return <BasicsForm original={source} />;
  return (
    <RecipePage title="Edit Recipe" onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
      {loading || recipe ? (
        <View accessible accessibilityLabel="Loading recipe editor" accessibilityState={{ busy: true }} style={styles.group}>
          <Skeleton height={176} /><Skeleton /><Skeleton height={90} />
        </View>
      ) : error ? (
        <>
          <ErrorText message="Could not load your recipe." />
          <Button label="Try Again" onPress={retry} />
        </>
      ) : <ErrorText message="This recipe is unavailable or belongs to another cook." />}
    </RecipePage>
  );
}

function BasicsForm({ original }: { original?: Recipe }) {
  const router = useRouter();
  const { draft, setDraft } = useRecipeDraft();
  const { colors } = useTheme();
  const { categories, loading, error, retry } = useCategories();
  const [prep, setPrep] = useState(String(draft.prepTime));
  const [cook, setCook] = useState(String(draft.cookTime));
  const [submitted, setSubmitted] = useState(false);
  const errors = validateBasics(draft, prep, cook);
  const validation = useValidationShake();
  const label = [styles.label, { color: colors.textSoft }];

  function next() {
    Keyboard.dismiss();
    setSubmitted(true);
    if (Object.keys(errors).length) {
      validation.shake();
      return;
    }
    setDraft(prev => ({ ...prev, prepTime: Number(prep), cookTime: Number(cook) }));
    router.push(original
      ? { pathname: '/recipe-form/manage', params: { id: original.id } }
      : '/recipe-form/manage');
  }

  return (
    <RecipePage title={original ? 'Edit Recipe' : 'Create Recipe'} step={1}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
      <PhotoField uri={draft.image} error={submitted ? errors.image : undefined}
        onChange={image => setDraft(prev => ({ ...prev, image }))} />
      <Input label="Recipe Name" placeholder="e.g. Grandma's Soto Ayam"
        value={draft.title} error={submitted ? errors.title : undefined}
        onChangeText={title => setDraft(prev => ({ ...prev, title }))} />
      <Input label="Short Description" multiline value={draft.description}
        placeholder="What makes this dish special?"
        onChangeText={description => setDraft(prev => ({ ...prev, description }))} />
      <View style={styles.group}>
        <Text style={label}>Category</Text>
        {loading ? <Skeleton height={92} label="Loading categories" /> : error || !categories.length ? (
          <>
            <ErrorText message={error ? 'Could not load categories.' : 'No categories are available yet.'} />
            <Button secondary label="Try Again" onPress={retry} />
          </>
        ) : (
          <View style={styles.choices}>
            {categories.map(category => (
              <Choice key={category.id} label={category.name} selected={draft.category?.id === category.id}
                onPress={() => setDraft(prev => ({ ...prev, category }))} />
            ))}
          </View>
        )}
        {submitted && errors.category && <ErrorText message={errors.category} />}
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Input label="Prep Time (min)" value={prep} onChangeText={setPrep} keyboardType="number-pad"
            selectTextOnFocus error={submitted ? errors.prep : undefined} />
        </View>
        <View style={styles.flex}>
          <Input label="Cook Time (min)" value={cook} onChangeText={setCook} keyboardType="number-pad"
            selectTextOnFocus error={submitted ? errors.cook : undefined} />
        </View>
      </View>
      <View style={[styles.servings, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.flex}>
          <Text style={[styles.heading, { color: colors.text }]}>Servings</Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.textMuted }}>How many people does it feed?</Text>
        </View>
        <IconButton label="Decrease servings" icon="minus" disabled={draft.servings <= 1}
          onPress={() => setDraft(prev => ({ ...prev, servings: Math.max(1, prev.servings - 1) }))} />
        <Text accessibilityLabel={`${draft.servings} servings`} accessibilityLiveRegion="polite"
          style={[styles.heading, { color: colors.text }]}>{draft.servings}</Text>
        <IconButton label="Increase servings" filled icon="plus"
          onPress={() => setDraft(prev => ({ ...prev, servings: prev.servings + 1 }))} />
      </View>
      <View style={styles.group}>
        <Text style={label}>Difficulty</Text>
        <View style={styles.choices}>
          {(['easy', 'medium', 'hard'] as const).map(difficulty => (
            <Choice key={difficulty} expand label={difficulty[0].toUpperCase() + difficulty.slice(1)}
              selected={draft.difficulty === difficulty}
              onPress={() => setDraft(prev => ({ ...prev, difficulty }))} />
          ))}
        </View>
      </View>
      <Animated.View style={[styles.group, validation.style]}>
        {submitted && Object.keys(errors).length > 0 && <ErrorText message={Object.values(errors)[0]!} />}
        <Button label="Next: Ingredients & Steps" onPress={next} disabled={loading || error || !categories.length} />
      </Animated.View>
      {original && <DeleteRecipeButton recipe={original} />}
    </RecipePage>
  );
}

function DeleteRecipeButton({ recipe }: { recipe: Recipe }) {
  const { colors } = useTheme();
  const toast = useToast();
  const { session } = useAuth();
  const { resetDraft } = useRecipeDraft();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = useRef(false);
  const danger = colors.dangerText;

  async function confirmDelete() {
    if (locked.current || session?.user.id !== recipe.authorId) return;
    locked.current = true;
    setFailed(false);
    setBusy(true);
    try {
      const cleaned = await deleteRecipe(recipe, session.user.id);
      setOpen(false);
      resetDraft();
      router.dismissTo('/(tabs)');
      if (!cleaned) Alert.alert('Recipe deleted', 'Some images could not be removed from Storage.');
      else toast('Recipe deleted', true);
    } catch {
      locked.current = false;
      setBusy(false);
      setFailed(true);
    }
  }

  function cancel() {
    if (busy) return;
    setFailed(false);
    setOpen(false);
  }

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Delete recipe" onPress={() => { Keyboard.dismiss(); setOpen(true); }}
        style={[styles.delete, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}>
        <Feather name="trash-2" size={17} color={danger} />
        <Text style={[styles.heading, { color: danger }]}>Delete Recipe</Text>
      </Pressable>
      <Modal transparent visible={open} onRequestClose={cancel}>
        <View accessibilityViewIsModal style={[styles.overlay, { backgroundColor: colors.dialogOverlay }]}>
          <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
            <Text accessibilityRole="header" style={[styles.dialogTitle, { color: colors.text }]}>Delete this recipe?</Text>
            <Text numberOfLines={4} style={[styles.message, { color: colors.textMuted }]}>
              “{recipe.title}” and its comments will be removed. This cannot be undone.
            </Text>
            {failed && <ErrorText message="Could not confirm deletion. Check your connection and retry, or reopen the recipe if it changed." />}
            <Button label="Yes, Delete Recipe" danger busy={busy} onPress={confirmDelete} />
            <Button label="Cancel" disabled={busy} secondary onPress={cancel} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  delete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    minHeight: 56, borderRadius: 28, borderWidth: 1, gap: 8 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 380, padding: 24, gap: 14, borderRadius: 24 },
  dialogTitle: { fontFamily: fonts.title, fontSize: 18, textAlign: 'center' },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, textAlign: 'center' },
  group: { gap: 8 },
  label: { fontSize: 13, fontFamily: fonts.medium },
  heading: { fontSize: 15, fontFamily: fonts.heading },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  servings: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderRadius: 18, borderWidth: 1,
  },
});
